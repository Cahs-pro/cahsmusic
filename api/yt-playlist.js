/**
 * Music Universe — YouTube pleylist idxalı
 * GET /api/yt-playlist?list=PLxxxxxxxxxxxx
 *   → { title, items:[{ videoId, title, artist, thumb, durationSec }], total, truncated, source }
 *
 * - YT_API_KEY (Vercel server env) varsa rəsmi YouTube Data API (playlistItems) ilə 200 mahnıya qədər oxunur.
 * - Açar yoxdursa YouTube-un açıq pleylist səhifəsi ehtiyatla təhlil olunur (adətən ilk ~100 mahnı).
 * - Yalnız açıq (public / unlisted) pleylistlər işləyir. Avtomatik "Mix" (RD…), "Bəyəndiklərim" (LL),
 *   "Sonra izlə" (WL) kimi dinamik/şəxsi siyahılar dəstəklənmir.
 * Heç vaxt uydurma mahnı qaytarmır; oxunmursa 502/503 ilə xəta verir.
 */
const LIST_RE = /^[A-Za-z0-9_-]{10,64}$/;
const VID_RE = /^[A-Za-z0-9_-]{11}$/;
const UNSUPPORTED = /^(RD|LL|WL|LM|TLPQ)/;
const TIMEOUT = 6000;
const MAX_ITEMS = 200;

const clip = (s, n) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n);
const cleanArtist = s => clip(String(s || "").replace(/\s*-\s*Topic$/i, ""), 120);
const thumbOf = id => "https://img.youtube.com/vi/" + id + "/mqdefault.jpg";

function isoSeconds(iso) {
  const m = String(iso || "").match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  return m ? Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0) : 0;
}

async function officialPlaylist(listId, key) {
  const get = async (path, params) => {
    const r = await fetch("https://www.googleapis.com/youtube/v3/" + path + "?" + new URLSearchParams({ ...params, key }),
      { signal: AbortSignal.timeout(TIMEOUT) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const err = new Error(j?.error?.message || "YouTube Data API error " + r.status);
      err.status = r.status;
      throw err;
    }
    return j;
  };

  let title = "";
  try {
    const meta = await get("playlists", { part: "snippet", id: listId, maxResults: "1" });
    title = clip(meta.items?.[0]?.snippet?.title, 100);
    if (!meta.items?.length) { const e = new Error("Pleylist tapılmadı"); e.status = 404; throw e; }
  } catch (e) { if (e.status === 404) throw e; /* başlıq vacib deyil */ }

  const items = [], seen = new Set();
  let token = "", truncated = false;
  for (let page = 0; page < 4; page++) {
    const params = { part: "snippet", playlistId: listId, maxResults: "50" };
    if (token) params.pageToken = token;
    const j = await get("playlistItems", params);
    let cut = false;
    for (const it of j.items || []) {
      if (items.length >= MAX_ITEMS) { cut = true; break; }
      const sn = it.snippet || {};
      const id = sn.resourceId?.videoId;
      const t = clip(sn.title, 200);
      if (!VID_RE.test(String(id || "")) || seen.has(id)) continue;
      if (!t || /^(private|deleted) video$/i.test(t)) continue;      // silinmiş / gizli videolar
      seen.add(id);
      items.push({ videoId: id, title: t, artist: cleanArtist(sn.videoOwnerChannelTitle || sn.channelTitle) || "YouTube", thumb: thumbOf(id), durationSec: 0 });
    }
    token = j.nextPageToken || "";
    if (items.length >= MAX_ITEMS || !token) { truncated = cut || !!token; break; }
    if (page === 3) truncated = true;                                // səhifə limitinə çatıldı, amma siyahı davam edir
  }
  return { title, items, truncated, source: "youtube-data-api" };
}

/* ── Açarsız ehtiyat: ytInitialData təhlili ── */
function textOf(v) {
  if (!v) return "";
  if (typeof v === "string") return v;
  if (v.simpleText) return String(v.simpleText);
  if (Array.isArray(v.runs)) return v.runs.map(x => x.text || "").join("");
  return "";
}
function extractJson(html, marker) {
  const at = html.indexOf(marker);
  if (at < 0) return null;
  const start = html.indexOf("{", at + marker.length);
  if (start < 0) return null;
  let depth = 0, quoted = false, escaped = false;
  for (let i = start; i < html.length; i++) {
    const c = html[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (c === "\\") escaped = true;
      else if (c === '"') quoted = false;
      continue;
    }
    if (c === '"') quoted = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) {
      try { return JSON.parse(html.slice(start, i + 1)); } catch (_) { return null; }
    }
  }
  return null;
}
function collectPlaylist(root) {
  const items = [], seen = new Set();
  const walk = (node, depth) => {
    if (!node || typeof node !== "object" || depth > 50) return;
    if (Array.isArray(node)) { for (const x of node) walk(x, depth + 1); return; }
    const r = node.playlistVideoRenderer;
    if (r && VID_RE.test(String(r.videoId || "")) && !seen.has(r.videoId)) {
      const title = clip(textOf(r.title), 200);
      if (title && r.isPlayable !== false && !/^(private|deleted) video$/i.test(title)) {
        seen.add(r.videoId);
        items.push({
          videoId: r.videoId, title,
          artist: cleanArtist(textOf(r.shortBylineText || r.longBylineText)) || "YouTube",
          thumb: thumbOf(r.videoId), durationSec: Number(r.lengthSeconds) || 0
        });
      }
    }
    for (const v of Object.values(node)) walk(v, depth + 1);
  };
  walk(root, 0);
  return items.slice(0, MAX_ITEMS);
}
async function scrapedPlaylist(listId) {
  const r = await fetch("https://www.youtube.com/playlist?list=" + encodeURIComponent(listId) + "&hl=en", {
    headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36", "Accept-Language": "en-US,en;q=0.9" },
    signal: AbortSignal.timeout(TIMEOUT)
  });
  if (!r.ok) throw new Error("YouTube playlist page returned " + r.status);
  const html = await r.text();
  const data = extractJson(html, "ytInitialData");
  if (!data) throw new Error("YouTube playlist could not be parsed");
  const items = collectPlaylist(data);
  const title = clip(data.metadata?.playlistMetadataRenderer?.title || data.microformat?.microformatDataRenderer?.title, 100);
  return { title, items, truncated: items.length >= 100, source: "youtube-playlist-page" };
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET") { res.status(405).json({ error: "GET only", code: "method_not_allowed" }); return; }
  const list = String(req.query?.list || "").trim();
  if (!LIST_RE.test(list)) { res.status(400).json({ error: "list parametri düzgün deyil.", code: "bad_list" }); return; }
  if (UNSUPPORTED.test(list)) {
    res.status(422).json({ error: "Avtomatik Mix və şəxsi siyahılar idxal edilə bilmir.", code: "unsupported_list" });
    return;
  }
  try {
    const data = process.env.YT_API_KEY ? await officialPlaylist(list, process.env.YT_API_KEY) : await scrapedPlaylist(list);
    if (!data.items.length) {
      res.setHeader("Cache-Control", "no-store");
      res.status(404).json({ error: "Pleylistdə oxunan mahnı tapılmadı (siyahı gizli ola bilər).", code: "empty" });
      return;
    }
    res.setHeader("Cache-Control", "public, s-maxage=1800, stale-while-revalidate=3600");
    res.status(200).json({ ...data, total: data.items.length, list, needsApiKey: !process.env.YT_API_KEY });
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    if (e && e.status === 404) { res.status(404).json({ error: "Pleylist tapılmadı və ya gizlidir.", code: "not_found" }); return; }
    res.status(503).json({ error: "YouTube pleylisti hazırda oxunmur.", code: "unavailable", detail: String(e && e.message || e).slice(0, 220), needsApiKey: !process.env.YT_API_KEY });
  }
};
