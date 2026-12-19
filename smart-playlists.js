/* ═══════════════════════════════════════════════════════════
   Music Universe — smart-playlists.js  🧠  Ağıllı playlistlər
   Dinləmə tarixçənə görə avtomatik yenilənən siyahılar (Playlistlər səhifəsində, öz playlistlərinin altında):
     🏆 Ən çox dinlədiyim 50        ✨ Son 30 gündə kəşf etdiklərim
     💤 Bu həftə dinləmədiklərim    🔥 Həftənin ən çoxu
   Hamısı YALNIZ bu cihazdakı dinləmə qeydlərindən hesablanır (heç nə serverə göndərilmir).
   Siyahını "Hamısını çal" ilə çalmaq və ya adi playlist kimi saxlamaq olar.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  if (typeof S === "undefined" || typeof ldb === "undefined") return;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const lang = () => (typeof LANG === "string" && /^(az|en|ru)$/.test(LANG)) ? LANG : "az";
  const DAY = 86400000;
  const TXT = {
    az: {
      title: "Ağıllı playlistlər", sub: "Dinləmə tarixçənə görə avtomatik yenilənir",
      top: "Ən çox dinlədiyim 50", topD: "Bütün zamanların ən çox dinlədikləri",
      fresh: "Son 30 gündə kəşf etdiklərim", freshD: "İlk dəfə son 30 gündə dinlədiyin mahnılar",
      forgot: "Bu həftə dinləmədiklərim", forgotD: "Əvvəllər tez-tez dinlədiyin, amma son 7 gündə qulaq asmadığın mahnılar",
      week: "Həftənin ən çoxu", weekD: "Son 7 gündə ən çox dinlədiklərin",
      songs: "{n} mahnı", none: "Hələ kifayət qədər dinləmə yoxdur", emptyList: "Bu siyahı indi boşdur",
      playAll: "▶ Hamısını çal", save: "💾 Playlist kimi saxla", saved: "Playlist yaradıldı: {name}", play: "Çal"
    },
    en: {
      title: "Smart playlists", sub: "Updated automatically from your listening history",
      top: "My top 50", topD: "Your most played songs of all time",
      fresh: "Discovered in the last 30 days", freshD: "Songs you heard for the first time in the last 30 days",
      forgot: "Not played this week", forgotD: "Songs you used to play often but haven’t in the last 7 days",
      week: "This week’s most played", weekD: "What you played most in the last 7 days",
      songs: "{n} songs", none: "Not enough listening history yet", emptyList: "This list is empty right now",
      playAll: "▶ Play all", save: "💾 Save as playlist", saved: "Playlist created: {name}", play: "Play"
    },
    ru: {
      title: "Умные плейлисты", sub: "Обновляются автоматически по истории прослушивания",
      top: "Мои топ-50", topD: "Самые прослушиваемые песни за всё время",
      fresh: "Открытия за 30 дней", freshD: "Песни, которые вы впервые услышали за последние 30 дней",
      forgot: "Не слушал на этой неделе", forgotD: "Песни, которые вы часто слушали раньше, но не за последние 7 дней",
      week: "Топ недели", weekD: "Что вы слушали чаще всего за последние 7 дней",
      songs: "{n} песен", none: "Пока недостаточно истории прослушивания", emptyList: "Этот список сейчас пуст",
      playAll: "▶ Играть все", save: "💾 Сохранить как плейлист", saved: "Плейлист создан: {name}", play: "Играть"
    }
  };
  const tx = (k, p) => { let s = (TXT[lang()] && TXT[lang()][k]) || TXT.az[k] || k; if (p) for (const x in p) s = s.split("{" + x + "}").join(p[x]); return s; };
  const thumb = v => { try { return typeof TH === "function" ? TH(v) : "https://i.ytimg.com/vi/" + v + "/mqdefault.jpg"; } catch (_) { return "https://i.ytimg.com/vi/" + v + "/mqdefault.jpg"; } };
  const VID = /^[A-Za-z0-9_-]{11}$/;

  /* ── hesablama (saf funksiya: testlər üçün də açıqdır) ── */
  // events: [{ ts, videoId, title, artist }] → Map(videoId → { videoId, title, artist, count, first, last, week })
  function aggregate(events, now) {
    const m = new Map();
    for (const e of events) {
      if (!e || !VID.test(e.videoId || "") || !(e.ts > 0)) continue;
      let s = m.get(e.videoId);
      if (!s) { s = { videoId: e.videoId, title: "", artist: "", count: 0, first: e.ts, last: e.ts, week: 0 }; m.set(e.videoId, s); }
      s.count++; if (e.ts < s.first) s.first = e.ts; if (e.ts > s.last) s.last = e.ts;
      if (e.ts >= now - 7 * DAY) s.week++;
      if (e.title) s.title = e.title; if (e.artist) s.artist = e.artist;     // ən son qeyd qalır
    }
    return m;
  }
  const byCount = (a, b) => b.count - a.count || b.last - a.last;
  const DEFS = [
    { id: "top", icon: "🏆", pick: (all) => all.slice().sort(byCount).slice(0, 50) },
    { id: "fresh", icon: "✨", pick: (all, now) => all.filter(s => s.first >= now - 30 * DAY).sort((a, b) => b.count - a.count || b.first - a.first).slice(0, 50) },
    { id: "forgot", icon: "💤", pick: (all, now) => all.filter(s => s.count >= 2 && s.last < now - 7 * DAY).sort(byCount).slice(0, 50) },
    { id: "week", icon: "🔥", pick: (all) => all.filter(s => s.week > 0).sort((a, b) => b.week - a.week || b.last - a.last).slice(0, 50) }
  ];
  function build(events, now) {
    const all = [...aggregate(events, now).values()];
    const out = {}; for (const d of DEFS) out[d.id] = d.pick(all, now);
    return out;
  }

  async function loadEvents() {
    let ev = [];
    try { if (window.MU_MINUTES && MU_MINUTES.events) ev = await MU_MINUTES.events(); } catch (_) {}
    if (!ev.length) {                                   // dinləmə jurnalı boşdursa: son tarixçə (maks. 50 mahnı)
      try { ev = (await ldb.history.toArray()).map(h => ({ ts: h.playedAt, videoId: h.videoId, title: h.title, artist: h.artist })); } catch (_) {}
    }
    return ev;
  }
  const clean = s => { try { return (window.MU_FEAT && MU_FEAT.stripNoise) ? MU_FEAT.stripNoise(s) : s; } catch (_) { return s; } };
  const asSong = s => ({ videoId: s.videoId, title: clean(s.title) || s.title || s.videoId, artist: s.artist || "", thumb: thumb(s.videoId) });

  /* ── görünüş ── */
  let host = null, tok = 0;
  function ensureHost() {
    if (host && host.isConnected) return host;
    const list = $("pl-list"); if (!list) return null;
    host = document.createElement("div"); host.id = "mu-smart-pl"; host.style.cssText = "margin-top:22px";
    list.insertAdjacentElement("afterend", host);
    return host;
  }
  async function render() {
    const h = ensureHost(); if (!h) return;
    const my = ++tok;
    const data = build(await loadEvents(), Date.now());
    if (my !== tok) return;
    const total = Object.values(data).reduce((n, a) => n + a.length, 0);
    h.innerHTML = `<div style="font-family:var(--fh);font-weight:700;font-size:.9rem;margin-bottom:4px">🧠 ${esc(tx("title"))}</div><div style="color:var(--t3);font-size:.76rem;margin-bottom:12px">${esc(tx("sub"))}</div>` +
      (total ? DEFS.map(d => `<div class="plrow" data-sp="${d.id}"><div class="plico" style="font-size:1.15rem">${d.icon}</div><div class="plmeta"><div class="plname">${esc(tx(d.id))}</div><div class="plcnt">${esc(tx("songs", { n: data[d.id].length }))} · ${esc(tx(d.id + "D"))}</div></div><div class="placts"><button class="act opl" type="button" aria-label="${esc(tx(d.id))}"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="9 18 15 12 9 6"/></svg></button></div></div>`).join("")
        : `<p style="color:var(--t3);text-align:center;padding:14px 0;font-size:.84rem">${esc(tx("none"))}</p>`);
    h.querySelectorAll("[data-sp]").forEach(r => r.addEventListener("click", () => openList(r.dataset.sp)));
  }

  async function openList(id) {
    const def = DEFS.find(d => d.id === id); if (!def) return;
    const songs = def.pick([...aggregate(await loadEvents(), Date.now()).values()], Date.now()).map(asSong);
    const b = $("m-gen-b"); if (!b) return;
    b.innerHTML = `<div class="mtit">${def.icon} ${esc(tx(id))}</div><p style="color:var(--t2);font-size:.78rem;margin-bottom:6px">${esc(tx(id + "D"))}</p><p style="color:var(--t3);font-size:.76rem;margin-bottom:13px">${esc(tx("songs", { n: songs.length }))}</p>` +
      (songs.length ? "" : `<p style="color:var(--t3);text-align:center;padding:16px 0">${esc(tx("emptyList"))}</p>`) +
      `<div class="svlist" id="sp-sc"></div>` +
      (songs.length ? `<div style="display:flex;gap:8px;margin-top:13px"><button class="mbg" id="sp-play" type="button" style="flex:1">${esc(tx("playAll"))}</button><button class="mbg" id="sp-save" type="button" style="flex:1;background:var(--c3);color:var(--tx)">${esc(tx("save"))}</button></div>` : "");
    const sc = b.querySelector("#sp-sc");
    songs.forEach(s => {
      const row = document.createElement("div"); row.className = "svrow";
      row.innerHTML = `<div class="svthumb"><img src="${esc(s.thumb)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"/></div><div class="svinfo"><div class="svtit">${esc(s.title)}</div><div class="svart">${esc(s.artist)}</div></div><button class="act" type="button" aria-label="${esc(tx("play"))}">▶</button>`;
      row.querySelector(".act").addEventListener("click", () => { try { if (window.MU_NAV) MU_NAV.setContext(songs); } catch (_) {} playSong(s); });
      sc.appendChild(row);
    });
    const pl = b.querySelector("#sp-play");
    if (pl) pl.addEventListener("click", () => {
      songs.forEach(s => { if (!S.list.find(p => p.videoId === s.videoId)) S.list.push(s); });
      try { if (window.MU_NAV) MU_NAV.setContext(songs); } catch (_) {}
      playSong(songs[0]); closeM("m-gen");
    });
    const sv = b.querySelector("#sp-save");
    if (sv) sv.addEventListener("click", async () => {
      try {
        if (typeof checkPLLimit === "function" && !(await checkPLLimit())) return;
        const d = new Date(), name = `${tx(id)} · ${d.toLocaleDateString(lang() === "az" ? "az-AZ" : lang() === "ru" ? "ru-RU" : "en-GB")}`.slice(0, 60);
        const plId = await ldb.playlists.put({ name, createdAt: Date.now() });
        await ldb.pl_songs.bulkAdd(songs.map(s => ({ playlistId: plId, videoId: s.videoId, title: s.title, artist: s.artist, thumb: s.thumb })));
        toast(tx("saved", { name })); closeM("m-gen");
        if (typeof renderPlaylists === "function") renderPlaylists();
      } catch (e) { console.warn("[smart-playlists] save failed", e); }
    });
    S._genView = () => openList(id);                    // açıq ikən dil dəyişəndə yenidən çəkilir
    openM("m-gen");
  }

  const page = $("page-playlists");
  if (page) {
    new MutationObserver(() => { if (page.classList.contains("on")) render(); }).observe(page, { attributes: true, attributeFilter: ["class"] });
    if (page.classList.contains("on")) render();
  }
  window.addEventListener("mu:languagechange", () => { if (page && page.classList.contains("on")) render(); });
  window.MU_SMART = { build, aggregate, render };
})();
