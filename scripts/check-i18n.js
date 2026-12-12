#!/usr/bin/env node
'use strict';
/* i18n consistency check (az / en / ru). Part of `npm run check`.
   1) Static: parses every JS file and every inline <script> of index.html with acorn, finds translation tables
      ({az:{…}, en:{…}, ru:{…}} objects and Object.assign(X.az|en|ru, {…}) extensions) and checks, per table group:
        ERROR  a key exists in one language but not in the others
        ERROR  an empty value in one language while another language has text
        ERROR  a {param} placeholder present in one language but missing in another
        WARN   en / ru value identical to az (probably left untranslated) unless listed in scripts/i18n-allow.json
   2) Server codes: every `code:` / `noticeCode:` returned by api/*.js has an api_<code> text in all three languages.
   3) Runtime (jsdom, skipped if jsdom is not installed): text that is identical in az, en AND ru after load = hard-coded text → WARN.
   Exit code 1 on any ERROR. Warnings never fail the build; `--strict` turns them into errors. */
const fs = require('node:fs');
const path = require('node:path');
const acorn = require('acorn');
const ROOT = path.resolve(__dirname, '..');
const LANGS = ['az', 'en', 'ru'];
const strict = process.argv.includes('--strict');
const allow = fs.existsSync(path.join(__dirname, 'i18n-allow.json')) ? JSON.parse(fs.readFileSync(path.join(__dirname, 'i18n-allow.json'), 'utf8')) : { identical: [], runtime: [] };
const allowIdentical = new Set(allow.identical || []), allowRuntime = new Set(allow.runtime || []);

const errors = [], warns = [];
const E = m => errors.push(m), W = m => warns.push(m);

const SKIP_FILES = new Set(['legal-i18n.js', 'firebase-config.js', 'sw.js']);
const jsFiles = fs.readdirSync(ROOT).filter(f => f.endsWith('.js') && !SKIP_FILES.has(f));
const sources = [];                                    // { file, code }
for (const f of jsFiles) sources.push({ file: f, code: fs.readFileSync(path.join(ROOT, f), 'utf8') });
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
[...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].forEach((m, i) => sources.push({ file: 'index.html#script' + (i + 1), base: 'index.html', code: m[1] }));

// ── tiny AST walker ──
function walk(node, fn) {
  if (!node || typeof node.type !== 'string') return;
  fn(node);
  for (const k of Object.keys(node)) {
    const v = node[k];
    if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && walk(c, fn));
    else if (v && typeof v.type === 'string') walk(v, fn);
  }
}
const propName = p => p.key && (p.key.type === 'Identifier' ? p.key.name : p.key.type === 'Literal' ? String(p.key.value) : null);
const exprName = n => n ? (n.type === 'Identifier' ? n.name : n.type === 'MemberExpression' ? exprName(n.object) + '.' + (n.property.name || n.property.value) : '?') : '?';
function valueOf(n) {
  if (!n) return { dyn: true };
  if (n.type === 'Literal' && typeof n.value === 'string') return { str: n.value };
  if (n.type === 'TemplateLiteral' && n.expressions.length === 0) return { str: n.quasis.map(q => q.value.cooked).join('') };
  if (n.type === 'TemplateLiteral') return { str: n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? '${…}' : '')).join(''), dyn: true };
  return { dyn: true };
}
function tableOf(objExpr) {
  const t = new Map();
  for (const p of objExpr.properties) { if (p.type !== 'Property') continue; const k = propName(p); if (k != null) t.set(k, { ...valueOf(p.value), line: p.loc.start.line }); }
  return t;
}

// groups: key = base file + ':' + table name → { az: Map, en: Map, ru: Map }
const groups = new Map();
const grp = (file, name) => { const k = file + ':' + name; if (!groups.has(k)) groups.set(k, { file, name, az: new Map(), en: new Map(), ru: new Map(), where: {} }); return groups.get(k); };
const merge = (g, lang, tbl, file) => { for (const [k, v] of tbl) { if (g[lang].has(k) && g[lang].get(k).str !== v.str && !v.dyn) { /* later definition wins (Object.assign semantics) */ } g[lang].set(k, { ...v, src: file }); } };

for (const { file, base, code } of sources) {
  let ast;
  try { ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script', locations: true, allowReturnOutsideFunction: true }); }
  catch (e) { E(`${file}: cannot parse (${e.message})`); continue; }
  const fileKey = base || file;
  walk(ast, n => {
    // {az:{…}, en:{…}, ru:{…}}
    if (n.type === 'ObjectExpression') {
      const subs = {}; for (const p of n.properties) { const k = p.type === 'Property' && propName(p); if (LANGS.includes(k) && p.value.type === 'ObjectExpression') subs[k] = p.value; }
      if (Object.keys(subs).length >= 2) {
        // name = nearest declarator / assignment target
        const name = n.__name || 'anon@' + n.loc.start.line;
        const g = grp(fileKey, name); g.where[file] = n.loc.start.line;
        for (const l of Object.keys(subs)) merge(g, l, tableOf(subs[l]), file);
      }
    }
    if (n.type === 'VariableDeclarator' && n.init && n.init.type === 'ObjectExpression') n.init.__name = n.id.name;
    if (n.type === 'AssignmentExpression' && n.right.type === 'ObjectExpression') n.right.__name = exprName(n.left);
    // Object.assign(X.az, {…})
    if (n.type === 'CallExpression' && exprName(n.callee) === 'Object.assign' && n.arguments.length >= 2) {
      const t = n.arguments[0];
      if (t.type === 'MemberExpression' && LANGS.includes(t.property.name || t.property.value)) {
        const lang = t.property.name || t.property.value, g = grp(fileKey, exprName(t.object));
        for (const a of n.arguments.slice(1)) if (a.type === 'ObjectExpression') merge(g, lang, tableOf(a), file);
      }
    }
  });
}

// ── checks per group ──
const params = s => [...String(s || '').matchAll(/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g)].map(m => m[1]).sort().join(',');
let tablesChecked = 0, keysChecked = 0;
for (const g of groups.values()) {
  if (!LANGS.every(l => g[l].size)) { if (LANGS.some(l => g[l].size)) E(`${g.file} [${g.name}]: table exists only for ${LANGS.filter(l => g[l].size).join(', ')}`); continue; }
  tablesChecked++;
  const all = new Set(LANGS.flatMap(l => [...g[l].keys()]));
  for (const k of all) {
    keysChecked++;
    const miss = LANGS.filter(l => !g[l].has(k));
    if (miss.length) { E(`${g.file} [${g.name}] key "${k}" missing in ${miss.join(', ')}`); continue; }
    const v = Object.fromEntries(LANGS.map(l => [l, g[l].get(k)]));
    const strs = LANGS.map(l => v[l].str);
    if (strs.some(s => s === undefined)) continue;                       // functions etc.
    const empty = LANGS.filter(l => v[l].str.trim() === '');
    if (empty.length && empty.length < 3) E(`${g.file} [${g.name}] key "${k}" is empty in ${empty.join(', ')} but not in the others`);
    if (new Set(LANGS.map(l => params(v[l].str))).size > 1) E(`${g.file} [${g.name}] key "${k}": {param} placeholders differ between languages`);
    if (empty.length) continue;
    const letters = s => /[A-Za-zƏəİıÖöÜüĞğŞşÇçА-Яа-я]{3,}/.test(s.replace(/\{[^}]*\}|\$\{…\}/g, ''));
    for (const l of ['en', 'ru']) if (v[l].str === v.az.str && letters(v.az.str) && !allowIdentical.has(g.file + ':' + k) && !allowIdentical.has('*:' + k)) {
      (W.seen = W.seen || new Set()); const id = g.file + ' [' + g.name + '] "' + k + '" = ' + JSON.stringify(v.az.str.slice(0, 50)); if (!W.seen.has(id + l)) { W.seen.add(id + l); W(`${id} is identical in az and ${l} (untranslated?)`); }
    }
  }
}

// ── server codes ──
const codes = new Set();
for (const f of fs.readdirSync(path.join(ROOT, 'api')).filter(f => f.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(ROOT, 'api', f), 'utf8');
  for (const m of src.matchAll(/\b(?:code|noticeCode):\s*"([a-z_]+)"/g)) codes.add(m[1]);
}
const txg = groups.get('index.html:TX');
if (!txg) E('index.html: TX table not found');
else for (const c of codes) for (const l of LANGS) if (!txg[l].has('api_' + c)) E(`api code "${c}" has no TX.${l}.api_${c} text in index.html`);

// ── runtime scan for hard-coded text ──
(async () => {
  let runtime = 'skipped';
  try {
    require.resolve('jsdom'); require.resolve('fake-indexeddb');
    const { loadApp } = require('./lib/harness');
    const { dump } = require('./lib/domdump');
    const skip = el => el.id === 'toast';
    const d = {};
    for (const l of LANGS) { const a = await loadApp({ lang: l, settleMs: 60 }); d[l] = dump(a.document, { skip }); a.close(); }
    let n = 0;
    for (const [k, v] of d.az) {
      if (!(d.en.get(k) === v && d.ru.get(k) === v)) continue;
      if (!/[A-Za-zƏəİıÖöÜüĞğŞşÇç]{3,}/.test(v) || /^[\d\s:.\-–—·•/|+%×x©]+$/.test(v)) continue;
      if (allowRuntime.has(v)) continue;
      W(`runtime: "${v.slice(0, 60)}" is identical in az / en / ru at ${k.slice(-60)} (hard-coded?)`); n++;
    }
    runtime = n + ' hard-coded candidates';
  } catch (e) { if (e && e.code !== 'MODULE_NOT_FOUND') W('runtime scan failed: ' + e.message); }

  console.log(`check-i18n: ${tablesChecked} translation tables, ${keysChecked} keys, ${codes.size} server codes; runtime scan: ${runtime}`);
  warns.forEach(w => console.log('WARN  ' + w));
  errors.forEach(e => console.log('ERROR ' + e));
  const bad = errors.length + (strict ? warns.length : 0);
  console.log(bad ? `FAIL  ${errors.length} error(s), ${warns.length} warning(s)` : `PASS  i18n tables consistent (${warns.length} warning(s))`);
  process.exit(bad ? 1 : 0);
})();
if (process.argv.includes('--list')) for (const g of groups.values()) console.log('table', g.file, '[' + g.name + ']', LANGS.map(l => g[l].size).join('/'));
