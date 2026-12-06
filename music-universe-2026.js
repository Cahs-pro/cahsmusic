/* ═══════════════════════════════════════════════════════════════
   MUSIC UNIVERSE 2026 — Search, Discover, Holiday Events & Wrapped
   Vanilla JS add-on. Keeps the existing player, Firebase and Dexie DBs.
═══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  try { if (typeof S === "undefined" || typeof ldb === "undefined" || !document.getElementById("page-discover")) return; }
  catch (_) { return; }

  const $ = id => document.getElementById(id);
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const VID = /^[A-Za-z0-9_-]{11}$/;
  const t = {
    az: {
      search: "Mahnı, ifaçı və ya janr axtar…", categorySearch: "Bu kateqoriyada axtar…", filterEmpty: "Yüklənmiş nəticələrdə uyğun mahnı tapılmadı.", loadMore: "Daha çox yüklə", searching: "YouTube-da musiqi axtarılır…", searchFail: "Axtarış hazırda mümkün deyil. İnterneti və API sazlamalarını yoxlayın.", noResults: "Uyğun musiqi nəticəsi tapılmadı.", apiHint: "Daha geniş və səhifələnən axtarış üçün Vercel-də YT_API_KEY əlavə edin.",
      discover: "Musiqi kəşf et", discoverSub: "Janr seç və yeni mahnılar tap", popular: "Populyar mahnılar", popSub: "YouTube axtarış nəticələri; rəsmi qlobal chart deyil", genres: ["Populyar", "Pop", "Rap və Hip-Hop", "Rock", "Electronic və EDM", "R&B və Soul", "Klassik", "Lo-Fi və Chill", "Türk musiqiləri", "Azərbaycan musiqiləri"],
      holiday: "Holiday Experience 2026/2027", holidaySub: "Yeni il musiqisi, kolleksiyalar və geri sayım", countdown: "2027-yə qalan", holidayPlaylist: "New Year Playlist", dailySong: "Günün mahnısı", holidayPicks: "Bayram tövsiyələri", themeOn: "Bayram temasını aktiv et", themeOff: "Bayram temasını söndür", makePlaylist: "Playlist yarat", seasonalLoading: "Bayram mahnıları axtarılır…", seasonalEmpty: "Uyğun bayram mahnısı tapılmadı.", seasonalExpired: "Yeni il tədbiri başa çatıb.",
      wrapped: "Music Wrapped 2026", wrappedSub: "2026-cı ildəki dinləmə tarixçənin vizual xülasəsi", openWrapped: "Xülasəyə bax", noWrapped: "2026-cı il üçün saxlanılmış dinləmə qeydi tapılmadı.", wrappedLoading: "2026 statistikası hesablanır…", plays: "Dinləmə", duration: "Ölçülmüş müddət", topSong: "Ən çox dinlənilən mahnı", topArtist: "Ən çox dinlənilən ifaçı", top5: "Top 5 mahnı", activeDay: "Ən aktiv gün", activeHour: "Ən aktiv saat", monthly: "Aylar üzrə dinləmə", unknown: "Məlumat yoxdur", minutes: "dəq.", hours: "saat", story: "Hekayə", previous: "Əvvəlki", next: "Növbəti", downloadPNG: "PNG endir", share: "Paylaş", downloadAll: "Bütün slaydları endir", downloadStory: "Bütün xülasəni bir PNG-də", close: "Bağla", slide: "Slayd", note: "Qeyd: tarixçə yalnız cihazda mövcud olan 2026 hadisələrini əhatə edir. Köhnə və ya silinmiş qeydlər bərpa edilmir. Müddət yalnız tətbiqin ölçə bildiyi real aktiv pleyer vaxtıdır.", noDuration: "Dinləmə müddəti əvvəlki tarixçədə saxlanılmayıb", noArtist: "İfaçı məlumatı yoxdur", noSong: "Mahnı məlumatı yoxdur", noMore: "Əlavə səhifə yoxdur. API açarı olmadan YouTube axtarış nəticələri məhduddur.", cache: "Keşdən göstərilir", updated: "Yenilənib", addLike: "Sevimlilərə əlavə et", added: "Playlist yaradıldı", searchHistory: "Son axtarışlar", clear: "Təmizlə"
    },
    en: {
      search: "Search songs, artists or genres…", categorySearch: "Search this category…", filterEmpty: "No matching song in the loaded results.", loadMore: "Load more", searching: "Searching music on YouTube…", searchFail: "Search is unavailable. Check your connection and API settings.", noResults: "No matching music results found.", apiHint: "Add YT_API_KEY to Vercel for broader, paginated official search.",
      discover: "Discover music", discoverSub: "Choose a genre and find something new", popular: "Popular songs", popSub: "YouTube search results; not an official chart or verified popularity ranking", genres: ["Popular", "Pop", "Rap & Hip-Hop", "Rock", "Electronic & EDM", "R&B & Soul", "Classical", "Lo-Fi & Chill", "Turkish music", "Azerbaijani music"],
      holiday: "Holiday Experience 2026/2027", holidaySub: "New Year music, collections and a countdown", countdown: "Until 2027", holidayPlaylist: "New Year Playlist", dailySong: "Song of the day", holidayPicks: "Holiday picks", themeOn: "Enable holiday theme", themeOff: "Disable holiday theme", makePlaylist: "Create playlist", seasonalLoading: "Searching holiday music…", seasonalEmpty: "No suitable holiday tracks found.",
      wrapped: "Music Wrapped 2026", wrappedSub: "A visual recap of your listening history in 2026", openWrapped: "View recap", noWrapped: "No saved listening events were found for 2026.", wrappedLoading: "Calculating your 2026 stats…", plays: "Plays", duration: "Measured listening time", topSong: "Most-played song", topArtist: "Top artist", top5: "Top 5 songs", activeDay: "Most active day", activeHour: "Most active hour", monthly: "Monthly listening", unknown: "Not available", minutes: "min", hours: "hours", story: "Story", previous: "Previous", next: "Next", downloadPNG: "Download PNG", share: "Share", downloadAll: "Download all slides", downloadStory: "Export full recap as one PNG", close: "Close", slide: "Slide", note: "Note: this recap includes only 2026 events still available on this device. Deleted or older missing records cannot be recovered. Listening time measures actual active player time tracked by this app.", noDuration: "Listening time was not stored in older history", noArtist: "Artist information unavailable", noSong: "Song information unavailable", noMore: "No further page. YouTube results are limited without an API key.", cache: "Showing cached results", updated: "Updated", addLike: "Add to favourites", added: "Playlist created", searchHistory: "Recent searches", clear: "Clear"
    },
    ru: {
      search: "Поиск песен, исполнителей или жанров…", categorySearch: "Поиск в этой категории…", filterEmpty: "В загруженных результатах совпадений нет.", loadMore: "Загрузить ещё", searching: "Ищем музыку на YouTube…", searchFail: "Поиск недоступен. Проверьте интернет и настройки API.", noResults: "Подходящая музыка не найдена.", apiHint: "Добавьте YT_API_KEY в Vercel для расширенного поиска с пагинацией.",
      discover: "Откройте музыку", discoverSub: "Выберите жанр и найдите что-то новое", popular: "Популярные песни", popSub: "Результаты поиска YouTube; не официальный чарт и не проверенный рейтинг популярности", genres: ["Популярное", "Поп", "Рэп и хип-хоп", "Рок", "Электроника и EDM", "R&B и соул", "Классика", "Lo-Fi и Chill", "Турецкая музыка", "Азербайджанская музыка"],
      holiday: "Holiday Experience 2026/2027", holidaySub: "Новогодняя музыка, подборки и обратный отсчёт", countdown: "До 2027 года", holidayPlaylist: "New Year Playlist", dailySong: "Песня дня", holidayPicks: "Праздничные рекомендации", themeOn: "Включить праздничную тему", themeOff: "Выключить праздничную тему", makePlaylist: "Создать плейлист", seasonalLoading: "Ищем праздничную музыку…", seasonalEmpty: "Подходящие праздничные треки не найдены.",
      wrapped: "Music Wrapped 2026", wrappedSub: "Визуальный обзор вашей истории прослушивания за 2026 год", openWrapped: "Открыть обзор", noWrapped: "Сохранённые прослушивания за 2026 год не найдены.", wrappedLoading: "Считаем статистику за 2026 год…", plays: "Прослушивания", duration: "Измеренное время", topSong: "Самая прослушиваемая песня", topArtist: "Топ исполнитель", top5: "Топ-5 песен", activeDay: "Самый активный день", activeHour: "Самый активный час", monthly: "По месяцам", unknown: "Нет данных", minutes: "мин", hours: "часов", story: "История", previous: "Назад", next: "Далее", downloadPNG: "Скачать PNG", share: "Поделиться", downloadAll: "Скачать все слайды", downloadStory: "Весь обзор одним PNG", close: "Закрыть", slide: "Слайд", note: "Примечание: обзор включает только сохранившиеся на этом устройстве события 2026 года. Удалённые или отсутствующие записи восстановить нельзя. Время прослушивания измеряет только активное время плеера, отслеживаемое приложением.", noDuration: "В старой истории время прослушивания не сохранялось", noArtist: "Нет данных об исполнителе", noSong: "Нет данных о песне", noMore: "Других страниц нет. Без API-ключа результаты YouTube ограничены.", cache: "Показаны сохранённые результаты", updated: "Обновлено", addLike: "В избранное", added: "Плейлист создан", searchHistory: "Недавние запросы", clear: "Очистить"
    }
  };
  const lang = () => { try { return (typeof LANG !== "undefined" && TBL[LANG]) ? LANG : (localStorage.getItem("mu_lang") || "az"); } catch (_) { return "az"; } };
  const TBL = t;
  const L = k => (TBL[lang()] || TBL.az)[k] ?? TBL.az[k] ?? k;
  const fmt = n => new Intl.NumberFormat(lang() === "ru" ? "ru-RU" : lang() === "en" ? "en-US" : "az-AZ").format(Math.max(0, Number(n) || 0));

  const db = typeof Dexie !== "undefined" ? new Dexie("MU2026") : null;
  if (db) db.version(1).stores({ cache: "&key, updatedAt", events: "++id, ts, videoId" });
  const reportDb = typeof Dexie !== "undefined" ? new Dexie("MUreport") : null;
  if (reportDb) reportDb.version(1).stores({ events: "++id, ts, videoId" });

  const style = document.createElement("style");
  style.id = "mu-2026-css";
  style.textContent = `
  .mu26-wrap{display:grid;gap:16px;margin:0 0 26px}
  .mu26-card{border:1px solid var(--bd2);background:linear-gradient(135deg,var(--c2),var(--c1));border-radius:20px;padding:18px;position:relative;overflow:hidden;box-shadow:0 10px 28px rgba(0,0,0,.10)}
  .mu26-card h2,.mu26-card h3{font-family:var(--fh);margin:0;color:var(--tx);letter-spacing:-.025em}
  .mu26-card p{color:var(--t2);font-size:.78rem;line-height:1.55;margin:7px 0 0}
  .mu26-kicker{font-size:.65rem;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:var(--g);margin-bottom:7px}
  .mu26-holiday{background:radial-gradient(circle at 85% 12%,rgba(232,197,112,.23),transparent 36%),linear-gradient(120deg,#171c2b,#27233b 55%,#4a2e38);border-color:rgba(226,193,125,.34);color:#fff}
  .mu26-holiday h2,.mu26-holiday h3{color:#fff}.mu26-holiday p{color:#e0d9d5}
  .mu26-holiday .mu26-kicker{color:#ead29b}
  .mu26-countdown{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 15px}
  .mu26-countdown span{min-width:55px;padding:8px 10px;border:1px solid rgba(255,255,255,.17);border-radius:12px;background:rgba(255,255,255,.07);text-align:center;font-size:1.05rem;font-weight:800;font-variant-numeric:tabular-nums;color:#fff}
  .mu26-countdown small{display:block;color:#d5c7b5;font-size:.55rem;font-weight:600;text-transform:uppercase;margin-top:1px}
  .mu26-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
  .mu26-event-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-top:14px}
  .mu26-event{min-height:112px;border:1px solid rgba(255,255,255,.18);border-radius:14px;padding:12px;text-align:left;background:rgba(255,255,255,.075);color:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:flex-start;gap:6px;transition:background .18s,transform .18s}
  .mu26-event:hover{background:rgba(255,255,255,.14);transform:translateY(-2px)}.mu26-event span{font-size:1.1rem}.mu26-event b{font:700 .75rem var(--fh)}.mu26-event small{font-size:.62rem;line-height:1.4;color:#d6cabe}
  .mu26-btn{border:1px solid var(--bd2);border-radius:10px;padding:9px 13px;background:var(--c3);color:var(--tx);font:700 .72rem var(--fb);cursor:pointer;transition:transform .18s,background .18s}
  .mu26-btn:hover{transform:translateY(-1px);background:var(--gd)}
  .mu26-btn.primary{background:var(--g);border-color:var(--g);color:#07110a}
  .mu26-holiday .mu26-btn{background:rgba(255,255,255,.10);color:#fff;border-color:rgba(255,255,255,.2)}
  .mu26-holiday .mu26-btn.primary{background:#e9ce91;color:#25202a;border-color:#e9ce91}
  .mu26-wrapped{background:radial-gradient(circle at 100% 0,rgba(134,92,232,.28),transparent 42%),linear-gradient(125deg,#171e36,#28234c 58%,#3a2456);border-color:rgba(158,136,255,.27);color:#fff}
  .mu26-wrapped h2{color:#fff}.mu26-wrapped p{color:#d6d2e9}.mu26-wrapped .mu26-kicker{color:#c1b3ff}
  .mu26-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:12px 0 18px}
  .mu26-genre{min-height:105px;text-align:left;padding:13px;border:1px solid var(--bd2);border-radius:15px;background:var(--c2);color:var(--tx);cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;transition:transform .2s,border-color .2s;position:relative;overflow:hidden}
  .mu26-genre:hover{transform:translateY(-3px);border-color:var(--g)}
  .mu26-genre b{font:700 .78rem var(--fh);position:relative;z-index:1}.mu26-genre small{font-size:.61rem;color:var(--t2);position:relative;z-index:1}
  .mu26-genre:after{content:"";position:absolute;width:74px;height:74px;border-radius:50%;right:-20px;top:-20px;background:var(--mu-accent,rgba(30,215,96,.12));filter:blur(2px)}
  .mu26-results{margin:6px 0 22px}.mu26-filter{width:100%;max-width:420px;padding:10px 12px;border:1px solid var(--bd2);border-radius:11px;background:var(--c2);color:var(--tx);font:600 .75rem var(--fb);outline:none}.mu26-filter:focus{border-color:var(--g)}.mu26-results-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:12px 0}.mu26-results-head h3{font:700 .95rem var(--fh);margin:0}.mu26-status{font-size:.72rem;color:var(--t2);padding:10px 2px}.mu26-more{display:block;margin:14px auto 0}
  .sbox,.msbox{position:relative}.mu26-suggest{position:absolute;z-index:5000;left:0;right:0;top:calc(100% + 6px);padding:7px;border:1px solid var(--bd2);border-radius:12px;background:var(--c1);box-shadow:0 12px 34px rgba(0,0,0,.24);max-height:270px;overflow:auto}
  .mu26-suggest button{display:block;width:100%;text-align:left;padding:9px 10px;background:transparent;border:0;border-radius:8px;color:var(--tx);font:600 .74rem var(--fb);cursor:pointer}.mu26-suggest button:hover{background:var(--c3)}
  .mu26-suggest .muted{color:var(--t3);font-size:.62rem;padding:6px 9px}
  .mu26-modal{position:fixed;inset:0;z-index:10020;background:rgba(4,6,12,.88);backdrop-filter:blur(12px);display:none;align-items:center;justify-content:center;padding:16px}
  .mu26-modal.open{display:flex}
  .mu26-dialog{width:min(100%,740px);max-height:94dvh;overflow:auto;background:var(--c1);border:1px solid var(--bd2);border-radius:20px;padding:14px;box-shadow:0 24px 80px rgba(0,0,0,.45)}
  .mu26-dialog-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}.mu26-dialog-head strong{font:800 .9rem var(--fh);color:var(--tx)}
  .mu26-story-wrap{display:flex;justify-content:center;align-items:center;min-height:220px}
  .mu26-story{width:min(100%,390px);aspect-ratio:9/16;border-radius:18px;overflow:hidden;padding:27px 23px;display:flex;flex-direction:column;justify-content:space-between;color:white;background:radial-gradient(circle at 100% 10%,rgba(238,207,137,.35),transparent 35%),linear-gradient(145deg,#171d35,#322557 60%,#793a62);box-shadow:0 12px 40px rgba(0,0,0,.25);position:relative}
  .mu26-story:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 45%,rgba(0,0,0,.23));pointer-events:none}
  .mu26-story>*{position:relative}.mu26-story-logo{font:800 .62rem var(--fh);letter-spacing:.19em;color:#e8d59e}.mu26-story-kicker{font:700 .65rem var(--fb);letter-spacing:.18em;text-transform:uppercase;color:#cfc3ff;margin-top:22px}
  .mu26-story-title{font:800 clamp(1.7rem,7vw,2.65rem)/1.04 var(--fh);letter-spacing:-.05em;margin:12px 0;overflow-wrap:anywhere}.mu26-story-metric{font:800 clamp(2.7rem,12vw,4.6rem)/.95 var(--fh);letter-spacing:-.06em;margin:13px 0}.mu26-story-copy{font:.83rem/1.5 var(--fb);color:rgba(255,255,255,.82)}
  .mu26-story-track{display:flex;align-items:center;gap:12px;margin-top:20px}.mu26-story-track img{width:76px;height:76px;object-fit:cover;border-radius:12px;background:rgba(255,255,255,.1)}.mu26-story-track b{display:block;font:700 .9rem var(--fh);line-height:1.3}.mu26-story-track small{display:block;color:#d6cbe9;font-size:.72rem;margin-top:4px}
  .mu26-story-list{display:grid;gap:13px;margin-top:20px}.mu26-story-list div{display:flex;gap:10px;align-items:center;font-size:.79rem}.mu26-story-list em{font-style:normal;color:#dfc78e;font-weight:800;min-width:20px}.mu26-story-bar{height:7px;border-radius:9px;background:rgba(255,255,255,.16);overflow:hidden;margin-top:5px}.mu26-story-bar i{height:100%;display:block;border-radius:9px;background:linear-gradient(90deg,#d9bc7d,#c2a8ff)}
  .mu26-story-footer{font-size:.6rem;color:rgba(255,255,255,.67);letter-spacing:.08em}
  .mu26-story-controls{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:14px}.mu26-story-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
  .mu26-note{font-size:.65rem;line-height:1.5;color:var(--t3);margin:12px 2px 0}
  .mu26-snow{position:fixed;inset:0;z-index:9990;pointer-events:none;overflow:hidden}.mu26-flake{position:absolute;top:-24px;color:rgba(255,255,255,.76);font-size:10px;animation:mu26-fall linear infinite;text-shadow:0 0 8px rgba(255,255,255,.6)}
  @keyframes mu26-fall{to{transform:translate3d(40px,110vh,0) rotate(240deg)}}
  body.mu-holiday{--g:#e6c77f;--gd:rgba(230,199,127,.13)}
  body.mu-holiday .hero{border-color:rgba(230,199,127,.26)}
  @media(max-width:900px){.mu26-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
  @media(max-width:560px){.mu26-event-grid{grid-template-columns:1fr}.mu26-event{min-height:78px}.mu26-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.mu26-genre{min-height:90px;padding:11px}.mu26-card{padding:15px;border-radius:17px}.mu26-modal{padding:7px}.mu26-dialog{padding:10px;border-radius:16px;max-height:96dvh}.mu26-story{width:min(100%,340px);padding:23px 19px}.mu26-story-controls{flex-wrap:wrap}}
  @media(prefers-reduced-motion:reduce){.mu26-genre,.mu26-btn{transition:none!important}.mu26-flake{display:none!important}}
  `;
  document.head.appendChild(style);

  const discover = $("page-discover");
  const hero = discover.querySelector(".hero");
  const home = document.createElement("section");
  home.id = "mu26-home";
  home.className = "mu26-wrap";
  if (hero) hero.insertAdjacentElement("afterend", home);
  const icons = ["✦", "♫", "🎤", "🎸", "⚡", "♡", "🎻", "☁", "🌙", "🇦🇿"];
  const accents = ["rgba(231,193,114,.23)","rgba(234,115,170,.2)","rgba(176,115,235,.22)","rgba(235,119,90,.2)","rgba(84,191,220,.2)","rgba(236,114,153,.2)","rgba(204,179,120,.2)","rgba(98,165,202,.2)","rgba(225,144,75,.2)","rgba(65,168,135,.22)"];
  function renderHome() {
    const active = Date.now() >= new Date(2026, 11, 1).getTime() && Date.now() < new Date(2027, 0, 1).getTime();
    home.innerHTML = `
      ${active ? `<section class="mu26-card mu26-holiday mu26-season" aria-label="${esc(L("holiday"))}">
        <div class="mu26-kicker">✦ MUSIC UNIVERSE EVENT · 2026/2027</div><h2>${esc(L("holiday"))}</h2><p>${esc(L("holidaySub"))}</p>
        <div class="mu26-countdown" id="mu26-countdown" aria-live="polite"></div>
        <div class="mu26-event-grid">
          <button class="mu26-event" data-mu-action="holiday-playlist"><span>🎄</span><b>${esc(L("holidayPlaylist"))}</b><small>${lang()==="en"?"Save a seasonal collection":lang()==="ru"?"Сохранить праздничную подборку":"Mövsümi kolleksiyanı saxla"}</small></button>
          <button class="mu26-event" data-mu-action="daily-song"><span>✨</span><b>${esc(L("dailySong"))}</b><small>${lang()==="en"?"Play today's selected track":lang()==="ru"?"Включить выбранную песню дня":"Bu günün seçilmiş mahnısını dinlə"}</small></button>
          <button class="mu26-event" data-mu-action="holiday-picks"><span>🎁</span><b>${esc(L("holidayPicks"))}</b><small>${lang()==="en"?"Discover festive tracks":lang()==="ru"?"Найти праздничные песни":"Bayram mahnılarını kəşf et"}</small></button>
        </div>
        <div class="mu26-actions"><button class="mu26-btn" data-mu-action="holiday-theme">${esc(document.body.classList.contains("mu-holiday") ? L("themeOff") : L("themeOn"))}</button></div>
      </section>` : ""}
      <section class="mu26-card mu26-wrapped"><div class="mu26-kicker">✦ YOUR YEAR IN MUSIC</div><h2>${esc(L("wrapped"))}</h2><p>${esc(L("wrappedSub"))}</p><div class="mu26-actions"><button class="mu26-btn primary" data-mu-action="wrapped">${esc(L("openWrapped"))} →</button></div></section>
      <div class="mu26-section-head"><div class="sh"><span class="dot"></span><span>${esc(L("discover"))}</span></div><p style="font-size:.72rem;color:var(--t2);margin:-5px 0 7px">${esc(L("discoverSub"))}</p></div>
      <div class="mu26-grid" id="mu26-categories"></div>
      <div class="mu26-results" id="mu26-results" style="display:none"><div class="mu26-results-head"><h3 id="mu26-results-title"></h3><div style="display:flex;align-items:center;gap:8px"><span id="mu26-results-extra" class="mu26-status"></span><button id="mu26-refresh" class="mu26-btn" type="button">↻</button></div></div><input id="mu26-category-search" class="mu26-filter" type="search" autocomplete="off"/><div id="mu26-filter-status" class="mu26-status" aria-live="polite"></div><div id="mu26-results-grid" class="grid"></div><div id="mu26-results-status" class="mu26-status" aria-live="polite"></div><div id="mu26-sentinel" style="height:1px"></div><button id="mu26-more" class="mu26-btn mu26-more" type="button" style="display:none">Daha çox yüklə</button></div>
    `;
    const categoryBox = $("mu26-categories");
    categories.forEach((cat, i) => {
      const b = document.createElement("button"); b.className = "mu26-genre"; b.style.setProperty("--mu-accent", accents[i]);
      const hint = i === 0 ? L("popSub") : (cat.hint[lang()] || cat.hint.az);
      b.innerHTML = `<span style="font-size:1.15rem">${icons[i]}</span><b>${esc(L("genres")[i])}</b><small>${esc(hint)}</small>`;
      b.addEventListener("click", () => loadCategory(cat)); categoryBox.appendChild(b);
    });
  }
  const categories = [
    { key:"popular", q:"popular songs 2026 official music video", order:"viewCount", region:"US", hint:{az:"YouTube axtarışı",en:"YouTube search results",ru:"Результаты поиска YouTube"} },
    { key:"pop", q:"pop music official audio", region:"US", hint:{az:"Pop hitləri",en:"Pop hits",ru:"Поп-хиты"} },
    { key:"rap", q:"rap hip hop official audio", region:"US", hint:{az:"Hip-Hop",en:"Hip-Hop",ru:"Хип-хоп"} },
    { key:"rock", q:"rock music official audio", region:"US", hint:{az:"Rock",en:"Rock",ru:"Рок"} },
    { key:"edm", q:"electronic dance EDM official music", region:"US", hint:{az:"EDM",en:"EDM",ru:"Электронная музыка"} },
    { key:"rnb", q:"R&B soul official audio", region:"US", hint:{az:"R&B / Soul",en:"R&B / Soul",ru:"R&B / соул"} },
    { key:"classical", q:"classical music full recording", region:"US", hint:{az:"Klassik ifalar",en:"Classical recordings",ru:"Классические записи"} },
    { key:"lofi", q:"lofi chill beats music", region:"US", hint:{az:"Sakit musiqi",en:"Chill beats",ru:"Спокойная музыка"} },
    { key:"turkish", q:"Türkçe pop şarkılar resmi video", region:"TR", hint:{az:"Türkiyə",en:"Türkiye",ru:"Турция"} },
    { key:"azerbaijani", q:"Azərbaycan mahnıları rəsmi musiqi", region:"AZ", hint:{az:"Azərbaycan",en:"Azerbaijan",ru:"Азербайджан"} }
  ];
  renderHome();

  // ── Local cache and API access ──
  const cacheTTL = 6 * 60 * 60 * 1000;
  async function storeSearchCache(row) {
    if (!db) return;
    await db.cache.put(row).catch(() => {});
    const count = await db.cache.count().catch(() => 0);
    if (count > 200) {
      const oldKeys = await db.cache.orderBy("updatedAt").limit(count - 200).primaryKeys().catch(() => []);
      if (oldKeys.length) await db.cache.bulkDelete(oldKeys).catch(() => {});
    }
  }
  async function cachedSearch(q, region, order, pageToken, signal) {
    const key = [q.toLowerCase(), region, order, pageToken || "first"].join("|");
    const cached = db ? await db.cache.get(key).catch(() => null) : null;
    if (cached && Date.now() - cached.updatedAt < cacheTTL) {
      return { ...cached.data, fromCache: true, _cacheUpdatedAt: cached.updatedAt };
    }
    if (!navigator.onLine) {
      if (cached) return { ...cached.data, fromCache: true, _cacheUpdatedAt: cached.updatedAt };
      throw new Error("offline");
    }
    const params = new URLSearchParams({ q, region: region || "AZ", order: order || "relevance" });
    if (pageToken) params.set("pageToken", pageToken);
    const r = await fetch("/api/search?" + params.toString(), {
      headers: { Accept: "application/json" },
      ...(signal ? { signal } : {})
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.detail || j.error || "search failed");
    const updatedAt = Date.now();
    j._cacheUpdatedAt = updatedAt;
    if (db) await storeSearchCache({ key, updatedAt, data: j });
    return j;
  }

  let activeResults = null;
  let searchAbort = null;
  function normalizeSong(x) {
    if (!x || !VID.test(String(x.videoId || ""))) return null;
    return { videoId: x.videoId, title: String(x.title || "Unknown title").slice(0, 200), artist: String(x.artist || "YouTube Music").slice(0, 120), thumb: x.thumb || "https://img.youtube.com/vi/" + x.videoId + "/mqdefault.jpg", durationSec: Number(x.durationSec || 0) };
  }
  function drawCards(grid, songs, append) {
    if (!append) grid.innerHTML = "";
    const known = new Set([...grid.querySelectorAll(".card")].map(x => x.dataset.vid));
    for (const raw of songs || []) {
      const song = normalizeSong(raw); if (!song || known.has(song.videoId)) continue;
      known.add(song.videoId);
      if (!S.list.some(x => x.videoId === song.videoId)) S.list.push(song);
      if (typeof mkCard === "function") grid.appendChild(mkCard(song));
    }
  }
  function setStatus(el, msg, kind) { if (!el) return; el.textContent = msg || ""; el.className = "mu26-status" + (kind ? " " + kind : ""); }
  async function runSearch(q, opts) {
    opts = opts || {}; q = String(q || "").trim().slice(0, 120);
    if (q.length < 2) return;
    if (searchAbort) searchAbort.abort();
    searchAbort = new AbortController();
    try { switchPage("discover"); } catch (_) {}
    const ss = $("ssec"), grid = $("sgrid"), label = $("slbl");
    const directVideoId = extractVideoId(q);
    if (directVideoId) {
      ss.style.display = "none";
      $("mu-search-status")?.remove();
      activeResults = null;
      addRecentSearch(q);
      playSong({ videoId:directVideoId, title:"YouTube: " + directVideoId, artist:"YouTube", thumb:"https://img.youtube.com/vi/" + directVideoId + "/mqdefault.jpg" });
      return;
    }
    ss.style.display = "block"; label.textContent = `${T("resfor")}: "${q}"`; grid.innerHTML = `<div class="mu26-status">${esc(L("searching"))}</div>`;
    $("mu-search-status")?.remove();
    const status = document.createElement("div"); status.id = "mu-search-status"; status.className = "mu26-status"; grid.insertAdjacentElement("afterend", status);
    let searchMore = $("mu-search-more");
    if (!searchMore) { searchMore = document.createElement("button"); searchMore.id = "mu-search-more"; searchMore.className = "mu26-btn mu26-more"; searchMore.type = "button"; ss.appendChild(searchMore); }
    searchMore.style.display = "none";
    let searchSentinel = $("mu-search-sentinel");
    if (!searchSentinel) { searchSentinel = document.createElement("div"); searchSentinel.id = "mu-search-sentinel"; searchSentinel.style.height = "1px"; ss.appendChild(searchSentinel); }
    try {
      const region = /[əğıöşüç]/i.test(q) || lang() === "az" ? "AZ" : "US";
      const data = await cachedSearch(q, region, "relevance", null, searchAbort.signal);
      if (searchAbort.signal.aborted) return;
      const songs = (data.results || []).map(normalizeSong).filter(Boolean);
      drawCards(grid, songs, false);
      if (!songs.length) setStatus(status, L("noResults") + " " + (data.notice || (!data.needsApiKey ? "" : L("apiHint"))));
      else setStatus(status, (data.fromCache ? L("cache") + " · " : "") + (data.source === "youtube-data-api" ? "YouTube Data API · Music category" : "YouTube results · conservative music filter") + (data.nextPageToken ? "" : ""));
      addRecentSearch(q);
      activeResults = { q, region, order:"relevance", token:data.nextPageToken || null, grid, status, seen:new Set(songs.map(x=>x.videoId)), loading:false, search:true };
      setupPagination();
    } catch (e) {
      if (e && e.name === "AbortError") return;
      grid.innerHTML = ""; setStatus(status, L("searchFail") + (e.message === "offline" ? " (offline)" : ""));
      activeResults = null;
    }
  }
  // Override local-only search with actual YouTube-backed search.
  try { doSearch = runSearch; } catch (_) {}
  window.doSearch = runSearch;

  function extractVideoId(str) {
    str = String(str || "").trim();
    const patterns = [/youtu\.be\/([A-Za-z0-9_-]{11})/, /[?&]v=([A-Za-z0-9_-]{11})/, /\/embed\/([A-Za-z0-9_-]{11})/, /^([A-Za-z0-9_-]{11})$/];
    for (const p of patterns) { const m = str.match(p); if (m) return m[1]; }
    return null;
  }

  // Search history and lightweight suggestions (no external request until submit).
  function getRecents() { try { return JSON.parse(localStorage.getItem("mu_search_recent") || "[]").filter(x => typeof x === "string").slice(0, 8); } catch (_) { return []; } }
  function addRecentSearch(q) { try { const a = getRecents().filter(x => x.toLowerCase() !== q.toLowerCase()); localStorage.setItem("mu_search_recent", JSON.stringify([q, ...a].slice(0, 8))); } catch (_) {} }
  function hideSuggestion(input) { const box = input?.parentElement?.querySelector(".mu26-suggest"); if (box) box.remove(); }
  function showSuggestions(input) {
    const parent = input.parentElement; if (!parent) return;
    hideSuggestion(input);
    const q = input.value.trim().toLowerCase();
    const recent = getRecents();
    const local = (S.list || []).filter(x => q && (String(x.title).toLowerCase().includes(q) || String(x.artist).toLowerCase().includes(q))).slice(0, 4).map(x => x.title + " — " + x.artist);
    const choices = [...new Set([...(q ? local : []), ...recent.filter(x => !q || x.toLowerCase().includes(q))])].slice(0, 7);
    if (!choices.length) return;
    const box = document.createElement("div"); box.className = "mu26-suggest";
    box.innerHTML = `<div class="muted">${esc(L("searchHistory"))}</div>` + choices.map(x => `<button type="button" data-mu-query="${esc(x)}">⌕ ${esc(x)}</button>`).join("");
    parent.appendChild(box);
    box.addEventListener("click", e => { const b = e.target.closest("button[data-mu-query]"); if (!b) return; input.value = b.dataset.muQuery; hideSuggestion(input); runSearch(input.value); });
  }
  [$("sinp"), $("sinp-mobile")].filter(Boolean).forEach(input => {
    input.addEventListener("focus", () => showSuggestions(input));
    input.addEventListener("input", () => { showSuggestions(input); });
    input.addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); hideSuggestion(input); runSearch(input.value); }
      if (e.key === "Escape") hideSuggestion(input);
    });
    input.placeholder = L("search");
  });
  document.addEventListener("click", e => { if (!e.target.closest(".sbox,.msbox")) document.querySelectorAll(".mu26-suggest").forEach(x => x.remove()); });

  let categoryFilterValue = "";
  function applyCategoryFilter() {
    const grid = $("mu26-results-grid"), output = $("mu26-filter-status");
    if (!grid) return;
    const q = categoryFilterValue.trim().toLocaleLowerCase();
    let visible = 0;
    grid.querySelectorAll(".card").forEach(card => {
      const match = !q || card.textContent.toLocaleLowerCase().includes(q);
      card.hidden = !match;
      if (match) visible++;
    });
    setStatus(output, q && !visible ? L("filterEmpty") : "");
  }
  async function loadCategory(cat, pageToken) {
    if (!pageToken) {
      activeResults = null;
      if (paginationObserver) paginationObserver.disconnect();
      const oldMore = $("mu26-more"); if (oldMore) oldMore.style.display = "none";
    }
    const box = $("mu26-results"), grid = $("mu26-results-grid"), status = $("mu26-results-status"), title = $("mu26-results-title"), extra = $("mu26-results-extra");
    box.style.display = "block"; title.textContent = L("genres")[categories.indexOf(cat)] || L("discover");
    const filter = $("mu26-category-search");
    if (filter) { filter.placeholder = L("categorySearch"); filter.value = ""; categoryFilterValue = ""; filter.oninput = () => { categoryFilterValue = filter.value; applyCategoryFilter(); }; }
    const refresh = $("mu26-refresh");
    if (refresh) { refresh.title = lang()==="en"?"Refresh this category":lang()==="ru"?"Обновить категорию":"Kateqoriyanı yenilə"; refresh.onclick = async () => { if (db) { await db.cache.delete("category:"+cat.key).catch(()=>{}); await db.cache.where("key").startsWith([cat.q.toLowerCase(),cat.region,cat.order||"relevance"].join("|")+"|").delete().catch(()=>{}); } loadCategory(cat); }; }
    if (!pageToken) { grid.innerHTML = `<div class="mu26-status">${esc(L("searching"))}</div>`; setStatus(status, ""); }
    else setStatus(status, L("searching"));
    const key = "category:" + cat.key;
    try {
      let data;
      if (!pageToken && db) {
        const cached = await db.cache.get(key).catch(() => null);
        if (cached && Date.now() - cached.updatedAt < cacheTTL) data = { ...cached.data, fromCache:true };
      }
      if (!data) {
        data = await cachedSearch(cat.q, cat.region, cat.order || "relevance", pageToken);
        if (!pageToken && db) await storeSearchCache({ key, updatedAt:Date.now(), data });
      }
      const songs = (data.results || []).map(normalizeSong).filter(Boolean);
      if (!pageToken) grid.innerHTML = "";
      drawCards(grid, songs, !!pageToken);
      if (!grid.querySelector(".card")) setStatus(status, L("noResults") + " " + (data.notice || (!data.needsApiKey ? "" : L("apiHint"))));
      else setStatus(status, (data.fromCache ? L("cache") + " · " : "") + (data.source === "youtube-data-api" ? "YouTube Data API · category 10" : "YouTube results · filtered music matches"));
      extra.textContent = data._cacheUpdatedAt ? `${L("updated")}: ${new Date(data._cacheUpdatedAt).toLocaleDateString()}` : "";
      activeResults = { q:cat.q, region:cat.region, order:cat.order || "relevance", token:data.nextPageToken || null, grid, status, seen:new Set([...grid.querySelectorAll(".card")].map(x=>x.dataset.vid)), loading:false, category:cat };
      applyCategoryFilter();
      setupPagination();
      box.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block:"start" });
    } catch (e) {
      if (!grid.querySelector(".card")) grid.innerHTML = "";
      setStatus(status, L("searchFail") + (e.message === "offline" ? " (offline)" : ""));
    }
  }
  async function loadNextPage() {
    const st = activeResults; if (!st || st.loading || !st.token) return;
    st.loading = true; setStatus(st.status, L("searching"));
    try {
      const data = await cachedSearch(st.q, st.region, st.order, st.token);
      const songs = (data.results || []).map(normalizeSong).filter(Boolean).filter(x => !st.seen.has(x.videoId));
      songs.forEach(x => st.seen.add(x.videoId)); drawCards(st.grid, songs, true);
      if (st.category) applyCategoryFilter();
      st.token = data.nextPageToken || null;
      setStatus(st.status, songs.length ? "" : L("noMore"));
      setupPagination();
    } catch (_) { setStatus(st.status, L("noMore")); st.token = null; }
    finally { st.loading = false; }
  }
  let paginationObserver = null;
  function setupPagination() {
    const isSearch = !!activeResults?.search;
    const btn = isSearch ? $("mu-search-more") : $("mu26-more");
    const sentinel = isSearch ? $("mu-search-sentinel") : $("mu26-sentinel");
    if (!btn || !sentinel) return;
    btn.style.display = activeResults?.token ? "block" : "none";
    btn.textContent = L("loadMore");
    btn.onclick = loadNextPage;
    const other = isSearch ? $("mu26-more") : $("mu-search-more");
    if (other) other.style.display = "none";
    if (paginationObserver) paginationObserver.disconnect();
    if (activeResults?.token && "IntersectionObserver" in window) {
      paginationObserver = new IntersectionObserver(entries => { if (entries.some(x => x.isIntersecting)) loadNextPage(); }, { rootMargin:"500px" });
      paginationObserver.observe(sentinel);
    } else if (!activeResults?.token) setStatus(activeResults?.status, activeResults?.category ? L("noMore") : "");
  }

  // ── New Year event ──
  const eventEnd = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
  const eventStart = new Date(2026, 11, 1, 0, 0, 0, 0).getTime();
  let holidayCache = null;
  let snowLayer = null;
  function eventActive() { return Date.now() >= eventStart && Date.now() < eventEnd; }
  function tickCountdown() {
    const out = $("mu26-countdown");
    if (!eventActive()) {
      document.querySelectorAll(".mu26-season").forEach(x => x.remove());
      disableHolidayTheme(); clearInterval(countdownTimer); return;
    }
    if (!out) return;
    let ms = Math.max(0, eventEnd - Date.now());
    const days = Math.floor(ms / 86400000); ms %= 86400000;
    const hours = Math.floor(ms / 3600000); ms %= 3600000;
    const mins = Math.floor(ms / 60000); const secs = Math.floor((ms % 60000) / 1000);
    const labels = lang() === "ru" ? ["дней","часов","мин","сек"] : lang() === "en" ? ["days","hours","min","sec"] : ["gün","saat","dəq","san"];
    out.innerHTML = [[days,labels[0]],[hours,labels[1]],[mins,labels[2]],[secs,labels[3]]].map(([n,l]) => `<span>${String(n).padStart(2,"0")}<small>${l}</small></span>`).join("");
  }
  const countdownTimer = setInterval(tickCountdown, 1000); tickCountdown();
  function enableHolidayTheme() {
    if (!eventActive()) return;
    document.body.classList.add("mu-holiday"); try { localStorage.setItem("mu_holiday_theme", "1"); } catch (_) {}
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const weak = (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    if (reduce || weak) return;
    if (!snowLayer) {
      snowLayer = document.createElement("div"); snowLayer.className = "mu26-snow"; snowLayer.setAttribute("aria-hidden", "true"); document.body.appendChild(snowLayer);
      for (let i=0;i<22;i++) { const f=document.createElement("span"); f.className="mu26-flake"; f.textContent=i%3===0?"✦":"•"; f.style.left=(Math.random()*100)+"%"; f.style.animationDuration=(9+Math.random()*12)+"s"; f.style.animationDelay=(-Math.random()*18)+"s"; f.style.opacity=(.3+Math.random()*.6).toFixed(2); snowLayer.appendChild(f); }
    }
  }
  function disableHolidayTheme() { document.body.classList.remove("mu-holiday"); try { localStorage.removeItem("mu_holiday_theme"); } catch (_) {} snowLayer?.remove(); snowLayer = null; }
  try { if (localStorage.getItem("mu_holiday_theme") === "1" && eventActive()) enableHolidayTheme(); } catch (_) {}
  async function holidayTracks(q) {
    const data = await cachedSearch(q, "US", "relevance", null);
    return (data.results || []).map(normalizeSong).filter(Boolean);
  }
  async function createHolidayPlaylist() {
    if (!eventActive()) return;
    toast(L("seasonalLoading"));
    try {
      const songs = await holidayTracks("New Year Christmas holiday songs playlist official audio");
      if (!songs.length) { toast(L("seasonalEmpty")); return; }
      const playlistName = lang()==="en" ? "New Year 2027" : lang()==="ru" ? "Новый год 2027" : "Yeni il 2027";
      let pl = await ldb.playlists.where("name").equals(playlistName).first().catch(() => null);
      if (!pl) { const id = await ldb.playlists.add({ name:playlistName, createdAt:Date.now() }); pl = { id, name:playlistName }; }
      for (const song of songs) {
        const exists = await ldb.pl_songs.where({ playlistId:pl.id, videoId:song.videoId }).first().catch(() => null);
        if (!exists) await ldb.pl_songs.add({ playlistId:pl.id, videoId:song.videoId, title:song.title, artist:song.artist, thumb:song.thumb, addedAt:Date.now() }).catch(() => {});
      }
      toast(L("added")); try { document.querySelector('.pill[data-pg="playlists"]')?.click(); } catch (_) {}
      if (typeof renderPlaylists === "function") renderPlaylists();
    } catch (_) { toast(L("searchFail")); }
  }
  async function playDailySong() {
    if (!eventActive()) return;
    toast(L("seasonalLoading"));
    try {
      if (!holidayCache) holidayCache = await holidayTracks("New Year Christmas holiday songs official audio");
      if (!holidayCache.length) { toast(L("seasonalEmpty")); return; }
      const day = Math.floor((Date.now() - eventStart) / 86400000);
      const song = holidayCache[day % holidayCache.length];
      playSong(song);
    } catch (_) { toast(L("searchFail")); }
  }

  // ── Wrapped 2026 event logger: records each new play and measures actual active player time. ──
  let activeMeasure = null, ticking = false, measureSequence = 0;
  async function persistMeasure(target = activeMeasure) {
    if (!db || !target || !target.id || !target.dirty) return;
    target.dirty = false;
    await db.events.update(target.id, { listenedMs:target.listenedMs }).catch(() => { target.dirty = true; });
  }
  const originalHistory = window.addToHistory;
  if (typeof originalHistory === "function") {
    window.addToHistory = function (song) {
      try {
        if (db && song && VID.test(song.videoId || "")) {
          const ts = Date.now();
          const previous = activeMeasure;
          const sequence = ++measureSequence;
          // Save the previous track before switching the active measurement.
          if (previous && previous.dirty) persistMeasure(previous);
          activeMeasure = null;
          db.events.add({ ts, videoId:song.videoId, title:String(song.title || "").slice(0,200), artist:String(song.artist || "").slice(0,120), listenedMs:0 })
            .then(id => {
              // An older IndexedDB write must not replace a newer track's timer.
              if (sequence !== measureSequence) return;
              activeMeasure = { id, ts, videoId:song.videoId, listenedMs:0, dirty:false, lastFlush:Date.now() };
            })
            .catch(e => console.warn("[MU2026] event write", e));
        }
      } catch (_) {}
      return originalHistory.apply(this, arguments);
    };
  }
  async function measureTick() {
    if (!db || ticking) return; ticking = true;
    try {
      const current = S.list && S.list[S.idx];
      if (S.playing && current && activeMeasure && activeMeasure.videoId === current.videoId) {
        activeMeasure.listenedMs += 1000; activeMeasure.dirty = true;
        if (Date.now() - activeMeasure.lastFlush >= 3000) { activeMeasure.lastFlush = Date.now(); await persistMeasure(); }
      } else if (activeMeasure?.dirty) await persistMeasure();
    } finally { ticking = false; }
  }
  setInterval(measureTick, 1000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) persistMeasure(); });
  window.addEventListener("pagehide", () => { persistMeasure(); });

  function dayLabel(ts) {
    try { return new Intl.DateTimeFormat(lang()==="en"?"en-US":lang()==="ru"?"ru-RU":"az-AZ", { weekday:"long" }).format(new Date(ts)); } catch (_) { return L("unknown"); }
  }
  function formatDuration(ms) {
    if (!(ms > 0)) return L("noDuration");
    const mins = Math.floor(ms / 60000), h = Math.floor(mins / 60), m = mins % 60;
    return h ? `${fmt(h)} ${L("hours")} ${fmt(m)} ${L("minutes")}` : `${fmt(mins)} ${L("minutes")}`;
  }
  async function getWrappedData() {
    let reportRows = [], trackedRows = [];
    if (reportDb) reportRows = await reportDb.events.toArray().catch(() => []);
    if (db) trackedRows = await db.events.toArray().catch(() => []);
    const year = ts => { const d = new Date(Number(ts)); return Number.isFinite(d.getTime()) && d.getFullYear() === 2026; };
    reportRows = reportRows.filter(x => year(x.ts) && VID.test(x.videoId || ""));
    trackedRows = trackedRows.filter(x => year(x.ts) && VID.test(x.videoId || ""));
    const events = reportRows.map(x => ({ ts:Number(x.ts), videoId:x.videoId, title:x.title || "", artist:x.artist || "", listenedMs:0 }));
    // Merge local duration measurements to the corresponding play event (within a small write-time window).
    for (const tr of trackedRows) {
      let nearest = -1, diff = 10001;
      events.forEach((ev,i) => { const d = Math.abs(ev.ts - Number(tr.ts)); if (ev.videoId === tr.videoId && d < diff && d <= 10000) { diff = d; nearest = i; } });
      if (nearest >= 0) {
        events[nearest].listenedMs += Math.max(0, Number(tr.listenedMs) || 0);
        if (!events[nearest].title) events[nearest].title = tr.title || "";
        if (!events[nearest].artist) events[nearest].artist = tr.artist || "";
      } else events.push({ ts:Number(tr.ts), videoId:tr.videoId, title:tr.title || "", artist:tr.artist || "", listenedMs:Math.max(0,Number(tr.listenedMs)||0) });
    }
    // Deduplicate exact duplicate reports produced by imports / old wrappers.
    const sorted = events.sort((a,b) => a.ts-b.ts), unique = [];
    for (const e of sorted) {
      const prev = unique[unique.length-1];
      if (prev && prev.videoId === e.videoId && Math.abs(prev.ts-e.ts) <= 2000) {
        prev.listenedMs = Math.max(prev.listenedMs, e.listenedMs);
        if (!prev.title && e.title) prev.title=e.title; if (!prev.artist && e.artist) prev.artist=e.artist;
      } else unique.push({ ...e });
    }
    const bySong = new Map(), byArtist = new Map(), byDay = new Map(), byHour = new Map();
    const months = Array.from({length:12},(_,i)=>({ month:i+1, count:0 }));
    let durationMs = 0;
    for (const e of unique) {
      const song = bySong.get(e.videoId) || { videoId:e.videoId, title:e.title || "Unknown", artist:e.artist || "", count:0, listenedMs:0 };
      song.count++; song.listenedMs += e.listenedMs || 0; if (e.title && song.title === "Unknown") song.title=e.title; if (e.artist && !song.artist) song.artist=e.artist;
      bySong.set(e.videoId,song);
      const artist = String(e.artist || "").trim(); if (artist && !/^(youtube|unknown|youtube music)$/i.test(artist)) byArtist.set(artist,(byArtist.get(artist)||0)+1);
      const d = new Date(e.ts), dateKey = `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
      byDay.set(dateKey,(byDay.get(dateKey)||0)+1); const h=d.getHours(); byHour.set(h,(byHour.get(h)||0)+1); months[d.getMonth()].count++;
      durationMs += e.listenedMs || 0;
    }
    const topSongs = [...bySong.values()].sort((a,b)=>b.count-a.count).slice(0,5);
    const topArtists = [...byArtist.entries()].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count);
    const activeDayEntry = [...byDay.entries()].sort((a,b)=>b[1]-a[1])[0];
    const activeHourEntry = [...byHour.entries()].sort((a,b)=>b[1]-a[1])[0];
    let activeDay = L("unknown");
    if (activeDayEntry) { const [y,m,d] = activeDayEntry[0].split("-").map(Number); const ts = new Date(y,m-1,d,12).getTime(); activeDay = dayLabel(ts) + " · " + new Date(ts).toLocaleDateString(lang()==="en"?"en-US":lang()==="ru"?"ru-RU":"az-AZ") + ` (${activeDayEntry[1]})`; }
    const activeHour = activeHourEntry ? `${String(activeHourEntry[0]).padStart(2,"0")}:00–${String((activeHourEntry[0]+1)%24).padStart(2,"0")}:00` : L("unknown");
    let warning = "";
    try { if (localStorage.getItem("mu_rep_seeded") === "1") warning = lang()==="en" ? "Some earlier history may be incomplete: the legacy app could only seed this log from its limited recent-history list." : lang()==="ru" ? "Ранняя история может быть неполной: прежняя версия могла перенести в журнал только ограниченный список недавних прослушиваний." : "Əvvəlki tarixçə natamam ola bilər: köhnə versiya jurnalı yalnız məhdud son dinləmə siyahısından doldura bilirdi."; } catch (_) {}
    return { events:unique, total:unique.length, durationMs, topSongs, topArtists, activeDay, activeHour, months, warning, durationMeasured:trackedRows.length > 0 };
  }

  let wrapped = null, slideIndex = 0;
  const modal = document.createElement("div"); modal.className = "mu26-modal"; modal.id = "mu26-wrapped-modal"; modal.setAttribute("role","dialog"); modal.setAttribute("aria-modal","true");
  modal.innerHTML = `<div class="mu26-dialog"><div class="mu26-dialog-head"><strong>${esc(L("wrapped"))}</strong><button class="mu26-btn" data-mu-action="close-wrapped">✕ ${esc(L("close"))}</button></div><div class="mu26-story-wrap"><div class="mu26-story" id="mu26-story"></div></div><div class="mu26-story-controls"><button class="mu26-btn" data-mu-action="prev">← ${esc(L("previous"))}</button><span id="mu26-slide-count" class="mu26-status"></span><button class="mu26-btn" data-mu-action="next">${esc(L("next"))} →</button></div><div class="mu26-story-actions"><button class="mu26-btn primary" data-mu-action="download-slide">${esc(L("downloadPNG"))}</button><button class="mu26-btn" data-mu-action="share-slide">${esc(L("share"))}</button><button class="mu26-btn" data-mu-action="download-all">${esc(L("downloadAll"))}</button><button class="mu26-btn" data-mu-action="download-story">${esc(L("downloadStory"))}</button></div><p class="mu26-note" id="mu26-wrapped-note"></p></div>`;
  document.body.appendChild(modal);
  function getSlides(d) {
    const song = d.topSongs[0], artist = d.topArtists[0];
    return [
      { type:"overview", title:L("wrapped"), metric:fmt(d.total), label:L("plays"), sub:formatDuration(d.durationMs), data:d },
      { type:"song", title:L("topSong"), song, data:d },
      { type:"artist", title:L("topArtist"), artist, data:d },
      { type:"top5", title:L("top5"), songs:d.topSongs, data:d },
      { type:"artist5", title:lang()==="en"?"Top 5 artists":lang()==="ru"?"Топ-5 исполнителей":"Top 5 ifaçı", artists:d.topArtists.slice(0,5), data:d },
      { type:"habits", title:L("monthly"), data:d }
    ];
  }
  function renderStorySlide() {
    if (!wrapped) return;
    const slides = getSlides(wrapped), s = slides[slideIndex], box = $("mu26-story");
    let body = "";
    if (s.type === "overview") body = `<div><div class="mu26-story-kicker">2026 · MUSIC RECAP</div><div class="mu26-story-title">${esc(L("wrapped"))}</div><div class="mu26-story-metric">${esc(s.metric)}</div><div class="mu26-story-copy">${esc(L("plays"))}</div><div style="margin-top:24px;font-size:1.15rem;font-weight:800">${esc(s.sub)}</div><div class="mu26-story-copy">${esc(L("duration"))}</div></div>`;
    if (s.type === "song") body = `<div><div class="mu26-story-kicker">YOUR SOUNDTRACK</div><div class="mu26-story-title">${esc(L("topSong"))}</div>${s.song ? `<div class="mu26-story-track"><img src="https://img.youtube.com/vi/${esc(s.song.videoId)}/mqdefault.jpg" alt=""/><div><b>${esc(s.song.title)}</b><small>${esc(s.song.artist || L("noArtist"))}</small></div></div><div class="mu26-story-metric">${fmt(s.song.count)}×</div>` : `<div class="mu26-story-copy">${esc(L("noSong"))}</div>`}</div>`;
    if (s.type === "artist") body = `<div><div class="mu26-story-kicker">ON REPEAT</div><div class="mu26-story-title">${esc(L("topArtist"))}</div>${s.artist ? `<div class="mu26-story-metric" style="font-size:clamp(2rem,9vw,3.5rem)">${esc(s.artist.name)}</div><div class="mu26-story-copy">${fmt(s.artist.count)} ${esc(L("plays"))}</div>` : `<div class="mu26-story-copy">${esc(L("noArtist"))}</div>`}</div>`;
    if (s.type === "top5") body = `<div><div class="mu26-story-kicker">THE ROTATION</div><div class="mu26-story-title">${esc(L("top5"))}</div><div class="mu26-story-list">${(s.songs.length?s.songs:[]).map((x,i)=>`<div><em>${i+1}.</em><span>${esc(x.title)}<br/><small style="color:#d5cbe3">${esc(x.artist||"")}</small></span></div>`).join("") || `<div>${esc(L("noSong"))}</div>`}</div></div>`;
    if (s.type === "artist5") body = `<div><div class="mu26-story-kicker">YOUR MOST PLAYED ARTISTS</div><div class="mu26-story-title">${esc(s.title)}</div><div class="mu26-story-list">${s.artists.map((x,i)=>`<div><em>${i+1}.</em><span>${esc(x.name)}<br/><small style="color:#d5cbe3">${fmt(x.count)} ${esc(L("plays"))}</small></span></div>`).join("") || `<div>${esc(L("noArtist"))}</div>`}</div></div>`;
    if (s.type === "habits") {
      const max = Math.max(1,...s.data.months.map(x=>x.count));
      body = `<div><div class="mu26-story-kicker">YOUR LISTENING RHYTHM</div><div class="mu26-story-title">${esc(L("monthly"))}</div><div class="mu26-story-copy">${esc(L("activeDay"))}: <b>${esc(s.data.activeDay)}</b><br/>${esc(L("activeHour"))}: <b>${esc(s.data.activeHour)}</b></div><div class="mu26-story-list">${s.data.months.map(x=>`<div style="display:block;width:100%"><div style="display:flex;justify-content:space-between"><span>${new Date(2026,x.month-1,1).toLocaleDateString(lang()==="en"?"en-US":lang()==="ru"?"ru-RU":"az-AZ",{month:"short"})}</span><b>${fmt(x.count)}</b></div><div class="mu26-story-bar"><i style="width:${Math.max(2,x.count/max*100)}%"></i></div></div>`).join("")}</div></div>`;
    }
    box.innerHTML = `<div><div class="mu26-story-logo">MUSIC UNIVERSE</div>${body}</div><div class="mu26-story-footer">MUSIC UNIVERSE · 2026 · ${esc(location.host)}</div>`;
    $("mu26-slide-count").textContent = `${L("slide")} ${slideIndex+1} / ${slides.length}`;
    $("mu26-wrapped-note").textContent = [wrapped.warning,L("note")].filter(Boolean).join(" ");
  }
  async function openWrapped() {
    modal.classList.add("open"); $("mu26-story").innerHTML = `<div><div class="mu26-story-logo">MUSIC UNIVERSE</div><div class="mu26-story-title">${esc(L("wrappedLoading"))}</div></div>`;
    try {
      wrapped = await getWrappedData();
      if (!wrapped.total) { $("mu26-story").innerHTML = `<div><div class="mu26-story-logo">MUSIC UNIVERSE</div><div class="mu26-story-title">${esc(L("noWrapped"))}</div><p>${esc(L("note"))}</p></div>`; $("mu26-slide-count").textContent = ""; return; }
      slideIndex = 0; renderStorySlide();
    } catch (e) { $("mu26-story").textContent = L("searchFail"); console.warn("[MU2026] wrapped",e); }
  }
  function closeWrapped() { modal.classList.remove("open"); }
  modal.addEventListener("click", e => { if (e.target === modal) closeWrapped(); });
  document.addEventListener("keydown", e => { if (!modal.classList.contains("open")) return; if (e.key === "Escape") closeWrapped(); if (e.key === "ArrowRight") changeSlide(1); if (e.key === "ArrowLeft") changeSlide(-1); });
  function changeSlide(dir) { if (!wrapped) return; slideIndex = (slideIndex + dir + 6) % 6; renderStorySlide(); }

  async function imageForCanvas(url) {
    if (!url) return null;
    return new Promise(resolve => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => resolve(im); im.onerror = () => resolve(null); im.src = url; setTimeout(()=>resolve(null),3000); });
  }
  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = String(text || "").split(/\s+/); let line = "", lines = 0;
    for (const word of words) {
      const test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > maxWidth && line) { ctx.fillText(line,x,y); y += lineHeight; line=word; if (++lines >= maxLines) return y; }
      else line=test;
    }
    if (line && lines < maxLines) { ctx.fillText(line,x,y); y += lineHeight; }
    return y;
  }
  async function drawSlideCanvas(index, canvas) {
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (_) {}
    const W=1080,H=1920,ctx=canvas.getContext("2d"); canvas.width=W; canvas.height=H;
    const g=ctx.createLinearGradient(0,0,W,H); g.addColorStop(0,"#111a34"); g.addColorStop(.55,"#352451"); g.addColorStop(1,"#703b5c"); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    const glow=ctx.createRadialGradient(900,180,5,900,180,720); glow.addColorStop(0,"rgba(238,202,130,.36)"); glow.addColorStop(1,"rgba(238,202,130,0)"); ctx.fillStyle=glow; ctx.fillRect(0,0,W,H);
    ctx.fillStyle="#ead59f"; ctx.font="800 34px 'Plus Jakarta Sans',Arial,sans-serif"; ctx.fillText("MUSIC UNIVERSE",76,105);
    ctx.fillStyle="rgba(255,255,255,.68)"; ctx.font="600 23px Arial,sans-serif"; ctx.fillText(lang()==="en"?"YOUR 2026 MUSIC RECAP":lang()==="ru"?"ВАШ МУЗЫКАЛЬНЫЙ ИТОГ 2026":"2026-CI İLİN MUSİQİ XÜLASƏN",76,155);
    const d=wrapped, slides=getSlides(d), s=slides[index];
    const white="#ffffff", mute="rgba(255,255,255,.76)", accent="#edce8b";
    if (index===0) {
      ctx.fillStyle=white; ctx.font="800 86px 'Plus Jakarta Sans',Arial,sans-serif"; wrapText(ctx,lang()==="en"?"Your year sounded like this.":lang()==="ru"?"Так звучал ваш год.":"Sənin ilin belə səsləndi.",76,480,900,100,3);
      ctx.fillStyle=accent; ctx.font="800 190px 'Plus Jakarta Sans',Arial,sans-serif"; ctx.fillText(fmt(d.total),76,930);
      ctx.fillStyle=mute; ctx.font="600 48px Arial,sans-serif"; ctx.fillText(L("plays"),82,1010);
      ctx.fillStyle=white; ctx.font="800 75px 'Plus Jakarta Sans',Arial,sans-serif"; wrapText(ctx,formatDuration(d.durationMs),76,1260,900,88,2);
      ctx.fillStyle=mute; ctx.font="600 40px Arial,sans-serif"; ctx.fillText(L("duration"),82,1380);
    } else if (index===1) {
      ctx.fillStyle=accent; ctx.font="700 33px Arial,sans-serif"; ctx.fillText(L("topSong").toUpperCase(),76,360);
      const song=s.song;
      if (song) {
        const im=await imageForCanvas("https://img.youtube.com/vi/"+song.videoId+"/hqdefault.jpg");
        if (im) { ctx.save(); const x=76,y=470,w=900,h=506; ctx.beginPath(); if (typeof ctx.roundRect === "function") ctx.roundRect(x,y,w,h,36); else ctx.rect(x,y,w,h); ctx.clip(); const scale=Math.max(w/im.width,h/im.height); ctx.drawImage(im,x+(w-im.width*scale)/2,y+(h-im.height*scale)/2,im.width*scale,im.height*scale); ctx.restore(); }
        ctx.fillStyle=white; ctx.font="800 74px 'Plus Jakarta Sans',Arial,sans-serif"; wrapText(ctx,song.title,76,1110,900,88,3);
        ctx.fillStyle=mute; ctx.font="600 43px Arial,sans-serif"; wrapText(ctx,song.artist||L("noArtist"),76,1390,900,54,2);
        ctx.fillStyle=accent; ctx.font="800 88px Arial,sans-serif"; ctx.fillText(fmt(song.count)+"×",76,1650);
      } else { ctx.fillStyle=white; ctx.font="700 58px Arial"; ctx.fillText(L("noSong"),76,600); }
    } else if (index===2) {
      ctx.fillStyle=accent; ctx.font="700 33px Arial,sans-serif"; ctx.fillText(L("topArtist").toUpperCase(),76,420);
      const artist=s.artist;
      ctx.fillStyle=white; ctx.font="800 105px 'Plus Jakarta Sans',Arial,sans-serif"; wrapText(ctx,artist?.name||L("noArtist"),76,790,900,122,4);
      if (artist) { ctx.fillStyle=accent; ctx.font="800 120px Arial,sans-serif"; ctx.fillText(fmt(artist.count),76,1320); ctx.fillStyle=mute; ctx.font="600 45px Arial,sans-serif"; ctx.fillText(L("plays"),82,1400); }
    } else if (index===3) {
      ctx.fillStyle=accent; ctx.font="700 33px Arial,sans-serif"; ctx.fillText(L("top5").toUpperCase(),76,340);
      const arr=d.topSongs;
      for (let i=0;i<Math.max(arr.length,1);i++) {
        const y=500+i*245, item=arr[i]; if (!item) continue;
        ctx.fillStyle=accent; ctx.font="800 58px Arial,sans-serif"; ctx.fillText(String(i+1).padStart(2,"0"),76,y);
        ctx.fillStyle=white; ctx.font="700 43px 'Plus Jakarta Sans',Arial,sans-serif"; wrapText(ctx,item.title,190,y,790,54,2);
        ctx.fillStyle=mute; ctx.font="500 28px Arial,sans-serif"; ctx.fillText(fmt(item.count)+" ×",190,y+118);
      }
      if (!arr.length) { ctx.fillStyle=white; ctx.font="600 48px Arial"; ctx.fillText(L("noSong"),76,540); }
    } else if (index===4) {
      ctx.fillStyle=accent; ctx.font="700 33px Arial,sans-serif"; ctx.fillText((lang()==="en"?"TOP 5 ARTISTS":lang()==="ru"?"ТОП-5 ИСПОЛНИТЕЛЕЙ":"TOP 5 İFAÇI").toUpperCase(),76,340);
      const arr=d.topArtists.slice(0,5);
      for (let i=0;i<arr.length;i++) { const y=520+i*240; ctx.fillStyle=accent; ctx.font="800 58px Arial,sans-serif"; ctx.fillText(String(i+1).padStart(2,"0"),76,y); ctx.fillStyle=white; ctx.font="700 48px 'Plus Jakarta Sans',Arial,sans-serif"; wrapText(ctx,arr[i].name,190,y,790,58,2); ctx.fillStyle=mute; ctx.font="500 30px Arial,sans-serif"; ctx.fillText(fmt(arr[i].count)+" · "+L("plays"),190,y+112); }
      if (!arr.length) { ctx.fillStyle=white; ctx.font="600 48px Arial"; ctx.fillText(L("noArtist"),76,540); }
    } else {
      ctx.fillStyle=accent; ctx.font="700 33px Arial,sans-serif"; ctx.fillText(L("monthly").toUpperCase(),76,340);
      const max=Math.max(1,...d.months.map(x=>x.count));
      d.months.forEach((m,i)=>{ const x=76+i*80, y0=1310, h=690*m.count/max; ctx.fillStyle="rgba(255,255,255,.13)"; ctx.fillRect(x,y0-690,45,690); ctx.fillStyle=accent; ctx.fillRect(x,y0-h,45,h); ctx.fillStyle=mute; ctx.font="500 20px Arial"; ctx.save(); ctx.translate(x+22,y0+38); ctx.rotate(-Math.PI/3); ctx.fillText(String(m.month).padStart(2,"0"),0,0); ctx.restore(); });
      ctx.fillStyle=white; ctx.font="700 50px 'Plus Jakarta Sans',Arial,sans-serif"; ctx.fillText(L("activeDay"),76,570); ctx.fillStyle=accent; ctx.font="700 47px Arial"; wrapText(ctx,d.activeDay,76,640,900,60,2);
      ctx.fillStyle=white; ctx.font="700 50px 'Plus Jakarta Sans',Arial,sans-serif"; ctx.fillText(L("activeHour"),76,850); ctx.fillStyle=accent; ctx.font="700 47px Arial"; ctx.fillText(d.activeHour,76,920);
    }
    ctx.fillStyle="rgba(255,255,255,.62)"; ctx.font="500 25px Arial,sans-serif"; ctx.fillText("musicuniverse · " + location.host,76,1830);
    ctx.fillStyle="rgba(255,255,255,.42)"; ctx.font="500 20px Arial,sans-serif"; ctx.fillText(lang()==="en"?"2026 · DATA FROM THIS DEVICE":lang()==="ru"?"2026 · ДАННЫЕ С ЭТОГО УСТРОЙСТВА":"2026 · BU CİHAZDAKI MƏLUMATLAR",76,1870);
    return canvas;
  }
  async function canvasBlob(index) {
    const c=document.createElement("canvas"); await drawSlideCanvas(index,c);
    return await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error("PNG export failed")),"image/png"));
  }
  function downloadBlob(blob,name) { const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000); }
  async function downloadSlide() { try { const b=await canvasBlob(slideIndex);downloadBlob(b,`music-universe-wrapped-2026-${slideIndex+1}.png`); } catch(e) { console.warn(e); toast(L("searchFail")); } }
  async function shareSlide() {
    try {
      const b=await canvasBlob(slideIndex),file=new File([b],`music-universe-wrapped-2026-${slideIndex+1}.png`,{type:"image/png"});
      if (navigator.canShare && navigator.canShare({files:[file]}) && navigator.share) await navigator.share({files:[file],title:L("wrapped"),text:"Music Universe Wrapped 2026"});
      else downloadBlob(b,`music-universe-wrapped-2026-${slideIndex+1}.png`);
    } catch(e) { if (e.name !== "AbortError") { console.warn(e); toast(L("searchFail")); } }
  }
  async function downloadAll() { for (let i=0;i<6;i++) { const b=await canvasBlob(i); downloadBlob(b,`music-universe-wrapped-2026-${i+1}.png`); await new Promise(r=>setTimeout(r,350)); } }
  async function downloadWholeStory() {
    const out=document.createElement("canvas"); out.width=1080; out.height=1920*6;
    const ctx=out.getContext("2d");
    for (let i=0;i<6;i++) { const page=document.createElement("canvas"); await drawSlideCanvas(i,page); ctx.drawImage(page,0,i*1920); }
    const blob=await new Promise((resolve,reject)=>out.toBlob(b=>b?resolve(b):reject(new Error("PNG export failed")),"image/png"));
    downloadBlob(blob,"music-universe-wrapped-2026-full.png");
  }

  document.addEventListener("click", async e => {
    const b = e.target.closest("[data-mu-action]"); if (!b) return;
    const action = b.dataset.muAction;
    if (action === "wrapped") return openWrapped();
    if (action === "close-wrapped") return closeWrapped();
    if (action === "prev") return changeSlide(-1);
    if (action === "next") return changeSlide(1);
    if (action === "download-slide") return downloadSlide();
    if (action === "share-slide") return shareSlide();
    if (action === "download-all") { try { await downloadAll(); } catch (err) { console.warn("[MU2026] Wrapped export", err); toast(L("searchFail")); } return; }
    if (action === "download-story") { try { await downloadWholeStory(); } catch (err) { console.warn("[MU2026] Wrapped story export", err); toast(L("searchFail")); } return; }
    if (action === "holiday-theme") {
      if (!eventActive()) return;
      document.body.classList.contains("mu-holiday") ? disableHolidayTheme() : enableHolidayTheme();
      b.textContent = document.body.classList.contains("mu-holiday") ? L("themeOff") : L("themeOn");
    }
    if (action === "holiday-playlist") return createHolidayPlaylist();
    if (action === "daily-song") return playDailySong();
    if (action === "holiday-picks") return runSearch("New Year party holiday songs 2026 official audio");
  });

  // Re-render language-dependent surfaces without modifying existing translation objects.
  window.addEventListener("mu:languagechange", () => {
    renderHome(); tickCountdown();
    [$("sinp"),$("sinp-mobile")].filter(Boolean).forEach(x=>x.placeholder=L("search"));
    if (modal.classList.contains("open") && wrapped) renderStorySlide();
  });
  window.MU2026 = {
    version:"1.0.0",
    search:runSearch,
    loadCategory,
    openWrapped,
    getWrappedData,
    setHolidayTheme:on=>on?enableHolidayTheme():disableHolidayTheme()
  };
})();
