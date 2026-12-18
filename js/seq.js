/** Sekvenčná logika: preklápacie obvody, časové priebehy, redukcia stavov automatu, počítadlá. */

import { X } from './logic.js';

export const FF_INPUTS = { D: ['D'], T: ['T'], JK: ['J', 'K'], SR: ['S', 'R'] };

/** Nasledujúci stav Q po aktívnej hrane hodín. '?' = neznámy stav (pred prvým resetom). */
export function ffNext(type, q, inp) {
  switch (type) {
    case 'D': return inp.D;
    case 'T': return inp.T ? (q === '?' ? '?' : 1 - q) : q;
    case 'JK':
      if (inp.J && inp.K) return q === '?' ? '?' : 1 - q;
      return inp.J ? 1 : inp.K ? 0 : q;
    case 'SR':
      if (inp.S && inp.R) return '!';
      return inp.S ? 1 : inp.R ? 0 : q;
  }
  throw new Error('Neznámy typ ' + type);
}

/** Tabuľka prechodov (Tab. 11.1): čo treba dať na vstupy, aby Q prešlo z q0 do q1. */
export function excitation(type, q0, q1) {
  switch (type) {
    case 'D': return { D: q1 };
    case 'T': return { T: q0 ^ q1 };
    case 'JK': return q0 === 0 ? { J: q1, K: X } : { J: X, K: 1 - q1 };
    case 'SR': return q0 === q1 ? (q1 ? { S: X, R: 0 } : { S: 0, R: X }) : q1 ? { S: 1, R: 0 } : { S: 0, R: 1 };
  }
  throw new Error('Neznámy typ ' + type);
}

/** Pomenovanie funkcie JK podľa zbierky (Memory, Jump, Kill, Toggle). */
export const jkName = (J, K) => (J ? (K ? 'Toggle' : 'Jump') : K ? 'Kill' : 'Memory');

/**
 * Časový priebeh preklápacieho obvodu.
 * spec = { type, n (počet aktívnych hrán), inputs: [{D}|{T}|{J,K}] na každú hranu,
 *          ctrl: { kind: 'reset'|'set', mode: 'sync'|'async', active: 0|1 },
 *          syncAt: [indexy hrán so synchrónnym riadením], pulses: [p…] async impulz po hrane p (−1 = pred prvou) }
 * Čas: aktívna hrana k je v t = k + 1; async impulz po hrane p trvá od p + 1.3 do p + 1.6.
 * Vráti segmenty Q: [{ from, to, q }] — q je 0, 1 alebo '?'.
 */
export function simulateTiming(spec) {
  const forced = spec.ctrl.kind === 'set' ? 1 : 0;
  const events = [];
  for (let k = 0; k < spec.n; k++) events.push({ t: k + 1, edge: k });
  if (spec.ctrl.mode === 'async') for (const p of spec.pulses || []) events.push({ t: p + 1.3, pulse: true });
  events.sort((a, b) => a.t - b.t);
  const segs = [];
  let q = '?';
  let from = 0;
  for (const e of events) {
    let nq;
    if (e.pulse) nq = forced;
    else if (spec.ctrl.mode === 'sync' && (spec.syncAt || []).includes(e.edge)) nq = forced;
    else nq = ffNext(spec.type, q, spec.inputs[e.edge]);
    segs.push({ from, to: e.t, q });
    from = e.t;
    q = nq;
  }
  segs.push({ from, to: spec.n + 1, q });
  return segs;
}

// ------------------------------------------------------------------ redukcia stavov (kapitola 10)

/**
 * Mealyho automat: { states: ['A',…], next: {A:[s0,s1]}, out: {A:[o0,o1]} }.
 * Vráti triedy ekvivalencie E1, E2, … až po Ek = Ek+1 (posledná je výsledok).
 */
export function equivalenceClasses(fsm) {
  const { states } = fsm;
  let cls = Object.fromEntries(states.map((s) => [s, fsm.out[s].join()]));
  const groups = (c) => {
    const m = new Map();
    for (const s of states) m.set(c[s], [...(m.get(c[s]) || []), s]);
    return [...m.values()];
  };
  const history = [groups(cls)];
  for (;;) {
    const next = Object.fromEntries(states.map((s) => [s, cls[s] + '|' + fsm.next[s].map((t) => cls[t]).join()]));
    const g = groups(next);
    if (g.length === history[history.length - 1].length) break;
    history.push(g);
    cls = next;
  }
  return history;
}

export const partitionText = (p) => p.map((g) => `{${g.join(', ')}}`).join('');

/** Zredukovaný automat: nové stavy S1, S2, … v poradí množín. */
export function reducedTable(fsm, partition) {
  const name = {};
  partition.forEach((g, i) => g.forEach((s) => (name[s] = 'S' + (i + 1))));
  return partition.map((g, i) => ({
    state: 'S' + (i + 1),
    members: g,
    next: fsm.next[g[0]].map((t) => name[t]),
    out: fsm.out[g[0]],
  }));
}

// ------------------------------------------------------------------ počítadlá (kapitola 12)

/** Postupnosť stavov počítadla: od `from` po `to` s krokom `step` (vpred aj vzad), potom späť na začiatok. */
export function counterSequence(from, to, step) {
  const seq = [];
  const dir = to >= from ? 1 : -1;
  for (let v = from; dir > 0 ? v <= to : v >= to; v += dir * step) seq.push(v);
  return seq;
}

/**
 * Tabuľka stavov synchrónneho počítadla s daným typom preklápacích obvodov.
 * Riadky pre všetky kombinácie bitov; nepoužité stavy majú X (stav, na ktorom nezáleží).
 */
export function counterTable(seq, bits, type) {
  const nextOf = new Map(seq.map((v, i) => [v, seq[(i + 1) % seq.length]]));
  const rows = [];
  for (let v = 0; v < 1 << bits; v++) {
    const q0 = [...Array(bits)].map((_, b) => (v >> (bits - 1 - b)) & 1);
    if (!nextOf.has(v)) { rows.push({ v, q0, q1: q0.map(() => X), exc: q0.map(() => FF_INPUTS[type].map(() => X)) }); continue; }
    const n = nextOf.get(v);
    const q1 = [...Array(bits)].map((_, b) => (n >> (bits - 1 - b)) & 1);
    rows.push({ v, q0, q1, exc: q0.map((a, b) => FF_INPUTS[type].map((k) => excitation(type, a, q1[b])[k])) });
  }
  return rows;
}

// ------------------------------------------------------------------ latch a registre

/**
 * D latch: priepustný je v intervaloch [k, k + 0.5) pre k = 1…n, inak pamätá.
 * d = [[t, v], …] zmeny vstupu D. Úseky Q sa delia pri otvorení latchu a pri každej zmene D.
 */
export function simulateLatch(n, d) {
  const at = (t) => d.filter(([x]) => x <= t).pop()[1];
  const cuts = [...new Set([...Array(n).keys()].map((k) => k + 1).concat(d.map(([t]) => t).filter((t) => t > 1)))].sort((a, b) => a - b);
  const segs = [{ from: 0, to: cuts[0], q: '?' }];
  cuts.forEach((t, i) => {
    const open = t - Math.floor(t) < 0.5;
    segs.push({ from: t, to: cuts[i + 1] ?? n + 1, q: open ? at(t) : segs[segs.length - 1].q });
  });
  return segs;
}

/** Posun doprava (DATA IN → Q0 → Q1 → …): vráti stavy po každom takte. feed(stav, takt) = nový bit Q0. */
export function shiftStates(init, steps, feed) {
  const out = [];
  let q = init;
  for (let t = 0; t < steps; t++) out.push((q = [feed(q, t), ...q.slice(0, -1)]));
  return out;
}
