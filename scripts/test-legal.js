#!/usr/bin/env node
'use strict';
/* Task 2 tests: legal pages (terms / privacy / copyright) in az / en / ru.
   Part A (static): generated files are in sync, all keys exist in all languages, one "last updated" date, no placeholders / TODO left,
                    facts in the Privacy Policy match the real code (Firebase paths vs. rules, third parties, e-mail).
   Part B (jsdom):  instant language switch, <html lang>, <title>, storage event, ?lang=, shared language with the app. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { loadApp } = require('./lib/harness');
const ROOT = path.resolve(__dirname, '..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('./legal/common');
const { TEXT } = require('./build-legal');
const PAGES = ['terms', 'privacy', 'copyright'], LANGS = ['az', 'en', 'ru'];
const strip = h => h.replace(/<[^>]+>/g, ' ');

let failed = 0;
const ok = async (name, fn) => { try { await fn(); console.log('PASS  ' + name); } catch (e) { failed++; console.error('FAIL  ' + name + '\n      ' + (e && e.message)); } };

function loadLegal(page, { ls = {}, search = '' } = {}) {
  let html = rd(page + '.html').replace(/<script src="\/legal-i18n\.js" defer><\/script>/, '');
  html = html.replace('</body>', '<script>' + rd('legal-i18n.js') + '</script></body>');
  const dom = new JSDOM(html, { url: 'https://cahsmusic.vercel.app/' + page + search, runScripts: 'dangerously', beforeParse(w) { Object.entries(ls).forEach(([k, v]) => w.localStorage.setItem(k, v)); } });
  return dom.window;
}

(async () => {
  // ───────── Part A: static ─────────
  await ok('generated HTML and legal-i18n.js are in sync with scripts/legal/*.js (node scripts/build-legal.js --check)', () => {
    const r = require('node:child_process').spawnSync(process.execPath, ['scripts/build-legal.js', '--check'], { cwd: ROOT, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
  });
  await ok('download.js (duplicate of legal-i18n.js) is gone and nothing references it', () => {
    assert.equal(fs.existsSync(path.join(ROOT, 'download.js')), false);
    for (const f of ['index.html', 'sw.js', 'vercel.json', 'package.json', ...PAGES.map(p => p + '.html')]) assert.ok(!/download\.js/.test(rd(f)), f);
  });
  await ok('every data-i18n key used in each page exists in az, en AND ru (no key missing, none empty, none identical to az except proper names)', () => {
    for (const p of PAGES) {
      const keys = [...rd(p + '.html').matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1]);
      assert.ok(keys.length > 8, p + ' has too few keys');
      for (const l of LANGS) for (const k of keys) {
        const v = TEXT[p][l] && TEXT[p][l][k] !== undefined ? TEXT[p][l][k] : TEXT.common[l][k];
        assert.ok(v && v.trim().length, `${p}/${l}/${k} missing`);
        assert.ok(!/\{[A-Z]{3,}\}/.test(v), `${p}/${l}/${k} has an unresolved token`);
      }
      const az = new Set(Object.keys(TEXT[p].az));
      for (const l of ['en', 'ru']) assert.deepEqual([...Object.keys(TEXT[p][l])].sort(), [...az].sort(), `${p}: ${l} key set differs from az`);
      // an English / Russian string that is byte-identical to az means "left untranslated"
      for (const l of ['en', 'ru']) for (const k of az) {
        const a = strip(TEXT[p].az[k]).trim(), b = strip(TEXT[p][l][k]).trim();
        if (a.length > 25 && a === b) throw new Error(`${p}/${l}/${k} is identical to az (untranslated)`);
      }
    }
  });
  await ok('Cyrillic text only in ru; Latin-only body text in en (no mixed-language leftovers)', () => {
    for (const p of PAGES) {
      const cyr = s => /[\u0400-\u04FF]/.test(strip(s));
      for (const k of Object.keys(TEXT[p].en)) { assert.ok(!cyr(TEXT[p].en[k]), `${p}/en/${k} contains Cyrillic`); assert.ok(!cyr(TEXT[p].az[k]), `${p}/az/${k} contains Cyrillic`); }
      for (const k of Object.keys(TEXT[p].ru)) { const t = strip(TEXT[p].ru[k]); if (t.length > 40) assert.ok(cyr(t), `${p}/ru/${k} has no Cyrillic`); }
    }
  });
  await ok('"Last updated" is the same month and year in all languages and equals the single source date', () => {
    const exp = { az: C.MONTHS.az[C.UPDATED.month - 1], en: C.MONTHS.en[C.UPDATED.month - 1], ru: C.MONTHS.ru[C.UPDATED.month - 1] };
    for (const l of LANGS) assert.equal(TEXT.common[l].updated, `${C.UPDATED_LABEL[l]}: ${exp[l]} ${C.UPDATED.year}`);
    const now = new Date(); assert.equal(C.UPDATED.year, now.getUTCFullYear()); assert.equal(C.UPDATED.month, now.getUTCMonth() + 1, 'date is not the current month; update scripts/legal/common.js');
  });
  await ok('contact e-mail equals ADMIN_EMAIL in index.html; no other e-mail address appears in the legal pages', () => {
    const m = rd('index.html').match(/const ADMIN_EMAIL\s*=\s*"([^"]+)"/); assert.ok(m); assert.equal(m[1], C.EMAIL);
    for (const p of PAGES) for (const e of rd(p + '.html').match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || []) assert.equal(e, C.EMAIL);
  });
  await ok('no TODO / placeholder text and no unresolved {TOKEN} is left in any page or language', () => {
    for (const p of PAGES) {
      for (const l of LANGS) for (const [k, v] of Object.entries(TEXT[p][l])) { assert.ok(!/TODO|\[[A-Z-]+:/i.test(v), `${p}/${l}/${k} contains a placeholder`); assert.ok(!/\{[A-Z]{3,}\}/.test(v), `${p}/${l}/${k} has an unresolved token`); }
      assert.ok(!/TODO/i.test(rd(p + '.html')), p + '.html contains TODO');
    }
    assert.ok(!/TODO/i.test(rd('legal-i18n.js')));
  });
  await ok('no trace of millinet anywhere in the app or legal pages', () => {
    for (const f of ['index.html', 'sw.js', 'vercel.json', 'legal-i18n.js', ...PAGES.map(p => p + '.html')]) assert.ok(!/millinet/i.test(rd(f)), f + ' mentions millinet');
  });

  // facts vs. code and rules
  const rules = JSON.parse(rd('scripts/fixtures/database.rules.json')).rules;
  const code = ['index.html', 'features.js', 'stats.js', 'plus.js', 'extras.js', 'music-universe-2026.js', 'social-plus.js', 'background.js'].map(rd).join('\n');
  const codeRoots = new Set([...code.matchAll(/\.ref\(\s*[`"']([a-zA-Z]+)[\/`"'$]/g)].map(m => m[1]));
  const priv = l => Object.values(TEXT.privacy[l]).join('\n');
  await ok('Privacy Policy names every database root allowed by the rules (users, friends, friendRequests, dms, stats, notifications, collab, rooms)', () => {
    for (const l of LANGS) for (const root of Object.keys(rules)) assert.ok(priv(l).includes(root), `${l}: privacy does not mention "${root}"`);
  });
  await ok('code writes to roots the rules do not allow (likes, feed): Privacy Policy states they are NOT stored in the cloud', () => {
    const denied = [...codeRoots].filter(r => !rules[r]);
    assert.deepEqual(denied.sort(), ['feed', 'likes'], 'unexpected set of roots outside the rules: ' + denied);
    for (const l of LANGS) for (const r of denied) assert.ok(priv(l).includes('“' + r + '”') || priv(l).includes('«' + r + '»'), `${l}: privacy does not explain "${r}"`);
  });
  await ok('Privacy Policy describes the real sub-paths (nowPlaying, weekPlays, badges, privacy, stats) and who can read what (users/stats readable by any signed-in user; friendRequests / notifications / dms restricted)', () => {
    assert.equal(rules.users['.read'], 'auth != null'); assert.equal(rules.stats.$uid['.read'], 'auth != null');
    assert.match(rules.friendRequests.$uid['.read'], /auth\.uid == \$uid/); assert.match(rules.notifications.$uid['.read'], /auth\.uid == \$uid/); assert.match(rules.dms.$room['.read'], /beginsWith\(auth\.uid/);
    for (const l of LANGS) for (const s of ['nowPlaying', 'weekPlays', 'badges', 'users/{uid}/privacy', 'stats/{uid}/songs', 'dms/{uid1_uid2}']) assert.ok(priv(l).includes(s), `${l}: missing ${s}`);
  });
  await ok('every user-field the code writes under users/{uid} is covered by the Privacy Policy', () => {
    for (const f of ['nowPlaying', 'weekPlays', 'badges', 'privacy', 'notifEnabled', 'stats', 'lastSeen']) assert.ok(new RegExp('users/\\$\\{[^}]+\\}/' + f).test(code) || f === 'lastSeen', 'code does not write ' + f);
    for (const l of LANGS) for (const f of ['nowPlaying', 'weekPlays', 'badges', 'users/{uid}/stats', 'users/{uid}/privacy']) assert.ok(priv(l).includes(f), `${l}: ${f}`);
  });
  await ok('Privacy Policy covers the newer data flows found in code: chat activity (chatMeta), reply field, room reactions, push subscriptions (pushSubs / pushRate / /api/push), four privacy settings', () => {
    const push = rd('api/push.js'); assert.match(push, /pushSubs\//); assert.match(push, /pushRate\//);
    assert.match(code, /chatMeta\//); assert.match(code, /msg\.reply=\{id:rt\.id/); assert.match(code, /rooms\/\$\{rid\}\/reactions/);
    for (const l of LANGS) { const t = priv(l);
      for (const k of ['chatMeta/{uid1_uid2}/{uid}', 'typingAt', 'readAt', 'pushSubs/{uid}', 'pushRate', '/api/push', 'rooms/{id}/reactions', 'reply:']) assert.ok(t.includes(k), `${l}: missing ${k}`); }
    assert.match(priv('az'), /dörd ayar/); assert.match(priv('en'), /four settings/); assert.match(priv('ru'), /четыре настройки/);
    assert.deepEqual(['nowPlaying', 'stats', 'online', 'chat'].filter(k => !new RegExp(k + ':true').test(code)), [], 'privacy defaults changed: update the Privacy Policy');
  });
  await ok('Privacy Policy names every third party loaded or called by the app', () => {
    const must = ['Firebase', 'YouTube', 'Vercel', 'LRCLIB', 'RapidAPI', 'Google Fonts', 'jsDelivr', 'gstatic'];
    for (const l of LANGS) for (const m of must) assert.ok(priv(l).includes(m), `${l}: ${m}`);
    const idx = rd('index.html'); for (const h of ['fonts.googleapis.com', 'cdn.jsdelivr.net', 'www.gstatic.com/firebasejs']) assert.ok(idx.includes(h), h + ' is no longer loaded: update the policy');
    assert.ok(/youtube-mp36\.p\.rapidapi\.com/.test(rd('api/dl.js')) && /lrclib\.net/.test(rd('api/lyrics.js')));
  });
  await ok('claims match code: no cookies/analytics, IndexedDB names, 50-item history, 13+ age, free limits 20 / 3, "My Data" export + delete exist', () => {
    assert.ok(!/document\.cookie|gtag\(|googletagmanager|google-analytics/.test(code), 'analytics/cookie code appeared: update Privacy §8');
    assert.match(code, /new Dexie\("MUv10"\)/); assert.match(code, /all\.length>50/); assert.match(code, /FREE_DL_LIMIT=20, FREE_PL_LIMIT=3/);
    assert.match(code, /async function deleteAccountEverything/); assert.match(code, /exportT:/); assert.match(code, /myData: "Məlumatlarım"/);
    for (const l of LANGS) { const t = Object.values(TEXT.terms[l]).join(' '); assert.ok(/13/.test(t) && /20/.test(t) && /\b3\b/.test(t)); }
  });
  await ok('Copyright page covers: YouTube content, takedown procedure, no music files stored/distributed, download feature responsibility', () => {
    for (const l of LANGS) { const t = Object.values(TEXT.copyright[l]).join(' '); for (const s of ['YouTube', 'DMCA', 'youtube-mp36', 'mailto:' + C.EMAIL, 'support.google.com/youtube/answer/2807622']) assert.ok(t.includes(s), `${l}: ${s}`); }
  });
  await ok('Terms say the app shows no ads, and index.html really loads scripts only from the known hosts (no ad / banner script)', () => {
    for (const [l, re] of [['az', /reklam göstərmir/], ['en', /does not show advertising/], ['ru', /не показывает рекламу/]]) assert.match(Object.values(TEXT.terms[l]).join(' '), re, l);
    const hosts = new Set([...rd('index.html').matchAll(/<script[^>]+\bsrc="(https?:\/\/[^"\/]+)/g)].map(m => m[1]));
    assert.deepEqual([...hosts].sort(), ['https://cdn.jsdelivr.net', 'https://www.gstatic.com']);
  });

  await ok('sitemap.xml lists the home page and the three legal pages (all routable); robots.txt points to it and does not block them', () => {
    const sm = rd('sitemap.xml'); const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    assert.deepEqual(locs.sort(), ['https://cahsmusic.vercel.app/', 'https://cahsmusic.vercel.app/copyright', 'https://cahsmusic.vercel.app/privacy', 'https://cahsmusic.vercel.app/terms']);
    const v = JSON.parse(rd('vercel.json'));
    for (const p of PAGES) assert.ok(v.rewrites.some(r => r.source === '/' + p), p + ' has no rewrite');
    const rb = rd('robots.txt'); assert.match(rb, /^Sitemap: https:\/\/cahsmusic\.vercel\.app\/sitemap\.xml$/m);
    const dis = [...rb.matchAll(/^Disallow:\s*(\S*)/gm)].map(m => m[1]);
    for (const p of ['/', '/terms', '/privacy', '/copyright']) assert.ok(!dis.some(d => d && (p === d || p.startsWith(d)) ), p + ' is blocked by robots.txt');
    assert.ok(dis.includes('/api/'));
  });

  // ───────── Part B: jsdom behaviour ─────────
  for (const page of PAGES) {
    await ok(`${page}: static HTML is Azerbaijani by default, has lang selector, nav links to the other two pages`, () => {
      const w = loadLegal(page);
      assert.equal(w.document.documentElement.lang, 'az'); assert.ok(w.document.getElementById('legal-lang'));
      const hrefs = [...w.document.querySelectorAll('.foot a')].map(a => a.getAttribute('href'));
      for (const o of PAGES.filter(x => x !== page)) assert.ok(hrefs.includes('/' + o));
      w.close();
    });
    await ok(`${page}: switching the selector az → en → ru → az updates text, <html lang>, <title>, meta description and aria-label INSTANTLY (no reload)`, () => {
      const w = loadLegal(page); const d = w.document; const sel = d.getElementById('legal-lang');
      const snap = () => ({ h1: d.querySelector('h1').textContent, lang: d.documentElement.lang, title: d.title, date: d.querySelector('.date').textContent, desc: d.querySelector('meta[name=description]').content, aria: sel.getAttribute('aria-label'), body: d.querySelector('main').textContent, foot: d.querySelector('.foot').textContent });
      const seq = {};
      for (const l of ['az', 'en', 'ru', 'az']) { sel.value = l; sel.dispatchEvent(new w.Event('change', { bubbles: true })); seq[l] = snap(); assert.equal(seq[l].lang, l); assert.equal(w.localStorage.getItem('mu_lang'), l); assert.equal(seq[l].h1, TEXT[page][l].title); assert.equal(seq[l].title, TEXT[page][l].title + ' — Music Universe'); assert.equal(seq[l].date, TEXT.common[l].updated); assert.equal(seq[l].desc, TEXT[page][l].metaDesc); }
      assert.notEqual(seq.en.body, seq.az.body); assert.notEqual(seq.ru.body, seq.en.body);
      assert.ok(!/[\u0400-\u04FF]/.test(seq.en.body), 'Cyrillic left in en');
      assert.ok(!/[əöüğışçƏÖÜĞİŞÇ]/.test(seq.en.body.replace(/Music Universe/g, '')), 'Azerbaijani letters left in en: ' + (seq.en.body.match(/.{0,25}[əöüğışçƏÖÜĞİŞÇ].{0,25}/) || [''])[0]);
      assert.ok(!/[əğış]/.test(seq.ru.body), 'Azerbaijani letters in ru');
      assert.equal(seq.az.body, snapBase(page));   // az → en → ru → az returns to exactly the original text
      assert.notEqual(seq.en.aria, seq.ru.aria);
      w.close();
    });
    await ok(`${page}: storage event from another tab re-renders; ?lang= is honoured; invalid stored value falls back to az`, () => {
      const w = loadLegal(page, { ls: { mu_lang: 'ru' } }); const d = w.document;
      assert.equal(d.documentElement.lang, 'ru'); assert.equal(d.querySelector('h1').textContent, TEXT[page].ru.title);
      w.localStorage.setItem('mu_lang', 'en'); w.dispatchEvent(new w.StorageEvent('storage', { key: 'mu_lang', newValue: 'en' }));
      assert.equal(d.documentElement.lang, 'en'); assert.equal(d.querySelector('h1').textContent, TEXT[page].en.title); assert.equal(d.getElementById('legal-lang').value, 'en');
      w.dispatchEvent(new w.StorageEvent('storage', { key: 'other', newValue: 'ru' })); assert.equal(d.documentElement.lang, 'en');
      w.dispatchEvent(new w.StorageEvent('storage', { key: 'mu_lang', newValue: 'zz' })); assert.equal(d.documentElement.lang, 'en');
      const q = loadLegal(page, { ls: { mu_lang: 'en' }, search: '?lang=ru' }); assert.equal(q.document.documentElement.lang, 'ru');
      const bad = loadLegal(page, { ls: { mu_lang: 'xx' } }); assert.equal(bad.document.documentElement.lang, 'az');
      w.close(); q.close(); bad.close();
    });
  }
  function snapBase(page) { const w = loadLegal(page); const t = w.document.querySelector('main').textContent; w.close(); return t; }

  await ok('app → legal pages: footer links to /terms /privacy /copyright exist, switch language with the app, and the chosen language is what the legal pages open in', async () => {
    const app = await loadApp({ lang: 'az' }); const d = app.document;
    const link = h => d.querySelector(`a[href="${h}"]`);
    for (const h of ['/terms', '/privacy', '/copyright']) assert.ok(link(h), h + ' link missing in the app');
    const labels = {};
    for (const l of ['en', 'ru', 'az']) { app.window.eval(`LANG=${JSON.stringify(l)}; localStorage.setItem("mu_lang", LANG); refreshLanguageUI()`); labels[l] = ['/terms', '/privacy', '/copyright'].map(h => link(h).textContent.trim()); }
    assert.deepEqual(labels.en, ['Terms of Use', 'Privacy', 'Copyright']); assert.deepEqual(labels.ru.map(x => x.length > 0 && /[\u0400-\u04FF]/.test(x)), [true, true, true]);
    app.window.eval('LANG="ru"; localStorage.setItem("mu_lang", LANG); refreshLanguageUI()');
    const shared = app.window.localStorage.getItem('mu_lang');   // same origin → the legal pages read exactly this key
    for (const p of PAGES) { const w = loadLegal(p, { ls: { mu_lang: shared } }); assert.equal(w.document.documentElement.lang, 'ru'); assert.equal(w.document.querySelector('h1').textContent, TEXT[p].ru.title); w.close(); }
    app.close();
  });
  await ok('legal-i18n.js is part of the service-worker shell and the three pages are served by vercel.json rewrites', () => {
    assert.match(rd('sw.js'), /'\/legal-i18n\.js'/); const v = JSON.parse(rd('vercel.json'));
    for (const p of PAGES) assert.ok(v.rewrites.some(r => r.source === '/' + p && r.destination === '/' + p + '.html'));
  });

  console.log(failed ? `\n${failed} test(s) FAILED` : '\nAll legal-page tests passed');
  process.exit(failed ? 1 : 0);
})();
