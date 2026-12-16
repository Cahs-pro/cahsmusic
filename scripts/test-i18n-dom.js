#!/usr/bin/env node
'use strict';
/* Task 4 test (jsdom, real index.html + every module, in-memory fake Firebase, fake IndexedDB).
   Core idea: for every UI scenario (page, open modal, open dialog …) the DOM after switching the language
   live (az → en → ru → az, NO reload) must be identical to the DOM of a freshly loaded app in that language
   with the same scenario. Any text, placeholder, title, aria-label, <title> or meta tag that stays in the old
   language shows up as a difference. On top of that: no mixed scripts (Cyrillic in az/en, Azerbaijani letters in en/ru),
   head metadata, locale-aware time format, server error codes, dialogs and "no reload" are verified. */
const assert = require('node:assert/strict');
const { loadApp, sleep } = require('./lib/harness');
const { dump, diff } = require('./lib/domdump');

let failed = 0;
const ok = async (name, fn) => { try { await fn(); console.log('PASS  ' + name); } catch (e) { failed++; console.error('FAIL  ' + name + '\n      ' + String(e && e.message).split('\n').slice(0, 14).join('\n      ')); } };

const NOW = 1797000000000;   // fixed timestamp (Dec 2026) so DM / history times are deterministic
const SEED = {
  users: { u_me: { uid: 'u_me', name: 'Me Tester', email: 'me@example.com', stats: { plays: 12, mins: 340, dl: 2, t: NOW } },
    u_f1: { uid: 'u_f1', name: 'Friend One', email: 'f1@example.com', online: true, nowPlaying: { videoId: 'bcdefghijkl', title: 'Song B', artist: 'Art B' }, weekPlays: { week: '2026-W50', plays: 7, at: NOW }, stats: { plays: 40, mins: 900, dl: 1, t: NOW } } },
  friends: { u_me: { u_f1: { uid: 'u_f1', name: 'Friend One', photo: '' } }, u_f1: { u_me: { uid: 'u_me', name: 'Me Tester' } } },
  friendRequests: { u_me: { u_f2: { fromUid: 'u_f2', name: 'Req Person', photo: '', email: 'r@example.com', ts: NOW } } },
  notifications: { u_me: { n1: { type: 'friend', text: 'Hello', from: 'Friend One', ts: NOW, read: false } } },
  stats: { u_me: { songs: { abcdefghijk: { title: 'Song A', artist: 'Art A', count: 5, lastPlayed: NOW } } },
    u_f1: { songs: { bcdefghijkl: { title: 'Song B', artist: 'Art B', count: 9, lastPlayed: NOW }, cdefghijklm: { title: 'Song C', artist: 'Art C', count: 3, lastPlayed: NOW }, defghijklmn: { title: 'Song D', artist: 'Art D', count: 2, lastPlayed: NOW } } } },
  collab: { c1: { name: 'Road trip', owner: 'u_me', ownerName: 'Me Tester', createdAt: NOW, members: { u_me: { name: 'Me Tester' } }, songs: { abcdefghijk: { title: 'Song A', artist: 'Art A' } } } },
  rooms: { ROOM1: { host: 'u_f1', name: 'Room', createdAt: NOW, members: { u_me: { name: 'Me Tester' }, u_f1: { name: 'Friend One' } }, state: { videoId: 'aaaaaaaaaaa', playing: false, pos: 0, at: NOW } } },
  dms: { u_f1_u_me: { m1: { uid: 'u_f1', name: 'Friend One', photo: '', text: 'hey', ts: NOW - 1000 }, m2: { uid: 'u_me', name: 'Me Tester', photo: '', text: '🎵 Song B — Art B https://cahsmusic.vercel.app/s/bcdefghijkl', ts: NOW } } }
};
const USER = { uid: 'u_me', displayName: 'Me Tester', email: 'me@example.com', photoURL: '' };
const load = o => loadApp({ fb: { user: USER, seed: JSON.parse(JSON.stringify(SEED)) }, settleMs: 100, ...o });

// elements whose text legitimately depends on time or on async work, not on the language
const skip = el => el.id === 'toast' || el.id === 'mu26-evbar' || el.id === 'mu26-wteaser' || el.id === 'mu-sr-live-skip';
const setLang = async (app, l) => { app.window.eval(`LANG=${JSON.stringify(l)};localStorage.setItem('mu_lang',LANG);refreshLanguageUI()`); await sleep(60); };
const song = w => w.eval('S.list[0]');
const click = (a, sel) => { const b = a.document.querySelector(sel); if (!b) throw new Error('missing ' + sel); b.click(); };

const SCENARIOS = {
  'home / discover': async () => {},
  'page: saved (empty)': async a => a.window.switchPage('saved'),
  'page: playlists (empty)': async a => a.window.switchPage('playlists'),
  'page: social (friends, requests, chat list)': async a => a.window.switchPage('social'),
  'page: history (with items)': async a => { await a.window.eval('(async()=>{await ldb.history.add({videoId:"abcdefghijk",title:"Song A",artist:"Art A",thumb:"",playedAt:Date.now()-60000});})()'); a.window.switchPage('history'); await sleep(120); },
  'page: saved (with a download)': async a => { await a.window.eval('(async()=>{await ldb.downloads.put({videoId:"abcdefghijk",title:"Song A",artist:"Art A",thumb:"",mime:"audio/mpeg",blob:new Uint8Array(4),addedAt:Date.now()});S.downloads.add("abcdefghijk");})()'); a.window.switchPage('saved'); a.window.eval('renderDownloads()'); await sleep(120); },
  'page: playlists (with a playlist)': async a => { await a.window.eval('(async()=>{await ldb.playlists.add({name:"Road mix",createdAt:Date.now()});})()'); a.window.switchPage('playlists'); await sleep(100); },
  'modal: playlist detail (open)': async a => { await a.window.eval('(async()=>{const id=await ldb.playlists.add({name:"Road mix",createdAt:Date.now()});await ldb.pl_songs.add({playlistId:id,videoId:"abcdefghijk",title:"Song A",artist:"Art A",thumb:""});const p=await ldb.playlists.get(id);openPL(p);})()'); await sleep(150); },
  'modal: liked songs (open)': async a => { await a.window.eval('openPL(LIKED_PL)'); await sleep(120); },
  'modal: new playlist form (open)': async a => { click(a, '#newpl-btn'); await sleep(150); },
  'modal: add to playlist (open)': async a => { await a.window.eval('(async()=>{await ldb.playlists.add({name:"Road mix",createdAt:Date.now()});await openAddToPL(S.list[0]);})()'); await sleep(100); },
  'modal: settings (open)': async a => { a.window.openSettings(); await sleep(60); },
  'modal: VIP (open)': async a => { a.window.openVIPModal(); await sleep(60); },
  'modal: notifications (open)': async a => { a.window.openNotifications(); await sleep(100); },
  'modal: my data (open)': async a => { a.window.MU_PLUS.openDataCenter(); await sleep(60); },
  'modal: rooms (open)': async a => { a.window.MU_PLUS.openRoomModal(); await sleep(60); },
  'modal: weekly report (open)': async a => { await a.window.MU_PLUS.openReport(); await sleep(120); },
  'modal: keyboard shortcuts (open)': async a => { a.window.MU_PLUS.openKeysModal(); await sleep(60); },
  'modal: friend profile (open)': async a => { a.window.eval('showProfile({uid:"u_f1",name:"Friend One",photo:"",email:"f1@example.com"})'); await sleep(150); },
  'modal: send song to friend (open)': async a => { await a.window.MU_SOCIAL.openSend({ friendUid: 'u_f1' }); await sleep(80); },
  'modal: blend (open)': async a => { await a.window.MU_SOCIAL.openBlend({ uid: 'u_f1', name: 'Friend One' }); await sleep(150); },
  'modal: YouTube playlist import (open)': async a => { await a.window.MU_SOCIAL.openImport(); await sleep(60); },
  'modal: collaborative playlist (open)': async a => { await a.window.MU_EXTRAS.openCollab('c1'); await sleep(100); },
  'modal: badges (open)': async a => { await a.window.MU_EXTRAS.openBadges(); await sleep(100); },
  'modal: leaderboard (open)': async a => { await a.window.MU_EXTRAS.openBoard(); await sleep(150); },
  'modal: Wrapped (open)': async a => { const b = [...a.document.querySelectorAll('button')].find(x => /wrapped/i.test(x.textContent) || x.dataset.muAction === 'open-wrapped'); if (b) b.click(); await sleep(200); },
  'chat with a friend (song card, times)': async a => { a.window.eval('openDM(S.friends["u_f1"])'); await sleep(100); },
  'chat: reply bar open + typing / seen status': async a => { a.window.eval('openDM(S.friends["u_f1"])'); await sleep(120); a.document.querySelector('#msgs .mrow .mact[data-act=reply]').click(); a.window.__fb.root.chatMeta = { u_f1_u_me: { u_f1: { typingAt: Date.now(), readAt: Date.now() + 1000 } } }; a.window.__fb.notify(); await sleep(80); },
  'full-screen lyrics (open, synced lines)': async a => { a.window.fetch = async u => String(u).includes('/api/lyrics') ? { ok: true, status: 200, json: async () => ({ found: true, lyrics: 'x', synced: '[00:01.00]Line one\n[00:05.00]Line two' }), text: async () => '', headers: { get: () => '' } } : { ok: false, status: 503, json: async () => ({}), text: async () => '', headers: { get: () => '' } }; a.window.playSong(song(a.window)); await sleep(80); await a.window.MU_EXTRAS.openLyricsFS(); await sleep(150); },
  'full-screen lyrics (open, no lyrics found)': async a => { a.window.playSong(song(a.window)); await sleep(80); await a.window.MU_EXTRAS.openLyricsFS(); await sleep(150); },
  'room modal with reaction bar': async a => { await a.window.MU_PLUS.joinRoom('ROOM1'); await sleep(150); a.window.MU_PLUS.openRoomModal(); await sleep(100); },
  'settings with the push row (server configured, browser without push support)': async a => { a.window.fetch = async u => String(u).includes('/api/push') ? { ok: true, status: 200, json: async () => ({ ok: true, publicKey: 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U' }), text: async () => '', headers: { get: () => '' } } : { ok: false, status: 503, json: async () => ({}), text: async () => '', headers: { get: () => '' } }; a.window.eval('MU_PUSH.supported=()=>true'); a.window.openSettings(); await sleep(150); },
  'hamburger menu (open)': async a => { a.window.eval('openHam()'); },
  'queue with one song': async a => { a.window.eval('S.queue=[S.list[1]];renderQueue()'); },
  'song playing (player bar, now-playing, SR announcement)': async a => { a.window.playSong(song(a.window)); await sleep(80); },
  'lyrics panel (open)': async a => { a.window.playSong(song(a.window)); await sleep(80); await a.window.MU_EXTRAS.openLyrics(); await sleep(100); },
  'copy-link dialog (open)': async a => { a.window.eval('askCopy(()=>T("copyLinkManually"),"https://cahsmusic.vercel.app/s/abcdefghijk")'); await sleep(80); },
  'confirm dialog (open)': async a => { a.window.eval('askConfirm({title:()=>TF("deleteConfirm",{name:"Song A"}),message:()=>T("delSongHint"),danger:true,confirmText:()=>T("del")})'); await sleep(80); }
};

const CYR = /[\u0400-\u04FF]/, AZL = /[əƏğĞıİöÖüÜşŞçÇ]/;
const SCRIPT_ALLOW = [/Azərbaycan/, /Русский/, /Dil \/ Language/, /^Türkiye$/];               // language names are shown in their own language
const dumpText = d => [...d.entries()].filter(([k]) => !/@(href|src)$/.test(k)).map(([k, v]) => ({ k, v }));
function mixedScript(d, lang) {
  const bad = [];
  for (const { k, v } of dumpText(d)) {
    if (SCRIPT_ALLOW.some(r => r.test(v))) continue;
    if (lang !== 'ru' && CYR.test(v)) bad.push(`${k.slice(-55)} = ${JSON.stringify(v.slice(0, 50))} (Cyrillic in ${lang})`);
    if (lang !== 'az' && AZL.test(v) && !/hover|Me Tester|Friend One/.test(v)) bad.push(`${k.slice(-55)} = ${JSON.stringify(v.slice(0, 50))} (Azerbaijani letters in ${lang})`);
  }
  return bad;
}

(async () => {
  const stepsOrder = ['en', 'ru', 'az'];
  let errorsSeen = [];
  for (const [name, fn] of Object.entries(SCENARIOS)) {
    if (process.env.ONLY && !name.includes(process.env.ONLY)) continue;   // e.g. ONLY=Wrapped node scripts/test-i18n-dom.js
    await ok(`live switch az→en→ru→az equals fresh load, no mixed languages: ${name}`, async () => {
      const fresh = {};
      for (const l of ['az', 'en', 'ru']) { const f = await load({ lang: l }); await fn(f); await sleep(40); fresh[l] = dump(f.document, { skip }); errorsSeen.push(...f.errors); f.close(); }
      const s = await load({ lang: 'az' }); await fn(s); await sleep(40);
      assert.deepEqual(diff(dump(s.document, { skip }), fresh.az).map(r => r.k), [], 'az baseline of the switched app differs from a fresh az load');
      const problems = [];
      for (const l of stepsOrder) {
        await setLang(s, l);
        const cur = dump(s.document, { skip });
        for (const r of diff(cur, fresh[l])) problems.push(`[→${l}] ${r.k.slice(-62)}  switched=${JSON.stringify(String(r.switched || '').slice(0, 42))}  fresh=${JSON.stringify(String(r.fresh || '').slice(0, 42))}`);
        for (const m of mixedScript(cur, l)) problems.push(`[→${l}] ${m}`);
      }
      errorsSeen.push(...s.errors); s.close();
      assert.equal(problems.length, 0, problems.slice(0, 10).join('\n'));
    });
  }

  await ok('head metadata follows the language: <html lang>, description, og:description, twitter:description, og:title, twitter:title, og:locale', async () => {
    const a = await load({ lang: 'az' }); const d = a.document; const g = s => d.querySelector(s)?.getAttribute('content');
    const seen = {};
    for (const l of ['en', 'ru', 'az']) {
      await setLang(a, l);
      assert.equal(d.documentElement.lang, l);
      const exp = a.window.eval('T("metaDesc")'); assert.equal(g('meta[name="description"]'), exp); assert.equal(g('meta[property="og:description"]'), exp); assert.equal(g('meta[name="twitter:description"]'), exp);
      assert.equal(g('meta[property="og:title"]'), a.window.eval('T("metaTitle")')); assert.equal(g('meta[name="twitter:title"]'), a.window.eval('T("metaTitle")'));
      assert.equal(g('meta[property="og:locale"]'), { az: 'az_AZ', en: 'en_US', ru: 'ru_RU' }[l]);
      seen[l] = exp;
    }
    assert.equal(new Set(Object.values(seen)).size, 3, 'description is not translated');
    assert.equal(d.title, 'Music Universe');
    a.close();
  });

  await ok('time / date formats follow the language (chat time uses the active locale; no hard-coded locale)', async () => {
    const a = await load({ lang: 'en' }); a.window.eval('openDM(S.friends["u_f1"])'); await sleep(100);
    const t = () => [...a.document.querySelectorAll('#msgs *')].map(e => e.textContent.trim()).filter(x => /^\d{1,2}:\d{2}(\s?[AP]M)?$/.test(x));
    const en = t(); assert.ok(en.length && en.every(x => /[AP]M$/i.test(x)), 'en should use 12-hour AM/PM: ' + en);
    await setLang(a, 'ru'); const ru = t(); assert.ok(ru.length && ru.every(x => /^\d{2}:\d{2}$/.test(x)), 'ru should use 24-hour: ' + ru);
    const mu = a.window.eval('typeof MU_PLUS'); assert.equal(mu, 'object');
    a.close();
  });

  await ok('Intl number / date helpers in the modules use the active language', async () => {
    const a = await load({ lang: 'az' });
    const ruMonth = (await (async () => { await setLang(a, 'ru'); return a.window.eval('new Date(2026,11,12).toLocaleDateString(({az:"az-AZ",en:"en-US",ru:"ru-RU"})[LANG],{month:"long"})'); })());
    await setLang(a, 'en'); const enMonth = a.window.eval('new Date(2026,11,12).toLocaleDateString(({az:"az-AZ",en:"en-US",ru:"ru-RU"})[LANG],{month:"long"})');
    assert.notEqual(ruMonth, enMonth); assert.equal(enMonth, 'December'); assert.match(ruMonth, /[\u0400-\u04FF]/);
    // modules must not call toLocale*String() without a locale
    const fs = require('node:fs'); const path = require('node:path');
    for (const f of ['index.html', 'features.js', 'stats.js', 'plus.js', 'extras.js', 'music-universe-2026.js', 'social-plus.js', 'background.js']) {
      const src = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
      assert.ok(!/toLocale(Date|Time)?String\(\s*\)/.test(src), f + ' has a toLocale…String() call without a locale');
    }
    a.close();
  });

  await ok('server error codes are translated on the client (MU_API_MSG) and the raw server text is only a fallback', async () => {
    const a = await load({ lang: 'az' }); const w = a.window;
    const codes = ['method_not_allowed', 'bad_params', 'forbidden', 'forbidden_origin', 'session_invalid', 'failed', 'bad_id', 'no_key', 'not_found', 'convert_failed', 'query_too_short', 'unavailable', 'bad_list', 'unsupported_list', 'empty', 'no_more_pages'];
    const msgs = {};
    for (const l of ['az', 'en', 'ru']) { await setLang(a, l); msgs[l] = codes.map(c => w.MU_API_MSG({ code: c, error: 'RAW' })); assert.ok(msgs[l].every(m => m && m !== 'RAW'), l + ': untranslated code'); }
    codes.forEach((c, i) => { assert.notEqual(msgs.az[i], msgs.en[i], c); assert.notEqual(msgs.en[i], msgs.ru[i], c); });
    assert.ok(msgs.ru.every(m => CYR.test(m))); assert.ok(msgs.en.every(m => !CYR.test(m) && !AZL.test(m)));
    assert.equal(w.MU_API_MSG({ error: 'RAW' }), 'RAW'); assert.equal(w.MU_API_MSG({ code: 'nope', error: 'RAW' }), 'RAW'); assert.equal(w.MU_API_MSG({ noticeCode: 'no_more_pages' }), msgs.ru[codes.indexOf('no_more_pages')]);
    a.close();
  });

  await ok('open dialog (MU_UI) switches language in place: title, hint, buttons, input aria-label; typed state untouched', async () => {
    const a = await load({ lang: 'az' }); const w = a.window, d = a.document;
    w.eval('askCopy(()=>T("copyLinkManually"),"https://x.test/s/abcdefghijk")'); await sleep(60);
    const read = () => ({ h3: d.querySelector('.mu-dlg h3').textContent, p: d.querySelector('.mu-dlg p').textContent, btns: [...d.querySelectorAll('.mu-dlg-btn')].map(b => b.textContent), aria: d.querySelector('.mu-dlg-copy input').getAttribute('aria-label'), val: d.querySelector('.mu-dlg-copy input').value });
    const az = read(); await setLang(a, 'en'); const en = read(); await setLang(a, 'ru'); const ru = read();
    for (const k of ['h3', 'p', 'aria']) { assert.notEqual(az[k], en[k], k); assert.notEqual(en[k], ru[k], k); }
    assert.notDeepEqual(az.btns, en.btns); assert.notDeepEqual(en.btns, ru.btns); assert.equal(ru.val, 'https://x.test/s/abcdefghijk');
    assert.equal(d.querySelectorAll('.mu-dlg-ov').length, 1);
    a.close();
  });

  await ok('typed text in open forms survives a language change (new-playlist name, import URL)', async () => {
    const a = await load({ lang: 'az' }); const d = a.document;
    click(a, '#newpl-btn'); await sleep(120); d.getElementById('pl-ni').value = 'My new list'; await setLang(a, 'en');
    assert.equal(d.getElementById('pl-ni').value, 'My new list'); assert.equal(d.getElementById('pl-ni').placeholder, a.window.eval('T("plph")'));
    a.window.eval('closeM("m-gen")'); await a.window.MU_SOCIAL.openImport(); await sleep(60); d.getElementById('mu-imp-url').value = 'https://www.youtube.com/playlist?list=PLxxxxxxxxxxxx'; await setLang(a, 'ru');
    assert.equal(d.getElementById('mu-imp-url').value, 'https://www.youtube.com/playlist?list=PLxxxxxxxxxxxx'); assert.match(d.querySelector('#m-mu-import-b .mtit').textContent, CYR);
    a.close();
  });

  await ok('no page reload, no script errors and no "not implemented: navigation" during the whole run', () => {
    assert.deepEqual(errorsSeen.map(e => e.slice(0, 200)), []);
  });

  console.log(failed ? `\n${failed} test(s) FAILED` : '\nAll i18n DOM tests passed');
  process.exit(failed ? 1 : 0);
})();
