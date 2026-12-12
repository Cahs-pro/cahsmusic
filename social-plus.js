/* ═══════════════════════════════════════════════════════════
   Music Universe — social-plus.js
   1) Söhbətdə mahnı göndərmə (DM-də mahnı kartı)
   2) Blend: dostla birgə pleylist
   3) YouTube pleylisti idxal etmə
   4) Məqam paylaşma (linkdə ?s=saniyə)

   Mövcud heç bir funksiya silinmir və ya əvəz olunmur:
   yalnız əlavə düymələr/pəncərələr qoyulur və appendMsg çağırışı sarılır.
   Firebase sxeminə toxunulmur: mahnı kartı adi mətn mesajıdır
   ("🎵 Ad — İfaçı" + paylaşma linki). Köhnə versiyalarda da oxunur.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  if (typeof S === "undefined" || typeof ldb === "undefined") return;

  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const VID = /^[A-Za-z0-9_-]{11}$/;
  const lang = () => (typeof LANG === "string" && /^(az|en|ru)$/.test(LANG)) ? LANG : "az";
  const TH_ = id => (typeof TH === "function" ? TH(id) : "https://img.youtube.com/vi/" + id + "/mqdefault.jpg");
  const say = m => { try { toast(m); } catch (_) {} };

  /* ── Tərcümələr ── */
  const TXT = {
    az: {
      sendTitle: "🎵 Dosta mahnı göndər", sendTip: "Dosta mahnı göndər", momentTip: "Məqamı paylaş", blendTip: "Dostla Blend yarat",
      tabNow: "İndi çalan", tabLiked: "Bəyənilənlər", tabRecent: "Son dinlənilənlər", noSongs: "Burada hələ mahnı yoxdur",
      pickFriend: "Kimə göndərək?", noFriends: "Hələ dostun yoxdur. Sosial bölməsindən dost əlavə et.",
      notePh: "Qısa qeyd yaz (istəyə bağlı)…", moment: "Cari saniyədən başlasın ({t})", sendGo: "Göndər",
      pickSong: "Əvvəlcə mahnı seç", pickFriendFirst: "Ən azı bir dost seç", sent: "✅ Mahnı göndərildi", sentN: "✅ {n} nəfərə göndərildi", sendFail: "Göndərilmədi, yenidən yoxla",
      cardPlay: "▶ Çal", cardAdd: "＋ Playlist", cardFrom: "⏱ {t}-dən",
      momentCopied: "⏱ {t}-dən başlayan link kopyalandı", close: "Bağla", signin: "Göndərmək üçün Google ilə daxil ol",
      blendTitle: "🎧 Blend · Sən + {name}", blendWorking: "Blend hazırlanır…", blendHidden: "{name} statistikasını gizlədib",
      blendFew: "Blend üçün hər iki tərəfdən daha çox dinləmə lazımdır", blendStats: "{c} ortaq · {m} sənin · {f} dostun",
      blendPlay: "▶ Hamısını çal", blendSave: "💾 Playlist kimi saxla", blendSaved: "✅ Blend saxlandı ({n} mahnı)", blendName: "Blend · {name}", blendBoth: "ortaq",
      importBtn: "YouTube pleylisti idxal et", importTitle: "▶ YouTube pleylisti idxal et", importPh: "YouTube pleylist linkini yapışdır…", importCheck: "Yoxla",
      importChecking: "Yoxlanılır…", importBad: "Bu YouTube pleylist linki deyil", importMix: "Avtomatik Mix və şəxsi siyahılar idxal edilə bilmir",
      importFail: "Pleylist alınmadı. Siyahı açıq (public/unlisted) olmalıdır", importFound: "{n} mahnı tapıldı", importTrunc: "İlk {n} mahnı idxal olunacaq",
      importName: "Playlist adı", importGo: "İdxal et", importDone: "✅ {n} mahnı idxal olundu", importEmptyName: "Playlist adı yaz",
      kSend: "Dosta mahnı göndər", kMoment: "Məqamı paylaş (cari saniyə)", kBlend: "Dostla Blend yarat", kImport: "YouTube pleylisti idxal et", kLike: "Mahnını bəyən / bəyənmə", blendNeedChat: "Blend üçün əvvəlcə söhbətdə dostu aç", kNew: "Yeni"
    },
    en: {
      sendTitle: "🎵 Send a song to a friend", sendTip: "Send a song to a friend", momentTip: "Share this moment", blendTip: "Create a Blend with this friend",
      tabNow: "Now playing", tabLiked: "Liked songs", tabRecent: "Recently played", noSongs: "No songs here yet",
      pickFriend: "Send to", noFriends: "You have no friends yet. Add some in the Social tab.",
      notePh: "Add a short note (optional)…", moment: "Start at current time ({t})", sendGo: "Send",
      pickSong: "Pick a song first", pickFriendFirst: "Pick at least one friend", sent: "✅ Song sent", sentN: "✅ Sent to {n} friends", sendFail: "Could not send, please try again",
      cardPlay: "▶ Play", cardAdd: "＋ Playlist", cardFrom: "⏱ from {t}",
      momentCopied: "⏱ Link starting at {t} copied", close: "Close", signin: "Sign in with Google to send songs",
      blendTitle: "🎧 Blend · You + {name}", blendWorking: "Making your Blend…", blendHidden: "{name} keeps their stats private",
      blendFew: "A Blend needs more listening from both of you", blendStats: "{c} shared · {m} yours · {f} theirs",
      blendPlay: "▶ Play all", blendSave: "💾 Save as playlist", blendSaved: "✅ Blend saved ({n} songs)", blendName: "Blend · {name}", blendBoth: "shared",
      importBtn: "Import YouTube playlist", importTitle: "▶ Import a YouTube playlist", importPh: "Paste a YouTube playlist link…", importCheck: "Check",
      importChecking: "Checking…", importBad: "That is not a YouTube playlist link", importMix: "Auto-generated Mixes and private lists can’t be imported",
      importFail: "Could not load the playlist. It must be public or unlisted", importFound: "{n} songs found", importTrunc: "The first {n} songs will be imported",
      importName: "Playlist name", importGo: "Import", importDone: "✅ {n} songs imported", importEmptyName: "Enter a playlist name",
      kSend: "Send a song to a friend", kMoment: "Share this moment (current time)", kBlend: "Create a Blend with a friend", kImport: "Import YouTube playlist", kLike: "Like / unlike the song", blendNeedChat: "Open a friend’s chat first to make a Blend", kNew: "New"
    },
    ru: {
      sendTitle: "🎵 Отправить песню другу", sendTip: "Отправить песню другу", momentTip: "Поделиться моментом", blendTip: "Создать Blend с другом",
      tabNow: "Сейчас играет", tabLiked: "Понравившиеся", tabRecent: "Недавние", noSongs: "Здесь пока нет песен",
      pickFriend: "Кому отправить?", noFriends: "У вас пока нет друзей. Добавьте их в разделе «Друзья».",
      notePh: "Короткая заметка (по желанию)…", moment: "Начать с текущей секунды ({t})", sendGo: "Отправить",
      pickSong: "Сначала выберите песню", pickFriendFirst: "Выберите хотя бы одного друга", sent: "✅ Песня отправлена", sentN: "✅ Отправлено: {n}", sendFail: "Не удалось отправить, попробуйте ещё раз",
      cardPlay: "▶ Играть", cardAdd: "＋ Плейлист", cardFrom: "⏱ с {t}",
      momentCopied: "⏱ Ссылка с {t} скопирована", close: "Закрыть", signin: "Войдите через Google, чтобы отправлять песни",
      blendTitle: "🎧 Blend · Вы + {name}", blendWorking: "Готовим Blend…", blendHidden: "{name} скрыл(а) статистику",
      blendFew: "Для Blend нужно больше прослушиваний у обоих", blendStats: "{c} общих · {m} ваших · {f} друга",
      blendPlay: "▶ Играть все", blendSave: "💾 Сохранить как плейлист", blendSaved: "✅ Blend сохранён ({n} песен)", blendName: "Blend · {name}", blendBoth: "общая",
      importBtn: "Импорт плейлиста YouTube", importTitle: "▶ Импорт плейлиста YouTube", importPh: "Вставьте ссылку на плейлист YouTube…", importCheck: "Проверить",
      importChecking: "Проверяем…", importBad: "Это не ссылка на плейлист YouTube", importMix: "Автоматические Mix и личные списки импортировать нельзя",
      importFail: "Не удалось загрузить плейлист. Он должен быть открытым или по ссылке", importFound: "Найдено песен: {n}", importTrunc: "Будут импортированы первые {n} песен",
      importName: "Название плейлиста", importGo: "Импортировать", importDone: "✅ Импортировано песен: {n}", importEmptyName: "Введите название плейлиста",
      kSend: "Отправить песню другу", kMoment: "Поделиться моментом (текущая секунда)", kBlend: "Создать Blend с другом", kImport: "Импорт плейлиста YouTube", kLike: "Лайк / убрать лайк", blendNeedChat: "Сначала откройте чат с другом для Blend", kNew: "Новое"
    }
  };
  const tx = (k, vars) => {
    let v = (TXT[lang()] && TXT[lang()][k]) || TXT.az[k] || k;
    if (vars) for (const n in vars) v = v.split("{" + n + "}").join(String(vars[n]));
    return v;
  };

  /* ── Köməkçilər ── */
  const clean = (s, n) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n);
  const fmtT = sec => { sec = Math.max(0, Math.floor(sec || 0)); const m = Math.floor(sec / 60), s = sec % 60; return m + ":" + String(s).padStart(2, "0"); };
  const curSong = () => (S.list && S.list[S.idx]) || null;
  function curTime() {
    try {
      if (S.offAudio) return S.offAudio.currentTime || 0;
      if (S.streamAudio) return S.streamAudio.currentTime || 0;
      if (S.ytOk && S.ytp && S.ytp.getCurrentTime) return S.ytp.getCurrentTime() || 0;
    } catch (_) {}
    return 0;
  }
  const shareUrl = (id, sec) => {
    const base = typeof buildShareUrl === "function" ? buildShareUrl(id) : "https://cahsmusic.vercel.app/s/" + id;
    return base + (sec >= 2 ? "?s=" + Math.floor(sec) : "");
  };
  const normSong = s => ({ videoId: s.videoId, title: s.title || "", artist: s.artist || "", thumb: s.thumb || TH_(s.videoId) });
  const placeholderTitle = t => !t || /^YouTube:\s/i.test(t);

  // Açıq pəncərələrin dil dəyişəndə yenidən çəkilməsi üçün qeydiyyat (send / blend / import)
  const rerender = {};
  const isOpenM = id => { const o = $(id); return !!(o && o.classList.contains("open")); };
  function ensureOverlay(id, maxW) {
    let ov = $(id);
    if (ov) return ov;
    ov = document.createElement("div");
    ov.className = "moverlay"; ov.id = id;
    ov.innerHTML = `<div class="mbox" role="dialog" aria-modal="true" style="max-width:${maxW || 440}px"><button class="mcls" aria-label="${esc(tx("close"))}">✕</button><div id="${id}-b"></div></div>`;
    ov.querySelector(".mcls").addEventListener("click", () => closeM(id));
    ov.addEventListener("click", e => { if (e.target === ov) closeM(id); });
    document.body.appendChild(ov);
    return ov;
  }

  /* ── Üslublar ── */
  const css = document.createElement("style");
  css.textContent = `
.mu-sp-btn{width:38px;height:38px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:var(--c2);border:1.5px solid var(--bd2);color:var(--t2);cursor:pointer;transition:all .18s;font-size:1rem}
.mu-sp-btn:hover:not(:disabled){color:var(--g);border-color:var(--g)}.mu-sp-btn:disabled{opacity:.4;cursor:default}
.mu-sp-card{display:flex;gap:10px;align-items:center;min-width:200px}
.mu-sp-card img{width:54px;height:54px;border-radius:10px;object-fit:cover;flex:none;background:var(--c3)}
.mu-sp-meta{min-width:0;flex:1}
.mu-sp-t{font-weight:700;font-size:.8rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mu-sp-a{font-size:.7rem;color:var(--t3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mu-sp-m{display:inline-block;margin-top:2px;font-size:.62rem;font-weight:800;color:var(--g)}
.mu-sp-note{margin-bottom:8px;white-space:pre-wrap;word-break:break-word}
.mu-sp-acts{display:flex;gap:6px;margin-top:7px}
.mu-sp-acts button{padding:5px 11px;border-radius:50px;font-size:.68rem;font-weight:800;cursor:pointer;border:1.5px solid var(--bd2);background:var(--c3);color:var(--t2);font-family:var(--fb)}
.mu-sp-acts button.p{background:var(--g);border-color:var(--g);color:#000}
.mu-sp-tabs{display:flex;gap:6px;margin:10px 0 8px;flex-wrap:wrap}
.mu-sp-tabs button{padding:6px 12px;border-radius:50px;font-size:.72rem;font-weight:700;cursor:pointer;border:1.5px solid var(--bd2);background:var(--c2);color:var(--t2);font-family:var(--fb)}
.mu-sp-tabs button.on{background:var(--gd);border-color:var(--g);color:var(--g)}
.mu-sp-list{max-height:170px;overflow-y:auto;display:grid;gap:6px;margin-bottom:10px}
.mu-sp-row{display:flex;align-items:center;gap:10px;padding:7px 9px;border:1.5px solid var(--bd);border-radius:12px;background:var(--c1);cursor:pointer;transition:border-color .15s}
.mu-sp-row:hover{border-color:var(--g)}.mu-sp-row.on{border-color:var(--g);background:var(--gd)}
.mu-sp-row img{width:38px;height:38px;border-radius:8px;object-fit:cover;flex:none;background:var(--c3)}
.mu-sp-empty{padding:14px;text-align:center;font-size:.78rem;color:var(--t3)}
.mu-sp-lbl{font-size:.72rem;font-weight:800;color:var(--t2);margin:10px 0 6px;letter-spacing:.02em}
.mu-sp-fr{display:flex;align-items:center;gap:10px;padding:7px 9px;border:1.5px solid var(--bd);border-radius:12px;cursor:pointer;background:var(--c1)}
.mu-sp-fr input{accent-color:var(--g);width:16px;height:16px}
.mu-sp-fr img,.mu-sp-fr .ph{width:30px;height:30px;border-radius:50%;object-fit:cover;flex:none;background:var(--c3);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:.8rem}
.mu-sp-frs{display:grid;gap:6px;margin-bottom:10px}   /* bütün dostlar görünür; pəncərənin özü sürüşür */
.mu-sp-chk{display:flex;align-items:center;gap:8px;font-size:.78rem;color:var(--t2);margin:8px 0;cursor:pointer}.mu-sp-chk input{accent-color:var(--g)}
.mu-sp-stat{font-size:.75rem;color:var(--t3);margin:-6px 0 10px}
.mu-sp-bl{max-height:260px;overflow-y:auto;display:grid;gap:6px;margin-bottom:12px}
.mu-sp-bl .mu-sp-row{cursor:default}.mu-sp-bl .mu-sp-row:hover{border-color:var(--bd)}
.mu-sp-tag{font-size:.6rem;font-weight:800;color:#000;background:var(--g);border-radius:50px;padding:2px 7px;margin-left:auto;flex:none}
.mu-sp-imp{width:100%;margin-bottom:0;display:flex;align-items:center;justify-content:center;gap:8px}
.mu-sp-msg{font-size:.78rem;color:var(--t2);margin:2px 0 10px;min-height:1.1em}.mu-sp-msg.err{color:var(--red,#ff6b6b)}
.mu-sp-ghost{width:100%;padding:10px;border-radius:10px;background:var(--c3);color:var(--t2);font-weight:600;font-size:.85rem;margin-top:7px;cursor:pointer;border:none;font-family:var(--fb)}
`;
  document.head.appendChild(css);

  /* ═════════ 4) MƏQAM PAYLAŞMA ═════════ */
  async function shareMoment() {
    const s = curSong();
    if (!s) { say(tx("pickSong")); return; }
    const sec = Math.floor(curTime());
    const url = shareUrl(s.videoId, sec);
    const text = clean(s.title, 100) + " — " + clean(s.artist, 60) + (sec >= 2 ? " · ⏱ " + fmtT(sec) : "");
    if (navigator.share) {
      try { await navigator.share({ title: s.title, text, url }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); say(sec >= 2 ? tx("momentCopied", { t: fmtT(sec) }) : (typeof T === "function" ? "✅ " + T("linkCopied") : url)); }
    catch (_) {
      const title = typeof T === "function" ? () => T("copyLinkManually") : "";
      try { if (window.MU_UI && window.MU_UI.copy) window.MU_UI.copy({ title, text: url }); else prompt(typeof title === "function" ? title() : title, url); } catch (__) {}
    }
  }

  // Mahnını başlanğıc saniyə ilə çal (YouTube qatında startSeconds, oflayn/axın qatında sonradan irəli çək)
  function playMoment(song, sec) {
    const sg = normSong(song);
    if (sec >= 2) sg.startAt = Math.floor(sec);
    playSong(sg);
    if (sec >= 2) {
      let tries = 0;
      const iv = setInterval(() => {
        tries++;
        try {
          const a = S.offAudio || S.streamAudio;
          const now = curSong();
          if (a && now && now.videoId === sg.videoId && a.readyState > 0) { if (Math.abs((a.currentTime || 0) - sec) > 2) a.currentTime = sec; clearInterval(iv); return; }
        } catch (_) {}
        if (tries > 24) clearInterval(iv);
      }, 250);
    }
  }

  /* ═════════ 1) SÖHBƏTDƏ MAHNI GÖNDƏRMƏ ═════════ */
  function encodeSongMsg(song, note, sec) {
    const title = clean(song.title, 80), artist = clean(song.artist, 50).split(" — ").join(" - ");   // ayırıcı yalnız başlıq/ifaçı arasında birmənalı olsun
    return (note && clean(note, 160) ? clean(note, 160) + "\n" : "") + "🎵 " + title + (artist ? " — " + artist : "") + "\n" + shareUrl(song.videoId, sec || 0);
  }
  function parseSongMsg(text) {
    const lines = String(text || "").split("\n");
    if (lines.length < 2) return null;
    const um = lines[lines.length - 1].trim().match(/^https?:\/\/[^\s]+?\/s\/([A-Za-z0-9_-]{11})(?:\?s=(\d{1,5}))?$/);
    if (!um) return null;
    const info = lines[lines.length - 2];
    if (info.indexOf("🎵 ") !== 0) return null;
    const body = info.slice(3), k = body.lastIndexOf(" — ");
    return {
      videoId: um[1], title: k >= 0 ? body.slice(0, k) : body, artist: k >= 0 ? body.slice(k + 3) : "",
      sec: um[2] ? Number(um[2]) : 0, note: lines.slice(0, -2).join("\n").trim()
    };
  }
  function cardHtml(sm) {
    return (sm.note ? `<div class="mu-sp-note">${esc(sm.note)}</div>` : "") +
      `<div class="mu-sp-card"><img src="${esc(TH_(sm.videoId))}" alt="" loading="lazy"/><div class="mu-sp-meta">
        <div class="mu-sp-t">${esc(sm.title)}</div><div class="mu-sp-a">${esc(sm.artist)}</div>
        ${sm.sec >= 2 ? `<span class="mu-sp-m">${esc(tx("cardFrom", { t: fmtT(sm.sec) }))}</span>` : ""}</div></div>
      <div class="mu-sp-acts"><button class="p" data-a="play">${esc(tx("cardPlay"))}</button><button data-a="add">${esc(tx("cardAdd"))}</button></div>`;
  }
  function wireCard(bbl, sm) {
    bbl.innerHTML = cardHtml(sm);
    bbl.classList.add("mu-sp-bbl");
    const song = { videoId: sm.videoId, title: sm.title, artist: sm.artist || "YouTube", thumb: TH_(sm.videoId) };
    bbl.querySelector('[data-a="play"]').addEventListener("click", () => playMoment(song, sm.sec));
    bbl.querySelector('[data-a="add"]').addEventListener("click", () => { if (typeof openAddToPL === "function") openAddToPL(song); });
  }
  // appendMsg-i sar: adi mətn mesajları olduğu kimi qalır, yalnız mahnı mesajı karta çevrilir
  if (typeof window.appendMsg === "function" && !window.appendMsg.__muSocial) {
    const orig = window.appendMsg;
    const wrapped = function (m, c) {
      orig.apply(this, arguments);
      try {
        const sm = parseSongMsg(m && m.text);
        if (!sm) return;
        const row = c && c.lastElementChild, bbl = row && row.querySelector(".mbbl");
        if (bbl) wireCard(bbl, sm);
      } catch (e) { console.warn("[social-plus] card", e); }
    };
    wrapped.__muSocial = true;
    window.appendMsg = wrapped;
  }

  async function sendTo(friend, text) {
    const room = getDMRoom(S.user.uid, friend.uid);
    await fbD.ref("dms/" + room).push({
      uid: S.user.uid, name: S.user.displayName || (typeof T === "function" ? T("anonymous") : ""), photo: S.user.photoURL || "",
      text, ts: firebase.database.ServerValue.TIMESTAMP
    });
  }
  async function songsFor(tab) {
    if (tab === "now") { const c = curSong(); return c ? [normSong(c)] : []; }
    if (tab === "liked") {
      const rows = await ldb.likes.toArray().catch(() => []);
      rows.sort((a, b) => (b.likedAt || 0) - (a.likedAt || 0));
      return rows.slice(0, 40).map(normSong);
    }
    const rows = await ldb.history.orderBy("playedAt").reverse().limit(60).toArray().catch(() => []);
    const seen = new Set(), out = [];
    rows.forEach(r => { if (!seen.has(r.videoId)) { seen.add(r.videoId); out.push(normSong(r)); } });
    return out.slice(0, 40);
  }
  async function openSend(opts) {
    opts = opts || {};
    if (!FB || !fbD) { say(T("firebaseNotLoaded")); return; }
    if (!S.user) { say(tx("signin")); return; }
    const friends = Object.values(S.friends || {}).filter(f => f && f.uid);
    const now = curSong();
    const st = {
      song: opts.song ? normSong(opts.song) : (now ? normSong(now) : null),
      tab: opts.song || now ? "now" : "liked",
      friends: new Set(opts.friendUid && friends.some(f => f.uid === opts.friendUid) ? [opts.friendUid] : []),
      note: "", moment: false, sec: now ? Math.floor(curTime()) : 0, list: []
    };
    ensureOverlay("m-mu-send", 440);
    const body = $("m-mu-send-b");
    let busy = false;

    async function render(reload) {
      if (reload) st.list = await songsFor(st.tab);
      const canMoment = !!(st.song && now && now.videoId === st.song.videoId && st.sec >= 3);
      if (!canMoment) st.moment = false;
      body.innerHTML = `<div class="mtit">${esc(tx("sendTitle"))}</div>
        <div class="mu-sp-tabs">${[["now", "tabNow"], ["liked", "tabLiked"], ["recent", "tabRecent"]].map(([k, l]) => `<button type="button" data-tab="${k}" class="${st.tab === k ? "on" : ""}">${esc(tx(l))}</button>`).join("")}</div>
        <div class="mu-sp-list">${st.list.length ? st.list.map((s, i) => `<div class="mu-sp-row ${st.song && st.song.videoId === s.videoId ? "on" : ""}" data-i="${i}"><img src="${esc(s.thumb)}" alt="" loading="lazy"/><div class="mu-sp-meta"><div class="mu-sp-t">${esc(s.title)}</div><div class="mu-sp-a">${esc(s.artist)}</div></div></div>`).join("") : `<div class="mu-sp-empty">${esc(tx("noSongs"))}</div>`}</div>
        ${canMoment ? `<label class="mu-sp-chk"><input type="checkbox" id="mu-sp-mom" ${st.moment ? "checked" : ""}/> ${esc(tx("moment", { t: fmtT(st.sec) }))}</label>` : ""}
        <div class="mu-sp-lbl">${esc(tx("pickFriend"))}</div>
        <div class="mu-sp-frs">${friends.length ? friends.map(f => `<label class="mu-sp-fr"><input type="checkbox" data-uid="${esc(f.uid)}" ${st.friends.has(f.uid) ? "checked" : ""}/>${f.photo ? `<img src="${esc(f.photo)}" alt="" referrerpolicy="no-referrer"/>` : `<span class="ph">${esc((f.name || "?")[0].toUpperCase())}</span>`}<span>${esc(f.name || f.displayName || "")}</span></label>`).join("") : `<div class="mu-sp-empty">${esc(tx("noFriends"))}</div>`}</div>
        <input class="mfi" id="mu-sp-note" type="text" maxlength="160" placeholder="${esc(tx("notePh"))}" value="${esc(st.note)}"/>
        <button class="mbg" id="mu-sp-go" ${busy ? "disabled" : ""}>${esc(tx("sendGo"))}</button>`;
      body.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => { st.tab = b.dataset.tab; render(true); }));
      body.querySelectorAll(".mu-sp-row").forEach(r => r.addEventListener("click", () => { st.song = st.list[Number(r.dataset.i)]; render(false); }));
      body.querySelectorAll("[data-uid]").forEach(c => c.addEventListener("change", () => { c.checked ? st.friends.add(c.dataset.uid) : st.friends.delete(c.dataset.uid); }));
      const mom = $("mu-sp-mom"); if (mom) mom.addEventListener("change", () => { st.moment = mom.checked; });
      $("mu-sp-note").addEventListener("input", e => { st.note = e.target.value; });
      $("mu-sp-note").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); go(); } });
      $("mu-sp-go").addEventListener("click", go);
    }
    rerender.send = () => { if (isOpenM("m-mu-send") && !busy) render(false); };
    async function go() {
      if (busy) return;
      if (!st.song) { say(tx("pickSong")); return; }
      if (!st.friends.size) { say(tx("pickFriendFirst")); return; }
      busy = true; $("mu-sp-go").disabled = true;
      const text = encodeSongMsg(st.song, st.note, st.moment ? st.sec : 0);
      let ok = 0;
      for (const uid of st.friends) {
        const f = (S.friends || {})[uid] || friends.find(x => x.uid === uid);
        if (!f) continue;
        try { await sendTo(f, text); ok++; } catch (e) { console.warn("[social-plus] send", e); }
      }
      busy = false;
      if (ok) { closeM("m-mu-send"); say(ok === 1 ? tx("sent") : tx("sentN", { n: ok })); }
      else { say(tx("sendFail")); render(false); }
    }
    await render(true);
    openM("m-mu-send");
  }

  /* ═════════ 2) BLEND ═════════ */
  const normKey = s => String(s || "").toLowerCase().replace(/[\(\[\{][^\)\]\}]*[\)\]\}]/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  // Təmiz funksiya: iki siyahını birləşdirir (ortaqlar önə, sonra növbə ilə dostunku / səninki)
  function blendLists(mine, theirs, max) {
    max = max || 40;
    const mm = new Map(mine.map(s => [s.videoId, s])), tm = new Map(theirs.map(s => [s.videoId, s]));
    const common = [];
    mm.forEach((s, id) => { const t = tm.get(id); if (t) common.push({ ...s, count: s.count + t.count, from: "both" }); });
    common.sort((a, b) => b.count - a.count);
    const onlyMine = mine.filter(s => !tm.has(s.videoId)).sort((a, b) => b.count - a.count).map(s => ({ ...s, from: "me" }));
    const onlyTheirs = theirs.filter(s => !mm.has(s.videoId)).sort((a, b) => b.count - a.count).map(s => ({ ...s, from: "friend" }));
    const out = [], seen = new Set(), seenNT = new Set();
    const push = s => {
      if (!s) return;
      const nt = normKey(s.title) + "|" + normKey(s.artist);
      if (seen.has(s.videoId) || seenNT.has(nt)) return;
      seen.add(s.videoId); seenNT.add(nt); out.push(s);
    };
    const cap = Math.ceil(max / 3);
    common.slice(0, cap).forEach(push);
    const q = [onlyTheirs.slice(), onlyMine.slice()];
    let turn = 0;
    while (out.length < max && (q[0].length || q[1].length)) {
      const src = q[turn % 2].length ? q[turn % 2] : q[(turn + 1) % 2];
      push(src.shift()); turn++;
    }
    common.slice(cap).forEach(s => { if (out.length < max) push(s); });
    return out.slice(0, max);
  }
  async function readStatSongs(uid, limit) {
    const snap = await fbD.ref("stats/" + uid + "/songs").orderByChild("count").limitToLast(limit).get().catch(() => null);
    const out = [];
    if (snap && snap.exists()) snap.forEach(ch => {
      const v = ch.val() || {};
      if (VID.test(ch.key || "") && !placeholderTitle(String(v.title || ""))) out.push({ videoId: ch.key, title: String(v.title), artist: String(v.artist || ""), thumb: v.thumb || TH_(ch.key), count: Number(v.count) || 1 });
    });
    return out;
  }
  async function mySongs() {
    const map = new Map();
    const add = (s, w) => {
      if (!VID.test(s.videoId || "") || placeholderTitle(s.title)) return;
      const e = map.get(s.videoId);
      if (e) e.count += w; else map.set(s.videoId, { videoId: s.videoId, title: s.title, artist: s.artist || "", thumb: s.thumb || TH_(s.videoId), count: w });
    };
    if (FB && fbD && S.user) (await readStatSongs(S.user.uid, 80)).forEach(s => add(s, s.count));
    (await ldb.likes.toArray().catch(() => [])).forEach(s => add(s, 3));
    (await ldb.history.toArray().catch(() => [])).forEach(s => add(s, 1));
    return [...map.values()];
  }
  async function createPlaylistWith(name, songs) {
    if (typeof checkPLLimit === "function" && !(await checkPLLimit())) return null;     // pulsuz plan limiti qorunur
    const plId = await ldb.playlists.put({ name, createdAt: Date.now() });
    const now = Date.now();
    for (let i = 0; i < songs.length; i += 100) {
      await ldb.pl_songs.bulkPut(songs.slice(i, i + 100).map((s, k) => ({ playlistId: plId, videoId: s.videoId, title: s.title, artist: s.artist, thumb: s.thumb || TH_(s.videoId), addedAt: now + i + k })));
    }
    try { if (typeof renderPlaylists === "function") renderPlaylists(); } catch (_) {}
    return plId;
  }
  function playAll(songs) {
    songs.forEach(s => { if (!S.list.find(p => p.videoId === s.videoId)) S.list.push(normSong(s)); });
    if (window.MU_NAV) window.MU_NAV.setContext(songs);      // Blend siyahısı: növbəti/əvvəlki onun sırası ilə
    playSong(normSong(songs[0]));
  }
  async function openBlend(friend) {
    friend = friend || S.chatTarget;
    if (!FB || !fbD) { say(T("firebaseNotLoaded")); return; }
    if (!S.user) { say(tx("signin")); return; }
    if (!friend || !friend.uid) { say(T("selectFriend")); return; }
    const name = friend.name || friend.displayName || "";
    say(tx("blendWorking"));
    const pv = await fbD.ref("users/" + friend.uid + "/privacy").get().catch(() => null);
    if (pv && pv.exists() && pv.val() && pv.val().stats === false) { say(tx("blendHidden", { name })); return; }
    const [theirs, mine] = await Promise.all([readStatSongs(friend.uid, 80), mySongs()]);
    if (theirs.length < 3 || mine.length < 3) { say(tx("blendFew")); return; }
    const songs = blendLists(mine, theirs, 40);
    const common = songs.filter(s => s.from === "both").length;
    const mCnt = songs.filter(s => s.from === "me").length, fCnt = songs.filter(s => s.from === "friend").length;
    ensureOverlay("m-mu-blend", 460);
    const renderBlend = () => {
      $("m-mu-blend-b").innerHTML = `<div class="mtit">${esc(tx("blendTitle", { name }))}</div>
        <div class="mu-sp-stat">${esc(tx("blendStats", { c: common, m: mCnt, f: fCnt }))}</div>
        <div class="mu-sp-bl">${songs.map(s => `<div class="mu-sp-row"><img src="${esc(s.thumb)}" alt="" loading="lazy"/><div class="mu-sp-meta"><div class="mu-sp-t">${esc(s.title)}</div><div class="mu-sp-a">${esc(s.artist)}</div></div>${s.from === "both" ? `<span class="mu-sp-tag">${esc(tx("blendBoth"))}</span>` : ""}</div>`).join("")}</div>
        <button class="mbg" id="mu-bl-play">${esc(tx("blendPlay"))}</button>
        <button class="mu-sp-ghost" id="mu-bl-save">${esc(tx("blendSave"))}</button>`;
      $("mu-bl-play").addEventListener("click", () => { playAll(songs); closeM("m-mu-blend"); });
      $("mu-bl-save").addEventListener("click", async e => {
        e.target.disabled = true;
        try {
          const id = await createPlaylistWith(tx("blendName", { name }).slice(0, 60), songs);
          if (id != null) { closeM("m-mu-blend"); say(tx("blendSaved", { n: songs.length })); }
        } catch (err) { console.warn("[social-plus] blend save", err); say(T("genericError")); }
        e.target.disabled = false;
      });
    };
    renderBlend();
    rerender.blend = () => { if (isOpenM("m-mu-blend")) renderBlend(); };
    openM("m-mu-blend");
  }

  /* ═════════ 3) YOUTUBE PLEYLİST İDXALI ═════════ */
  const MAX_IMPORT = 200;
  // strict=true: axtarış xanasına yapışdırmada yalnız "saf" pleylist linkləri tutulur (watch?v=…&list=… adi mahnı kimi qalır)
  function playlistIdFromUrl(str, strict) {
    str = String(str || "").trim();
    if (!str) return null;
    if (!strict && /^(PL|OLAK5uy_|UU|FL)[A-Za-z0-9_-]{8,}$/.test(str)) return str;
    let u;
    try { u = new URL(/^https?:\/\//i.test(str) ? str : "https://" + str); } catch (_) { return null; }
    if (!/(^|\.)youtube\.com$|(^|\.)youtu\.be$/i.test(u.hostname)) return null;
    const id = u.searchParams.get("list");
    if (!id || !/^[A-Za-z0-9_-]{10,64}$/.test(id)) return null;
    if (strict && (u.searchParams.get("v") || !/\/playlist\/?$/.test(u.pathname))) return null;
    return id;
  }
  const isUnsupportedList = id => /^(RD|LL|WL|LM|TLPQ)/.test(id);
  async function openImport(prefill) {
    ensureOverlay("m-mu-import", 460);
    const body = $("m-mu-import-b");
    const st = { items: null, title: "", truncated: false, busy: false };
    function shell(extra) {
      body.innerHTML = `<div class="mtit">${esc(tx("importTitle"))}</div>
        <input class="mfi" id="mu-imp-url" type="url" inputmode="url" autocomplete="off" placeholder="${esc(tx("importPh"))}" value="${esc(st.url || "")}"/>
        <div class="mu-sp-msg" id="mu-imp-msg"></div>${extra || ""}
        ${st.items ? "" : `<button class="mbg" id="mu-imp-check">${esc(tx("importCheck"))}</button>`}`;
      $("mu-imp-url").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); check(); } });
      const b = $("mu-imp-check"); if (b) b.addEventListener("click", check);
      $("mu-imp-url").addEventListener("input", () => { if (st.items) { st.items = null; shell(); $("mu-imp-url").focus(); } });
    }
    function renderFound() {
        shell(`<div class="mu-sp-stat">${esc(tx("importFound", { n: st.items.length }))}${st.truncated ? " · " + esc(tx("importTrunc", { n: st.items.length })) : ""}</div>
          <div class="mu-sp-bl">${st.items.slice(0, 6).map(s => `<div class="mu-sp-row"><img src="${esc(s.thumb || TH_(s.videoId))}" alt="" loading="lazy"/><div class="mu-sp-meta"><div class="mu-sp-t">${esc(s.title)}</div><div class="mu-sp-a">${esc(s.artist || "")}</div></div></div>`).join("")}</div>
          <div class="mu-sp-lbl">${esc(tx("importName"))}</div>
          <input class="mfi" id="mu-imp-name" type="text" maxlength="60" value="${esc(st.title)}"/>
          <button class="mbg" id="mu-imp-go">${esc(tx("importGo"))}</button>`);
        $("mu-imp-go").addEventListener("click", doImport);
    }
    const msg = (t, err) => { const m = $("mu-imp-msg"); if (m) { m.textContent = t || ""; m.classList.toggle("err", !!err); } };
    async function check() {
      if (st.busy) return;
      st.url = ($("mu-imp-url").value || "").trim();
      const id = playlistIdFromUrl(st.url, false);
      if (!id) { msg(tx("importBad"), true); return; }
      if (isUnsupportedList(id)) { msg(tx("importMix"), true); return; }
      st.busy = true; msg(tx("importChecking")); $("mu-imp-check").disabled = true;
      try {
        const r = await fetch("/api/yt-playlist?list=" + encodeURIComponent(id), { headers: { Accept: "application/json" } });
        const j = await r.json().catch(() => ({}));
        if (r.status === 422) { st.busy = false; shell(); msg(tx("importMix"), true); return; }
        if (!r.ok || !Array.isArray(j.items) || !j.items.length) throw new Error((window.MU_API_MSG ? MU_API_MSG(j) : (j && j.error)) || "HTTP " + r.status);
        st.items = j.items.filter(x => x && VID.test(x.videoId || "") && x.title).slice(0, MAX_IMPORT);
        st.title = clean(j.title || "YouTube", 60);
        st.truncated = !!j.truncated || j.items.length > MAX_IMPORT;
        st.busy = false;
        renderFound();
      } catch (e) {
        st.busy = false; console.warn("[social-plus] import", e);
        shell(); msg(tx("importFail"), true);
      }
    }
    async function doImport() {
      const name = ($("mu-imp-name").value || "").trim();
      if (!name) { say(tx("importEmptyName")); return; }
      const btn = $("mu-imp-go"); btn.disabled = true;
      try {
        const id = await createPlaylistWith(name.slice(0, 60), st.items.map(s => ({ videoId: s.videoId, title: s.title, artist: s.artist || "YouTube", thumb: s.thumb || TH_(s.videoId) })));
        if (id == null) { btn.disabled = false; return; }                                // pulsuz limit → VIP pəncərəsi artıq açıldı
        closeM("m-mu-import"); say(tx("importDone", { n: st.items.length }));
        const pill = document.querySelector('.pill[data-pg="playlists"]'); if (pill) pill.click();
      } catch (e) { console.warn("[social-plus] import save", e); say(T("genericError")); btn.disabled = false; }
    }
    rerender.import = () => {
      if (!isOpenM("m-mu-import") || st.busy) return;
      const u = $("mu-imp-url"); if (u) st.url = u.value;
      const nm = $("mu-imp-name"); if (nm) st.title = nm.value;
      st.items ? renderFound() : shell();
    };
    st.url = prefill || "";
    shell();
    openM("m-mu-import");
    if (prefill) check(); else setTimeout(() => { const i = $("mu-imp-url"); if (i) i.focus(); }, 80);
  }

  /* ═════════ Düymələrin yerləşdirilməsi ═════════ */
  const ICON_SEND = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg>';
  const ICON_MOMENT = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9 2h6"/></svg>';
  const labelled = [];   // dil dəyişəndə yenilənən elementlər
  const HINT = { sendTip: "F", momentTip: "T", blendTip: "D" };       // klaviatura qısayolları
  const tipText = key => tx(key) + (HINT[key] ? " (" + HINT[key] + ")" : "");
  function mkTip(el, key) { labelled.push([el, key]); const t = tipText(key); el.title = t; el.setAttribute("aria-label", tx(key)); }
  function relabel() { document.querySelectorAll(".moverlay > .mbox > .mcls").forEach(b => { if (b.closest("#m-mu-send,#m-mu-blend,#m-mu-import")) b.setAttribute("aria-label", tx("close")); }); Object.values(rerender).forEach(f => { try { f(); } catch (_) {} }); labelled.forEach(([el, key]) => { el.title = tipText(key); el.setAttribute("aria-label", tx(key)); }); const imp = $("mu-sp-import-lbl"); if (imp) imp.textContent = tx("importBtn"); document.querySelectorAll("[data-mu-sp-lbl]").forEach(n => { n.textContent = tx(n.dataset.muSpLbl); }); }

  function inject() {
    // Masaüstü oyunçu: Göndər + Məqam
    const pacts = document.querySelector(".pacts");
    if (pacts && !$("b-bar-send")) {
      const mk = (id, icon, tipKey, fn) => { const b = document.createElement("button"); b.className = "pbtn"; b.id = id; b.innerHTML = icon; mkTip(b, tipKey); b.addEventListener("click", fn); return b; };
      pacts.appendChild(mk("b-bar-send", ICON_SEND, "sendTip", () => openSend()));
      pacts.appendChild(mk("b-bar-moment", ICON_MOMENT, "momentTip", shareMoment));
    }
    // Mobil/planşet menyu
    const sh = $("pem-sh");
    if (sh && !$("pem-send")) {
      const mk = (id, icon, key, fn) => {
        const d = document.createElement("div"); d.className = "pem-item"; d.id = id;
        d.innerHTML = icon + `<span data-mu-sp-lbl="${key}">${esc(tx(key))}</span>`;
        d.addEventListener("click", () => { try { if (typeof closeMeatball === "function") closeMeatball(); } catch (_) {} fn(); });
        return d;
      };
      const send = mk("pem-send", ICON_SEND, "sendTip", () => openSend());
      const mom = mk("pem-moment", ICON_MOMENT, "momentTip", shareMoment);
      sh.insertAdjacentElement("afterend", mom); sh.insertAdjacentElement("afterend", send);
    }
    // Söhbət: mahnı əlavə et + Blend
    const foot = document.querySelector(".chatfoot"), input = $("msginput"), snd = $("sndbtn");
    if (foot && input && snd && !$("mu-sp-attach")) {
      const a = document.createElement("button"); a.type = "button"; a.className = "mu-sp-btn"; a.id = "mu-sp-attach"; a.innerHTML = "🎵"; mkTip(a, "sendTip");
      a.disabled = snd.disabled;
      a.addEventListener("click", () => openSend({ friendUid: S.chatTarget && S.chatTarget.uid }));
      foot.insertBefore(a, input);
      new MutationObserver(() => { a.disabled = snd.disabled; }).observe(snd, { attributes: true, attributeFilter: ["disabled"] });
    }
    const vp = $("vpbtn");
    if (vp && !$("mu-sp-blend")) {
      const b = document.createElement("button"); b.type = "button"; b.className = "ibtn"; b.id = "mu-sp-blend"; b.textContent = "🎧"; mkTip(b, "blendTip");
      b.style.display = vp.style.display === "none" ? "none" : "flex";
      b.addEventListener("click", () => openBlend(S.chatTarget));
      vp.parentNode.insertBefore(b, vp);
      new MutationObserver(() => { b.style.display = vp.style.display === "none" ? "none" : "flex"; }).observe(vp, { attributes: true, attributeFilter: ["style"] });
    }
    // Playlistlər: YouTube idxalı
    const np = $("newpl-btn");
    if (np && !$("mu-sp-import")) {
      const b = document.createElement("button"); b.type = "button"; b.className = "newpl mu-sp-imp"; b.id = "mu-sp-import"; b.style.marginTop = "8px";
      b.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/></svg><span id="mu-sp-import-lbl">${esc(tx("importBtn"))}</span>`;
      b.addEventListener("click", () => openImport());
      np.insertAdjacentElement("afterend", b);
    }
    // Axtarış xanasına YouTube pleylist linki yapışdırılanda idxal pəncərəsini aç
    ["sinp", "sinp-mobile"].forEach(id => {
      const el = $(id);
      if (!el || el.dataset.muImp) return;
      el.dataset.muImp = "1";
      const h = e => {
        const v = (el.value || "").trim();
        if (v.length < 20 || !/list=/.test(v)) return;
        if (!playlistIdFromUrl(v, true)) return;
        e.stopImmediatePropagation();
        el.value = ""; openImport(v);
      };
      el.addEventListener("input", h, true);
      el.addEventListener("keydown", e => { if (e.key === "Enter") h(e); }, true);
    });
  }
  /* ═════════ Klaviatura qısayolları (yeni funksiyalar üçün) ═════════
     F — dosta mahnı göndər · T — məqamı paylaş · D — Blend · I — YouTube idxalı · H — bəyən
     Mövcud qısayollarla (Space, K, J, L, N, P, M, S, R, Y, A, O, B, G, /, ?) toqquşmur. */
  const typing = t => t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
  document.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.defaultPrevented) return;
    if (typing(e.target)) return;
    if (document.querySelector(".moverlay.open, .mu-dlg-ov")) return;      // açıq pəncərə varsa üst-üstə pəncərə açma
    const k = String(e.key || "").toLowerCase();
    if (k === "f") { e.preventDefault(); openSend({ friendUid: S.chatTarget && S.chatTarget.uid }); }
    else if (k === "t") { e.preventDefault(); shareMoment(); }
    else if (k === "i") { e.preventDefault(); openImport(); }
    else if (k === "d") { e.preventDefault(); if (S.chatTarget) openBlend(S.chatTarget); else say(tx("blendNeedChat")); }
    else if (k === "h") {
      e.preventDefault();
      const c = curSong();
      if (!c) { say(tx("pickSong")); return; }
      if (typeof toggleLike === "function") toggleLike(normSong(c));
    }
  });
  // "?" pəncərəsinə yeni qısayolları əlavə et (plus.js-ə toxunmadan)
  const keysBody = $("m-keys-b");
  if (keysBody) {
    const row = (k, label) => `<div class="mu-key-row"><span>${esc(label)}</span><span class="mu-kbd"><span>${esc(k)}</span></span></div>`;
    const addRows = () => {
      const box = keysBody.querySelector(".mu-keys");
      if (!box || box.querySelector("[data-mu-sp-keys]")) return;
      const wrap = document.createElement("div");
      wrap.setAttribute("data-mu-sp-keys", "1");
      wrap.innerHTML = row("F", tx("kSend")) + row("T", tx("kMoment")) + row("D", tx("kBlend")) + row("I", tx("kImport")) + row("H", tx("kLike"));
      const help = [...box.querySelectorAll(".mu-key-row")].pop();          // "?" (Kömək) sətrindən əvvələ qoy
      if (help) box.insertBefore(wrap, help); else box.appendChild(wrap);
    };
    new MutationObserver(addRows).observe(keysBody, { childList: true });
    addRows();
  }
  // PWA qısayolları (ikona uzun basanda): /?do=liked · /?do=import · /?pg=social …
  function launchAction() {
    const q = new URLSearchParams(location.search), act = q.get("do"), pg = q.get("pg");
    if (!act && !pg) return;
    q.delete("do"); q.delete("pg");
    try { history.replaceState({}, document.title, location.pathname + (q.toString() ? "?" + q.toString() : "")); } catch (_) {}
    const goPage = name => { const pill = document.querySelector('.pill[data-pg="' + name + '"]'); if (pill) pill.click(); };
    setTimeout(() => {
      if (pg && /^(discover|saved|playlists|social|history)$/.test(pg)) goPage(pg);
      if (act === "import") { goPage("playlists"); openImport(); }
      else if (act === "liked") { goPage("playlists"); try { if (typeof openPL === "function" && typeof LIKED_PL !== "undefined") openPL(LIKED_PL); } catch (_) {} }
    }, 700);
  }
  launchAction();

  inject();
  document.addEventListener("click", e => { if (e.target.closest && e.target.closest("[data-l]")) setTimeout(relabel, 60); });
  window.addEventListener("mu:languagechange", relabel);

  window.MU_SOCIAL = { encodeSongMsg, parseSongMsg, blendLists, playlistIdFromUrl, shareMoment, playMoment, openSend, openBlend, openImport, createPlaylistWith };
})();