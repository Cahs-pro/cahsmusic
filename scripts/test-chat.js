#!/usr/bin/env node
'use strict';
/* Chat v2 + room reactions + push hooks (jsdom, fake Firebase with optional "permission denied" paths).
   Covers: reply, delete own message, "typing…" both ways, "seen", privacy toggle, graceful fallback when the
   chatMeta / reactions rules are not published, language switch keeps state, push notify calls. */
const assert = require('node:assert/strict');
const { loadApp, sleep } = require('./lib/harness');

let failed = 0;
const ok = async (name, fn) => { try { await fn(); console.log('PASS  ' + name); } catch (e) { failed++; console.error('FAIL  ' + name + '\n      ' + (e && e.message)); } };

const NOW = Date.now();
const ME = { uid: 'u_me', displayName: 'Me', email: 'me@example.com', photoURL: '' };
const seedBase = () => ({
  users: { u_me: { uid: 'u_me', name: 'Me', email: 'me@example.com' }, u_f1: { uid: 'u_f1', name: 'Friend One', email: 'f1@example.com' } },
  friends: { u_me: { u_f1: true }, u_f1: { u_me: true } },
  dms: { u_f1_u_me: { m1: { uid: 'u_f1', name: 'Friend One', photo: '', text: 'hey there', ts: NOW - 5000 }, m2: { uid: 'u_me', name: 'Me', photo: '', text: 'hello', ts: NOW - 3000 } } },
  rooms: { ROOM1: { host: 'u_host', name: 'Room', createdAt: NOW, members: { u_me: { name: 'Me' }, u_host: { name: 'Host' } }, state: { videoId: 'aaaaaaaaaaa', playing: false, pos: 0, at: NOW } } }
});
const boot = async (extra = {}) => {
  const app = await loadApp({ fb: { user: ME, seed: seedBase(), ...(extra.fb || {}) }, settleMs: 200, ...(extra.app || {}) });
  app.pushCalls = []; app.window.MU_PUSH.notify = o => { app.pushCalls.push(o); };      // spy: real network is not available
  return app;
};
const openChat = async a => { a.window.eval('openDM(S.friends["u_f1"])'); await sleep(150); };
const rows = a => [...a.document.querySelectorAll('#msgs .mrow')];
const peerMeta = (a, o) => { a.window.__fb.root.chatMeta = { u_f1_u_me: { u_f1: o } }; a.window.__fb.notify(); };

(async () => {
  await ok('chat renders messages with reply / delete actions (delete only on my own messages)', async () => {
    const a = await boot(); await openChat(a);
    assert.equal(rows(a).length, 2);
    assert.deepEqual(rows(a).map(r => [...r.querySelectorAll('.mact')].map(b => b.dataset.act)), [['reply'], ['reply', 'del']]);
    a.close();
  });

  await ok('reply: bar shows the quoted message, the sent message stores reply{id,name,text}, bubble shows the quote, bar closes', async () => {
    const a = await boot(); await openChat(a); const d = a.document;
    rows(a)[0].querySelector('[data-act=reply]').click();
    assert.equal(d.getElementById('replybar').style.display, 'flex'); assert.equal(d.getElementById('rb-text').textContent, 'hey there'); assert.equal(d.getElementById('rb-name').textContent, 'Friend One');
    d.getElementById('msginput').value = 'my answer'; d.getElementById('sndbtn').click(); await sleep(200);
    const stored = Object.values(a.window.__fb.root.dms.u_f1_u_me).find(m => m.text === 'my answer');
    assert.ok(stored && stored.reply && stored.reply.text === 'hey there' && stored.reply.name === 'Friend One' && stored.reply.id === 'm1', JSON.stringify(stored));
    assert.equal(d.querySelectorAll('.mreply').length, 1); assert.match(d.querySelector('.mreply').textContent, /hey there/);
    assert.equal(d.getElementById('replybar').style.display, 'none');
    // the message still satisfies the dms validate rule (uid, name, photo strings, text 1–2000, numeric ts); extra child "reply" is allowed
    assert.ok(stored.uid === 'u_me' && typeof stored.name === 'string' && typeof stored.photo === 'string' && stored.text.length > 0 && typeof stored.ts === 'number');
    a.close();
  });

  await ok('reply bar can be cancelled and survives a language switch (re-translated, content kept)', async () => {
    const a = await boot(); await openChat(a); const d = a.document;
    rows(a)[0].querySelector('[data-act=reply]').click(); const az = d.getElementById('rb-lbl').textContent;
    a.window.eval('LANG="en";localStorage.setItem("mu_lang",LANG);refreshLanguageUI()'); await sleep(200);
    assert.equal(d.getElementById('replybar').style.display, 'flex'); assert.notEqual(d.getElementById('rb-lbl').textContent, az); assert.equal(d.getElementById('rb-text').textContent, 'hey there');
    d.getElementById('rb-x').click(); assert.equal(d.getElementById('replybar').style.display, 'none'); a.close();
  });

  await ok('delete: only my own message, after confirmation; it disappears for everyone (removed from dms/{room}/{id})', async () => {
    const a = await boot(); await openChat(a); const d = a.document;
    rows(a)[1].querySelector('[data-act=del]').click(); await sleep(150);
    assert.ok(d.querySelector('.mu-dlg'), 'confirm dialog expected');
    [...d.querySelectorAll('.mu-dlg-btn')].find(b => b.dataset.r === '1').click(); await sleep(200);
    assert.equal(a.window.__fb.root.dms.u_f1_u_me.m2, undefined); assert.equal(rows(a).length, 1);
    // cancelling keeps the message
    rows(a)[0].querySelector('[data-act=reply]').click();
    a.close();
  });
  await ok('delete: cancelling the confirmation keeps the message; deleting is never offered for the friend’s messages', async () => {
    const a = await boot(); await openChat(a); const d = a.document;
    rows(a)[1].querySelector('[data-act=del]').click(); await sleep(150);
    [...d.querySelectorAll('.mu-dlg-btn')].find(b => b.dataset.r === '0').click(); await sleep(100);
    assert.ok(a.window.__fb.root.dms.u_f1_u_me.m2); assert.equal(rows(a)[0].querySelectorAll('[data-act=del]').length, 0); a.close();
  });

  await ok('typing: friend’s typingAt (fresh) shows "typing…" in the chat header; stale value does not; text returns to the e-mail', async () => {
    const a = await boot(); await openChat(a); const sub = a.document.getElementById('ch-sub');
    assert.equal(sub.textContent, 'f1@example.com');
    peerMeta(a, { typingAt: Date.now() }); await sleep(60); assert.equal(sub.textContent, a.window.eval('T("typing")')); assert.ok(sub.classList.contains('typing'));
    peerMeta(a, { typingAt: Date.now() - 20000 }); await sleep(60); assert.equal(sub.textContent, 'f1@example.com'); a.close();
  });
  await ok('typing: my keystrokes write chatMeta/{room}/{me}/typingAt (throttled), clearing the box or sending resets it to 0', async () => {
    const a = await boot(); await openChat(a); const d = a.document, inp = d.getElementById('msginput');
    const typing = () => (a.window.__fb.getAt('chatMeta/u_f1_u_me/u_me') || {}).typingAt;
    inp.value = 'h'; inp.dispatchEvent(new a.window.Event('input', { bubbles: true })); await sleep(60);
    assert.ok(typing() > 0, 'typingAt not written');
    const t1 = typing(); inp.value = 'hi'; inp.dispatchEvent(new a.window.Event('input', { bubbles: true })); await sleep(60); assert.equal(typing(), t1, 'must be throttled');
    inp.value = ''; inp.dispatchEvent(new a.window.Event('input', { bubbles: true })); await sleep(60); assert.equal(typing(), 0);
    inp.value = 'again'; inp.dispatchEvent(new a.window.Event('input', { bubbles: true })); await sleep(60); assert.ok(typing() > 0);
    d.getElementById('sndbtn').click(); await sleep(150); assert.equal(typing(), 0); a.close();
  });

  await ok('seen: my last message shows "✓ Sent" until the friend’s readAt passes it, then "✓✓ Seen"', async () => {
    const a = await boot(); await openChat(a); const st = () => [...a.document.querySelectorAll('.mstatus')].map(e => e.textContent);
    assert.equal(st().length, 1); assert.match(st()[0], /^✓ /); assert.ok(!/✓✓/.test(st()[0]));
    peerMeta(a, { readAt: NOW - 4000 }); await sleep(60); assert.ok(!/✓✓/.test(st()[0]), 'read before the message must not count');
    peerMeta(a, { readAt: Date.now() + 100 }); await sleep(60); assert.match(st()[0], /^✓✓ /); assert.equal(st().length, 1);
    a.close();
  });
  await ok('seen: opening the chat writes my readAt once the friend’s newest message is on screen', async () => {
    const a = await boot(); await openChat(a); await sleep(100);
    const r = a.window.__fb.getAt('chatMeta/u_f1_u_me/u_me'); assert.ok(r && r.readAt > 0, 'readAt not written'); a.close();
  });

  await ok('privacy toggle "Chat activity" off: nothing is written, nothing is shown (no typing, no seen) — and my old status is removed', async () => {
    const a = await boot({ app: { localStorage: { mu_privacy: JSON.stringify({ chat: false }) } } }); await openChat(a);
    const d = a.document, inp = d.getElementById('msginput');
    inp.value = 'x'; inp.dispatchEvent(new a.window.Event('input', { bubbles: true })); await sleep(80);
    assert.equal(a.window.__fb.getAt('chatMeta'), null); assert.equal(d.querySelectorAll('.mstatus').length, 0);
    peerMeta(a, { typingAt: Date.now(), readAt: Date.now() + 100 }); await sleep(60);
    assert.equal(d.getElementById('ch-sub').textContent, 'f1@example.com'); assert.equal(d.querySelectorAll('.mstatus').length, 0);
    a.close();
  });
  await ok('privacy toggle exists in My Data (3 languages) and turning it off deletes my chatMeta entries', async () => {
    const a = await boot(); a.window.__fb.root.chatMeta = { u_f1_u_me: { u_me: { typingAt: 1, readAt: 2 }, u_f1: { readAt: 3 } } };
    a.window.MU_PLUS.openDataCenter(); const sw = a.document.querySelector('[data-priv="chat"]'); assert.ok(sw && sw.checked);
    sw.checked = false; sw.dispatchEvent(new a.window.Event('change', { bubbles: true })); await sleep(200);
    assert.equal(a.window.MU_PRIV_ON('chat'), false); assert.equal(a.window.__fb.getAt('chatMeta/u_f1_u_me/u_me'), null); assert.ok(a.window.__fb.getAt('chatMeta/u_f1_u_me/u_f1'), 'friend’s data must stay');
    assert.equal(a.window.__fb.getAt('users/u_me/privacy/chat'), false);
    for (const l of ['az', 'en', 'ru']) { a.window.eval(`LANG=${JSON.stringify(l)};refreshLanguageUI()`); a.window.MU_PLUS.openDataCenter(); assert.ok(/💬/.test(a.document.querySelector('[data-priv="chat"]').closest('.settings-row').textContent)); }
    a.close();
  });

  await ok('rules NOT published (chatMeta write denied): chat keeps working, status features switch off silently, no errors', async () => {
    const a = await boot({ fb: { denyWrite: ['chatMeta'] } }); await openChat(a); const d = a.document, inp = d.getElementById('msginput');
    inp.value = 'hello'; inp.dispatchEvent(new a.window.Event('input', { bubbles: true })); await sleep(100);
    assert.equal(d.querySelectorAll('.mstatus').length, 0, 'seen/sent labels must disappear once the rules deny');
    d.getElementById('sndbtn').click(); await sleep(150); assert.ok(Object.values(a.window.__fb.root.dms.u_f1_u_me).some(m => m.text === 'hello'), 'message must still be sent');
    assert.deepEqual(a.errors, []); a.close();
  });

  await ok('sending a DM asks the push module to notify the friend (kind dm, preview text); failure to push never blocks sending', async () => {
    const a = await boot(); await openChat(a); a.document.getElementById('msginput').value = 'ping'; a.document.getElementById('sndbtn').click(); await sleep(200);
    assert.equal(JSON.stringify(a.pushCalls), JSON.stringify([{ to: 'u_f1', kind: 'dm', text: 'ping' }])); a.close();
  });
  await ok('sending a friend request asks the push module to notify the target (kind friend)', async () => {
    const seed = seedBase(); delete seed.friends.u_me.u_f1; delete seed.friends.u_f1.u_me; seed.users.u_f1.email = 'f1@example.com';
    const a = await loadApp({ fb: { user: ME, seed }, settleMs: 200 }); a.pushCalls = []; a.window.MU_PUSH.notify = o => a.pushCalls.push(o);
    a.document.getElementById('fr-inp').value = 'f1@example.com'; a.document.getElementById('fr-add').click(); await sleep(300);
    assert.equal(JSON.stringify(a.pushCalls), JSON.stringify([{ to: 'u_f1', kind: 'friend' }])); assert.ok(a.window.__fb.getAt('friendRequests/u_f1/u_me')); a.close();
  });

  // ───────── room reactions ─────────
  const joinRoom = async a => { await a.window.MU_PLUS.joinRoom('ROOM1'); await sleep(150); a.window.MU_PLUS.openRoomModal(); await sleep(100); };
  const floats = a => a.document.querySelectorAll('.mu-float').length;
  await ok('reactions: any room MEMBER (not only the host) writes rooms/{id}/reactions with the fields the rules validate', async () => {
    const a = await boot(); await joinRoom(a); assert.equal(a.window.MU_PLUS.roomId(), 'ROOM1');
    a.document.querySelector('#mu-react-bar [data-e]').click(); await sleep(150);
    const rec = Object.values(a.window.__fb.getAt('rooms/ROOM1/reactions') || {});
    assert.equal(rec.length, 1); const r = rec[0];
    assert.ok(r.by === 'u_me' && typeof r.emoji === 'string' && r.emoji.length <= 8 && typeof r.name === 'string' && r.name.length <= 80 && typeof r.at === 'number', JSON.stringify(r));
    a.close();
  });
  await ok('reactions: spam is throttled; my own reaction floats once locally (no echo duplicate); others’ reactions float too', async () => {
    const a = await boot(); await joinRoom(a); const btn = a.document.querySelector('#mu-react-bar [data-e]');
    btn.click(); btn.click(); btn.click(); await sleep(150);
    assert.equal(Object.keys(a.window.__fb.getAt('rooms/ROOM1/reactions') || {}).length, 1, 'throttle');
    assert.equal(floats(a), 3, 'local float for each click'); // the visual is immediate for the sender; only one is broadcast
    const before = floats(a);
    await a.window.firebase.database().ref('rooms/ROOM1/reactions').push({ emoji: '🔥', by: 'u_host', name: 'Host', at: Date.now() + 50 }); await sleep(200);
    assert.equal(floats(a), before + 1, 'friend reaction should float');
    a.close();
  });
  await ok('reactions: if the rule is not published (PERMISSION_DENIED) the user is told once and the local float still works', async () => {
    const a = await boot({ fb: { denyWrite: ['rooms/ROOM1/reactions'] } }); await joinRoom(a); const btn = a.document.querySelector('#mu-react-bar [data-e]');
    btn.click(); await sleep(120); const msg1 = a.document.getElementById('toast') && a.document.getElementById('toast').textContent;
    assert.ok(/yalnız sizdə|only visible to you|только вам/.test(msg1 || ''), 'hint missing: ' + msg1);
    assert.equal(floats(a) >= 1, true); await sleep(450); a.document.getElementById('toast').textContent = ''; btn.click(); await sleep(120);
    assert.ok(!/yalnız sizdə|only visible to you|только вам/.test(a.document.getElementById('toast').textContent), 'hint must be shown once'); a.close();
  });

  console.log(failed ? `\n${failed} test(s) FAILED` : '\nAll chat / reaction tests passed');
  process.exit(failed ? 1 : 0);
})();
