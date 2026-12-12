#!/usr/bin/env node
'use strict';
/* Friends test: every friend must be visible (no inner scroll box, no dropped friends), sorted, filterable,
   and present in the leaderboard and the "send song" picker. Real index.html + modules in jsdom, fake Firebase. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadApp, sleep } = require('./lib/harness');
const rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

let failed = 0;
const ok = async (name, fn) => { try { await fn(); console.log('PASS  ' + name); } catch (e) { failed++; console.error('FAIL  ' + name + '\n      ' + (e && e.message)); } };

const NOW = 1797000000000, N = 30;
const seed = { users: { u_me: { uid: 'u_me', name: 'Me Tester', email: 'me@example.com' } }, friends: { u_me: {} }, stats: {} };
for (let i = 1; i <= N; i++) {
  const id = 'u_f' + String(i).padStart(2, '0');
  seed.friends.u_me[id] = true;
  seed.users[id] = { uid: id, name: 'Friend ' + String(i).padStart(2, '0'), email: `f${i}@example.com`, online: i % 7 === 0, weekPlays: { week: 'x', plays: i } };
}
delete seed.users.u_f05.uid;                                   // profile without a uid field must not drop the friend
seed.friends.u_me.u_ghost = true;                              // friend whose profile no longer exists (deleted account): not shown
seed.friends.u_me.u_bad = true; seed.users.u_bad = { uid: 'u_bad', name: 'Unreadable' };   // profile read fails: still shown
const visibleIds = Object.keys(seed.friends.u_me).filter(k => k !== 'u_ghost');

(async () => {
  const app = await loadApp({ fb: { user: { uid: 'u_me', displayName: 'Me Tester', email: 'me@example.com', photoURL: '' }, seed, failGet: ['users/u_bad'] }, settleMs: 250 });
  const { window: w, document: d } = app;
  const rows = () => [...d.querySelectorAll('#fr-list .frrow')];

  await ok(`all ${visibleIds.length} friends are listed (profile without uid, unreadable profile included; deleted account excluded)`, () => {
    assert.equal(rows().length, visibleIds.length);
    assert.deepEqual(rows().map(r => r.dataset.uid).sort(), visibleIds.slice().sort());
    assert.ok(!rows().some(r => r.dataset.uid === 'u_ghost'));
  });
  await ok('the friends tab shows the total count', () => assert.match(d.getElementById('tl-fr').textContent, new RegExp('\\(' + visibleIds.length + '\\)')));
  await ok('there is no inner scroll box: the stylesheet has no max-height on .frlist / .rqlist and the picker', () => {
    const css = rd('index.html'); const m = css.match(/\.frlist,\.rqlist\{[^}]*\}/); assert.ok(m, 'rule not found'); assert.ok(!/max-height|overflow/.test(m[0]), m[0]);
    assert.ok(!/\.mu-sp-frs\{[^}]*max-height/.test(rd('social-plus.js')));
    assert.ok(!/frlist[^{]*\{[^}]*max-height/.test(css.replace(/\.frlist,\.rqlist\{[^}]*\}/, '')));
  });
  await ok('online friends come first, then alphabetical order', () => {
    const online = rows().map(r => !!r.querySelector('.ondot'));
    const firstOffline = online.indexOf(false); assert.ok(firstOffline > 0);
    assert.ok(online.slice(firstOffline).every(x => !x), 'an online friend appears after an offline one');
    const names = rows().slice(firstOffline).map(r => r.querySelector('.frname').textContent);
    const sorted = names.slice().sort((a, b) => a.localeCompare(b, 'az', { sensitivity: 'base' })); assert.deepEqual(names, sorted);
  });
  await ok('filter box appears for long lists and filters by name; clearing it restores everyone', async () => {
    const f = d.getElementById('fr-filter'); assert.notEqual(f.style.display, 'none'); assert.ok(f.placeholder);
    f.value = 'friend 1'; f.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.ok(rows().length > 0 && rows().length < visibleIds.length && rows().every(r => /friend 1/i.test(r.querySelector('.frname').textContent)));
    f.value = 'zzzz'; f.dispatchEvent(new w.Event('input', { bubbles: true })); assert.equal(rows().length, 0); assert.ok(d.querySelector('#fr-list p'));
    f.value = ''; f.dispatchEvent(new w.Event('input', { bubbles: true })); assert.equal(rows().length, visibleIds.length);
  });
  await ok('clicking any friend (also the one without a uid field) opens the chat with that friend', async () => {
    const r = rows().find(x => x.dataset.uid === 'u_f05'); r.click(); await sleep(60);
    assert.equal(w.eval('S.chatUid'), 'u_f05');
  });
  await ok('a new friend appears live and listeners are not duplicated (2 per friend, however often the list refreshes)', async () => {
    const fb = w.__fb; const before = fb.listenerCount('users/u_f01/online');
    fb.root.users.u_new = { uid: 'u_new', name: 'Newcomer', email: 'n@example.com' };
    await w.firebase.database().ref('friends/u_me/u_new').set(true); await sleep(200);
    assert.ok(rows().some(r => r.dataset.uid === 'u_new'));
    assert.equal(fb.listenerCount('users/u_f01/online'), 1); assert.equal(before, 1);
    assert.equal(fb.listenerCount('users/u_new/online'), 1); assert.equal(rows().length, visibleIds.length + 1);
  });
  await ok('leaderboard lists me and EVERY friend', async () => {
    await w.MU_EXTRAS.openBoard(); await sleep(250);
    const names = [...d.querySelectorAll('#m-board-b .mu-board-row .mu-bname')].map(x => x.textContent);
    assert.equal(names.length, visibleIds.length + 1 + 1, 'rows: ' + names.length);   // friends + newcomer + me
    for (const n of ['Friend 01', 'Friend 05', 'Friend 30', 'Newcomer']) assert.ok(names.includes(n), n + ' missing');
    assert.ok(names.some(n => /Me Tester/.test(n)));
  });
  await ok('"send a song" picker lists every friend (no scroll box)', async () => {
    w.eval('closeM("m-board")'); await w.MU_SOCIAL.openSend({}); await sleep(120);
    const boxes = d.querySelectorAll('#m-mu-send-b .mu-sp-fr input[data-uid]'); assert.equal(boxes.length, visibleIds.length + 1);
  });
  await ok('language switch keeps the list complete and re-translates the filter placeholder / count', async () => {
    w.eval('closeM("m-mu-send")');
    const az = d.getElementById('fr-filter').placeholder; w.eval('LANG="en";localStorage.setItem("mu_lang",LANG);refreshLanguageUI()'); await sleep(60);
    assert.notEqual(d.getElementById('fr-filter').placeholder, az); assert.equal(rows().length, visibleIds.length + 1); assert.match(d.getElementById('tl-fr').textContent, /Friends \(\d+\)/);
  });
  await ok('no script errors', () => assert.deepEqual(app.errors.map(e => e.slice(0, 200)), []));
  app.close();
  console.log(failed ? `\n${failed} test(s) FAILED` : '\nAll friends tests passed');
  process.exit(failed ? 1 : 0);
})();
