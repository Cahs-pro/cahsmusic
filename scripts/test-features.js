#!/usr/bin/env node
'use strict';
/* test-features.js — push reply / chess events / friend-listening (server), service-worker reply action,
   and the new UI modules in jsdom: chess.js, smart-playlists.js, mini-wrapped.js, quiz.js. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Module = require('node:module');
const crypto = require('node:crypto');
const { loadApp, sleep } = require('./lib/harness');
const ROOT = path.resolve(__dirname, '..');

let failed = 0;
const ok = async (name, fn) => { try { await fn(); console.log('PASS  ' + name); } catch (e) { failed++; console.error('FAIL  ' + name + '\n      ' + (e && e.message)); } };

// ───────────────────────── Part A: server ─────────────────────────
function makeServer(db0 = {}) {
  const store = JSON.parse(JSON.stringify(db0)); const sent = []; const vapid = []; const failFor = new Map();
  const get = p => p.split('/').filter(Boolean).reduce((n, k) => (n == null ? null : n[k] === undefined ? null : n[k]), store);
  const set = (p, v) => { const ks = p.split('/').filter(Boolean); let n = store; ks.slice(0, -1).forEach(k => { if (typeof n[k] !== 'object' || n[k] === null) n[k] = {}; n = n[k]; }); if (v === null) delete n[ks[ks.length - 1]]; else n[ks[ks.length - 1]] = JSON.parse(JSON.stringify(v)); };
  const ref = p => ({
    get: async () => { const v = get(p); return { exists: () => v !== null, val: () => JSON.parse(JSON.stringify(v)) }; },
    set: async v => set(p, v), remove: async () => set(p, null), child: k => ref(p + '/' + k), push: async v => { const id = '-m' + Math.random().toString(36).slice(2, 12); set(p + '/' + id, v); return ref(p + '/' + id); },
    transaction: async fn => { const nv = fn(get(p)); if (nv === undefined) return { committed: false }; set(p, nv); return { committed: true }; }
  });
  const adminMock = { apps: [], app() { return {}; }, initializeApp() { this.apps.push({}); }, credential: { cert: x => x },
    auth: () => ({ verifyIdToken: async t => { if (!/^tok_/.test(t)) throw new Error('bad token'); return { uid: t.slice(4) }; } }), database: () => ({ ref }) };
  const webpushMock = { setVapidDetails: (...a) => vapid.push(a), sendNotification: async (sub, payload, opts) => { sent.push({ sub, payload: JSON.parse(payload), opts }); const f = failFor.get(sub.endpoint); if (f) { const e = new Error('push failed'); e.statusCode = f; throw e; } } };
  const origLoad = Module._load;
  Module._load = function (req, ...rest) { if (req === 'firebase-admin') return adminMock; if (req === 'web-push') return webpushMock; return origLoad.call(this, req, ...rest); };
  delete require.cache[require.resolve('../api/push.js')];
  const handler = require('../api/push.js');
  Module._load = origLoad;
  return { handler, store, sent, vapid, failFor, get };
}
const call = async (h, { method = 'POST', body, headers = {}, query } = {}) => {
  const res = { code: 200, headers: {}, body: undefined, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; }, end() { return this; } };
  await h({ method, body, headers: { host: 'cahsmusic.vercel.app', ...headers }, query: query || {} }, res); return res;
};
const ENV = { VAPID_PUBLIC_KEY: 'PUBKEY', VAPID_PRIVATE_KEY: 'PRIVKEY', FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ type: 'service_account', project_id: 'x', client_email: 'x@x.iam.gserviceaccount.com', private_key: '-----BEGIN PRIVATE KEY-----\nAAA\n-----END PRIVATE KEY-----\n' }) };
const withEnv = async (env, fn) => { const old = {}; for (const k of ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'FIREBASE_SERVICE_ACCOUNT', 'VAPID_SUBJECT']) { old[k] = process.env[k]; delete process.env[k]; } Object.assign(process.env, env); try { await fn(); } finally { for (const k in old) { if (old[k] === undefined) delete process.env[k]; else process.env[k] = old[k]; } } };
const SUB = (n = 1, extra = {}) => ({ endpoint: 'https://push.example.com/send/' + n, keys: { p256dh: 'p256dh' + n, auth: 'auth' + n }, ...extra });
const FRIENDS = { friends: { u_me: { u_f1: true }, u_f1: { u_me: true }, u_x: { u_f1: true } }, users: { u_me: { name: 'Me Tester' }, u_f1: { name: 'Friend' } } };

const sign = (f, t, e) => crypto.createHmac('sha256', crypto.createHash('sha256').update('mu-reply|PRIVKEY').digest()).update(f + '|' + t + '|' + e).digest('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const tokOf = u => ({ idToken: 'tok_' + u });
const GID = 'g_abc123XY';
const subsOf = (...us) => { const o = {}; us.forEach((u, i) => { o[u] = { ['s' + i]: SUB(i + 1, { lang: 'az', listen: u !== 'u_f2' }) }; }); return o; };
const base = (extra = {}) => ({ ...FRIENDS, pushSubs: subsOf('u_me', 'u_f1'), ...extra });

(async () => {
  /* ═══════════ A) server: reply from notification, chess events, friend-listening ═══════════ */
  await ok('server: a dm notification carries a Reply action and a signed token bound to (recipient → sender)', async () => {
    await withEnv(ENV, async () => {
      const s = makeServer(base()); const r = await call(s.handler, { body: { action: 'notify', ...tokOf('u_me'), to: 'u_f1', kind: 'dm', text: 'hi' } });
      assert.equal(r.code, 200); const p = s.sent[0].payload;
      assert.equal(p.actions.length, 1); assert.deepEqual([p.actions[0].action, p.actions[0].type], ['reply', 'text']); assert.ok(p.actions[0].title && p.actions[0].placeholder && p.sentText);
      assert.equal(p.rt.f, 'u_f1'); assert.equal(p.rt.t, 'u_me'); assert.equal(p.rt.s, sign('u_f1', 'u_me', p.rt.e)); assert.ok(p.rt.e > Date.now() && p.rt.e <= Date.now() + 24 * 3600 * 1000 + 5000);
      const f = makeServer(base()); await call(f.handler, { body: { action: 'notify', ...tokOf('u_me'), to: 'u_f1', kind: 'friend', text: '' } }).catch(() => {});
    });
  });
  await ok('server reply: valid token (no idToken) writes the DM as the replier and pushes the original sender back; the secret never leaves the server', async () => {
    await withEnv(ENV, async () => {
      const s = makeServer(base()); await call(s.handler, { body: { action: 'notify', ...tokOf('u_me'), to: 'u_f1', kind: 'dm', text: 'hi' } });
      const rt = s.sent[0].payload.rt; s.sent.length = 0;
      const r = await call(s.handler, { body: { action: 'reply', rt, text: '  salam!  ' } }); assert.equal(r.code, 200, JSON.stringify(r.body));
      const room = s.get('dms/u_f1_u_me'); const m = Object.values(room); assert.equal(m.length, 1); assert.equal(m[0].uid, 'u_f1'); assert.equal(m[0].name, 'Friend'); assert.equal(m[0].text, 'salam!'); assert.ok(m[0].ts);
      assert.equal(s.sent.length, 1); assert.equal(s.sent[0].sub.endpoint, SUB(1).endpoint); assert.equal(s.sent[0].payload.title, 'Friend'); assert.equal(s.sent[0].payload.body, 'salam!'); assert.equal(s.sent[0].payload.rt.f, 'u_me');
      assert.ok(!JSON.stringify(s.sent).includes('PRIVKEY'));
    });
  });
  await ok('server reply: tampered / expired / far-future / malformed tokens, empty text and ex-friends are all rejected', async () => {
    await withEnv(ENV, async () => {
      const s = makeServer(base()); await call(s.handler, { body: { action: 'notify', ...tokOf('u_me'), to: 'u_f1', kind: 'dm', text: 'hi' } });
      const rt = s.sent[0].payload.rt;
      const bad = async (rt2, text = 'x', code = 400) => { const r = await call(s.handler, { body: { action: 'reply', rt: rt2, text } }); assert.equal(r.code, code, JSON.stringify(rt2) + ' → ' + r.code); };
      await bad({ ...rt, t: 'u_x' }); await bad({ ...rt, f: 'u_x' }); await bad({ ...rt, s: rt.s.slice(0, -2) + 'AA' }); await bad({ ...rt, e: rt.e + 1000 });
      const past = Date.now() - 1000; await bad({ f: 'u_f1', t: 'u_me', e: past, s: sign('u_f1', 'u_me', past) });
      const far = Date.now() + 10 * 24 * 3600 * 1000; await bad({ f: 'u_f1', t: 'u_me', e: far, s: sign('u_f1', 'u_me', far) });
      await bad(null); await bad('x'); await bad({ ...rt, f: 5 }); await bad(rt, '   '); await bad(rt, null);
      assert.equal(Object.keys(s.get('dms/u_f1_u_me') || {}).length, 0);
      const gone = makeServer({ ...base(), friends: { u_me: { u_f1: true } } }); await call(gone.handler, { body: { action: 'reply', rt, text: 'x' } }).then(r => assert.equal(r.code, 403));
      const noKey = await withEnv({}, async () => { const k = makeServer(base()); const r = await call(k.handler, { body: { action: 'reply', rt, text: 'x' } }); assert.equal(r.code, 404); });
    });
  });
  await ok('server reply: very long text is cut to 500 characters, control characters removed, fast repeats are rate limited', async () => {
    await withEnv(ENV, async () => {
      const s = makeServer(base()); await call(s.handler, { body: { action: 'notify', ...tokOf('u_me'), to: 'u_f1', kind: 'dm', text: 'hi' } }); const rt = s.sent[0].payload.rt;
      const a = await call(s.handler, { body: { action: 'reply', rt, text: 'a\u0000b' + 'z'.repeat(900) } }); assert.equal(a.code, 200);
      const t = Object.values(s.get('dms/u_f1_u_me'))[0].text; assert.equal(t.length, 500); assert.ok(!t.includes('\u0000'));
      const b = await call(s.handler, { body: { action: 'reply', rt, text: 'again' } }); assert.equal(b.code, 429); assert.equal(b.body.code, 'rate_limited');
    });
  });

  const chessDb = (g = {}) => base({ chess: { [GID]: { w: 'u_me', b: 'u_f1', by: 'u_me', st: 'invite', n: 0, ...g } } });
  const ev = async (s, as, to, e, text = '') => call(s.handler, { body: { action: 'notify', ...tokOf(as), to, kind: 'chess', gid: GID, ev: e, text } });
  await ok('server chess: invitation / accept / move / draw / end notify only when the game really is in that state; payload deep-links to the game', async () => {
    await withEnv(ENV, async () => {
      let s = makeServer(chessDb());
      let r = await ev(s, 'u_me', 'u_f1', 'invite'); assert.equal(r.code, 200, JSON.stringify(r.body)); assert.equal(s.sent[0].payload.url, '/?pg=chess&g=' + GID); assert.equal(s.sent[0].payload.tag, 'chess-' + GID); assert.equal(s.sent[0].payload.kind, 'chess'); assert.equal(s.sent[0].payload.title, 'Me Tester');
      assert.equal((await ev(makeServer(chessDb()), 'u_f1', 'u_me', 'invite')).code, 400, 'only the creator may announce an invite');
      assert.equal((await ev(makeServer(chessDb()), 'u_me', 'u_f1', 'move')).code, 400, 'no move while only invited');
      s = makeServer(chessDb({ st: 'play', n: 0 })); assert.equal((await ev(s, 'u_f1', 'u_me', 'accept')).code, 200);
      s = makeServer(chessDb({ st: 'play', n: 1, mv: 'e2e4' })); r = await ev(s, 'u_me', 'u_f1', 'move', 'e4'); assert.equal(r.code, 200); assert.match(s.sent[0].payload.body, /^e4 · /);
      assert.equal((await ev(makeServer(chessDb({ st: 'play', n: 1 })), 'u_f1', 'u_me', 'move')).code, 400, 'recipient must be the player to move next');
      assert.equal((await ev(makeServer(chessDb({ st: 'play', n: 2 })), 'u_me', 'u_f1', 'move')).code, 400, 'white moves next at even n');
      assert.equal((await ev(makeServer(chessDb({ st: 'play', n: 2, dr: 'u_me' })), 'u_me', 'u_f1', 'draw')).code, 200);
      assert.equal((await ev(makeServer(chessDb({ st: 'play', n: 2 })), 'u_me', 'u_f1', 'draw')).code, 400, 'no draw offer on record');
      assert.equal((await ev(makeServer(chessDb({ st: 'end', res: '1-0', why: 'checkmate' })), 'u_me', 'u_f1', 'end')).code, 200);
      assert.equal((await ev(makeServer(chessDb({ st: 'play' })), 'u_me', 'u_f1', 'end')).code, 400);
    });
  });
  await ok('server chess: strangers, missing games, malformed ids and unknown events are rejected', async () => {
    await withEnv(ENV, async () => {
      const s = makeServer(chessDb({ st: 'play', n: 1 }));
      assert.equal((await ev(s, 'u_x', 'u_f1', 'move')).code, 403); assert.equal((await ev(s, 'u_me', 'u_x', 'move')).code, 403);
      const none = makeServer(base()); assert.equal((await ev(none, 'u_me', 'u_f1', 'invite')).code, 403);
      for (const body of [{ gid: '../x', ev: 'move' }, { gid: GID, ev: 'hack' }, { gid: undefined, ev: 'move' }, { gid: 'short', ev: 'move' }]) assert.equal((await call(s.handler, { body: { action: 'notify', ...tokOf('u_me'), to: 'u_f1', kind: 'chess', ...body } })).code, 400);
      assert.equal(s.sent.length, 0);
    });
  });

  const NP = { videoId: 'dQw4w9WgXcQ', title: 'Never Gonna Give You Up', artist: 'Rick Astley' };
  const lDb = (extra = {}) => ({ users: { u_me: { name: 'Me Tester', nowPlaying: NP }, u_f1: { name: 'F1' }, u_f2: { name: 'F2' }, u_f3: { name: 'F3' } },
    friends: { u_me: { u_f1: true, u_f2: true, u_f3: true }, u_f1: { u_me: true }, u_f2: { u_me: true } },          // u_f3 does not list u_me back
    pushSubs: { ...subsOf('u_f1', 'u_f2', 'u_f3') }, ...extra });
  await ok('server listen: only mutual friends who switched "notify when friends listen" on get a push; song comes from nowPlaying; deep link plays it', async () => {
    await withEnv(ENV, async () => {
      const s = makeServer(lDb()); const r = await call(s.handler, { body: { action: 'listen', ...tokOf('u_me'), v: NP.videoId } });
      assert.equal(r.code, 200); assert.equal(r.body.sent, 1); assert.equal(s.sent.length, 1); assert.equal(s.sent[0].sub.endpoint, SUB(1).endpoint);
      const p = s.sent[0].payload; assert.equal(p.title, 'Me Tester'); assert.match(p.body, /Never Gonna Give You Up — Rick Astley/); assert.equal(p.url, '/s/' + NP.videoId); assert.equal(p.kind, 'listen'); assert.equal(p.tag, 'listen-u_me');
      const again = await call(s.handler, { body: { action: 'listen', ...tokOf('u_me'), v: NP.videoId } }); assert.equal(again.body.sent, 0); assert.equal(again.body.reason, 'rate_limited'); assert.equal(s.sent.length, 1);
    });
  });
  await ok('server listen: nothing is sent when nowPlaying is hidden (privacy) or differs from the reported video; bad ids are rejected; auth required', async () => {
    await withEnv(ENV, async () => {
      const hidden = makeServer(lDb({ users: { u_me: { name: 'Me' } } })); const a = await call(hidden.handler, { body: { action: 'listen', ...tokOf('u_me'), v: NP.videoId } }); assert.equal(a.body.sent, 0); assert.equal(a.body.reason, 'not_playing'); assert.equal(hidden.sent.length, 0);
      const diff = makeServer(lDb()); const b = await call(diff.handler, { body: { action: 'listen', ...tokOf('u_me'), v: 'AAAAAAAAAAA' } }); assert.equal(b.body.reason, 'not_playing'); assert.equal(diff.sent.length, 0);
      const c = await call(makeServer(lDb()).handler, { body: { action: 'listen', ...tokOf('u_me'), v: 'bad id!' } }); assert.equal(c.code, 400);
      const d = await call(makeServer(lDb()).handler, { body: { action: 'listen', v: NP.videoId } }); assert.ok(d.code === 401 || d.code === 400, 'status ' + d.code);
    });
  });
  await ok('server subscribe: stores the "listen" preference (true only when exactly true)', async () => {
    await withEnv(ENV, async () => {
      const s = makeServer(base({ pushSubs: {} }));
      await call(s.handler, { body: { action: 'subscribe', ...tokOf('u_me'), subscription: SUB(7), lang: 'en', listen: true } });
      await call(s.handler, { body: { action: 'subscribe', ...tokOf('u_f1'), subscription: SUB(8), lang: 'en', listen: 'yes' } });
      assert.equal(Object.values(s.get('pushSubs/u_me'))[0].listen, true); assert.equal(Object.values(s.get('pushSubs/u_f1'))[0].listen, false);
    });
  });

  /* ═══════════ B) service worker: reply action ═══════════ */
  function sandbox(clientsList = [], fetchImpl) {
    const handlers = {}; const shown = []; const opened = []; const posted = []; const navigated = []; const fetched = []; let focused = 0, closedAll = 0;
    const self = { addEventListener: (t, f) => { handlers[t] = f; }, registration: { showNotification: async (t, o) => { shown.push([t, o]); }, getNotifications: async () => [{ close: () => { closedAll++; } }] }, skipWaiting() {},
      clients: { claim() {}, matchAll: async () => clientsList.map(c => ({ ...c, focus: async () => { focused++; }, postMessage: m => posted.push(m), navigate: async u => { navigated.push(u); } })), openWindow: async u => { opened.push(u); } }, location: { origin: 'https://cahsmusic.vercel.app' } };
    const ctx = vm.createContext({ self, caches: { open: async () => ({ addAll: async () => {}, put: async () => {}, match: async () => null }), keys: async () => [], delete: async () => true, match: async () => null },
      fetch: async (u, o) => { fetched.push([u, o]); return fetchImpl ? fetchImpl(u, o) : { ok: true }; }, Response: class {}, Request: class {}, URL, console, Promise, setTimeout: fn => { fn(); return 0; }, clearTimeout });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), ctx, { filename: 'sw.js' });
    const fire = async (type, ev) => { let p; const e = { ...ev, waitUntil: x => { p = x; } }; handlers[type](e); await p; };
    return { handlers, shown, opened, posted, navigated, fetched, fire, focused: () => focused, closedAll: () => closedAll };
  }
  const pushEv = obj => ({ data: { json: () => obj, text: () => '' } });
  const RT = { f: 'u_f1', t: 'u_me', e: Date.now() + 1e6, s: 'SIG' };
  const DMP = { title: 'Me', body: 'hi', tag: 'dm-u_me', url: '/?pg=social&dm=u_me', uid: 'u_me', kind: 'dm', rt: RT, sentText: 'Sent ✓', actions: [{ action: 'reply', type: 'text', title: 'Reply', placeholder: 'Type…' }, { action: 'evil', title: 'x' }] };

  await ok('sw push: a message notification gets exactly one text "Reply" action; payloads without a token get no action buttons', async () => {
    const s = sandbox(); await s.fire('push', pushEv(DMP)); const o = s.shown[0][1];
    assert.equal(o.actions.length, 1); assert.deepEqual(JSON.parse(JSON.stringify(o.actions[0])), { action: 'reply', type: 'text', title: 'Reply', placeholder: 'Type…' }); assert.equal(o.data.rt.s, 'SIG'); assert.equal(o.data.sent, 'Sent ✓');
    const n = sandbox(); await n.fire('push', pushEv({ ...DMP, rt: undefined })); assert.equal(n.shown[0][1].actions, undefined);
    const m = sandbox(); await m.fire('push', pushEv({ ...DMP, rt: { f: 1 } })); assert.equal(m.shown[0][1].actions, undefined);
  });
  await ok('sw notificationclick: typed reply is POSTed to /api/push with the token (no auth header), then a "sent" confirmation replaces the notification', async () => {
    const s = sandbox(); await s.fire('notificationclick', { action: 'reply', reply: '  salam  ', notification: { tag: 'dm-u_me', close() {}, data: { url: '/?pg=social&dm=u_me', rt: RT, sent: 'Sent ✓', title: 'Me', kind: 'dm' } } });
    assert.equal(s.fetched.length, 1); assert.equal(s.fetched[0][0], '/api/push'); const body = JSON.parse(s.fetched[0][1].body); assert.deepEqual([body.action, body.text], ['reply', 'salam']); assert.equal(body.rt.s, 'SIG');
    assert.equal(s.opened.length, 0); assert.equal(s.shown.length, 1); assert.equal(s.shown[0][1].body, 'Sent ✓'); assert.equal(s.shown[0][1].silent, true); assert.equal(s.shown[0][1].tag, 'dm-u_me'); assert.equal(s.closedAll(), 1);
  });
  await ok('sw notificationclick: if sending the reply fails the chat is opened instead; without typed text (desktop, no inline reply) the chat opens as before', async () => {
    const f = sandbox([], async () => ({ ok: false })); await f.fire('notificationclick', { action: 'reply', reply: 'x', notification: { tag: 't', close() {}, data: { url: '/?pg=social&dm=u_me', rt: RT } } }); assert.deepEqual(f.opened, ['/?pg=social&dm=u_me']);
    const t = sandbox([], async () => { throw new Error('offline'); }); await t.fire('notificationclick', { action: 'reply', reply: 'x', notification: { tag: 't', close() {}, data: { url: '/?pg=social&dm=u_me', rt: RT } } }); assert.deepEqual(t.opened, ['/?pg=social&dm=u_me']);
    const n = sandbox([{ focused: false, visibilityState: 'hidden' }]); await n.fire('notificationclick', { action: 'reply', notification: { close() {}, data: { url: '/?pg=social&dm=u_me', uid: 'u_me', kind: 'dm', rt: RT } } });
    assert.equal(n.fetched.length, 0); assert.equal(n.posted[0].type, 'mu-open'); assert.equal(n.focused(), 1);
  });
  await ok('sw notificationclick: "listen" opens the song in the existing window (navigate), chess notifications tell the app which game to open', async () => {
    const l = sandbox([{ focused: false, visibilityState: 'hidden' }]); await l.fire('notificationclick', { notification: { close() {}, data: { url: '/s/dQw4w9WgXcQ', kind: 'listen', uid: 'u_f1' } } }); assert.deepEqual(l.navigated, ['/s/dQw4w9WgXcQ']);
    const c = sandbox([{ focused: false, visibilityState: 'hidden' }]); await c.fire('notificationclick', { notification: { close() {}, data: { url: '/?pg=chess&g=' + GID, kind: 'chess', uid: 'u_f1' } } }); assert.equal(c.posted[0].kind, 'chess'); assert.equal(c.posted[0].url, '/?pg=chess&g=' + GID);
  });

  /* ═══════════ C) pure logic of the new modules + UI in jsdom ═══════════ */
  const ME = { uid: 'u_me', displayName: 'Me', email: 'me@e.com', photoURL: '' };
  const seed = () => ({ users: { u_me: { uid: 'u_me', name: 'Me', email: 'me@e.com' }, u_f1: { uid: 'u_f1', name: 'Friend One', email: 'f1@e.com' } }, friends: { u_me: { u_f1: { uid: 'u_f1', name: 'Friend One' } }, u_f1: { u_me: true } } });
  const boot = async (o = {}) => loadApp({ fb: { user: ME, seed: seed() }, settleMs: 300, ...o });
  const click = (a, el) => el.dispatchEvent(new a.window.MouseEvent('click', { bubbles: true }));
  const sq = (a, n) => a.document.querySelector('#mu-ch-board [data-sq="' + n + '"]');
  const SQ = n => (8 - +n[1]) * 8 + 'abcdefgh'.indexOf(n[0]);

  await ok('new modules are loaded by index.html, cached by the service worker, and the page has Games tabs', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    for (const f of ['chess-engine', 'chess', 'smart-playlists', 'mini-wrapped', 'quiz']) { assert.match(html, new RegExp('<script src="/' + f + '\\.js"></script>')); assert.ok(sw.includes("'/" + f + ".js'"), f + ' missing from SW shell'); }
    assert.ok(html.indexOf('/chess-engine.js') < html.indexOf('/chess.js') && html.indexOf('/features.js') < html.indexOf('/mini-wrapped.js'));
    assert.match(html, /data-pg="chess"/); assert.match(html, /id="mu-games-tabs"/); assert.match(html, /id="mu-qz-root"/);
  });
  await ok('chess UI vs computer: pick a level, play e2–e4 by clicking, the computer answers, undo takes both moves back, state survives a reload (localStorage)', async () => {
    const a = await boot(); const w = a.window; w.switchPage('chess'); await sleep(60);
    assert.equal(a.errors.length, 0, a.errors.join('\n')); assert.ok(a.document.getElementById('mu-ch-root').textContent.length > 20);
    click(a, a.document.querySelector('[data-lv="1"]')); click(a, a.document.querySelector('[data-col="w"]')); click(a, a.document.querySelector('[data-act="startAi"]')); await sleep(60);
    assert.equal(a.document.querySelectorAll('#mu-ch-board .mu-cs').length, 64); assert.equal(a.document.querySelectorAll('#mu-ch-board .mu-cp').length, 32);
    const promo = a.document.getElementById('mu-ch-promo'); assert.equal(promo.hidden, true); assert.equal(w.getComputedStyle(promo).display, 'none', 'promotion overlay must not cover the board (author CSS display:flex would override [hidden])');
    click(a, sq(a, SQ('e2'))); assert.equal(a.document.querySelectorAll('#mu-ch-board .mu-cs.tg').length, 2, 'e3 and e4 highlighted');
    click(a, sq(a, SQ('e4'))); await sleep(900); const G = w.MU_CHESS._state.game;
    assert.equal(G.moves[0].uci, 'e2e4'); assert.equal(G.moves.length, 2, 'computer replied'); assert.equal(G.turn, 'w');
    const saved = JSON.parse(w.localStorage.getItem('mu_chess_ai')); assert.equal(saved.my, 'w'); assert.equal(saved.uci.split(' ').length, 2);
    click(a, a.document.querySelector('[data-act="undo"]')); await sleep(30); assert.equal(w.MU_CHESS._state.game.moves.length, 0);
    click(a, sq(a, SQ('d2'))); click(a, sq(a, SQ('d4'))); await sleep(900); assert.equal(w.MU_CHESS._state.game.moves.length, 2);
    // illegal / opponent piece clicks do nothing
    click(a, sq(a, SQ('a7'))); assert.equal(a.document.querySelectorAll('#mu-ch-board .mu-cs.tg').length, 0);
    a.close();
  });
  await ok('chess UI: history review (◀ ▶ ⏮ ⏭) shows past positions and blocks moves, board can be flipped, resume after reload', async () => {
    const a = await boot(); const w = a.window; w.switchPage('chess'); await sleep(40);
    click(a, a.document.querySelector('[data-lv="1"]')); click(a, a.document.querySelector('[data-col="w"]')); click(a, a.document.querySelector('[data-act="startAi"]')); await sleep(40);
    click(a, sq(a, SQ('e2'))); click(a, sq(a, SQ('e4'))); await sleep(900);
    click(a, a.document.querySelector('[data-act="first"]')); assert.equal(w.MU_CHESS._state.rev, 0); assert.equal(a.document.querySelectorAll('#mu-ch-board .mu-cp').length, 32);
    assert.ok(sq(a, SQ('e2')).querySelector('.mu-cp'), 'pawn back on e2'); click(a, sq(a, SQ('e2'))); assert.equal(a.document.querySelectorAll('#mu-ch-board .mu-cs.tg').length, 0, 'no moves while reviewing');
    click(a, a.document.querySelector('[data-act="last"]')); assert.equal(w.MU_CHESS._state.rev, null);
    const first = a.document.querySelector('#mu-ch-board .mu-cs').dataset.sq; click(a, a.document.querySelector('[data-act="flip"]')); assert.notEqual(a.document.querySelector('#mu-ch-board .mu-cs').dataset.sq, first);
    const store = w.localStorage.getItem('mu_chess_ai'); a.close();
    const b = await boot({ setup: win => win.localStorage.setItem('mu_chess_ai', store) }); b.window.switchPage('chess'); await sleep(60);
    assert.ok(b.document.querySelector('[data-act="resumeAi"]')); click(b, b.document.querySelector('[data-act="resumeAi"]')); await sleep(40); assert.equal(b.window.MU_CHESS._state.game.moves.length, 2); b.close();
  });
  await ok('chess UI online: invitation creates chess/{id} in the shape the security rules expect; both sides then play through the database', async () => {
    const a = await boot({ settleMs: 500 }); const w = a.window; w.switchPage('chess'); await sleep(60);
    const fbd = w.eval('fbD'); w.MU_CHESS._state.pickColor = 'w'; w.MU_CHESS.challenge('u_f1'); await sleep(250);
    const all = (await fbd.ref('chess').get()).val(); const gid = Object.keys(all)[0]; const g = all[gid];
    assert.match(gid, /^[A-Za-z0-9_-]{6,40}$/); assert.deepEqual(Object.keys(g).sort(), ['b', 'bn', 'by', 'n', 'st', 'ts', 'up', 'w', 'wn'].sort()); assert.deepEqual([g.w, g.b, g.by, g.st, g.n], ['u_me', 'u_f1', 'u_me', 'invite', 0]); assert.equal(g.bn, 'Friend One');
    assert.ok(a.document.getElementById('mu-ch-banner').classList.contains('on'), 'waiting-for-answer banner');
    await fbd.ref('chess/' + gid).update({ st: 'play' }); await sleep(120);                                    // friend accepts
    assert.ok(!a.document.getElementById('mu-ch-banner').classList.contains('on'));
    click(a, sq(a, SQ('e2'))); click(a, sq(a, SQ('e4'))); await sleep(200);
    let d = (await fbd.ref('chess/' + gid).get()).val(); assert.equal(d.mv, 'e2e4'); assert.equal(d.n, 1); assert.ok(!('dr' in d) || d.dr == null);
    click(a, sq(a, SQ('d2'))); assert.equal(a.document.querySelectorAll('#mu-ch-board .mu-cs.tg').length, 0, "can't move on the opponent's turn");
    await fbd.ref('chess/' + gid).update({ mv: 'e2e4 e7e5', n: 2, up: Date.now() }); await sleep(150);          // friend answers
    assert.equal(w.MU_CHESS._state.game.moves.length, 2); click(a, sq(a, SQ('g1'))); click(a, sq(a, SQ('f3'))); await sleep(200);
    d = (await fbd.ref('chess/' + gid).get()).val(); assert.equal(d.mv, 'e2e4 e7e5 g1f3'); assert.equal(d.n, 3);
    await fbd.ref('chess/' + gid).update({ mv: 'e2e4 e7e5 g1f3 b8c6', n: 4, dr: 'u_f1' }); await sleep(120);
    assert.ok(a.document.getElementById('mu-ch-banner').classList.contains('on'), 'draw offer banner'); click(a, a.document.querySelector('[data-act="drawNo"]')); await sleep(150);
    assert.ok(((await fbd.ref('chess/' + gid).get()).val().dr) == null, 'declined offer removed');
    w.confirm = () => true; w.MU_UI = undefined; click(a, a.document.querySelector('[data-act="resign"]')); await sleep(250); d = (await fbd.ref('chess/' + gid).get()).val();
    assert.deepEqual([d.st, d.res, d.why], ['end', '0-1', 'resign']); assert.ok(a.document.getElementById('mu-ch-status').textContent.length > 3); assert.equal(a.errors.length, 0, a.errors.join('\n')); a.close();
  });
  await ok('chess UI online: games list (invites / your turn), checkmating move is written together with the result, a corrupted move list is flagged instead of crashing', async () => {
    const a = await boot({ settleMs: 500 }); const w = a.window; w.switchPage('chess'); await sleep(900); const fbd = w.eval('fbD');
    await fbd.ref('chess/g_mate123456').set({ w: 'u_me', b: 'u_f1', wn: 'Me', bn: 'Friend One', by: 'u_me', st: 'play', n: 6, mv: 'e2e4 e7e5 f1c4 b8c6 d1h5 g8f6', ts: 1, up: 2 });
    await fbd.ref('chess/g_bad1234567').set({ w: 'u_me', b: 'u_f1', wn: 'Me', bn: 'Friend One', by: 'u_me', st: 'play', n: 1, mv: 'e2e5', ts: 1, up: 1 });
    await fbd.ref('chess/g_inv1234567').set({ w: 'u_f1', b: 'u_me', wn: 'Friend One', bn: 'Me', by: 'u_f1', st: 'invite', n: 0, ts: 1, up: 3 });
    await fbd.ref('chess/g_other12345').set({ w: 'u_f1', b: 'u_x', wn: 'F', bn: 'X', by: 'u_f1', st: 'play', n: 0, ts: 1, up: 4 });         // not my game: never listed
    await sleep(250); const D = a.document;
    const rows = [...D.querySelectorAll('#mu-ch-list [data-act="open"]')].map(r => r.dataset.gid); assert.deepEqual(rows.sort(), ['g_bad1234567', 'g_inv1234567', 'g_mate123456']);
    assert.ok(D.querySelector('[data-act="acc"][data-gid="g_inv1234567"]'), 'accept button on the received invitation'); assert.ok(D.querySelector('.mu-ch-badge'), 'badge on the nav item');
    click(a, D.querySelector('[data-act="open"][data-gid="g_mate123456"]')); await sleep(200);
    click(a, sq(a, SQ('h5'))); click(a, sq(a, SQ('f7'))); await sleep(250);
    const d = (await fbd.ref('chess/g_mate123456').get()).val(); assert.ok(d.mv.endsWith('h5f7')); assert.deepEqual([d.st, d.res, d.why, d.n], ['end', '1-0', 'checkmate', 7]);
    click(a, D.querySelector('[data-act="home"]')); await sleep(100); click(a, D.querySelector('[data-act="open"][data-gid="g_bad1234567"]')); await sleep(200);
    assert.equal(w.MU_CHESS._state.on.broken, true); assert.equal(a.errors.length, 0, a.errors.join('\n')); a.close();
  });

  await ok('smart playlists: aggregation and the four lists (top 50, discovered in 30 days, not played this week, this week\'s top)', async () => {
    const DAY = 86400000, now = Date.UTC(2026, 11, 18, 12), id = n => 'v'.repeat(10) + n;
    const E = [];
    const add = (v, daysAgo, n = 1) => { for (let i = 0; i < n; i++) E.push({ ts: now - daysAgo * DAY - i * 1000, videoId: id(v), title: 'T' + v, artist: 'A' + v }); };
    add(1, 100, 5); add(1, 2, 1);     // old favourite, played once this week
    add(2, 3, 4);                    // new this month, 4 plays
    add(3, 90, 3); add(3, 40, 1);    // forgotten favourite
    add(4, 20, 1);                   // new, 1 play
    add(5, 1, 6);                    // this week's heavy
    E.push({ ts: now, videoId: 'bad id', title: 'x' }, { ts: 0, videoId: id(6), title: 'x' }, null);
    const a = await boot(); const r = a.window.MU_SMART.build(E, now); const ids = l => Array.from(l, s => s.videoId);   // Array.from: arrays from the jsdom realm have another prototype
    assert.deepEqual(ids(r.top).slice(0, 3), [id(5), id(1), id(2)], '6 plays each for songs 5 and 1: the more recent one first'); assert.equal(r.top.length, 5, 'invalid rows ignored');
    assert.deepEqual(ids(r.fresh), [id(5), id(2), id(4)], 'first played within 30 days, most played first');
    assert.deepEqual(ids(r.forgot), [id(3)], 'at least 2 plays and none in the last 7 days (song 1 was played 2 days ago)');
    assert.deepEqual(ids(r.week), [id(5), id(2), id(1)]); assert.ok(Object.values(r).every(l => l.length <= 50));
    assert.equal(a.window.MU_SMART.build([], now).top.length, 0); a.close();
  });
  await ok('smart playlists UI: the section appears under "My playlists", opens a list, plays it and can save it as a real playlist', async () => {
    const day = 86400000; const a = await boot({ settleMs: 400 }); const w = a.window;
    await w.eval(`ldb.history.clear().then(()=>ldb.history.bulkAdd([${[1, 2, 3, 4, 5].map(i => `{videoId:'abcdefghij${i}',title:'Song ${i}',artist:'Artist ${i}',playedAt:Date.now()-${i}*1000}`).join(',')}]))`);
    w.switchPage('playlists'); await sleep(250);
    const host = a.document.getElementById('mu-smart-pl'); assert.ok(host, 'smart section exists'); assert.equal(host.querySelectorAll('[data-sp]').length, 4);
    click(a, host.querySelector('[data-sp="top"]')); await sleep(80);
    const rows = a.document.querySelectorAll('#m-gen-b .svrow'); assert.equal(rows.length, 5);
    click(a, a.document.getElementById('sp-save')); await sleep(200);
    const pls = await w.eval('ldb.playlists.toArray()'); assert.equal(pls.length, 1); const songs = await w.eval('ldb.pl_songs.toArray()'); assert.equal(songs.length, 5); assert.equal(songs[0].playlistId, pls[0].id);
    assert.equal(a.errors.length, 0, a.errors.join('\n')); a.close();
  });

  await ok('mini wrapped: ranges (ISO weeks incl. year boundary, previous month), stats, top artist, tiny periods', async () => {
    const a = await boot(); const M = a.window.MU_MINI;
    assert.equal(M.isoWeekKey(new Date(2026, 11, 18)), '2026-W51'); assert.equal(M.isoWeekKey(new Date(2026, 11, 28)), '2026-W53'); assert.equal(M.isoWeekKey(new Date(2027, 0, 3)), '2026-W53'); assert.equal(M.isoWeekKey(new Date(2027, 0, 4)), '2027-W01'); assert.equal(M.isoWeekKey(new Date(2026, 0, 1)), '2026-W01');
    const pw = M.previous('week', new Date(2026, 11, 18, 15)); assert.deepEqual([new Date(pw.from).getDate(), new Date(pw.from).getDay(), new Date(pw.to).getDate(), pw.key], [7, 1, 14, 'w:2026-W50']);
    const pm = M.previous('month', new Date(2027, 0, 5)); assert.deepEqual([new Date(pm.from).getFullYear(), new Date(pm.from).getMonth(), new Date(pm.to).getMonth(), pm.key], [2026, 11, 0, 'm:2026-12']);
    const ev = []; const t0 = Date.UTC(2026, 10, 10); const P = (v, art, n, ms = 180000) => { for (let i = 0; i < n; i++) ev.push({ ts: t0 + ev.length, videoId: v, title: 'T' + v, artist: art, ms }); };
    P('aaaaaaaaaa1', 'Alpha', 5); P('bbbbbbbbbb2', 'Beta', 3); P('cccccccccc3', 'YouTube', 9); P('dddddddddd4', 'Alpha', 2); ev.push({ ts: t0 - 1e9, videoId: 'eeeeeeeeee5', title: 'old', artist: 'Old', ms: 1 });
    const r = M.compute(ev, t0 - 1000, t0 + 1e6); assert.equal(r.plays, 19); assert.equal(r.minutes, Math.round(19 * 180000 / 60000)); assert.equal(r.unique, 4); assert.equal(r.top[0].videoId, 'cccccccccc3'); assert.deepEqual([r.topArtist.name, r.topArtist.count], ['Alpha', 7], '"YouTube" is not an artist');
    assert.equal(M.compute([], 0, 1).plays, 0); a.close();
  });
  await ok('mini wrapped UI: Settings gets the recap row; the 7-day button builds a card through the shared card helpers (or says there is not enough data)', async () => {
    const a = await boot(); const w = a.window; w.openSettings(); await sleep(150);
    const row = a.document.getElementById('mu-set-mini'); assert.ok(row, 'settings row'); assert.equal(row.querySelectorAll('[data-mw]').length, 2); assert.equal(a.document.querySelectorAll('#mu-set-mini').length, 1);
    w.openSettings(); await sleep(50); assert.equal(a.document.querySelectorAll('#mu-set-mini').length, 1, 'no duplicate row on reopen');
    assert.equal(typeof w.MU_CARD.showCard, 'function'); assert.equal(typeof w.MU_MINUTES.events, 'function'); assert.ok(Array.isArray(await w.MU_MINUTES.events()));
    click(a, row.querySelector('[data-mw="7"]')); await sleep(150); assert.ok(a.document.getElementById('toast').textContent.length > 3, 'toast shown (no data)'); assert.equal(a.errors.length, 0, a.errors.join('\n')); a.close();
  });

  await ok('quiz: questions have 4 distinct options and the right answer index; weak libraries are refused; scoring; ISO week key', async () => {
    const a = await boot(); const Q = a.window.MU_QUIZ;
    const pool = []; for (let i = 0; i < 14; i++) pool.push({ videoId: 'qqqqqqqqqq' + (i % 10), title: 'Song ' + i, artist: 'Artist ' + (i % 6) });
    for (let k = 0; k < 40; k++) {
      let seedN = k + 1; const rnd = () => (seedN = (seedN * 16807) % 2147483647) / 2147483647;
      const qs = Q.makeQuestions(pool, 10, rnd); assert.equal(qs.length, 10);
      for (const q of qs) { assert.equal(q.options.length, 4); assert.equal(new Set(q.options.map(Q.norm)).size, 4, JSON.stringify(q)); const right = q.type === 'artist' ? q.song.artist : q.song.title; assert.equal(q.options[q.answer], right); }
      assert.equal(new Set(qs.map(q => q.song.videoId + q.song.title)).size, 10, 'no song asked twice');
    }
    assert.equal(Q.poolOk(pool), true); assert.equal(Q.poolOk(pool.slice(0, 5)), false); assert.equal(Q.poolOk(pool.map(p => ({ ...p, artist: 'Same' }))), false);
    assert.equal(Q.makeQuestions(pool.map(p => ({ ...p, artist: 'Same' })), 10, Math.random).filter(q => q.type === 'artist').length, 0);
    assert.deepEqual([Q.points(15000), Q.points(0), Q.points(7500), Q.points(-5), Q.points(99999)], [150, 100, 125, 100, 150]);
    assert.equal(Q.weekKey(new Date(2026, 11, 18)), '2026-W51'); assert.equal(Q.weekKey(new Date(2027, 0, 1)), '2026-W53'); a.close();
  });
  const HIST = Array.from({ length: 12 }, (_, i) => `{videoId:'qzvid${String(i).padStart(3, '0')}${i % 10}xx',title:'Track ${i}',artist:'Band ${i % 5}',playedAt:Date.now()-${i}*1000}`).join(',');
  await ok('quiz UI: Games tabs switch between chess and quiz; with too little music the quiz explains what is needed instead of starting', async () => {
    const a = await boot({ settleMs: 400 }); const w = a.window; const D = a.document;
    w.switchPage('chess'); await sleep(40); assert.equal(D.getElementById('mu-qz-root').hidden, true); assert.equal(D.getElementById('mu-ch-root').hidden, false);
    click(a, D.querySelector('[data-tab="quiz"]')); await sleep(250);
    assert.equal(D.getElementById('mu-ch-root').hidden, true); assert.equal(D.getElementById('mu-qz-root').hidden, false); assert.ok(!D.querySelector('[data-qz="start"]'), 'no start button'); assert.match(D.getElementById('mu-qz-root').textContent, /8/);
    click(a, D.querySelector('[data-tab="chess"]')); assert.equal(D.getElementById('mu-ch-root').hidden, false); assert.equal(a.errors.length, 0, a.errors.join('\n')); a.close();
  });
  await ok('quiz UI: a full round from the library (answers, feedback, progress), result screen, weekly best saved and published to stats/{uid}/quiz, shown in the friends table', async () => {
    const a = await boot({ settleMs: 400 }); const w = a.window; const D = a.document; const fbd = w.eval('fbD');
    await w.eval(`ldb.history.bulkAdd([${HIST}])`);
    await fbd.ref('stats/u_f1/quiz').set({ week: w.MU_QUIZ.weekKey(), best: 777, updated: 1 });
    await fbd.ref('stats/u_x/quiz').set({ week: '1999-W01', best: 9999, updated: 1 });                                  // other week: ignored
    w.switchPage('chess'); await sleep(30); click(a, D.querySelector('[data-tab="quiz"]')); await sleep(400);
    const start = D.querySelector('[data-qz="start"]'); assert.ok(start, 'start button'); assert.match(D.getElementById('mu-qz-root').textContent, /12/); assert.match(D.getElementById('mu-qz-board').textContent, /Friend One|—|Hələ|No friends|пока/);
    click(a, start); await sleep(60);
    let right = 0;
    for (let i = 0; i < 10; i++) {
      assert.equal(D.querySelectorAll('.mu-qz-opt').length, 4); assert.match(D.getElementById('mu-qz-root').textContent, new RegExp(`${i + 1}\\s*/\\s*10`));
      const opts = [...D.querySelectorAll('.mu-qz-opt')];
      if (i < 5) { click(a, opts[0]); } else if (i < 8) { click(a, opts[1]); } else if (i === 8) { await sleep(300); click(a, opts[2]); } else { /* let the timer run out */ await sleep(15300); }
      await sleep(i === 9 ? 1600 : 1500);
    }
    const txt = D.getElementById('mu-qz-root').textContent; assert.match(txt, /\d+\s*\/\s*10/); assert.ok(D.querySelector('[data-qz="start"]'), 'play again offered');
    const best = JSON.parse(w.localStorage.getItem('mu_quiz_best') || 'null'); if (best) { assert.equal(best.week, w.MU_QUIZ.weekKey()); const pub = (await fbd.ref('stats/u_me/quiz').get()).val(); assert.equal(pub.best, best.best); assert.equal(pub.week, best.week); }
    await sleep(300); const board = D.getElementById('mu-qz-board').textContent; assert.match(board, /Friend One/); assert.match(board, /777/); assert.ok(!board.includes('9999'));
    assert.equal(a.errors.length, 0, a.errors.join('\n')); a.close();
  });

  console.log(failed ? `\n${failed} test(s) FAILED` : '\nAll feature tests passed');
  process.exit(failed ? 1 : 0);
})();
