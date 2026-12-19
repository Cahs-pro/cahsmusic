/* chess-engine.js — Music Universe · şahmat mühərriki (asılılıq yoxdur; brauzerdə window.MU_CHESS_ENGINE, Node-da module.exports)
 *
 *   • tam qaydalar: rokirovka, en passant, piyadanın çevrilməsi, şah / mat / pat
 *   • bərabərlik: material çatışmazlığı, 100 yarımhərəkət (50 hərəkət), üçqat təkrar
 *   • SAN (e4, Nf3, O-O, exd5, e8=Q#), UCI (e2e4, e7e8q) və FEN
 *   • Game: tarixçə, geri alma, UCI siyahısından bərpa (onlayn oyun serverdə yalnız UCI sətri saxlayır)
 *   • computerMove(): alfa-beta axtarışı (4 səviyyə), vaxt limiti ilə
 *
 * Lövhə: 64 elementli massiv, indeks 0 = a8, 63 = h1 (FEN sırası). Fiqurlar: böyük hərf = ağ, kiçik hərf = qara, 0 = boş.
 */
(function (root) {
  "use strict";
  const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const FILES = "abcdefgh";
  const sqName = i => FILES[i & 7] + (8 - (i >> 3));
  const sqIdx = n => (8 - (+n[1])) * 8 + FILES.indexOf(n[0]);
  const isWhite = p => p !== 0 && p < "a";
  const colorOf = p => (p === 0 ? null : (p < "a" ? "w" : "b"));
  const opp = c => (c === "w" ? "b" : "w");

  const KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const BD = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const RD = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  /* ───────── FEN ───────── */
  function parseFen(fen) {
    const parts = String(fen || START_FEN).trim().split(/\s+/);
    if (parts.length < 4) throw new Error("bad fen");
    const b = new Array(64).fill(0);
    const rows = parts[0].split("/");
    if (rows.length !== 8) throw new Error("bad fen");
    for (let r = 0; r < 8; r++) {
      let f = 0;
      for (const ch of rows[r]) {
        if (/[1-8]/.test(ch)) f += +ch;
        else if (/[pnbrqkPNBRQK]/.test(ch)) { if (f > 7) throw new Error("bad fen"); b[r * 8 + f++] = ch; }
        else throw new Error("bad fen");
      }
      if (f !== 8) throw new Error("bad fen");
    }
    const st = { b, turn: parts[1] === "b" ? "b" : "w", castle: "", ep: -1, half: +parts[4] || 0, full: +parts[5] || 1, k: { w: -1, b: -1 } };
    for (const c of "KQkq") if ((parts[2] || "").includes(c)) st.castle += c;
    if (parts[3] && parts[3] !== "-" && /^[a-h][36]$/.test(parts[3])) st.ep = sqIdx(parts[3]);
    for (let i = 0; i < 64; i++) { if (b[i] === "K") st.k.w = i; else if (b[i] === "k") st.k.b = i; }
    if (st.k.w < 0 || st.k.b < 0) throw new Error("bad fen");
    return st;
  }
  function toFen(st) {
    let s = "";
    for (let r = 0; r < 8; r++) {
      let e = 0;
      for (let f = 0; f < 8; f++) { const p = st.b[r * 8 + f]; if (p === 0) e++; else { if (e) { s += e; e = 0; } s += p; } }
      if (e) s += e;
      if (r < 7) s += "/";
    }
    return s + " " + st.turn + " " + (st.castle || "-") + " " + (st.ep >= 0 ? sqName(st.ep) : "-") + " " + st.half + " " + st.full;
  }

  /* ───────── hücum yoxlaması ───────── */
  function attacked(b, sq, by) {
    const r = sq >> 3, f = sq & 7;
    // piyada
    if (by === "w") {
      if (r < 7) { if (f > 0 && b[(r + 1) * 8 + f - 1] === "P") return true; if (f < 7 && b[(r + 1) * 8 + f + 1] === "P") return true; }
    } else if (r > 0) { if (f > 0 && b[(r - 1) * 8 + f - 1] === "p") return true; if (f < 7 && b[(r - 1) * 8 + f + 1] === "p") return true; }
    const N = by === "w" ? "N" : "n", K = by === "w" ? "K" : "k", B = by === "w" ? "B" : "b", R = by === "w" ? "R" : "r", Q = by === "w" ? "Q" : "q";
    for (const [dr, df] of KN) { const rr = r + dr, ff = f + df; if (rr >= 0 && rr < 8 && ff >= 0 && ff < 8 && b[rr * 8 + ff] === N) return true; }
    for (const [dr, df] of KG) { const rr = r + dr, ff = f + df; if (rr >= 0 && rr < 8 && ff >= 0 && ff < 8 && b[rr * 8 + ff] === K) return true; }
    for (const [dr, df] of BD) {
      let rr = r + dr, ff = f + df;
      while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) { const p = b[rr * 8 + ff]; if (p !== 0) { if (p === B || p === Q) return true; break; } rr += dr; ff += df; }
    }
    for (const [dr, df] of RD) {
      let rr = r + dr, ff = f + df;
      while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) { const p = b[rr * 8 + ff]; if (p !== 0) { if (p === R || p === Q) return true; break; } rr += dr; ff += df; }
    }
    return false;
  }
  const inCheck = st => attacked(st.b, st.k[st.turn], opp(st.turn));

  /* ───────── hərəkət generasiyası (pseudo-legal) ───────── */
  // m: { f, t, p (fiqur), c (tutulan, 0 = yox), pr (piyada çevrilməsi: q r b n), e: 0 adi | 1 en passant | 2 qısa rokirovka | 3 uzun rokirovka | 4 piyada ikiqat }
  function pseudoMoves(st, capturesOnly) {
    const b = st.b, turn = st.turn, white = turn === "w", out = [];
    const enemy = p => p !== 0 && (white ? p >= "a" : p < "a");
    for (let i = 0; i < 64; i++) {
      const p = b[i];
      if (p === 0 || (white ? p >= "a" : p < "a")) continue;
      const r = i >> 3, f = i & 7, t = p.toLowerCase();
      if (t === "p") {
        const dir = white ? -1 : 1, startR = white ? 6 : 1, lastR = white ? 0 : 7, r1 = r + dir;
        if (r1 < 0 || r1 > 7) continue;
        const addP = (to, cap, e) => {
          if (r1 === lastR) for (const pr of "qrbn") out.push({ f: i, t: to, p, c: cap, pr, e: 0 });
          else out.push({ f: i, t: to, p, c: cap, pr: undefined, e });
        };
        if (!capturesOnly || r1 === lastR) {
          if (b[r1 * 8 + f] === 0) {
            addP(r1 * 8 + f, 0, 0);
            if (!capturesOnly && r === startR && b[(r + 2 * dir) * 8 + f] === 0) out.push({ f: i, t: (r + 2 * dir) * 8 + f, p, c: 0, pr: undefined, e: 4 });
          }
        }
        for (const df of [-1, 1]) {
          const ff = f + df; if (ff < 0 || ff > 7) continue;
          const to = r1 * 8 + ff, tp = b[to];
          if (enemy(tp)) addP(to, tp, 0);
          else if (to === st.ep && tp === 0) out.push({ f: i, t: to, p, c: white ? "p" : "P", pr: undefined, e: 1 });
        }
      } else if (t === "n" || t === "k") {
        const offs = t === "n" ? KN : KG;
        for (const [dr, df] of offs) {
          const rr = r + dr, ff = f + df; if (rr < 0 || rr > 7 || ff < 0 || ff > 7) continue;
          const to = rr * 8 + ff, tp = b[to];
          if (tp === 0) { if (!capturesOnly) out.push({ f: i, t: to, p, c: 0, pr: undefined, e: 0 }); }
          else if (enemy(tp)) out.push({ f: i, t: to, p, c: tp, pr: undefined, e: 0 });
        }
        if (t === "k" && !capturesOnly) {
          const home = white ? 60 : 4, en = opp(turn);
          if (i === home && !attacked(b, home, en)) {
            if (st.castle.includes(white ? "K" : "k") && b[home + 1] === 0 && b[home + 2] === 0 && b[home + 3] === (white ? "R" : "r") && !attacked(b, home + 1, en) && !attacked(b, home + 2, en))
              out.push({ f: i, t: home + 2, p, c: 0, pr: undefined, e: 2 });
            if (st.castle.includes(white ? "Q" : "q") && b[home - 1] === 0 && b[home - 2] === 0 && b[home - 3] === 0 && b[home - 4] === (white ? "R" : "r") && !attacked(b, home - 1, en) && !attacked(b, home - 2, en))
              out.push({ f: i, t: home - 2, p, c: 0, pr: undefined, e: 3 });
          }
        }
      } else {
        const dirs = t === "b" ? BD : t === "r" ? RD : BD.concat(RD);
        for (const [dr, df] of dirs) {
          let rr = r + dr, ff = f + df;
          while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) {
            const to = rr * 8 + ff, tp = b[to];
            if (tp === 0) { if (!capturesOnly) out.push({ f: i, t: to, p, c: 0, pr: undefined, e: 0 }); }
            else { if (enemy(tp)) out.push({ f: i, t: to, p, c: tp, pr: undefined, e: 0 }); break; }
            rr += dr; ff += df;
          }
        }
      }
    }
    return out;
  }

  function applyMove(st, m) {
    const b = st.b.slice(), white = st.turn === "w";
    let piece = m.p;
    b[m.f] = 0;
    if (m.pr) piece = white ? m.pr.toUpperCase() : m.pr;
    b[m.t] = piece;
    if (m.e === 1) b[m.t + (white ? 8 : -8)] = 0;
    else if (m.e === 2) { b[m.t + 1] = 0; b[m.t - 1] = white ? "R" : "r"; }      // qısa rokirovka: h → f
    else if (m.e === 3) { b[m.t - 2] = 0; b[m.t + 1] = white ? "R" : "r"; }      // uzun rokirovka: a → d
    let castle = st.castle;
    if (castle) {
      const strip = s => { castle = castle.split("").filter(ch => !s.includes(ch)).join(""); };
      if (m.p === "K") strip("KQ"); else if (m.p === "k") strip("kq");
      for (const sq of [m.f, m.t]) { if (sq === 0) strip("q"); else if (sq === 7) strip("k"); else if (sq === 56) strip("Q"); else if (sq === 63) strip("K"); }
    }
    const k = { w: st.k.w, b: st.k.b };
    if (m.p === "K") k.w = m.t; else if (m.p === "k") k.b = m.t;
    return {
      b, turn: white ? "b" : "w", castle, ep: m.e === 4 ? (m.f + m.t) >> 1 : -1,
      half: (m.p.toLowerCase() === "p" || m.c !== 0) ? 0 : st.half + 1,
      full: st.full + (white ? 0 : 1), k
    };
  }
  const legalAfter = (st, m) => { const n = applyMove(st, m); return attacked(n.b, n.k[st.turn], n.turn) ? null : n; };
  function legalMoves(st) {
    const out = [];
    for (const m of pseudoMoves(st)) if (legalAfter(st, m)) out.push(m);
    return out;
  }

  const uciOf = m => sqName(m.f) + sqName(m.t) + (m.pr || "");
  function findUci(st, uci, legal) {
    uci = String(uci || "").trim().toLowerCase();
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return null;
    const f = sqIdx(uci.slice(0, 2)), t = sqIdx(uci.slice(2, 4)), pr = uci[4];
    for (const m of (legal || legalMoves(st))) if (m.f === f && m.t === t && (m.pr || undefined) === pr) return m;
    return null;
  }

  function toSan(st, m, legal) {
    legal = legal || legalMoves(st);
    let s;
    if (m.e === 2) s = "O-O";
    else if (m.e === 3) s = "O-O-O";
    else {
      const pc = m.p.toUpperCase();
      if (pc === "P") {
        s = m.c !== 0 ? FILES[m.f & 7] + "x" : "";
        s += sqName(m.t);
        if (m.pr) s += "=" + m.pr.toUpperCase();
      } else {
        s = pc;
        const others = legal.filter(o => o !== m && o.t === m.t && o.p === m.p && o.f !== m.f);
        if (others.length) {
          if (!others.some(o => (o.f & 7) === (m.f & 7))) s += FILES[m.f & 7];
          else if (!others.some(o => (o.f >> 3) === (m.f >> 3))) s += 8 - (m.f >> 3);
          else s += sqName(m.f);
        }
        if (m.c !== 0) s += "x";
        s += sqName(m.t);
      }
    }
    const n = applyMove(st, m);
    if (inCheck(n)) s += legalMoves(n).length ? "+" : "#";
    return s;
  }

  /* ───────── bərabərlik / vəziyyət ───────── */
  function insufficient(st) {
    const minors = []; // [fiqur, kvadrat]
    for (let i = 0; i < 64; i++) {
      const p = st.b[i]; if (p === 0) continue;
      const t = p.toLowerCase();
      if (t === "k") continue;
      if (t === "p" || t === "r" || t === "q") return false;
      minors.push([t, i]);
    }
    if (minors.length <= 1) return true;
    if (minors.every(x => x[0] === "b")) { const sh = x => ((x[1] >> 3) + (x[1] & 7)) & 1; return minors.every(x => sh(x) === sh(minors[0])); }
    return false;
  }
  // Təkrar üçün mövqe açarı: en passant yalnız həqiqətən mümkün olanda sayılır
  function posKey(st) {
    let epk = "-";
    if (st.ep >= 0) {
      const white = st.turn === "w", r = st.ep >> 3, f = st.ep & 7, pr = white ? r + 1 : r - 1, P = white ? "P" : "p";
      if ((f > 0 && st.b[pr * 8 + f - 1] === P) || (f < 7 && st.b[pr * 8 + f + 1] === P)) epk = sqName(st.ep);
    }
    return toFen(st).split(" ").slice(0, 3).join(" ") + " " + epk;
  }

  /* ───────── Game ───────── */
  class Game {
    constructor(fen) {
      this.start = parseFen(fen || START_FEN);
      this.states = [this.start];       // states[i] = mövqe i-ci yarımhərəkətdən əvvəl
      this.moves = [];                  // { uci, san, from, to, piece, cap, move }
      this.keys = [posKey(this.start)];
    }
    get st() { return this.states[this.states.length - 1]; }
    get turn() { return this.st.turn; }
    get ply() { return this.moves.length; }
    fen() { return toFen(this.st); }
    legal() { return legalMoves(this.st); }
    legalFrom(sq) { return this.legal().filter(m => m.f === sq); }
    inCheck() { return inCheck(this.st); }
    lastMove() { return this.moves.length ? this.moves[this.moves.length - 1] : null; }
    /** uci: "e2e4" / "e7e8q" və ya hərəkət obyekti. Uğurda qeyd, əks halda null qaytarır. */
    play(uci) {
      const legal = legalMoves(this.st);
      const m = typeof uci === "string" ? findUci(this.st, uci, legal) : (legal.find(x => x.f === uci.f && x.t === uci.t && (x.pr || undefined) === (uci.pr || undefined)) || null);
      if (!m) return null;
      const san = toSan(this.st, m, legal);
      const next = applyMove(this.st, m);
      const rec = { uci: uciOf(m), san, from: m.f, to: m.t, piece: m.p, cap: m.c, move: m };
      this.moves.push(rec); this.states.push(next); this.keys.push(posKey(next));
      return rec;
    }
    undo(n) {
      n = n || 1;
      while (n-- > 0 && this.moves.length) { this.moves.pop(); this.states.pop(); this.keys.pop(); }
    }
    /** "e2e4 e7e5 …" sətrindən qur; qanunsuz hərəkət olsa false */
    loadUci(str) {
      const list = String(str || "").trim().split(/\s+/).filter(Boolean);
      for (const u of list) if (!this.play(u)) return false;
      return true;
    }
    uciString() { return this.moves.map(m => m.uci).join(" "); }
    repetitions() { const k = this.keys[this.keys.length - 1]; let c = 0; for (const x of this.keys) if (x === k) c++; return c; }
    /** → { over, result: "1-0"|"0-1"|"1/2-1/2"|null, reason: checkmate|stalemate|insufficient|fiftymove|repetition|null, check } */
    status() {
      const st = this.st, chk = inCheck(st), legal = legalMoves(st);
      if (!legal.length) return chk ? { over: true, result: st.turn === "w" ? "0-1" : "1-0", reason: "checkmate", check: true } : { over: true, result: "1/2-1/2", reason: "stalemate", check: false };
      if (insufficient(st)) return { over: true, result: "1/2-1/2", reason: "insufficient", check: chk };
      if (st.half >= 100) return { over: true, result: "1/2-1/2", reason: "fiftymove", check: chk };
      if (this.repetitions() >= 3) return { over: true, result: "1/2-1/2", reason: "repetition", check: chk };
      return { over: false, result: null, reason: null, check: chk };
    }
    /** Tutulan fiqurlar: { w: [...ağın itirdikləri], b: [...qaranın itirdikləri] } + material fərqi (ağ üçün müsbət) */
    captured() {
      const lost = { w: [], b: [] }; let diff = 0;
      const val = { p: 1, n: 3, b: 3, r: 5, q: 9 };
      for (const m of this.moves) {
        if (m.cap !== 0) { const c = colorOf(m.cap); lost[c].push(m.cap.toLowerCase()); diff += (c === "b" ? 1 : -1) * val[m.cap.toLowerCase()]; }
        if (m.move.pr) { diff += (isWhite(m.piece) ? 1 : -1) * (val[m.move.pr] - 1); }
      }
      const order = "qrbnp"; lost.w.sort((a, c) => order.indexOf(a) - order.indexOf(c)); lost.b.sort((a, c) => order.indexOf(a) - order.indexOf(c));
      return { lost, diff };
    }
    /** PGN mətni (başlıqlarla) */
    pgn(tags) {
      const t = Object.assign({ Event: "Music Universe", Site: "Music Universe", Date: new Date().toISOString().slice(0, 10).replace(/-/g, "."), White: "?", Black: "?", Result: "*" }, tags || {});
      let s = Object.keys(t).map(k => "[" + k + ' "' + String(t[k]).replace(/["\\]/g, "") + '"]').join("\n") + "\n\n";
      s += this.moves.map((m, i) => (i % 2 === 0 ? (i / 2 + 1) + ". " : "") + m.san).join(" ") + " " + t.Result;
      return s;
    }
  }

  /* ───────── Süni intellekt ───────── */
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  // Cədvəllər ağ üçün (indeks 0 = a8); qara üçün şaquli güzgü (i ^ 56)
  const PST = {
    p: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    r: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    k: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
    ke: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50]
  };
  const MATE = 100000;
  // Qiymətləndirmə: sıralanan tərəf üçün (müsbət = yaxşı)
  function evaluate(st) {
    let score = 0, material = 0;
    for (let i = 0; i < 64; i++) { const p = st.b[i]; if (p !== 0) { const t = p.toLowerCase(); if (t !== "k" && t !== "p") material += VAL[t]; } }
    const endgame = material <= 2600;
    for (let i = 0; i < 64; i++) {
      const p = st.b[i]; if (p === 0) continue;
      const t = p.toLowerCase(), w = p < "a";
      const table = t === "k" ? (endgame ? PST.ke : PST.k) : PST[t];
      const v = VAL[t] + table[w ? i : i ^ 56];
      score += w ? v : -v;
    }
    return st.turn === "w" ? score : -score;
  }
  function orderMoves(moves) {
    for (const m of moves) m.s = (m.c !== 0 ? 10 * VAL[m.c.toLowerCase()] - VAL[m.p.toLowerCase()] + 1000 : 0) + (m.pr ? VAL[m.pr] + 900 : 0) + (m.e >= 2 && m.e <= 3 ? 30 : 0);
    moves.sort((a, c) => c.s - a.s);
    return moves;
  }
  function computerMove(game, level, opts) {
    const cfg = ({ 1: { depth: 1, noise: 140, ms: 400 }, 2: { depth: 2, noise: 45, ms: 800 }, 3: { depth: 3, noise: 0, ms: 1800 }, 4: { depth: 4, noise: 0, ms: 3000 } })[level] || { depth: 2, noise: 45, ms: 800 };
    if (opts && opts.ms) cfg.ms = opts.ms;
    const rnd = (opts && opts.random) || Math.random;
    const st = game.st, legal = legalMoves(st);
    if (!legal.length) return null;
    if (legal.length === 1) return legal[0];
    const deadline = Date.now() + cfg.ms; let nodes = 0, timeUp = false;
    function quiesce(s, alpha, beta, ply) {
      if ((++nodes & 1023) === 0 && Date.now() > deadline) timeUp = true;
      const stand = evaluate(s);
      if (timeUp || ply > 6) return stand;
      if (stand >= beta) return beta;
      if (stand > alpha) alpha = stand;
      for (const m of orderMoves(pseudoMoves(s, true))) {
        const n = legalAfter(s, m); if (!n) continue;
        const v = -quiesce(n, -beta, -alpha, ply + 1);
        if (v >= beta) return beta;
        if (v > alpha) alpha = v;
        if (timeUp) break;
      }
      return alpha;
    }
    function negamax(s, depth, alpha, beta, ply) {
      if ((++nodes & 1023) === 0 && Date.now() > deadline) timeUp = true;
      if (timeUp) return 0;
      if (s.half >= 100) return 0;
      if (depth <= 0) return cfg.depth >= 3 ? quiesce(s, alpha, beta, 0) : evaluate(s);
      let any = false;
      for (const m of orderMoves(pseudoMoves(s))) {
        const n = legalAfter(s, m); if (!n) continue;
        any = true;
        const v = -negamax(n, depth - 1, -beta, -alpha, ply + 1);
        if (timeUp) return 0;
        if (v >= beta) return beta;
        if (v > alpha) alpha = v;
      }
      if (!any) return inCheck(s) ? -MATE + ply : 0;
      return alpha;
    }
    let best = legal[0];
    const ordered = orderMoves(legal.slice());
    // iterativ dərinləşmə: tam bitməyən dərinliyin nəticəsi atılır
    for (let d = 1; d <= cfg.depth; d++) {
      const scored = []; let alpha = -Infinity; const beta = Infinity; let done = true;
      const noisy = cfg.noise > 0 && d === cfg.depth;
      for (const m of ordered) {
        const n = applyMove(st, m);
        const v = -negamax(n, d - 1, noisy ? -beta : -beta, noisy ? Infinity : -alpha, 1);
        if (timeUp) { done = false; break; }
        scored.push({ m, v });
        if (!noisy && v > alpha) alpha = v;
      }
      if (!done || !scored.length) break;
      scored.sort((a, c) => c.v - a.v);
      if (noisy) {
        const top = scored[0].v, pool = scored.filter(x => top - x.v <= cfg.noise);
        best = pool[Math.floor(rnd() * pool.length)].m;
      } else best = scored[0].m;
      // növbəti dərinlik üçün ən yaxşı hərəkət birinci
      ordered.splice(ordered.indexOf(best), 1); ordered.unshift(best);
      if (Math.abs(scored[0].v) > MATE - 100) break;
    }
    return best;
  }

  function perft(st, depth) {
    if (depth === 0) return 1;
    let n = 0;
    for (const m of pseudoMoves(st)) { const x = legalAfter(st, m); if (x) n += depth === 1 ? 1 : perft(x, depth - 1); }
    return n;
  }

  const api = { START_FEN, parseFen, toFen, legalMoves, applyMove, inCheck, attacked, toSan, uciOf, findUci, sqName, sqIdx, insufficient, posKey, Game, computerMove, evaluate, perft, colorOf, isWhite };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MU_CHESS_ENGINE = api;
})(typeof window !== "undefined" ? window : globalThis);
