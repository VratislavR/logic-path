/**
 * Booleovská algebra pre hru: parser výrazov, vyhodnotenie, pravdivostné tabuľky,
 * K-mapa v rozložení z predmetu Logické systémy, normálne formy a presná minimalizácia (≤ 4 premenné).
 *
 * Funkcia = { vars: ['A','B','C'], out: [0,1,'x',...] }, riadok r má prvú premennú ako MSB (ako v PT).
 */

export const X = 'x';

// ------------------------------------------------------------------ parser

const NOT = new Set(['!', '¬', '~', '/']);
const AND = new Set(['.', '*', '·', '&']);
const XOR = new Set(['⊕', '^']);

/** Syntax: A' / !A / ¬A / ~A negácia, A.B alebo AB súčin, A+B súčet, A⊕B / A^B, A→B / A=>B, A↔B / A<=>B, 0, 1, zátvorky. */
export function parse(src) {
  const s = String(src).replace(/\s+/g, '').replace(/<=>|<->/g, '↔').replace(/=>|->/g, '→');
  let i = 0;
  const peek = () => s[i];
  const fail = (msg) => {
    throw new Error(i < s.length ? `${msg} (znak „${s[i]}“ na pozícii ${i + 1})` : `${msg} (výraz končí predčasne)`);
  };
  const post = (n) => {
    while (peek() === "'" || peek() === '’') { i++; n = { t: 'not', a: n }; }
    return n;
  };
  const primary = () => {
    const c = peek();
    if (c === '(') {
      i++;
      const n = equiv();
      if (peek() !== ')') fail('Chýba zatváracia zátvorka');
      i++;
      return n;
    }
    if (c === '0' || c === '1') { i++; return { t: 'const', v: +c }; }
    if (c && /[A-Za-z]/.test(c)) {
      // premenná: písmeno a voliteľne číslice (Q1, Q0) — AB je stále A.B
      let name = c.toUpperCase();
      i++;
      while (/[0-9]/.test(peek() || '')) name += s[i++];
      return { t: 'var', n: name };
    }
    return fail('Čakám premennú, 0, 1 alebo zátvorku');
  };
  const unary = () => {
    if (NOT.has(peek())) { i++; return post({ t: 'not', a: unary() }); }
    return post(primary());
  };
  const and = () => {
    const a = [unary()];
    for (;;) {
      const c = peek();
      if (AND.has(c)) { i++; a.push(unary()); }
      else if (c && (/[A-Za-z01(]/.test(c) || NOT.has(c))) a.push(unary());
      else break;
    }
    return a.length > 1 ? { t: 'and', a } : a[0];
  };
  const xor = () => {
    const a = [and()];
    while (XOR.has(peek())) { i++; a.push(and()); }
    return a.length > 1 ? { t: 'xor', a } : a[0];
  };
  const or = () => {
    const a = [xor()];
    while (peek() === '+' || peek() === '|') { i++; a.push(xor()); }
    return a.length > 1 ? { t: 'or', a } : a[0];
  };
  const imp = () => {
    const l = or();
    if (peek() === '→') { i++; return { t: 'imp', a: [l, imp()] }; }
    return l;
  };
  const equiv = () => {
    let l = imp();
    while (peek() === '↔') { i++; l = { t: 'eqv', a: [l, imp()] }; }
    return l;
  };
  if (!s) throw new Error('Výraz je prázdny');
  const n = equiv();
  if (i < s.length) fail('Nečakaný znak');
  return n;
}

export function evaluate(n, env) {
  switch (n.t) {
    case 'var': return env[n.n] ?? 0;
    case 'const': return n.v;
    case 'not': return 1 - evaluate(n.a, env);
    case 'and': return n.a.every((x) => evaluate(x, env)) ? 1 : 0;
    case 'or': return n.a.some((x) => evaluate(x, env)) ? 1 : 0;
    case 'xor': return n.a.reduce((s, x) => s ^ evaluate(x, env), 0);
    case 'imp': return !evaluate(n.a[0], env) || evaluate(n.a[1], env) ? 1 : 0;
    case 'eqv': return evaluate(n.a[0], env) === evaluate(n.a[1], env) ? 1 : 0;
  }
  throw new Error('Neznámy uzol ' + n.t);
}

export function envOf(row, vars) {
  const e = {};
  vars.forEach((v, k) => (e[v] = (row >> (vars.length - 1 - k)) & 1));
  return e;
}

export const bitsOf = (row, n) => row.toString(2).padStart(n, '0');

export function truth(n, vars) {
  return Array.from({ length: 1 << vars.length }, (_, r) => evaluate(n, envOf(r, vars)));
}

export function varsIn(n, out = new Set()) {
  if (n.t === 'var') out.add(n.n);
  else if (n.a) (Array.isArray(n.a) ? n.a : [n.a]).forEach((x) => varsIn(x, out));
  return out;
}

// ------------------------------------------------------------------ zobrazenie

const WRAP_AND = ['or', 'xor', 'imp', 'eqv'];

function show(n, leaf, not) {
  const kid = (x, wrap) => (wrap ? `(${show(x, leaf, not)})` : show(x, leaf, not));
  switch (n.t) {
    case 'var': return leaf(n.n);
    case 'const': return String(n.v);
    case 'not': return not(n.a, show(n.a, leaf, not));
    case 'and': return n.a.map((x) => kid(x, WRAP_AND.includes(x.t))).join('.');
    case 'xor': return n.a.map((x) => kid(x, ['or', 'imp', 'eqv'].includes(x.t))).join(' ⊕ ');
    case 'or': return n.a.map((x) => kid(x, ['imp', 'eqv'].includes(x.t))).join(' + ');
    case 'imp': return n.a.map((x) => kid(x, ['imp', 'eqv'].includes(x.t))).join(' → ');
    case 'eqv': return n.a.map((x) => kid(x, x.t === 'eqv')).join(' ↔ ');
  }
  return '?';
}

/** HTML so skutočnými čiarami nad negáciou, ako sa píše na cvičeniach. */
export const toHTML = (n) => show(n, (v) => v, (_, inner) => `<span class="ov">${inner}</span>`);

/** Text, ktorý sa dá napísať do políčka (A' pre negáciu premennej, !(…) pre skupinu). */
export const toInput = (n) => show(n, (v) => v, (a, inner) => (a.t === 'var' ? `${inner}'` : a.t === 'not' ? `!${inner}` : `!(${inner})`));

export const html = (src) => toHTML(parse(src));

// ------------------------------------------------------------------ K-mapa (Obr. 3.1 zbierky)

const GRAY = [0, 1, 3, 2];

/** Rozloženie K-mapy: cell[r][c] = číslo riadku PT. Pruhy A, B sú vpravo, C, D hore (Obr. 3.1). */
export function kmapLayout(n) {
  if (n === 2) return { rows: 2, cols: 2, cell: [[0, 1], [2, 3]] };
  if (n === 3) return { rows: 2, cols: 4, cell: [0, 1].map((a) => GRAY.map((bc) => (a << 2) | bc)) };
  if (n === 4) return { rows: 4, cols: 4, cell: GRAY.map((ab) => GRAY.map((cd) => (ab << 2) | cd)) };
  throw new Error('K-mapa len pre 2 až 4 premenné');
}

// ------------------------------------------------------------------ kocky (slučky, implikanty)

export const pop = (x) => { let c = 0; while (x) { c += x & 1; x >>= 1; } return c; };

/** Kocka = pevné bity (mask) s hodnotami (val); bunky = všetky riadky, ktoré sa s ňou zhodujú. */
export function cubeCells(mask, val, n) {
  const out = [];
  for (let r = 0; r < 1 << n; r++) if ((r & mask) === val) out.push(r);
  return out;
}

/** Je množina buniek slučka (kocka)? Vráti {mask,val} alebo null. Rieši aj „3D“ susednosť okrajov. */
export function cubeOf(cells, n) {
  if (!cells.length) return null;
  const all = (1 << n) - 1;
  let andv = all, orv = 0;
  for (const c of cells) { andv &= c; orv |= c; }
  const mask = all & ~(andv ^ orv);
  if (new Set(cells).size !== 1 << (n - pop(mask))) return null;
  return { mask, val: andv & mask };
}

/** Kocka → člen: súčin (slučka jednotiek) alebo súčet (slučka núl, maxterm). */
export function cubeAst(cube, vars, zeros = false) {
  const n = vars.length;
  const lits = [];
  vars.forEach((v, k) => {
    const bit = 1 << (n - 1 - k);
    if (!(cube.mask & bit)) return;
    const negated = zeros ? (cube.val & bit) !== 0 : (cube.val & bit) === 0;
    lits.push(negated ? { t: 'not', a: { t: 'var', n: v } } : { t: 'var', n: v });
  });
  if (!lits.length) return { t: 'const', v: zeros ? 0 : 1 };
  return lits.length === 1 ? lits[0] : { t: zeros ? 'or' : 'and', a: lits };
}

export function sumAst(cubes, vars, zeros = false) {
  if (!cubes.length) return { t: 'const', v: zeros ? 1 : 0 };
  const terms = cubes.map((c) => cubeAst(c, vars, zeros));
  return terms.length === 1 ? terms[0] : { t: zeros ? 'and' : 'or', a: terms };
}

// ------------------------------------------------------------------ minimalizácia

export const onesOf = (out) => out.flatMap((v, r) => (v === 1 ? [r] : []));
export const zerosOf = (out) => out.flatMap((v, r) => (v === 0 ? [r] : []));
export const dcOf = (out) => out.flatMap((v, r) => (v === X ? [r] : []));

/** Všetky prosté implikanty (najväčšie možné slučky) pre množinu `on` s neurčenými stavmi `dc`. */
export function primeImplicants(on, dc, n) {
  const care = new Set([...on, ...dc]);
  const onSet = new Set(on);
  const cubes = [];
  for (let mask = 0; mask < 1 << n; mask++)
    for (let val = 0; val < 1 << n; val++) {
      if (val & ~mask) continue;
      const cells = cubeCells(mask, val, n);
      if (cells.every((c) => care.has(c))) cubes.push({ mask, val, cells });
    }
  return cubes.filter(
    (c) => c.cells.some((x) => onSet.has(x)) &&
      !cubes.some((d) => d.cells.length > c.cells.length && c.cells.every((x) => d.cells.includes(x))),
  );
}

/** Presné minimálne pokrytie: najmenej členov, potom najmenej písmen. */
export function minimalCover(on, dc, n) {
  if (!on.length) return { cubes: [], terms: 0, literals: 0 };
  const P = primeImplicants(on, dc, n);
  let best = null;
  const rec = (uncovered, chosen) => {
    if (!uncovered.length) {
      const lit = chosen.reduce((s, p) => s + pop(p.mask), 0);
      if (!best || chosen.length < best.terms || (chosen.length === best.terms && lit < best.literals))
        best = { cubes: [...chosen], terms: chosen.length, literals: lit };
      return;
    }
    if (best && chosen.length >= best.terms) return;
    let opts = null;
    for (const m of uncovered) {
      const o = P.filter((p) => p.cells.includes(m));
      if (!opts || o.length < opts.length) opts = o;
    }
    for (const p of opts) rec(uncovered.filter((m) => !p.cells.includes(m)), [...chosen, p]);
  };
  rec(on, []);
  return best;
}

export const minimalSOP = (fn) => minimalCover(onesOf(fn.out), dcOf(fn.out), fn.vars.length);
export const minimalPOS = (fn) => minimalCover(zerosOf(fn.out), dcOf(fn.out), fn.vars.length);
export const mdnfAst = (fn) => sumAst(minimalSOP(fn).cubes, fn.vars, false);
export const mknfAst = (fn) => sumAst(minimalPOS(fn).cubes, fn.vars, true);
const full = (fn) => (1 << fn.vars.length) - 1;
export const udnfAst = (fn) => sumAst(onesOf(fn.out).map((r) => ({ mask: full(fn), val: r })), fn.vars, false);
export const uknfAst = (fn) => sumAst(zerosOf(fn.out).map((r) => ({ mask: full(fn), val: r })), fn.vars, true);

// ------------------------------------------------------------------ tvary výrazov

const isLit = (n) => n.t === 'var' || (n.t === 'not' && n.a.t === 'var');
const litVar = (l) => (l.t === 'var' ? l.n : l.a.n);
const litKey = (l) => (l.t === 'var' ? l.n : l.a.n + "'");

/** Súčet súčinov → pole členov (pole literálov), inak null. */
export function sopTerms(n) {
  const out = [];
  for (const t of n.t === 'or' ? n.a : [n]) {
    const lits = t.t === 'and' ? t.a : [t];
    if (!lits.every(isLit)) return null;
    out.push(lits);
  }
  return out;
}

/** Súčin súčtov → pole činiteľov (pole literálov), inak null. */
export function posTerms(n) {
  const out = [];
  for (const f of n.t === 'and' ? n.a : [n]) {
    const lits = f.t === 'or' ? f.a : [f];
    if (!lits.every(isLit)) return null;
    out.push(lits);
  }
  return out;
}

const countLits = (terms) => terms.reduce((s, t) => s + t.length, 0);

function onlyGate(n, op) {
  if (n.t === 'var') return true;
  if (n.t !== 'not') return false;
  const a = n.a;
  if (a.t === 'var') return true;
  if (a.t === op) return a.a.every((x) => onlyGate(x, op));
  if (a.t === 'not') return onlyGate(a, op);
  return false;
}
/** Iba hradlá NAND (invertor = jednovstupový NAND); negované vstupy sú dovolené. */
export const onlyNand = (n) => onlyGate(n, 'and');
export const onlyNor = (n) => onlyGate(n, 'or');

function seriesParallel(n, negated) {
  if (n.t === 'var') return !negated;
  if (n.t === 'not') return negated && n.a.t === 'var';
  if (n.t === 'and' || n.t === 'or') return n.a.every((x) => seriesParallel(x, negated));
  return false;
}
export const leafCount = (n) => (n.t === 'var' ? 1 : n.a ? (Array.isArray(n.a) ? n.a : [n.a]).reduce((s, x) => s + leafCount(x), 0) : 0);

const FORM_NAME = { udnf: 'ÚDNF', uknf: 'ÚKNF', mdnf: 'MDNF', mknf: 'MKNF', nand: 'zápis iba s NAND', nor: 'zápis iba s NOR', pu: 'pull-up', pd: 'pull-down' };

function fullForm(terms, n, what) {
  if (terms.some((lits) => lits.length !== n || new Set(lits.map(litVar)).size !== n))
    return `Každý elementárny ${what} musí obsahovať všetkých ${n} premenných (priamo alebo negovane).`;
  if (new Set(terms.map((l) => l.map(litKey).sort().join())).size !== terms.length) return `Niektorý elementárny ${what} sa opakuje.`;
  return null;
}

/**
 * Skontroluje výraz študenta voči funkcii a požadovanému tvaru.
 * form: any | udnf | uknf | mdnf | mknf | nand | nor | pu (rovná sa f, iba negované vstupy) | pd (rovná sa f̄, iba priame vstupy)
 * Vráti { ok, msg, ast, row? } — row je riadok PT s protipríkladom.
 */
export function checkExpr(src, fn, form = 'any') {
  let ast;
  try { ast = parse(src); } catch (e) { return { ok: false, msg: 'Výrazu nerozumiem: ' + e.message }; }
  const unknown = [...varsIn(ast)].filter((v) => !fn.vars.includes(v));
  if (unknown.length) return { ok: false, ast, msg: `Premenná ${unknown.join(', ')} v zadaní nie je. Použi ${fn.vars.join(', ')}.` };
  const target = form === 'pd' ? fn.out.map((v) => (v === X ? X : 1 - v)) : fn.out;
  const got = truth(ast, fn.vars);
  const bad = target.findIndex((v, r) => v !== X && v !== got[r]);
  if (bad >= 0) {
    const env = envOf(bad, fn.vars);
    const where = fn.vars.map((v) => `${v}=${env[v]}`).join(', ');
    return { ok: false, ast, row: bad, msg: `Výraz nie je ekvivalentný: pre ${where} dáva ${got[bad]}, ale ${form === 'pd' ? 'pull-down má viesť pri f̄ =' : 'funkcia má'} ${target[bad]}.` };
  }
  const n = fn.vars.length;
  let err = null;
  switch (form) {
    case 'udnf': {
      const t = sopTerms(ast);
      err = t ? fullForm(t, n, 'súčin') : 'ÚDNF musí byť súčet elementárnych súčinov (bez zátvoriek a bez negácií nad skupinami).';
      break;
    }
    case 'uknf': {
      const t = posTerms(ast);
      err = t ? fullForm(t, n, 'súčet') : 'ÚKNF musí byť súčin elementárnych súčtov v zátvorkách.';
      break;
    }
    case 'mdnf':
    case 'mknf': {
      const sop = form === 'mdnf';
      const t = sop ? sopTerms(ast) : posTerms(ast);
      if (!t) { err = sop ? "MDNF musí byť súčet súčinov literálov (napr. A.B' + C)." : "MKNF musí byť súčin súčtov literálov (napr. (A + B').C)."; break; }
      const best = sop ? minimalSOP(fn) : minimalPOS(fn);
      const have = [t.length, countLits(t)];
      if (have[0] > best.terms || (have[0] === best.terms && have[1] > best.literals))
        err = `Výraz je správny, ale nie minimálny: máš ${have[0]} ${sop ? 'mintermy' : 'maxtermy'} a ${have[1]} písmen, ide to s ${best.terms} a ${best.literals}. Hľadaj väčšie slučky.`;
      break;
    }
    case 'nand':
      if (!onlyNand(ast)) err = 'Výraz je ekvivalentný, ale nie je zapísaný iba pomocou NAND: každý súčin musí byť pod negáciou a nesmie ostať žiadne „+“.';
      break;
    case 'nor':
      if (!onlyNor(ast)) err = 'Výraz je ekvivalentný, ale nie je zapísaný iba pomocou NOR: každý súčet musí byť pod negáciou a nesmie ostať žiadna „.“.';
      break;
    case 'pu':
      if (!seriesParallel(ast, true)) err = 'Pull-up (PMOS) píšeme iba s negovanými vstupmi (A\', B\'…), súčin = séria, súčet = paralela, bez negácií nad skupinami.';
      break;
    case 'pd':
      if (!seriesParallel(ast, false)) err = 'Pull-down (NMOS) píšeme iba s priamymi vstupmi (A, B…), súčin = séria, súčet = paralela.';
      break;
  }
  if (err) return { ok: false, ast, msg: err };
  return { ok: true, ast, msg: FORM_NAME[form] ? `Správne, ${FORM_NAME[form]} sedí.` : 'Správne.' };
}

// ------------------------------------------------------------------ hradlá a tranzistory

/** Počet MOS tranzistorov hradla s k vstupmi (kapitoly 7 a 8 zbierky: NOT 2, NAND/NOR 2k, AND/OR 2k+2). */
export const gateTransistors = (type, k) => (type === 'NOT' ? 2 : type === 'NAND' || type === 'NOR' ? 2 * k : 2 * k + 2);

/**
 * Tranzistory pre MDNF z hradiel: AND–OR a po De Morganovi NAND–NAND. Invertory raz na premennú.
 * Overené na Obr. 7.2 a 7.3 zbierky (36 a 28 tranzistorov).
 */
export function sopTransistors(cubes, vars) {
  const n = vars.length;
  const lits = cubes.map((c) => vars.flatMap((v, k) => {
    const bit = 1 << (n - 1 - k);
    return c.mask & bit ? [{ v, neg: !(c.val & bit) }] : [];
  }));
  const multi = lits.filter((l) => l.length > 1);
  const single = lits.filter((l) => l.length === 1).map((l) => l[0]);
  const invAO = new Set(lits.flat().filter((l) => l.neg).map((l) => l.v));
  let andOr = invAO.size * 2 + multi.reduce((s, l) => s + gateTransistors('AND', l.length), 0);
  if (lits.length > 1) andOr += gateTransistors('OR', lits.length);
  // NAND–NAND: viacpísmenový člen → NAND; jednopísmenový člen vstupuje do koncového NAND negovaný.
  const invN = new Set([...multi.flat().filter((l) => l.neg).map((l) => l.v), ...single.filter((l) => !l.neg).map((l) => l.v)]);
  let nand = invN.size * 2 + multi.reduce((s, l) => s + gateTransistors('NAND', l.length), 0);
  nand += lits.length > 1 ? gateTransistors('NAND', lits.length) : multi.length ? 2 : 0;
  return { andOr, nand, gates: invAO.size + multi.length + (lits.length > 1 ? 1 : 0) };
}

// ------------------------------------------------------------------ statické hazardy

/**
 * Hazard statickej 1: dvojice susedných jednotkových bodov (líšia sa v jednej premennej),
 * ktoré nemajú spoločnú slučku. cubes = slučky s poľom cells.
 */
export function hazards(on, cubes) {
  return on.flatMap((a) => on.filter((b) => b > a && pop(a ^ b) === 1 && !cubes.some((c) => c.cells.includes(a) && c.cells.includes(b))).map((b) => [a, b]));
}
