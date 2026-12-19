/* ═══════════════════════════════════════════════════════════
   Music Universe — quiz.js  🎯  Mahnı viktorinası  +  "Oyunlar" səhifəsinin vərəqləri (♟ Şahmat | 🎯 Viktorina)
   10 sual, hər sual 15 saniyə. Suallar öz musiqi kitabxanandan qurulur (tarixçə, bəyənilənlər, playlistlər, dinləmə jurnalı):
     • "Kim oxuyur?" — mahnının adı və üz qabığı göstərilir, ifaçını tap
     • "Mahnının adı?" — ifaçı və tədricən aydınlaşan üz qabığı göstərilir, adı tap (nə qədər tez, o qədər çox xal)
   Həftənin ən yaxşı nəticəsi dostlarla müqayisə olunur: stats/{uid}/quiz (yalnız Gizlilikdə "Statistika" açıqdırsa yazılır).
   Audio çalınmır: dinləmə statistikasına və cari musiqiyə toxunulmur.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  if (typeof S === "undefined" || typeof ldb === "undefined") return;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const lang = () => (typeof LANG === "string" && /^(az|en|ru)$/.test(LANG)) ? LANG : "az";
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} } };
  const VID = /^[A-Za-z0-9_-]{11}$/;
  const ROUND = 10, LIMIT = 15000, MIN_SONGS = 8, MIN_ARTISTS = 4;
  const TXT = {
    az: {
      tabChess: "Şahmat", tabQuiz: "Viktorina", games: "Oyunlar",
      title: "Mahnı viktorinası", intro: "Öz musiqi kitabxanandan 10 sual. Nə qədər tez cavab versən, o qədər çox xal!",
      ready: "{n} mahnı hazırdır", notEnough: "Viktorina üçün ən azı {min} fərqli mahnı (və {a} ifaçı) lazımdır. Bir az musiqi dinlə və ya mahnıları bəyən, sonra yenidən gəl", start: "Başla", again: "Yenidən oyna", home: "Əsas səhifə",
      qArtist: "Bu mahnını kim oxuyur?", qTitle: "Bu mahnının adı nədir?", progress: "Sual {i}/{n}", score: "{s} xal", time: "Vaxt bitdi!",
      correct: "Düzdür! +{p}", wrong: "Səhv", result: "Nəticə", of: "{c} / {n} düzgün", best: "Bu həftənin ən yaxşısı: {b}", newBest: "🎉 Yeni həftəlik rekord!",
      board: "Dostlarla həftəlik cədvəl", boardNone: "Hələ dostların nəticəsi yoxdur", you: "Sən", pts: "{n} xal", loading: "Yüklənir…", loadFail: "Kitabxana oxunmadı"
    },
    en: {
      tabChess: "Chess", tabQuiz: "Quiz", games: "Games",
      title: "Song quiz", intro: "10 questions built from your own music library. The faster you answer, the more points you get!",
      ready: "{n} songs ready", notEnough: "The quiz needs at least {min} different songs (and {a} artists). Listen to some music or like a few songs, then come back", start: "Start", again: "Play again", home: "Main screen",
      qArtist: "Who sings this song?", qTitle: "What is this song called?", progress: "Question {i}/{n}", score: "{s} pts", time: "Time’s up!",
      correct: "Correct! +{p}", wrong: "Wrong", result: "Result", of: "{c} / {n} correct", best: "This week’s best: {b}", newBest: "🎉 New weekly record!",
      board: "Weekly leaderboard with friends", boardNone: "No friends’ scores yet", you: "You", pts: "{n} pts", loading: "Loading…", loadFail: "Could not read your library"
    },
    ru: {
      tabChess: "Шахматы", tabQuiz: "Викторина", games: "Игры",
      title: "Музыкальная викторина", intro: "10 вопросов из вашей собственной музыкальной библиотеки. Чем быстрее ответите, тем больше очков!",
      ready: "Готово песен: {n}", notEnough: "Для викторины нужно не меньше {min} разных песен (и {a} исполнителей). Послушайте музыку или отметьте песни, затем вернитесь", start: "Начать", again: "Сыграть снова", home: "Главный экран",
      qArtist: "Кто исполняет эту песню?", qTitle: "Как называется эта песня?", progress: "Вопрос {i}/{n}", score: "{s} очк.", time: "Время вышло!",
      correct: "Верно! +{p}", wrong: "Неверно", result: "Результат", of: "{c} из {n} верно", best: "Лучший результат недели: {b}", newBest: "🎉 Новый рекорд недели!",
      board: "Недельная таблица с друзьями", boardNone: "Результатов друзей пока нет", you: "Вы", pts: "{n} очк.", loading: "Загрузка…", loadFail: "Не удалось прочитать библиотеку"
    }
  };
  const tx = (k, p) => { let s = (TXT[lang()] && TXT[lang()][k]) || TXT.az[k] || k; if (p) for (const x in p) s = s.split("{" + x + "}").join(p[x]); return s; };

  /* ── saf məntiq (testlər üçün açıqdır) ── */
  const norm = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const skipArtist = a => !a || /^(youtube|unknown|youtube music)$/i.test(String(a).trim());
  const shuffle = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function weekKey(d) { d = d || new Date(); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + "-W" + String(Math.ceil(((t - y0) / 86400000 + 1) / 7)).padStart(2, "0"); }
  function poolOk(pool) { return pool.length >= MIN_SONGS && new Set(pool.map(s => norm(s.artist))).size >= MIN_ARTISTS; }
  // pool: [{ videoId, title, artist }] → [{ type: "artist"|"title", song, options: [4 mətn], answer: indeks }]
  function makeQuestions(pool, n, rnd) {
    rnd = rnd || Math.random; n = n || ROUND;
    const songs = shuffle(pool, rnd), out = [];
    for (const song of songs) {
      if (out.length >= n) break;
      let type = rnd() < 0.5 ? "artist" : "title", opts = null;
      const tryArtist = () => {
        const seen = new Set([norm(song.artist)]), d = [];
        for (const o of shuffle(pool, rnd)) { const k = norm(o.artist); if (!k || seen.has(k)) continue; seen.add(k); d.push(o.artist); if (d.length === 3) break; }
        return d.length === 3 ? [song.artist, ...d] : null;
      };
      const tryTitle = () => {
        const seen = new Set([norm(song.title)]), d = [];
        for (const o of shuffle(pool, rnd)) { const k = norm(o.title); if (!k || seen.has(k) || norm(o.artist) === norm(song.artist)) continue; seen.add(k); d.push(o.title); if (d.length === 3) break; }
        return d.length === 3 ? [song.title, ...d] : null;
      };
      opts = type === "artist" ? tryArtist() : tryTitle();
      if (!opts) { type = type === "artist" ? "title" : "artist"; opts = type === "artist" ? tryArtist() : tryTitle(); }
      if (!opts) continue;
      const correct = opts[0], mixed = shuffle(opts, rnd);
      out.push({ type, song, options: mixed, answer: mixed.indexOf(correct) });
    }
    return out;
  }
  const points = remainingMs => 100 + Math.round(50 * Math.max(0, Math.min(1, remainingMs / LIMIT)));

  /* ── kitabxanadan mahnı toplama ── */
  const clean = s => { try { return (window.MU_FEAT && MU_FEAT.stripNoise) ? MU_FEAT.stripNoise(s) : s; } catch (_) { return s; } };
  let poolCache = null, poolAt = 0;
  async function collectPool() {
    if (poolCache && Date.now() - poolAt < 30000) return poolCache;
    const m = new Map();
    const add = r => {
      if (!r || !VID.test(r.videoId || "")) return;
      const title = String(clean(r.title) || "").trim(), artist = String(r.artist || "").trim();
      if (!title || skipArtist(artist) || /^youtube\s*:/i.test(title) || title.length > 90) return;
      m.set(r.videoId, { videoId: r.videoId, title, artist });
    };
    const safe = async f => { try { return await f(); } catch (_) { return []; } };
    (await safe(() => ldb.history.toArray())).forEach(add);
    (await safe(() => (typeof likedSongs === "function" ? likedSongs() : []))).forEach(add);
    (await safe(() => ldb.pl_songs.toArray())).forEach(add);
    (await safe(() => (window.MU_MINUTES && MU_MINUTES.events ? MU_MINUTES.events() : []))).forEach(add);
    poolCache = [...m.values()]; poolAt = Date.now();
    return poolCache;
  }

  /* ── CSS ── */
  const css = document.createElement("style");
  css.textContent = `
#mu-games-tabs{display:flex;gap:8px;margin:0 0 14px;max-width:560px;margin-left:auto;margin-right:auto}
.mu-qz-tab{flex:1;padding:10px 12px;border-radius:12px;border:1.5px solid var(--bd2);background:var(--c2);color:var(--tx);font-weight:700;font-size:.86rem;cursor:pointer;font-family:var(--fb)}
.mu-qz-tab.on{background:var(--gd);border-color:var(--g);color:var(--g)}
#mu-qz-root{max-width:560px;margin:0 auto;padding-bottom:28px}
#mu-qz-root[hidden]{display:none}
.mu-qz-card{background:var(--c1);border:1.5px solid var(--bd2);border-radius:var(--r2);padding:16px;margin-bottom:14px}
.mu-qz-card h3{font-family:var(--fh);font-size:.98rem;margin:0 0 8px}
.mu-qz-p{color:var(--t2);font-size:.84rem;line-height:1.5;margin:0 0 12px}
.mu-qz-btn{padding:11px 18px;border-radius:10px;background:var(--g);color:#000;font-weight:700;font-size:.88rem;border:none;cursor:pointer;font-family:var(--fb)}
.mu-qz-btn:hover{background:var(--g2)}.mu-qz-btn.ghost{background:var(--c2);color:var(--tx);border:1.5px solid var(--bd2)}
.mu-qz-top{display:flex;justify-content:space-between;font-size:.8rem;color:var(--t2);font-weight:700;margin-bottom:8px}
.mu-qz-bar{height:6px;border-radius:99px;background:var(--c3);overflow:hidden;margin-bottom:14px}.mu-qz-bar i{display:block;height:100%;width:100%;background:var(--g);transition:width .1s linear}
.mu-qz-art{width:min(70vw,260px);aspect-ratio:16/9;margin:0 auto 14px;border-radius:14px;overflow:hidden;background:var(--c3)}
.mu-qz-art img{width:100%;height:100%;object-fit:cover;display:block}
.mu-qz-q{text-align:center;font-weight:800;font-size:1rem;margin-bottom:6px}.mu-qz-sub{text-align:center;color:var(--t2);font-size:.9rem;margin-bottom:14px;font-weight:600;word-break:break-word}
.mu-qz-opts{display:grid;gap:8px}
.mu-qz-opt{padding:12px 14px;border-radius:12px;border:1.5px solid var(--bd2);background:var(--c2);color:var(--tx);font-size:.88rem;font-weight:600;text-align:left;cursor:pointer;font-family:var(--fb);word-break:break-word}
.mu-qz-opt:hover:not(:disabled){border-color:var(--g)}.mu-qz-opt.ok{background:rgba(30,215,96,.18);border-color:var(--g)}.mu-qz-opt.no{background:rgba(240,48,80,.14);border-color:var(--red)}
.mu-qz-fb{text-align:center;font-weight:800;min-height:1.4em;margin-top:12px;font-size:.92rem}.mu-qz-fb.ok{color:var(--g)}.mu-qz-fb.no{color:var(--red)}
.mu-qz-big{text-align:center;font-family:var(--fh);font-size:2.4rem;font-weight:800;color:var(--g);margin:6px 0}
.mu-qz-row{display:flex;align-items:center;gap:10px;padding:8px 4px;border-bottom:1px solid var(--bd)}.mu-qz-row:last-child{border:none}
.mu-qz-rk{width:22px;color:var(--t3);font-weight:800;font-size:.8rem}.mu-qz-rn{flex:1;font-weight:700;font-size:.86rem;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mu-qz-rs{color:var(--g);font-weight:800;font-size:.84rem}
`;
  document.head.appendChild(css);

  /* ── vərəqlər ── */
  const tabsEl = $("mu-games-tabs"), chessRoot = $("mu-ch-root"), qzRoot = $("mu-qz-root");
  if (!tabsEl || !qzRoot) return;
  let tab = "chess", st = null, timer = null;
  function paintTabs() {
    tabsEl.innerHTML = `<button type="button" class="mu-qz-tab${tab === "chess" ? " on" : ""}" data-tab="chess">♟ ${esc(tx("tabChess"))}</button><button type="button" class="mu-qz-tab${tab === "quiz" ? " on" : ""}" data-tab="quiz">🎯 ${esc(tx("tabQuiz"))}</button>`;
  }
  function show(t) {
    tab = t === "quiz" ? "quiz" : "chess";
    if (chessRoot) chessRoot.hidden = tab !== "chess";
    qzRoot.hidden = tab !== "quiz";
    paintTabs();
    if (tab === "quiz" && !st) renderStart(); else if (tab !== "quiz") stopTimer();
  }
  tabsEl.addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (b) show(b.dataset.tab); });

  /* ── başlanğıc ekranı ── */
  async function renderStart() {
    stopTimer(); st = null;
    qzRoot.innerHTML = `<div class="mu-qz-card"><p class="mu-qz-p">${esc(tx("loading"))}</p></div>`;
    let pool = []; try { pool = await collectPool(); } catch (_) {}
    if (tab !== "quiz" || st) return;
    const ok = poolOk(pool), best = bestThisWeek();
    qzRoot.innerHTML = `<div class="mu-qz-card"><h3>🎯 ${esc(tx("title"))}</h3><p class="mu-qz-p">${esc(tx("intro"))}</p>` +
      (ok ? `<p class="mu-qz-p" style="color:var(--g);font-weight:700">${esc(tx("ready", { n: pool.length }))}${best ? " · " + esc(tx("best", { b: best })) : ""}</p><button class="mu-qz-btn" type="button" data-qz="start">▶ ${esc(tx("start"))}</button>`
        : `<p class="mu-qz-p">${esc(tx("notEnough", { min: MIN_SONGS, a: MIN_ARTISTS }))}</p>`) +
      `</div><div class="mu-qz-card" id="mu-qz-board"></div>`;
    paintBoard();
  }

  /* ── oyun ── */
  async function start() {
    const pool = await collectPool();
    if (!poolOk(pool)) { renderStart(); return; }
    const qs = makeQuestions(pool, ROUND);
    if (qs.length < 5) { renderStart(); return; }
    st = { qs, i: 0, score: 0, correct: 0, t0: 0, locked: false };
    renderQuestion();
  }
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
  function renderQuestion() {
    stopTimer();
    const q = st.qs[st.i], thumb = "https://i.ytimg.com/vi/" + q.song.videoId + "/mqdefault.jpg";
    const blur = q.type === "title";
    qzRoot.innerHTML = `<div class="mu-qz-card"><div class="mu-qz-top"><span>${esc(tx("progress", { i: st.i + 1, n: st.qs.length }))}</span><span>${esc(tx("score", { s: st.score }))}</span></div>
<div class="mu-qz-bar"><i id="mu-qz-t"></i></div>
<div class="mu-qz-art"><img id="mu-qz-img" src="${esc(thumb)}" alt="" referrerpolicy="no-referrer" style="${blur ? "filter:blur(18px);transform:scale(1.15)" : ""}" onerror="this.style.visibility='hidden'"></div>
<div class="mu-qz-q">${esc(tx(q.type === "artist" ? "qArtist" : "qTitle"))}</div>
<div class="mu-qz-sub">${esc(q.type === "artist" ? q.song.title : q.song.artist)}</div>
<div class="mu-qz-opts">${q.options.map((o, i) => `<button type="button" class="mu-qz-opt" data-qz="ans" data-i="${i}">${esc(o)}</button>`).join("")}</div>
<div class="mu-qz-fb" id="mu-qz-fb"></div></div>`;
    st.locked = false; st.t0 = Date.now();
    timer = setInterval(() => {
      const left = LIMIT - (Date.now() - st.t0), bar = $("mu-qz-t"), img = $("mu-qz-img");
      if (bar) bar.style.width = Math.max(0, left / LIMIT * 100) + "%";
      if (img && blur) { const b = Math.max(0, 18 * left / LIMIT); img.style.filter = "blur(" + b.toFixed(1) + "px)"; img.style.transform = "scale(" + (1 + 0.15 * left / LIMIT).toFixed(3) + ")"; }
      if (left <= 0) answer(-1);
    }, 100);
  }
  function answer(i) {
    if (!st || st.locked) return; st.locked = true; stopTimer();
    const q = st.qs[st.i], left = LIMIT - (Date.now() - st.t0), ok = i === q.answer;
    const img = $("mu-qz-img"); if (img) { img.style.filter = "none"; img.style.transform = "none"; }
    qzRoot.querySelectorAll(".mu-qz-opt").forEach((b, k) => { b.disabled = true; if (k === q.answer) b.classList.add("ok"); else if (k === i) b.classList.add("no"); });
    const fb = $("mu-qz-fb");
    if (ok) { const p = points(left); st.score += p; st.correct++; fb.className = "mu-qz-fb ok"; fb.textContent = tx("correct", { p }); }
    else { fb.className = "mu-qz-fb no"; fb.textContent = i < 0 ? tx("time") : tx("wrong"); }
    setTimeout(() => { if (!st) return; st.i++; if (st.i >= st.qs.length) finish(); else renderQuestion(); }, 1400);
  }

  /* ── nəticə və həftəlik cədvəl ── */
  function bestThisWeek() { try { const j = JSON.parse(ls.get("mu_quiz_best") || "null"); return j && j.week === weekKey() ? j.best : 0; } catch (_) { return 0; } }
  function finish() {
    const { score, correct, qs } = st, prev = bestThisWeek(), isBest = score > prev;
    if (isBest) ls.set("mu_quiz_best", JSON.stringify({ week: weekKey(), best: score }));
    publish(isBest ? score : prev);
    qzRoot.innerHTML = `<div class="mu-qz-card" style="text-align:center"><h3>🎯 ${esc(tx("result"))}</h3><div class="mu-qz-big">${esc(tx("score", { s: score }))}</div><p class="mu-qz-p">${esc(tx("of", { c: correct, n: qs.length }))}${isBest && prev ? "<br>" + esc(tx("newBest")) : ""}<br>${esc(tx("best", { b: Math.max(score, prev) }))}</p><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="mu-qz-btn" type="button" data-qz="start">↻ ${esc(tx("again"))}</button><button class="mu-qz-btn ghost" type="button" data-qz="home">${esc(tx("home"))}</button></div></div><div class="mu-qz-card" id="mu-qz-board"></div>`;
    st = null; paintBoard();
  }
  const privOn = () => { try { return typeof window.MU_PRIV_ON === "function" ? !!window.MU_PRIV_ON("stats") : true; } catch (_) { return true; } };
  function publish(best) {
    try {
      if (typeof fbD === "undefined" || !fbD || !S.user || !privOn() || !(best > 0)) return;
      fbD.ref("stats/" + S.user.uid + "/quiz").set({ week: weekKey(), best, updated: Date.now() }).catch(() => {});
    } catch (_) {}
  }
  async function paintBoard() {
    const el = $("mu-qz-board"); if (!el) return;
    const rows = [], wk = weekKey(), mine = bestThisWeek();
    if (mine > 0) rows.push({ name: tx("you"), score: mine, me: true });
    try {
      if (typeof fbD !== "undefined" && fbD && S.user) {
        const fr = Object.values(S.friends || {}).filter(f => f && f.uid).slice(0, 30);
        await Promise.all(fr.map(async f => {
          try { const v = (await fbD.ref("stats/" + f.uid + "/quiz").get()).val(); if (v && v.week === wk && typeof v.best === "number" && v.best > 0 && v.best < 100000) rows.push({ name: f.name || f.displayName || "?", score: Math.round(v.best) }); } catch (_) {}
        }));
      }
    } catch (_) {}
    if (!$("mu-qz-board")) return;
    rows.sort((a, b) => b.score - a.score);
    el.innerHTML = `<h3>🏆 ${esc(tx("board"))}</h3>` + (rows.length > (mine > 0 ? 1 : 0) ? rows.slice(0, 10).map((r, i) => `<div class="mu-qz-row"><span class="mu-qz-rk">${i + 1}</span><span class="mu-qz-rn"${r.me ? ' style="color:var(--g)"' : ""}>${esc(r.name)}</span><span class="mu-qz-rs">${esc(tx("pts", { n: r.score }))}</span></div>`).join("") : `<p class="mu-qz-p" style="margin:0">${esc(tx("boardNone"))}</p>`);
  }

  qzRoot.addEventListener("click", e => {
    const b = e.target.closest("[data-qz]"); if (!b) return;
    const a = b.dataset.qz;
    if (a === "start") start(); else if (a === "home") renderStart(); else if (a === "ans") answer(+b.dataset.i);
  });
  window.addEventListener("mu:languagechange", () => { paintTabs(); if (tab === "quiz" && !st) renderStart(); });
  show("chess");
  window.MU_GAMES = { show };
  window.MU_QUIZ = { makeQuestions, poolOk, points, weekKey, norm };
})();
