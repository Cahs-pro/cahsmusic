/* ═══════════════════════════════════════════════════════════
   Music Universe — chess.js  ♟  Şahmat
   1) Kompüterə qarşı (4 səviyyə, geri alma, məsləhət) — oyun cihazda saxlanır
   2) Dostla (yazışma tipli oyun): Firebase `chess/{gid}`, hər hərəkətdən sonra rəqibə push
   3) Hərəkət tarixçəsi, gəzinti (⏮ ◀ ▶ ⏭), lövhəni çevirmə, PGN kopyalama

   Qaydalar chess-engine.js-dədir (perft ilə yoxlanıb). Onlayn oyun serverdə yalnız UCI sətri saxlayır:
   hər iki tərəf mövqeyi bu sətirdən özü bərpa edir, qanunsuz hərəkət (hiylə) varsa oyun "pozulub" kimi göstərilir.
   Mövcud heç bir funksiya dəyişdirilmir: yalnız #page-chess səhifəsi və menyu bəndi əlavə olunub.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  if (typeof S === "undefined" || !window.MU_CHESS_ENGINE) return;
  const E = window.MU_CHESS_ENGINE;

  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const lang = () => (typeof LANG === "string" && /^(az|en|ru)$/.test(LANG)) ? LANG : "az";
  const say = m => { try { toast(m); } catch (_) {} };
  const GID_RE = /^[A-Za-z0-9_-]{6,40}$/;
  const db = () => (typeof fbD !== "undefined" && fbD && typeof FB !== "undefined" && FB) ? fbD : null;
  const me = () => (S.user && S.user.uid) || null;
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} }, del: k => { try { localStorage.removeItem(k); } catch (_) {} } };

  /* ── Tərcümələr ── */
  const TXT = {
    az: {
      title: "Şahmat", games: "Oyunlar", vsAi: "Kompüterə qarşı", vsFriend: "Dostla oyna", myGames: "Oyunlarım", level: "Səviyyə", yourColor: "Rəngin",
      lv1: "Asan", lv2: "Orta", lv3: "Çətin", lv4: "Usta", cW: "Ağ", cB: "Qara", cR: "Təsadüfi", start: "Başla", resume: "Davam et",
      yourMove: "Sənin növbən", oppMove: "Rəqibin növbəsi", thinking: "Kompüter düşünür…", check: "Şah!", back: "Oyunlar",
      resign: "Təslim ol", resignQ: "Təslim olmaq istəyirsən?", resignOk: "Təslim ol", keep: "Davam et", draw: "Bərabərlik təklif et", drawSent: "Təklif göndərildi",
      drawOffered: "{name} bərabərlik təklif edir", drawAccept: "Qəbul et", drawDecline: "Rədd et", undo: "Geri al", flip: "Çevir", hint: "Məsləhət", newGame: "Yeni oyun",
      pgn: "PGN kopyala", pgnCopied: "PGN kopyalandı", noMoves: "Hələ hərəkət yoxdur", thinkingHint: "Məsləhət axtarılır…",
      youWon: "Qalib gəldin! 🎉", youLost: "Məğlub oldun", oppResigned: "Rəqib təslim oldu — qalib gəldin! 🎉", youResigned: "Təslim oldun",
      d_stalemate: "Bərabərlik: pat", d_insufficient: "Bərabərlik: material çatışmır", d_fiftymove: "Bərabərlik: 50 hərəkət qaydası", d_repetition: "Bərabərlik: üçqat təkrar", d_agreement: "Bərabərlik: razılaşma",
      mate: "Mat", pickFriend: "Kiminlə oynayaq?", noFriends: "Hələ dostun yoxdur. Sosial bölməsindən dost əlavə et.", signin: "Dostla oynamaq üçün daxil ol", close: "Bağla",
      inviteSent: "♟ Dəvət göndərildi", inviteFrom: "{name} səni şahmata dəvət edir", waitFor: "{name} cavab verənə qədər gözlənilir", accept: "Qəbul et", decline: "Rədd et", cancel: "Dəvəti ləğv et",
      stInvited: "Səni dəvət edir", stWaiting: "Cavab gözlənilir", stMine: "Sənin növbən", stTheirs: "Rəqibin növbəsi", stWon: "Qalib gəldin", stLost: "Məğlub oldun", stDraw: "Bərabərə",
      noGames: "Hələ dostla oyunun yoxdur", delGame: "Oyunu sil", delQ: "Bu oyun silinsin?", notFound: "Oyun tapılmadı və ya silinib", moveFail: "Hərəkət göndərilmədi. Yenidən cəhd et",
      broken: "Bu oyundakı hərəkətlər pozulub (qanunsuz hərəkət). Təslim ola və ya oyunu silə bilərsən", promo: "Fiqur seç", you: "Sən", wn: "Ağ", bn: "Qara", offline: "Firebase qoşulmayıb",
      noOpen: "Açıq oyun", as: "{c} ilə", sideW: "ağ", sideB: "qara", resumeInfo: "Yarımçıq oyun var", aiName: "Kompüter ({l})", reviewing: "Tarixçə: {n}/{m}", live: "Canlı vəziyyətə qayıt"
    },
    en: {
      title: "Chess", games: "Games", vsAi: "Play the computer", vsFriend: "Play a friend", myGames: "My games", level: "Level", yourColor: "Your colour",
      lv1: "Easy", lv2: "Medium", lv3: "Hard", lv4: "Master", cW: "White", cB: "Black", cR: "Random", start: "Start", resume: "Resume",
      yourMove: "Your move", oppMove: "Opponent's move", thinking: "Computer is thinking…", check: "Check!", back: "Games",
      resign: "Resign", resignQ: "Do you want to resign?", resignOk: "Resign", keep: "Keep playing", draw: "Offer a draw", drawSent: "Offer sent",
      drawOffered: "{name} offers a draw", drawAccept: "Accept", drawDecline: "Decline", undo: "Undo", flip: "Flip", hint: "Hint", newGame: "New game",
      pgn: "Copy PGN", pgnCopied: "PGN copied", noMoves: "No moves yet", thinkingHint: "Looking for a hint…",
      youWon: "You won! 🎉", youLost: "You lost", oppResigned: "Your opponent resigned — you won! 🎉", youResigned: "You resigned",
      d_stalemate: "Draw: stalemate", d_insufficient: "Draw: insufficient material", d_fiftymove: "Draw: fifty-move rule", d_repetition: "Draw: threefold repetition", d_agreement: "Draw: agreement",
      mate: "Checkmate", pickFriend: "Who do you want to play?", noFriends: "You have no friends yet. Add some in the Social tab.", signin: "Sign in to play a friend", close: "Close",
      inviteSent: "♟ Invitation sent", inviteFrom: "{name} invites you to a chess game", waitFor: "Waiting for {name} to answer", accept: "Accept", decline: "Decline", cancel: "Cancel invitation",
      stInvited: "Invites you", stWaiting: "Waiting for answer", stMine: "Your move", stTheirs: "Opponent's move", stWon: "You won", stLost: "You lost", stDraw: "Draw",
      noGames: "No games with friends yet", delGame: "Delete game", delQ: "Delete this game?", notFound: "Game not found or deleted", moveFail: "The move was not sent. Try again",
      broken: "The moves in this game are corrupted (illegal move). You can resign or delete the game", promo: "Choose a piece", you: "You", wn: "White", bn: "Black", offline: "Firebase is not connected",
      noOpen: "Open game", as: "as {c}", sideW: "white", sideB: "black", resumeInfo: "You have an unfinished game", aiName: "Computer ({l})", reviewing: "History: {n}/{m}", live: "Back to the live position"
    },
    ru: {
      title: "Шахматы", games: "Игры", vsAi: "Против компьютера", vsFriend: "Играть с другом", myGames: "Мои партии", level: "Уровень", yourColor: "Ваш цвет",
      lv1: "Лёгкий", lv2: "Средний", lv3: "Сложный", lv4: "Мастер", cW: "Белые", cB: "Чёрные", cR: "Случайно", start: "Начать", resume: "Продолжить",
      yourMove: "Ваш ход", oppMove: "Ход соперника", thinking: "Компьютер думает…", check: "Шах!", back: "Партии",
      resign: "Сдаться", resignQ: "Вы хотите сдаться?", resignOk: "Сдаться", keep: "Продолжить игру", draw: "Предложить ничью", drawSent: "Предложение отправлено",
      drawOffered: "{name} предлагает ничью", drawAccept: "Принять", drawDecline: "Отклонить", undo: "Отменить ход", flip: "Перевернуть", hint: "Подсказка", newGame: "Новая партия",
      pgn: "Копировать PGN", pgnCopied: "PGN скопирован", noMoves: "Ходов пока нет", thinkingHint: "Ищу подсказку…",
      youWon: "Вы победили! 🎉", youLost: "Вы проиграли", oppResigned: "Соперник сдался — вы победили! 🎉", youResigned: "Вы сдались",
      d_stalemate: "Ничья: пат", d_insufficient: "Ничья: недостаточно материала", d_fiftymove: "Ничья: правило 50 ходов", d_repetition: "Ничья: троекратное повторение", d_agreement: "Ничья: по соглашению",
      mate: "Мат", pickFriend: "С кем сыграем?", noFriends: "У вас пока нет друзей. Добавьте их в разделе «Социальное».", signin: "Войдите, чтобы играть с другом", close: "Закрыть",
      inviteSent: "♟ Приглашение отправлено", inviteFrom: "{name} приглашает вас сыграть в шахматы", waitFor: "Ждём ответа от {name}", accept: "Принять", decline: "Отклонить", cancel: "Отменить приглашение",
      stInvited: "Приглашает вас", stWaiting: "Ждём ответа", stMine: "Ваш ход", stTheirs: "Ход соперника", stWon: "Вы победили", stLost: "Вы проиграли", stDraw: "Ничья",
      noGames: "Партий с друзьями пока нет", delGame: "Удалить партию", delQ: "Удалить эту партию?", notFound: "Партия не найдена или удалена", moveFail: "Ход не отправлен. Попробуйте снова",
      broken: "Ходы в этой партии повреждены (недопустимый ход). Можно сдаться или удалить партию", promo: "Выберите фигуру", you: "Вы", wn: "Белые", bn: "Чёрные", offline: "Firebase не подключён",
      noOpen: "Открытая партия", as: "за {c}", sideW: "белых", sideB: "чёрных", resumeInfo: "Есть незавершённая партия", aiName: "Компьютер ({l})", reviewing: "История: {n}/{m}", live: "Вернуться к текущей позиции"
    }
  };
  const tx = (k, p) => { let s = (TXT[lang()] && TXT[lang()][k]) || TXT.az[k] || k; if (p) for (const x in p) s = s.split("{" + x + "}").join(p[x]); return s; };

  /* ── Sabitlər ── */
  const GLYPH = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
  const gl = p => GLYPH[p.toLowerCase()] + "\uFE0E";
  const AI_KEY = "mu_chess_ai";

  /* ── Vəziyyət ── */
  const C = {
    view: "home",            // home | game
    mode: null,              // ai | online
    game: null, flip: false, sel: -1, targets: [], rev: null,       // rev: baxış indeksi (null = canlı)
    busy: false, hint: null, promo: null,
    ai: { level: 2, my: "w", pick: "w" },
    on: null,                // { gid, data, ref, off, my, prevN }
    list: { w: {}, b: {} }, listOff: [], uid: null, setup: { level: 2, color: "r" }
  };

  /* ───────── CSS ───────── */
  const css = document.createElement("style");
  css.textContent = `
#mu-ch-root{max-width:560px;margin:0 auto;padding-bottom:28px}
.mu-ch-card{background:var(--c1);border:1.5px solid var(--bd2);border-radius:var(--r2);padding:16px;margin-bottom:14px}
.mu-ch-card h3{font-family:var(--fh);font-size:.95rem;margin:0 0 12px;display:flex;align-items:center;gap:8px}
.mu-ch-row{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px;align-items:center}
.mu-ch-lbl{font-size:.72rem;color:var(--t2);font-weight:700;letter-spacing:.04em;text-transform:uppercase;margin:0 0 7px}
.mu-ch-chip{padding:7px 13px;border-radius:999px;border:1.5px solid var(--bd2);background:var(--c2);color:var(--tx);font-size:.8rem;font-weight:600;cursor:pointer;font-family:var(--fb)}
.mu-ch-chip.on{background:var(--gd);border-color:var(--g);color:var(--g)}
.mu-ch-btn{padding:10px 16px;border-radius:10px;background:var(--g);color:#000;font-weight:700;font-size:.85rem;border:none;cursor:pointer;font-family:var(--fb)}
.mu-ch-btn:hover{background:var(--g2)}.mu-ch-btn:disabled{opacity:.5;cursor:default}
.mu-ch-btn.ghost{background:var(--c2);color:var(--tx);border:1.5px solid var(--bd2)}.mu-ch-btn.ghost:hover{background:var(--c3)}
.mu-ch-btn.red{background:rgba(240,48,80,.12);color:var(--red);border:1.5px solid rgba(240,48,80,.25)}
.mu-ch-btn.sm{padding:7px 11px;font-size:.76rem;border-radius:9px}
.mu-ch-g{display:flex;align-items:center;gap:11px;padding:11px 12px;border-radius:12px;background:var(--c2);border:1.5px solid var(--bd);margin-bottom:8px;cursor:pointer}
.mu-ch-g:hover{border-color:var(--bd2)}
.mu-ch-av{width:38px;height:38px;border-radius:50%;background:var(--c4);display:flex;align-items:center;justify-content:center;font-weight:800;color:var(--g);flex:0 0 auto;overflow:hidden}
.mu-ch-av img{width:100%;height:100%;object-fit:cover}
.mu-ch-gi{flex:1;min-width:0}.mu-ch-gn{font-weight:700;font-size:.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mu-ch-gs{font-size:.74rem;color:var(--t2);margin-top:2px}.mu-ch-gs.hot{color:var(--g);font-weight:700}
.mu-ch-x{background:none;border:none;color:var(--t3);font-size:1rem;cursor:pointer;padding:4px 8px}
.mu-ch-bar{display:flex;align-items:center;gap:10px;padding:6px 4px;min-height:44px}
.mu-ch-bn{font-weight:700;font-size:.86rem;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mu-ch-cap{font-size:1rem;line-height:1;letter-spacing:-2px;color:var(--t2);white-space:nowrap}
.mu-ch-cap .w{color:#fff;text-shadow:0 0 1px #000,0 0 2px #000}.mu-ch-cap .b{color:#1a1a22;text-shadow:0 0 1px rgba(255,255,255,.5)}
.mu-ch-adv{font-size:.74rem;color:var(--g);font-weight:700;min-width:24px}
.mu-ch-turn{width:9px;height:9px;border-radius:50%;background:var(--t3);flex:0 0 auto}.mu-ch-turn.on{background:var(--g);box-shadow:0 0 0 3px var(--gd)}
.mu-ch-bw{position:relative;width:100%;max-width:520px;margin:0 auto}
.mu-ch-board{display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);aspect-ratio:1;width:100%;border-radius:10px;overflow:hidden;border:2px solid var(--c4);user-select:none;-webkit-user-select:none;touch-action:manipulation}
.mu-cs{position:relative;display:flex;align-items:center;justify-content:center;padding:0;border:none;background:#eaeed2;cursor:pointer;font-family:"Segoe UI Symbol","Noto Sans Symbols 2","Noto Sans Symbols","Apple Symbols","DejaVu Sans","Arial Unicode MS",sans-serif;line-height:1;min-width:0;min-height:0;container-type:size}
.mu-cs.dk{background:#5d8d52}
.mu-cs.lm::before{content:"";position:absolute;inset:0;background:rgba(255,215,64,.42)}
.mu-cs.sel::before{content:"";position:absolute;inset:0;background:rgba(255,235,59,.6)}
.mu-cs.hint::before{content:"";position:absolute;inset:0;background:rgba(59,130,246,.5)}
.mu-cs.chk{background:radial-gradient(circle,#ff3b3b 0%,#ff3b3b 38%,transparent 78%),#eaeed2}.mu-cs.dk.chk{background:radial-gradient(circle,#ff3b3b 0%,#ff3b3b 38%,transparent 78%),#5d8d52}
.mu-cs.tg::after{content:"";position:absolute;width:30%;height:30%;border-radius:50%;background:rgba(20,40,20,.32)}
.mu-cs.tg.cp::after{width:88%;height:88%;background:none;border:5px solid rgba(20,40,20,.32)}
.mu-cp{position:relative;z-index:1;font-size:78cqmin;line-height:1}
.mu-cp.w{color:#fff;text-shadow:0 0 1px #000,0 0 2px #000,0 0 3px rgba(0,0,0,.65)}
.mu-cp.b{color:#16161d;text-shadow:0 0 1px rgba(255,255,255,.7),0 0 2px rgba(255,255,255,.35)}
.mu-cc{position:absolute;z-index:2;font-size:max(9px,17cqmin);font-weight:800;line-height:1;pointer-events:none;opacity:.85;color:#5d8d52}
.mu-cs.dk .mu-cc{color:#eaeed2}.mu-cc.rk{top:4%;left:5%}.mu-cc.fl{bottom:4%;right:6%}
.mu-ch-promo{position:absolute;inset:0;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;border-radius:10px;z-index:5;padding:12px}
.mu-ch-promo[hidden]{display:none}
.mu-ch-promo b{width:100%;text-align:center;font-size:.8rem;color:#fff}
.mu-ch-promo button{width:19%;aspect-ratio:1;border-radius:12px;border:2px solid var(--bd2);background:var(--c2);font-size:clamp(28px,9vw,50px);line-height:1;cursor:pointer;font-family:"Segoe UI Symbol","Noto Sans Symbols 2","Apple Symbols","DejaVu Sans",sans-serif}
.mu-ch-promo button.w{color:#fff;text-shadow:0 0 2px #000,0 0 3px #000}.mu-ch-promo button.b{color:#16161d;text-shadow:0 0 1px rgba(255,255,255,.7)}
.mu-ch-status{text-align:center;font-weight:700;font-size:.9rem;margin:10px 0 4px;min-height:1.4em}.mu-ch-status.end{color:var(--g)}.mu-ch-status.chk{color:var(--red)}
.mu-ch-banner{text-align:center;margin:8px 0;padding:10px;border-radius:12px;background:var(--gd);border:1.5px solid var(--g);font-size:.84rem;display:none}
.mu-ch-banner.on{display:block}.mu-ch-banner .mu-ch-row{justify-content:center;margin:8px 0 0}
.mu-ch-nav{display:flex;justify-content:center;gap:8px;margin:6px 0}
.mu-ch-nav button{width:42px;height:34px;border-radius:9px;background:var(--c2);border:1.5px solid var(--bd2);color:var(--tx);cursor:pointer;font-size:.9rem}.mu-ch-nav button:disabled{opacity:.35;cursor:default}
.mu-ch-acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:10px 0}
.mu-ch-moves{display:grid;grid-template-columns:34px 1fr 1fr;gap:2px 8px;font-size:.82rem;max-height:150px;overflow-y:auto;background:var(--c1);border:1.5px solid var(--bd);border-radius:12px;padding:8px 10px;margin-top:8px}
.mu-ch-moves i{color:var(--t3);font-style:normal}.mu-ch-moves span{padding:2px 6px;border-radius:6px;cursor:pointer;font-weight:600}.mu-ch-moves span.cur{background:var(--gd);color:var(--g)}
.mu-ch-empty{color:var(--t3);font-size:.82rem;text-align:center;padding:14px 0}
.mu-ch-badge{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;margin-left:6px;border-radius:99px;background:var(--red);color:#fff;font-size:.62rem;font-weight:800}
.mu-ch-fr{display:flex;align-items:center;gap:11px;padding:9px 6px;border-radius:10px;cursor:pointer}.mu-ch-fr:hover{background:var(--c2)}
`;
  document.head.appendChild(css);

  /* ───────── yardımçılar ───────── */
  function oppName() {
    if (C.mode === "ai") return tx("aiName", { l: tx("lv" + C.ai.level) });
    const d = C.on && C.on.data; if (!d) return "";
    return (C.on.my === "w" ? d.bn : d.wn) || "?";
  }
  const myName = () => (S.user && S.user.displayName) || tx("you");
  const myColor = () => (C.mode === "ai" ? C.ai.my : (C.on ? C.on.my : "w"));
  function saveAi() {
    if (C.mode !== "ai" || !C.game) return;
    if (C.game.status().over) ls.del(AI_KEY);
    else ls.set(AI_KEY, JSON.stringify({ level: C.ai.level, my: C.ai.my, uci: C.game.uciString() }));
  }
  function loadAiSave() {
    try {
      const j = JSON.parse(ls.get(AI_KEY) || "null");
      if (!j || !/^[wb]$/.test(j.my) || ![1, 2, 3, 4].includes(+j.level)) return null;
      const g = new E.Game(); if (!g.loadUci(j.uci || "") || g.status().over) return null;
      return { level: +j.level, my: j.my, game: g };
    } catch (_) { return null; }
  }
  const buzz = n => { try { if (navigator.vibrate) navigator.vibrate(n); } catch (_) {} };

  /* ───────── Ana səhifə (menyu) ───────── */
  function renderHome() {
    const root = $("mu-ch-root"); if (!root) return;
    const saved = loadAiSave();
    const lv = [1, 2, 3, 4].map(n => `<button class="mu-ch-chip${C.setup.level === n ? " on" : ""}" data-lv="${n}">${esc(tx("lv" + n))}</button>`).join("");
    const cl = [["w", "cW"], ["b", "cB"], ["r", "cR"]].map(([k, t]) => `<button class="mu-ch-chip${C.setup.color === k ? " on" : ""}" data-col="${k}">${esc(tx(t))}</button>`).join("");
    const rows = gameRows();
    root.innerHTML = `
<div class="mu-ch-card">
  <h3>🤖 ${esc(tx("vsAi"))}</h3>
  <div class="mu-ch-lbl">${esc(tx("level"))}</div><div class="mu-ch-row">${lv}</div>
  <div class="mu-ch-lbl">${esc(tx("yourColor"))}</div><div class="mu-ch-row">${cl}</div>
  <div class="mu-ch-row" style="margin:0"><button class="mu-ch-btn" data-act="startAi">▶ ${esc(tx("start"))}</button>${saved ? `<button class="mu-ch-btn ghost" data-act="resumeAi">↩ ${esc(tx("resume"))} (${esc(tx("lv" + saved.level))})</button>` : ""}</div>
</div>
<div class="mu-ch-card">
  <h3>👥 ${esc(tx("vsFriend"))} <button class="mu-ch-btn sm" style="margin-left:auto" data-act="pickFriend">＋ ${esc(tx("vsFriend"))}</button></h3>
  <div id="mu-ch-list">${rows || `<div class="mu-ch-empty">${esc(S.user ? tx("noGames") : tx("signin"))}</div>`}</div>
</div>`;
  }

  function gameInfo(gid, d) {
    const u = me(), my = d.w === u ? "w" : "b", opp = my === "w" ? d.bn : d.wn;
    let txt, hot = false, rank = 5;
    if (d.st === "invite") { if (d.by !== u) { txt = tx("stInvited"); hot = true; rank = 0; } else { txt = tx("stWaiting"); rank = 3; } }
    else if (d.st === "play") { const turn = (d.n || 0) % 2 === 0 ? "w" : "b"; if (turn === my) { txt = tx("stMine"); hot = true; rank = 1; } else { txt = tx("stTheirs"); rank = 2; } }
    else { txt = d.res === "1/2-1/2" ? tx("stDraw") : (((d.res === "1-0") === (my === "w")) ? tx("stWon") : tx("stLost")); rank = 6; }
    return { gid, d, my, opp: opp || "?", txt, hot, rank, up: d.up || 0 };
  }
  function allGames() {
    const m = Object.assign({}, C.list.w, C.list.b);
    return Object.keys(m).map(k => gameInfo(k, m[k])).sort((a, b) => a.rank - b.rank || b.up - a.up).slice(0, 40);
  }
  function gameRows() {
    return allGames().map(g => {
      const oppUid = g.my === "w" ? g.d.b : g.d.w, f = S.friends && S.friends[oppUid], photo = f && f.photo;
      const av = photo ? `<img src="${esc(photo)}" alt="" referrerpolicy="no-referrer">` : esc((g.opp[0] || "?").toUpperCase());
      const acts = g.d.st === "invite" && g.d.by !== me()
        ? `<button class="mu-ch-btn sm" data-act="acc" data-gid="${esc(g.gid)}">${esc(tx("accept"))}</button><button class="mu-ch-btn sm ghost" data-act="dec" data-gid="${esc(g.gid)}">✕</button>`
        : (g.d.st === "end" ? `<button class="mu-ch-x" data-act="del" data-gid="${esc(g.gid)}" title="${esc(tx("delGame"))}" aria-label="${esc(tx("delGame"))}">✕</button>` : "");
      return `<div class="mu-ch-g" data-act="open" data-gid="${esc(g.gid)}"><div class="mu-ch-av">${av}</div><div class="mu-ch-gi"><div class="mu-ch-gn">${esc(g.opp)}</div><div class="mu-ch-gs${g.hot ? " hot" : ""}">♟ ${esc(g.txt)} · ${esc(tx("as", { c: tx(g.my === "w" ? "sideW" : "sideB") }))}</div></div>${acts}</div>`;
    }).join("");
  }
  function updateBadge() {
    const n = allGames().filter(g => g.hot).length;
    document.querySelectorAll('.pill[data-pg="chess"], #ham-menu .ham-item[data-pg="chess"]').forEach(el => {
      let b = el.querySelector(".mu-ch-badge");
      if (n) { if (!b) { b = document.createElement("span"); b.className = "mu-ch-badge"; el.appendChild(b); } b.textContent = n > 9 ? "9+" : n; }
      else if (b) b.remove();
    });
  }

  /* ───────── Oyun görünüşü ───────── */
  function ensureGameDom() {
    const root = $("mu-ch-root");
    root.innerHTML = `
<button class="mu-ch-btn sm ghost" data-act="home" style="margin-bottom:8px">← ${esc(tx("back"))}</button>
<div class="mu-ch-bar" id="mu-ch-top"></div>
<div class="mu-ch-bw"><div class="mu-ch-board" id="mu-ch-board"></div><div class="mu-ch-promo" id="mu-ch-promo" hidden></div></div>
<div class="mu-ch-bar" id="mu-ch-bot"></div>
<div class="mu-ch-status" id="mu-ch-status"></div>
<div class="mu-ch-banner" id="mu-ch-banner"></div>
<div class="mu-ch-nav" id="mu-ch-nav"><button data-act="first" aria-label="⏮">⏮</button><button data-act="prev" aria-label="◀">◀</button><button data-act="next" aria-label="▶">▶</button><button data-act="last" aria-label="⏭">⏭</button></div>
<div class="mu-ch-acts" id="mu-ch-acts"></div>
<div class="mu-ch-moves" id="mu-ch-moves"></div>`;
  }

  function viewIdx() { return C.rev == null ? C.game.states.length - 1 : C.rev; }
  function interactive() {
    if (!C.game || C.rev != null || C.busy) return false;
    if (C.game.status().over) return false;
    if (C.mode === "ai") return C.game.turn === C.ai.my;
    if (!C.on || !C.on.data || C.on.data.st !== "play" || C.on.broken) return false;
    return C.game.turn === C.on.my;
  }

  function renderBoard() {
    const g = C.game, vi = viewIdx(), st = g.states[vi];
    const last = vi > 0 ? g.moves[vi - 1] : null;
    const chkSq = E.inCheck(st) ? st.k[st.turn] : -1;
    const live = interactive();
    const tgSet = new Set(C.targets.map(m => m.t));
    let html = "";
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const rr = C.flip ? 7 - r : r, ff = C.flip ? 7 - f : f, sq = rr * 8 + ff, p = st.b[sq];
      const cls = ["mu-cs"];
      if ((rr + ff) & 1) cls.push("dk");
      if (last && (sq === last.from || sq === last.to)) cls.push("lm");
      if (live && sq === C.sel) cls.push("sel");
      if (C.hint && (sq === C.hint.f || sq === C.hint.t)) cls.push("hint");
      if (sq === chkSq) cls.push("chk");
      if (live && tgSet.has(sq)) { cls.push("tg"); if (p !== 0) cls.push("cp"); }
      const coord = (f === 0 ? `<span class="mu-cc rk">${8 - rr}</span>` : "") + (r === 7 ? `<span class="mu-cc fl">${"abcdefgh"[ff]}</span>` : "");
      html += `<button type="button" class="${cls.join(" ")}" data-sq="${sq}" aria-label="${E.sqName(sq)}${p ? " " + p : ""}">${coord}${p !== 0 ? `<span class="mu-cp ${p < "a" ? "w" : "b"}">${gl(p)}</span>` : ""}</button>`;
    }
    $("mu-ch-board").innerHTML = html;
  }

  function bar(color, id) {
    const g = C.game, cap = g.captured(), el = $(id);
    const mine = color === myColor();
    const name = mine ? myName() : oppName();
    const got = cap.lost[color === "w" ? "b" : "w"];      // bu rəngin tutduğu (rəqibin itirdiyi) fiqurlar
    const adv = color === "w" ? cap.diff : -cap.diff;
    const turn = !g.status().over && g.turn === color && C.rev == null;
    el.innerHTML = `<span class="mu-ch-turn${turn ? " on" : ""}"></span><span class="mu-ch-bn">${esc(name)}</span><span class="mu-ch-cap">${got.map(p => `<span class="${color === "w" ? "b" : "w"}">${gl(p)}</span>`).join("")}</span><span class="mu-ch-adv">${adv > 0 ? "+" + adv : ""}</span>`;
  }

  function endText(res, why, my) {
    if (res === "1/2-1/2") return tx("d_" + (["stalemate", "insufficient", "fiftymove", "repetition", "agreement"].includes(why) ? why : "agreement"));
    const win = (res === "1-0") === (my === "w");
    if (why === "resign") return win ? tx("oppResigned") : tx("youResigned");
    return (why === "checkmate" ? tx("mate") + " — " : "") + (win ? tx("youWon") : tx("youLost"));
  }

  function renderGame() {
    if (!C.game || C.view !== "game") return;
    if (!$("mu-ch-board")) ensureGameDom();
    const g = C.game, my = myColor();
    // yuxarıdakı panel həmişə lövhənin yuxarısındakı rəngə aiddir
    const topC = C.flip ? "w" : "b", botC = C.flip ? "b" : "w";
    bar(topC, "mu-ch-top"); bar(botC, "mu-ch-bot");
    renderBoard();

    const stt = g.status(), od = C.on && C.on.data;
    let status = "", cls = "mu-ch-status";
    if (C.mode === "online" && C.on && C.on.broken) { status = tx("broken"); cls += " chk"; }
    else if (C.mode === "online" && od && od.st === "end") { status = endText(od.res, od.why, my); cls += " end"; }
    else if (stt.over) { status = endText(stt.result, stt.reason, my); cls += " end"; }
    else if (C.mode === "online" && od && od.st === "invite") status = "";
    else if (C.rev != null) status = tx("reviewing", { n: C.rev, m: g.moves.length });
    else if (C.busy && C.mode === "ai") status = tx("thinking");
    else { const mine = g.turn === my; status = (stt.check ? tx("check") + " " : "") + (mine ? tx("yourMove") : tx("oppMove")); if (stt.check) cls += " chk"; }
    const se = $("mu-ch-status"); se.className = cls; se.textContent = status;

    // lent: hərəkət siyahısı
    const mv = $("mu-ch-moves");
    if (!g.moves.length) mv.innerHTML = `<div class="mu-ch-empty" style="grid-column:1/-1;padding:4px 0">${esc(tx("noMoves"))}</div>`;
    else {
      const cur = viewIdx(); let h = "";
      g.moves.forEach((m, i) => { if (i % 2 === 0) h += `<i>${i / 2 + 1}.</i>`; h += `<span data-ply="${i + 1}" class="${cur === i + 1 ? "cur" : ""}">${esc(m.san)}</span>`; if (i % 2 === 0 && i === g.moves.length - 1) h += "<span></span>"; });
      mv.innerHTML = h;
      const c = mv.querySelector(".cur"); if (c) c.scrollIntoView({ block: "nearest" }); else mv.scrollTop = mv.scrollHeight;
    }
    const n = $("mu-ch-nav").querySelectorAll("button"), vi = viewIdx();
    n[0].disabled = n[1].disabled = vi <= 0; n[2].disabled = n[3].disabled = vi >= g.moves.length;

    renderBanner(); renderActs();
  }

  function renderBanner() {
    const b = $("mu-ch-banner"); b.className = "mu-ch-banner"; b.innerHTML = "";
    if (C.mode !== "online" || !C.on || !C.on.data) return;
    const d = C.on.data, u = me();
    if (d.st === "invite") {
      b.classList.add("on");
      if (d.by !== u) b.innerHTML = `${esc(tx("inviteFrom", { name: oppName() }))}<div class="mu-ch-row"><button class="mu-ch-btn sm" data-act="accept">${esc(tx("accept"))}</button><button class="mu-ch-btn sm ghost" data-act="decline">${esc(tx("decline"))}</button></div>`;
      else b.innerHTML = `${esc(tx("waitFor", { name: oppName() }))}<div class="mu-ch-row"><button class="mu-ch-btn sm ghost" data-act="decline">${esc(tx("cancel"))}</button></div>`;
    } else if (d.st === "play" && d.dr && d.dr !== u) {
      b.classList.add("on");
      b.innerHTML = `${esc(tx("drawOffered", { name: oppName() }))}<div class="mu-ch-row"><button class="mu-ch-btn sm" data-act="drawYes">${esc(tx("drawAccept"))}</button><button class="mu-ch-btn sm ghost" data-act="drawNo">${esc(tx("drawDecline"))}</button></div>`;
    }
  }

  function renderActs() {
    const a = $("mu-ch-acts"), over = C.game.status().over;
    const btn = (act, label, cls) => `<button class="mu-ch-btn sm ${cls || "ghost"}" data-act="${act}">${esc(label)}</button>`;
    let h = "";
    if (C.rev != null) h += btn("last", tx("live"), "");
    if (C.mode === "ai") {
      if (!over) h += btn("undo", "↶ " + tx("undo")) + btn("hint", "💡 " + tx("hint"));
      h += btn("flip", "⇅ " + tx("flip")) + btn("pgn", "📋 " + tx("pgn")) + btn("newAi", "＋ " + tx("newGame"));
    } else if (C.on && C.on.data) {
      const d = C.on.data;
      if (d.st === "play") h += btn("resign", tx("resign"), "red") + (d.dr === me() ? `<button class="mu-ch-btn sm ghost" disabled>${esc(tx("drawSent"))}</button>` : btn("draw", "½ " + tx("draw")));
      if (d.st === "end") h += btn("delOpen", tx("delGame"), "red");
      if (C.on.broken && d.st === "play") { /* təslim düyməsi artıq var */ }
      h += btn("flip", "⇅ " + tx("flip")) + btn("pgn", "📋 " + tx("pgn"));
    }
    a.innerHTML = h;
  }

  /* ───────── Lövhə ilə qarşılıqlı təsir ───────── */
  function onSquare(sq) {
    if (!interactive()) return;
    const g = C.game, st = g.st, p = st.b[sq];
    C.hint = null;
    if (C.sel >= 0 && C.targets.some(m => m.t === sq)) {
      const ms = C.targets.filter(m => m.t === sq);
      if (ms.length > 1 || ms[0].pr) { showPromo(ms); return; }
      commit(ms[0]); return;
    }
    if (p !== 0 && E.colorOf(p) === g.turn) {
      const ms = g.legalFrom(sq);
      if (ms.length) { C.sel = sq; C.targets = ms; renderBoard(); return; }
    }
    C.sel = -1; C.targets = []; renderBoard();
  }
  function showPromo(ms) {
    const el = $("mu-ch-promo"), col = C.game.turn;
    el.innerHTML = `<b>${esc(tx("promo"))}</b>` + ["q", "r", "b", "n"].map(p => `<button type="button" class="${col}" data-pr="${p}">${gl(p)}</button>`).join("");
    el.hidden = false; C.promo = ms;
  }
  function closePromo() { const el = $("mu-ch-promo"); if (el) { el.hidden = true; el.innerHTML = ""; } C.promo = null; }

  function commit(m) {
    closePromo();
    const g = C.game, rec = g.play(m);
    C.sel = -1; C.targets = []; C.hint = null;
    if (!rec) { renderGame(); return; }
    buzz(12);
    const stt = g.status();
    if (C.mode === "ai") {
      saveAi(); renderGame();
      if (!stt.over) aiTurn();
      return;
    }
    renderGame();
    pushMove(rec, stt);
  }

  /* ───────── Kompüter ───────── */
  function startAi(level, color) {
    C.mode = "ai"; C.view = "game"; closeOnline();
    C.ai.level = level; C.ai.my = color === "r" ? (Math.random() < 0.5 ? "w" : "b") : color;
    C.game = new E.Game(); C.flip = C.ai.my === "b"; C.sel = -1; C.targets = []; C.rev = null; C.hint = null; C.busy = false;
    ensureGameDom(); saveAi(); renderGame();
    if (C.game.turn !== C.ai.my) aiTurn();
  }
  function resumeAi() {
    const s = loadAiSave(); if (!s) { renderHome(); return; }
    C.mode = "ai"; C.view = "game"; closeOnline();
    C.ai.level = s.level; C.ai.my = s.my; C.game = s.game; C.flip = s.my === "b"; C.sel = -1; C.targets = []; C.rev = null; C.hint = null; C.busy = false;
    ensureGameDom(); renderGame();
    if (!C.game.status().over && C.game.turn !== C.ai.my) aiTurn();
  }
  function aiTurn() {
    if (C.mode !== "ai" || !C.game || C.busy) return;
    const g = C.game; C.busy = true; renderGame();
    const token = g;
    setTimeout(() => {
      if (C.game !== token || C.mode !== "ai") { C.busy = false; return; }
      let m = null; try { m = E.computerMove(g, C.ai.level, { ms: C.ai.level === 4 ? 2200 : undefined }); } catch (e) { console.warn("[chess] AI error", e); }
      C.busy = false;
      if (!m) { renderGame(); return; }
      g.play(m); buzz(12); saveAi(); C.rev = null; renderGame();
    }, 120);
  }
  function undoAi() {
    if (C.mode !== "ai" || C.busy || !C.game.moves.length) return;
    const g = C.game; g.undo(g.turn === C.ai.my ? 2 : 1);
    if (g.turn !== C.ai.my) g.undo(1);                                  // rəqib növbəsində qalıbsa (ağ kompüter) insana qaytar
    C.sel = -1; C.targets = []; C.rev = null; C.hint = null; saveAi(); renderGame();
    if (g.turn !== C.ai.my && !g.status().over) aiTurn();
  }
  function showHint() {
    if (!interactive() || C.mode !== "ai") return;
    say(tx("thinkingHint")); C.busy = true;
    setTimeout(() => {
      let m = null; try { m = E.computerMove(C.game, 3, { ms: 1200 }); } catch (_) {}
      C.busy = false; C.hint = m ? { f: m.f, t: m.t } : null; renderGame();
    }, 60);
  }

  /* ───────── Onlayn (Firebase) ───────── */
  function closeOnline() {
    if (C.on) { try { C.on.ref.off("value", C.on.off); } catch (_) {} }
    C.on = null;
  }
  function openOnline(gid) {
    const d = db(); if (!d || !me() || !GID_RE.test(gid)) { say(tx(d ? "notFound" : "offline")); return; }
    closeOnline();
    C.mode = "online"; C.view = "game"; C.game = new E.Game(); C.sel = -1; C.targets = []; C.rev = null; C.hint = null; C.busy = false;
    const ref = d.ref("chess/" + gid);
    const st = { gid, data: null, ref, my: "w", prevN: -1, broken: false, first: true, off: null };
    st.off = snap => onGame(st, snap);
    C.on = st; ensureGameDom();
    ref.on("value", st.off, err => { console.warn("[chess] read failed", err && err.code); say(tx("notFound")); if (C.on === st) goHome(); });
  }
  function onGame(st, snap) {
    if (C.on !== st) return;
    const d = snap.val();
    if (!d || typeof d !== "object" || !d.w || !d.b) { say(tx("notFound")); goHome(); return; }
    const u = me(); if (d.w !== u && d.b !== u) { say(tx("notFound")); goHome(); return; }
    st.data = d; st.my = d.w === u ? "w" : "b";
    const g = new E.Game(); let ok = g.loadUci(d.mv || "");
    if (ok && d.st === "end" && ["checkmate", "stalemate", "insufficient", "fiftymove", "repetition"].includes(d.why)) {
      const v = g.status(); if (!v.over || v.result !== d.res) ok = false;                 // yazılmış nəticə hərəkətlərə uyğun deyil
    }
    st.broken = !ok;
    if (ok) {
      const had = C.game ? C.game.moves.length : 0;
      C.game = g;
      if (st.first) { C.flip = st.my === "b"; st.first = false; }
      if (g.moves.length > had && had > 0 && g.turn === st.my) { buzz([20, 40, 20]); }
      if (C.rev != null && C.rev > g.moves.length) C.rev = null;
      C.sel = -1; C.targets = []; closePromo();
    } else if (st.first) { C.flip = st.my === "b"; st.first = false; }
    C.hint = null;
    renderGame();
    // tərəflərdən biri oyunu bitirməyi (mat/pat…) yazmayıbsa, bu müştəri bunu düzəldir (hər iki tərəf eyni nəticəni hesablayır)
    if (ok && d.st === "play") { const s = g.status(); if (s.over) st.ref.update({ st: "end", res: s.result, why: s.reason, dr: null, up: Date.now() }).catch(() => {}); }
  }
  function goHome() {
    closeOnline(); C.mode = null; C.view = "home"; C.game = null; C.busy = false; closePromo();
    renderHome();
  }

  async function pushMove(rec, stt) {
    const o = C.on; if (!o || !o.data) return;
    const g = C.game, upd = { mv: g.uciString(), n: g.moves.length, up: Date.now(), dr: null };
    if (stt.over) { upd.st = "end"; upd.res = stt.result; upd.why = stt.reason; }
    try {
      await o.ref.update(upd);
      const opp = o.my === "w" ? o.data.b : o.data.w;
      notify(opp, o.gid, stt.over ? "end" : "move", rec.san);
    } catch (e) {
      console.warn("[chess] move write failed", e && e.code);
      say(tx("moveFail"));
      // yerli hərəkəti geri al: snapshot yenidən çəkilir
      try { const s = await o.ref.get(); if (C.on === o) onGame(o, s); } catch (_) {}
    }
  }
  function notify(to, gid, ev, text) { try { if (window.MU_PUSH && MU_PUSH.notify) MU_PUSH.notify({ to, kind: "chess", gid, ev, text: text || "" }); } catch (_) {} }

  async function createGame(friendUid, pick) {
    const d = db(), u = me(); if (!d || !u) { say(tx("signin")); return; }
    const f = S.friends && S.friends[friendUid]; if (!f) return;
    const meWhite = pick === "w" ? true : pick === "b" ? false : Math.random() < 0.5;
    const mine = String(myName()).slice(0, 60), theirs = String(f.name || f.displayName || "?").slice(0, 60);
    const ref = d.ref("chess").push(), now = Date.now();
    const data = { w: meWhite ? u : friendUid, b: meWhite ? friendUid : u, wn: meWhite ? mine : theirs, bn: meWhite ? theirs : mine, by: u, st: "invite", n: 0, ts: now, up: now };
    try {
      await ref.set(data);
      say(tx("inviteSent"));
      notify(friendUid, ref.key, "invite", "");
      openOnline(ref.key);
    } catch (e) { console.warn("[chess] create failed", e && e.code); say(tx("moveFail")); }
  }
  async function upd(patch) { const o = C.on; if (!o) return false; try { await o.ref.update(Object.assign({ up: Date.now() }, patch)); return true; } catch (e) { console.warn("[chess] update failed", e && e.code); say(tx("moveFail")); return false; } }
  async function acceptInvite(gid) { const d = db(); if (!d) return; try { await d.ref("chess/" + gid).update({ st: "play", up: Date.now() }); const g = Object.assign({}, C.list.w, C.list.b)[gid]; if (g) notify(g.by, gid, "accept", ""); } catch (e) { say(tx("moveFail")); } }
  async function removeGame(gid) { const d = db(); if (!d) return; try { await d.ref("chess/" + gid).remove(); } catch (e) { say(tx("moveFail")); } }
  async function confirmDo(msg, okLabel, danger) {
    if (window.MU_UI && MU_UI.confirm) return MU_UI.confirm({ title: msg, confirmText: okLabel, cancelText: tx("keep"), danger: !!danger });
    return window.confirm(msg);
  }

  /* ── dost seçimi pəncərəsi ── */
  function pickFriendModal() {
    if (!me()) { say(tx("signin")); return; }
    let ov = $("m-mu-chess");
    if (!ov) {
      ov = document.createElement("div"); ov.className = "moverlay"; ov.id = "m-mu-chess";
      ov.innerHTML = `<div class="mbox" style="max-width:400px"><button class="mcls" type="button" data-x="1"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button><div id="m-mu-chess-b"></div></div>`;
      document.body.appendChild(ov);
      ov.addEventListener("click", e => {
        if (e.target === ov || e.target.closest("[data-x]")) { ov.classList.remove("open"); return; }
        const ch = e.target.closest("[data-pc]"); if (ch) { C.pickColor = ch.dataset.pc; paintPick(); return; }
        const fr = e.target.closest("[data-fu]"); if (fr) { ov.classList.remove("open"); createGame(fr.dataset.fu, C.pickColor || "r"); }
      });
    }
    C.pickColor = C.pickColor || "r"; paintPick(); ov.classList.add("open");
  }
  function paintPick() {
    const b = $("m-mu-chess-b"); if (!b) return;
    const fr = Object.values(S.friends || {}).filter(f => f && f.uid).sort((a, c) => String(a.name || "").localeCompare(String(c.name || "")));
    const cl = [["w", "cW"], ["b", "cB"], ["r", "cR"]].map(([k, t]) => `<button class="mu-ch-chip${C.pickColor === k ? " on" : ""}" data-pc="${k}">${esc(tx(t))}</button>`).join("");
    b.innerHTML = `<div class="mtit">♟ ${esc(tx("pickFriend"))}</div><div class="mu-ch-row">${cl}</div>` +
      (fr.length ? fr.map(f => `<div class="mu-ch-fr" data-fu="${esc(f.uid)}"><div class="mu-ch-av">${f.photo ? `<img src="${esc(f.photo)}" alt="" referrerpolicy="no-referrer">` : esc((String(f.name || "?")[0] || "?").toUpperCase())}</div><div class="mu-ch-gi"><div class="mu-ch-gn">${esc(f.name || f.displayName || "?")}</div><div class="mu-ch-gs">${f.online ? "🟢" : ""}</div></div></div>`).join("") : `<div class="mu-ch-empty">${esc(tx("noFriends"))}</div>`);
  }

  /* ── oyun siyahısının dinlənməsi ── */
  function unwatchList() { C.listOff.forEach(f => { try { f(); } catch (_) {} }); C.listOff = []; C.list = { w: {}, b: {} }; }
  function watchList() {
    unwatchList();
    const d = db(), u = me(); if (!d || !u) { updateBadge(); return; }
    for (const side of ["w", "b"]) {
      const q = d.ref("chess").orderByChild(side).equalTo(u);
      const h = snap => { const o = {}; snap.forEach(ch => { const v = ch.val(); if (v && typeof v === "object") o[ch.key] = v; }); C.list[side] = o; updateBadge(); if (C.view === "home" && $("page-chess").classList.contains("on")) { const el = $("mu-ch-list"); if (el) el.innerHTML = gameRows() || `<div class="mu-ch-empty">${esc(tx("noGames"))}</div>`; } };
      q.on("value", h, err => console.info("[chess] list not available (database rules?):", err && err.code));
      C.listOff.push(() => q.off("value", h));
    }
  }

  /* ───────── hadisələr ───────── */
  document.addEventListener("click", e => {
    const root = $("mu-ch-root"); if (!root || !root.contains(e.target)) return;
    const sq = e.target.closest("[data-sq]");
    if (sq) { onSquare(+sq.dataset.sq); return; }
    const pr = e.target.closest("[data-pr]");
    if (pr && C.promo) { const ms = C.promo.filter(m => m.pr === pr.dataset.pr); if (ms[0]) commit(ms[0]); return; }
    const ply = e.target.closest("[data-ply]");
    if (ply && C.game) { const n = +ply.dataset.ply; C.rev = n >= C.game.moves.length ? null : n; C.sel = -1; C.targets = []; renderGame(); return; }
    const lv = e.target.closest("[data-lv]"); if (lv) { C.setup.level = +lv.dataset.lv; renderHome(); return; }
    const col = e.target.closest("[data-col]"); if (col) { C.setup.color = col.dataset.col; renderHome(); return; }
    const a = e.target.closest("[data-act]"); if (!a) return;
    e.stopPropagation();
    const act = a.dataset.act, gid = a.dataset.gid;
    switch (act) {
      case "startAi": startAi(C.setup.level, C.setup.color); break;
      case "resumeAi": resumeAi(); break;
      case "pickFriend": pickFriendModal(); break;
      case "open": openOnline(gid); break;
      case "acc": acceptInvite(gid); break;
      case "dec": removeGame(gid); break;
      case "del": confirmDo(tx("delQ"), tx("delGame"), true).then(ok => { if (ok) removeGame(gid); }); break;
      case "home": goHome(); break;
      case "first": if (C.game) { C.rev = 0; renderGame(); } break;
      case "prev": if (C.game) { C.rev = Math.max(0, viewIdx() - 1); renderGame(); } break;
      case "next": if (C.game) { const n = viewIdx() + 1; C.rev = n >= C.game.moves.length ? null : n; renderGame(); } break;
      case "last": if (C.game) { C.rev = null; renderGame(); } break;
      case "flip": C.flip = !C.flip; renderGame(); break;
      case "undo": undoAi(); break;
      case "hint": showHint(); break;
      case "newAi": ls.del(AI_KEY); C.game = null; C.mode = null; C.view = "home"; renderHome(); break;
      case "pgn": copyPgn(); break;
      case "accept": if (C.on) acceptInvite(C.on.gid); break;
      case "decline": if (C.on) { const g = C.on.gid; goHome(); removeGame(g); } break;
      case "resign": confirmDo(tx("resignQ"), tx("resignOk"), true).then(ok => { if (ok && C.on && C.on.data && C.on.data.st === "play") { const o = C.on; upd({ st: "end", res: o.my === "w" ? "0-1" : "1-0", why: "resign", dr: null }).then(done => { if (done) notify(o.my === "w" ? o.data.b : o.data.w, o.gid, "end", ""); }); } }); break;
      case "draw": if (C.on && C.on.data && C.on.data.st === "play") { const o = C.on; upd({ dr: me() }).then(done => { if (done) { say(tx("drawSent")); notify(o.my === "w" ? o.data.b : o.data.w, o.gid, "draw", ""); } }); } break;
      case "drawYes": upd({ st: "end", res: "1/2-1/2", why: "agreement", dr: null }); break;
      case "drawNo": upd({ dr: null }); break;
      case "delOpen": if (C.on) confirmDo(tx("delQ"), tx("delGame"), true).then(ok => { if (ok && C.on) { const g = C.on.gid; goHome(); removeGame(g); } }); break;
    }
  });

  function copyPgn() {
    if (!C.game) return;
    const my = myColor(), names = { White: my === "w" ? myName() : oppName(), Black: my === "b" ? myName() : oppName() };
    const stt = C.game.status(), od = C.on && C.on.data;
    names.Result = od && od.st === "end" ? od.res : (stt.over ? stt.result : "*");
    const text = C.game.pgn(names);
    const done = () => say(tx("pgnCopied"));
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => { if (window.MU_UI && MU_UI.copy) MU_UI.copy({ title: tx("pgn"), text }); });
    else if (window.MU_UI && MU_UI.copy) MU_UI.copy({ title: tx("pgn"), text });
  }

  /* ── səhifə açılanda / dil dəyişəndə / giriş dəyişəndə ── */
  function labels() {
    const t = tx("games");
    ["n-chess", "hm-chess"].forEach(id => { const e = $(id); if (e) e.textContent = t; });
    const h = $("chess-h"); if (h) h.textContent = t;
  }
  function onShow() {
    labels();
    if (C.view === "game" && C.game) { renderGame(); return; }
    C.view = "home"; renderHome();
  }
  const pageEl = $("page-chess");
  if (pageEl) new MutationObserver(() => { if (pageEl.classList.contains("on")) onShow(); }).observe(pageEl, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("mu:languagechange", () => { labels(); if (pageEl && pageEl.classList.contains("on")) { if (C.view === "game" && C.game) { ensureGameDom(); renderGame(); } else renderHome(); } if ($("m-mu-chess") && $("m-mu-chess").classList.contains("open")) paintPick(); });
  const syncUser = () => {                             // giriş / çıxış dəyişikliyini izlə (S.user.uid)
    const u = me();
    if (u !== C.uid) { C.uid = u; if (C.mode === "online") goHome(); watchList(); if (pageEl && pageEl.classList.contains("on") && C.view === "home") renderHome(); }
  };
  setInterval(syncUser, 700); setTimeout(syncUser, 0);
  document.addEventListener("keydown", e => {          // ← → ilə tarixçədə gəzmək
    if (!pageEl || !pageEl.classList.contains("on") || !C.game || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || "")) return;
    if (e.key === "ArrowLeft") { C.rev = Math.max(0, viewIdx() - 1); renderGame(); }
    else if (e.key === "ArrowRight") { const n = viewIdx() + 1; C.rev = n >= C.game.moves.length ? null : n; renderGame(); }
  });

  /* ── bildirişdən / linkdən açma: /?pg=chess&g=GID ── */
  function openFromUrl(u) {
    try {
      const url = new URL(u, location.origin), g = url.searchParams.get("g");
      if (url.searchParams.get("pg") !== "chess") return false;
      const go = () => { if (window.MU_GAMES) MU_GAMES.show("chess"); if (typeof switchPage === "function") switchPage("chess"); if (g && GID_RE.test(g)) openOnline(g); };
      let tries = 0; const iv = setInterval(() => { if ((me() && db()) || ++tries > 40) { clearInterval(iv); if (me() && db()) go(); else if (typeof switchPage === "function") switchPage("chess"); } }, 500);
      return true;
    } catch (_) { return false; }
  }
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", e => { const d = e && e.data; if (d && d.type === "mu-open" && d.kind === "chess" && typeof d.url === "string") openFromUrl(d.url); });
  try { if (new URLSearchParams(location.search).get("pg") === "chess" && openFromUrl(location.href)) history.replaceState({}, document.title, "/"); } catch (_) {}

  labels();
  window.MU_CHESS = { open: () => { if (window.MU_GAMES) MU_GAMES.show("chess"); if (typeof switchPage === "function") switchPage("chess"); }, challenge: uid => { if (window.MU_GAMES) MU_GAMES.show("chess"); if (typeof switchPage === "function") switchPage("chess"); createGame(uid, C.pickColor || "r"); }, _state: C };
})();
