'use strict';
/* Minimal in-memory Firebase (compat API subset) for jsdom tests: auth with a signed-in user + a Realtime Database
   with ref().on/once/get/set/update/push/remove/transaction/orderByChild/limitToLast/equalTo/onDisconnect.
   NOT a rules engine — it only lets the UI run signed-in code paths offline. */
function install(win, { user, seed, failGet = [], denyWrite = [] } = {}) {
  const root = JSON.parse(JSON.stringify(seed || {}));
  const listeners = [];
  const seg = p => String(p || '').split('/').filter(Boolean);
  const getAt = (path) => { let n = root; for (const k of seg(path)) { if (n == null || typeof n !== 'object') return null; n = n[k]; } return n === undefined ? null : n; };
  const resolveTs = v => { if (v && typeof v === 'object') { if (v['.sv'] === 'timestamp') return Date.now(); for (const k of Object.keys(v)) v[k] = resolveTs(v[k]); } return v; };
  const denied = path => denyWrite.some(p => path === p || path.startsWith(p + '/') || (p.endsWith('*') && path.startsWith(p.slice(0, -1))));
  const deny = path => { const e = new Error('PERMISSION_DENIED: Permission denied (' + path + ')'); e.code = 'PERMISSION_DENIED'; return e; };
  const setAt = (path, v) => {
    const ks = seg(path); if (!ks.length) { Object.keys(root).forEach(k => delete root[k]); Object.assign(root, v || {}); return; }
    let n = root; for (let i = 0; i < ks.length - 1; i++) { if (n[ks[i]] == null || typeof n[ks[i]] !== 'object') n[ks[i]] = {}; n = n[ks[i]]; }
    if (v === null || v === undefined) delete n[ks[ks.length - 1]]; else n[ks[ks.length - 1]] = resolveTs(JSON.parse(JSON.stringify(v)));
  };
  const snap = (path, val) => {
    const s = {
      key: seg(path).slice(-1)[0] || null, val: () => (val === undefined ? null : JSON.parse(JSON.stringify(val))), exists: () => val !== null && val !== undefined,
      child: k => snap(path + '/' + k, val && typeof val === 'object' ? (val[k] === undefined ? null : val[k]) : null),
      numChildren: () => (val && typeof val === 'object' ? Object.keys(val).length : 0),
      forEach: cb => { if (val && typeof val === 'object') for (const k of Object.keys(val)) if (cb(snap(path + '/' + k, val[k])) === true) break; return false; },
    };
    return s;
  };
  const notify = () => listeners.slice().forEach(l => { try { l.run(); } catch (_) {} });
  let pushN = 0;
  function ref(path, q = {}) {
    const r = {
      path, key: seg(path).slice(-1)[0] || null,
      child: k => ref(path + '/' + k),
      get parent() { return ref(seg(path).slice(0, -1).join('/')); },
      _val() {
        let v = getAt(path);
        if (q.orderBy && v && typeof v === 'object') {
          let ents = Object.entries(v).sort((a, b) => { const x = (a[1] || {})[q.orderBy], y = (b[1] || {})[q.orderBy]; return x > y ? 1 : x < y ? -1 : 0; });
          if (q.equalTo !== undefined) ents = ents.filter(e => (e[1] || {})[q.orderBy] === q.equalTo);
          if (q.last) ents = ents.slice(-q.last); if (q.first) ents = ents.slice(0, q.first);
          v = Object.fromEntries(ents);
        }
        return v;
      },
      once: async () => snap(path, path === '.info/serverTimeOffset' ? 0 : r._val()),
      get: async () => { if (failGet.some(p => path === p || path.startsWith(p + '/'))) throw new Error('fake read failure: ' + path); return snap(path, r._val()); },
      on(ev, cb) {
        if (ev === 'child_added') {                      // per-child events: existing children first, then every new key
          const seen = new Set();
          const runC = () => { const v = r._val(); if (v && typeof v === 'object') for (const k of Object.keys(v)) if (!seen.has(k)) { seen.add(k); cb(snap(path + '/' + k, v[k])); } };
          listeners.push({ path, cb, run: runC }); Promise.resolve().then(runC); return cb;
        }
        const run = () => cb(snap(path, path === '.info/serverTimeOffset' ? 0 : r._val())); listeners.push({ path, cb, run }); Promise.resolve().then(run); return cb; },
      off(ev, cb) { for (let i = listeners.length - 1; i >= 0; i--) if (listeners[i].path === path && (!cb || listeners[i].cb === cb)) listeners.splice(i, 1); },
      set: async v => { if (denied(path)) throw deny(path); setAt(path, v); notify(); }, update: async v => { if (denied(path)) throw deny(path); for (const [k, x] of Object.entries(v || {})) setAt(path + '/' + k, x); notify(); },
      remove: async () => { if (denied(path)) throw deny(path); setAt(path, null); notify(); },
      push(v) { const id = '-fk' + String(++pushN).padStart(17, '0'); const c = ref(path + '/' + id); const p = v === undefined ? Promise.resolve() : c.set(v); c.then = p.then.bind(p); c.catch = p.catch.bind(p); return c; },
      transaction: async fn => { const nv = fn(getAt(path)); if (nv !== undefined) { setAt(path, nv); notify(); } return { committed: true, snapshot: snap(path, getAt(path)) }; },
      orderByChild: k => ref(path, { ...q, orderBy: k }), orderByKey: () => ref(path, q), limitToLast: n => ref(path, { ...q, last: n }), limitToFirst: n => ref(path, { ...q, first: n }),
      equalTo: v => ref(path, { ...q, equalTo: v }), startAt: () => ref(path, q), endAt: () => ref(path, q),
      onDisconnect: () => ({ set: async () => {}, remove: async () => {}, update: async () => {}, cancel: async () => {} }),
    };
    return r;
  }
  const authUser = user ? Object.assign({ delete: async () => {}, getIdToken: async () => 'tok' }, user) : null;
  const auth = { currentUser: authUser, onAuthStateChanged(cb) { Promise.resolve().then(() => cb(authUser)); return () => {}; }, signInWithPopup: async () => ({ user: authUser }), signInWithRedirect: async () => {}, getRedirectResult: async () => ({ user: null }), signOut: async () => {}, setPersistence: async () => {} };
  const database = { ref: p => ref(p), goOnline() {}, goOffline() {} };
  const fb = { apps: [{}], initializeApp() {}, auth: Object.assign(() => auth, { GoogleAuthProvider: class { addScope() {} setCustomParameters() {} }, Auth: { Persistence: { LOCAL: 'local' } } }), database: Object.assign(() => database, { ServerValue: { TIMESTAMP: { '.sv': 'timestamp' } } }) };
  win.firebase = fb; win.MU_FIREBASE_CONFIG = { apiKey: 'fake', authDomain: 'fake', databaseURL: 'https://fake.firebaseio.com', projectId: 'fake' };
  return { root, getAt, setAt, listenerCount: p => listeners.filter(l => l.path === p).length, notify };
}
module.exports = { install };
