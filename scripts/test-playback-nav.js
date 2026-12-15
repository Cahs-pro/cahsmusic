#!/usr/bin/env node
'use strict';
/* Task 1 test: "Əvvəlki" (#b-prev) and "Oynat / Dayandır" (#b-play) behave like "Növbəti" (#b-next)
   when no song is selected. Real index.html + all scripts in jsdom, fake YouTube player. */
const assert = require('node:assert/strict');
const { loadApp, sleep } = require('./lib/harness');

let failed = 0;
const ok = async (name, fn) => {
  try { await fn(); console.log('PASS  ' + name); }
  catch (e) { failed++; console.error('FAIL  ' + name + '\n      ' + (e && e.message)); }
};
const btn = (d, id) => d.getElementById(id);
const isOff = b => b.disabled === true && b.getAttribute('aria-disabled') === 'true' && b.classList.contains('mu-nav-off') && !!b.title;
const isOn = b => b.disabled === false && b.getAttribute('aria-disabled') === 'false' && !b.classList.contains('mu-nav-off') && !b.hasAttribute('title');
const key = (w, k) => w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const ytCalls = w => w.__ytCalls.filter(c => c[0] !== 'setVolume').map(c => c[0]);

(async () => {
  const app = await loadApp({});
  const { window: w, document: d } = app;
  await ok('app loads in jsdom without script errors', () => assert.deepEqual(app.errors, []));
  await ok('precondition: no song selected, fake YT player ready', () => { assert.equal(w.eval('S.idx'), -1); assert.equal(w.eval('S.ytOk'), true); });

  await ok('no song: #b-prev, #b-play and #b-next are disabled with aria-disabled, dim class and explanatory title', () => {
    for (const id of ['b-prev', 'b-play', 'b-next']) assert.ok(isOff(btn(d, id)), id + ' not fully disabled');
  });
  await ok('no song: titles differ per button and are not empty', () => {
    const t = ['b-prev', 'b-play', 'b-next'].map(id => btn(d, id).title);
    assert.equal(new Set(t).size, 3);
  });

  await ok('no song: click() on #b-prev and #b-play does nothing', () => {
    btn(d, 'b-prev').click(); btn(d, 'b-play').click();
    for (const id of ['b-prev', 'b-play']) btn(d, id).dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
    assert.equal(w.eval('S.idx'), -1); assert.deepEqual(ytCalls(w), []);
  });
  await ok('no song: Space, K, k, P, p, N shortcuts do nothing', () => {
    for (const k of [' ', 'k', 'K', 'p', 'P', 'n', 'N']) key(w, k);
    assert.equal(w.eval('S.idx'), -1); assert.deepEqual(ytCalls(w), []);
  });
  await ok('no song: MediaSession play / pause / previoustrack / nexttrack do nothing', () => {
    const ms = w.navigator.mediaSession;
    const hits = [];
    for (const a of ['play', 'pause', 'previoustrack', 'nexttrack']) ms.setActionHandler(a, () => hits.push(a));
    for (const a of ['play', 'pause', 'previoustrack', 'nexttrack']) ms.__handlers[a]();
    assert.deepEqual(hits, [], 'handlers fired: ' + hits);
    assert.equal(w.eval('S.idx'), -1); assert.deepEqual(ytCalls(w), []);
  });
  await ok('MediaSession wrapper keeps working for other actions (seekto passes through)', () => {
    const ms = w.navigator.mediaSession; let n = 0;
    ms.setActionHandler('seekto', () => n++); ms.__handlers.seekto(); assert.equal(n, 1);
  });

  await ok('language change updates titles of disabled buttons immediately (ru, en, az)', () => {
    const seen = {};
    for (const l of ['ru', 'en', 'az']) { w.eval(`LANG=${JSON.stringify(l)}; refreshLanguageUI()`); seen[l] = ['b-prev', 'b-play', 'b-next'].map(id => btn(d, id).title); }
    assert.match(seen.ru[1], /Сначала/); assert.match(seen.en[1], /Pick a song/); assert.match(seen.az[1], /mahnı seç/);
    assert.match(seen.ru[0], /Нет предыдущей/); assert.match(seen.en[0], /No previous/);
  });

  // ── select a song: buttons must be enabled in the same tick (no 500 ms wait) ──
  w.__ytCalls.length = 0;
  const song = w.eval('S.list[0]');
  w.playSong(song);                                          // intentionally not awaited and no sleep
  await ok('song selected: #b-prev and #b-play enable IMMEDIATELY (same tick, no 500 ms wait)', () => {
    assert.ok(isOn(btn(d, 'b-prev')), 'b-prev still off'); assert.ok(isOn(btn(d, 'b-play')), 'b-play still off');
    assert.equal(w.eval('S.idx'), 0);
  });
  await ok('song selected: #b-next stays disabled when there is no context/queue (existing behaviour kept)', () => assert.ok(isOff(btn(d, 'b-next'))));
  await sleep(40);
  await ok('song selected: YouTube player was asked to load the song', () => assert.ok(ytCalls(w).includes('loadVideoById')));

  await ok('song selected: #b-play click toggles playback (playVideo)', () => {
    w.__ytCalls.length = 0; btn(d, 'b-play').click(); assert.deepEqual(ytCalls(w), ['playVideo']);
  });
  await ok('song selected: Space and K toggle playback', () => {
    w.__ytCalls.length = 0; key(w, ' '); key(w, 'k'); assert.deepEqual(ytCalls(w), ['playVideo', 'playVideo']);
  });
  await ok('song selected: #b-prev click restarts the song (nothing earlier to go back to)', () => {
    w.__ytCalls.length = 0; btn(d, 'b-prev').click(); assert.ok(ytCalls(w).includes('seekTo'));
  });
  await ok('song selected: P shortcut works', () => { w.__ytCalls.length = 0; key(w, 'p'); assert.ok(ytCalls(w).includes('seekTo')); });
  await ok('song selected: MediaSession handlers fire', () => {
    const ms = w.navigator.mediaSession; const hits = [];
    for (const a of ['play', 'pause', 'previoustrack']) ms.setActionHandler(a, () => hits.push(a));
    for (const a of ['play', 'pause', 'previoustrack']) ms.__handlers[a]();
    assert.deepEqual(hits, ['play', 'pause', 'previoustrack']);
  });

  await ok('once a list context is set, #b-next enables (same mechanism as before)', async () => {
    w.MU_NAV.setContext(w.eval('S.list.slice(0,3)')); assert.ok(isOn(btn(d, 'b-next')));
  });
  await ok('title attribute is removed again when buttons are enabled', () => {
    for (const id of ['b-prev', 'b-play', 'b-next']) assert.equal(btn(d, id).hasAttribute('title'), false);
  });
  // ───────── "Növbəti" heç vaxt siyahının əvvəlinə ("Shape of You") sıçramamalıdır ─────────
  const mk = (id, t) => ({ videoId: id, title: t, artist: 'Test Artist', thumb: '' });
  const A = mk('aaaaaaaaaaa', 'List A'), B = mk('bbbbbbbbbbb', 'List B'), C = mk('ccccccccccc', 'List C'), X = mk('xxxxxxxxxxx', 'Lone X');
  const title = w2 => w2.eval('S.list[S.idx] && S.list[S.idx].title');
  const first = w => w.eval('S.list[0].title');
  const fresh = async (fetchImpl) => loadApp(fetchImpl ? { fetch: fetchImpl } : {});

  await ok('Next: a single song chosen from search/card (no list) → Next is disabled, nextSong() does nothing (does not jump to S.list[0])', async () => {
    const a = await fresh(); const w2 = a.window; const f0 = first(w2);
    w2.playSong(X); await sleep(40);
    assert.equal(w2.MU_NAV.canNext(), false); assert.equal(a.document.getElementById('b-next').disabled, true);
    w2.nextSong(); await sleep(60); assert.equal(title(w2), 'Lone X'); assert.notEqual(title(w2), f0);
    key(w2, 'n'); await sleep(40); assert.equal(title(w2), 'Lone X'); a.close();
  });
  await ok('Next: list context → next song in THAT list, wraps inside the list (never into S.list)', async () => {
    const a = await fresh(); const w2 = a.window;
    w2.MU_NAV.setContext([A, B, C]); w2.playSong(A); await sleep(40);
    const nb = () => a.document.getElementById('b-next');
    nb().click(); await sleep(60); assert.equal(title(w2), 'List B'); nb().click(); await sleep(60); assert.equal(title(w2), 'List C');
    nb().click(); await sleep(60); assert.equal(title(w2), 'List A', 'must wrap inside the list'); a.close();
  });
  await ok('Next: an old list context is dropped when a song is picked elsewhere (card / search) — even if that song is in the old list', async () => {
    const a = await fresh(); const w2 = a.window;
    w2.MU_NAV.setContext([A, B, C]); w2.playSong(C); await sleep(3300);       // setContext grace period (3 s) expires
    w2.playSong(B); await sleep(40);                                           // picked via a card: no setContext call
    assert.equal(w2.MU_NAV.canNext(), false); assert.equal(a.document.getElementById('b-next').disabled, true);
    w2.nextSong(); await sleep(60); assert.equal(title(w2), 'List B'); a.close();
  });
  await ok('Next: user queue has priority and keeps the list context afterwards', async () => {
    const a = await fresh(); const w2 = a.window;
    w2.MU_NAV.setContext([A, B, C]); w2.playSong(A); await sleep(40);
    w2.eval('S.queue=[{videoId:"qqqqqqqqqqq",title:"Queued",artist:"q",thumb:""}]');
    a.document.getElementById('b-next').click(); await sleep(60); assert.equal(title(w2), 'Queued'); a.close();
  });
  await ok('Next with radio ON: radio picks a RELATED song (not S.list order, not S.list[0]), also in the middle of the list and with shuffle on', async () => {
    const related = [{ id: 'rrrrrrrrrr1', title: 'Related One', artist: 'Rel Artist', duration: 200 }, { id: 'rrrrrrrrrr2', title: 'Related Two', artist: 'Other Artist', duration: 210 }];
    const f = async u => String(u).includes('/api/related') ? { ok: true, status: 200, json: async () => ({ tracks: related }), text: async () => '', headers: { get: () => '' } } : { ok: false, status: 503, json: async () => ({}), text: async () => '', headers: { get: () => '' } };
    for (const [label, setup] of [['last position', w2 => w2.playSong(X)], ['middle of S.list', w2 => w2.playSong(w2.eval('S.list[5]'))], ['shuffle on', w2 => { w2.eval('S.shuffle=true'); w2.playSong(X); }]]) {
      const a = await fresh(f); const w2 = a.window; w2.MU_EXTRAS.setRadio(true); setup(w2); await sleep(60);
      assert.equal(a.document.getElementById('b-next').disabled, false, label);
      a.document.getElementById('b-next').click(); await sleep(400);
      assert.match(title(w2), /^Related (One|Two)$/, label + ': got ' + title(w2)); a.close();
    }
  });
  await ok('Next with radio ON and nothing found anywhere: the current song stays (no jump to S.list[0])', async () => {
    const a = await fresh(); const w2 = a.window;
    w2.eval('SONGS.length=0'); w2.MU_EXTRAS.setRadio(true); w2.playSong(X); await sleep(60);
    a.document.getElementById('b-next').click(); await sleep(400); assert.equal(title(w2), 'Lone X'); a.close();
  });
  await ok('Next with radio ON, no related songs available: radio picks from the LISTENING HISTORY (never the current song, no repeats), not from the default catalog', async () => {
    const a = await fresh(); const w2 = a.window;
    w2.eval('SONGS.length=0');                                                       // no catalog fallback either
    await w2.eval('(async()=>{for(const [id,t] of [["hhhhhhhhhh1","Hist One"],["hhhhhhhhhh2","Hist Two"],["hhhhhhhhhh3","Hist Three"]]) await ldb.history.add({videoId:id,title:t,artist:"Hist Artist "+t,thumb:"",playedAt:Date.now()-1000});})()');
    w2.MU_EXTRAS.setRadio(true); w2.playSong(X); await sleep(80);
    const seen = [];
    for (let i = 0; i < 3; i++) { a.document.getElementById('b-next').click(); await sleep(450); seen.push(title(w2)); }
    assert.ok(seen.every(t => /^Hist (One|Two|Three)$/.test(t)), 'got ' + seen);
    assert.equal(new Set(seen).size, 3, 'history songs repeated: ' + seen);
    a.close();
  });
  await ok('radio history fallback message exists in az / en / ru', async () => {
    const a = await fresh(); const w2 = a.window; const msgs = [];
    for (const l of ['az', 'en', 'ru']) { w2.eval(`LANG=${JSON.stringify(l)};refreshLanguageUI()`); }
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'extras.js'), 'utf8');
    assert.equal((src.match(/radioHistory:/g) || []).length, 3); a.close();
  });
  await ok('no leftover script errors after the whole run', () => assert.deepEqual(app.errors, []));

  app.close();
  console.log(failed ? `\n${failed} test(s) FAILED` : '\nAll playback-nav tests passed');
  process.exit(failed ? 1 : 0);
})();
