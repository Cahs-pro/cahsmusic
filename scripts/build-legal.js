#!/usr/bin/env node
'use strict';
/* Generates terms.html, privacy.html, copyright.html and legal-i18n.js from scripts/legal/*.js (single source for az / en / ru).
   Usage:  node scripts/build-legal.js          → writes the files
           node scripts/build-legal.js --check  → exits 1 if the committed files differ from the source (used by npm run check) */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const C = require('./legal/common');
const LANGS = ['az', 'en', 'ru'];
const PAGES = ['terms', 'privacy', 'copyright'];
const SRC = Object.fromEntries(PAGES.map(p => [p, require('./legal/' + p)]));

const DESC = {
  terms: { az: 'Music Universe istifadə şərtləri.', en: 'Music Universe terms of use.', ru: 'Условия использования Music Universe.' },
  privacy: { az: 'Music Universe məxfilik siyasəti: hansı məlumatlar harada saxlanır və kim görə bilər.', en: 'Music Universe privacy policy: what data is stored where and who can see it.', ru: 'Политика конфиденциальности Music Universe: какие данные где хранятся и кто может их видеть.' },
  copyright: { az: 'Music Universe müəllif hüquqları və şikayət proseduru.', en: 'Music Universe copyright information and takedown procedure.', ru: 'Авторские права Music Universe и порядок подачи жалоб.' }
};

const updated = l => `${C.UPDATED_LABEL[l]}: ${C.MONTHS[l][C.UPDATED.month - 1]} ${C.UPDATED.year}`;
function tokens(str, l) {
  return str.replace(/\{(MAIL|OPERATOR|ADDRESS|REGION|LOGS|MILLINET|TERMS|PRIVACY|COPYRIGHT)\}/g, (m, k) => {
    if (k === 'MAIL') return `<a href="mailto:${C.EMAIL}">${C.EMAIL}</a>`;
    if (['TERMS', 'PRIVACY', 'COPYRIGHT'].includes(k)) return `<a href="/${k.toLowerCase()}">${C.NAV[l][k.toLowerCase()]}</a>`;
    return `<span class="todo">[TODO-${k}: ${C.TODO[k][l]}]</span>`;
  });
}

// ── translation tables ──
const TEXT = { common: {} };
for (const l of LANGS) TEXT.common[l] = { language: C.NAV[l].language, updated: updated(l), terms: C.NAV[l].terms, privacy: C.NAV[l].privacy, copyright: C.NAV[l].copyright };
for (const p of PAGES) {
  TEXT[p] = {};
  for (const l of LANGS) {
    TEXT[p][l] = { title: SRC[p].title[l], metaDesc: DESC[p][l] };
    for (const [, key, tr] of SRC[p].blocks) TEXT[p][l][key] = tokens(tr[l], l);
  }
}

// ── static HTML (Azerbaijani default; legal-i18n.js switches it live) ──
const CSS = `*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#080c12;color:#eef2ff;line-height:1.7;padding:0 0 60px}
.nav{background:#0e1521;border-bottom:1px solid rgba(100,140,255,.1);padding:16px 24px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.logo{color:#1ed760;font-weight:800;font-size:1.1rem;text-decoration:none}
.back{color:#7b90b5;font-size:.85rem;text-decoration:none}
.back:hover{color:#eef2ff}
.wrap{max-width:720px;margin:0 auto;padding:40px 24px}
h1{font-size:1.8rem;font-weight:800;color:#eef2ff;margin-bottom:8px}
.date{color:#7b90b5;font-size:.85rem;margin-bottom:36px}
h2{font-size:1.05rem;font-weight:700;color:#1ed760;margin:32px 0 10px}
p{color:#b0bfd4;margin-bottom:12px;font-size:.95rem}
ul{color:#b0bfd4;margin:0 0 12px 20px;font-size:.95rem}
ul li{margin-bottom:6px}
a{color:#1ed760;text-decoration:none}
a:hover{text-decoration:underline}
.box{background:#0e1521;border:1px solid rgba(100,140,255,.1);border-radius:12px;padding:20px 24px;margin:20px 0}
.box p{margin:0}
.todo{background:rgba(255,193,7,.14);color:#ffd666;border-radius:4px;padding:0 4px}
.foot{margin-top:40px;padding-top:18px;border-top:1px solid rgba(100,140,255,.1);font-size:.82rem;color:#7b90b5}
.foot a{color:#7b90b5;text-decoration:underline}
.lang{margin-left:auto;display:flex;align-items:center;gap:7px;color:#7b90b5;font-size:.8rem}
.lang select{background:#151f30;color:#eef2ff;border:1px solid #29364d;border-radius:8px;padding:6px 9px;font:inherit}
@media(max-width:480px){.wrap{padding-top:28px}.nav{padding:13px 16px}.lang label{display:none}}`;

function body(p) {
  const tr = TEXT[p].az; const out = []; let ul = false;
  for (const [type, key] of SRC[p].blocks) {
    if (type !== 'li' && ul) { out.push('</ul>'); ul = false; }
    if (type === 'li') { if (!ul) { out.push('<ul>'); ul = true; } out.push(`<li data-i18n="${key}">${tr[key]}</li>`); }
    else if (type === 'h2') out.push(`<h2 data-i18n="${key}">${tr[key]}</h2>`);
    else if (type === 'box') out.push(`<div class="box"><p data-i18n="${key}">${tr[key]}</p></div>`);
    else out.push(`<p data-i18n="${key}">${tr[key]}</p>`);
  }
  if (ul) out.push('</ul>');
  return out.join('\n');
}

function page(p) {
  const T = TEXT[p].az;
  return `<!DOCTYPE html>
<html lang="az"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>${T.title} — Music Universe</title>
<meta name="description" content="${T.metaDesc}"/>
<meta name="robots" content="index,follow"/><link rel="icon" href="/icon-192.png" type="image/png"/>
<!-- GENERATED by scripts/build-legal.js from scripts/legal/*.js — edit the sources, not this file. -->
<style>
${CSS}
</style><script src="/legal-i18n.js" defer></script></head>
<body data-page="${p}"><nav class="nav"><a class="logo" href="/">🎵 Music Universe</a><span style="color:#3d5070">›</span><span class="back" data-i18n="title">${T.title}</span>
<div class="lang"><label for="legal-lang" data-i18n="language">${TEXT.common.az.language}</label><select id="legal-lang"><option value="az">AZ</option><option value="en">EN</option><option value="ru">RU</option></select></div></nav>
<main class="wrap"><h1 data-i18n="title">${T.title}</h1><p class="date" data-i18n="updated">${TEXT.common.az.updated}</p>
${body(p)}
<div class="foot"><a href="/"> ← Music Universe</a> · ${PAGES.filter(x => x !== p).map(x => `<a href="/${x}" data-i18n="${x}">${TEXT.common.az[x]}</a>`).join(' · ')}</div></main></body></html>
`;
}

function i18nJs() {
  return `/* Shared legal-page translations (az / en / ru). GENERATED by scripts/build-legal.js from scripts/legal/*.js — edit the sources, not this file.
   Language is shared with the app through localStorage "mu_lang". The page re-renders instantly when the selector changes
   and when another tab changes "mu_lang" (storage event). ?lang=az|en|ru in the URL is also honoured. */
(function(){
"use strict";
const TEXT = ${JSON.stringify(TEXT, null, 2)};
const LANGS = ["az","en","ru"];
const ok = v => LANGS.indexOf(v) !== -1;
const store = {
  get(){ try { return localStorage.getItem("mu_lang"); } catch(_) { return null; } },
  set(v){ try { localStorage.setItem("mu_lang", v); } catch(_) {} }
};
function initialLang(){
  try { const q = new URLSearchParams(location.search).get("lang"); if (ok(q)) return q; } catch(_) {}
  const s = store.get();
  return ok(s) ? s : "az";
}
let lang = initialLang();
const page = document.body.dataset.page;
function t(key){
  return (TEXT[page] && TEXT[page][lang] && TEXT[page][lang][key]) ??
         (TEXT.common[lang] && TEXT.common[lang][key]) ??
         (TEXT[page] && TEXT[page].az && TEXT[page].az[key]) ??
         (TEXT.common.az && TEXT.common.az[key]) ?? key;
}
function apply(){
  document.documentElement.lang = lang;
  document.title = t("title") + " \\u2014 Music Universe";
  const md = document.querySelector('meta[name="description"]'); if (md) md.setAttribute("content", t("metaDesc"));
  document.querySelectorAll("[data-i18n]").forEach(el => { el.innerHTML = t(el.dataset.i18n); });
  const sel = document.getElementById("legal-lang");
  if (sel) { sel.value = lang; sel.setAttribute("aria-label", TEXT.common[lang].language); }
}
function setLang(next, persist){
  if (!ok(next)) return;
  lang = next;
  if (persist !== false) store.set(lang);
  apply();
}
const sel = document.getElementById("legal-lang");
if (sel) sel.addEventListener("change", e => setLang(e.target.value, true));
window.addEventListener("storage", e => {
  if (e.key === "mu_lang" && ok(e.newValue) && e.newValue !== lang) setLang(e.newValue, false);   // another tab changed the language
});
window.MU_LEGAL = { getLang: () => lang, setLang: l => setLang(l, true), t, TEXT };
apply();
store.set(lang);
})();
`;
}

const files = { 'legal-i18n.js': i18nJs() };
for (const p of PAGES) files[p + '.html'] = page(p);

if (require.main === module) {
if (process.argv.includes('--check')) {
  let bad = 0;
  for (const [f, c] of Object.entries(files)) {
    const cur = fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), 'utf8') : '';
    if (cur !== c) { console.error('OUT OF SYNC: ' + f + ' — run: node scripts/build-legal.js'); bad++; }
  }
  process.exit(bad ? 1 : 0);
}
for (const [f, c] of Object.entries(files)) { fs.writeFileSync(path.join(ROOT, f), c); console.log('wrote ' + f + ' (' + c.length + ' bytes)'); }
}
module.exports = { TEXT };
