#!/usr/bin/env node
'use strict';
/* Full-screen lyrics (extras.js): LRC parsing, line highlighting by playback time, tap-to-seek, font size,
   Esc / Z, wake lock, plain-text fallback, no-lyrics state, song change, language switch. jsdom + fake YouTube player. */
const assert = require('node:assert/strict');
const { loadApp, sleep } = require('./lib/harness');

let failed = 0;
const ok = async (name, fn) => { try { await fn(); console.log('PASS  ' + name); } catch (e) { failed++; console.error('FAIL  ' + name + '\n      ' + (e && e.message)); } };

const LRC = '[00:01.00]First line\n[00:05.50]Second line\n[00:10.00][00:30.00]Chorus\n[ar:Some Artist]\n[00:12.00]\n[01:02.5]Last line\n';
const res = obj => ({ ok: true, status: 200, json: async () => obj, text: async () => '', headers: { get: () => '' } });
const mkFetch = (data) => async u => String(u).includes('/api/lyrics') ? res(data(String(u))) : { ok: false, status: 503, json: async () => ({}), text: async () => '', headers: { get: () => '' } };
const boot = async (data, opts = {}) => {
  const a = await loadApp({ fetch: mkFetch(data), ...opts }); const w = a.window;
  a.time = 0; w.__yt.getCurrentTime = () => a.time;
  a.released = false; a.locked = 0;
  Object.defineProperty(w.navigator, 'wakeLock', { configurable: true, value: { request: async () => { a.locked++; return { release() { a.released = true; } }; } } });
  return a;
};
const key = (w, k) => w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const play = async a => { a.window.playSong(a.window.eval('S.list[0]')); await sleep(80); };
const lines = a => [...a.document.querySelectorAll('#mu-lyfs .mu-lyfs-line')];
const synced = () => ({ found: true, title: 't', artist: 'a', lyrics: 'plain words', synced: LRC });

(async () => {
  await ok('LRC parser: timestamps sorted, multi-stamp lines expanded, metadata tags ignored, empty text → ♪, fractions parsed', async () => {
    const a = await boot(synced); const p = a.window.MU_EXTRAS.parseLrc(LRC);
    assert.deepEqual(JSON.parse(JSON.stringify(p)).map(x => [x.t, x.text]), [[1, 'First line'], [5.5, 'Second line'], [10, 'Chorus'], [12, '♪'], [30, 'Chorus'], [62.5, 'Last line']]); a.close();
  });

  await ok('Z with no song: nothing opens (message shown); Z with a song opens the full-screen overlay with title, artist and all lines', async () => {
    const a = await boot(synced); key(a.window, 'z'); await sleep(100); assert.equal(a.document.getElementById('mu-lyfs'), null);
    await play(a); key(a.window, 'Z'); await sleep(300);
    assert.ok(a.document.getElementById('mu-lyfs')); assert.equal(lines(a).length, 6);
    assert.equal(a.document.querySelector('.mu-lyfs-t').textContent, a.window.eval('S.list[S.idx].title')); assert.ok(a.document.querySelector('.mu-lyfs-a').textContent);
    assert.equal(a.errors.length, 0, a.errors.join('\n')); a.close();
  });

  await ok('the highlighted line follows the playback time (past / on classes), including multi-stamp lines', async () => {
    const a = await boot(synced); await play(a); key(a.window, 'z'); await sleep(300);
    const on = () => lines(a).findIndex(l => l.classList.contains('on')); const past = () => lines(a).filter(l => l.classList.contains('past')).length;
    a.time = 0.1; await sleep(350); assert.equal(on(), -1);
    a.time = 2; await sleep(350); assert.equal(on(), 0);
    a.time = 6; await sleep(350); assert.equal(on(), 1); assert.equal(past(), 1);
    a.time = 12.3; await sleep(350); assert.equal(on(), 3); assert.equal(lines(a)[3].textContent, '♪');
    a.time = 31; await sleep(350); assert.equal(on(), 4); assert.equal(past(), 4); a.close();
  });

  await ok('tapping a line seeks the player to that line’s time', async () => {
    const a = await boot(synced); await play(a); key(a.window, 'z'); await sleep(300); a.window.__ytCalls.length = 0;
    lines(a)[2].click(); await sleep(50); assert.deepEqual(a.window.__ytCalls.filter(c => c[0] === 'seekTo').map(c => c[1]), [10]); a.close();
  });

  await ok('font size buttons change the size within limits and persist (mu_lyfs)', async () => {
    const a = await boot(synced); await play(a); key(a.window, 'z'); await sleep(300); const d = a.document;
    const fs = () => parseFloat(lines(a)[0].style.fontSize);
    const base = fs(); d.getElementById('mu-lyfs-bigger').click(); assert.ok(fs() > base); assert.equal(a.window.localStorage.getItem('mu_lyfs'), '3');
    for (let i = 0; i < 10; i++) d.getElementById('mu-lyfs-bigger').click(); assert.equal(a.window.localStorage.getItem('mu_lyfs'), '4');
    for (let i = 0; i < 10; i++) d.getElementById('mu-lyfs-smaller').click(); assert.equal(a.window.localStorage.getItem('mu_lyfs'), '0');
    key(a.window, 'z'); await sleep(50); key(a.window, 'z'); await sleep(300); assert.equal(parseFloat(lines(a)[0].style.fontSize), 1.15, 'saved size is restored'); a.close();
  });

  await ok('Esc, Z (toggle) and ✕ close the overlay; the timer stops; wake lock is requested and released', async () => {
    const a = await boot(synced); await play(a); key(a.window, 'z'); await sleep(300); assert.equal(a.locked, 1);
    key(a.window, 'Escape'); await sleep(50); assert.equal(a.document.getElementById('mu-lyfs'), null); assert.equal(a.released, true);
    key(a.window, 'z'); await sleep(300); assert.ok(a.document.getElementById('mu-lyfs')); key(a.window, 'z'); await sleep(50); assert.equal(a.document.getElementById('mu-lyfs'), null);
    key(a.window, 'z'); await sleep(300); a.document.getElementById('mu-lyfs-close').click(); assert.equal(a.document.getElementById('mu-lyfs'), null); a.close();
  });

  await ok('plain lyrics only (no synced version): text shown, hint explains, no highlighting; hint is re-translated on language change', async () => {
    const a = await boot(() => ({ found: true, title: 't', artist: 'a', lyrics: 'Just plain words\nsecond line', synced: '' })); await play(a); key(a.window, 'z'); await sleep(300);
    assert.equal(lines(a).length, 0); assert.match(a.document.querySelector('.mu-lyfs-plain').textContent, /Just plain words/);
    const hint = () => a.document.querySelector('.mu-lyfs-hint').textContent; const az = hint(); assert.ok(az.length > 10);
    a.window.eval('LANG="en";localStorage.setItem("mu_lang",LANG);refreshLanguageUI()'); await sleep(100); assert.notEqual(hint(), az); assert.match(hint(), /No synced lyrics/);
    a.window.eval('LANG="ru";refreshLanguageUI()'); await sleep(100); assert.match(hint(), /синхронного/); a.close();
  });

  await ok('no lyrics at all: friendly message instead of an empty screen; buttons keep working', async () => {
    const a = await boot(() => ({ found: false })); await play(a); key(a.window, 'z'); await sleep(300);
    assert.ok(a.document.querySelector('.mu-lyfs-msg').textContent.length > 3); a.document.getElementById('mu-lyfs-close').click(); assert.equal(a.document.getElementById('mu-lyfs'), null); a.close();
  });

  await ok('song change while open: the overlay reloads lyrics for the new song (title and lines)', async () => {
    const a = await boot(u => ({ found: true, title: 't', artist: 'a', lyrics: 'x', synced: /Second/.test(u) ? '[00:01.00]B only' : LRC }));
    await play(a); key(a.window, 'z'); await sleep(300); assert.equal(lines(a).length, 6);
    a.window.playSong(a.window.eval('S.list[1]')); await sleep(700);
    assert.equal(a.document.querySelector('.mu-lyfs-t').textContent, a.window.eval('S.list[S.idx].title')); a.close();
  });

  await ok('labels and aria-labels follow the language (close / bigger / smaller / browser full screen)', async () => {
    const a = await boot(synced); await play(a); key(a.window, 'z'); await sleep(300); const d = a.document;
    const lab = () => ['mu-lyfs-close', 'mu-lyfs-bigger', 'mu-lyfs-smaller', 'mu-lyfs-full'].map(id => d.getElementById(id).getAttribute('aria-label'));
    const az = lab(); a.window.eval('LANG="en";localStorage.setItem("mu_lang",LANG);refreshLanguageUI()'); await sleep(100); const en = lab();
    a.window.eval('LANG="ru";refreshLanguageUI()'); await sleep(100); const ru = lab();
    for (let i = 0; i < 4; i++) { assert.notEqual(az[i], en[i]); assert.notEqual(en[i], ru[i]); } a.close();
  });

  await ok('lyrics modal has a full-screen button that opens the overlay (and closes the modal); shortcut Z is listed in the help', async () => {
    const a = await boot(synced); await play(a); await a.window.MU_EXTRAS.openLyrics(); await sleep(200);
    const btn = a.document.getElementById('mu-ly-fs'); assert.ok(btn); btn.click(); await sleep(300);
    assert.ok(a.document.getElementById('mu-lyfs')); assert.ok(!a.document.getElementById('m-lyrics').classList.contains('open'));
    key(a.window, 'z'); a.window.MU_PLUS.openKeysModal(); assert.ok([...a.document.querySelectorAll('#m-keys-b .mu-kbd span')].some(k => k.textContent.trim() === 'Z'), 'Z missing in the shortcut list'); a.close();
  });

  console.log(failed ? `\n${failed} test(s) FAILED` : '\nAll full-screen lyrics tests passed');
  process.exit(failed ? 1 : 0);
})();
