// Spustenie: node --test   (žiadne závislosti)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parse, truth, toInput, checkExpr, kmapLayout, cubeOf, minimalSOP, mdnfAst, mknfAst, udnfAst, sopTransistors, hazards, onesOf, X,
} from '../js/logic.js';
import { equivalenceClasses, partitionText, reducedTable, simulateTiming, simulateLatch, shiftStates, excitation, counterSequence, counterTable } from '../js/seq.js';

const fn = (src, vars = ['A', 'B', 'C']) => ({ vars, out: truth(parse(src), vars) });

test('parser: rôzne zápisy negácie a súčinu', () => {
  const v = ['A', 'B', 'C'];
  const ref = truth(parse("A'.B + C"), v);
  for (const s of ['!A.B + C', '¬A*B+C', "A'B+C", '~A·B + C', "(A)'B+C"]) assert.deepEqual(truth(parse(s), v), ref, s);
  assert.deepEqual(truth(parse('A ⊕ B'), ['A', 'B']), [0, 1, 1, 0]);
  assert.deepEqual(truth(parse('A -> B'), ['A', 'B']), [1, 1, 0, 1]);
  assert.throws(() => parse('A + (B'), /zátvork/);
  assert.equal(toInput(parse("!(A.B)+C'")), "!(A.B) + C'");
});

test('K-mapa: poradie políčok podľa Obr. 3.1', () => {
  assert.deepEqual(kmapLayout(3).cell, [[0, 1, 3, 2], [4, 5, 7, 6]]);
  assert.deepEqual(kmapLayout(4).cell, [[0, 1, 3, 2], [4, 5, 7, 6], [12, 13, 15, 14], [8, 9, 11, 10]]);
});

test('slučky: aj cez okraje (3D), diagonála nie', () => {
  assert.ok(cubeOf([0, 2, 8, 10], 4)); // štyri rohy
  assert.ok(cubeOf([0, 2], 3)); // ľavý a pravý okraj
  assert.equal(cubeOf([0, 3], 2), null); // diagonála
  assert.equal(cubeOf([0, 1, 3], 3), null); // trojica
});

test('minimalizácia: majorita a funkcia s X', () => {
  const maj = fn('A.B + A.C + B.C');
  assert.deepEqual([minimalSOP(maj).terms, minimalSOP(maj).literals], [3, 6]);
  // T0 počítadla 0..10 (Tab. 12.1): T0 = Q3' + Q1' s X v stavoch 11..15
  const t0 = counterTable(counterSequence(0, 10, 1), 4, 'T').map((r) => r.exc[3][0]);
  const f = { vars: ['A', 'B', 'C', 'D'], out: t0 };
  const m = minimalSOP(f);
  assert.deepEqual([m.terms, m.literals], [2, 2]);
  assert.ok(checkExpr("A' + C'", f, 'mdnf').ok);
});

test('checkExpr: tvary ÚDNF, MDNF, MKNF, NAND, NOR, CMOS', () => {
  const f = fn("A.B + C'");
  assert.ok(checkExpr("A.B + C'", f, 'mdnf').ok);
  assert.equal(checkExpr("A.B.C + A.B + C'", f, 'mdnf').ok, false);
  assert.ok(checkExpr("!(!(A.B).C)", f, 'nand').ok);
  assert.equal(checkExpr("A.B + C'", f, 'nand').ok, false);
  assert.ok(checkExpr(toInput(mknfAst(f)), f, 'mknf').ok);
  assert.ok(checkExpr(toInput(udnfAst(f)), f, 'udnf').ok);
  assert.equal(checkExpr("A.B + C'", f, 'udnf').ok, false);
  assert.ok(checkExpr(toInput(mdnfAst(f)), f, 'mdnf').ok);
  assert.ok(checkExpr("!(!(!(A'+B') + C'))", f, 'nor').ok);
  // CMOS f = !(A.B + C): PU = (A' + B').C', PD = A.B + C
  const g = fn('!(A.B + C)');
  assert.ok(checkExpr("(A' + B').C'", g, 'pu').ok);
  assert.ok(checkExpr('A.B + C', g, 'pd').ok);
  assert.equal(checkExpr("A'.B' + C'", g, 'pu').ok, false);
  const bad = checkExpr('A + B', f);
  assert.equal(bad.ok, false);
  assert.match(bad.msg, /nie je ekvivalentný/);
});

test('tranzistory: Obr. 7.2 (36) a Obr. 7.3 (28)', () => {
  const vars = ['A', 'B', 'C', 'D'];
  const f = fn("A'.D + A.B'.C + A.B.D'", vars);
  const { andOr, nand } = sopTransistors(minimalSOP(f).cubes, vars);
  assert.equal(andOr, 36);
  assert.equal(nand, 28);
});

test('redukcia stavov: vzorový príklad 10.1', () => {
  const fsm = {
    states: ['A', 'B', 'C', 'D', 'E', 'F'],
    next: { A: ['B', 'D'], B: ['D', 'A'], C: ['F', 'D'], D: ['E', 'D'], E: ['F', 'D'], F: ['D', 'C'] },
    out: { A: [0, 0], B: [1, 1], C: [0, 0], D: [0, 0], E: [0, 0], F: [1, 1] },
  };
  const h = equivalenceClasses(fsm);
  assert.equal(partitionText(h[0]), '{A, C, D, E}{B, F}');
  assert.equal(partitionText(h[h.length - 1]), '{A, C, E}{B, F}{D}');
  const red = reducedTable(fsm, h[h.length - 1]);
  assert.deepEqual(red.map((r) => r.next.join()), ['S2,S3', 'S3,S1', 'S1,S3']);
});

test('redukcia stavov: úlohy 10.2/1 (3 stavy) a 10.2/5 (4 stavy)', () => {
  const u1 = {
    states: ['A', 'B', 'C', 'D', 'E', 'F'],
    next: { A: ['B', 'C'], B: ['C', 'F'], C: ['E', 'A'], D: ['B', 'D'], E: ['A', 'F'], F: ['E', 'B'] },
    out: { A: [0, 0], B: [1, 1], C: [0, 0], D: [0, 0], E: [1, 1], F: [0, 0] },
  };
  let h = equivalenceClasses(u1);
  assert.equal(h[h.length - 1].length, 3);
  const u5 = {
    states: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
    next: { A: ['B', 'F'], B: ['A', 'E'], C: ['F', 'B'], D: ['B', 'G'], E: ['F', 'G'], F: ['C', 'D'], G: ['E', 'G'] },
    out: { A: [1, 1], B: [0, 0], C: [1, 1], D: [0, 0], E: [0, 0], F: [0, 0], G: [0, 0] },
  };
  h = equivalenceClasses(u5);
  assert.equal(h[h.length - 1].length, 4);
});

test('preklápacie obvody: tabuľka prechodov a priebeh JK (Obr. 9.4)', () => {
  assert.deepEqual(excitation('JK', 0, 1), { J: 1, K: X });
  assert.deepEqual(excitation('JK', 1, 0), { J: X, K: 1 });
  assert.deepEqual(excitation('SR', 0, 0), { S: 0, R: X });
  assert.deepEqual(excitation('T', 1, 0), { T: 1 });
  const segs = simulateTiming({
    type: 'JK', n: 6, ctrl: { kind: 'reset', mode: 'sync', active: 0 }, syncAt: [0],
    inputs: [{ J: 0, K: 0 }, { J: 0, K: 0 }, { J: 1, K: 0 }, { J: 0, K: 1 }, { J: 1, K: 1 }, { J: 1, K: 1 }],
  });
  assert.deepEqual(segs.map((s) => s.q), ['?', 0, 0, 1, 0, 1, 0]);
  const d = simulateTiming({
    type: 'D', n: 3, ctrl: { kind: 'set', mode: 'async', active: 0 }, pulses: [-1, 1],
    inputs: [{ D: 0 }, { D: 1 }, { D: 0 }],
  });
  assert.deepEqual(d.map((s) => s.q), ['?', 1, 0, 1, 1, 0]);
});

test('počítadlo vzad 10..0 krokom 2: D0 je stále 0 (Tab. 12.2)', () => {
  const rows = counterTable(counterSequence(10, 0, 2), 4, 'D');
  assert.ok(rows.every((r) => r.exc[3][0] === 0 || r.exc[3][0] === X));
  assert.deepEqual(rows[10].q1, [1, 0, 0, 0]);
});

test('hazard: A.B + A\'.C má prechod 011 ↔ 111, člen B.C ho odstráni', () => {
  const f = fn("A.B + A'.C");
  const cubes = minimalSOP(f).cubes;
  assert.deepEqual(hazards(onesOf(f.out), cubes), [[3, 7]]);
  assert.deepEqual(hazards(onesOf(f.out), [...cubes, { cells: [3, 7] }]), []);
});

test('redukcia z cvičenia 8: dvojstavový aj trojhodnotový vstup', () => {
  const mk = (rows) => ({ states: rows.map((r) => r[0]), next: Object.fromEntries(rows.map(([s, ...c]) => [s, c.map((x) => x[0])])), out: Object.fromEntries(rows.map(([s, ...c]) => [s, c.map((x) => +x[1])])) });
  const p = (h) => h.map((g) => g.join('')).sort().join(' ');
  const a = equivalenceClasses(mk([['a', 'b0', 'g0'], ['b', 'b0', 'g0'], ['c', 'e0', 'd0'], ['d', 'f0', 'c0'], ['e', 'e1', 'c0'], ['f', 'f1', 'd0'], ['g', 'a0', 'g1']]));
  assert.equal(p(a[a.length - 1]), 'ab cd ef g');
  const b = equivalenceClasses(mk([['a', 'a0', 'b0', 'c0'], ['b', 'a0', 'b0', 'd0'], ['c', 'f0', 'f1', 'g0'], ['d', 'd0', 'f1', 'i0'], ['e', 'h0', 'i0', 'j0'], ['f', 'h0', 'c1', 'i0'], ['g', 'h1', 'i1', 'a1'], ['h', 'd0', 'f1', 'i0'], ['i', 'h1', 'i1', 'j1'], ['j', 'b0', 'e0', 'd0']]));
  assert.equal(p(b[0]), 'abej cdfh gi');
  assert.equal(p(b[1]), 'abj cdfh e gi');
});

test('D latch: pri otvorení kopíruje D, pri zatvorení pamätá', () => {
  // otvorený v [1, 1.5) a [2, 2.5)
  const s = simulateLatch(2, [[0, 1], [1.25, 0], [1.75, 1], [2.25, 0], [2.75, 1]]);
  assert.deepEqual(s.map((x) => [x.from, x.q]), [[0, '?'], [1, 1], [1.25, 0], [1.75, 0], [2, 1], [2.25, 0], [2.75, 0]]);
});

test('kruhový a Johnsonov čítač', () => {
  const run = (init, n, fb) => shiftStates(init, n, fb).map((q) => q.join(''));
  assert.deepEqual(run([1, 0, 0, 0], 4, (q) => q[3]), ['0100', '0010', '0001', '1000']);
  assert.equal(new Set(run([0, 0, 0, 0], 8, (q) => 1 - q[3])).size, 8);
});
