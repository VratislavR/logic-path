/** Spoločné pomôcky generátorov úloh (levels.js, lectures.js): náhoda, políčka odpovedí, tabuľky, nápovedy. Bez DOM. */

import * as L from './logic.js';
import { X } from './logic.js';
import { FF_INPUTS } from './seq.js';

export const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const V3 = ['A', 'B', 'C'], V4 = ['A', 'B', 'C', 'D'];
export const bin = (v, n) => v.toString(2).padStart(n, '0');
export const H = L.toHTML;
export const lit = (v, neg) => (neg ? { t: 'not', a: { t: 'var', n: v } } : { t: 'var', n: v });
export const show = (v) => (v === X ? 'X' : String(v));
export const ovr = (s) => `<span class="ov">${s}</span>`;
export const plural = (n, one, few, many) => (n === 1 ? one : n > 1 && n < 5 ? few : many);
export const ok = (msg = 'Správne!') => ({ ok: true, msg });
export const no = (msg) => ({ ok: false, msg });

function parseNum(s, base) {
  let t = String(s).trim().replace(/[\s_|]/g, '');
  if (base === 16) t = t.replace(/^0x/i, '').replace(/h$/i, '');
  if (base === 2) t = t.replace(/b$/i, '');
  if (base === 10) t = t.replace(/d$/i, '').replace(',', '.');
  const re = { 2: /^[01]+$/, 10: /^-?\d+$/, 16: /^[0-9a-f]+$/i }[base];
  return re.test(t) ? parseInt(t, base) : NaN;
}
export const numField = (label, answer, base = 10, extra = '') => ({
  label, kind: 'number', answer: base === 16 ? answer.toString(16).toUpperCase() : answer.toString(base),
  placeholder: { 2: 'napr. 101101', 10: 'číslo', 16: 'napr. 2F' }[base],
  check: (s) => {
    const v = parseNum(s, base);
    if (Number.isNaN(v)) return no(`„${s}“ nie je číslo v ${{ 2: 'dvojkovej', 10: 'desiatkovej', 16: 'šestnástkovej' }[base]} sústave.`);
    return v === answer ? ok() : no(`${s} nie je správne.${extra}`);
  },
});
export const exprField = (label, fn, form, answerAst, ph = "napr. A'.B + C") => ({
  label, kind: 'expr', check: (s) => L.checkExpr(s, fn, form), answer: L.toInput(answerAst), placeholder: ph,
});
export const fnOf = (ast, vars) => ({ vars, out: L.truth(ast, vars) });

/** Statická pravdivostná tabuľka do zadania alebo vysvetlenia. cols = [{name (html), vals}] */
export function ptHTML(vars, cols, hl = -1) {
  const n = vars.length;
  const rows = Array.from({ length: 1 << n }, (_, r) =>
    `<tr class="${r % 4 === 0 && r ? 'grp' : ''}${r === hl ? ' hl' : ''}">${bin(r, n).split('').map((b) => `<td>${b}</td>`).join('')}${cols.map((c, i) => `<td class="${i === 0 ? 'split' : ''}">${show(c.vals[r])}</td>`).join('')}</tr>`).join('');
  return `<table class="tt small"><thead><tr>${vars.map((v) => `<th>${v}</th>`).join('')}${cols.map((c, i) => `<th class="${i === 0 ? 'split' : ''}">${c.name}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
}

/** Očíslovaná K-mapa (červené čísla z Obr. 3.1) ako nápoveda. */
export function kmapNumbersHTML(n) {
  const lay = L.kmapLayout(n);
  return `<table class="tt small knum">${lay.cell.map((row) => `<tr>${row.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
}

/** Náhodný výraz v štýle príkladov 2.3 zbierky (súčet členov, občas zátvorka). */
export function randExpr(vars, terms = [2, 3]) {
  for (;;) {
    const nt = ri(...terms);
    const ts = [];
    for (let i = 0; i < nt; i++) {
      const k = ri(1, Math.min(3, vars.length));
      const vs = shuffle(vars).slice(0, k).sort((a, b) => vars.indexOf(a) - vars.indexOf(b));
      let f = vs.map((v) => lit(v, Math.random() < 0.45));
      if (f.length >= 2 && Math.random() < 0.3) f = [{ t: 'or', a: [f[0], f[1]] }, ...f.slice(2)];
      let t = f.length === 1 ? f[0] : { t: 'and', a: f };
      if (t.t === 'and' && Math.random() < 0.15) t = { t: 'not', a: t };
      ts.push(t);
    }
    const ast = { t: 'or', a: ts };
    const out = L.truth(ast, vars);
    const ones = out.filter((v) => v).length;
    if (ones > 0 && ones < out.length && L.minimalSOP({ vars, out }).terms >= 1) return ast;
  }
}

/** Náhodná funkcia s `ones` jednotkami a `dc` neurčenými stavmi, s aspoň `minTerms` členmi MDNF. */
export function randFn(vars, [lo, hi], dc = 0, minTerms = 2, pos = false) {
  const N = 1 << vars.length;
  for (;;) {
    const rows = shuffle([...Array(N).keys()]);
    const k = ri(lo, hi);
    const out = Array(N).fill(pos ? 1 : 0);
    rows.slice(0, k).forEach((r) => (out[r] = pos ? 0 : 1));
    rows.slice(k, k + dc).forEach((r) => (out[r] = X));
    const fn = { vars, out };
    const m = pos ? L.minimalPOS(fn) : L.minimalSOP(fn);
    if (m.terms >= minTerms) return fn;
  }
}

/** Tabuľka na vyplnenie stĺpca f pre danú funkciu. */
export const ptTask = (vars, out, fname = 'f', cycle) => ({
  head: [...vars, fname], rows: out.map((_, r) => [...bin(r, vars.length).split('').map(Number), '']),
  edit: [vars.length], expected: out.map((v) => [v]), groups: 4, split: [vars.length], cycle,
});

/** Rozpis výpočtu PT po členoch (ako Tab. 2.3). */
export function ptExplain(ast, vars) {
  const terms = ast.t === 'or' ? ast.a : [ast];
  const cols = terms.map((t) => ({ name: H(t), vals: L.truth(t, vars) }));
  if (terms.length > 1) cols.push({ name: 'f', vals: L.truth(ast, vars) });
  return `Každý člen vypočítame zvlášť a potom ich logicky sčítame (f = 1, ak je aspoň jeden člen 1):${ptHTML(vars, cols)}`;
}

export const LOOP_RULES = `<ul class="rules"><li>počet bodov v slučke je mocnina 2 (1, 2, 4, 8…)</li><li>slučky čo najväčšie, a čo najmenej slučiek</li><li>každý bod musí byť aspoň v jednej slučke, slučky sa môžu prekrývať</li><li>nikdy diagonálne; okraje mapy susedia (3D mapa)</li><li>X môžeš použiť ako 1 aj ako 0</li></ul>`;

export function essentialHint(fn, zeros) {
  const tgt = zeros ? L.zerosOf(fn.out) : L.onesOf(fn.out);
  const P = L.primeImplicants(tgt, L.dcOf(fn.out), fn.vars.length);
  for (const m of tgt) {
    const o = P.filter((p) => p.cells.includes(m));
    if (o.length === 1) return `Bod ${m} sa dá pokryť jedinou najväčšou slučkou: políčka ${o[0].cells.join(', ')} → ${zeros ? 'maxterm' : 'minterm'} <span class="ex">${H(L.cubeAst(o[0], fn.vars, zeros))}</span>. Takéto slučky musia byť v riešení vždy.`;
  }
  return `Začni najväčšou slučkou: políčka ${P.sort((a, b) => b.cells.length - a.cells.length)[0].cells.join(', ')}.`;
}

export const ffCols = (type, bits) => bits.flatMap((b) => FF_INPUTS[type].map((k) => `${k}${b}`));
