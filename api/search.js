/**
 * Music Universe — server-side YouTube music search
 * GET /api/search?q=...&region=AZ&order=relevance&pageToken=...
 * A server-side YT_API_KEY enables the official Data API path. Without it,
 * the endpoint attempts a conservative YouTube results-page parser; it never
 * returns fabricated tracks when the page format cannot be understood.
 */
const ID = /^[A-Za-z0-9_-]{11}$/;
const TIMEOUT = 4500;
const MAX_RESULTS = 20;
const MUSIC_SIGNAL = /official\s+music\s+video|official\s+audio|\blyrics?\b|\bvisualizer\b|\bfull\s+song\b|\bmusic\s+video\b|provided\s+to\s+youtube\s+by/i;
const MUSIC_CHANNEL = /(^|\s)(vevo|music|records|recordings|topic)(\s|$)|-\s*topic$/i;

function textOf(v) {
  if (!v) return "";
  if (typeof v === "string") return v;
  if (v.simpleText) return String(v.simpleText);
  if (Array.isArray(v.runs)) return v.runs.map(x => x.text || "").join("");
  return "";
}
function durationSec(v) {
  const m = String(v || "").match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0;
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
function collectRenderers(root) {
  const out = [], seen = new Set();
  const walk = (node, depth) => {
    if (!node || typeof node !== "object" || depth > 45) return;
    if (Array.isArray(node)) { for (const x of node) walk(x, depth + 1); return; }
    const r = node.videoRenderer || node.compactVideoRenderer || node.gridVideoRenderer;
    if (r && ID.test(String(r.videoId || "")) && !seen.has(r.videoId)) {
      seen.add(r.videoId);
      const title = textOf(r.title);
      const owner = textOf(r.ownerText || r.shortBylineText || r.longBylineText || r.channelName);
      const len = textOf(r.lengthText || r.thumbnailOverlays?.[0]?.thumbnailOverlayTimeStatusRenderer?.text);
      const badgeText = JSON.stringify(r.badges || []) + " " + JSON.stringify(r.ownerBadges || []);
      const duration = durationSec(len);
      const musicCue = MUSIC_SIGNAL.test(title) || MUSIC_CHANNEL.test(owner) || /official artist channel/i.test(badgeText);
      const artist = owner.replace(/\s*-\s*Topic$/i, "").trim();
      if (title && musicCue && duration >= 60 && duration <= 1200) {
        const thumbs = r.thumbnail?.thumbnails || [];
        const thumb = thumbs.length ? thumbs[thumbs.length - 1].url : "https://img.youtube.com/vi/" + r.videoId + "/mqdefault.jpg";
        out.push({ videoId: r.videoId, title: title.slice(0, 200), artist: (artist || "YouTube Music").slice(0, 120), thumb, durationSec: duration, verifiedMusicCategory: false, source: "youtube-results-filter" });
      }
    }
    for (const [k, v] of Object.entries(node)) if (k !== "videoRenderer" && k !== "compactVideoRenderer" && k !== "gridVideoRenderer") walk(v, depth + 1);
  };
  walk(root, 0);
  return out.slice(0, MAX_RESULTS);
}
async function officialSearch(q, region, order, pageToken, key) {
  const params = new URLSearchParams({
    part: "snippet", type: "video", videoCategoryId: "10", maxResults: String(MAX_RESULTS),
    q, regionCode: region, order, key
  });
  if (pageToken) params.set("pageToken", pageToken);
  const r = await fetch("https://www.googleapis.com/youtube/v3/search?" + params, { signal: AbortSignal.timeout(TIMEOUT) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.error?.message || "YouTube Data API error " + r.status);
  const ids = [...new Set((j.items || []).map(x => x?.id?.videoId).filter(x => ID.test(String(x || ""))))];
  if (!ids.length) return { results: [], nextPageToken: j.nextPageToken || null, source: "youtube-data-api" };
  const vparams = new URLSearchParams({ part: "snippet,contentDetails,statistics", id: ids.join(","), key });
  const vr = await fetch("https://www.googleapis.com/youtube/v3/videos?" + vparams, { signal: AbortSignal.timeout(TIMEOUT) });
  const vj = await vr.json().catch(() => ({}));
  if (!vr.ok) throw new Error(vj?.error?.message || "YouTube metadata error " + vr.status);
  const duration = iso => {
    const m = String(iso || "").match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    return m ? Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0) : 0;
  };
  const results = (vj.items || []).filter(x => x?.snippet?.categoryId === "10").map(x => ({
    videoId: x.id, title: String(x.snippet.title || "").slice(0, 200),
    artist: String(x.snippet.channelTitle || "").slice(0, 120),
    thumb: x.snippet.thumbnails?.high?.url || x.snippet.thumbnails?.medium?.url || "https://img.youtube.com/vi/" + x.id + "/mqdefault.jpg",
    durationSec: duration(x.contentDetails?.duration), viewCount: Number(x.statistics?.viewCount || 0),
    verifiedMusicCategory: true, source: "youtube-data-api"
  })).filter(x => x.durationSec >= 30 && x.durationSec <= 3600);
  return { results, nextPageToken: j.nextPageToken || null, source: "youtube-data-api" };
}
async function scrapedSearch(q, region, order) {
  const query = order === "viewCount" ? q + " popular music" : q;
  const url = "https://www.youtube.com/results?search_query=" + encodeURIComponent(query) + "&gl=" + encodeURIComponent(region) + "&hl=en";
  const r = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36", "Accept-Language": "en-US,en;q=0.9" },
    signal: AbortSignal.timeout(TIMEOUT)
  });
  if (!r.ok) throw new Error("YouTube results page returned " + r.status);
  const html = await r.text();
  const data = extractJson(html, "ytInitialData");
  if (!data) throw new Error("YouTube results could not be parsed");
  return { results: collectRenderers(data), nextPageToken: null, source: "youtube-results-filter" };
}
module.exports = async function handler(req, res) {
  if (req.method !== "GET") { res.status(405).json({ error: "GET only", code: "method_not_allowed" }); return; }
  const q = String(req.query.q || "").trim().slice(0, 120);
  if (q.length < 2) { res.status(400).json({ error: "Axtarış üçün ən azı 2 simvol daxil edin.", code: "query_too_short" }); return; }
  const region = /^[A-Z]{2}$/.test(String(req.query.region || "AZ")) ? String(req.query.region || "AZ") : "AZ";
  const order = req.query.order === "viewCount" ? "viewCount" : "relevance";
  const pageToken = String(req.query.pageToken || "").slice(0, 500);
  try {
    let data;
    if (process.env.YT_API_KEY) data = await officialSearch(q, region, order, pageToken, process.env.YT_API_KEY);
    else {
      if (pageToken) { res.status(200).json({ results: [], nextPageToken: null, source: "youtube-results-filter", notice: "API açarı olmadan əlavə səhifələr mövcud deyil.", noticeCode: "no_more_pages" }); return; }
      data = await scrapedSearch(q, region, order);
    }
    const maxAge = process.env.YT_API_KEY ? 21600 : 3600;
    res.setHeader("Cache-Control", "public, s-maxage=" + maxAge + ", stale-while-revalidate=86400");
    res.status(200).json({ ...data, query: q, region, cachedFor: maxAge, needsApiKey: !process.env.YT_API_KEY });
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    res.status(503).json({ error: "YouTube axtarışı hazırda əlçatan deyil.", code: "unavailable", detail: String(e.message || e).slice(0, 220), needsApiKey: !process.env.YT_API_KEY });
  }
};
