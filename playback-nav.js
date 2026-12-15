/* ═══════════════════════════════════════════════════════════
   Music Universe — playback-nav.js
   "Növbəti" düyməsinin məntiqi.

   Növbəti mahnı yalnız bu hallarda mövcuddur (əks halda düymə söndürülür və işləmir):
     • istifadəçi bir siyahıdan (playlist, Bəyənilənlər, Blend, Saxlanılanlar, Tarixçə, ortaq playlist) çalır;
     • "Növbə"də mahnı var;
     • Radio açıqdır (özü növbəti oxşar mahnını seçir);
     • istifadəçi "Əvvəlki"yə basıb geri qayıdıb (irəli getmək üçün tarixçə var).
   Tək mahnı axtarışdan / kəşfetdən çalınıbsa, rastgələ başqa mahnıya (məsələn siyahının əvvəlinə) keçmir.

   "Əvvəlki" (#b-prev) və "Oynat / Dayandır" (#b-play) düymələri mahnı seçilməyibsə (S.list[S.idx] yoxdur)
   "Növbəti" ilə eyni mexanizmlə söndürülür: disabled + aria-disabled + solğun görünüş + izah edən title.
   Klik, qısayollar (Space, K, P) və MediaSession (play, pause, previoustrack, nexttrack) heç nə etmir.
   Mahnı seçiləndə (S.idx təyin olunan anda) düymələr dərhal aktivləşir.

   "Əvvəlki" artıq həqiqətən əvvəl dinlənilən mahnıya qayıdır (brauzerdəki geri/irəli kimi).
   Tarixçə və kontekst yalnız yaddaşdadır (səhifə yenilənəndə sıfırlanır).
   Heç bir mövcud funksiya silinmir: playSong və nextSong sarılır.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  if (typeof S === "undefined") return;

  const MAX_HIST = 100;
  const st = { back: [], fwd: [], ctx: null, intent: null, ctxAt: 0, keepCtx: false };
  const lang = () => (typeof LANG === "string" && /^(az|en|ru)$/.test(LANG)) ? LANG : "az";
  const TXT = {
    az: {
      next: "Növbəti mahnı yoxdur: playlistdən çal və ya növbəyə mahnı əlavə et",
      prev: "Əvvəlki mahnı yoxdur: əvvəlcə mahnı seç",
      play: "Əvvəlcə mahnı seç"
    },
    en: {
      next: "No next song: play from a playlist or add songs to the queue",
      prev: "No previous song: pick a song first",
      play: "Pick a song first"
    },
    ru: {
      next: "Нет следующей песни: включите плейлист или добавьте песни в очередь",
      prev: "Нет предыдущей песни: сначала выберите песню",
      play: "Сначала выберите песню"
    }
  };
  const tt = k => (TXT[lang()] || TXT.az)[k] || TXT.az[k] || "";
  const cur = () => (S.list && S.list[S.idx]) || null;
  const thumb = id => "https://img.youtube.com/vi/" + id + "/mqdefault.jpg";
  const norm = s => ({ videoId: s.videoId, title: s.title || "", artist: s.artist || "", thumb: s.thumb || thumb(s.videoId) });
  const radioOn = () => { try { return localStorage.getItem("mu_radio") === "1"; } catch (_) { return false; } };
  const pushCapped = (arr, s) => { arr.push(norm(s)); if (arr.length > MAX_HIST) arr.shift(); };

  const origPlay = typeof window.playSong === "function" ? window.playSong : null;
  const origNext = typeof window.nextSong === "function" ? window.nextSong : null;
  if (!origPlay) return;

  // Cari mahnı kontekstdədirsə (və kontekstdə 2+ mahnı varsa) {k, len} qaytarır
  function ctxPos() {
    const c = cur();
    if (!st.ctx || !c) return null;
    const k = st.ctx.index.get(c.videoId);
    return k == null ? null : { k, len: st.ctx.songs.length };
  }

  function canNext() {
    if (!cur()) return false;                              // heç nə çalmır
    if (S.queue && S.queue.length) return true;           // növbə
    if (radioOn()) return true;                            // radio
    if (st.fwd.length) return true;                        // geri qayıdıb → irəli yer var
    return !!ctxPos();                                     // siyahıdan çalır
  }

  const canPlay = () => !!cur();                           // mahnı seçilməyibsə oynat/dayandır işləmir
  const canPrev = () => !!cur();                           // mahnı seçilməyibsə əvvəlki işləmir

  // Düyməni "Növbəti" ilə eyni qaydada aç/bağla (disabled + aria-disabled + class + title)
  function setBtn(id, can, key) {
    const b = document.getElementById(id);
    if (!b) return;
    b.disabled = !can;
    b.setAttribute("aria-disabled", String(!can));
    b.classList.toggle("mu-nav-off", !can);
    if (can) { if (b.hasAttribute("title")) b.removeAttribute("title"); }
    else { const t = tt(key); if (b.title !== t) b.title = t; }
  }

  function refresh() {
    setBtn("b-next", canNext(), "next");
    setBtn("b-prev", canPrev(), "prev");
    setBtn("b-play", canPlay(), "play");
  }

  function move(song, type) {                              // type: "back" | "fwd" — tarixçə daxilində hərəkət
    st.intent = { type, from: cur(), at: Date.now() };
    return window.playSong(norm(song));
  }

  function restart() {
    try {
      if (S.offAudio) { S.offAudio.currentTime = 0; return; }
      if (S.streamAudio) { S.streamAudio.currentTime = 0; return; }
      if (S.ytp && S.ytp.seekTo) { S.ytp.seekTo(0, true); try { S.ytp.playVideo(); } catch (_) {} }
    } catch (_) {}
  }

  // playSong sarğısı: tarixçəni qeyd edir
  window.playSong = function (song) {
    const c = cur();
    const it = st.intent && Date.now() - st.intent.at < 1500 ? st.intent : null;
    st.intent = null;
    // Mahnı siyahıdan (setContext ilə) və ya "irəli/geri" ilə açılmayıbsa (axtarış, kart, radio, link …) köhnə siyahı konteksti
    // silinir: əks halda "Növbəti" bu mahnının yox, əvvəl çalınmış siyahının qonşusunu açardı.
    const keep = st.keepCtx || it || (st.ctxAt && Date.now() - st.ctxAt < 3000);
    st.keepCtx = false;
    if (!keep) st.ctx = null;
    if (song && song.videoId && (!c || c.videoId !== song.videoId)) {
      if (it && it.type === "back") { if (it.from) pushCapped(st.fwd, it.from); }
      else if (it && it.type === "fwd") { if (it.from) pushCapped(st.back, it.from); }
      else { if (c) pushCapped(st.back, c); st.fwd.length = 0; }      // yeni seçim → irəli tarixçə silinir
    }
    const r = origPlay.apply(this, arguments);
    refresh();                                              // S.idx playSong-un sinxron hissəsində təyin olunur → düymə dərhal yenilənir
    setTimeout(refresh, 0); setTimeout(refresh, 500);
    return r;
  };

  // nextSong sarğısı: növbə → irəli tarixçə → radio (extras.js) → siyahı sırası.
  // Heç biri yoxdursa HEÇ NƏ ETMİR: əvvəllər burada köhnə məntiqə (S.list-in sıra ilə növbəti mahnısı, sonda isə
  // siyahının ƏVVƏLİ — "Shape of You") qayıdılırdı və axtarışdan seçilmiş tək mahnıdan sonra o açılırdı.
  if (origNext) {
    window.nextSong = function () {
      if (S.queue && S.queue.length) { st.keepCtx = true; return origNext.apply(this, arguments); }
      if (st.fwd.length) { return move(st.fwd.pop(), "fwd"); }
      if (radioOn()) return origNext.apply(this, arguments);   // radio: extras.js əlaqəli mahnı seçir
      const pos = ctxPos();
      if (pos) {
        let k;
        if (S.shuffle && pos.len > 1) { do { k = Math.floor(Math.random() * pos.len); } while (k === pos.k); }
        else k = (pos.k + 1) % pos.len;
        st.keepCtx = true;
        return window.playSong(norm(st.ctx.songs[k]));
      }
      return undefined;
    };
  }

  window.MU_NAV = {
    // Siyahıdan çalmağa başlananda çağırılır: növbəti/əvvəlki həmin siyahının sırası ilə gedir
    setContext(list) {
      const seen = new Set(), arr = [];
      (list || []).forEach(s => { if (s && s.videoId && !seen.has(s.videoId)) { seen.add(s.videoId); arr.push(norm(s)); } });
      st.ctx = arr.length > 1 ? { songs: arr, index: new Map(arr.map((s, i) => [s.videoId, i])) } : null;
      st.ctxAt = Date.now();
      refresh();
    },
    // "Əvvəlki": true = bu modul özü idarə etdi
    prev() {
      const c = cur();
      if (!c) return false;
      if (st.back.length) { move(st.back.pop(), "back"); return true; }
      const pos = !radioOn() && ctxPos();
      if (pos) { move(st.ctx.songs[(pos.k - 1 + pos.len) % pos.len], "back"); return true; }
      restart();                                           // geri getməyə yer yoxdur: mahnı başdan çalınır
      return true;
    },
    canNext, canPrev, canPlay, refresh,
    _state: st
  };

  const css = document.createElement("style");
  css.textContent = "#b-next.mu-nav-off,#b-next:disabled,#b-prev.mu-nav-off,#b-prev:disabled{opacity:.32;cursor:not-allowed;filter:grayscale(.4)}" +
    "#b-next.mu-nav-off:hover,#b-next:disabled:hover,#b-prev.mu-nav-off:hover,#b-prev:disabled:hover{background:transparent;color:inherit;transform:none;box-shadow:none}" +
    "#b-play.mu-nav-off,#b-play:disabled{opacity:.38;cursor:not-allowed;filter:grayscale(.55)}" +
    "#b-play.mu-nav-off:hover,#b-play:disabled:hover{background:var(--g);transform:none;box-shadow:none}";
  document.head.appendChild(css);

  // MediaSession (kilid ekranı / bildiriş düymələri): mahnı seçilməyibsə play, pause, previoustrack heç nə etmir
  try {
    const ms = navigator.mediaSession;
    if (ms && typeof ms.setActionHandler === "function" && !ms.__muNavGuard) {
      const orig = ms.setActionHandler.bind(ms);
      const guards = { play: canPlay, pause: canPlay, previoustrack: canPrev, nexttrack: canNext };
      ms.setActionHandler = function (action, handler) {
        const ok = guards[action];
        if (ok && typeof handler === "function") return orig(action, function () { if (!ok()) return; return handler.apply(this, arguments); });
        return orig(action, handler);
      };
      ms.__muNavGuard = true;
    }
  } catch (_) {}

  // S.idx təyin olunan anda (playSong-un sinxron hissəsi) düymələr dərhal yenilənsin — 500 ms gözləmədən
  try {
    let _idx = S.idx;
    Object.defineProperty(S, "idx", {
      configurable: true, enumerable: true,
      get() { return _idx; },
      set(v) { _idx = v; refresh(); }
    });
  } catch (_) {}

  window.addEventListener("mu:languagechange", refresh);   // title mətnləri dərhal yeni dildə olsun
  setInterval(refresh, 500);                                // növbə / shuffle / radio dəyişiklikləri üçün yüngül yoxlama
  document.addEventListener("visibilitychange", refresh);
  refresh();
})();
