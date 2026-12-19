#!/usr/bin/env node
'use strict';
/* test-chess.js — şahmat mühərriki: perft (məlum düyün sayları), qaydalar, SAN, bərabərliklər, UCI bərpası, AI */
const assert = require('node:assert/strict');
const E = require('../chess-engine.js');
let failed = 0;
const ok = (name, fn) => { try { fn(); console.log('PASS  ' + name); } catch (e) { failed++; console.log('FAIL  ' + name + '\n      ' + (e && e.message)); } };

const PERFT = [
  ['başlanğıc mövqe', E.START_FEN, [20, 400, 8902, 197281]],
  ['Kiwipete (rokirovka, en passant, bağlamalar)', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
  ['mövqe 3 (en passant + şah açılması)', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
  ['mövqe 4 (piyada çevrilməsi, rokirovka hüququ)', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
  ['mövqe 5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]],
  ['mövqe 6', 'r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', [46, 2079, 89890]]
];
for (const [name, fen, counts] of PERFT) ok('perft: ' + name + ' → ' + counts.join(' / '), () => {
  const st = E.parseFen(fen);
  counts.forEach((c, i) => assert.equal(E.perft(st, i + 1), c, 'dərinlik ' + (i + 1)));
});

ok('FEN gediş-gəliş', () => { const f = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'; assert.equal(E.toFen(E.parseFen(f)), f); });
ok('yanlış FEN atır', () => { assert.throws(() => E.parseFen('xyz')); assert.throws(() => E.parseFen('8/8/8/8/8/8/8/8 w - - 0 1')); });

ok('Alim mat (4 hərəkət): Scholar\'s mate, SAN və nəticə', () => {
  const g = new E.Game();
  for (const u of ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7']) assert.ok(g.play(u), u);
  assert.equal(g.moves[g.moves.length - 1].san, 'Qxf7#');
  const s = g.status(); assert.deepEqual([s.over, s.result, s.reason], [true, '1-0', 'checkmate']);
  assert.match(g.pgn({ White: 'A', Black: 'B', Result: '1-0' }), /1\. e4 e5 2\. Bc4 Nc6 3\. Qh5 Nf6 4\. Qxf7# 1-0$/);
});
ok('qanunsuz hərəkət rədd olunur; növbə dəyişir', () => {
  const g = new E.Game();
  assert.equal(g.play('e2e5'), null); assert.equal(g.play('e7e5'), null); assert.ok(g.play('e2e4')); assert.equal(g.turn, 'b');
});
ok('rokirovka: qısa/uzun, SAN O-O / O-O-O, qadağa (hücum altındakı xanadan keçmək)', () => {
  const g = new E.Game('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const k = g.play('e1g1'); assert.equal(k.san, 'O-O'); assert.equal(g.st.b[E.sqIdx('f1')], 'R'); assert.equal(g.st.b[E.sqIdx('h1')], 0);
  const q = g.play('e8c8'); assert.equal(q.san, 'O-O-O'); assert.equal(g.st.b[E.sqIdx('d8')], 'r'); assert.equal(g.st.b[E.sqIdx('a8')], 0);
  const h = new E.Game('4k3/8/8/8/8/5r2/8/R3K2R w KQ - 0 1'); // f3 qaraları f1-i tutur
  assert.equal(h.play('e1g1'), null); assert.ok(h.play('e1c1'));
});
ok('en passant', () => {
  const g = new E.Game('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
  const r = g.play('e5d6'); assert.equal(r.san, 'exd6'); assert.equal(g.st.b[E.sqIdx('d5')], 0);
});
ok('piyada çevrilməsi: =Q, =N (şah verən), UCI ilə seçim', () => {
  const g = new E.Game('8/P6k/8/8/8/8/8/K7 w - - 0 1');
  assert.equal(g.legal().filter(m => m.f === E.sqIdx('a7')).length, 4);
  assert.equal(g.play('a7a8q').san, 'a8=Q'); assert.equal(g.st.b[E.sqIdx('a8')], 'Q');
  const h = new E.Game('8/P7/8/8/8/8/8/k6K w - - 0 1'); assert.equal(h.play('a7a8n').san, 'a8=N');
});
ok('SAN: eyni fiqurun iki variantı (Nbd2 / R1a2 / Rab3)', () => {
  const h = new E.Game('k7/8/8/8/8/5N2/8/1N2K3 w - - 0 1');     // b1 və f3 atları d2-yə gedə bilir
  assert.equal(h.play('b1d2').san, 'Nbd2');
  const r = new E.Game('7k/8/8/8/8/R7/8/R3K3 w - - 0 1'); assert.equal(r.play('a1a2').san, 'R1a2');
  const q = new E.Game('k7/8/8/8/8/4K3/8/R6R w - - 0 1'); assert.equal(q.play('a1d1').san, 'Rad1');
});
ok('pat', () => { const g = new E.Game('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'); const s = g.status(); assert.deepEqual([s.over, s.reason], [true, 'stalemate']); });
ok('material çatışmazlığı: K–K, K+B–K, K+N–K, eyni rəngli fillər', () => {
  for (const f of ['8/8/4k3/8/8/3K4/8/8 w - - 0 1', '8/8/4k3/8/8/3KB3/8/8 w - - 0 1', '8/8/4k3/8/8/3KN3/8/8 w - - 0 1', '8/8/4kb2/8/8/3KB3/8/8 w - - 0 1'])
    assert.equal(new E.Game(f).status().reason, 'insufficient', f);
  assert.equal(new E.Game('8/8/4k3/8/8/3KP3/8/8 w - - 0 1').status().over, false);
  assert.equal(new E.Game('8/8/4k1b1/8/8/3KB3/8/8 w - - 0 1').status().over, false);   // fərqli rəngli fillər: oyun davam edir
});
ok('üçqat təkrar', () => {
  const g = new E.Game();
  for (let i = 0; i < 2; i++) for (const u of ['g1f3', 'g8f6', 'f3g1', 'f6g8']) g.play(u);
  const s = g.status(); assert.deepEqual([s.over, s.reason], [true, 'repetition']);
});
ok('50 hərəkət qaydası (100 yarımhərəkət)', () => { assert.equal(new E.Game('4k3/8/8/8/8/8/4R3/4K3 w - - 100 80').status().reason, 'fiftymove'); });
ok('geri alma və UCI sətrindən bərpa', () => {
  const g = new E.Game(); g.loadUci('e2e4 e7e5 g1f3');
  const f = g.fen(); g.play('b8c6'); g.undo(); assert.equal(g.fen(), f);
  const h = new E.Game(); assert.ok(h.loadUci(g.uciString())); assert.equal(h.fen(), g.fen());
  assert.equal(new E.Game().loadUci('e2e4 e2e4'), false);
});
ok('tutulan fiqurlar və material fərqi', () => {
  const g = new E.Game(); g.loadUci('e2e4 d7d5 e4d5 d8d5');
  const c = g.captured(); assert.deepEqual(c.lost, { w: ['p'], b: ['p'] }); assert.equal(c.diff, 0);
});
ok('AI: 1 hərəkətlik matı tapır (səviyyə 2, 3, 4)', () => {
  for (const lvl of [2, 3, 4]) {
    const g = new E.Game('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1');
    const m = E.computerMove(g, lvl, { ms: 1500 }); assert.equal(E.uciOf(m), 'a1a8', 'səviyyə ' + lvl);
  }
});
ok('AI: asılı fiquru tutur (səviyyə 3) və həmişə qanuni hərəkət qaytarır (səviyyə 1)', () => {
  const g = new E.Game('4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1');   // ladya d5 vəzirini tutur
  assert.equal(E.uciOf(E.computerMove(g, 3, { ms: 1500 })), 'd1d5');
  const h = new E.Game(); const m = E.computerMove(h, 1, { ms: 300, random: () => 0.5 }); assert.ok(h.play(m));
});
ok('AI özünə qarşı tam oyun qanuni qalır (səviyyə 1 vs 2, ≤ 80 yarımhərəkət)', () => {
  const g = new E.Game(); let n = 0;
  while (!g.status().over && n < 80) { const m = E.computerMove(g, n % 2 ? 2 : 1, { ms: 150 }); assert.ok(g.play(m), 'qanunsuz AI hərəkəti: ' + g.fen()); n++; }
});

console.log(failed ? '\n' + failed + ' chess test(s) FAILED' : '\nAll chess tests passed');
process.exit(failed ? 1 : 0);
