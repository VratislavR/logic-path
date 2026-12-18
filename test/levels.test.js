// Každý generátor úloh: žiadna výnimka a vzorové riešenie prejde vlastnou kontrolou.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HEXES } from '../js/levels.js';
import { ALGEBRA, SEG7 } from '../js/lectures.js';
import { THEORY } from '../js/theory.js';
import { parse, truth, hazards, primeImplicants, onesOf } from '../js/logic.js';

function verify(t, where) {
  assert.ok(t.prompt, `${where}: chýba zadanie`);
  const d = t.data;
  switch (t.widget) {
    case 'input':
      for (const f of d.fields) {
        const r = f.check(f.answer);
        assert.ok(r.ok, `${where}: vzorová odpoveď „${f.answer}“ neprešla: ${r.msg}`);
      }
      break;
    case 'choice':
      assert.ok(d.answer >= 0 && d.answer < d.options.length, `${where}: answer mimo rozsahu`);
      assert.equal(new Set(d.options).size, d.options.length, `${where}: duplicitné možnosti ${d.options}`);
      break;
    case 'table':
      assert.equal(d.expected.length, d.rows.length, where);
      d.expected.forEach((row) => assert.equal(row.length, d.edit.length, where));
      d.expected.flat().forEach((v) => assert.ok(v === 0 || v === 1 || v === 'x' || /^S\d$/.test(v), `${where}: zlá hodnota ${v}`));
      break;
    case 'kmap':
      if (d.mode === 'fill') assert.equal(d.expected.length, 1 << d.vars.length, where);
      if (d.mode === 'loops') assert.ok(d.values.includes(d.target), where);
      if (d.hazardFree) { const on = onesOf(d.values); assert.deepEqual(hazards(on, primeImplicants(on, [], d.vars.length)), [], where); }
      break;
    case 'timing':
      assert.ok(d.segs.length >= d.n + 1, where);
      assert.ok(d.segs.slice(1).every((s) => s.q === 0 || s.q === 1), `${where}: po prvom resete musí byť stav známy`);
      break;
    case 'partition':
      assert.deepEqual(d.expected.flat().sort(), [...d.fsm.states].sort(), where);
      break;
    case 'seg7':
      assert.match(d.code, /^[01]{7}$/, where);
      break;
    case 'bits':
      assert.ok(d.target < 2 ** d.n, where);
      break;
    default:
      assert.fail(`${where}: neznámy widget ${t.widget}`);
  }
}

test('všetky výzvy a testy generujú riešiteľné úlohy', () => {
  for (const hex of HEXES) {
    for (const ch of hex.challenges) for (let i = 0; i < 40; i++) verify(ch.gen(), `${hex.id}/${ch.id}`);
    for (let i = 0; i < 60; i++) verify(hex.quiz(), `${hex.id}/test`);
  }
});

test('mapa: požiadavky odkazujú na existujúce hexy a id sú jedinečné', () => {
  const ids = new Set(HEXES.map((h) => h.id));
  assert.equal(ids.size, HEXES.length);
  for (const h of HEXES) for (const r of h.requires) assert.ok(ids.has(r), `${h.id} → ${r}`);
  const chIds = HEXES.flatMap((h) => h.challenges.map((c) => c.id));
  assert.equal(new Set(chIds).size, chIds.length);
});

test('teória: má ju každý hex a neuvádza zdroje', () => {
  for (const h of HEXES) assert.ok(THEORY[h.id]?.length > 300, h.id);
  for (const [id, html] of Object.entries(THEORY)) assert.doesNotMatch(html, /zbierk|prednášk|Nagy|Stopjak|Kaprálik|kapitol|undefined/i, id);
});

test('zákony algebry: každý krok úpravy zachová funkciu', () => {
  const vars = ['A', 'B', 'C'];
  const n = (l) => (l.endsWith("'") ? l[0] : l + "'");
  for (const t of ALGEBRA) for (const lits of [['A', 'B', 'C'], ["C'", 'A', "B'"]]) {
    const [src, ...steps] = t(...lits, n);
    for (const [e] of steps) assert.deepEqual(truth(parse(e), vars), truth(parse(src), vars), `${src} → ${e}`);
  }
});

test('7-segmentovka: kódy sú rôzne, 6 a 9 majú päť segmentov', () => {
  assert.equal(new Set(SEG7).size, 10);
  for (const v of [6, 9]) assert.equal([...SEG7[v]].filter((c) => c === '0').length, 5);
});
