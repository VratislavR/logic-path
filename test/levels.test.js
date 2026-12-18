// Každý generátor úloh: žiadna výnimka a vzorové riešenie prejde vlastnou kontrolou.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HEXES } from '../js/levels.js';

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
      break;
    case 'timing':
      assert.ok(d.segs.length >= d.n + 1, where);
      assert.ok(d.segs.slice(1).every((s) => s.q === 0 || s.q === 1), `${where}: po prvom resete musí byť stav známy`);
      break;
    case 'partition':
      assert.deepEqual(d.expected.flat().sort(), [...d.fsm.states].sort(), where);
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
