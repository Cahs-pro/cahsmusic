#!/usr/bin/env node
'use strict';
/* Web Push tests.  Part A: api/push.js with mocked firebase-admin + web-push (auth, validation, friendship checks,
   rate limit, payload, dead-subscription cleanup, CORS).  Part B: client module (push.js) in jsdom with a fake
   service worker / PushManager.  Part C: sw.js push + notificationclick handlers in a vm sandbox.
   Real delivery through browser push services cannot be tested offline — see README. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Module = require('node:module');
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
    set: async v => set(p, v), remove: async () => set(p, null), child: k => ref(p + '/' + k),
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

(async () => {
  await ok('every runtime dependency (package.json "dependencies") is loadable with require() on ANY Node version: no ESM-only package (web-push 4.x was ESM-only and crashed Vercel with "require() of ES Module")', () => {
    const deps = Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).dependencies || {}); assert.ok(deps.includes('web-push') && deps.includes('firebase-admin'));
    for (const d of deps) {
      const pj = JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules', d, 'package.json'), 'utf8'));
      const exp = pj.exports ? JSON.stringify(pj.exports) : '';
      assert.ok(pj.type !== 'module' || /"require"/.test(exp), `${d}@${pj.version} is an ES module without a require() entry`);
    }
  });
  await ok('GET ?key=1 returns the public VAPID key only (never the private one); unconfigured server → 404 code no_key', async () => {
    await withEnv(ENV, async () => { const s = makeServer(); const r = await call(s.handler, { method: 'GET', query: { key: '1' } }); assert.equal(r.code, 200); assert.deepEqual(r.body, { ok: true, publicKey: 'PUBKEY' }); assert.ok(!JSON.stringify(r.body).includes('PRIVKEY')); assert.equal(r.headers['Cache-Control'], 'no-store'); });
    await withEnv({}, async () => { const s = makeServer(); const g = await call(s.handler, { method: 'GET' }); assert.equal(g.code, 404); assert.equal(g.body.code, 'no_key'); assert.deepEqual(g.body.missing, ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'FIREBASE_SERVICE_ACCOUNT']); const p = await call(s.handler, { body: { action: 'purge', idToken: 'tok_u_me' } }); assert.equal(p.code, 404); });
  });
  await ok('a missing dependency (web-push not installed) must NOT crash the function: GET / POST answer 404 no_key instead of 500 FUNCTION_INVOCATION_FAILED', async () => {
    const origLoad = Module._load;
    Module._load = function (req, ...rest) { if (req === 'web-push') { const e = new Error("Cannot find module 'web-push'"); e.code = 'MODULE_NOT_FOUND'; throw e; } return origLoad.call(this, req, ...rest); };
    let handler; const warn = console.warn; console.warn = () => {};
    try { delete require.cache[require.resolve('../api/push.js')]; handler = require('../api/push.js'); } finally { Module._load = origLoad; console.warn = warn; }
    await withEnv(ENV, async () => {
      const g = await call(handler, { method: 'GET', query: { key: '1' } }); assert.equal(g.code, 404); assert.equal(g.body.code, 'no_key');
      const p = await call(handler, { body: { action: 'purge', idToken: 'tok_u_me' } }); assert.equal(p.code, 404); assert.equal(p.body.code, 'no_key');
    });
    delete require.cache[require.resolve('../api/push.js')];
  });
  await ok('invalid FIREBASE_SERVICE_ACCOUNT JSON or any unexpected error → JSON answer (503 no_key / 500 failed), never an unhandled crash', async () => {
    await withEnv({ ...ENV, FIREBASE_SERVICE_ACCOUNT: '{not json' }, async () => {
      const origLoad = Module._load; const adminMock = { apps: [], app() { return {}; }, initializeApp() {}, credential: { cert: x => x }, auth: () => ({ verifyIdToken: async () => ({ uid: 'u_me' }) }), database: () => ({}) };
      Module._load = function (req, ...rest) { if (req === 'firebase-admin') return adminMock; if (req === 'web-push') return {}; return origLoad.call(this, req, ...rest); };
      let handler; const warn = console.warn; console.warn = () => {};
      try { delete require.cache[require.resolve('../api/push.js')]; handler = require('../api/push.js');
        const r = await call(handler, { body: { action: 'purge', idToken: 'tok_u_me' } }); assert.equal(r.code, 503); assert.equal(r.body.code, 'no_key');
        const res = { code: 200, body: null, setHeader() {}, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; }, end() { return this; } };
        await handler({ method: 'GET' }, res);                                              // req.headers is undefined → TypeError inside the handler
        assert.equal(res.code, 500); assert.equal(res.body.code, 'failed');
      } finally { Module._load = origLoad; console.warn = warn; delete require.cache[require.resolve('../api/push.js')]; }
    });
  });
  await ok('no_key answer names ONLY the missing settings (never values): e.g. VAPID keys present but FIREBASE_SERVICE_ACCOUNT missing', async () => {
    await withEnv({ VAPID_PUBLIC_KEY: 'PUBKEY', VAPID_PRIVATE_KEY: 'PRIVKEY' }, async () => { const s = makeServer(); const g = await call(s.handler, { method: 'GET', query: { key: '1' } });
      assert.equal(g.code, 404); assert.deepEqual(g.body.missing, ['FIREBASE_SERVICE_ACCOUNT']); assert.ok(!JSON.stringify(g.body).includes('PUBKEY') && !JSON.stringify(g.body).includes('PRIVKEY')); });
  });
  await ok('FIREBASE_SERVICE_ACCOUNT is accepted as raw JSON, quoted JSON, double-encoded JSON or base64; "\\n" in private_key is repaired; failures give only a safe reason (503 no_key + reason)', async () => {
    const SA = { type: 'service_account', project_id: 'p', client_email: 'x@p.iam.gserviceaccount.com', private_key: '-----BEGIN PRIVATE KEY-----\nABC\n-----END PRIVATE KEY-----\n' };
    const escaped = JSON.stringify(SA).replace(/\\n/g, '\\\\n');                  // what a bad copy / paste often produces: literal backslash-n inside the key
    const variants = { raw: JSON.stringify(SA), quoted: "'" + JSON.stringify(SA) + "'", double: JSON.stringify(JSON.stringify(SA)), base64: Buffer.from(JSON.stringify(SA)).toString('base64'), literalBackslashN: escaped };
    for (const [name, value] of Object.entries(variants)) {
      await withEnv({ ...ENV, FIREBASE_SERVICE_ACCOUNT: value }, async () => {
        let got = null; const origLoad = Module._load;
        const adminMock = { apps: [], app() { return {}; }, initializeApp() { this.apps.push({}); }, credential: { cert: x => { got = x; return x; } }, auth: () => ({ verifyIdToken: async () => ({ uid: 'u_me' }) }), database: () => ({ ref: () => ({ remove: async () => {} }) }) };
        Module._load = function (req, ...rest) { if (req === 'firebase-admin') return adminMock; if (req === 'web-push') return {}; return origLoad.call(this, req, ...rest); };
        try { delete require.cache[require.resolve('../api/push.js')]; const h = require('../api/push.js');
          const r = await call(h, { body: { action: 'purge', idToken: 'tok_u_me' } }); assert.equal(r.code, 200, name + ': ' + JSON.stringify(r.body));
          assert.equal(got.private_key, SA.private_key, name + ': private_key must contain real newlines'); assert.equal(got.client_email, SA.client_email);
        } finally { Module._load = origLoad; delete require.cache[require.resolve('../api/push.js')]; }
      });
    }
    // pretty-printed JSON whose private_key contains REAL line breaks (invalid JSON) — recovered by the fallback extractor
    const withRealNewlines = '{\n  "type": "service_account",\n  "project_id": "p",\n  "client_email": "x@p.iam.gserviceaccount.com",\n  "private_key": "' + SA.private_key + '",\n  "token_uri": "https://oauth2.googleapis.com/token"\n}';
    await withEnv({ ...ENV, FIREBASE_SERVICE_ACCOUNT: withRealNewlines }, async () => {
      let got = null; const origLoad = Module._load;
      const adminMock = { apps: [], app() { return {}; }, initializeApp() { this.apps.push({}); }, credential: { cert: x => { got = x; return x; } }, auth: () => ({ verifyIdToken: async () => ({ uid: 'u_me' }) }), database: () => ({ ref: () => ({ remove: async () => {} }) }) };
      Module._load = function (req, ...rest) { if (req === 'firebase-admin') return adminMock; if (req === 'web-push') return {}; return origLoad.call(this, req, ...rest); };
      try { delete require.cache[require.resolve('../api/push.js')]; const r = await call(require('../api/push.js'), { body: { action: 'purge', idToken: 'tok_u_me' } });
        assert.equal(r.code, 200, JSON.stringify(r.body)); assert.equal(got.private_key, SA.private_key); assert.equal(got.client_email, SA.client_email); assert.equal(got.project_id, 'p');
      } finally { Module._load = origLoad; delete require.cache[require.resolve('../api/push.js')]; }
    });
    const failing = async (value, cert) => { let r; await withEnv({ ...ENV, FIREBASE_SERVICE_ACCOUNT: value }, async () => {
      const origLoad = Module._load; const adminMock = { apps: [], app() { return {}; }, initializeApp() {}, credential: { cert }, auth: () => ({ verifyIdToken: async () => ({ uid: 'u_me' }) }), database: () => ({}) };
      Module._load = function (req, ...rest) { if (req === 'firebase-admin') return adminMock; if (req === 'web-push') return {}; return origLoad.call(this, req, ...rest); };
      const warn = console.warn; console.warn = () => {};
      try { delete require.cache[require.resolve('../api/push.js')]; r = await call(require('../api/push.js'), { body: { action: 'purge', idToken: 'tok_u_me' } }); } finally { Module._load = origLoad; console.warn = warn; delete require.cache[require.resolve('../api/push.js')]; } }); return r; };
    const bad = await failing('{"private_key": "SECRET-PART-123", oops', x => x); assert.equal(bad.code, 503); assert.equal(bad.body.code, 'no_key'); assert.equal(bad.body.reason, 'service_account_json'); assert.ok(!JSON.stringify(bad.body).includes('SECRET'));
    const rej = await failing(JSON.stringify(SA), () => { throw new Error('Invalid PEM formatted message SECRET-PART-123'); }); assert.equal(rej.code, 503); assert.equal(rej.body.reason, 'service_account_cert'); assert.ok(!JSON.stringify(rej.body).includes('SECRET'));
  });
  await ok('method guards and parameter validation (unknown action, missing / oversized token) → 405 / 400 bad_params', async () => {
    await withEnv(ENV, async () => { const s = makeServer();
      assert.equal((await call(s.handler, { method: 'PUT' })).body.code, 'method_not_allowed');
      for (const body of [undefined, {}, { action: 'hack', idToken: 'tok_u_me' }, { action: 'purge' }, { action: 'purge', idToken: 'tok_' + 'a'.repeat(5000) }, { action: 'purge', idToken: 5 }]) { const r = await call(s.handler, { body }); assert.equal(r.code, 400, JSON.stringify(body)); assert.equal(r.body.code, 'bad_params'); }
    });
  });
  await ok('an invalid ID token is rejected (401 session_invalid) and nothing is written', async () => {
    await withEnv(ENV, async () => { const s = makeServer(); const r = await call(s.handler, { body: { action: 'subscribe', idToken: 'forged', subscription: SUB() } }); assert.equal(r.code, 401); assert.equal(r.body.code, 'session_invalid'); assert.equal(s.get('pushSubs'), null); });
  });
  await ok('subscribe: validates the subscription (https endpoint, keys), stores it under pushSubs/{uid}/{hash} with a language, deduplicates the same endpoint, defaults the language to az', async () => {
    await withEnv(ENV, async () => { const s = makeServer();
      for (const sub of [null, {}, { endpoint: 'http://insecure/x', keys: { p256dh: 'a', auth: 'b' } }, { endpoint: 'https://x/' + 'a'.repeat(800), keys: { p256dh: 'a', auth: 'b' } }, { endpoint: 'https://x/1', keys: {} }]) assert.equal((await call(s.handler, { body: { action: 'subscribe', idToken: 'tok_u_me', subscription: sub } })).code, 400);
      assert.equal((await call(s.handler, { body: { action: 'subscribe', idToken: 'tok_u_me', subscription: SUB(1), lang: 'ru' } })).code, 200);
      await call(s.handler, { body: { action: 'subscribe', idToken: 'tok_u_me', subscription: SUB(1), lang: 'xx' } });
      const subs = Object.values(s.get('pushSubs/u_me')); assert.equal(subs.length, 1, 'same endpoint must not duplicate'); assert.equal(subs[0].lang, 'az'); assert.equal(subs[0].endpoint, SUB(1).endpoint);
      assert.equal(s.get('pushSubs/u_other'), null, 'a user can only write his own subscriptions');
    });
  });
  await ok('subscribe keeps at most 8 subscriptions per user (oldest removed); unsubscribe and purge delete', async () => {
    await withEnv(ENV, async () => { const s = makeServer(); const now = Date.now; let t = 1000; Date.now = () => (t += 10);
      try { for (let i = 1; i <= 10; i++) await call(s.handler, { body: { action: 'subscribe', idToken: 'tok_u_me', subscription: SUB(i) } }); } finally { Date.now = now; }
      const eps = Object.values(s.get('pushSubs/u_me')).map(x => x.endpoint); assert.equal(eps.length, 8); assert.ok(!eps.includes(SUB(1).endpoint) && !eps.includes(SUB(2).endpoint) && eps.includes(SUB(10).endpoint));
      await call(s.handler, { body: { action: 'unsubscribe', idToken: 'tok_u_me', endpoint: SUB(10).endpoint } }); assert.equal(Object.keys(s.get('pushSubs/u_me')).length, 7);
      assert.equal((await call(s.handler, { body: { action: 'unsubscribe', idToken: 'tok_u_me', endpoint: 'javascript:1' } })).code, 400);
      await call(s.handler, { body: { action: 'purge', idToken: 'tok_u_me' } }); assert.equal(s.get('pushSubs/u_me'), null);
    });
  });
  const notifyBody = (o = {}) => ({ action: 'notify', idToken: 'tok_u_me', to: 'u_f1', kind: 'dm', text: 'hi', ...o });
  await ok('notify dm: only between mutual friends (non-friend, one-way friendship → 403 not_friends); bad targets (self, traversal, unknown kind) → 400', async () => {
    await withEnv(ENV, async () => { const s = makeServer({ ...FRIENDS, pushSubs: { u_f1: { a: { ...SUB(1), lang: 'az', ts: 1 } }, u_x: { a: { ...SUB(2), lang: 'az', ts: 1 } } } });
      const r1 = await call(s.handler, { body: notifyBody({ to: 'u_x' }) }); assert.equal(r1.code, 403); assert.equal(r1.body.code, 'not_friends');
      const r2 = await call(s.handler, { body: notifyBody({ idToken: 'tok_u_x', to: 'u_f1' }) }); assert.equal(r2.code, 403, 'u_x → u_f1: only one side lists the friendship');
      for (const bad of [{ to: 'u_me' }, { to: '../users/u_f1' }, { to: 'a/b' }, { to: '' }, { kind: 'broadcast' }, { to: 5 }]) assert.equal((await call(s.handler, { body: notifyBody(bad) })).code, 400, JSON.stringify(bad));
      assert.equal(s.sent.length, 0);
    });
  });
  await ok('notify dm: pushes to each subscription of the friend with a payload built on the SERVER (sender name from users/{uid}/name, text cleaned and cut to 120, tag, deep link, TTL, high urgency, VAPID subject)', async () => {
    await withEnv({ ...ENV, VAPID_SUBJECT: 'mailto:ops@example.com' }, async () => { const s = makeServer({ ...FRIENDS, pushSubs: { u_f1: { a: { ...SUB(1), lang: 'az', ts: 1 }, b: { ...SUB(2), lang: 'en', ts: 1 } } } });
      const long = 'x'.repeat(300) + '\n\u0007bell';
      const r = await call(s.handler, { body: notifyBody({ text: long, name: 'SPOOFED' }) });
      assert.equal(r.code, 200); assert.equal(r.body.sent, 2); assert.equal(s.sent.length, 2);
      const p = s.sent[0].payload; assert.equal(p.title, 'Me Tester'); assert.equal(p.body.length, 120); assert.ok(!/[\u0000-\u001f]/.test(p.body)); assert.equal(p.kind, 'dm'); assert.equal(p.uid, 'u_me'); assert.equal(p.tag, 'dm-u_me'); assert.equal(p.url, '/?pg=social&dm=u_me');
      assert.equal(s.sent[0].opts.TTL, 3600); assert.equal(s.sent[0].opts.urgency, 'high'); assert.deepEqual(s.vapid[0], ['mailto:ops@example.com', 'PUBKEY', 'PRIVKEY']);
      assert.ok(!JSON.stringify(s.sent).includes('tok_u_me'), 'ID token must never reach the push service');
    });
  });
  await ok('notify friend request: needs the pending request; text is localised per subscription language (az / en / ru)', async () => {
    await withEnv(ENV, async () => { const s = makeServer({ users: { u_me: { name: 'Me Tester' } }, friendRequests: { u_f1: { u_me: { fromUid: 'u_me' } } }, pushSubs: { u_f1: { a: { ...SUB(1), lang: 'az', ts: 1 }, b: { ...SUB(2), lang: 'en', ts: 1 }, c: { ...SUB(3), lang: 'ru', ts: 1 } } } });
      assert.equal((await call(s.handler, { body: notifyBody({ kind: 'friend', to: 'u_zzz' }) })).code, 403, 'no such request');
      const r = await call(s.handler, { body: notifyBody({ kind: 'friend' }) }); assert.equal(r.body.sent, 3);
      assert.deepEqual(s.sent.map(x => x.payload.body), ['sənə dostluq istəyi göndərdi', 'sent you a friend request', 'отправил(а) вам запрос в друзья']); assert.equal(s.sent[0].payload.url, '/?pg=social'); assert.equal(s.sent[0].payload.tag, 'fr-u_me');
    });
  });
  await ok('notify: rate limit per sender → recipient → kind (4 s): second call → 429 rate_limited, other kind is independent; no subscriptions → ok / sent 0', async () => {
    await withEnv(ENV, async () => { const s = makeServer({ ...FRIENDS, friendRequests: { u_f1: { u_me: { fromUid: 'u_me' } } }, pushSubs: { u_f1: { a: { ...SUB(1), lang: 'az', ts: 1 } } } });
      assert.equal((await call(s.handler, { body: notifyBody() })).code, 200); const r = await call(s.handler, { body: notifyBody() }); assert.equal(r.code, 429); assert.equal(r.body.code, 'rate_limited');
      assert.equal((await call(s.handler, { body: notifyBody({ kind: 'friend' }) })).code, 200); assert.equal(s.sent.length, 2);
      const s2 = makeServer({ ...FRIENDS }); const r2 = await call(s2.handler, { body: notifyBody() }); assert.deepEqual(JSON.parse(JSON.stringify(r2.body)), { ok: true, sent: 0, failed: [], reason: 'no_subscription' });
    });
  });
  await ok('notify: dead subscriptions (404 / 410) are deleted, other push errors keep them; one bad endpoint does not stop the rest', async () => {
    await withEnv(ENV, async () => { const s = makeServer({ ...FRIENDS, pushSubs: { u_f1: { a: { ...SUB(1), lang: 'az', ts: 1 }, b: { ...SUB(2), lang: 'az', ts: 1 }, c: { ...SUB(3), lang: 'az', ts: 1 } } } });
      s.failFor.set(SUB(1).endpoint, 410); s.failFor.set(SUB(2).endpoint, 500);
      const r = await call(s.handler, { body: notifyBody() }); assert.equal(r.body.sent, 1); assert.deepEqual(JSON.parse(JSON.stringify(r.body.failed)).sort(), [410, 500]); assert.deepEqual(Object.keys(s.get('pushSubs/u_f1')).sort(), ['b', 'c']);
    });
  });
  await ok('test action: sends a localised test push (force: true) to MY OWN subscriptions only; no subscription → reason no_subscription; rate limited; failures are reported', async () => {
    await withEnv(ENV, async () => { const s = makeServer({ pushSubs: { u_me: { a: { ...SUB(1), lang: 'en', ts: 1 }, b: { ...SUB(2), lang: 'ru', ts: 1 } }, u_f1: { a: { ...SUB(9), lang: 'az', ts: 1 } } } });
      const r = await call(s.handler, { body: { action: 'test', idToken: 'tok_u_me' } }); assert.equal(r.code, 200); assert.equal(r.body.sent, 2);
      assert.deepEqual(s.sent.map(x => x.payload.body), ['Push notifications are working ✓', 'Push-уведомления работают ✓']); assert.ok(s.sent.every(x => x.payload.force === true && x.payload.kind === 'test' && x.sub.endpoint !== SUB(9).endpoint));
      const again = await call(s.handler, { body: { action: 'test', idToken: 'tok_u_me' } }); assert.equal(again.code, 429); assert.equal(again.body.code, 'rate_limited');
      const none = await call(s.handler, { body: { action: 'test', idToken: 'tok_u_zzz' } }); assert.deepEqual(JSON.parse(JSON.stringify(none.body)), { ok: true, sent: 0, failed: [], reason: 'no_subscription' });
      const s2 = makeServer({ pushSubs: { u_me: { a: { ...SUB(1), lang: 'az', ts: 1 } } } }); s2.failFor.set(SUB(1).endpoint, 403);
      const bad = await call(s2.handler, { body: { action: 'test', idToken: 'tok_u_me' } }); assert.equal(bad.body.sent, 0); assert.deepEqual(JSON.parse(JSON.stringify(bad.body.failed)), [403]); assert.ok(s2.get('pushSubs/u_me/a'), '403 (e.g. VAPID mismatch) must not delete the subscription');
    });
  });
  await ok('CORS: same-origin requests get Allow-Origin, foreign origins do not; error responses carry no stack or secrets', async () => {
    await withEnv(ENV, async () => { const s = makeServer();
      const same = await call(s.handler, { method: 'GET', headers: { origin: 'https://cahsmusic.vercel.app' } }); assert.equal(same.headers['Access-Control-Allow-Origin'], 'https://cahsmusic.vercel.app');
      const foreign = await call(s.handler, { method: 'GET', headers: { origin: 'https://evil.example' } }); assert.equal(foreign.headers['Access-Control-Allow-Origin'], undefined);
      assert.equal((await call(s.handler, { method: 'GET', headers: { origin: 'not a url' } })).code, 200);
      assert.equal((await call(s.handler, { method: 'OPTIONS' })).code, 200);
    });
  });

  // ───────────────────────── Part B: client ─────────────────────────
  const KEY = 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';
  function pushEnv(o = {}) {
    const env = { calls: [], perm: o.perm || 'default', subscribed: null, subscribeArgs: null, unsubscribed: 0, requested: 0, swListeners: [], regCalls: 0 };
    env.setup = win => {
      env.win = win;
      win.fetch = async (u, init) => {
        u = String(u); const body = init && init.body ? JSON.parse(init.body) : null; env.calls.push({ u, method: (init && init.method) || 'GET', body });
        const mk = (st, j) => ({ ok: st < 400, status: st, json: async () => j, text: async () => '', headers: { get: () => '' } });
        if (u.includes('/api/push?key=1')) return o.unconfigured ? mk(404, { code: 'no_key' }) : mk(200, { ok: true, publicKey: KEY });
        if (u.includes('/api/push')) return mk(200, { ok: true });
        return mk(503, {});
      };
      if (!o.unsupported) { win.PushManager = function PushManager() {}; }
      win.Notification = class { static get permission() { return env.perm; } static async requestPermission() { env.requested++; env.perm = o.grant === false ? 'denied' : 'granted'; return env.perm; } };
      const reg = { scope: '/', addEventListener() {}, pushManager: { getSubscription: async () => env.subscribed, subscribe: async opts => { env.subscribeArgs = opts; env.subscribed = { endpoint: 'https://push.example.com/send/abc', toJSON() { return { endpoint: this.endpoint, keys: { p256dh: 'pk', auth: 'ak' } }; }, unsubscribe: async () => { env.unsubscribed++; env.subscribed = null; return true; } }; return env.subscribed; } } };
      const sw = { ready: Promise.resolve(reg), controller: null, register: async () => { env.regCalls++; return reg; }, addEventListener: (t, f) => { if (t === 'message') env.swListeners.push(f); }, removeEventListener() {} };
      Object.defineProperty(win.navigator, 'serviceWorker', { configurable: true, value: sw });
    };
    return env;
  }
  const seed = () => ({ users: { u_me: { uid: 'u_me', name: 'Me', email: 'me@e.com' }, u_f1: { uid: 'u_f1', name: 'Friend One', email: 'f1@e.com' } }, friends: { u_me: { u_f1: true }, u_f1: { u_me: true } } });
  const ME = { uid: 'u_me', displayName: 'Me', email: 'me@e.com', photoURL: '' };
  const bootPush = async (o = {}) => { const env = pushEnv(o); const a = await loadApp({ fb: { user: ME, seed: seed() }, setup: env.setup, settleMs: 250, ...(o.app || {}) }); env.app = a; return env; };
  const rowOf = a => ({ row: a.document.getElementById('push-row'), inp: a.document.getElementById('push-toggle'), sub: a.document.getElementById('push-sub') });
  const openSettings = async a => { a.window.openSettings(); await sleep(150); };

  await ok('server not configured (no VAPID keys): the settings row stays hidden and notify() makes no request', async () => {
    const e = await bootPush({ unconfigured: true }); await openSettings(e.app); assert.equal(rowOf(e.app).row.style.display, 'none');
    e.calls.length = 0; await e.win.MU_PUSH.notify({ to: 'u_f1', kind: 'dm', text: 'x' }); assert.ok(!e.calls.some(c => c.method === 'POST')); e.app.close();
  });
  await ok('browser without Push support: row visible but disabled with an explanation; status "unsupported"', async () => {
    const e = await bootPush({ unsupported: true }); await openSettings(e.app); const r = rowOf(e.app);
    assert.notEqual(r.row.style.display, 'none'); assert.equal(r.inp.disabled, true); assert.equal(r.sub.textContent, e.win.eval('T("pushUnsupported")')); assert.equal(await e.win.MU_PUSH.status(), 'unsupported'); e.app.close();
  });
  await ok('turning the switch on: asks permission, subscribes with the server key (Uint8Array), sends subscription + idToken + language to /api/push, remembers mu_push=1', async () => {
    const e = await bootPush(); await openSettings(e.app); const r = rowOf(e.app); assert.equal(r.inp.checked, false);
    r.inp.checked = true; r.inp.dispatchEvent(new e.win.Event('change', { bubbles: true })); await sleep(300);
    assert.equal(e.requested, 1); assert.ok(e.subscribeArgs.userVisibleOnly === true); assert.equal(e.subscribeArgs.applicationServerKey.constructor.name, 'Uint8Array'); assert.equal(e.subscribeArgs.applicationServerKey.length, 65);
    const post = e.calls.find(c => c.method === 'POST' && c.body.action === 'subscribe'); assert.ok(post, 'no subscribe call');
    assert.equal(post.body.idToken, 'tok'); assert.equal(post.body.subscription.endpoint, 'https://push.example.com/send/abc'); assert.deepEqual(JSON.parse(JSON.stringify(post.body.subscription.keys)), { p256dh: 'pk', auth: 'ak' }); assert.equal(post.body.lang, 'az');
    assert.equal(e.win.localStorage.getItem('mu_push'), '1'); assert.equal(r.inp.checked, true); assert.equal(r.sub.textContent, e.win.eval('T("pushOn")')); assert.equal(await e.win.MU_PUSH.status(), 'on'); e.app.close();
  });
  await ok('permission denied: the switch snaps back off, an explanation is shown, nothing is sent', async () => {
    const e = await bootPush({ grant: false }); await openSettings(e.app); const r = rowOf(e.app);
    r.inp.checked = true; r.inp.dispatchEvent(new e.win.Event('change', { bubbles: true })); await sleep(300);
    assert.equal(r.inp.checked, false); assert.ok(!e.calls.some(c => c.body && c.body.action === 'subscribe')); assert.equal(r.sub.textContent, e.win.eval('T("pushDenied")')); e.app.close();
  });
  await ok('turning the switch off: browser subscription removed, server told to unsubscribe, mu_push=0', async () => {
    const e = await bootPush(); await openSettings(e.app); let r = rowOf(e.app);
    r.inp.checked = true; r.inp.dispatchEvent(new e.win.Event('change', { bubbles: true })); await sleep(300);
    r.inp.checked = false; r.inp.dispatchEvent(new e.win.Event('change', { bubbles: true })); await sleep(300);
    assert.equal(e.unsubscribed, 1); const un = e.calls.find(c => c.body && c.body.action === 'unsubscribe'); assert.ok(un && un.body.endpoint === 'https://push.example.com/send/abc'); assert.equal(e.win.localStorage.getItem('mu_push'), '0'); e.app.close();
  });
  await ok('"Send a test notification" button: visible only when push is on; posts action test; reports sent / none / failed in the row; MU_PUSH.notify logs why nobody was notified', async () => {
    const e = await bootPush(); await openSettings(e.app); const r = rowOf(e.app); const tb = e.app.document.getElementById('push-test'); assert.equal(tb.style.display, 'none');
    r.inp.checked = true; r.inp.dispatchEvent(new e.win.Event('change', { bubbles: true })); await sleep(300); assert.equal(tb.style.display, '');
    const answer = j => { const f = e.win.fetch; e.win.fetch = async (u, init) => { if (init && init.body && JSON.parse(init.body).action === 'test') { e.calls.push({ u, method: 'POST', body: JSON.parse(init.body) }); return { ok: true, status: 200, json: async () => j, text: async () => '', headers: { get: () => '' } }; } return f(u, init); }; };
    answer({ ok: true, sent: 1, failed: [] }); tb.click(); await sleep(150); assert.ok(e.calls.some(c => c.body && c.body.action === 'test' && c.body.idToken === 'tok')); assert.equal(r.sub.textContent, e.win.eval('T("pushTestOk")'));
    answer({ ok: true, sent: 0, failed: [], reason: 'no_subscription' }); tb.click(); await sleep(150); assert.equal(r.sub.textContent, e.win.eval('T("pushTestNone")'));
    answer({ ok: true, sent: 0, failed: [403] }); tb.click(); await sleep(150); assert.equal(r.sub.textContent, e.win.eval('T("pushTestFail")'));
    const logs = []; const ci = e.win.console.info; e.win.console.info = (...a) => logs.push(a.join(' '));
    e.win.fetch = async () => ({ ok: true, status: 200, json: async () => ({ ok: true, sent: 0, failed: [], reason: 'no_subscription' }), text: async () => '', headers: { get: () => '' } });
    await e.win.MU_PUSH.notify({ to: 'u_f1', kind: 'dm', text: 'x' }); e.win.console.info = ci; assert.ok(logs.some(l => /has not turned on Push/.test(l)), logs.join('|')); e.app.close();
  });
  await ok('notify(): posts action notify with the Firebase ID token; network errors are swallowed (never break chat)', async () => {
    const e = await bootPush(); e.calls.length = 0;
    await e.win.MU_PUSH.notify({ to: 'u_f1', kind: 'dm', text: 'hello' });
    const n = e.calls.find(c => c.body && c.body.action === 'notify'); assert.ok(n); assert.deepEqual(JSON.parse(JSON.stringify(n.body)), { idToken: 'tok', action: 'notify', to: 'u_f1', kind: 'dm', text: 'hello' });
    e.win.fetch = async () => { throw new Error('offline'); }; await e.win.MU_PUSH.notify({ to: 'u_f1', kind: 'dm', text: 'x' });     // must not throw
    await e.win.MU_PUSH.notify(null); await e.win.MU_PUSH.notify({}); e.app.close();
  });
  await ok('account deletion hook: MU_PUSH.purge() asks the server to purge and unsubscribes this browser', async () => {
    const e = await bootPush(); await openSettings(e.app); const r = rowOf(e.app); r.inp.checked = true; r.inp.dispatchEvent(new e.win.Event('change', { bubbles: true })); await sleep(300);
    e.calls.length = 0; await e.win.MU_PUSH.purge(); assert.ok(e.calls.some(c => c.body && c.body.action === 'purge')); assert.equal(e.unsubscribed, 1); assert.equal(e.win.localStorage.getItem('mu_push'), '0');
    assert.match(fs.readFileSync(path.join(ROOT, 'plus.js'), 'utf8'), /MU_PUSH\.purge/); e.app.close();
  });
  await ok('language change: the row is re-translated; an active subscription is re-sent to the server with the new language (so notifications use it)', async () => {
    const e = await bootPush(); await openSettings(e.app); const r = rowOf(e.app); r.inp.checked = true; r.inp.dispatchEvent(new e.win.Event('change', { bubbles: true })); await sleep(300);
    e.calls.length = 0; e.win.eval('LANG="ru";localStorage.setItem("mu_lang",LANG);refreshLanguageUI()'); await sleep(300);
    assert.equal(rowOf(e.app).sub.textContent, e.win.eval('T("pushOn")')); assert.match(rowOf(e.app).sub.textContent, /[\u0400-\u04FF]/);
    const re = e.calls.find(c => c.body && c.body.action === 'subscribe'); assert.ok(re && re.body.lang === 'ru'); e.app.close();
  });
  await ok('notification click → service worker message opens the friend’s chat; a message for a non-DM or unknown friend does nothing', async () => {
    const e = await bootPush(); await sleep(100);
    assert.equal(e.swListeners.length >= 1, true); const fire = d => e.swListeners.forEach(f => f({ data: d }));
    fire({ type: 'mu-open', uid: 'u_unknown', kind: 'dm' }); await sleep(120); assert.notEqual(e.win.eval('S.chatUid'), 'u_unknown');
    fire({ type: 'mu-open', uid: 'u_f1', kind: 'friend' }); await sleep(120); assert.notEqual(e.win.eval('S.chatUid'), 'u_f1');
    fire({ type: 'mu-open', uid: 'u_f1', kind: 'dm' }); await sleep(200); assert.equal(e.win.eval('S.chatUid'), 'u_f1'); e.app.close();
  });
  await ok('deep link /?dm=<uid> (from a notification opened in a new window) opens that chat once friends are loaded', async () => {
    const env = pushEnv(); const a = await loadApp({ url: 'https://cahsmusic.vercel.app/?pg=social&dm=u_f1', fb: { user: ME, seed: seed() }, setup: env.setup, settleMs: 250 });
    await sleep(1200); assert.equal(a.window.eval('S.chatUid'), 'u_f1'); a.close();
  });

  // ───────────────────────── Part C: service worker ─────────────────────────
  function sandbox(clientsList = []) {
    const handlers = {}; const shown = []; const opened = []; const posted = []; let focused = 0;
    const self = { addEventListener: (t, f) => { handlers[t] = f; }, registration: { showNotification: async (t, o) => { shown.push([t, o]); } }, skipWaiting() {}, clients: { claim() {}, matchAll: async () => clientsList.map(c => ({ ...c, focus: async () => { focused++; }, postMessage: m => posted.push(m) })), openWindow: async u => { opened.push(u); } }, location: { origin: 'https://cahsmusic.vercel.app' } };
    const ctx = vm.createContext({ self, caches: { open: async () => ({ addAll: async () => {}, put: async () => {}, match: async () => null }), keys: async () => [], delete: async () => true, match: async () => null }, fetch: async () => ({ ok: true }), Response: class {}, Request: class {}, URL, console, Promise, setTimeout, clearTimeout });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), ctx, { filename: 'sw.js' });
    const fire = async (type, ev) => { let p; const e = { ...ev, waitUntil: x => { p = x; } }; handlers[type](e); await p; };
    return { handlers, shown, opened, posted, fire, focused: () => focused };
  }
  const pushEv = (obj, raw) => ({ data: { json: () => { if (raw) throw new Error('not json'); return obj; }, text: () => raw || '' } });

  await ok('sw push: shows a notification (title, body, tag, icon, deep link) when the app is not in the foreground', async () => {
    const s = sandbox([]); await s.fire('push', pushEv({ title: 'Friend', body: 'hello there', tag: 'dm-u1', url: '/?pg=social&dm=u1', uid: 'u1', kind: 'dm' }));
    assert.equal(s.shown.length, 1); const [t, o] = s.shown[0]; assert.equal(t, 'Friend'); assert.equal(o.body, 'hello there'); assert.equal(o.tag, 'dm-u1'); assert.equal(o.icon, '/icon-192.png'); assert.equal(o.data.url, '/?pg=social&dm=u1'); assert.equal(o.data.uid, 'u1'); assert.equal(o.renotify, true);
  });
  await ok('sw push: no notification when a visible, focused app window exists (the UI already shows it); hidden windows still notify', async () => {
    const a = sandbox([{ focused: true, visibilityState: 'visible' }]); await a.fire('push', pushEv({ title: 'F', body: 'b' })); assert.equal(a.shown.length, 0);
    const b = sandbox([{ focused: false, visibilityState: 'hidden' }]); await b.fire('push', pushEv({ title: 'F', body: 'b' })); assert.equal(b.shown.length, 1);
  });
  await ok('sw push: a test push (force: true) is shown even when the app is focused', async () => {
    const s = sandbox([{ focused: true, visibilityState: 'visible' }]); await s.fire('push', pushEv({ title: 'Music Universe', body: 'Push notifications are working ✓', tag: 'mu-test', force: true, kind: 'test' })); assert.equal(s.shown.length, 1);
  });
  await ok('sw push: malformed / empty payloads still produce a safe notification; long text is cut; foreign URLs are replaced by "/"', async () => {
    const a = sandbox([]); await a.fire('push', pushEv(null, 'plain text body')); assert.equal(a.shown[0][0], 'Music Universe'); assert.equal(a.shown[0][1].body, 'plain text body');
    const b = sandbox([]); await b.fire('push', { data: null }); assert.equal(b.shown.length, 1);
    const c = sandbox([]); await c.fire('push', pushEv({ title: 'T'.repeat(200), body: 'B'.repeat(500), url: 'https://evil.example/phish' })); assert.equal(c.shown[0][0].length, 80); assert.equal(c.shown[0][1].body.length, 160); assert.equal(c.shown[0][1].data.url, '/');
  });
  await ok('sw notificationclick: focuses an open window and tells it which chat to open; opens a new window (deep link) when none is open', async () => {
    const closed = []; const a = sandbox([{ focused: false, visibilityState: 'hidden' }]);
    await a.fire('notificationclick', { notification: { close: () => closed.push(1), data: { url: '/?pg=social&dm=u1', uid: 'u1', kind: 'dm' } } });
    assert.equal(closed.length, 1); assert.equal(a.focused(), 1); assert.deepEqual(JSON.parse(JSON.stringify(a.posted[0])), { type: 'mu-open', url: '/?pg=social&dm=u1', uid: 'u1', kind: 'dm' }); assert.equal(a.opened.length, 0);
    const b = sandbox([]); await b.fire('notificationclick', { notification: { close() {}, data: { url: '/?pg=social&dm=u1', uid: 'u1', kind: 'dm' } } }); assert.deepEqual(b.opened, ['/?pg=social&dm=u1']);
    const c = sandbox([]); await c.fire('notificationclick', { notification: { close() {}, data: null } }); assert.deepEqual(c.opened, ['/']);
  });
  await ok('push.js is in the service-worker shell and loaded by index.html; /api/push is configured in vercel.json', () => {
    assert.match(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), /'\/push\.js'/); assert.match(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), /<script src="\/push\.js"><\/script>/);
    assert.ok(JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8')).functions['api/push.js']);
  });

  console.log(failed ? `\n${failed} test(s) FAILED` : '\nAll push tests passed');
  process.exit(failed ? 1 : 0);
})();
