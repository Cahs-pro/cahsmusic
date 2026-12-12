/**
 * Music Universe — smart radio candidates
 * GET /api/related?v=VIDEO_ID[&t=TITLE][&a=ARTIST]
 *   -> { ids, tracks:[{ id, title, artist, duration, score, src }], filtered:true, sources:{...} }
 *
 * Candidates come from three independent sources that are fetched in parallel:
 *   mix     YouTube's own auto-generated "Mix" for the song (list=RD<id>), the closest thing to a real radio
 *   related the "up next" list on the watch page
 *   artist  a music search for the same artist
 * Each candidate is scored (source rank, agreement between sources, same artist, script/language
 * affinity, sensible duration) and non-songs (mixes, compilations, reactions, covers, 1-hour loops …)
 * are rejected. The browser then re-ranks the list with the listener's own taste and history.
 * Unknown/weak candidates are rejected rather than guessed.
 */
const VID = /^[A-Za-z0-9_-]{11}$/;
const TIMEOUT = 4500;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const MUSIC_SIGNAL = /official\s+music\s+video|official\s+audio|official\s+video|\blyrics?\b|\bvisualizer\b|\bfull\s+song\b|\bmusic\s+video\b|provided\s+to\s+youtube\s+by/i;
const MUSIC_CHANNEL = /(^|\s)(vevo|music|records|recordings|topic)(\s|$)|-\s*topic$/i;
// Not a single song: compilations, long loops, talk content, covers, karaoke …
const JUNK = /\b(mashup|mega\s?mix|non[\s-]?stop|playlist|compilation|full\s+album|top\s?\d+|best\s+of|greatest\s+hits|hits\s+\d{4}|reaction|reacts?|review|tutorial|how\s+to|karaoke|instrumental|cover|piano\s+version|live\s?stream|24\/7|podcast|interview|trailer|news|asmr|shorts?|\d+\s*(hours?|hrs?|saat)|\d+\s*min(ute)?s?\s+(of|mix))\b/i;
const VERSION = /(slowed|sped\s?up|speed\s?up|nightcore|8d\s?audio|reverb|bass\s?boosted|lofi\s?remix)/i;
const NOISE_WORDS = /\b(official|video|audio|lyrics?|lyrical|hd|4k|mv|music|visualizer|remastered|remaster|clip|full\s+song|explicit)\b/gi;

function textOf(v) {
  if (!v) return "";
  if (typeof v === "string") return v;
  if (v.simpleText) return String(v.simpleText);
  if (v.content) return String(v.content);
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
  const m = String(v || "").trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0;
}

/* ── Text helpers (also used by the unit tests) ── */
function artistKey(s) {
  return String(s || "").toLowerCase()
    .replace(/\s*-\s*topic$/i, "").replace(/\b(vevo|official|music|records?|recordings?|channel|tv)\b/g, " ")
    .replace(/[^\p{L}\p{N}]/gu, "").trim();
}
function normTitle(s, artist) {
  let t = String(s || "").toLowerCase();
  t = t.replace(/[\(\[\{][^\)\]\}]*[\)\]\}]/g, " ");              // (Official Video), [HD] …
  t = t.replace(/\b(feat|ft|featuring)\b\.?.*$/i, " ");             // feat. Someone
  const a = artistKey(artist);
  const dash = t.split(/\s[-–—|]\s/);
  if (dash.length >= 2) {
    const left = artistKey(dash[0]);
    if (!a || left === a || left.includes(a) || a.includes(left)) t = dash.slice(1).join(" ");
  }
  return t.replace(NOISE_WORDS, " ").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}
function guessArtistFromTitle(title) {
  const m = String(title || "").split(/\s[-–—]\s/);
  return m.length >= 2 ? artistKey(m[0]) : "";
}
function scriptOf(s) {
  const t = String(s || "");
  if (/[\u0400-\u04FF]/.test(t)) return "cyr";
  if (/[əƏ]/.test(t)) return "az";
  if (/[\u0600-\u06FF]/.test(t)) return "ar";
  if (/[\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/.test(t)) return "cjk";
  return "lat";
}
function sameSong(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  return a.length >= 8 && b.length >= 8 && (a.includes(b) || b.includes(a));
}

/* ── Candidate extraction from YouTube renderer JSON ── */
function pickDuration(node) {
  // First "m:ss" badge inside a renderer (the newer lockup layout keeps it in thumbnail overlays).
  let found = 0;
  const walk = (n, d) => {
    if (found || !n || typeof n !== "object" || d > 14) return;
    if (Array.isArray(n)) { for (const x of n) walk(x, d + 1); return; }
    for (const [k, v] of Object.entries(n)) {
      if (typeof v === "string" && (k === "text" || k === "simpleText" || k === "content") && /^\d{1,2}(:\d{2}){1,2}$/.test(v.trim())) { found = durationSec(v); return; }
      walk(v, d + 1);
    }
  };
  walk(node, 0);
  return found;
}
function collect(root, current) {
  const out = [], seen = new Set([current]);
  let pos = 0;
  const push = (id, title, artist, duration, strongHint, kind) => {
    if (!VID.test(String(id || "")) || seen.has(id) || !title) return;
    seen.add(id);
    out.push({ id, title: String(title).slice(0, 200), artist: String(artist || "").slice(0, 120), duration, strongHint: !!strongHint, kind, pos: pos++ });
  };
  const walk = (n, depth) => {
    if (!n || typeof n !== "object" || depth > 45) return;
    if (Array.isArray(n)) { n.forEach(x => walk(x, depth + 1)); return; }

    const r = n.videoRenderer || n.compactVideoRenderer || n.gridVideoRenderer;
    if (r && r.videoId) {
      const title = textOf(r.title), artist = textOf(r.ownerText || r.shortBylineText || r.longBylineText);
      const duration = durationSec(textOf(r.lengthText)) || pickDuration(r.thumbnailOverlays);
      const badges = JSON.stringify(r.badges || []) + " " + JSON.stringify(r.ownerBadges || []);
      push(r.videoId, title, artist, duration, MUSIC_SIGNAL.test(title) || MUSIC_CHANNEL.test(artist) || /official artist channel/i.test(badges), "video");
    }
    const p = n.playlistPanelVideoRenderer;                      // the Mix panel
    if (p && p.videoId) {
      push(p.videoId, textOf(p.title), textOf(p.shortBylineText || p.longBylineText), durationSec(textOf(p.lengthText)), true, "panel");
    }
    const lk = n.lockupViewModel;                                // newer "up next" layout
    if (lk && lk.contentId && /VIDEO/i.test(String(lk.contentType || ""))) {
      const md = lk.metadata && lk.metadata.lockupMetadataViewModel;
      const title = textOf(md && md.title);
      let artist = "";
      try { artist = textOf(md.metadata.contentMetadataViewModel.metadataRows[0].metadataParts[0].text); } catch (_) {}
      push(lk.contentId, title, artist, pickDuration(lk.contentImage), MUSIC_SIGNAL.test(title) || MUSIC_CHANNEL.test(artist), "lockup");
    }
    for (const [k, v] of Object.entries(n)) {
      if (!/^(videoRenderer|compactVideoRenderer|gridVideoRenderer|playlistPanelVideoRenderer|lockupViewModel)$/.test(k)) walk(v, depth + 1);
    }
  };
  walk(root, 0);
  return out;
}

async function fetchPage(url) {
  const r = await fetch(url, {
    headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9", "Cookie": "CONSENT=YES+1; SOCS=CAI" },
    signal: AbortSignal.timeout(TIMEOUT)
  });
  if (!r.ok) throw new Error("YouTube " + r.status);
  const data = extractJson(await r.text(), "ytInitialData");
  if (!data) throw new Error("metadata unavailable");
  return data;
}
const sourceMix = async v => collect(await fetchPage("https://www.youtube.com/watch?v=" + v + "&list=RD" + v + "&hl=en"), v);
const sourceRelated = async v => collect(await fetchPage("https://www.youtube.com/watch?v=" + v + "&hl=en"), v);
const sourceArtist = async (v, artist) =>
  collect(await fetchPage("https://www.youtube.com/results?hl=en&sp=EgIQAQ%253D%253D&search_query=" + encodeURIComponent(artist + " official audio")), v);

/* ── Scoring ── */
function scoreTracks(lists, seed) {
  const seedNorm = normTitle(seed.title, seed.artist);
  const seedArtist = artistKey(seed.artist) || guessArtistFromTitle(seed.title);
  const seedScript = scriptOf((seed.title || "") + " " + (seed.artist || ""));
  const seedJunk = JUNK.test(seed.title || ""), seedVersion = VERSION.test(seed.title || "");
  const byId = new Map();
  const BASE = { mix: 50, related: 32, artist: 22 };
  const DECAY = { mix: 1.1, related: 0.9, artist: 0.8 };

  for (const [src, rows] of Object.entries(lists)) {
    rows.forEach((c, i) => {
      const entry = byId.get(c.id) || { c, srcs: new Set(), pts: 0 };
      entry.srcs.add(src);
      entry.pts += Math.max(4, BASE[src] - i * DECAY[src]);
      byId.set(c.id, entry);
    });
  }

  const kept = new Map();                                        // normalized song -> row (best upload wins)
  for (const { c, srcs, pts } of byId.values()) {
    const title = c.title, dur = c.duration || 0;
    const norm = normTitle(title, c.artist);
    // Hard rejects
    if (!norm || norm.length < 2) continue;
    if (dur && (dur < 60 || dur > 1200)) continue;
    if (!seedJunk && JUNK.test(title)) continue;
    if (!seedJunk && /\bmix\b/i.test(title) && !/\bremix\b/i.test(title)) continue;   // "Chill Mix", "Party Mix"
    if (sameSong(norm, seedNorm)) continue;                      // another upload of the very same song
    // Plain "related" items need a clear music signal; Mix / artist-search items already come from a music context.
    if (!(srcs.has("mix") || srcs.has("artist")) && !c.strongHint) continue;

    let score = pts;
    if (srcs.size >= 2) score += 14 * (srcs.size - 1);           // independent sources agree
    const ck = artistKey(c.artist) || guessArtistFromTitle(title);
    const sameArtist = !!seedArtist && !!ck && (ck === seedArtist || ck.includes(seedArtist) || seedArtist.includes(ck) || guessArtistFromTitle(title) === seedArtist);
    if (sameArtist) score += 10;
    if (c.strongHint) score += 5;
    if (!seedVersion && VERSION.test(title)) score -= 25;
    const cs = scriptOf(title + " " + c.artist);
    if (cs === seedScript) score += 6; else if (cs === "cyr" || seedScript === "cyr") score -= 5;
    if (dur >= 120 && dur <= 420) score += 5; else if (dur && (dur < 90 || dur > 600)) score -= 12;

    const key = norm + "|" + ck;
    const prev = kept.get(key);
    if (prev && prev.score >= score) continue;
    kept.set(key, { id: c.id, title, artist: c.artist, duration: dur, score: Math.round(score * 10) / 10, src: [...srcs].sort().join("+") });
  }
  return [...kept.values()].sort((a, b) => b.score - a.score).slice(0, 25);
}

async function category10(ids, key) {
  if (!ids.length) return [];
  const u = "https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=" + ids.join(",") + "&key=" + encodeURIComponent(key);
  const r = await fetch(u, { signal: AbortSignal.timeout(TIMEOUT) });
  if (!r.ok) return [];
  const j = await r.json().catch(() => ({}));
  const dur = iso => { const m = String(iso || "").match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/); return m ? +(m[1] || 0) * 3600 + +(m[2] || 0) * 60 + +(m[3] || 0) : 0; };
  return (j.items || []).filter(x => x?.snippet?.categoryId === "10" && dur(x.contentDetails?.duration) >= 30 && dur(x.contentDetails?.duration) <= 3600).map(x => x.id);
}

const clean = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

async function handler(req, res) {
  if (req.method !== "GET") { res.status(405).json({ error: "GET only", code: "method_not_allowed" }); return; }
  const q = req.query || {};
  const v = String(q.v || "");
  if (!VID.test(v)) { res.status(400).json({ error: "Yanlış video ID", code: "bad_id" }); return; }
  const seed = { title: clean(q.t, 160), artist: clean(q.a, 100) };
  const useArtist = artistKey(seed.artist).length >= 2 && !/^(youtube|unknown|youtube music)$/i.test(seed.artist);
  try {
    const [mix, related, byArtist] = await Promise.allSettled([
      sourceMix(v), sourceRelated(v), useArtist ? sourceArtist(v, seed.artist) : Promise.resolve([])
    ]);
    const lists = {
      mix: mix.status === "fulfilled" ? mix.value : [],
      related: related.status === "fulfilled" ? related.value : [],
      artist: byArtist.status === "fulfilled" ? byArtist.value : []
    };
    let tracks = scoreTracks(lists, seed);
    if (process.env.YT_API_KEY && tracks.length) {
      const confirmed = new Set(await category10(tracks.map(x => x.id), process.env.YT_API_KEY).catch(() => tracks.map(x => x.id)));
      tracks = tracks.filter(x => confirmed.has(x.id));
    }
    const ids = tracks.map(x => x.id);
    res.setHeader("Cache-Control", ids.length ? "public, s-maxage=21600, stale-while-revalidate=86400" : "public, s-maxage=600");
    res.status(200).json({
      ids, tracks, filtered: true, verifiedByCategory: !!process.env.YT_API_KEY,
      sources: { mix: lists.mix.length, related: lists.related.length, artist: lists.artist.length }
    });
  } catch (_) {
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({ ids: [], tracks: [], filtered: true });
  }
}
// Pure helpers are exposed for scripts/test-radio.js; Vercel only uses the handler.
handler.__test = { normTitle, artistKey, scriptOf, sameSong, collect, scoreTracks, JUNK };
module.exports = handler;
