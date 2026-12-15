'use strict';
/* jsdom harness: loads the real index.html with every first-party script, offline.
   External CDN scripts are replaced by local copies (Dexie) or fakes (YouTube IFrame API, Firebase = disabled).
   Used by scripts/test-playback-nav.js and scripts/test-i18n-dom.js. */
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const { IDBKeyRange } = require('fake-indexeddb');
const FDBFactory = require('fake-indexeddb/lib/FDBFactory').default || require('fake-indexeddb/lib/FDBFactory');
const fakeFirebase = require('./fake-firebase');

const ROOT = path.resolve(__dirname, '..', '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function inlineScripts(html, extra) {
  // 1) drop every external CDN <script src="https://...">; 2) inline /local.js files; 3) optional fakes
  const dexie = fs.readFileSync(path.join(ROOT, 'node_modules', 'dexie', 'dist', 'dexie.js'), 'utf8');
  html = html.replace(/<script\b[^>]*\bsrc="https:\/\/cdn\.jsdelivr\.net\/npm\/dexie[^>]*><\/script>/i, () => '<script>' + dexie.replace(/<\/script/gi, '<\\/script') + '</script>');
  html = html.replace(/<script\b[^>]*\bsrc="https?:\/\/[^"]*"[^>]*><\/script>/gi, '');
  html = html.replace(/<script\b[^>]*\bsrc="\/firebase-config\.js"[^>]*><\/script>/i, '');      // Firebase stays disabled (FB = false)
  html = html.replace(/<script\s+src="\/([A-Za-z0-9_.-]+\.js)"\s*><\/script>/g, (m, file) => {
    if (!fs.existsSync(path.join(ROOT, file))) return '';
    return '<script>' + read(file).replace(/<\/script/gi, '<\\/script') + '</script>';
  });
  return extra ? html.replace('</body>', extra + '</body>') : html;
}

/** Creates a window running the whole app. opts: { setup(win), lang, localStorage:{k:v}, file:'index.html', fb: false | true | {user, seed} (in-memory fake Firebase, signed in) } */
async function loadApp(opts = {}) {
  const file = opts.file || 'index.html';
  let html = read(file);
  html = inlineScripts(html);
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(String(e && e.detail && e.detail.stack || e && e.stack || e)));
  vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ')));
  const dom = new JSDOM(html, {
    url: opts.url || 'https://cahsmusic.vercel.app/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(win) {
      if (opts.fb) win.__fb = fakeFirebase.install(win, opts.fb === true ? { user: { uid: 'u_me', displayName: 'Me Tester', email: 'me@example.com', photoURL: '' } } : opts.fb);
      win.indexedDB = new FDBFactory();            // fresh, isolated database per app instance
      win.IDBKeyRange = IDBKeyRange;
      try { Object.entries(opts.localStorage || {}).forEach(([k, v]) => win.localStorage.setItem(k, v)); } catch (_) {}
      if (opts.lang) win.localStorage.setItem('mu_lang', opts.lang);
      win.matchMedia = win.matchMedia || (q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
      win.fetch = opts.fetch || (async () => ({ ok: false, status: 503, json: async () => ({}), text: async () => '', headers: { get: () => '' } }));
      win.scrollTo = () => {};
      win.HTMLElement.prototype.scrollIntoView = function () {};
      win.HTMLCanvasElement.prototype.getContext = () => null;
      win.HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
      win.HTMLMediaElement.prototype.pause = function () {};
      win.IntersectionObserver = win.IntersectionObserver || class { observe() {} unobserve() {} disconnect() {} };
      win.ResizeObserver = win.ResizeObserver || class { observe() {} unobserve() {} disconnect() {} };
      win.Notification = win.Notification || class { static get permission() { return 'denied'; } static requestPermission() { return Promise.resolve('denied'); } };
      // Fake YouTube IFrame player: records calls so tests can see what the UI asked it to do
      win.__ytCalls = [];
      win.YT = { Player: class { constructor(id, cfg) { this.cfg = cfg; win.__yt = this; setTimeout(() => cfg.events && cfg.events.onReady && cfg.events.onReady({ target: this }), 0); }
        loadVideoById(o) { win.__ytCalls.push(['loadVideoById', o]); } playVideo() { win.__ytCalls.push(['playVideo']); } pauseVideo() { win.__ytCalls.push(['pauseVideo']); }
        stopVideo() { win.__ytCalls.push(['stopVideo']); } seekTo(s) { win.__ytCalls.push(['seekTo', s]); } setVolume() {} getVolume() { return 70; }
        getCurrentTime() { return 0; } getDuration() { return 200; } getVideoLoadedFraction() { return 0; } getPlayerState() { return -1; }
        isMuted() { return false; } mute() {} unMute() {} setPlaybackRate() {} getVideoData() { return {}; } } , PlayerState: { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 } };
      // Media Session stub with a handler registry
      const handlers = {};
      Object.defineProperty(win.navigator, 'mediaSession', { configurable: true, value: { metadata: null, playbackState: 'none', setActionHandler(a, h) { handlers[a] = h; }, setPositionState() {}, __handlers: handlers } });
      win.MediaMetadata = win.MediaMetadata || class { constructor(o) { Object.assign(this, o); } };
      if (opts.setup) opts.setup(win);                 // test-specific stubs (service worker, push, wake lock …) — runs before app scripts
    },
  });
  const w = dom.window;
  // let async init (Dexie, onReady, timers set at load) settle
  await new Promise(r => setTimeout(r, opts.settleMs ?? 120));
  if (w.onYouTubeIframeAPIReady) { try { w.onYouTubeIframeAPIReady(); } catch (_) {} await new Promise(r => setTimeout(r, 20)); }
  return { dom, window: w, document: w.document, errors, close() { try { w.close(); } catch (_) {} } };
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = { loadApp, sleep, ROOT, read, inlineScripts };
