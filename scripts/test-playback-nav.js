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
  await ok('no leftover script errors after the whole run', () => assert.deepEqual(app.errors, []));

  app.close();
  console.log(failed ? `\n${failed} test(s) FAILED` : '\nAll playback-nav tests passed');
  process.exit(failed ? 1 : 0);
})();
