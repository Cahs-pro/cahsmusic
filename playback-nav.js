/* ═══════════════════════════════════════════════════════════
   Music Universe — playback-nav.js
   "Növbəti" düyməsinin məntiqi.

   Növbəti mahnı yalnız bu hallarda mövcuddur (əks halda düymə söndürülür və işləmir):
     • istifadəçi bir siyahıdan (playlist, Bəyənilənlər, Blend, Saxlanılanlar, Tarixçə, ortaq playlist) çalır;
     • "Növbə"də mahnı var;
     • Radio açıqdır (özü növbəti oxşar mahnını seçir);
     • istifadəçi "Əvvəlki"yə basıb geri qayıdıb (irəli getmək üçün tarixçə var).
   Tək mahnı axtarışdan / kəşfetdən çalınıbsa, rastgələ başqa mahnıya (məsələn siyahının əvvəlinə) keçmir.

   "Əvvəlki" artıq həqiqətən əvvəl dinlənilən mahnıya qayıdır (brauzerdəki geri/irəli kimi).
   Tarixçə və kontekst yalnız yaddaşdadır (səhifə yenilənəndə sıfırlanır).
   Heç bir mövcud funksiya silinmir: playSong və nextSong sarılır.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  if (typeof S === "undefined") return;

  const MAX_HIST = 100;
  const st = { back: [], fwd: [], ctx: null, intent: null };
  const lang = () => (typeof LANG === "string" && /^(az|en|ru)$/.test(LANG)) ? LANG : "az";
  const TXT = {
    az: "Növbəti mahnı yoxdur: playlistdən çal və ya növbəyə mahnı əlavə et",
    en: "No next song: play from a playlist or add songs to the queue",
    ru: "Нет следующей песни: включите плейлист или добавьте песни в очередь"
  };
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

  function refresh() {
    const b = document.getElementById("b-next");
    if (!b) return;
    const can = canNext();
    if (b.disabled === !can && b.classList.contains("mu-nav-off") === !can) return;
    b.disabled = !can;
    b.setAttribute("aria-disabled", String(!can));
    b.classList.toggle("mu-nav-off", !can);
    if (can) b.removeAttribute("title"); else b.title = TXT[lang()] || TXT.az;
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

  // nextSong sarğısı: növbə → irəli tarixçə → siyahı sırası → köhnə məntiq (radio və s.)
  if (origNext) {
    window.nextSong = function () {
      if (S.queue && S.queue.length) return origNext.apply(this, arguments);
      if (st.fwd.length) { return move(st.fwd.pop(), "fwd"); }
      const pos = !radioOn() && ctxPos();
      if (pos) {
        let k;
        if (S.shuffle && pos.len > 1) { do { k = Math.floor(Math.random() * pos.len); } while (k === pos.k); }
        else k = (pos.k + 1) % pos.len;
        return window.playSong(norm(st.ctx.songs[k]));
      }
      return origNext.apply(this, arguments);
    };
  }

  window.MU_NAV = {
    // Siyahıdan çalmağa başlananda çağırılır: növbəti/əvvəlki həmin siyahının sırası ilə gedir
    setContext(list) {
      const seen = new Set(), arr = [];
      (list || []).forEach(s => { if (s && s.videoId && !seen.has(s.videoId)) { seen.add(s.videoId); arr.push(norm(s)); } });
      st.ctx = arr.length > 1 ? { songs: arr, index: new Map(arr.map((s, i) => [s.videoId, i])) } : null;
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
    canNext, refresh,
    _state: st
  };

  const css = document.createElement("style");
  css.textContent = "#b-next.mu-nav-off,#b-next:disabled{opacity:.32;cursor:not-allowed;filter:grayscale(.4)}#b-next.mu-nav-off:hover,#b-next:disabled:hover{background:transparent;color:inherit;transform:none;box-shadow:none}";
  document.head.appendChild(css);

  setInterval(refresh, 500);                                // növbə / shuffle / radio dəyişiklikləri üçün yüngül yoxlama
  document.addEventListener("visibilitychange", refresh);
  refresh();
})();
