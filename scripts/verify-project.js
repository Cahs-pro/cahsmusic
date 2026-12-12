#!/usr/bin/env node
'use strict';

/* Local, dependency-free checks for Music Universe before deployment. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const ROOT = path.resolve(__dirname, '..');
const errors = [];
const passed = [];
const skipped = [];

function pass(message) { passed.push(message); }
function fail(message) { errors.push(message); }
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === 'node_modules' || ent.name === '.git' || ent.name === '.vercel') continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}
function compile(source, label) {
  try { new vm.Script(source, { filename: label }); pass(`JavaScript syntax: ${label}`); }
  catch (e) { fail(`JavaScript syntax: ${label}: ${e.message}`); }
}
function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    status(code) { this.statusCode = code; return this; },
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; return this; },
    json(value) { this.body = value; return this; },
    end() { this.ended = true; return this; }
  };
}
async function expectApiStatus(file, req, expected, label) {
  try {
    const handler = require(path.join(ROOT, file));
    const res = mockRes();
    await handler(req, res);
    assert.equal(res.statusCode, expected, `${label}: expected ${expected}, got ${res.statusCode}`);
    pass(`API guard: ${label} -> HTTP ${expected}`);
  } catch (e) { fail(`API guard: ${label}: ${e.message}`); }
}

(async () => {
  // 1) Compile every first-party JavaScript file, including all serverless functions.
  const allFiles = walk(ROOT);
  const jsFiles = allFiles.filter(f => f.endsWith('.js'));
  for (const file of jsFiles) compile(fs.readFileSync(file, 'utf8'), path.relative(ROOT, file));

  // 2) Compile all inline executable scripts in each HTML document.
  const htmlFiles = allFiles.filter(f => f.endsWith('.html'));
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
    let match, index = 0;
    while ((match = scriptRe.exec(html))) {
      index++;
      if (/\bsrc\s*=/i.test(match[1])) continue;
      const type = (match[1].match(/\btype\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
      if (type && !/^(text|application)\/(javascript|ecmascript)$/i.test(type)) continue;
      const code = match[2].trim();
      if (code) compile(code, `${path.relative(ROOT, file)} inline script #${index}`);
    }
  }

  // 3) Parse all committed JSON files and verify package/lockfile consistency.
  const jsonFiles = allFiles.filter(f => f.endsWith('.json'));
  const jsonData = new Map();
  for (const file of jsonFiles) {
    try {
      jsonData.set(path.relative(ROOT, file), JSON.parse(fs.readFileSync(file, 'utf8')));
      pass(`JSON parse: ${path.relative(ROOT, file)}`);
    } catch (e) { fail(`JSON parse: ${path.relative(ROOT, file)}: ${e.message}`); }
  }
  const pkg = jsonData.get('package.json');
  const lock = jsonData.get('package-lock.json');
  if (pkg && lock) {
    try {
      assert.equal(lock.name, pkg.name, 'package-lock name mismatch');
      assert.equal(lock.version, pkg.version, 'package-lock version mismatch');
      assert.deepEqual(lock.packages?.['']?.dependencies || {}, pkg.dependencies || {}, 'package-lock root dependencies mismatch');
      assert.equal(pkg.engines?.node && Number(pkg.engines.node.replace(/[^0-9.]/g, '').split('.')[0]) >= 18, true, 'Node >=18 must be declared');
      pass('package.json and package-lock.json are consistent');
    } catch (e) { fail(`Package metadata: ${e.message}`); }
  }

  // 4) Check duplicate HTML IDs and local HTML file references.
  for (const file of htmlFiles) {
    const rel = path.relative(ROOT, file);
    const html = fs.readFileSync(file, 'utf8');
    // Ignore CSS and JavaScript strings: their id= snippets are not static DOM IDs.
    const markupOnly = html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '').replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, '');
    const ids = [...markupOnly.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map(m => m[1]);
    const duplicate = ids.find((id, i) => ids.indexOf(id) !== i);
    if (duplicate) fail(`Duplicate HTML id in ${rel}: ${duplicate}`);
    else pass(`HTML IDs unique: ${rel} (${ids.length} IDs)`);

    const attrRe = /\b(?:src|href|poster)\s*=\s*["'](\/[^"'#?]+)["']/gi;
    let m;
    while ((m = attrRe.exec(html))) {
      const urlPath = m[1];
      if (urlPath.startsWith('/api/')) continue;
      if (urlPath === '/firebase-config.js') continue; // intentionally separate optional file
      if (['/terms', '/privacy', '/copyright'].includes(urlPath)) continue; // Vercel rewrites
      const disk = path.join(ROOT, urlPath.replace(/^\//, ''));
      if (!fs.existsSync(disk)) fail(`Missing local HTML resource: ${rel} -> ${urlPath}`);
    }
  }

  // 5) Validate manifest icons and the service worker app-shell file list.
  const manifest = jsonData.get('manifest.json');
  for (const icon of (manifest?.icons || [])) {
    if (!icon.src || !fs.existsSync(path.join(ROOT, icon.src.replace(/^\//, '')))) {
      fail(`Missing manifest icon: ${icon.src || '(no src)'}`);
    }
  }
  const sw = read('sw.js');
  const shellBlock = (sw.match(/const APP_SHELL = \[([\s\S]*?)\];/) || [])[1] || '';
  const shellPaths = [...shellBlock.matchAll(/["'](\/[A-Za-z0-9_./-]+)["']/g)].map(m => m[1]);
  for (const p of shellPaths) {
    if (p === '/') continue;
    if (!fs.existsSync(path.join(ROOT, p.replace(/^\//, '')))) fail(`Missing service-worker shell file: ${p}`);
  }
  // Cache version is read from sw.js itself (no hard-coded expectation). It must be a vNN string, and the
  // "Version: NN" line in the file header must agree with it so the two cannot drift apart.
  const swVersion = (sw.match(/const VERSION = '(v\d+)'/) || [])[1];
  const swHeaderVersion = (sw.match(/^\s*\*\s*Version:\s*(\d+)\s*$/m) || [])[1];
  if (!swVersion) fail("Service worker has no `const VERSION = 'vNN'` declaration.");
  else if (swHeaderVersion && 'v' + swHeaderVersion !== swVersion) fail(`Service worker header says "Version: ${swHeaderVersion}" but VERSION is ${swVersion}.`);
  else pass(`Service worker shell paths exist (${shellPaths.length} paths), cache version ${swVersion}`);

  // Exercise the Service Worker cache guards without registering a real worker.
  try {
    const swContext = {
      self: { location: { origin: 'https://music-universe.test' }, addEventListener() {} },
      URL, Request, Response, Headers, AbortSignal,
      console: { warn() {}, error() {}, log() {} },
      fetch: async () => new Response('', { status: 200 })
    };
    vm.runInNewContext(sw, swContext, { filename: 'sw.js (unit context)' });
    const htmlResponse = new Response('<!doctype html>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    const jsResponse = new Response('window.ok=true;', { status: 200, headers: { 'Content-Type': 'application/javascript' } });
    assert.equal(swContext.isCacheable(htmlResponse), false, 'HTML must not be cached as a static script/resource');
    assert.equal(swContext.isCacheable(htmlResponse, true), true, 'HTML document should be cacheable for navigation/app shell');
    assert.equal(swContext.isCacheable(jsResponse), true, 'JavaScript resource should be cacheable');
    assert.equal(swContext.isCacheable(new Response('', { status: 404 })), false, '404 response must not be cached');
    assert.equal(swContext.isLiveOrSensitiveHost(new URL('https://fonts.googleapis.com/css2?family=Inter')), false, 'Google Fonts should use the font cache');
    assert.equal(swContext.isLiveOrSensitiveHost(new URL('https://example-default-rtdb.firebaseio.com/')), true, 'Firebase traffic must remain network-only');
    pass('Service Worker cache rules: HTML navigation, JS assets, 404, Google Fonts and Firebase');
  } catch (e) { fail(`Service Worker cache tests: ${e.message}`); }

  // Check Vercel rewrite destinations are real project files.
  const vercel = jsonData.get('vercel.json');
  for (const route of (vercel?.rewrites || [])) {
    const destination = route.destination;
    if (destination && destination.startsWith('/') && !destination.includes(':')) {
      if (!fs.existsSync(path.join(ROOT, destination.replace(/^\//, '')))) fail(`Missing Vercel rewrite target: ${route.source} -> ${destination}`);
    }
  }
  pass('Vercel rewrite destinations point to existing project files');

  // 6) Verify separate Firebase configuration files are NOT in the main project.
  for (const externalFile of ['firebase-config.js', 'firebase.json', 'database.rules.json']) {
    if (fs.existsSync(path.join(ROOT, externalFile))) fail(`External Firebase file must remain separate: ${externalFile}`);
    else pass(`External configuration excluded from main archive: ${externalFile}`);
  }
  if (!read('index.html').includes('src="/firebase-config.js"')) fail('index.html no longer loads the separately supplied /firebase-config.js');
  else pass('index.html supports separately supplied Firebase configuration');

  // 7) API input/method guards; these tests never call external services.
  await expectApiStatus('api/search.js', { method: 'POST', query: {} }, 405, 'search rejects POST');
  await expectApiStatus('api/search.js', { method: 'GET', query: { q: 'x' } }, 400, 'search rejects short query');
  await expectApiStatus('api/related.js', { method: 'GET', query: { v: 'bad' } }, 400, 'related rejects invalid video ID');
  await expectApiStatus('api/lyrics.js', { method: 'GET', query: {} }, 400, 'lyrics rejects missing track');
  await expectApiStatus('api/yt-meta.js', { method: 'GET', query: { ids: 'bad' } }, 400, 'yt-meta rejects invalid IDs');
  await expectApiStatus('api/dl.js', { method: 'GET', query: { v: 'bad' }, headers: {} }, 400, 'download rejects invalid video ID');
  await expectApiStatus('api/yt-playlist.js', { method: 'POST', query: {} }, 405, 'yt-playlist rejects POST');
  await expectApiStatus('api/yt-playlist.js', { method: 'GET', query: { list: 'bad' } }, 400, 'yt-playlist rejects invalid list id');
  await expectApiStatus('api/yt-playlist.js', { method: 'GET', query: { list: 'RDEMabcdefghij' } }, 422, 'yt-playlist rejects auto Mix lists');

  // Admin endpoint imports firebase-admin at module load; it is checked after npm install.
  if (fs.existsSync(path.join(ROOT, 'node_modules/firebase-admin'))) {
    await expectApiStatus('api/admin-vip.js', { method: 'POST', body: {}, headers: {} }, 400, 'admin-vip rejects missing credentials');
  } else {
    skipped.push('admin-vip runtime guard (run npm ci first; syntax already checked)');
  }

  // 8) Basic structural assertions for the expected Vercel static root/function layout.
  for (const p of ['index.html', 'vercel.json', 'manifest.json', 'sw.js', 'api/search.js', 'api/related.js']) {
    if (!fs.existsSync(path.join(ROOT, p))) fail(`Required project-root file missing: ${p}`);
  }
  pass('Vercel project uses flat root layout with API function files');

  // 9) i18n tables (az / en / ru) and the generated legal pages must be consistent.
  const { spawnSync } = require('node:child_process');
  const sub = (label, args) => {
    const r = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8' });
    const lines = (r.stdout || '').trim().split('\n');
    if (r.status === 0) pass(`${label}: ${lines.filter(l => /^(check-i18n|PASS)/.test(l)).join(' | ') || 'ok'}`);
    else fail(`${label} failed:\n${(r.stdout || '') + (r.stderr || '')}`.trim());
  };
  sub('i18n consistency (scripts/check-i18n.js)', ['scripts/check-i18n.js']);
  sub('legal pages in sync with scripts/legal/*.js (scripts/build-legal.js --check)', ['scripts/build-legal.js', '--check']);

  console.log('\nMUSIC UNIVERSE — LOCAL VERIFICATION');
  console.log(`Passed: ${passed.length}`);
  console.log(`Failed: ${errors.length}`);
  if (skipped.length) console.log(`Skipped: ${skipped.length}`);
  for (const item of passed) console.log(`PASS  ${item}`);
  for (const item of skipped) console.log(`SKIP  ${item}`);
  for (const item of errors) console.error(`FAIL  ${item}`);
  if (errors.length) process.exitCode = 1;
})();