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
      holiday: "Holiday Experience 2026/2027", holidaySub: "Yeni il musiqisi, kolleksiyalar və geri sayım", countdown: "2027-yə qalan", holidayPlaylist: "Yeni il playlisti", dailySong: "Günün mahnısı", holidayPicks: "Bayram tövsiyələri", themeOn: "Bayram temasını aktiv et", themeOff: "Bayram temasını söndür", makePlaylist: "Playlist yarat", seasonalLoading: "Bayram mahnıları axtarılır…", seasonalEmpty: "Uyğun bayram mahnısı tapılmadı.", seasonalExpired: "Yeni il tədbiri başa çatıb.",
      wrapped: "Music Wrapped 2026", wrappedSub: "2026-cı ildəki dinləmə tarixçənin vizual xülasəsi", openWrapped: "Xülasəyə bax", noWrapped: "2026-cı il üçün saxlanılmış dinləmə qeydi tapılmadı.", wrappedLoading: "2026 statistikası hesablanır…", plays: "Dinləmə", duration: "Ölçülmüş müddət", topSong: "Ən çox dinlənilən mahnı", topArtist: "Ən çox dinlənilən ifaçı", top5: "Top 5 mahnı", activeDay: "Ən aktiv gün", activeHour: "Ən aktiv saat", monthly: "Aylar üzrə dinləmə", unknown: "Məlumat yoxdur", minutes: "dəq.", hours: "saat", story: "Hekayə", previous: "Əvvəlki", next: "Növbəti", downloadPNG: "PNG endir", share: "Paylaş", downloadAll: "Bütün slaydları endir", downloadStory: "Bütün xülasəni bir PNG-də", close: "Bağla", slide: "Slayd", note: "Qeyd: tarixçə yalnız cihazda mövcud olan 2026 hadisələrini əhatə edir. Köhnə və ya silinmiş qeydlər bərpa edilmir. Müddət yalnız tətbiqin ölçə bildiyi real aktiv pleyer vaxtıdır.", noDuration: "Dinləmə müddəti əvvəlki tarixçədə saxlanılmayıb", noArtist: "İfaçı məlumatı yoxdur", noSong: "Mahnı məlumatı yoxdur", noMore: "Əlavə səhifə yoxdur. API açarı olmadan YouTube axtarış nəticələri məhduddur.", cache: "Keşdən göstərilir", updated: "Yenilənib", addLike: "Sevimlilərə əlavə et", added: "Playlist yaradıldı", searchHistory: "Son axtarışlar", clear: "Təmizlə"
    },
    en: {
      search: "Search songs, artists or genres…", categorySearch: "Search this category…", filterEmpty: "No matching song in the loaded results.", loadMore: "Load more", searching: "Searching music on YouTube…", searchFail: "Search is unavailable. Check your connection and API settings.", noResults: "No matching music results found.", apiHint: "Add YT_API_KEY to Vercel for broader, paginated official search.",
      discover: "Discover music", discoverSub: "Choose a genre and find something new", popular: "Popular songs", popSub: "YouTube search results; not an official chart or verified popularity ranking", genres: ["Popular", "Pop", "Rap & Hip-Hop", "Rock", "Electronic & EDM", "R&B & Soul", "Classical", "Lo-Fi & Chill", "Turkish music", "Azerbaijani music"],
      holiday: "Holiday Experience 2026/2027", holidaySub: "New Year music, collections and a countdown", countdown: "Until 2027", holidayPlaylist: "New Year Playlist", dailySong: "Song of the day", holidayPicks: "Holiday picks", themeOn: "Enable holiday theme", themeOff: "Disable holiday theme", makePlaylist: "Create playlist", seasonalLoading: "Searching holiday music…", seasonalEmpty: "No suitable holiday tracks found.", seasonalExpired: "The New Year event has ended.",
      wrapped: "Music Wrapped 2026", wrappedSub: "A visual recap of your listening history in 2026", openWrapped: "View recap", noWrapped: "No saved listening events were found for 2026.", wrappedLoading: "Calculating your 2026 stats…", plays: "Plays", duration: "Measured listening time", topSong: "Most-played song", topArtist: "Top artist", top5: "Top 5 songs", activeDay: "Most active day", activeHour: "Most active hour", monthly: "Monthly listening", unknown: "Not available", minutes: "min", hours: "hours", story: "Story", previous: "Previous", next: "Next", downloadPNG: "Download PNG", share: "Share", downloadAll: "Download all slides", downloadStory: "Export full recap as one PNG", close: "Close", slide: "Slide", note: "Note: this recap includes only 2026 events still available on this device. Deleted or older missing records cannot be recovered. Listening time measures actual active player time tracked by this app.", noDuration: "Listening time was not stored in older history", noArtist: "Artist information unavailable", noSong: "Song information unavailable", noMore: "No further page. YouTube results are limited without an API key.", cache: "Showing cached results", updated: "Updated", addLike: "Add to favourites", added: "Playlist created", searchHistory: "Recent searches", clear: "Clear"
    },
    ru: {
      search: "Поиск песен, исполнителей или жанров…", categorySearch: "Поиск в этой категории…", filterEmpty: "В загруженных результатах совпадений нет.", loadMore: "Загрузить ещё", searching: "Ищем музыку на YouTube…", searchFail: "Поиск недоступен. Проверьте интернет и настройки API.", noResults: "Подходящая музыка не найдена.", apiHint: "Добавьте YT_API_KEY в Vercel для расширенного поиска с пагинацией.",
      discover: "Откройте музыку", discoverSub: "Выберите жанр и найдите что-то новое", popular: "Популярные песни", popSub: "Результаты поиска YouTube; не официальный чарт и не проверенный рейтинг популярности", genres: ["Популярное", "Поп", "Рэп и хип-хоп", "Рок", "Электроника и EDM", "R&B и соул", "Классика", "Lo-Fi и Chill", "Турецкая музыка", "Азербайджанская музыка"],
      holiday: "Holiday Experience 2026/2027", holidaySub: "Новогодняя музыка, подборки и обратный отсчёт", countdown: "До 2027 года", holidayPlaylist: "Новогодний плейлист", dailySong: "Песня дня", holidayPicks: "Праздничные рекомендации", themeOn: "Включить праздничную тему", themeOff: "Выключить праздничную тему", makePlaylist: "Создать плейлист", seasonalLoading: "Ищем праздничную музыку…", seasonalEmpty: "Подходящие праздничные треки не найдены.", seasonalExpired: "Новогоднее мероприятие завершилось.",
      wrapped: "Music Wrapped 2026", wrappedSub: "Визуальный обзор вашей истории прослушивания за 2026 год", openWrapped: "Открыть обзор", noWrapped: "Сохранённые прослушивания за 2026 год не найдены.", wrappedLoading: "Считаем статистику за 2026 год…", plays: "Прослушивания", duration: "Измеренное время", topSong: "Самая прослушиваемая песня", topArtist: "Топ исполнитель", top5: "Топ-5 песен", activeDay: "Самый активный день", activeHour: "Самый активный час", monthly: "По месяцам", unknown: "Нет данных", minutes: "мин", hours: "часов", story: "История", previous: "Назад", next: "Далее", downloadPNG: "Скачать PNG", share: "Поделиться", downloadAll: "Скачать все слайды", downloadStory: "Весь обзор одним PNG", close: "Закрыть", slide: "Слайд", note: "Примечание: обзор включает только сохранившиеся на этом устройстве события 2026 года. Удалённые или отсутствующие записи восстановить нельзя. Время прослушивания измеряет только активное время плеера, отслеживаемое приложением.", noDuration: "В старой истории время прослушивания не сохранялось", noArtist: "Нет данных об исполнителе", noSong: "Нет данных о песне", noMore: "Других страниц нет. Без API-ключа результаты YouTube ограничены.", cache: "Показаны сохранённые результаты", updated: "Обновлено", addLike: "В избранное", added: "Плейлист создан", searchHistory: "Недавние запросы", clear: "Очистить"
    }
  };
  const lang = () => { try { return (typeof LANG !== "undefined" && TBL[LANG]) ? LANG : (localStorage.getItem("mu_lang") || "az"); } catch (_) { return "az"; } };
  const TBL = t;

  // ── Wrapped yeniləməsi: yeni/dəyişən mətnlər ──
  Object.assign(t.az, {
    wrappedSub: "2026-da neçə dəqiqə, hansı mahnı və ifaçıları dinlədin", minutes: "dəq", minutesWord: "dəqiqə", approx: "təxmini",
    s1Title: "2026-da bu qədər musiqi dinlədin", songsWord: "fərqli mahnı", daysWord: "gün",
    topSong: "Ən çox dinlədiyin mahnı", topArtist: "Ən çox dinlədiyin ifaçı", top5: "Top 5 mahnı", top5Artists: "Top 5 ifaçı",
    monthly: "Aylar üzrə dinləmə (dəqiqə)", activeDay: "Ən aktiv gün", activeHour: "Ən aktiv saat",
    measuredLine: "{m} dəq dəqiq ölçülüb", estimatedLine: "{e} dəq köhnə qeydlər üzrə təxmini", estimatedOnly: "Köhnə qeydlərdə müddət saxlanmayıb, ona görə dəqiqə orta mahnı uzunluğu ilə təxmin edildi.",
    siteTitle: "Saytda keçirdiyin vaxt", siteDays: "gün saytda olmusan", streakDays: "gün ardıcıl dinləmə", avgPerDay: "dəq gündə orta",
    siteSince: "Saytda keçirilən vaxt {date} tarixindən ölçülür.", siteNone: "Saytda keçirilən vaxt bu yenilənmədən etibarən ölçülür. Bir az dinlə və yenidən bax.",
    persona_night: "Gecə quşusan", persona_morning: "Səhər dinləyicisisən", persona_day: "Gündüz dinləyicisisən", persona_evening: "Axşam dinləyicisisən", personaHint: "Ən çox {h} aralığında dinləyirsən.",
    footerData: "Bu cihazdakı məlumatlar əsasında", noDuration: "Müddət məlum deyil",
    noteMeasured: "Dəqiqələr tətbiqin ölçdüyü real pleyer vaxtıdır.", noteEstimated: "Ölçmədən əvvəlki dinləmələr üçün müddət orta mahnı uzunluğu ilə təxmin edilir.",
    noteSite: "Saytda keçirilən vaxt {date} tarixindən ölçülür.", noteSiteNew: "Saytda keçirilən vaxtın ölçülməsi bu yenilənmədən başlayıb.", noteLocal: "Məlumatlar yalnız bu cihazda saxlanılır; silinmiş qeydlər bərpa olunmur."
  });
  Object.assign(t.en, {
    wrappedSub: "How many minutes, which songs and artists you played in 2026", minutes: "min", minutesWord: "minutes", approx: "estimated",
    s1Title: "You listened this much in 2026", songsWord: "different songs", daysWord: "days",
    topSong: "Your most-played song", topArtist: "Your top artist", top5: "Top 5 songs", top5Artists: "Top 5 artists",
    monthly: "Listening by month (minutes)", activeDay: "Most active day", activeHour: "Most active hour",
    measuredLine: "{m} min measured exactly", estimatedLine: "{e} min estimated from older records", estimatedOnly: "Older records did not store duration, so minutes are estimated from the average song length.",
    siteTitle: "Time you spent on the site", siteDays: "days on the site", streakDays: "day listening streak", avgPerDay: "min per day on average",
    siteSince: "Time on the site has been measured since {date}.", siteNone: "Time on the site is measured from this update onward. Listen for a while and check back.",
    persona_night: "You're a night owl", persona_morning: "You're a morning listener", persona_day: "You're a daytime listener", persona_evening: "You're an evening listener", personaHint: "You listen most between {h}.",
    footerData: "Based on data from this device", noDuration: "Duration unknown",
    noteMeasured: "Minutes are real player time measured by the app.", noteEstimated: "For listens from before measurement began, duration is estimated from the average song length.",
    noteSite: "Time on the site has been measured since {date}.", noteSiteNew: "Measuring time on the site started with this update.", noteLocal: "Data stays on this device; deleted records cannot be recovered."
  });
  Object.assign(t.ru, {
    wrappedSub: "Сколько минут, какие песни и исполнители в 2026", minutes: "мин", minutesWord: "минут", approx: "примерно",
    s1Title: "Столько музыки ты послушал в 2026", songsWord: "разных песен", daysWord: "дн.",
    topSong: "Твоя самая прослушиваемая песня", topArtist: "Твой топ-исполнитель", top5: "Топ-5 песен", top5Artists: "Топ-5 исполнителей",
    monthly: "Прослушивание по месяцам (минуты)", activeDay: "Самый активный день", activeHour: "Самый активный час",
    measuredLine: "{m} мин измерено точно", estimatedLine: "{e} мин — оценка по старым записям", estimatedOnly: "В старых записях длительность не сохранялась, поэтому минуты оценены по средней длине песни.",
    siteTitle: "Время на сайте", siteDays: "дней на сайте", streakDays: "дн. подряд слушал", avgPerDay: "мин в день в среднем",
    siteSince: "Время на сайте измеряется с {date}.", siteNone: "Время на сайте измеряется начиная с этого обновления. Послушай немного и загляни снова.",
    persona_night: "Ты ночная сова", persona_morning: "Ты слушаешь по утрам", persona_day: "Ты слушаешь днём", persona_evening: "Ты слушаешь по вечерам", personaHint: "Больше всего ты слушаешь в {h}.",
    footerData: "По данным этого устройства", noDuration: "Длительность неизвестна",
    noteMeasured: "Минуты — это реальное время плеера, измеренное приложением.", noteEstimated: "Для прослушиваний до начала измерения длительность оценена по средней длине песни.",
    noteSite: "Время на сайте измеряется с {date}.", noteSiteNew: "Измерение времени на сайте началось с этого обновления.", noteLocal: "Данные хранятся только на этом устройстве; удалённые записи не восстановить."
  });
  Object.assign(t.az, { holidaySub: "Yeni il musiqisi, günün mahnısı və bayram kolleksiyaları", countdown: "2027-yə qalan", themeOn: "Qar effektini aç", themeOff: "Qar effektini söndür", evHappy: "Yeni iliniz mübarək! 2027 başladı" });
  Object.assign(t.en, { holidaySub: "New Year music, a song of the day and festive collections", countdown: "Until 2027", themeOn: "Turn snow on", themeOff: "Turn snow off", evHappy: "Happy New Year! 2027 is here" });
  Object.assign(t.ru, { holidaySub: "Новогодняя музыка, песня дня и праздничные подборки", countdown: "До 2027", themeOn: "Включить снег", themeOff: "Выключить снег", evHappy: "С Новым годом! 2027 наступил" });
  Object.assign(t.az, { downloadVideo: "🎬 Video endir (10 san)", videoMaking: "Video hazırlanır", videoKeepOpen: "Video 10 saniyəyə hazırlanır, bu səhifəni açıq saxla", videoDone: "Video endirildi", videoFail: "Video hazırlana bilmədi", videoUnsupported: "Brauzer video endirməni dəstəkləmir" });
  Object.assign(t.en, { downloadVideo: "🎬 Download video (10 s)", videoMaking: "Making video", videoKeepOpen: "Making a 10-second video, keep this page open", videoDone: "Video downloaded", videoFail: "Could not make the video", videoUnsupported: "This browser does not support video export" });
  Object.assign(t.ru, { downloadVideo: "🎬 Скачать видео (10 с)", videoMaking: "Создаю видео", videoKeepOpen: "Создаётся видео на 10 секунд, не закрывайте страницу", videoDone: "Видео скачано", videoFail: "Не удалось создать видео", videoUnsupported: "Браузер не поддерживает экспорт видео" });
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
  .mu26-holiday{background:radial-gradient(circle at 90% -12%,rgba(30,215,96,.26),transparent 44%),radial-gradient(circle at 0% 115%,rgba(30,215,96,.12),transparent 42%),linear-gradient(135deg,#07130c,#040806 62%,#08170f);border-color:rgba(30,215,96,.34);color:#fff;padding-top:34px;box-shadow:0 14px 40px rgba(0,0,0,.35),inset 0 1px 0 rgba(30,215,96,.16)}
  .mu26-hrow{display:flex;align-items:center;gap:14px}.mu26-hrow>div{min-width:0}
  .mu26-tree{width:54px;height:54px;border-radius:16px;flex:none;display:grid;place-items:center;font-size:1.7rem;background:linear-gradient(135deg,#1ed760,#0e8f3e);box-shadow:0 8px 22px rgba(30,215,96,.35)}
  .mu26-chip{display:inline-block;margin-left:8px;padding:2px 9px;border-radius:50px;font:800 .6rem var(--fb);letter-spacing:.06em;vertical-align:middle;color:#03140a;background:#1ed760}
  .mu26-lights{position:absolute;left:0;right:0;top:0;height:24px;display:flex;justify-content:space-around;pointer-events:none;border-top:2px solid rgba(30,215,96,.3)}
  .mu26-lights i{width:8px;height:13px;margin-top:1px;border-radius:50% 50% 55% 55%;background:#1ed760;box-shadow:0 0 10px 2px rgba(30,215,96,.7);animation:mu26-twinkle 2.4s ease-in-out infinite}
  .mu26-lights i:nth-child(4n+2){background:#b9f6ca;box-shadow:0 0 10px 2px rgba(185,246,202,.6);animation-delay:-.6s}
  .mu26-lights i:nth-child(4n+3){background:#fff;box-shadow:0 0 10px 2px rgba(255,255,255,.55);animation-delay:-1.2s}
  .mu26-lights i:nth-child(4n){background:#14a845;box-shadow:0 0 10px 2px rgba(20,168,69,.7);animation-delay:-1.8s}
  @keyframes mu26-twinkle{0%,100%{opacity:1}50%{opacity:.3}}
  .mu26-holiday h2,.mu26-holiday h3{color:#fff}.mu26-holiday p{color:#a9c4b4}
  .mu26-holiday .mu26-kicker{color:#1ed760}
  #mu26-evbar{position:fixed;top:0;left:0;right:0;height:32px;z-index:905;display:flex;align-items:center;justify-content:center;gap:12px;padding:0 38px 0 12px;background:linear-gradient(90deg,#03140a,#0a2a16 50%,#03140a);border-bottom:1px solid rgba(30,215,96,.38);color:#d9f7e4;font:700 .68rem var(--fb);letter-spacing:.02em;overflow:hidden;white-space:nowrap}
  #mu26-evbar:after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;opacity:.6;background:repeating-linear-gradient(90deg,#1ed760 0 14px,transparent 14px 22px,#b9f6ca 22px 30px,transparent 30px 38px);animation:mu26-run 5s linear infinite}
  @keyframes mu26-run{to{background-position:38px 0}}
  .mu26-evt{display:inline-flex;align-items:center;gap:6px;color:#fff}
  .mu26-evc{display:inline-flex;align-items:center;gap:2px}
  .mu26-evc b{margin-left:6px;padding:1px 6px;border-radius:6px;font:800 .78rem var(--fh);font-variant-numeric:tabular-nums;color:#1ed760;background:rgba(30,215,96,.12);border:1px solid rgba(30,215,96,.28)}
  .mu26-evc i{font-style:normal;margin-left:3px;font-size:.58rem;font-weight:700;color:#8fb09d;text-transform:uppercase}
  .mu26-evx{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:1rem;line-height:1;color:#8fb09d;background:transparent;border:0;cursor:pointer}.mu26-evx:hover{color:#fff;background:rgba(30,215,96,.18)}
  body.mu-evbar{--evh:32px}
  body.mu-evbar #topbar{top:var(--evh)}
  body.mu-evbar #main{margin-top:var(--evh)}
  body.mu-evbar #mobile-search-bar,body.mu-evbar #ham-menu{top:calc(var(--nav) + var(--evh))}
  body.mu-evbar #ham-menu{max-height:calc(100vh - var(--nav) - var(--evh) - var(--pl))}
  body.mu-evbar #npw{top:calc(var(--nav) + var(--evh) + 8px)}
  body.mu-evbar .chatpanel{max-height:calc(100svh - var(--nav) - var(--evh) - var(--pl) - 80px)}
  @media(max-width:420px){.mu26-evl{display:none}.mu26-evc i{font-size:.54rem}.mu26-evc b{margin-left:4px;padding:1px 4px}#mu26-evbar{gap:8px;padding-right:32px}}
  .mu26-confetti{position:fixed;inset:0;z-index:9995;pointer-events:none;overflow:hidden}.mu26-confetti i{position:absolute;top:-16px;width:8px;height:14px;border-radius:2px;animation:mu26-conf linear forwards}
  @keyframes mu26-conf{to{transform:translate3d(36px,112vh,0) rotate(720deg)}}
  .mu26-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
  .mu26-event-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:16px}
  .mu26-event{min-height:108px;border:1px solid rgba(30,215,96,.2);border-radius:16px;padding:13px;text-align:left;background:linear-gradient(160deg,rgba(30,215,96,.09),rgba(255,255,255,.02));color:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:flex-start;gap:6px;transition:background .18s,transform .18s,border-color .18s}
  .mu26-event:hover{background:linear-gradient(160deg,rgba(30,215,96,.2),rgba(255,255,255,.04));border-color:#1ed760;transform:translateY(-2px)}.mu26-event span{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;font-size:1.05rem;background:rgba(30,215,96,.15)}.mu26-event b{font:700 .78rem var(--fh)}.mu26-event small{font-size:.63rem;line-height:1.4;color:#8fb09d}
  .mu26-btn{border:1px solid var(--bd2);border-radius:10px;padding:9px 13px;background:var(--c3);color:var(--tx);font:700 .72rem var(--fb);cursor:pointer;transition:transform .18s,background .18s}
  .mu26-btn:hover{transform:translateY(-1px);background:var(--gd)}
  .mu26-btn.primary{background:var(--g);border-color:var(--g);color:#07110a}
  .mu26-holiday .mu26-btn{background:rgba(30,215,96,.1);color:#d9f7e4;border-color:rgba(30,215,96,.3)}.mu26-holiday .mu26-btn:hover{background:rgba(30,215,96,.2)}
  .mu26-holiday .mu26-btn.primary{background:#1ed760;color:#03140a;border-color:#1ed760}
  .mu26-wrapped{display:grid;grid-template-columns:1fr auto;align-items:center;gap:6px 20px;background:radial-gradient(circle at 92% 18%,rgba(30,215,96,.28),transparent 46%),linear-gradient(135deg,#0a1a10,#040806);border-color:rgba(30,215,96,.34);color:#fff;padding:22px;box-shadow:0 14px 34px rgba(0,0,0,.35)}
  .mu26-wrapped h2{color:#fff;font-size:clamp(1.25rem,4.6vw,1.75rem);letter-spacing:-.03em}.mu26-wrapped p{color:#a9c4b4;max-width:46ch}
  .mu26-wrapped .mu26-btn{background:rgba(30,215,96,.1);border-color:rgba(30,215,96,.3);color:#d9f7e4}.mu26-wrapped .mu26-btn.primary{background:#1ed760;border-color:#1ed760;color:#03140a}
  .mu26-wbody{min-width:0}.mu26-wteaser{margin-top:12px;min-height:1.6rem;font:800 1.55rem/1 var(--fh);letter-spacing:-.03em;color:#1ed760}.mu26-wteaser small{font:600 .72rem var(--fb);letter-spacing:0;color:#a9c4b4;margin-left:7px}
  .mu26-rec{width:108px;height:108px;border-radius:50%;flex:none;background:radial-gradient(circle,#06140c 0 3.5%,#1ed760 4% 21%,transparent 21.5%),repeating-radial-gradient(circle,#03100a 0 3px,#0c2a18 3px 4px);box-shadow:0 8px 24px rgba(0,0,0,.5),0 0 0 1px rgba(30,215,96,.28);animation:mu26-spin 14s linear infinite}
  @keyframes mu26-spin{to{transform:rotate(360deg)}}
  .mu26-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:12px 0 18px}
  .mu26-genre{min-height:105px;text-align:left;padding:13px;border:1px solid var(--bd2);border-radius:15px;background:var(--c2);color:var(--tx);cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;transition:transform .2s,border-color .2s;position:relative;overflow:hidden}
  .mu26-genre:hover{transform:translateY(-3px);border-color:var(--g)}
  .mu26-genre b{font:700 .78rem var(--fh);position:relative;z-index:1}.mu26-genre small{font-size:.61rem;color:var(--t2);position:relative;z-index:1}
  .mu26-genre:after{content:"";position:absolute;width:74px;height:74px;border-radius:50%;right:-20px;top:-20px;background:var(--mu-accent,rgba(30,215,96,.12));filter:blur(2px)}
  .mu26-results{margin:6px 0 22px}.mu26-filter{width:100%;max-width:420px;padding:10px 12px;border:1px solid var(--bd2);border-radius:11px;background:var(--c2);color:var(--tx);font:600 .75rem var(--fb);outline:none}.mu26-filter:focus{border-color:var(--g)}.mu26-results-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:12px 0}.mu26-results-head h3{font:700 .95rem var(--fh);margin:0}.mu26-status{font-size:.72rem;color:var(--t2);padding:10px 2px}.mu26-more{display:block;margin:14px auto 0}
  .sbox,.msbox{position:relative}.mu26-suggest{position:absolute;z-index:5000;left:0;right:0;top:calc(100% + 6px);padding:7px;border:1px solid var(--bd2);border-radius:12px;background:var(--c1);box-shadow:0 12px 34px rgba(0,0,0,.24);max-height:270px;overflow:auto}
  .mu26-suggest button{display:block;width:100%;text-align:left;padding:9px 10px;background:transparent;border:0;border-radius:8px;color:var(--tx);font:600 .74rem var(--fb);cursor:pointer}.mu26-suggest button:hover{background:var(--c3)}
  .mu26-suggest .muted{color:var(--t3);font-size:.62rem;padding:6px 9px}
  .mu26-modal{position:fixed;inset:0;z-index:10020;background:rgba(4,6,16,.9);backdrop-filter:blur(10px);display:none;align-items:center;justify-content:center;padding:14px}
  .mu26-modal.open{display:flex}
  .mu26-dialog{width:min(100%,520px);max-height:96dvh;overflow:auto;background:var(--c1);border:1px solid var(--bd2);border-radius:22px;padding:14px;box-shadow:0 24px 80px rgba(0,0,0,.5)}
  .mu26-dialog:focus{outline:none}
  .mu26-dialog-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}.mu26-dialog-head strong{font:800 .9rem var(--fh);color:var(--tx)}
  .mu26-story-wrap{display:flex;justify-content:center}
  .mu26-story{position:relative;height:min(calc(100dvh - 310px),780px);min-height:380px;aspect-ratio:9/16;max-width:100%;border-radius:20px;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,.3);touch-action:pan-y;user-select:none;-webkit-user-select:none;transition:background .25s}
  .mu26-stage,.mu26-stage svg{display:block;width:100%;height:100%}
  .mu26-stage svg text{text-rendering:geometricPrecision}
  .mu26-spin{animation:mu26-spin 28s linear infinite}
  .mu26-progress{position:absolute;left:14px;right:14px;top:10px;display:flex;gap:4px;z-index:3;pointer-events:none}
  .mu26-progress i{flex:1;height:3px;border-radius:3px;background:currentColor;opacity:.28;transition:opacity .2s}.mu26-progress i.done{opacity:.95}
  .mu26-tap{position:absolute;top:0;bottom:0;z-index:2;width:38%;background:none;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .mu26-tap.prev{left:0}.mu26-tap.next{right:0;width:62%}.mu26-tap:focus-visible{outline:3px solid currentColor;outline-offset:-6px;border-radius:20px}
  .mu26-empty{height:100%;display:flex;align-items:center;justify-content:center;padding:28px;background:#06140c;color:#fff;text-align:left}.mu26-empty div{display:grid;gap:14px}.mu26-empty b{font:800 .7rem var(--fh);letter-spacing:.19em;color:#1ed760}.mu26-empty span{font:800 1.5rem/1.15 var(--fh);letter-spacing:-.03em}
  .mu26-story-controls{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:14px}.mu26-story-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
  .mu26-note{font-size:.65rem;line-height:1.5;color:var(--t3);margin:12px 2px 0}
  .mu26-snow{position:fixed;inset:0;z-index:9990;pointer-events:none;overflow:hidden}.mu26-flake{position:absolute;top:-24px;color:rgba(255,255,255,.76);font-size:10px;animation:mu26-fall linear infinite;text-shadow:0 0 8px rgba(255,255,255,.6)}
  @keyframes mu26-fall{to{transform:translate3d(40px,110vh,0) rotate(240deg)}}
  body.mu-holiday #topbar{border-bottom-color:rgba(30,215,96,.4)}
  body.mu-holiday .hero{border-color:rgba(30,215,96,.34);box-shadow:0 12px 40px rgba(30,215,96,.1)}
  @media(max-width:900px){.mu26-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
  @media(max-width:560px){.mu26-event-grid{grid-template-columns:1fr}.mu26-event{min-height:78px}.mu26-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.mu26-genre{min-height:90px;padding:11px}.mu26-card{padding:15px;border-radius:17px}.mu26-modal{padding:7px}.mu26-dialog{padding:10px;border-radius:16px;max-height:96dvh}.mu26-story{height:min(calc(100dvh - 290px),780px);min-height:320px}.mu26-wrapped{padding:18px}.mu26-rec{width:76px;height:76px}.mu26-story-controls{flex-wrap:wrap}}
  @media(prefers-reduced-motion:reduce){.mu26-genre,.mu26-btn{transition:none!important}.mu26-flake,.mu26-confetti{display:none!important}.mu26-lights i,#mu26-evbar:after{animation:none!important}.mu26-rec,.mu26-spin{animation:none!important}}
  `;
  document.head.appendChild(style);

  // ── New Year event: 1 dekabr → 1 yanvar geri sayım; 1 yanvar bir gün təbrik ──
  const eventStart = new Date(2026, 11, 1, 0, 0, 0, 0).getTime();
  const eventEnd = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
  const partyEnd = new Date(2027, 0, 2, 0, 0, 0, 0).getTime();
  const eventPhase = () => { const n = Date.now(); return n >= eventStart && n < eventEnd ? "count" : n >= eventEnd && n < partyEnd ? "party" : ""; };
  const eventActive = () => !!eventPhase();

  const discover = $("page-discover");
  const hero = discover.querySelector(".hero");
  const home = document.createElement("section");
  home.id = "mu26-home";
  home.className = "mu26-wrap";
  if (hero) hero.insertAdjacentElement("afterend", home);
  const icons = ["✦", "♫", "🎤", "🎸", "⚡", "♡", "🎻", "☁", "🌙", "🇦🇿"];
  const accents = ["rgba(231,193,114,.23)","rgba(234,115,170,.2)","rgba(176,115,235,.22)","rgba(235,119,90,.2)","rgba(84,191,220,.2)","rgba(236,114,153,.2)","rgba(204,179,120,.2)","rgba(98,165,202,.2)","rgba(225,144,75,.2)","rgba(65,168,135,.22)"];
  function renderHome() {
    const active = eventActive();
    home.innerHTML = `
      ${active ? `<section class="mu26-card mu26-holiday mu26-season" aria-label="${esc(L("holiday"))}">
        <div class="mu26-lights" aria-hidden="true">${"<i></i>".repeat(16)}</div>
        <div class="mu26-hrow"><div class="mu26-tree" aria-hidden="true">🎄</div><div><div class="mu26-kicker">✦ MUSIC UNIVERSE EVENT <span class="mu26-chip">2026/2027</span></div><h2>${esc(L("holiday"))}</h2></div></div>
        <p>${esc(L("holidaySub"))}</p>
        <div class="mu26-event-grid">
          <button class="mu26-event" data-mu-action="holiday-playlist"><span>🎄</span><b>${esc(L("holidayPlaylist"))}</b><small>${lang()==="en"?"Save a seasonal collection":lang()==="ru"?"Сохранить праздничную подборку":"Mövsümi kolleksiyanı saxla"}</small></button>
          <button class="mu26-event" data-mu-action="daily-song"><span>✨</span><b>${esc(L("dailySong"))}</b><small>${lang()==="en"?"Play today's selected track":lang()==="ru"?"Включить выбранную песню дня":"Bu günün seçilmiş mahnısını dinlə"}</small></button>
          <button class="mu26-event" data-mu-action="holiday-picks"><span>🎁</span><b>${esc(L("holidayPicks"))}</b><small>${lang()==="en"?"Discover festive tracks":lang()==="ru"?"Найти праздничные песни":"Bayram mahnılarını kəşf et"}</small></button>
        </div>
        <div class="mu26-actions"><button class="mu26-btn" data-mu-action="holiday-theme">${esc(document.body.classList.contains("mu-holiday") ? L("themeOff") : L("themeOn"))}</button></div>
      </section>` : ""}
      <section class="mu26-card mu26-wrapped"><div class="mu26-wbody"><h2>${esc(L("wrapped"))}</h2><p>${esc(L("wrappedSub"))}</p><div class="mu26-wteaser" id="mu26-wteaser" aria-live="polite"></div><div class="mu26-actions"><button class="mu26-btn primary" data-mu-action="wrapped">${esc(L("openWrapped"))} →</button></div></div><div class="mu26-rec" aria-hidden="true"></div></section>
      <div class="mu26-section-head"><div class="sh"><span class="dot"></span><span>${esc(L("discover"))}</span></div><p style="font-size:.72rem;color:var(--t2);margin:-5px 0 7px">${esc(L("discoverSub"))}</p></div>
      <div class="mu26-grid" id="mu26-categories"></div>
      <div class="mu26-results" id="mu26-results" style="display:none"><div class="mu26-results-head"><h3 id="mu26-results-title"></h3><div style="display:flex;align-items:center;gap:8px"><span id="mu26-results-extra" class="mu26-status"></span><button id="mu26-refresh" class="mu26-btn" type="button">↻</button></div></div><input id="mu26-category-search" class="mu26-filter" type="search" autocomplete="off"/><div id="mu26-filter-status" class="mu26-status" aria-live="polite"></div><div id="mu26-results-grid" class="grid"></div><div id="mu26-results-status" class="mu26-status" aria-live="polite"></div><div id="mu26-sentinel" style="height:1px"></div><button id="mu26-more" class="mu26-btn mu26-more" type="button" style="display:none">${esc(L("loadMore"))}</button></div>
    `;
    setTimeout(() => { try { refreshTeaser(); } catch (_) {} }, 0);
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
    if (!r.ok) throw new Error(j.detail || (window.MU_API_MSG ? MU_API_MSG(j, "search failed") : j.error) || "search failed");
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
      if (!songs.length) setStatus(status, L("noResults") + " " + ((window.MU_API_MSG && data.noticeCode ? MU_API_MSG(data) : data.notice) || (!data.needsApiKey ? "" : L("apiHint"))));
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
      if (!grid.querySelector(".card")) setStatus(status, L("noResults") + " " + ((window.MU_API_MSG && data.noticeCode ? MU_API_MSG(data) : data.notice) || (!data.needsApiKey ? "" : L("apiHint"))));
      else setStatus(status, (data.fromCache ? L("cache") + " · " : "") + (data.source === "youtube-data-api" ? "YouTube Data API · category 10" : "YouTube results · filtered music matches"));
      extra.textContent = data._cacheUpdatedAt ? `${L("updated")}: ${new Date(data._cacheUpdatedAt).toLocaleDateString(locale())}` : "";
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

  // ── New Year event: üst geri sayım zolağı, qar və konfeti ──
  let holidayCache = null;
  let snowLayer = null, evbar = null;
  const ymd = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
  const evDismissed = () => { try { return localStorage.getItem("mu_evbar_off") === ymd(); } catch (_) { return false; } };
  function removeEvbar() { if (evbar) evbar.remove(); evbar = null; document.body.classList.remove("mu-evbar"); }
  function evbarMarkup(ph) {
    const lb = lang() === "ru" ? ["дн", "ч", "мин", "сек"] : lang() === "en" ? ["d", "h", "m", "s"] : ["gün", "saat", "dəq", "san"];
    const close = `<button type="button" class="mu26-evx" data-mu-action="evbar-close" aria-label="${esc(L("close"))}">×</button>`;
    if (ph === "party") return `<span class="mu26-evt">🎆 ${esc(L("evHappy"))} 🎉</span>${close}`;
    return `<span class="mu26-evt">🎄 <span class="mu26-evl">${esc(L("countdown"))}</span></span><span class="mu26-evc">${lb.map((u, i) => `<b data-u="${i}">00</b><i>${u}</i>`).join("")}</span>${close}`;
  }
  function confetti() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try { if (sessionStorage.getItem("mu_confetti")) return; sessionStorage.setItem("mu_confetti", "1"); } catch (_) {}
    const wrap = document.createElement("div"); wrap.className = "mu26-confetti"; wrap.setAttribute("aria-hidden", "true");
    const cols = ["#1ed760", "#b9f6ca", "#ffffff", "#14a845"];
    for (let i = 0; i < 60; i++) {
      const c = document.createElement("i");
      c.style.left = (Math.random() * 100) + "%"; c.style.background = cols[i % cols.length];
      c.style.animationDelay = (Math.random() * 1.2) + "s"; c.style.animationDuration = (2.4 + Math.random() * 2) + "s"; c.style.transform = "rotate(" + Math.floor(Math.random() * 360) + "deg)";
      wrap.appendChild(c);
    }
    document.body.appendChild(wrap); setTimeout(() => wrap.remove(), 7500);
  }
  function tickCountdown() {
    const ph = eventPhase();
    if (!ph) {
      document.querySelectorAll(".mu26-season").forEach(x => x.remove());
      removeEvbar(); disableHolidayTheme(false); clearInterval(countdownTimer); return;
    }
    if (evDismissed()) { removeEvbar(); return; }
    if (!evbar) {
      evbar = document.createElement("div"); evbar.id = "mu26-evbar"; evbar.setAttribute("role", "timer");
      document.body.appendChild(evbar); document.body.classList.add("mu-evbar");
    }
    const key = ph + "|" + lang();
    if (evbar.dataset.k !== key) { evbar.dataset.k = key; evbar.innerHTML = evbarMarkup(ph); }
    if (ph === "party") { confetti(); return; }
    let ms = Math.max(0, eventEnd - Date.now());
    const days = Math.floor(ms / 86400000); ms %= 86400000;
    const hours = Math.floor(ms / 3600000); ms %= 3600000;
    const mins = Math.floor(ms / 60000), secs = Math.floor((ms % 60000) / 1000);
    [days, hours, mins, secs].forEach((n, i) => { const el = evbar.querySelector('[data-u="' + i + '"]'); if (el) el.textContent = String(n).padStart(2, "0"); });
  }
  const countdownTimer = setInterval(tickCountdown, 1000); tickCountdown();
  // Qar: bayram dövründə standart olaraq açıqdır; istifadəçi söndürsə yadda saxlanır
  function enableHolidayTheme() {
    if (!eventActive()) return;
    document.body.classList.add("mu-holiday"); try { localStorage.setItem("mu_holiday_theme", "1"); } catch (_) {}
    syncHolidayBtn();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const weak = (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    if (reduce) return;
    if (!snowLayer) {
      snowLayer = document.createElement("div"); snowLayer.className = "mu26-snow"; snowLayer.setAttribute("aria-hidden", "true"); document.body.appendChild(snowLayer);
      for (let i = 0; i < (weak ? 12 : 30); i++) {   // zəif cihazda az qar, amma bayram hissi itmir
        const f = document.createElement("span"); f.className = "mu26-flake"; f.textContent = i % 3 === 0 ? "✦" : "•";
        f.style.left = (Math.random() * 100) + "%"; f.style.fontSize = (8 + Math.random() * 10) + "px";
        f.style.animationDuration = (9 + Math.random() * 12) + "s"; f.style.animationDelay = (-Math.random() * 18) + "s"; f.style.opacity = (.3 + Math.random() * .6).toFixed(2);
        if (i % 4 === 0) f.style.color = "rgba(30,215,96,.85)";
        snowLayer.appendChild(f);
      }
    }
  }
  // Qar düyməsinin mətni həmişə cari vəziyyətə uyğun olsun (avtomatik aktivləşmə, dil dəyişikliyi, əl ilə dəyişmə)
  function syncHolidayBtn() {
    const on = document.body.classList.contains("mu-holiday");
    document.querySelectorAll('[data-mu-action="holiday-theme"]').forEach(b => { b.textContent = on ? L("themeOff") : L("themeOn"); });
  }
  function disableHolidayTheme(remember = true) {
    document.body.classList.remove("mu-holiday");
    if (remember) { try { localStorage.setItem("mu_holiday_theme", "0"); } catch (_) {} }
    snowLayer?.remove(); snowLayer = null;
    syncHolidayBtn();
  }
  try { if (eventActive() && localStorage.getItem("mu_holiday_theme") !== "0") enableHolidayTheme(); } catch (_) {}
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

  /* ═══════════════════════════════════════════════════════════════
     WRAPPED 2026 — ölçmə
     • hər yeni dinləmə "MU2026.events"-ə yazılır, pleyerin real aktiv vaxtı ölçülür (listenedMs)
     • saytda keçirilən vaxt gün-gün ayrıca "MU2026use.days" bazasına yazılır
       (açıq və aktiv tab, və ya arxa fonda mahnı çalınan vaxt; 5 dəq hərəkətsizlikdən sonra sayılmır)
  ═══════════════════════════════════════════════════════════════ */
  const AVG_TRACK_MS = 210000;           // 3,5 dəq — profil səhifəsinin də istifadə etdiyi orta mahnı uzunluğu
  const MAX_GAP_PLAY = 61000, MAX_GAP_IDLE = 5000, IDLE_MS = 300000;
  const useDb = typeof Dexie !== "undefined" ? new Dexie("MU2026use") : null;
  if (useDb) useDb.version(1).stores({ days: "&day" });
  const dayKey = ts => { const d = new Date(ts); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

  let activeMeasure = null, ticking = false, measureSequence = 0;
  let lastTick = Date.now(), lastInput = Date.now(), lastUsageFlush = Date.now(), flushing = false;
  let acc = { day: dayKey(Date.now()), site: 0, listen: 0 };
  const usageQueue = [];

  async function persistMeasure(target = activeMeasure) {
    if (!db || !target || !target.id || !target.dirty) return;
    target.dirty = false;
    await db.events.update(target.id, { listenedMs:target.listenedMs }).catch(() => { target.dirty = true; });
  }
  async function flushUsage() {
    if (!useDb || flushing) return;
    const batch = usageQueue.splice(0);
    if (acc.site > 0 || acc.listen > 0) { batch.push({ day: acc.day, site: acc.site, listen: acc.listen }); acc.site = 0; acc.listen = 0; }
    if (!batch.length) return;
    flushing = true;
    try {
      await useDb.transaction("rw", useDb.days, async () => {
        for (const b of batch) {
          const r = (await useDb.days.get(b.day)) || { day: b.day, siteMs: 0, listenMs: 0 };
          r.siteMs += Math.round(b.site); r.listenMs += Math.round(b.listen);
          await useDb.days.put(r);
        }
      });
    } catch (e) { usageQueue.unshift(...batch); }          // növbəti flush-da yenidən cəhd
    finally { flushing = false; }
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

  ["pointerdown", "keydown", "touchstart", "wheel", "scroll", "mousemove"].forEach(ev =>
    window.addEventListener(ev, () => { lastInput = Date.now(); }, { passive:true, capture:true }));

  // Saniyədə bir: gerçək keçən vaxtla (dt) hesablanır — brauzer arxa tabda taymeri yavaşlatsa da itki olmur.
  async function measureTick() {
    if (ticking) return; ticking = true;
    try {
      const now = Date.now(), dt = Math.max(0, now - lastTick); lastTick = now;
      const day = dayKey(now);
      if (day !== acc.day) { if (acc.site || acc.listen) usageQueue.push({ day:acc.day, site:acc.site, listen:acc.listen }); acc = { day, site:0, listen:0 }; }
      const current = S.list && S.list[S.idx];
      const playing = !!(S.playing && current);
      const engaged = document.visibilityState === "visible" && now - lastInput < IDLE_MS;
      if (playing || engaged) acc.site += Math.min(dt, playing ? MAX_GAP_PLAY : MAX_GAP_IDLE);
      if (playing) acc.listen += Math.min(dt, MAX_GAP_PLAY);
      if (playing && activeMeasure && activeMeasure.videoId === current.videoId) {
        activeMeasure.listenedMs += Math.min(dt, MAX_GAP_PLAY); activeMeasure.dirty = true;
        if (now - activeMeasure.lastFlush >= 3000) { activeMeasure.lastFlush = now; await persistMeasure(); }
      } else if (activeMeasure?.dirty) await persistMeasure();
      if (now - lastUsageFlush >= 5000) { lastUsageFlush = now; await flushUsage(); }
    } finally { ticking = false; }
  }
  setInterval(measureTick, 1000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { persistMeasure(); flushUsage(); } else lastTick = Date.now(); });
  window.addEventListener("pagehide", () => { persistMeasure(); flushUsage(); });

  /* ═══════════════════════════════════════════════════════════════
     WRAPPED 2026 — məlumat
  ═══════════════════════════════════════════════════════════════ */
  const locale = () => lang() === "en" ? "en-US" : lang() === "ru" ? "ru-RU" : "az-AZ";
  const AZN = {
    months: ["Yanvar","Fevral","Mart","Aprel","May","İyun","İyul","Avqust","Sentyabr","Oktyabr","Noyabr","Dekabr"],
    short: ["Yan","Fev","Mar","Apr","May","İyn","İyl","Avq","Sen","Okt","Noy","Dek"],
    days: ["Bazar","Bazar ertəsi","Çərşənbə axşamı","Çərşənbə","Cümə axşamı","Cümə","Şənbə"]
  };
  function dayLabel(ts) {
    if (lang() === "az") return AZN.days[new Date(ts).getDay()];
    try { return new Intl.DateTimeFormat(locale(), { weekday:"long" }).format(new Date(ts)); } catch (_) { return L("unknown"); }
  }
  function fmtDate(ts) {
    const d = new Date(ts);
    if (lang() === "az") return String(d.getDate()).padStart(2, "0") + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + d.getFullYear();
    return d.toLocaleDateString(locale());
  }
  function formatDuration(ms) {
    const mins = Math.max(0, Math.round(ms / 60000)), d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
    if (d) return `${fmt(d)} ${L("daysWord")} ${fmt(h)} ${L("hours")}`;
    if (h) return `${fmt(h)} ${L("hours")} ${fmt(m)} ${L("minutes")}`;
    return `${fmt(mins)} ${L("minutes")}`;
  }
  const toMin = ms => Math.round((Number(ms) || 0) / 60000);

  async function getWrappedData(range) {
    const all = !!(range && range.all);   // all:true → bütün vaxt (profil / hesabat / liderlər üçün); arqumentsiz → Wrapped 2026
    let reportRows = [], trackedRows = [], usageRows = [];
    if (reportDb) reportRows = await reportDb.events.toArray().catch(() => []);
    if (db) trackedRows = await db.events.toArray().catch(() => []);
    if (useDb && !all) { await flushUsage(); usageRows = await useDb.days.toArray().catch(() => []); }
    const year = ts => { const d = new Date(Number(ts)); return Number.isFinite(d.getTime()) && (all || d.getFullYear() === 2026); };
    reportRows = reportRows.filter(x => year(x.ts) && VID.test(x.videoId || ""));
    trackedRows = trackedRows.filter(x => year(x.ts) && VID.test(x.videoId || ""));
    usageRows = usageRows.filter(r => /^2026-\d\d-\d\d$/.test(String(r.day)));

    const events = reportRows.map(x => ({ ts:Number(x.ts), videoId:x.videoId, title:x.title || "", artist:x.artist || "", listenedMs:0, measured:false }));
    // Ölçülmüş müddətləri uyğun dinləmə hadisəsinə bağla (yazma vaxtı pəncərəsi daxilində, eyni videoId üzrə).
    const idx = new Map();
    events.forEach((ev, i) => { if (!idx.has(ev.videoId)) idx.set(ev.videoId, []); idx.get(ev.videoId).push(i); });
    for (const tr of trackedRows) {
      let nearest = -1, diff = 10001;
      for (const i of (idx.get(tr.videoId) || [])) { const d = Math.abs(events[i].ts - Number(tr.ts)); if (d < diff) { diff = d; nearest = i; } }
      const ms = Math.max(0, Number(tr.listenedMs) || 0);
      if (nearest >= 0) {
        const ev = events[nearest]; ev.listenedMs += ms; ev.measured = true;
        if (!ev.title) ev.title = tr.title || "";
        if (!ev.artist) ev.artist = tr.artist || "";
      } else {
        events.push({ ts:Number(tr.ts), videoId:tr.videoId, title:tr.title || "", artist:tr.artist || "", listenedMs:ms, measured:true });
        if (!idx.has(tr.videoId)) idx.set(tr.videoId, []);
        idx.get(tr.videoId).push(events.length - 1);
      }
    }
    // Deduplicate exact duplicate reports produced by imports / old wrappers.
    const sorted = events.sort((a, b) => a.ts - b.ts), unique = [];
    for (const e of sorted) {
      const prev = unique[unique.length - 1];
      if (prev && prev.videoId === e.videoId && Math.abs(prev.ts - e.ts) <= 2000) {
        prev.listenedMs = Math.max(prev.listenedMs, e.listenedMs); prev.measured = prev.measured || e.measured;
        if (!prev.title && e.title) prev.title = e.title;
        if (!prev.artist && e.artist) prev.artist = e.artist;
      } else unique.push({ ...e });
    }

    // Dəqiqə: ölçülmüş dinləmələr real müddətlə; ölçmədən əvvəlki qeydlər isə dinləyicinin öz orta dinləmə
    // müddəti ilə (ən azı 5 ölçülmüş dinləmə varsa), yoxsa 3,5 dəq ilə TƏXMİN edilir və belə işarələnir.
    const real = unique.filter(e => e.measured && e.listenedMs > 0);
    const avgMs = real.length >= 5 ? Math.min(300000, Math.max(120000, real.reduce((s, e) => s + e.listenedMs, 0) / real.length)) : AVG_TRACK_MS;
    let measuredMs = 0, estimatedMs = 0, estimatedPlays = 0;
    for (const e of unique) {
      if (e.measured) { e.ms = e.listenedMs; measuredMs += e.ms; }
      else { e.ms = avgMs; estimatedMs += avgMs; estimatedPlays++; }
    }

    const bySong = new Map(), byArtist = new Map(), byDay = new Map(), byHour = new Map();
    const months = Array.from({ length:12 }, (_, i) => ({ month:i + 1, count:0, ms:0 }));
    for (const e of unique) {
      const song = bySong.get(e.videoId) || { videoId:e.videoId, title:e.title || "Unknown", artist:e.artist || "", count:0, ms:0 };
      song.count++; song.ms += e.ms;
      if (e.title && song.title === "Unknown") song.title = e.title;
      if (e.artist && !song.artist) song.artist = e.artist;
      bySong.set(e.videoId, song);
      const artist = String(e.artist || "").trim();
      if (artist && !/^(youtube|unknown|youtube music)$/i.test(artist)) {
        const a = byArtist.get(artist) || { name:artist, count:0, ms:0 }; a.count++; a.ms += e.ms; byArtist.set(artist, a);
      }
      const d = new Date(e.ts), key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
      const day = byDay.get(key) || { key, count:0, ms:0 }; day.count++; day.ms += e.ms; byDay.set(key, day);
      const h = d.getHours(); byHour.set(h, (byHour.get(h) || 0) + 1);
      months[d.getMonth()].count++; months[d.getMonth()].ms += e.ms;
    }
    const topSongs = [...bySong.values()].sort((a, b) => b.count - a.count || b.ms - a.ms).slice(0, 5);
    const topArtists = [...byArtist.values()].sort((a, b) => b.count - a.count || b.ms - a.ms);
    const activeDayEntry = [...byDay.values()].sort((a, b) => b.count - a.count || b.ms - a.ms)[0] || null;
    const activeHourEntry = [...byHour.entries()].sort((a, b) => b[1] - a[1])[0] || null;
    let activeDay = L("unknown");
    if (activeDayEntry) {
      const [y, m, dd] = activeDayEntry.key.split("-").map(Number), ts = new Date(y, m - 1, dd, 12).getTime();
      activeDay = dayLabel(ts) + " · " + fmtDate(ts);
    }
    const hourNum = activeHourEntry ? activeHourEntry[0] : null;
    const activeHour = hourNum != null ? `${String(hourNum).padStart(2, "0")}:00–${String((hourNum + 1) % 24).padStart(2, "0")}:00` : L("unknown");
    // Dinləyici tipi: gün hissələri üzrə ən çox dinləmə
    const parts = { night:0, morning:0, day:0, evening:0 };
    for (const [h, c] of byHour) parts[h >= 22 || h < 5 ? "night" : h < 11 ? "morning" : h < 17 ? "day" : "evening"] += c;
    const persona = unique.length ? Object.entries(parts).sort((a, b) => b[1] - a[1])[0][0] : null;
    // Ardıcıl gün seriyası (dinləmə olan günlər)
    const dayNums = [...byDay.keys()].map(k => { const [y, m, d] = k.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); }).sort((a, b) => a - b);
    let longestStreak = 0, run = 0;
    dayNums.forEach((n, i) => { run = i && n === dayNums[i - 1] + 1 ? run + 1 : 1; if (run > longestStreak) longestStreak = run; });

    // Saytda keçirilən vaxt (yalnız bu yenilənmədən ölçülür)
    const siteRows = usageRows.filter(r => Number(r.siteMs) > 0);
    const siteMs = siteRows.reduce((s, r) => s + Number(r.siteMs), 0);
    const since = siteRows.map(r => r.day).sort()[0] || "";
    const trackingSince = since ? fmtDate(new Date(Number(since.slice(0, 4)), Number(since.slice(5, 7)) - 1, Number(since.slice(8, 10))).getTime()) : "";

    let warning = "";
    try { if (localStorage.getItem("mu_rep_seeded") === "1") warning = lang()==="en" ? "Some earlier history may be incomplete: the legacy app could only seed this log from its limited recent-history list." : lang()==="ru" ? "Ранняя история может быть неполной: прежняя версия могла перенести в журнал только ограниченный список недавних прослушиваний." : "Əvvəlki tarixçə natamam ola bilər: köhnə versiya jurnalı yalnız məhdud son dinləmə siyahısından doldura bilirdi."; } catch (_) {}

    const durationMs = measuredMs + estimatedMs;
    return {
      events:unique, total:unique.length, durationMs, measuredMs, estimatedMs, estimatedPlays,
      uniqueSongs:bySong.size, uniqueArtists:byArtist.size,
      topSongs, topArtists, activeDay, activeDayEntry, activeHour, hourNum, months, persona,
      activeDays:byDay.size, longestStreak, siteMs, siteDays:siteRows.length, trackingSince, warning,
      durationMeasured:trackedRows.length > 0
    };
  }

  /* ── Vahid dəqiqə mənbəyi ──
     Profil, dostun profili (yayımlanan xülasə), həftəlik hesabat, liderlik cədvəli, recap kartı və Wrapped
     eyni hesablamadan istifadə edir: ölçülmüş dinləmə müddəti + ölçüdən əvvəlki qeydlər üçün orta müddət. */
  const minCache = { at: 0, data: null, pending: null };
  function allData(fresh) {
    if (!fresh && minCache.data && Date.now() - minCache.at < 2000) return Promise.resolve(minCache.data);
    if (!fresh && minCache.pending) return minCache.pending;
    const p = getWrappedData({ all: true })
      .then(d => { minCache.data = d; minCache.at = Date.now(); if (minCache.pending === p) minCache.pending = null; return d; })
      .catch(e => { if (minCache.pending === p) minCache.pending = null; throw e; });
    minCache.pending = p;
    return p;
  }
  const sumRange = (events, from, to) => { let ms = 0, n = 0; for (const e of events) if (e.ts >= from && e.ts < to) { ms += e.ms; n++; } return { ms, minutes: toMin(ms), plays: n }; };
  window.MU_MINUTES = {
    fmt: n => fmt(Math.round(Number(n) || 0)),
    // { fresh:true } → keşi keçib Wrapped kartı ilə eyni anda yenidən hesablayır
    async total(o) { const d = await allData(o && o.fresh); return { ms: d.durationMs, minutes: toMin(d.durationMs), plays: d.total }; },
    async range(fromMs, toMs, o) { const d = await allData(o && o.fresh); return sumRange(d.events, Number(fromMs) || 0, toMs == null ? Infinity : Number(toMs)); },
    // Birləşmiş dinləmə hadisələri (yalnız oxumaq üçün surət): ağıllı playlistlər, Mini Wrapped və viktorina üçün
    async events(o) { const d = await allData(o && o.fresh); return d.events.map(e => ({ ts: e.ts, videoId: e.videoId, title: e.title, artist: e.artist, ms: e.ms })); },
    // Göstərilən dinləmə sayına uyğun dəqiqə (eyni orta müddətlə). Say lokal qeydlərin sayına bərabərdirsə nəticə Wrapped ilə eynidir.
    async forPlays(plays) {
      plays = Math.max(0, Number(plays) || 0);
      try { const d = await allData(); if (d.total && plays) return Math.round(d.durationMs * plays / d.total / 60000); } catch (_) {}
      return Math.round(plays * AVG_TRACK_MS / 60000);
    },
    // Sinxron təxmin (başqa istifadəçinin dinləmə sayı üçün): bu cihazın orta dinləmə müddəti, yoxdursa 3,5 dəq
    estimate(plays) {
      const d = minCache.data, avg = d && d.total ? d.durationMs / d.total : AVG_TRACK_MS;
      return Math.round(Math.max(0, Number(plays) || 0) * avg / 60000);
    }
  };

  /* ═══════════════════════════════════════════════════════════════
     WRAPPED 2026 — görünüş
     Hər slayd bir "səhnə"dir (1080×1920 koordinatlarında rəsm əmrləri). Eyni səhnə həm ekranda (SVG),
     həm də PNG ixracında (canvas) çəkilir — ona görə paylaşılan şəkil ekrandakının eynisidir.
  ═══════════════════════════════════════════════════════════════ */
  const W = 1080, H = 1920, M = 76, SLIDES = 6;
  const FAM = "Poppins,'Plus Jakarta Sans',Arial,sans-serif";
  const PAL = {   // klassik Music Universe: yaşıl + qara
    cobalt: { bg:"#06140C", ink:"#FFFFFF", accent:"#1ED760", disc:"#030C07", groove:"rgba(30,215,96,.14)", soft:"rgba(30,215,96,.16)", dot:"rgba(30,215,96,.18)" },
    coral:  { bg:"#1ED760", ink:"#03140A", accent:"#0B3D1F", disc:"#03140A", groove:"rgba(255,255,255,.14)", soft:"rgba(3,20,10,.14)", dot:"rgba(3,20,10,.14)" },
    mint:   { bg:"#040906", ink:"#FFFFFF", accent:"#1ED760", big:"#0B2416", soft:"rgba(30,215,96,.14)", dot:"rgba(255,255,255,.13)" },
    lilac:  { bg:"#0D2217", ink:"#EAFFF2", accent:"#1ED760", soft:"rgba(30,215,96,.16)", dot:"rgba(255,255,255,.13)" },
    lemon:  { bg:"#14A845", ink:"#02100A", accent:"#02100A", soft:"rgba(2,16,10,.16)", dot:"rgba(2,16,10,.15)" },
    night:  { bg:"#040906", ink:"#FFFFFF", accent:"#1ED760", bar:"#1B5233", soft:"rgba(255,255,255,.12)", dot:"rgba(255,255,255,.13)" }
  };
  const mctx = document.createElement("canvas").getContext("2d");
  function measure(str, weight, size) { mctx.font = `${weight} ${size}px ${FAM}`; return mctx.measureText(str).width; }
  function ellipsize(str, weight, size, maxW) {
    let s = String(str);
    if (measure(s, weight, size) <= maxW) return s;
    while (s.length > 1 && measure(s + "…", weight, size) > maxW) s = s.slice(0, -1);
    return s.trimEnd() + "…";
  }
  function wrapLines(str, weight, size, maxW, maxLines) {
    const words = String(str || "").split(/\s+/).filter(Boolean), lines = [];
    let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (measure(test, weight, size) > maxW && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) { const keep = lines.slice(0, maxLines); keep[maxLines - 1] = keep[maxLines - 1] + " " + lines.slice(maxLines).join(" "); lines.length = 0; lines.push(...keep); }
    return lines.map((l, i) => i === lines.length - 1 || measure(l, weight, size) > maxW ? ellipsize(l, weight, size, maxW) : l);
  }
  // Mətn əmri: sətirləri bölür, lazım olsa şriftı kiçildir. endY = son sətrin baseline-ı.
  function txt(o) {
    const weight = o.weight || 700, maxW = o.maxW || (W - 2 * M);
    let size = o.size;
    const s = String(o.s == null ? "" : o.s);
    if (o.fit) while (size > (o.min || 40) && measure(s, weight, size) > maxW) size -= 4;
    if (o.fitWords) { const longest = Math.max(1, ...s.split(/\s+/).map(w => measure(w, weight, size))); if (longest > maxW) size = Math.max(o.min || 40, Math.floor(size * maxW / longest)); }
    const lines = o.fit ? [s] : wrapLines(s, weight, size, maxW, o.lines || 1);
    const lh = Math.round(size * (o.lh || 1.15));
    return { k:"text", x:o.x, y:o.y, lines, size, weight, color:o.color, alpha:o.alpha == null ? 1 : o.alpha, align:o.align || "left", lh, ls:o.ls || 0, count:o.count, endY:o.y + (lines.length - 1) * lh };
  }
  const img = o => Object.assign({ k:"img" }, o);
  const thumb = (id, big) => big
    ? { url:`https://img.youtube.com/vi/${id}/hqdefault.jpg`, nat:[480, 360], crop:[0, .125, 1, .75] }   // 4:3 görüntüdəki qara zolaqları kəs
    : { url:`https://img.youtube.com/vi/${id}/mqdefault.jpg`, nat:[320, 180], crop:[0, 0, 1, 1] };

  // Nəhəng baş hərf: diakritik işarəsiz əsas hərf (Ş → S), yoxsa kəsilmiş işarə dollar kimi görünür.
  function baseInitial(name) {
    const ch = Array.from(String(name).trim())[0] || "♪";
    const base = ch.normalize("NFD")[0];
    return /[A-Za-z]/.test(base) ? base.toUpperCase() : ch.toUpperCase();
  }
  // Yeni il hissi: hər slaydda eyni yerdə yumşaq "qar" nöqtələri (ekran və PNG eyni görünsün deyə sabit təsadüfilik)
  function snowDots(p, ops) {
    let seed = 2027; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 30; i++) ops.push({ k:"circle", x:Math.round(rnd() * W), y:Math.round(200 + rnd() * (H - 420)), r:2 + Math.round(rnd() * 5), fill:p.dot });
  }
  function chrome(p, ops) {
    snowDots(p, ops);
    ops.push({ k:"text", x:M, y:148, lines:["MUSIC UNIVERSE"], size:28, weight:800, color:p.ink, alpha:.92, align:"left", lh:34, ls:5 });
    ops.push({ k:"text", x:W - M, y:148, lines:["2026"], size:28, weight:800, color:p.ink, alpha:.92, align:"right", lh:34, ls:3 });
    ops.push(txt({ x:M, y:1826, s:location.host, size:26, weight:600, color:p.ink, alpha:.64 }));
  }
  // Vinil lövhə. label = { thumb... , r } (üz qabığı) və ya { text, r } (sadə etiket)
  function record(cx, cy, r, p, label) {
    const g = { k:"group", spin:true, cx, cy, ops:[] };
    g.ops.push({ k:"circle", x:cx, y:cy, r, fill:p.disc });
    [.94, .88, .82, .76, .70, .64, .58, .52].forEach(f => g.ops.push({ k:"circle", x:cx, y:cy, r:r * f, stroke:p.groove, lw:2 }));
    if (label && label.url) {
      g.ops.push(img({ url:label.url, nat:label.nat, crop:label.crop, x:cx - label.r, y:cy - label.r, w:label.r * 2, h:label.r * 2, r:label.r, ph:p.accent }));
      g.ops.push({ k:"circle", x:cx, y:cy, r:label.r, stroke:p.accent, lw:6 });
    } else {
      const lr = r * .36;
      g.ops.push({ k:"circle", x:cx, y:cy, r:lr, fill:p.accent });
      if (label && label.text) g.ops.push({ k:"text", x:cx, y:cy + lr * .2, lines:[label.text], size:Math.round(lr * .5), weight:800, color:p.disc, alpha:1, align:"center", lh:10, ls:0 });
    }
    g.ops.push({ k:"circle", x:cx, y:cy, r:Math.max(7, r * .032), fill:p.bg });
    return g;
  }
  const monthShort = m => lang() === "az" ? AZN.short[m - 1] : new Date(2026, m - 1, 1).toLocaleDateString(locale(), { month:"short" }).replace(/\.$/, "");
  const monthLong = m => lang() === "az" ? AZN.months[m - 1] : new Date(2026, m - 1, 1).toLocaleDateString(locale(), { month:"long" });

  function buildScenes(d) {
    const scenes = [];
    const minWord = L("minutes");

    /* 1 — ümumi dəqiqə */
    { const p = PAL.cobalt, ops = [];
      ops.push(record(790, 1730, 500, p, {}));
      chrome(p, ops);
      ops.push(txt({ x:M, y:330, s:L("s1Title"), size:78, weight:800, color:p.ink, lines:3, lh:1.08, maxW:880 }));
      const mins = toMin(d.durationMs);
      const num = txt({ x:M, y:800, s:fmt(mins), size:300, weight:800, color:p.accent, fit:true, min:120, count:mins });
      ops.push(num);
      const unit = txt({ x:M + 4, y:886, s:L("minutesWord"), size:64, weight:700, color:p.ink });
      ops.push(unit);
      if (mins >= 60) ops.push(txt({ x:M, y:966, s:formatDuration(d.durationMs), size:42, weight:700, color:p.ink, alpha:.9 }));
      ops.push(txt({ x:M, y:1176, s:fmt(d.total), size:92, weight:800, color:p.ink, fit:true, min:50, maxW:380 }));
      ops.push(txt({ x:M, y:1226, s:L("plays"), size:30, weight:600, color:p.ink, alpha:.78, maxW:380 }));
      ops.push(txt({ x:M + 400, y:1176, s:fmt(d.uniqueSongs), size:92, weight:800, color:p.ink, fit:true, min:50, maxW:340 }));
      ops.push(txt({ x:M + 400, y:1226, s:L("songsWord"), size:30, weight:600, color:p.ink, alpha:.78, maxW:340 }));
      scenes.push({ bg:p.bg, ink:p.ink, ops });
    }

    /* 2 — ən çox dinlənən mahnı (vinil + üz qabığı) */
    { const p = PAL.coral, ops = [], s = d.topSongs[0];
      chrome(p, ops);
      ops.push(txt({ x:M, y:290, s:L("topSong"), size:54, weight:700, color:p.ink, lines:2, maxW:900 }));
      if (s) {
        ops.push(record(540, 880, 410, p, Object.assign(thumb(s.videoId, true), { r:182 })));
        const t = txt({ x:M, y:1400, s:s.title, size:68, weight:800, color:p.ink, lines:3, lh:1.1 });
        ops.push(t);
        ops.push(txt({ x:M, y:t.endY + 62, s:s.artist || L("noArtist"), size:40, weight:600, color:p.ink, alpha:.8 }));
        ops.push(txt({ x:M, y:1740, s:`${fmt(s.count)}×`, size:92, weight:800, color:p.accent, fit:true, min:50, maxW:420 }));
        ops.push(txt({ x:M + 450, y:1740, s:`${fmt(toMin(s.ms))} ${minWord}`, size:92, weight:800, color:p.accent, fit:true, min:50, maxW:478 }));
      } else {
        ops.push(record(540, 880, 410, p, { text:"2026" }));
        ops.push(txt({ x:M, y:1440, s:L("noSong"), size:56, weight:800, color:p.ink, lines:2 }));
      }
      scenes.push({ bg:p.bg, ink:p.ink, ops });
    }

    /* 3 — ən çox dinlənən ifaçı (nəhəng baş hərf) */
    { const p = PAL.mint, ops = [], a = d.topArtists[0];
      if (a) ops.push(txt({ x:W - 30, y:1650, s:baseInitial(a.name), size:900, weight:800, color:p.big, maxW:5000, align:"right" }));
      chrome(p, ops);
      ops.push(txt({ x:M, y:290, s:L("topArtist"), size:54, weight:700, color:p.ink, lines:2, maxW:900 }));
      if (a) {
        const n = txt({ x:M, y:690, s:a.name, size:150, weight:800, color:p.ink, lines:3, lh:1.03, fitWords:true, min:70 });
        ops.push(n);
        ops.push(txt({ x:M, y:1480, s:fmt(a.count), size:130, weight:800, color:p.ink, fit:true, min:60, maxW:420 }));
        ops.push(txt({ x:M, y:1540, s:L("plays"), size:34, weight:600, color:p.ink, alpha:.78 }));
        ops.push(txt({ x:M + 470, y:1480, s:fmt(toMin(a.ms)), size:130, weight:800, color:p.ink, fit:true, min:60, maxW:458 }));
        ops.push(txt({ x:M + 470, y:1540, s:L("minutesWord"), size:34, weight:600, color:p.ink, alpha:.78 }));
      } else ops.push(txt({ x:M, y:700, s:L("noArtist"), size:60, weight:800, color:p.ink, lines:3 }));
      scenes.push({ bg:p.bg, ink:p.ink, ops });
    }

    /* 4 — Top 5 mahnı */
    { const p = PAL.lilac, ops = [];
      chrome(p, ops);
      ops.push(txt({ x:M, y:290, s:L("top5"), size:64, weight:800, color:p.ink }));
      d.topSongs.forEach((s, i) => {
        const y0 = 390 + i * 276;
        ops.push(txt({ x:M, y:y0 + 128, s:String(i + 1), size:128, weight:800, color:p.ink, alpha:i === 0 ? 1 : .55, maxW:120 }));
        ops.push(img(Object.assign(thumb(s.videoId, false), { x:M + 130, y:y0, w:190, h:190, r:28, ph:p.soft })));
        const t = txt({ x:M + 354, y:y0 + 62, s:s.title, size:42, weight:700, color:p.ink, lines:2, lh:1.14, maxW:W - M - (M + 354) });
        ops.push(t);
        ops.push(txt({ x:M + 354, y:t.endY + 52, s:`${fmt(s.count)}× · ${fmt(toMin(s.ms))} ${minWord}`, size:30, weight:600, color:p.ink, alpha:.74, maxW:W - M - (M + 354) }));
      });
      if (!d.topSongs.length) ops.push(txt({ x:M, y:520, s:L("noSong"), size:54, weight:800, color:p.ink, lines:2 }));
      scenes.push({ bg:p.bg, ink:p.ink, ops });
    }

    /* 5 — Top 5 ifaçı (çubuqlar) */
    { const p = PAL.lemon, ops = [], arr = d.topArtists.slice(0, 5), max = Math.max(1, ...arr.map(x => x.count));
      chrome(p, ops);
      ops.push(txt({ x:M, y:290, s:L("top5Artists"), size:64, weight:800, color:p.ink }));
      arr.forEach((a, i) => {
        const y0 = 390 + i * 262, bx = M + 96, bw = W - M - bx;
        ops.push(txt({ x:M, y:y0 + 56, s:String(i + 1), size:60, weight:800, color:p.ink, alpha:i === 0 ? 1 : .55, maxW:90 }));
        ops.push(txt({ x:bx, y:y0 + 56, s:a.name, size:58, weight:800, color:p.ink, fit:true, min:34, maxW:bw - 190 }));
        ops.push(txt({ x:W - M, y:y0 + 56, s:fmt(a.count), size:46, weight:700, color:p.ink, align:"right", maxW:180 }));
        ops.push({ k:"rect", x:bx, y:y0 + 92, w:bw, h:26, r:13, fill:p.soft });
        ops.push({ k:"rect", x:bx, y:y0 + 92, w:Math.max(26, Math.round(bw * a.count / max)), h:26, r:13, fill:p.ink });
        ops.push(txt({ x:bx, y:y0 + 168, s:`${fmt(a.count)} ${L("plays").toLowerCase()} · ${fmt(toMin(a.ms))} ${minWord}`, size:30, weight:600, color:p.ink, alpha:.74, maxW:bw }));
      });
      if (!arr.length) ops.push(txt({ x:M, y:520, s:L("noArtist"), size:54, weight:800, color:p.ink, lines:2 }));
      scenes.push({ bg:p.bg, ink:p.ink, ops });
    }

    /* 6 — aylar üzrə ritm (dəqiqə) */
    { const p = PAL.night, ops = [];
      chrome(p, ops);
      const mh = txt({ x:M, y:290, s:L("monthly"), size:60, weight:800, color:p.ink, lines:2, lh:1.1, maxW:900 });
      ops.push(mh);
      const maxMs = Math.max(1, ...d.months.map(x => x.ms)), best = d.months.reduce((b, x) => x.ms > b.ms ? x : b, d.months[0]);
      if (best.ms > 0) ops.push(txt({ x:M, y:mh.endY + 70, s:`${monthLong(best.month)} · ${fmt(toMin(best.ms))} ${minWord}`, size:40, weight:700, color:p.accent, maxW:928 }));
      const baseY = 1190, maxH = 520, bw = 56, gap = 19;
      d.months.forEach((m, i) => {
        const x = M + i * (bw + gap), h = m.ms > 0 ? Math.max(10, Math.round(maxH * m.ms / maxMs)) : 6, top = m.ms > 0 && m === best;
        ops.push({ k:"rect", x, y:baseY - h, w:bw, h, r:10, fill:top ? p.accent : p.bar, alpha:m.ms > 0 ? 1 : .25 });
        ops.push(txt({ x:x + bw / 2, y:baseY + 46, s:monthShort(m.month), size:24, weight:600, color:p.ink, alpha:top ? 1 : .7, align:"center", maxW:bw + gap }));
      });
      ops.push(txt({ x:M, y:1360, s:L("activeDay"), size:32, weight:600, color:p.ink, alpha:.66 }));
      const dv = txt({ x:M, y:1424, s:d.activeDay, size:50, weight:800, color:p.ink, lines:2, lh:1.1 });
      ops.push(dv);
      if (d.activeDayEntry) ops.push(txt({ x:M, y:dv.endY + 50, s:`${fmt(d.activeDayEntry.count)} ${L("plays").toLowerCase()} · ${fmt(toMin(d.activeDayEntry.ms))} ${minWord}`, size:30, weight:600, color:p.ink, alpha:.74 }));
      ops.push(txt({ x:M, y:1664, s:L("activeHour"), size:32, weight:600, color:p.ink, alpha:.66 }));
      ops.push(txt({ x:M, y:1728, s:d.activeHour, size:50, weight:800, color:p.ink }));
      scenes.push({ bg:p.bg, ink:p.ink, ops });
    }

    scenes.forEach(sc => { sc.alt = textOfOps(sc.ops).slice(0, 12).join(". "); });
    return scenes;
  }
  function textOfOps(ops) {
    const out = [];
    ops.forEach(o => { if (o.k === "text" && !/^(MUSIC UNIVERSE|2026)$/.test(o.lines[0])) out.push(o.lines.join(" ")); else if (o.k === "group") out.push(...textOfOps(o.ops)); });
    return out.filter(Boolean);
  }
  async function ensureFonts() {
    if (!document.fonts || !document.fonts.load) return;
    const sample = "Əəığşİöüç0123456789";             // latin və latin-ext alt çoxluqları birlikdə yüklənsin
    try {
      await Promise.race([
        Promise.all([600, 700, 800].map(w => document.fonts.load(`${w} 64px Poppins`, sample))),
        new Promise(r => setTimeout(r, 3500))
      ]);
    } catch (_) {}
  }

  /* ── Backend 1: SVG (ekran) ── */
  const fx = n => Math.round(n * 100) / 100;
  function coverBox(o) {
    const [natW, natH] = o.nat, [cx, cy, cw, ch] = o.crop, sw = natW * cw, sh = natH * ch;
    const k = Math.max(o.w / sw, o.h / sh), vw = o.w / k, vh = o.h / k;
    const sx = natW * cx + (sw - vw) / 2, sy = natH * cy + (sh - vh) / 2;
    return { k, sx, sy, sw:vw, sh:vh, natW, natH };
  }
  function svgOps(ops, ctx) {
    return ops.map(o => {
      if (o.k === "rect") return `<rect x="${fx(o.x)}" y="${fx(o.y)}" width="${fx(o.w)}" height="${fx(o.h)}" rx="${o.r || 0}" fill="${o.fill}"${o.alpha != null && o.alpha !== 1 ? ` fill-opacity="${o.alpha}"` : ""}/>`;
      if (o.k === "circle") return `<circle cx="${fx(o.x)}" cy="${fx(o.y)}" r="${fx(o.r)}" ${o.fill ? `fill="${o.fill}"` : `fill="none" stroke="${o.stroke}" stroke-width="${o.lw || 2}"`}/>`;
      if (o.k === "img") {
        const id = "mu26c" + (ctx.n++), b = coverBox(o), rr = Math.min(o.r || 0, o.w / 2, o.h / 2);
        return `<clipPath id="${id}"><rect x="${fx(o.x)}" y="${fx(o.y)}" width="${fx(o.w)}" height="${fx(o.h)}" rx="${rr}"/></clipPath>`
          + `<rect x="${fx(o.x)}" y="${fx(o.y)}" width="${fx(o.w)}" height="${fx(o.h)}" rx="${rr}" fill="${o.ph || "#888"}" fill-opacity=".35"/>`
          + `<image href="${esc(o.url)}" x="${fx(o.x - b.sx * b.k)}" y="${fx(o.y - b.sy * b.k)}" width="${fx(b.natW * b.k)}" height="${fx(b.natH * b.k)}" preserveAspectRatio="none" clip-path="url(#${id})"/>`;
      }
      if (o.k === "group") return `<g${o.spin ? ` class="mu26-spin" style="transform-origin:${fx(o.cx)}px ${fx(o.cy)}px"` : ""}>${svgOps(o.ops, ctx)}</g>`;
      if (o.k === "text") {
        const anchor = o.align === "center" ? "middle" : o.align === "right" ? "end" : "start";
        return o.lines.map((ln, i) => `<text x="${fx(o.x)}" y="${fx(o.y + i * o.lh)}" text-anchor="${anchor}" font-size="${o.size}" font-weight="${o.weight}" fill="${o.color}"${o.alpha !== 1 ? ` fill-opacity="${o.alpha}"` : ""}${o.ls ? ` letter-spacing="${o.ls}"` : ""}${i === 0 && o.count != null ? ` data-count="${o.count}"` : ""}>${esc(ln)}</text>`).join("");
      }
      return "";
    }).join("");
  }
  function sceneToSvg(sc) {
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(sc.alt)}" style="font-family:${FAM}"><rect width="${W}" height="${H}" fill="${sc.bg}"/>${svgOps(sc.ops, { n:0 })}</svg>`;
  }

  /* ── Backend 2: canvas (PNG ixracı) ── */
  async function imageForCanvas(url) {
    if (!url) return null;
    return new Promise(resolve => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => resolve(im); im.onerror = () => resolve(null); im.src = url; setTimeout(() => resolve(null), 4000); });
  }
  function rrPath(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function paintOps(ctx, ops, imgs) {
    for (const o of ops) {
      ctx.globalAlpha = 1;
      if (o.k === "rect") { ctx.globalAlpha = o.alpha == null ? 1 : o.alpha; ctx.fillStyle = o.fill; rrPath(ctx, o.x, o.y, o.w, o.h, o.r || 0); ctx.fill(); }
      else if (o.k === "circle") { ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); } else { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw || 2; ctx.stroke(); } }
      else if (o.k === "img") {
        const rr = Math.min(o.r || 0, o.w / 2, o.h / 2);
        ctx.save(); rrPath(ctx, o.x, o.y, o.w, o.h, rr); ctx.clip();
        const im = imgs.get(o.url);
        if (im) { const b = coverBox({ ...o, nat:[im.naturalWidth || o.nat[0], im.naturalHeight || o.nat[1]] }); ctx.drawImage(im, b.sx, b.sy, b.sw, b.sh, o.x, o.y, o.w, o.h); }
        else { ctx.globalAlpha = .35; ctx.fillStyle = o.ph || "#888"; ctx.fillRect(o.x, o.y, o.w, o.h); }
        ctx.restore();
      }
      else if (o.k === "group") paintOps(ctx, o.ops, imgs);
      else if (o.k === "text") {
        ctx.font = `${o.weight} ${o.size}px ${FAM}`; ctx.fillStyle = o.color; ctx.globalAlpha = o.alpha; ctx.textAlign = o.align; ctx.textBaseline = "alphabetic";
        if ("letterSpacing" in ctx) ctx.letterSpacing = (o.ls || 0) + "px";
        o.lines.forEach((ln, i) => ctx.fillText(ln, o.x, o.y + i * o.lh));
        if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
      }
    }
    ctx.globalAlpha = 1;
  }
  function imageUrls(ops, set = new Set()) { ops.forEach(o => { if (o.k === "img") set.add(o.url); else if (o.k === "group") imageUrls(o.ops, set); }); return set; }
  async function drawSlideCanvas(index, canvas) {
    await ensureFonts();
    const sc = buildScenes(wrapped)[index];
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = sc.bg; ctx.fillRect(0, 0, W, H);
    const urls = [...imageUrls(sc.ops)];
    const imgs = new Map(await Promise.all(urls.map(async u => [u, await imageForCanvas(u)])));
    paintOps(ctx, sc.ops, imgs);
    return canvas;
  }

  /* ── Pəncərə ── */
  let wrapped = null, slideIndex = 0;
  const modal = document.createElement("div"); modal.className = "mu26-modal"; modal.id = "mu26-wrapped-modal"; modal.setAttribute("role","dialog"); modal.setAttribute("aria-modal","true"); modal.setAttribute("aria-label", "Music Wrapped 2026");
  modal.innerHTML = `<div class="mu26-dialog" tabindex="-1"><div class="mu26-dialog-head"><strong>${esc(L("wrapped"))}</strong><button class="mu26-btn" data-mu-action="close-wrapped">✕ ${esc(L("close"))}</button></div><div class="mu26-story-wrap"><div class="mu26-story" id="mu26-story"><div id="mu26-stage" class="mu26-stage"></div><div class="mu26-progress" id="mu26-progress" aria-hidden="true"></div><button class="mu26-tap prev" data-mu-action="prev" type="button" aria-label="${esc(L("previous"))}"></button><button class="mu26-tap next" data-mu-action="next" type="button" aria-label="${esc(L("next"))}"></button></div></div><div class="mu26-story-controls"><button class="mu26-btn" data-mu-action="prev">← ${esc(L("previous"))}</button><span id="mu26-slide-count" class="mu26-status" aria-live="polite"></span><button class="mu26-btn" data-mu-action="next">${esc(L("next"))} →</button></div><div class="mu26-story-actions"><button class="mu26-btn primary" data-mu-action="download-slide">${esc(L("downloadPNG"))}</button><button class="mu26-btn" data-mu-action="share-slide">${esc(L("share"))}</button><button class="mu26-btn" data-mu-action="download-all">${esc(L("downloadAll"))}</button><button class="mu26-btn" data-mu-action="download-story">${esc(L("downloadStory"))}</button><button class="mu26-btn primary" data-mu-action="download-video">${esc(L("downloadVideo"))}</button></div><p class="mu26-note" id="mu26-wrapped-note"></p></div>`;
  document.body.appendChild(modal);
  // Dil dəyişəndə pəncərənin statik mətnləri (başlıq, düymələr, aria-label) yenilənir; slayd məzmunu renderStorySlide() ilə yenilənir.
  function relabelModal() {
    modal.setAttribute("aria-label", L("wrapped"));
    const set = (sel, txt) => modal.querySelectorAll(sel).forEach(e => { e.textContent = txt; });
    const aria = (sel, txt) => modal.querySelectorAll(sel).forEach(e => e.setAttribute("aria-label", txt));
    set(".mu26-dialog-head strong", L("wrapped"));
    set('[data-mu-action="close-wrapped"]', "✕ " + L("close"));
    aria(".mu26-tap.prev", L("previous")); aria(".mu26-tap.next", L("next"));
    set('.mu26-story-controls [data-mu-action="prev"]', "← " + L("previous"));
    set('.mu26-story-controls [data-mu-action="next"]', L("next") + " →");
    set('[data-mu-action="download-slide"]', L("downloadPNG")); set('[data-mu-action="share-slide"]', L("share"));
    set('[data-mu-action="download-all"]', L("downloadAll")); set('[data-mu-action="download-story"]', L("downloadStory"));
    set('[data-mu-action="download-video"]', L("downloadVideo"));
  }
  relabelModal();
  const stage = () => $("mu26-stage");
  function showMessage(html) { stage().innerHTML = `<div class="mu26-empty">${html}</div>`; $("mu26-progress").innerHTML = ""; $("mu26-slide-count").textContent = ""; }

  function noteText(d) {
    const parts = [L("noteMeasured")];
    if (d.estimatedPlays) parts.push(L("noteEstimated"));
    parts.push(L("noteLocal"));
    if (d.warning) parts.push(d.warning);
    return parts.join(" ");
  }
  let countAnim = 0;
  function runCountUp() {
    cancelAnimationFrame(countAnim);
    const el = stage().querySelector("[data-count]");
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = Number(el.getAttribute("data-count")) || 0, t0 = performance.now(), dur = 1300;
    if (to < 2) return;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(Math.round(to * e));
      if (k < 1) countAnim = requestAnimationFrame(step);
    };
    el.textContent = fmt(0); countAnim = requestAnimationFrame(step);
  }
  function renderStorySlide() {
    if (!wrapped) return;
    const sc = buildScenes(wrapped)[slideIndex], box = $("mu26-story");
    box.style.color = sc.ink; box.style.background = sc.bg;
    stage().innerHTML = sceneToSvg(sc);
    $("mu26-progress").innerHTML = Array.from({ length:SLIDES }, (_, i) => `<i class="${i <= slideIndex ? "done" : ""}"></i>`).join("");
    $("mu26-slide-count").textContent = `${L("slide")} ${slideIndex + 1} / ${SLIDES}`;
    $("mu26-wrapped-note").textContent = noteText(wrapped);
    if (slideIndex === 0) runCountUp(); else cancelAnimationFrame(countAnim);
  }
  async function openWrapped() {
    modal.classList.add("open");
    showMessage(`<div><b>MUSIC UNIVERSE</b><span>${esc(L("wrappedLoading"))}</span></div>`);
    try {
      await ensureFonts();
      wrapped = await getWrappedData();
      if (!wrapped.total) { showMessage(`<div><b>MUSIC UNIVERSE</b><span>${esc(L("noWrapped"))}</span></div>`); $("mu26-wrapped-note").textContent = L("noteMeasured") + " " + L("noteLocal"); return; }
      slideIndex = 0; renderStorySlide();
      modal.querySelector(".mu26-dialog").focus({ preventScroll:true });
    } catch (e) { showMessage(`<div><span>${esc(L("searchFail"))}</span></div>`); console.warn("[MU2026] wrapped", e); }
  }
  function closeWrapped() { modal.classList.remove("open"); cancelAnimationFrame(countAnim); }
  modal.addEventListener("click", e => { if (e.target === modal) closeWrapped(); });
  document.addEventListener("keydown", e => { if (!modal.classList.contains("open")) return; if (e.key === "Escape") closeWrapped(); if (e.key === "ArrowRight") changeSlide(1); if (e.key === "ArrowLeft") changeSlide(-1); });
  function changeSlide(dir) { if (!wrapped) return; slideIndex = (slideIndex + dir + SLIDES) % SLIDES; renderStorySlide(); }
  // Sürüşdürmə (swipe)
  { let sx = null;
    const box = $("mu26-story");
    box.addEventListener("pointerdown", e => { sx = e.clientX; });
    box.addEventListener("pointerup", e => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) { e.preventDefault(); changeSlide(dx < 0 ? 1 : -1); box.dataset.swiped = "1"; setTimeout(() => delete box.dataset.swiped, 50); } });
    box.addEventListener("click", e => { if (box.dataset.swiped) e.stopPropagation(); }, true);
  }

  async function canvasBlob(index) {
    const c = document.createElement("canvas"); await drawSlideCanvas(index, c);
    return await new Promise((resolve, reject) => c.toBlob(b => b ? resolve(b) : reject(new Error("PNG export failed")), "image/png"));
  }
  function downloadBlob(blob, name) { const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
  async function downloadSlide() { try { const b = await canvasBlob(slideIndex); downloadBlob(b, `music-universe-wrapped-2026-${slideIndex + 1}.png`); } catch (e) { console.warn(e); toast(L("searchFail")); } }
  async function shareSlide() {
    try {
      const b = await canvasBlob(slideIndex), file = new File([b], `music-universe-wrapped-2026-${slideIndex + 1}.png`, { type:"image/png" });
      if (navigator.canShare && navigator.canShare({ files:[file] }) && navigator.share) await navigator.share({ files:[file], title:L("wrapped"), text:"Music Universe Wrapped 2026" });
      else downloadBlob(b, `music-universe-wrapped-2026-${slideIndex + 1}.png`);
    } catch (e) { if (e.name !== "AbortError") { console.warn(e); toast(L("searchFail")); } }
  }
  async function downloadAll() { for (let i = 0; i < SLIDES; i++) { const b = await canvasBlob(i); downloadBlob(b, `music-universe-wrapped-2026-${i + 1}.png`); await new Promise(r => setTimeout(r, 350)); } }
  async function downloadWholeStory() {
    const out = document.createElement("canvas"); out.width = W; out.height = H * SLIDES;
    const ctx = out.getContext("2d");
    for (let i = 0; i < SLIDES; i++) { const page = document.createElement("canvas"); await drawSlideCanvas(i, page); ctx.drawImage(page, 0, i * H); }
    const blob = await new Promise((resolve, reject) => out.toBlob(b => b ? resolve(b) : reject(new Error("PNG export failed")), "image/png"));
    downloadBlob(blob, "music-universe-wrapped-2026-full.png");
  }

  /* ── 10 saniyəlik video: slaydlar + klassik yeni il melodiyası (Jingle Bells, 1857 – ictimai mülkiyyət) ──
     Melodiya Web Audio ilə sintez olunur (heç bir səs faylı yoxdur) və canvas ilə birlikdə MediaRecorder-ə yazılır.
     Səs dinamiklərə verilmir, yəni yazılarkən musiqi pleyerini pozmur. */
  const VIDEO_SEC = 10, VW = 720, VH = 1280, VFPS = 30, BEAT = 0.38;
  const NOTE = { C3:130.81, G3:196.0, C4:261.63, E4:329.63, G4:392.0, C5:523.25, D5:587.33, E5:659.25, F5:698.46, G5:783.99 };
  // [qeyd, vuruş sayı]: "Jingle bells, jingle bells, jingle all the way…" + "…G G F D C"
  const MELODY = [["E5",1],["E5",1],["E5",2],["E5",1],["E5",1],["E5",2],["E5",1],["G5",1],["C5",1.5],["D5",.5],["E5",4],["G5",1],["G5",1],["F5",1],["D5",1],["C5",4]];
  function scheduleMelody(ctx, out, t0) {
    const master = ctx.createGain();
    master.gain.setValueAtTime(1.6, t0); master.gain.setValueAtTime(1.6, t0 + VIDEO_SEC - .9); master.gain.linearRampToValueAtTime(0, t0 + VIDEO_SEC - .02);
    master.connect(out);
    const bus = ctx.createGain(), delay = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain();
    delay.delayTime.value = .24; fb.gain.value = .28; wet.gain.value = .32;
    bus.connect(master); bus.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);
    const tone = (type, freq, t, dur, vol, atk = .008, tail = 1) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(.2, dur * tail));
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + Math.max(.2, dur * tail) + .05);
    };
    const bell = (freq, t, dur) => [[1, .26, 1.5], [2, .09, 1], [3.01, .05, .6], [4.2, .025, .35]].forEach(([m, v, k]) => tone("sine", freq * m, t, dur, v, .006, k));
    // melodiya (zınqırov / musiqi qutusu tembri)
    let beat = 0;
    MELODY.forEach(([n, b]) => { bell(NOTE[n], t0 + beat * BEAT, b * BEAT); beat += b; });
    // bas ("oom-pah"): C, G, C, G… sonda uzun C akkordu
    [["C3",0],["G3",2],["C3",4],["G3",6],["C3",8],["G3",10],["C3",12],["G3",14],["G3",16],["G3",18]].forEach(([n, b]) => tone("triangle", NOTE[n], t0 + b * BEAT, 1.6 * BEAT, .16, .01, 1));
    ["C3","C4","E4","G4"].forEach(n => tone("triangle", NOTE[n], t0 + 20 * BEAT, 4 * BEAT, n === "C3" ? .16 : .07, .02, 1.25));
    // kirşə zəngləri (sleigh bells): hər yarım vuruşda qısa səs-küy
    const len = Math.floor(ctx.sampleRate * .06), buf = ctx.createBuffer(1, len, ctx.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    for (let h = 0; h < 40; h++) {
      const t = t0 + h * BEAT / 2; if (t > t0 + 20.5 * BEAT) break;
      const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = buf; bp.type = "bandpass"; bp.frequency.value = 7200; bp.Q.value = 1.1; g.gain.value = h % 2 ? .07 : .12;
      src.connect(bp); bp.connect(g); g.connect(bus); src.start(t);
    }
  }
  function drawVideoFrame(ctx, pages, scenes, t) {
    const per = VIDEO_SEC / SLIDES, i = Math.min(SLIDES - 1, Math.max(0, Math.floor(t / per))), lt = t - i * per, TR = .32;
    const ease = k => 1 - Math.pow(1 - k, 3);
    const put = (idx, dx, z) => { ctx.save(); ctx.translate(VW / 2 + dx, VH / 2); ctx.scale(z, z); ctx.drawImage(pages[idx], -VW / 2, -VH / 2, VW, VH); ctx.restore(); };
    ctx.fillStyle = scenes[i].bg; ctx.fillRect(0, 0, VW, VH);
    if (i > 0 && lt < TR) { const k = ease(lt / TR); put(i - 1, -VW * .35 * k, 1.035); put(i, VW * (1 - k), 1); }   // köhnə sola çəkilir, yeni sağdan gəlir
    else put(i, 0, 1 + .035 * (lt / per));
    // story zolağı
    const gap = 8, m = 36, sw = (VW - m * 2 - gap * (SLIDES - 1)) / SLIDES;
    for (let j = 0; j < SLIDES; j++) {
      const x = m + j * (sw + gap), fill = j < i ? 1 : j === i ? lt / per : 0;
      ctx.globalAlpha = .28; ctx.fillStyle = scenes[i].ink; ctx.fillRect(x, 34, sw, 6);
      ctx.globalAlpha = 1; ctx.fillRect(x, 34, sw * fill, 6);
    }
    ctx.globalAlpha = 1;
    // giriş və çıxışda qaralma
    const veil = t < .4 ? 1 - t / .4 : t > VIDEO_SEC - .5 ? (t - (VIDEO_SEC - .5)) / .5 : 0;
    if (veil > 0) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, veil)})`; ctx.fillRect(0, 0, VW, VH); }
  }
  let videoBusy = false;
  async function makeVideo(onProgress) {
    // Diqqət: AudioContext istifadəçi klikindən sonra, ilk await-dən ƏVVƏL yaradılmalıdır (Safari/mobil)
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream) throw new Error("unsupported");
    const actx = new AC(); try { actx.resume && actx.resume(); } catch (_) {}
    try {
      await ensureFonts();
      const scenes = buildScenes(wrapped), pages = [];
      for (let i = 0; i < SLIDES; i++) {
        const big = document.createElement("canvas"); await drawSlideCanvas(i, big);
        const c = document.createElement("canvas"); c.width = VW; c.height = VH;
        const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(big, 0, 0, VW, VH); big.width = big.height = 0; pages.push(c);
      }
      const out = document.createElement("canvas"); out.width = VW; out.height = VH;
      const octx = out.getContext("2d"); drawVideoFrame(octx, pages, scenes, 0);
      const adest = actx.createMediaStreamDestination();
      const stream = new MediaStream([...out.captureStream(VFPS).getVideoTracks(), ...adest.stream.getAudioTracks()]);
      const mime = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(t => MediaRecorder.isTypeSupported(t)) || "";
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 5e6, audioBitsPerSecond: 128e3 } : {});
      const chunks = []; rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      const stopped = new Promise((res, rej) => { rec.onstop = res; rec.onerror = e => rej(e.error || new Error("record")); });
      scheduleMelody(actx, adest, actx.currentTime + .03);
      rec.start(250);
      const start = performance.now();
      await new Promise(resolve => {
        const step = now => {
          const t = (now - start) / 1000;
          drawVideoFrame(octx, pages, scenes, Math.min(t, VIDEO_SEC - .001)); onProgress(Math.min(1, t / VIDEO_SEC));
          if (t >= VIDEO_SEC) resolve(); else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
      rec.stop(); await stopped; stream.getTracks().forEach(tr => tr.stop());
      const type = ((rec.mimeType || mime || "video/webm").split(";")[0]) || "video/webm";
      return { blob: new Blob(chunks, { type }), ext: type.includes("mp4") ? "mp4" : "webm" };
    } finally { try { actx.close(); } catch (_) {} }
  }
  async function downloadVideo(btn) {
    if (videoBusy || !wrapped) return;
    videoBusy = true; const label = btn.textContent; btn.disabled = true; toast(L("videoKeepOpen"));
    try {
      const { blob, ext } = await makeVideo(p => { btn.textContent = `${L("videoMaking")} ${Math.round(p * 100)}%`; });
      downloadBlob(blob, `music-universe-wrapped-2026.${ext}`); toast(L("videoDone"));
    } catch (e) { console.warn("[MU2026] video", e); toast(e && e.message === "unsupported" ? L("videoUnsupported") : L("videoFail")); }
    finally { videoBusy = false; btn.disabled = false; btn.textContent = label; }
  }

  // Əsas səhifədəki Wrapped kartında qısa nəticə
  async function refreshTeaser() {
    const el = $("mu26-wteaser"); if (!el) return;
    try {
      const d = await getWrappedData();
      if (!d.total) { el.textContent = ""; return; }
      el.innerHTML = `${esc(fmt(toMin(d.durationMs)))}<small>${esc(L("minutesWord"))} · ${esc(fmt(d.total))} ${esc(L("plays").toLowerCase())}</small>`;
    } catch (_) {}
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
    if (action === "download-video") return downloadVideo(b);
    if (action === "download-story") { try { await downloadWholeStory(); } catch (err) { console.warn("[MU2026] Wrapped story export", err); toast(L("searchFail")); } return; }
    if (action === "holiday-theme") {
      if (!eventActive()) return;
      document.body.classList.contains("mu-holiday") ? disableHolidayTheme() : enableHolidayTheme();
      b.textContent = document.body.classList.contains("mu-holiday") ? L("themeOff") : L("themeOn");
    }
    if (action === "evbar-close") { try { localStorage.setItem("mu_evbar_off", ymd()); } catch (_) {} removeEvbar(); return; }
    if (action === "holiday-playlist") return createHolidayPlaylist();
    if (action === "daily-song") return playDailySong();
    if (action === "holiday-picks") return runSearch("New Year party holiday songs 2026 official audio");
  });

  // Re-render language-dependent surfaces without modifying existing translation objects.
  const setSearchPlaceholder = () => [$("sinp"),$("sinp-mobile")].filter(Boolean).forEach(x=>x.placeholder=L("search"));
  setSearchPlaceholder();   // ilk yükləmədə də dil dəyişəndəki ilə eyni mətn (əvvəl yalnız dil dəyişəndə tətbiq olunurdu)
  window.addEventListener("mu:languagechange", () => {
    renderHome(); tickCountdown(); syncHolidayBtn(); relabelModal();
    [$("mu26-more"), $("mu-search-more")].forEach(b => { if (b) b.textContent = L("loadMore"); });
    setSearchPlaceholder();
    if (modal.classList.contains("open") && wrapped) renderStorySlide();
  });
  window.MU2026 = {
    version:"1.1.0",
    search:runSearch,
    loadCategory,
    openWrapped,
    getWrappedData,
    setHolidayTheme:on=>on?enableHolidayTheme():disableHolidayTheme()
  };
})();