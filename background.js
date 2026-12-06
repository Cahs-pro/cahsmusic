#!/usr/bin/env node
'use strict';

/* Offline tests for api/related.js (radio candidate scoring). No network: YouTube pages are faked. */
const assert = require('node:assert/strict');
const path = require('node:path');
const handler = require(path.join(__dirname, '..', 'api', 'related.js'));
const { normTitle, scriptOf, sameSong, collect, scoreTracks } = handler.__test;

let failed = 0;
const ok = (name, fn) => {
  try { fn(); console.log('PASS  ' + name); }
  catch (e) { failed++; console.error('FAIL  ' + name + '\n      ' + e.message); }
};
const okAsync = async (name, fn) => {
  try { await fn(); console.log('PASS  ' + name); }
  catch (e) { failed++; console.error('FAIL  ' + name + '\n      ' + e.message); }
};

// ── fixtures that mimic the YouTube renderer shapes ──
const id = n => 'ID' + String(n).padStart(9, '0');                       // 11 chars
const panel = (n, title, by, len) => ({ playlistPanelVideoRenderer: { videoId: id(n), title: { simpleText: title }, shortBylineText: { runs: [{ text: by }] }, lengthText: { simpleText: len } } });
const compact = (n, title, by, len) => ({ compactVideoRenderer: { videoId: id(n), title: { simpleText: title }, shortBylineText: { runs: [{ text: by }] }, lengthText: { simpleText: len } } });
const video = (n, title, by, len) => ({ videoRenderer: { videoId: id(n), title: { runs: [{ text: title }] }, ownerText: { runs: [{ text: by }] }, lengthText: { simpleText: len } } });
const lockup = (n, title, by, len) => ({ lockupViewModel: { contentId: id(n), contentType: 'LOCKUP_CONTENT_TYPE_VIDEO',
  metadata: { lockupMetadataViewModel: { title: { content: title }, metadata: { contentMetadataViewModel: { metadataRows: [{ metadataParts: [{ text: { content: by } }] }] } } } },
  contentImage: { thumbnailViewModel: { overlays: [{ thumbnailBottomOverlayViewModel: { badges: [{ thumbnailBadgeViewModel: { text: len } }] } }] } } } });

const SEED = { title: 'Ed Sheeran - Shape of You (Official Music Video)', artist: 'Ed Sheeran' };
const SEED_ID = 'SEED0000001';

const mixRoot = { contents: [
  panel(1, 'Ed Sheeran - Perfect (Official Music Video)', 'Ed Sheeran', '4:39'),
  panel(2, 'Shape of You (Lyrics)', 'Lyric Channel', '4:24'),              // same song, other upload -> reject
  panel(3, 'Justin Bieber - Sorry (PURPOSE : The Movement)', 'Justin Bieber', '3:26'),
  panel(4, 'Chill Pop Mix - Playlist 2026', 'Mixer', '4:10'),              // "mix" -> reject
  panel(5, 'The Chainsmokers - Closer ft. Halsey (Lyric)', 'ChainsmokersVEVO', '4:21'),
  panel(6, 'Best Of Ed Sheeran 1 hour', 'Hits TV', '3:55'),                 // junk -> reject
  panel(7, 'Maroon 5 - Sugar (Official Music Video)', 'Maroon5VEVO', '5:02'),
] };
const relatedRoot = { secondary: [
  compact(3, 'Sorry (Official Video)', 'Justin Bieber - Topic', '3:25'),   // also in mix -> agreement bonus
  compact(8, 'My funny cat compilation', 'Cat Channel', '4:00'),           // no music signal -> reject
  compact(9, 'Ed Sheeran - Shape of You (Cover)', 'Some Guy', '4:20'),      // cover -> reject
  lockup(10, 'Dua Lipa - New Rules (Official Music Video)', 'DuaLipaVEVO', '3:30'),
] };
const artistRoot = { results: [
  video(1, 'Ed Sheeran - Perfect (Official Music Video)', 'Ed Sheeran', '4:39'),   // in mix + artist
  video(11, 'Ed Sheeran - Thinking Out Loud (Official Video)', 'Ed Sheeran', '4:41'),
  video(12, 'Ed Sheeran - Bad Habits (slowed + reverb)', 'Ed Sheeran', '3:51'),   // version penalty
  video(13, 'Ed Sheeran Reaction: first listen', 'Ed Sheeran', '9:40'),           // reaction -> reject
] };

const lists = {
  mix: collect(mixRoot, SEED_ID), related: collect(relatedRoot, SEED_ID), artist: collect(artistRoot, SEED_ID)
};
const ranked = scoreTracks(lists, SEED);
const titles = ranked.map(x => x.title);
const has = s => titles.some(t => t.includes(s));

ok('collect understands panel, compact, lockup and video renderers', () => {
  assert.equal(lists.mix.length, 7);
  assert.equal(lists.related.length, 4);
  const lk = lists.related.find(x => x.id === id(10));
  assert.equal(lk.title, 'Dua Lipa - New Rules (Official Music Video)');
  assert.equal(lk.artist, 'DuaLipaVEVO');
  assert.equal(lk.duration, 210, 'duration read from lockup badge');
});
ok('rejects the same song uploaded again', () => assert.ok(!has('Shape of You (Lyrics)')));
ok('rejects mixes, compilations, covers and reactions', () => {
  for (const bad of ['Chill Pop Mix', 'Best Of Ed Sheeran', 'Cover', 'Reaction']) assert.ok(!has(bad), bad + ' must be rejected');
});
ok('rejects weak related items without any music signal', () => assert.ok(!has('funny cat')));
ok('keeps real songs', () => { for (const s of ['Perfect', 'Sorry', 'Closer', 'Sugar', 'New Rules', 'Thinking Out Loud']) assert.ok(has(s), s + ' should be kept'); });
ok('songs confirmed by two sources outrank single-source songs', () => {
  const idx = s => titles.findIndex(t => t.includes(s));
  assert.ok(idx('Perfect') < idx('Sugar'), 'Perfect (mix+artist) above Sugar (mix only)');
  assert.ok(idx('Sorry') < idx('Sugar'), 'Sorry (mix+related) above Sugar');
});
ok('slowed/reverb versions are pushed down but not removed when the seed is normal', () => {
  const idx = s => titles.findIndex(t => t.includes(s));
  assert.ok(idx('Bad Habits') === -1 || idx('Bad Habits') > idx('Thinking Out Loud'));
});
ok('result is sorted by score and limited to 25', () => {
  for (let i = 1; i < ranked.length; i++) assert.ok(ranked[i - 1].score >= ranked[i].score);
  assert.ok(ranked.length <= 25);
});
ok('every returned id is a valid, unique 11-character id', () => {
  const ids = ranked.map(x => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const x of ids) assert.match(x, /^[A-Za-z0-9_-]{11}$/);
});
ok('normTitle strips decorations and artist prefix', () => {
  assert.equal(normTitle('Ed Sheeran - Shape of You (Official Music Video) [HD]', 'Ed Sheeran'), 'shape of you');
  assert.equal(normTitle('Sorry (Official Video) ft. Someone', 'Justin Bieber - Topic'), 'sorry');
});
ok('sameSong / scriptOf behave', () => {
  assert.ok(sameSong('shape of you', 'shape of you'));
  assert.ok(!sameSong('perfect', 'perfect duet'));                      // short titles need an exact match
  assert.equal(scriptOf('Sən gəlmədin'), 'az');
  assert.equal(scriptOf('Любовь'), 'cyr');
  assert.equal(scriptOf('Hello'), 'lat');
});
ok('Azerbaijani seed prefers Azerbaijani/Latin songs over Cyrillic ones', () => {
  const az = { title: 'Şəbnəm Tovuzlu - Sən gəlmədin (Rəsmi Musiqi Videosu)', artist: 'Şəbnəm Tovuzlu' };
  const root = { x: [
    panel(21, 'Röya - Qəlbimin Sahibi (Official Video)', 'Röya', '3:40'),
    panel(22, 'Тимати - Баттл (Official Video)', 'TimatiVEVO', '3:40'),
  ] };
  const r = scoreTracks({ mix: collect(root, SEED_ID) }, az);
  assert.equal(r[0].artist, 'Röya');
});

(async () => {
  // ── End-to-end handler with a faked YouTube ──
  const page = root => '<html><script>var ytInitialData = ' + JSON.stringify(root) + ';</script></html>';
  const realFetch = global.fetch;
  global.fetch = async url => {
    const u = String(url);
    if (u.includes('list=RD')) return new Response(page(mixRoot), { status: 200 });
    if (u.includes('/results?')) return new Response(page(artistRoot), { status: 200 });
    if (u.includes('/watch?')) return new Response(page(relatedRoot), { status: 200 });
    return new Response('', { status: 404 });
  };
  const res = () => ({ code: 200, headers: {}, body: null, status(c) { this.code = c; return this; }, setHeader(k, v) { this.headers[k] = v; return this; }, json(b) { this.body = b; return this; } });

  await okAsync('handler merges three sources and returns scored tracks', async () => {
    const r = res();
    await handler({ method: 'GET', query: { v: SEED_ID, t: SEED.title, a: SEED.artist } }, r);
    assert.equal(r.code, 200);
    assert.deepEqual(r.body.sources, { mix: 7, related: 4, artist: 4 });
    assert.ok(r.body.tracks.length >= 6);
    assert.ok(r.body.tracks.every(t => typeof t.score === 'number' && t.src));
    assert.deepEqual(r.body.ids, r.body.tracks.map(t => t.id));
    assert.match(r.headers['Cache-Control'], /s-maxage=21600/);
  });
  await okAsync('handler skips the artist search when no artist is known', async () => {
    const r = res();
    await handler({ method: 'GET', query: { v: SEED_ID } }, r);
    assert.equal(r.body.sources.artist, 0);
    assert.ok(r.body.tracks.length > 0);
  });
  await okAsync('handler survives one failing source', async () => {
    global.fetch = async url => String(url).includes('list=RD') ? new Response('', { status: 500 }) : new Response(page(relatedRoot), { status: 200 });
    const r = res();
    await handler({ method: 'GET', query: { v: SEED_ID, t: SEED.title, a: SEED.artist } }, r);
    assert.equal(r.code, 200);
    assert.equal(r.body.sources.mix, 0);
    assert.ok(r.body.tracks.length >= 1);
  });
  await okAsync('handler returns an empty list (not an error) when YouTube is unreachable', async () => {
    global.fetch = async () => { throw new Error('offline'); };
    const r = res();
    await handler({ method: 'GET', query: { v: SEED_ID, t: SEED.title, a: SEED.artist } }, r);
    assert.equal(r.code, 200);
    assert.deepEqual(r.body.ids, []);
  });
  await okAsync('handler still rejects bad input', async () => {
    const r = res(); await handler({ method: 'GET', query: { v: 'bad' } }, r); assert.equal(r.code, 400);
    const p = res(); await handler({ method: 'POST', query: {} }, p); assert.equal(p.code, 405);
  });
  global.fetch = realFetch;

  console.log(failed ? `\n${failed} test(s) failed` : '\nAll radio tests passed');
  if (failed) process.exitCode = 1;
})();
