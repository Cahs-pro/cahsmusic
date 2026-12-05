/**
 * Music Universe — conservative related-music selection
 * GET /api/related?v=VIDEO_ID -> { ids: [...] }
 * Without YT_API_KEY only videos with strong music-channel / music-label signals
 * from YouTube renderer metadata are accepted. Unknown videos are rejected.
 */
const VID = /^[A-Za-z0-9_-]{11}$/;
const TIMEOUT = 4500;
const MUSIC_SIGNAL = /official\s+(music\s+)?(video|audio)|\b(lyric|lyrics|visualizer|audio|music\s+video|full\s+song)\b|provided\s+to\s+youtube\s+by/i;
const MUSIC_CHANNEL = /(^|\s)(vevo|music|records|recordings|official|topic)(\s|$)|-\s*topic$/i;
function textOf(v) {
  if (!v) return "";
  if (typeof v === "string") return v;
  if (v.simpleText) return v.simpleText;
  return Array.isArray(v.runs) ? v.runs.map(x => x.text || "").join("") : "";
}
function extractJson(html, marker) {
  const at = html.indexOf(marker); if (at < 0) return null;
  const start = html.indexOf("{", at + marker.length); if (start < 0) return null;
  let depth = 0, str = false, esc = false;
  for (let i = start; i < html.length; i++) {
    const c = html[i];
    if (str) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === "{") depth++; else if (c === "}" && --depth === 0) {
      try { return JSON.parse(html.slice(start, i + 1)); } catch (_) { return null; }
    }
  }
  return null;
}
function durationSec(v) {
  const m = String(v || "").match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0;
}
function candidates(root, current) {
  const out = [], seen = new Set([current]);
  const walk = (n, depth) => {
    if (!n || typeof n !== "object" || depth > 45) return;
    if (Array.isArray(n)) { n.forEach(x => walk(x, depth + 1)); return; }
    const r = n.videoRenderer || n.compactVideoRenderer || n.gridVideoRenderer;
    if (r && VID.test(String(r.videoId || "")) && !seen.has(r.videoId)) {
      seen.add(r.videoId);
      const title = textOf(r.title), artist = textOf(r.ownerText || r.shortBylineText || r.longBylineText);
      const duration = durationSec(textOf(r.lengthText || r.thumbnailOverlays?.[0]?.thumbnailOverlayTimeStatusRenderer?.text));
      const badges = JSON.stringify(r.badges || []) + " " + JSON.stringify(r.ownerBadges || []);
      const strong = MUSIC_SIGNAL.test(title) || MUSIC_CHANNEL.test(artist) || /official artist channel|verified/i.test(badges);
      // Keep reasonable music-track lengths and require a non-title-only music signal.
      if (title && strong && duration >= 60 && duration <= 1200) out.push({ id: r.videoId, title, artist, duration });
    }
    for (const [k, v] of Object.entries(n)) if (!/^(videoRenderer|compactVideoRenderer|gridVideoRenderer)$/.test(k)) walk(v, depth + 1);
  };
  walk(root, 0); return out.slice(0, 35);
}
async function category10(ids, key) {
  if (!ids.length) return [];
  const u = "https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=" + ids.join(",") + "&key=" + encodeURIComponent(key);
  const r = await fetch(u, { signal: AbortSignal.timeout(TIMEOUT) });
  if (!r.ok) return [];
  const j = await r.json().catch(() => ({}));
  const dur = iso => { const m = String(iso || "").match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/); return m ? +(m[1]||0)*3600 + +(m[2]||0)*60 + +(m[3]||0) : 0; };
  return (j.items || []).filter(x => x?.snippet?.categoryId === "10" && dur(x.contentDetails?.duration) >= 30 && dur(x.contentDetails?.duration) <= 3600).map(x => x.id);
}
module.exports = async function handler(req, res) {
  if (req.method !== "GET") { res.status(405).json({ error: "GET only" }); return; }
  const v = String(req.query.v || "");
  if (!VID.test(v)) { res.status(400).json({ error: "Yanlış video ID" }); return; }
  try {
    const r = await fetch("https://www.youtube.com/watch?v=" + v + "&hl=en", {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36", "Accept-Language": "en-US,en;q=0.9" },
      signal: AbortSignal.timeout(TIMEOUT)
    });
    if (!r.ok) throw new Error("YouTube " + r.status);
    const html = await r.text();
    const data = extractJson(html, "ytInitialData");
    if (!data) throw new Error("Related videos metadata unavailable");
    const rows = candidates(data, v);
    let tracks = rows;
    if (process.env.YT_API_KEY && tracks.length) {
      const confirmed = new Set(await category10(tracks.map(x => x.id), process.env.YT_API_KEY));
      tracks = tracks.filter(x => confirmed.has(x.id));
    }
    tracks = tracks.slice(0, 15);
    const ids = tracks.map(x => x.id);
    res.setHeader("Cache-Control", ids.length ? "public, s-maxage=21600, stale-while-revalidate=86400" : "public, s-maxage=900");
    res.status(200).json({ ids, tracks, filtered: true, verifiedByCategory: !!process.env.YT_API_KEY });
  } catch (_) {
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({ ids: [], filtered: true });
  }
};
