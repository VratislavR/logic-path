/**
 * Obsah hry: hexy (kapitoly zbierky Nagy & Stopjaková, Logické systémy, STU 2024, CC BY 4.0),
 * výzvy a generátory úloh. Každá úloha sa generuje znova, takže sa nedá naučiť naspamäť.
 *
 * Úloha = { prompt, figure?, widget, data, hints: [html], explain: html }
 *   figure: html reťazec alebo { kmap: {vars, values} }
 */

import * as L from './logic.js';
import { X } from './logic.js';
import { excitation, ffNext, jkName, simulateTiming, equivalenceClasses, partitionText, reducedTable, counterSequence, counterTable, FF_INPUTS } from './seq.js';
import { gateSVG, cmosSVG } from './figures.js';

// ------------------------------------------------------------------ pomocníci

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const V2 = ['A', 'B'], V3 = ['A', 'B', 'C'], V4 = ['A', 'B', 'C', 'D'];
const bin = (v, n) => v.toString(2).padStart(n, '0');
const H = L.toHTML;
const lit = (v, neg) => (neg ? { t: 'not', a: { t: 'var', n: v } } : { t: 'var', n: v });
const show = (v) => (v === X ? 'X' : String(v));
const ovr = (s) => `<span class="ov">${s}</span>`;
const plural = (n, one, few, many) => (n === 1 ? one : n > 1 && n < 5 ? few : many);
const ok = (msg = 'Správne!') => ({ ok: true, msg });
const no = (msg) => ({ ok: false, msg });

function parseNum(s, base) {
  let t = String(s).trim().replace(/[\s_|]/g, '');
  if (base === 16) t = t.replace(/^0x/i, '').replace(/h$/i, '');
  if (base === 2) t = t.replace(/b$/i, '');
  if (base === 10) t = t.replace(/d$/i, '').replace(',', '.');
  const re = { 2: /^[01]+$/, 10: /^-?\d+$/, 16: /^[0-9a-f]+$/i }[base];
  return re.test(t) ? parseInt(t, base) : NaN;
}
const numField = (label, answer, base = 10, extra = '') => ({
  label, kind: 'number', answer: base === 16 ? answer.toString(16).toUpperCase() : answer.toString(base),
  placeholder: { 2: 'napr. 101101', 10: 'číslo', 16: 'napr. 2F' }[base],
  check: (s) => {
    const v = parseNum(s, base);
    if (Number.isNaN(v)) return no(`„${s}“ nie je číslo v ${{ 2: 'dvojkovej', 10: 'desiatkovej', 16: 'šestnástkovej' }[base]} sústave.`);
    return v === answer ? ok() : no(`${s} nie je správne.${extra}`);
  },
});
const exprField = (label, fn, form, answerAst, ph = "napr. A'.B + C") => ({
  label, kind: 'expr', check: (s) => L.checkExpr(s, fn, form), answer: L.toInput(answerAst), placeholder: ph,
});
const fnOf = (ast, vars) => ({ vars, out: L.truth(ast, vars) });

/** Statická pravdivostná tabuľka do zadania alebo vysvetlenia. cols = [{name (html), vals}] */
function ptHTML(vars, cols, hl = -1) {
  const n = vars.length;
  const rows = Array.from({ length: 1 << n }, (_, r) =>
    `<tr class="${r % 4 === 0 && r ? 'grp' : ''}${r === hl ? ' hl' : ''}">${bin(r, n).split('').map((b) => `<td>${b}</td>`).join('')}${cols.map((c, i) => `<td class="${i === 0 ? 'split' : ''}">${show(c.vals[r])}</td>`).join('')}</tr>`).join('');
  return `<table class="tt small"><thead><tr>${vars.map((v) => `<th>${v}</th>`).join('')}${cols.map((c, i) => `<th class="${i === 0 ? 'split' : ''}">${c.name}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
}

/** Očíslovaná K-mapa (červené čísla z Obr. 3.1) ako nápoveda. */
function kmapNumbersHTML(n) {
  const lay = L.kmapLayout(n);
  return `<table class="tt small knum">${lay.cell.map((row) => `<tr>${row.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
}

/** Náhodný výraz v štýle príkladov 2.3 zbierky (súčet členov, občas zátvorka). */
function randExpr(vars, terms = [2, 3]) {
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
function randFn(vars, [lo, hi], dc = 0, minTerms = 2, pos = false) {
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
const ptTask = (vars, out, fname = 'f', cycle) => ({
  head: [...vars, fname], rows: out.map((_, r) => [...bin(r, vars.length).split('').map(Number), '']),
  edit: [vars.length], expected: out.map((v) => [v]), groups: 4, split: [vars.length], cycle,
});

/** Rozpis výpočtu PT po členoch (ako Tab. 2.3). */
function ptExplain(ast, vars) {
  const terms = ast.t === 'or' ? ast.a : [ast];
  const cols = terms.map((t) => ({ name: H(t), vals: L.truth(t, vars) }));
  if (terms.length > 1) cols.push({ name: 'f', vals: L.truth(ast, vars) });
  return `Každý člen vypočítame zvlášť a potom ich logicky sčítame (f = 1, ak je aspoň jeden člen 1):${ptHTML(vars, cols)}`;
}

// ------------------------------------------------------------------ 1 Číselné sústavy

function divTable(v, base = 2) {
  const rows = [];
  let x = v;
  do { rows.push(`${x} : ${base} = ${Math.floor(x / base)} zvyšok <b>${(x % base).toString(base).toUpperCase()}</b>`); x = Math.floor(x / base); } while (x > 0);
  rows[0] += ' ← LSB';
  rows[rows.length - 1] += ' ← MSB';
  return `<pre class="steps">${rows.join('\n')}</pre>`;
}
const weights = (v) => { const out = []; for (let b = 7; b >= 0; b--) if ((v >> b) & 1) out.push(2 ** b); return out; };
const nibbles = (v) => { const s = v.toString(2); return s.padStart(Math.ceil(s.length / 4) * 4, '0').match(/.{4}/g); };

const decToBin = () => {
  const v = ri(19, 250);
  return {
    prompt: `Nastav bity tak, aby dvojkové číslo malo hodnotu <b>${v}</b><sub>D</sub>.`,
    widget: 'bits', data: { n: 8, target: v },
    hints: [
      'Každý bit má váhu 2<sup>i</sup> (128, 64, 32, … 1). Číslo je súčet váh tých bitov, ktoré sú v jednotke.',
      `Zober najväčšiu váhu, ktorá sa zmestí: ${weights(v)[0]}. Zostane ${v - weights(v)[0]} — pokračuj rovnako s menšími váhami.`,
      `Postup zo zbierky — delenie dvomi, zvyšky čítame zdola nahor:${divTable(v)}`,
    ],
    explain: `${v} = ${weights(v).join(' + ')}, teda <b>${v}<sub>D</sub> = ${v.toString(2)}<sub>B</sub></b>. Delením dvomi:${divTable(v)}`,
  };
};

const binToDec = () => {
  const v = ri(20, 400);
  const b = v.toString(2);
  return {
    prompt: `Preveď <b>${b}</b><sub>B</sub> do desiatkovej sústavy.`,
    widget: 'input', data: { fields: [numField('Desiatkovo:', v, 10)] },
    hints: [
      'Sčítaj bitové váhy tých pozícií, kde je jednotka. Najpravejší bit (LSB) má váhu 1, ďalší 2, 4, 8…',
      `Váhy pozícií zľava: ${b.split('').map((_, i) => 2 ** (b.length - 1 - i)).join(', ')}.`,
      `Jednotky sú na pozíciách s váhami ${b.split('').flatMap((c, i) => (c === '1' ? [2 ** (b.length - 1 - i)] : [])).join(' + ')}.`,
    ],
    explain: `${b}<sub>B</sub> = ${b.split('').flatMap((c, i) => (c === '1' ? [2 ** (b.length - 1 - i)] : [])).join(' + ')} = <b>${v}<sub>D</sub></b> (súčet bitových váh, Obr. 1.2).`,
  };
};

const hexTask = () => {
  const kind = pick(['d2h', 'h2d', 'b2h']);
  const v = kind === 'h2d' ? ri(20, 4000) : ri(20, 500);
  const hx = v.toString(16).toUpperCase();
  const nb = nibbles(v);
  const way = `${v}<sub>D</sub> = ${v.toString(2)}<sub>B</sub> = ${nb.join(' | ')} = ${nb.map((q) => parseInt(q, 2).toString(16).toUpperCase()).join(' | ')} = <b>${hx}<sub>H</sub></b>`;
  if (kind === 'h2d') return {
    prompt: `Preveď <b>${hx}</b><sub>H</sub> do desiatkovej sústavy.`,
    widget: 'input', data: { fields: [numField('Desiatkovo:', v, 10)] },
    hints: [
      'Každú hexadecimálnu číslicu prepíš na 4 bity (A = 1010, B = 1011, C = 1100, D = 1101, E = 1110, F = 1111), potom sčítaj bitové váhy.',
      `Alebo priamo: váhy pozícií sú 1, 16, 256, 4096. ${hx} = ${hx.split('').map((c, i) => `${parseInt(c, 16)}·${16 ** (hx.length - 1 - i)}`).join(' + ')}.`,
      `${hx}<sub>H</sub> = ${nb.join(' ')}<sub>B</sub>.`,
    ],
    explain: `${hx}<sub>H</sub> = ${nb.join(' | ')}<sub>B</sub> = ${hx.split('').map((c, i) => `${parseInt(c, 16)}·${16 ** (hx.length - 1 - i)}`).join(' + ')} = <b>${v}<sub>D</sub></b>.`,
  };
  const fromBin = kind === 'b2h';
  return {
    prompt: fromBin ? `Preveď <b>${v.toString(2)}</b><sub>B</sub> do šestnástkovej sústavy.` : `Preveď <b>${v}</b><sub>D</sub> do šestnástkovej sústavy.`,
    widget: 'input', data: { fields: [numField('Šestnástkovo:', v, 16)] },
    hints: [
      fromBin ? 'Rozdeľ bity po štvoriciach od najmenej významového bitu (sprava) a každú štvoricu prepíš na jednu hex číslicu.' : 'Najprv preveď číslo do dvojkovej sústavy, potom ho rozdeľ po štvoriciach bitov od LSB (Obr. 1.3).',
      fromBin ? `Štvorice: ${nb.join(' | ')}` : `${v}<sub>D</sub> = ${v.toString(2)}<sub>B</sub>`,
      `${nb.join(' | ')} → každá štvorica je jedna číslica 0–F.`,
    ],
    explain: way,
  };
};

const quizSustavy = () => pick([
  () => { const v = ri(5, 120); return { prompt: `Koľko bitov treba na zápis čísla ${v}<sub>D</sub>?`, widget: 'input', data: { fields: [numField('Počet bitov:', v.toString(2).length)] }, explain: `${v}<sub>D</sub> = ${v.toString(2)}<sub>B</sub> má ${v.toString(2).length} bitov (2<sup>${v.toString(2).length - 1}</sup> ≤ ${v} < 2<sup>${v.toString(2).length}</sup>).` }; },
  () => { const t = decToBin(); return { ...t, widget: 'input', data: { fields: [numField('Dvojkovo:', t.data.target, 2)] }, prompt: t.prompt.replace('Nastav bity tak, aby dvojkové číslo malo hodnotu', 'Preveď do dvojkovej sústavy:') }; },
  binToDec, hexTask,
  () => ({ prompt: 'Pri prevode delením dvomi je <b>prvý</b> zvyšok…', widget: 'choice', data: { options: ['najmenej významový bit (LSB)', 'najviac významový bit (MSB)', 'vždy nula', 'znamienkový bit'], answer: 0 }, explain: 'Prvý zvyšok má váhu 2<sup>0</sup> = 1, je to LSB. Posledný zvyšok je MSB (Obr. 1.1).' }),
  () => { const d = ri(10, 15); return { prompt: `Ktorá štvorica bitov zodpovedá hex číslici <b>${d.toString(16).toUpperCase()}</b>?`, widget: 'choice', data: { options: shuffleOpts(bin(d, 4), [bin(d ^ 1, 4), bin(d ^ 4, 4), bin(d ^ 2, 4)]), answer: 0 }, explain: `${d.toString(16).toUpperCase()} = ${d} = ${bin(d, 4)}.` }; },
])();

/** Prvá možnosť je správna; zamieša ich a vráti pole s answer v data cez closure trik nižšie. */
function shuffleOpts(right, wrong) {
  const opts = [right, ...wrong.filter((w, i, a) => w !== right && a.indexOf(w) === i)];
  return opts;
}

// ------------------------------------------------------------------ 2 Pravdivostná tabuľka

const ptFill = (vars) => () => {
  const ast = randExpr(vars);
  const out = L.truth(ast, vars);
  return {
    prompt: `Vyplň pravdivostnú tabuľku funkcie <span class="ex">f = ${H(ast)}</span>`,
    widget: 'table', data: ptTask(vars, out),
    hints: [
      `Tabuľka má 2<sup>${vars.length}</sup> = ${1 << vars.length} riadkov. Postupuj ako vo vzorovom príklade 2.2: vypočítaj každý člen zvlášť, potom ich sčítaj.`,
      `Člen je súčin — je 1 iba vtedy, keď sú všetky jeho písmená 1 (negované písmeno je 1, keď je premenná 0). Napr. ${H(ast.a[0])} je 1 v riadkoch: ${L.truth(ast.a[0], vars).flatMap((v, r) => (v ? [bin(r, vars.length)] : [])).join(', ') || 'žiadnom'}.`,
      ptExplain(ast, vars),
    ],
    explain: ptExplain(ast, vars),
  };
};

function mutate(ast) {
  const c = structuredClone(ast);
  const lits = [];
  const walk = (n, parent, key) => {
    if (n.t === 'var' || (n.t === 'not' && n.a.t === 'var')) { lits.push([parent, key]); return; }
    if (n.a) (Array.isArray(n.a) ? n.a.forEach((x, i) => walk(x, n.a, i)) : walk(n.a, n, 'a'));
  };
  walk(c, null, null);
  const [p, k] = pick(lits);
  const n = p[k];
  p[k] = n.t === 'not' ? n.a : { t: 'not', a: n };
  return c;
}

const ptEquiv = () => {
  const vars = V3;
  const f = randExpr(vars);
  const fo = L.truth(f, vars);
  const same = Math.random() < 0.45;
  let g;
  if (same) g = Math.random() < 0.5 ? L.mdnfAst({ vars, out: fo }) : L.mknfAst({ vars, out: fo });
  else { do g = mutate(f); while (L.truth(g, vars).join() === fo.join()); }
  const go = L.truth(g, vars);
  const diff = fo.flatMap((v, r) => (v !== go[r] ? [r] : []));
  const agree = shuffle(fo.flatMap((v, r) => (v === go[r] ? [r] : [])));
  const rowTxt = (r) => `Nie — líšia sa napr. v riadku ${vars.map((v, k) => `${v}=${bin(r, 3)[k]}`).join(', ')}`;
  const rows = same ? agree.slice(0, 3) : [diff[0], ...agree.slice(0, 2)];
  const opts = ['Áno, sú ekvivalentné', ...rows.map(rowTxt)];
  const answer = same ? 0 : 1;
  const order = [0, ...shuffle([1, 2, 3].slice(0, rows.length))];
  return {
    prompt: `Sú funkcie ekvivalentné?<br><span class="ex">f = ${H(f)}</span><br><span class="ex">g = ${H(g)}</span>`,
    widget: 'choice', data: { options: order.map((i) => opts[i]), answer: order.indexOf(answer) },
    hints: [
      'Zostroj pravdivostné tabuľky oboch funkcií a porovnaj výstupy v rovnakých riadkoch (vzorový príklad 2.2). Stačí jeden riadok, kde sa líšia.',
      `Overuj práve riadky z možností — dosaď hodnoty do f aj g.`,
    ],
    explain: `${ptHTML(vars, [{ name: 'f', vals: fo }, { name: 'g', vals: go }])}${same ? 'Výstupy sa zhodujú vo všetkých riadkoch → funkcie <b>sú</b> ekvivalentné.' : `Líšia sa v ${diff.length} ${plural(diff.length, 'riadku', 'riadkoch', 'riadkoch')} → <b>nie sú</b> ekvivalentné.`}`,
  };
};

const quizPT = () => pick([
  () => { const n = ri(2, 5); return { prompt: `Koľko riadkov má pravdivostná tabuľka funkcie ${n} premenných?`, widget: 'input', data: { fields: [numField('Riadkov:', 2 ** n)] }, explain: `2<sup>N</sup> = 2<sup>${n}</sup> = ${2 ** n} — toľko je všetkých kombinácií vstupov.` }; },
  () => ({ prompt: `Podľa De Morganovho pravidla ${ovr('A.B.C')} =`, widget: 'choice', data: { options: [`${ovr('A')} + ${ovr('B')} + ${ovr('C')}`, `${ovr('A')}.${ovr('B')}.${ovr('C')}`, 'A + B + C', `${ovr('A + B + C')}`], answer: 0 }, explain: 'Súčin sa zmení na súčet a každá premenná dostane negáciu (dve úrovne negácie, kap. 2.1).' }),
  () => ({ prompt: `Podľa De Morganovho pravidla ${ovr('A + B')} =`, widget: 'choice', data: { options: [`${ovr('A')}.${ovr('B')}`, `${ovr('A')} + ${ovr('B')}`, 'A.B', `${ovr('A.B')}`], answer: 0 }, explain: 'Negácia súčtu = súčin negácií.' }),
  () => { const ast = randExpr(V3); const r = ri(0, 7); const v = L.truth(ast, V3)[r]; return { prompt: `Akú hodnotu má f = ${H(ast)} pre A B C = ${bin(r, 3)}?`, widget: 'choice', data: { options: ['0', '1'], answer: v }, explain: ptHTML(V3, [{ name: 'f', vals: L.truth(ast, V3) }], r) }; },
  () => ({ prompt: 'Ktorá trojica tvorí úplný súbor logických funkcií (ÚSBF)?', widget: 'choice', data: { options: ['NOT, AND, OR', 'AND, OR', 'XOR, AND', 'OR, XOR'], answer: 0 }, explain: 'Negácia, logický súčin a logický súčet tvoria ÚSBF — dá sa z nich zložiť ľubovoľná funkcia. Sám NAND alebo sám NOR tiež.' }),
])();

// ------------------------------------------------------------------ 3 Karnaughova mapa

const kmPick = () => {
  const vars = pick([V3, V4, V4]);
  const r = ri(0, (1 << vars.length) - 1);
  return {
    prompt: `Klikni na políčko K-mapy pre riadok PT č. <b>${r}</b> (${vars.join(' ')} = ${bin(r, vars.length).split('').join(' ')}).`,
    widget: 'kmap', data: { vars, mode: 'pick', values: Array(1 << vars.length).fill(''), pick: r },
    hints: [
      'Pruh premennej označuje oblasť, kde je táto premenná v logickej 1. Mimo pruhu je 0.',
      `Nájdi políčko, ktoré je ${vars.map((v, k) => (bin(r, vars.length)[k] === '1' ? `v pruhu ${v}` : `mimo pruhu ${v}`)).join(', ')}.`,
      `Poradie políčok (Obr. 3.1):${kmapNumbersHTML(vars.length)}`,
    ],
    explain: `Riadok ${r} = ${bin(r, vars.length)}. Poradie políčok nie je monotónne:${kmapNumbersHTML(vars.length)}`,
  };
};

const kmFromPT = () => {
  const vars = V3;
  const fn = randFn(vars, [2, 5], 0, 1);
  return {
    prompt: 'Prepíš funkciu z pravdivostnej tabuľky do Karnaughovej mapy (klik mení 0 ↔ 1).',
    figure: ptHTML(vars, [{ name: 'f', vals: fn.out }]),
    widget: 'kmap', data: { vars, mode: 'fill', expected: fn.out },
    hints: ['Číslo riadku PT = číslo políčka K-mapy. Horný riadok mapy je A = 0, dolný A = 1.', `Stĺpce idú v poradí BC = 00, 01, 11, 10 — preto políčka ${kmapNumbersHTML(3)}`, `Jednotky sú v riadkoch ${L.onesOf(fn.out).join(', ')}.`],
    explain: `Jednotky v riadkoch ${L.onesOf(fn.out).join(', ')} patria do rovnako očíslovaných políčok:${kmapNumbersHTML(3)}`,
  };
};

const kmFromExpr = () => {
  const vars = V4;
  const ast = randExpr(vars);
  const out = L.truth(ast, vars);
  return {
    prompt: `Vyplň K-mapu funkcie <span class="ex">f = ${H(ast)}</span>`,
    widget: 'kmap', data: { vars, mode: 'fill', expected: out },
    hints: [
      'Člen bez niektorej premennej pokrýva celú oblasť — napr. člen A.D je štvorica políčok, kde je A = 1 aj D = 1. Vyznač oblasť každého člena.',
      `Člen ${H(ast.a[0])} zaberá políčka ${L.truth(ast.a[0], vars).flatMap((v, r) => (v ? [r] : [])).join(', ')}.`,
      `Poradie políčok:${kmapNumbersHTML(4)} Jednotky: ${L.onesOf(out).join(', ')}.`,
    ],
    explain: `Jednotkové body: ${L.onesOf(out).join(', ')}.${ptExplain(ast, vars)}`,
  };
};

const quizKM = () => pick([
  () => ({ prompt: 'Ktoré políčko 4-premennej K-mapy susedí s políčkom 0 (cez okraj)?', widget: 'choice', data: { options: ['8', '5', '15', '3'], answer: 0 }, explain: 'Horný a dolný okraj susedia (3D mapa): 0 (0000) a 8 (1000) sa líšia len v A.' }),
  () => ({ prompt: 'Ktoré políčko 4-premennej K-mapy susedí s políčkom 2 (cez okraj)?', widget: 'choice', data: { options: ['0', '5', '7', '9'], answer: 0 }, explain: 'Ľavý a pravý okraj susedia: 2 (0010) a 0 (0000) sa líšia len v C. Susedmi 2 sú 0, 3, 6 a 10.' }),
  () => { const n = ri(2, 4); return { prompt: `Koľko políčok má K-mapa pre ${n} premenné?`, widget: 'input', data: { fields: [numField('Políčok:', 2 ** n)] }, explain: `2<sup>${n}</sup> = ${2 ** n}, rovnako ako riadkov PT.` }; },
  () => ({ prompt: 'Čo označuje pruh premennej v K-mape?', widget: 'choice', data: { options: ['Oblasť, kde je premenná v logickej 1', 'Oblasť, kde je premenná v logickej 0', 'Slučku', 'Neurčený stav X'], answer: 0 }, explain: 'Pruh = premenná je 1, mimo pruhu = 0.' }),
  kmPick,
])();

// ------------------------------------------------------------------ 4 ÚDNF a ÚKNF

const elemTerm = () => {
  const vars = pick([V3, V4]);
  const n = vars.length;
  const r = ri(0, (1 << n) - 1);
  const sum = Math.random() < 0.5;
  const out = Array(1 << n).fill(sum ? 1 : 0);
  out[r] = sum ? 0 : 1;
  const fn = { vars, out };
  const ans = sum ? L.uknfAst(fn) : L.udnfAst(fn);
  const what = sum ? 'elementárny logický súčet (nulový bod)' : 'elementárny logický súčin (jednotkový bod)';
  return {
    prompt: `Bod ${vars.join(' ')} = <b>${bin(r, n).split('').join(' ')}</b> je ${sum ? 'nulový' : 'jednotkový'} bod funkcie. Napíš jeho ${what}.`,
    widget: 'input', data: { vars, fields: [exprField(sum ? 'Súčet:' : 'Súčin:', fn, sum ? 'uknf' : 'udnf', ans, sum ? "napr. (A + B' + C)" : "napr. A'.B.C'")] },
    hints: [
      sum ? 'Elementárny súčet obsahuje všetky premenné. Premenná, ktorá je v bode v 1, sa píše negovane — súčet má byť 0, takže všetky jeho písmená musia byť 0.' : 'Elementárny súčin obsahuje všetky premenné. Premenná, ktorá je v bode v 0, sa píše negovane — súčin má byť 1, takže všetky jeho písmená musia byť 1.',
      `Negovať treba: ${vars.filter((_, k) => (bin(r, n)[k] === '1') === sum).join(', ') || 'nič'}.`,
    ],
    explain: `${what[0].toUpperCase() + what.slice(1)} bodu ${bin(r, n)}: <span class="ex">${H(ans)}</span>. Pre tieto hodnoty je ${sum ? 'každé písmeno 0, teda súčet je 0' : 'každé písmeno 1, teda súčin je 1'}.`,
  };
};

const udnfTask = () => {
  const vars = V3;
  const fn = randFn(vars, [2, 3], 0, 1);
  const ans = L.udnfAst(fn);
  return {
    prompt: 'Napíš <b>ÚDNF</b> funkcie z pravdivostnej tabuľky.',
    figure: ptHTML(vars, [{ name: 'f', vals: fn.out }]),
    widget: 'input', data: { vars, fields: [exprField('ÚDNF: f =', fn, 'udnf', ans)] },
    hints: [
      'ÚDNF = súčet elementárnych súčinov všetkých jednotkových bodov. Pre každý riadok s f = 1 napíš súčin všetkých premenných, kde premennú v 0 neguješ.',
      `Jednotkové body: ${L.onesOf(fn.out).map((r) => bin(r, 3)).join(', ')}.`,
      `Prvý člen: ${H(L.cubeAst({ mask: 7, val: L.onesOf(fn.out)[0] }, vars))}`,
    ],
    explain: `ÚDNF = <span class="ex">${H(ans)}</span> — jeden elementárny súčin za každý jednotkový bod.`,
  };
};

const uknfTask = () => {
  const vars = V3;
  const fn = randFn(vars, [2, 3], 0, 1, true);
  const ans = L.uknfAst(fn);
  return {
    prompt: 'Napíš <b>ÚKNF</b> funkcie z Karnaughovej mapy.',
    figure: { kmap: { vars, values: fn.out } },
    widget: 'input', data: { vars, fields: [exprField('ÚKNF: f =', fn, 'uknf', ans, "napr. (A + B + C').(A' + B + C)")] },
    hints: [
      'ÚKNF = súčin elementárnych súčtov všetkých nulových bodov. V súčte píšeš premennú priamo, ak je v bode 0, a negovane, ak je 1.',
      `Nulové body (políčka): ${L.zerosOf(fn.out).join(', ')} = ${L.zerosOf(fn.out).map((r) => bin(r, 3)).join(', ')}.`,
      `Prvý činiteľ: (${H(L.cubeAst({ mask: 7, val: L.zerosOf(fn.out)[0] }, vars, true))})`,
    ],
    explain: `ÚKNF = <span class="ex">${H(ans)}</span>. ÚKNF sa oplatí, keď má funkcia málo nulových bodov.`,
  };
};

const quizUF = () => pick([
  elemTerm,
  () => { const fn = randFn(V3, [2, 5], 0, 1); const k = L.onesOf(fn.out).length; return { prompt: `Funkcia má ${k} jednotkových bodov z 8. Koľko elementárnych súčinov má jej ÚDNF?`, widget: 'input', data: { fields: [numField('Počet:', k)] }, explain: 'Každý jednotkový bod = jeden elementárny súčin.' }; },
  () => ({ prompt: 'Funkcia 4 premenných má iba 2 nulové body. Ktorý úplný tvar je kratší?', widget: 'choice', data: { options: ['ÚKNF', 'ÚDNF', 'Oba rovnako'], answer: 0 }, explain: 'ÚKNF má toľko súčtov, koľko je nulových bodov (2), ÚDNF by mala 14 súčinov.' }),
])();

// ------------------------------------------------------------------ 5 Minimalizácia (slučky)

const LOOP_RULES = `<ul class="rules"><li>počet bodov v slučke je mocnina 2 (1, 2, 4, 8…)</li><li>slučky čo najväčšie, a čo najmenej slučiek</li><li>každý bod musí byť aspoň v jednej slučke, slučky sa môžu prekrývať</li><li>nikdy diagonálne; okraje mapy susedia (3D mapa)</li><li>X môžeš použiť ako 1 aj ako 0</li></ul>`;

function essentialHint(fn, zeros) {
  const tgt = zeros ? L.zerosOf(fn.out) : L.onesOf(fn.out);
  const P = L.primeImplicants(tgt, L.dcOf(fn.out), fn.vars.length);
  for (const m of tgt) {
    const o = P.filter((p) => p.cells.includes(m));
    if (o.length === 1) return `Bod ${m} sa dá pokryť jedinou najväčšou slučkou: políčka ${o[0].cells.join(', ')} → ${zeros ? 'maxterm' : 'minterm'} <span class="ex">${H(L.cubeAst(o[0], fn.vars, zeros))}</span>. Takéto slučky musia byť v riešení vždy.`;
  }
  return `Začni najväčšou slučkou: políčka ${P.sort((a, b) => b.cells.length - a.cells.length)[0].cells.join(', ')}.`;
}

const loopsTask = (vars, zeros, dc, range) => () => {
  const fn = randFn(vars, range, dc, 2, zeros);
  const best = zeros ? L.minimalPOS(fn) : L.minimalSOP(fn);
  const ans = L.sumAst(best.cubes, vars, zeros);
  return {
    prompt: `Nakresli slučky pre <b>${zeros ? 'MKNF' : 'MDNF'}</b> — ${zeros ? 'nulové' : 'jednotkové'} body${dc ? ' (X môžeš použiť)' : ''}.`,
    widget: 'kmap', data: { vars, mode: 'loops', values: fn.out, target: zeros ? 0 : 1 },
    hints: [
      `Pravidlá tvorby slučiek (kap. 5.2):${LOOP_RULES}`,
      essentialHint(fn, zeros),
      `Minimálne riešenie má ${best.terms} ${plural(best.terms, 'slučku', 'slučky', 'slučiek')} s veľkosťami ${best.cubes.map((c) => c.cells.length).join(', ')}.`,
    ],
    explain: `${zeros ? 'MKNF' : 'MDNF'} = <span class="ex">${H(ans)}</span>. Premenná, ktorá v slučke mení hodnotu, z člena vypadne — preto chceme čo najväčšie slučky.${zeros ? ' Pri nulových slučkách píšeme premennú priamo, ak je v slučke 0.' : ''}`,
  };
};

const writeMin = () => {
  const vars = pick([V3, V4]);
  const zeros = Math.random() < 0.4;
  const fn = randFn(vars, vars.length === 3 ? [3, 5] : [5, 9], vars.length === 4 ? ri(0, 2) : 0, 2, zeros);
  const ans = zeros ? L.mknfAst(fn) : L.mdnfAst(fn);
  return {
    prompt: `Napíš <b>${zeros ? 'MKNF' : 'MDNF'}</b> funkcie z K-mapy.`,
    figure: { kmap: { vars, values: fn.out } },
    widget: 'input', data: { vars, fields: [exprField(`${zeros ? 'MKNF' : 'MDNF'}: f =`, fn, zeros ? 'mknf' : 'mdnf', ans, zeros ? "napr. (A + C').(B + C)" : "napr. A.C' + B")] },
    hints: [`Najprv si v duchu nakresli slučky ${zeros ? 'núl' : 'jednotiek'}.${LOOP_RULES}`, essentialHint(fn, zeros), `Výsledok má ${(zeros ? L.minimalPOS(fn) : L.minimalSOP(fn)).terms} členov.`],
    explain: `${zeros ? 'MKNF' : 'MDNF'} = <span class="ex">${H(ans)}</span>`,
  };
};

const quizMIN = () => pick([
  () => ({ prompt: 'Môže mať slučka v K-mape 6 bodov?', widget: 'choice', data: { options: ['Nie, počet bodov musí byť mocnina 2', 'Áno, ak sú vedľa seba', 'Áno, iba pri 4 premenných', 'Áno, cez okraj'], answer: 0 }, explain: 'Slučky majú 1, 2, 4, 8 alebo 16 bodov.' }),
  () => ({ prompt: 'Štvorica jednotkových bodov v K-mape 4 premenných dáva člen s koľkými písmenami?', widget: 'choice', data: { options: ['2', '1', '3', '4'], answer: 0 }, explain: '4 = 2² bodov → 2 premenné menia hodnotu a vypadnú, ostanú 4 − 2 = 2 písmená.' }),
  () => ({ prompt: 'Je MDNF vždy jediná?', widget: 'choice', data: { options: ['Nie, funkcia môže mať viac rovnako dobrých MDNF', 'Áno, vždy', 'Áno, ak nemá X', 'Nie je, MDNF neexistuje pre 4 premenné'], answer: 0 }, explain: 'Vzorový príklad 5.3 ukazuje dve správne MDNF (tretia slučka sa dá vybrať dvomi spôsobmi).' }),
  writeMin,
])();

// ------------------------------------------------------------------ 6 Optimalizácia (De Morgan, NAND, NOR)

const noGroupNot = (n) => (n.t === 'not' ? n.a.t === 'var' : n.t === 'var' || n.t === 'const' || (n.a || []).every(noGroupNot));

const deMorgan = () => {
  const vars = V3;
  const k = ri(2, 3);
  const inner = Math.random() < 0.5
    ? { t: 'and', a: vars.slice(0, k).map((v) => lit(v, Math.random() < 0.4)) }
    : { t: 'or', a: [lit('A', Math.random() < 0.4), { t: 'and', a: [lit('B', Math.random() < 0.4), lit('C', Math.random() < 0.4)] }] };
  if (Math.random() < 0.5 && inner.t === 'and') inner.t = 'or';
  const ast = { t: 'not', a: inner };
  const fn = fnOf(ast, vars);
  const ans = L.mdnfAst(fn);
  return {
    prompt: `Uprav výraz pomocou De Morganovho pravidla tak, aby negácie ostali <b>iba nad jednotlivými premennými</b>: <span class="ex">${H(ast)}</span>`,
    widget: 'input', data: { vars, fields: [{ label: 'Výsledok:', kind: 'expr', answer: L.toInput(ans), placeholder: "napr. A' + B", check: (s) => { const r = L.checkExpr(s, fn); if (!r.ok) return r; return noGroupNot(r.ast) ? ok('Správne!') : no('Výraz je ekvivalentný, ale ešte máš negáciu nad skupinou.'); } }] },
    hints: ['De Morgan: negácia súčtu = súčin negácií, negácia súčinu = súčet negácií. Dvojitá negácia sa ruší.', `Prvý krok: ${H(inner.t === 'and' ? { t: 'or', a: inner.a.map((x) => ({ t: 'not', a: x })) } : { t: 'and', a: inner.a.map((x) => ({ t: 'not', a: x })) })}`],
    explain: `${H(ast)} = <span class="ex">${H(ans)}</span>`,
  };
};

/** NAND tvar z MDNF a NOR tvar z MKNF (ako v kap. 6.1). */
const neg = (l) => (l.t === 'not' ? l.a : { t: 'not', a: l });
const termsOf = (ast, op) => (ast.t === op ? ast.a : [ast]);
function nandOf(mdnf) {
  const ts = termsOf(mdnf, 'or').map((t) => (t.t === 'and' ? { t: 'not', a: t } : neg(t)));
  return ts.length === 1 ? { t: 'not', a: ts[0] } : { t: 'not', a: { t: 'and', a: ts } };
}
function norOf(mknf) {
  const fs = termsOf(mknf, 'and').map((f) => (f.t === 'or' ? { t: 'not', a: f } : neg(f)));
  return fs.length === 1 ? { t: 'not', a: fs[0] } : { t: 'not', a: { t: 'or', a: fs } };
}

const nandTask = (nor) => () => {
  const vars = pick([V3, V3, V4]);
  let fn, min;
  do {
    fn = randFn(vars, vars.length === 3 ? [3, 5] : [5, 8], 0, 2, nor);
    min = nor ? L.mknfAst(fn) : L.mdnfAst(fn);
  } while (termsOf(min, nor ? 'and' : 'or').length < 2);
  const ans = nor ? norOf(min) : nandOf(min);
  const name = nor ? 'NOR' : 'NAND';
  return {
    prompt: `Prepíš ${nor ? 'MKNF' : 'MDNF'} tak, aby sa dala realizovať <b>iba hradlami ${name}</b>:<br><span class="ex">f = ${H(min)}</span>`,
    widget: 'input', data: { vars, fields: [exprField(`${name}: f =`, fn, nor ? 'nor' : 'nand', ans, nor ? "napr. !(!(A+B) + !(C+D'))" : "napr. !(!(A.B).!(C.D'))")] },
    hints: [
      nor ? 'Postup z kap. 6.1: nad celú MKNF daj dvojitú negáciu a spodnú rozbi De Morganom — súčin sa zmení na súčet negovaných činiteľov.' : 'Postup z kap. 6.1: nad celú MDNF daj dvojitú negáciu a spodnú rozbi De Morganom — súčet sa zmení na súčin negovaných členov.',
      nor ? 'Každý činiteľ (A + B) sa stane ' + ovr('A + B') + ' (hradlo NOR) a celý výraz je NOR týchto výsledkov.' : 'Každý člen A.B sa stane ' + ovr('A.B') + ' (hradlo NAND) a celý výraz je NAND týchto výsledkov. Jednopísmenový člen sa len zneguje.',
      `Výsledok má tvar ${ovr(nor ? '… + … + …' : '… . … . …')} s ${termsOf(min, nor ? 'and' : 'or').length} vnútornými časťami.`,
    ],
    explain: `${name}(${nor ? 'MKNF' : 'MDNF'}) = <span class="ex">${H(ans)}</span>. MDNF sa prirodzene realizuje cez NAND, MKNF cez NOR — šetrí to tranzistory (kap. 6).`,
  };
};

const quizOPT = () => pick([
  deMorgan,
  () => ({ prompt: `Ktorý zápis je A + B.C realizovaný iba pomocou NAND?`, widget: 'choice', data: { options: [ovr(`${ovr('A')}.${ovr('B.C')}`), ovr(`A.${ovr('B.C')}`), `${ovr('A')} + ${ovr('B.C')}`, ovr(`${ovr('A')} + ${ovr('B + C')}`)], answer: 0 }, explain: 'A + B.C = negácia (Ā . negácia(B.C)) — vzorový príklad 6.1.' }),
  () => ({ prompt: 'Ktoré tvrdenie platí?', widget: 'choice', data: { options: ['Optimalizácia zachováva pravdivostnú tabuľku a znižuje počet tranzistorov', 'Optimalizácia mení funkciu', 'NAND nie je úplný súbor', 'MKNF sa realizuje cez NAND priamočiarejšie ako cez NOR'], answer: 0 }, explain: 'Optimalizovaný tvar je ekvivalentný; MDNF sa priamočiaro prevádza na NAND, MKNF na NOR.' }),
])();

// ------------------------------------------------------------------ 7 Hradlová úroveň

const sopLits = (cubes, vars) => cubes.map((c) => vars.flatMap((v, k) => { const bit = 1 << (vars.length - 1 - k); return c.mask & bit ? [{ v, neg: !(c.val & bit) }] : []; }));

const readSchem = () => {
  const vars = V3;
  const fn = randFn(vars, [2, 5], 0, 2);
  const cubes = L.minimalSOP(fn).cubes;
  const kind = pick(['andor', 'nand']);
  const ast = L.sumAst(cubes, vars);
  return {
    prompt: `Z hradlovej schémy (${kind === 'nand' ? 'NAND–NAND' : 'AND–OR'}) vyplň pravdivostnú tabuľku výstupu f.`,
    figure: gateSVG(sopLits(cubes, vars), kind),
    widget: 'table', data: ptTask(vars, fn.out),
    hints: [
      kind === 'nand' ? 'Značka &amp; s krúžkom na výstupe je NAND. Dve úrovne NAND sa správajú ako AND–OR (De Morgan): f je súčet členov z prvých hradiel.' : 'Značka &amp; je AND (súčin), ≥1 je OR (súčet). Vstupy s čiarou sú negované premenné.',
      `Schéma realizuje f = ${H(ast)}.`,
      ptExplain(ast, vars),
    ],
    explain: `f = <span class="ex">${H(ast)}</span>${ptExplain(ast, vars)}`,
  };
};

const WORD = [
  { vars: ['A1', 'A0', 'B1', 'B0'], name: 'Komparátor: výstup je 1, ak A > B (A = A1A0, B = B1B0 sú dvojbitové čísla).', f: (a, b) => +(a > b), split: 2 },
  { vars: ['A1', 'A0', 'B1', 'B0'], name: 'Komparátor: výstup je 1, ak A < B (A = A1A0, B = B1B0).', f: (a, b) => +(a < b), split: 2 },
  { vars: ['A1', 'A0', 'B1', 'B0'], name: 'Komparátor rovnosti: výstup je 1, ak A = B (A = A1A0, B = B1B0).', f: (a, b) => +(a === b), split: 2 },
  ...[0, 1, 2, 3].map((k) => ({ vars: ['A1', 'A0', 'B1', 'B0'], name: `Paralelná násobička dvoch dvojbitových čísel: výstup je bit P${k} súčinu P = A · B.`, f: (a, b) => ((a * b) >> k) & 1, split: 2, out: `P${k}` })),
  ...[0, 1, 2, 3].map((k) => ({ vars: ['X3', 'X2', 'X1', 'X0'], name: `Obvod počíta f = x² + 1 pre 4-bitové x. Výstup je bit F${k} výsledku.`, f: (x) => ((x * x + 1) >> k) & 1, out: `F${k}` })),
  ...[1, 2, 3].map((k) => ({ vars: ['X3', 'X2', 'X1', 'X0'], name: `Obvod počíta f = x² + x + 1 pre 4-bitové x. Výstup je bit F${k} výsledku.`, f: (x) => ((x * x + x + 1) >> k) & 1, out: `F${k}` })),
  { vars: ['A', 'B', 'C'], name: 'Majorita: výstup je 1, ak sú aspoň dva vstupy v 1.', f: (x) => +([4, 2, 1].filter((b) => x & b).length >= 2) },
  { vars: ['A', 'B', 'C', 'D'], name: 'Nepárna parita: výstup je 1, ak je počet jednotiek na vstupoch nepárny.', f: (x) => [8, 4, 2, 1].filter((b) => x & b).length & 1 },
  { vars: ['Ai', 'Ao', 'I0', 'I1'], name: 'Selektor 2-na-2 (vzorový príklad 7.1): Ain vyberá vstup (In0/In1), Aout vyberá výstupný kanál. Výstup je Out0; neaktívny kanál je v logickej 1.', f: (x) => { const ai = x >> 3 & 1, ao = x >> 2 & 1, i0 = x >> 1 & 1, i1 = x & 1; return ao ? 1 : ai ? i1 : i0; }, out: 'Out0' },
  { vars: ['Ai', 'Ao', 'I0', 'I1'], name: 'Selektor 2-na-2: Ain vyberá vstup, Aout výstupný kanál. Výstup je Out1; neaktívny kanál je v logickej 0.', f: (x) => { const ai = x >> 3 & 1, ao = x >> 2 & 1, i0 = x >> 1 & 1, i1 = x & 1; return ao ? (ai ? i1 : i0) : 0; }, out: 'Out1' },
];

const wordTask = () => {
  const w = pick(WORD);
  const n = w.vars.length;
  const out = Array.from({ length: 1 << n }, (_, r) => (w.split ? w.f(r >> 2, r & 3) : w.f(r)));
  const fn = { vars: n === 3 ? V3 : V4, out };
  return {
    prompt: `<b>Slovná úloha (kap. 7.2):</b> ${w.name}<br>Vyplň pravdivostnú tabuľku výstupu.`,
    widget: 'table', data: ptTask(w.vars, out, w.out || 'f'),
    hints: [
      w.split ? 'Každý riadok PT je jedna dvojica čísel: A = A1A0 (prvé dva stĺpce), B = B1B0 (ďalšie dva). Napr. riadok 0110 je A = 1, B = 2.' : 'Každý riadok PT je jedna kombinácia vstupov — vyhodnoť pre ňu zadanie.',
      w.split ? `Pre prvé riadky: ${[0, 1, 2, 3, 4, 5].map((r) => `A=${r >> 2}, B=${r & 3} → ${out[r]}`).join('; ')}.` : `Prvé riadky: ${out.slice(0, 6).join(', ')}…`,
    ],
    explain: `Výsledná MDNF (premenné v poradí ${w.vars.join(', ')}): <span class="ex">${H(L.mdnfAst(fn)).replace(/\b([A-D])\b/g, (m) => w.vars[V4.indexOf(m)])}</span>`,
  };
};

const transistorTask = () => {
  const vars = pick([V3, V4]);
  let fn, cubes;
  do { fn = randFn(vars, vars.length === 3 ? [3, 5] : [5, 9], 0, 2); cubes = L.minimalSOP(fn).cubes; } while (cubes.every((c) => L.pop(c.mask) < 2));
  const t = L.sopTransistors(cubes, vars);
  const ast = L.sumAst(cubes, vars);
  const lits = sopLits(cubes, vars);
  const inv = new Set(lits.flat().filter((l) => l.neg).map((l) => l.v));
  return {
    prompt: `Koľko MOS tranzistorov treba na realizáciu <span class="ex">f = ${H(ast)}</span> (invertory pre negované vstupy rátaj raz na premennú)?`,
    figure: gateSVG(lits, 'andor'),
    widget: 'input', data: { fields: [numField('AND–OR:', t.andOr), numField('NAND–NAND:', t.nand)] },
    hints: [
      'Tranzistory hradiel v CMOS (kap. 7–8): NOT = 2, NAND/NOR s k vstupmi = 2k, AND/OR s k vstupmi = 2k + 2 (NAND/NOR + invertor).',
      `Invertory treba pre ${[...inv].join(', ') || 'žiadnu premennú'}: ${inv.size * 2} tranzistorov. Pri NAND–NAND vstupuje jednopísmenový člen do koncového hradla negovaný.`,
      `Hradlá AND–OR: ${lits.filter((l) => l.length > 1).map((l) => `AND${l.length}`).join(', ')}${lits.length > 1 ? `, OR${lits.length}` : ''}.`,
    ],
    explain: `AND–OR: <b>${t.andOr}</b> tranzistorov, NAND–NAND: <b>${t.nand}</b> (úspora ${Math.round((1 - t.nand / t.andOr) * 100)} %). Rovnaký princíp ako Obr. 7.2 (36 T) a Obr. 7.3 (28 T).`,
  };
};

const quizHR = () => pick([
  () => { const k = ri(2, 4); const g = pick(['NAND', 'NOR', 'AND', 'OR']); return { prompt: `Koľko MOS tranzistorov má ${k}-vstupové hradlo ${g}?`, widget: 'input', data: { fields: [numField('Tranzistorov:', L.gateTransistors(g, k))] }, explain: `NAND/NOR: 2k = ${2 * k}; AND/OR = NAND/NOR + invertor = 2k + 2 = ${2 * k + 2}.` }; },
  () => ({ prompt: 'Koľko tranzistorov má invertor (NOT) v CMOS?', widget: 'input', data: { fields: [numField('Tranzistorov:', 2)] }, explain: 'Jeden PMOS a jeden NMOS.' }),
  readSchem,
])();

// ------------------------------------------------------------------ 8 CMOS (tranzistorová úroveň)

const CMOS_T = ['A.B + C', '(A + B).C', 'A.B + C.D', '(A + B).(C + D)', 'A.B.C + D', '(A + B + C).D', 'A.B + C + D', 'B.(A + C + D)', 'A.(B + C)', 'A + B.C', 'A.B + A.C'];

function randPositive() {
  const src = pick(CMOS_T);
  const vars = /D/.test(src) ? V4 : V3;
  const perm = shuffle(vars);
  const ast = L.parse(src.replace(/[A-D]/g, (m) => perm[V4.indexOf(m)].toLowerCase()).toUpperCase());
  return { g: ast, vars };
}
const dual = (n) => (n.t === 'var' ? { t: 'not', a: n } : { t: n.t === 'and' ? 'or' : 'and', a: n.a.map(dual) });

const cmosRead = () => {
  const { g, vars } = randPositive();
  const f = { t: 'not', a: g };
  const fo = L.truth(f, vars).join();
  const cands = [f, g, { t: 'not', a: dual(g).a ? { t: g.t === 'and' ? 'or' : 'and', a: g.a } : g }, { t: 'not', a: L.parse(L.toInput(g).replace(/\+/g, '#').replace(/\./g, '+').replace(/#/g, '.')) }];
  const seen = new Set();
  const opts = [];
  for (const c of cands) { const k = L.truth(c, vars).join(); if (!seen.has(k)) { seen.add(k); opts.push(c); } }
  const order = shuffle(opts.map((_, i) => i));
  return {
    prompt: 'Akú funkciu realizuje toto CMOS hradlo?',
    figure: cmosSVG(dual(g), g),
    widget: 'choice', data: { options: order.map((i) => `f = ${H(opts[i])}`), answer: order.indexOf(0) },
    hints: [
      'Pozri sa na pull-down (NMOS, dole): keď vedie, výstup je 0. Séria = súčin, paralela = súčet.',
      `Pull-down vedie pre ${H(g)}, takže f = 0 práve vtedy → f je negácia pull-down funkcie.`,
    ],
    explain: `Pull-down = ${H(g)}, pull-up = ${H(dual(g))}. Hradlo realizuje <span class="ex">f = ${H(f)}</span> — CMOS hradlo prirodzene realizuje negované funkcie.`,
  };
};

const cmosDesign = () => {
  const { g, vars } = randPositive();
  const f = { t: 'not', a: g };
  const fn = fnOf(f, vars);
  return {
    prompt: `Navrhni CMOS hradlo pre <span class="ex">f = ${H(f)}</span>: napíš funkciu pull-up (PMOS) a pull-down (NMOS) časti.`,
    figure: cmosSVG(null, null),
    widget: 'input', data: { vars, fields: [exprField('Pull-up PU =', fn, 'pu', dual(g), "negované vstupy, napr. A'.(B' + C')"), exprField('Pull-down PD =', fn, 'pd', g, 'priame vstupy, napr. A.B + C')] },
    hints: [
      'Postup z kap. 8: PU = MDNF z jednotiek (všetky premenné negované), PD opisuje nulové body „ako jednotky“ (všetky premenné priamo). Súčin = séria, súčet = paralela.',
      `Pull-down vedie, keď má byť f = 0, teda PD = ${ovr('f')} = ${H(g)}.`,
      `Pull-up je duálny k pull-down: zameň súčin ↔ súčet a vstupy zneguj: PU = ${H(dual(g))}.`,
    ],
    explain: `PU = <span class="ex">${H(dual(g))}</span>, PD = <span class="ex">${H(g)}</span>.${cmosSVG(dual(g), g)}`,
  };
};

function gateLevelCount(g) {
  // f = negácia(g): vnútorné viacpísmenové časti → AND/OR (2k+2), koncové NOR (pre súčet) alebo NAND (pre súčin) 2m
  const parts = g.t === 'var' ? [g] : g.a;
  let t = 0;
  for (const p of parts) if (p.t !== 'var') t += L.gateTransistors('AND', p.a.length);
  return t + 2 * parts.length;
}

const cmosSave = () => {
  let g, vars;
  do ({ g, vars } = randPositive()); while (g.a.every((p) => p.t === 'var'));
  const f = { t: 'not', a: g };
  const tr = 2 * L.leafCount(g);
  const gl = gateLevelCount(g);
  return {
    prompt: `Porovnaj realizáciu <span class="ex">f = ${H(f)}</span> na tranzistorovej a na hradlovej úrovni. Koľko MOS tranzistorov treba?`,
    widget: 'input', data: { fields: [numField('Tranzistorová úroveň:', tr), numField('Hradlová úroveň:', gl)] },
    hints: [
      'Tranzistorová úroveň: každé písmeno v PD aj v PU je jeden tranzistor → 2 × počet písmen.',
      `Hradlová úroveň: vnútorné časti (${g.a.filter((p) => p.t !== 'var').map(H).join(', ')}) sú hradlá ${g.t === 'or' ? 'AND' : 'OR'} (2k + 2), na konci ${g.t === 'or' ? 'NOR' : 'NAND'} s ${g.a.length} vstupmi (2k).`,
    ],
    explain: `Tranzistorovo ${tr} T, hradlovo ${gl} T → úspora ${Math.round((1 - tr / gl) * 100)} %. (Vzor zbierky: f = ${ovr('A.B + C')} → 6 T vs. AND2 + NOR2 = 10 T.)`,
  };
};

const quizCMOS = () => pick([
  () => ({ prompt: 'V pull-down sieti (NMOS) zodpovedá sériové zapojenie tranzistorov…', widget: 'choice', data: { options: ['logickému súčinu', 'logickému súčtu', 'negácii', 'XOR'], answer: 0 }, explain: 'Séria vedie len keď vedú všetky → súčin. Paralela → súčet.' }),
  () => ({ prompt: 'Ktorá časť CMOS hradla pripája výstup k VDD?', widget: 'choice', data: { options: ['pull-up z PMOS', 'pull-down z NMOS', 'pull-up z NMOS', 'invertor'], answer: 0 }, explain: 'Pull-up (PMOS) ťahá výstup k VDD (logická 1), pull-down (NMOS) k GND.' }),
  () => { const k = ri(2, 4); return { prompt: `Koľko tranzistorov má CMOS hradlo NAND s ${k} vstupmi?`, widget: 'input', data: { fields: [numField('Tranzistorov:', 2 * k)] }, explain: `${k} PMOS paralelne + ${k} NMOS v sérii = ${2 * k}.` }; },
  cmosRead,
])();

// ------------------------------------------------------------------ 9 Pamäťové elementy

const nextChoice = () => {
  const type = pick(['D', 'T', 'JK', 'JK', 'SR']);
  const q = ri(0, 1);
  const inp = Object.fromEntries(FF_INPUTS[type].map((k) => [k, ri(0, 1)]));
  const nq = ffNext(type, q, inp);
  const opts = ['0', '1', ...(type === 'SR' ? ['zakázaný stav'] : [])];
  const ans = nq === '!' ? 2 : nq;
  const desc = Object.entries(inp).map(([k, v]) => `${k} = ${v}`).join(', ');
  return {
    prompt: `Preklápací obvod <b>${type}</b> má Q = ${q} a na vstupoch ${desc}. Aký bude Q po aktívnej hrane hodín?`,
    widget: 'choice', data: { options: opts, answer: ans, fixed: true },
    hints: [{ D: 'D obvod zapíše hodnotu vstupu D.', T: 'T = 1 neguje stav, T = 0 ho pamätá.', JK: 'JK: 00 pamätá (Memory), 10 nastaví 1 (Jump), 01 vynuluje (Kill), 11 preklopí (Toggle).', SR: 'SR: S nastaví 1, R vynuluje, 00 pamätá, 11 je zakázaný stav.' }[type]],
    explain: type === 'JK' ? `JK = ${inp.J}${inp.K} je funkcia <b>${jkName(inp.J, inp.K)}</b> → Q = ${nq}.` : `Výsledok: ${nq === '!' ? 'zakázaný stav (S = R = 1)' : 'Q = ' + nq}.`,
  };
};

const excTable = () => {
  const types = ['SR', 'JK', 'T', 'D'];
  const cols = types.flatMap((t) => FF_INPUTS[t]);
  const rows = [[0, 0], [0, 1], [1, 0], [1, 1]];
  return {
    prompt: 'Vyplň tabuľku prechodov (Tab. 11.1): čo musí byť na vstupoch obvodu, aby Q prešlo z Q<sub>t−1</sub> do Q<sub>t</sub>? X = na hodnote nezáleží.',
    widget: 'table', data: {
      head: ['Q<sub>t−1</sub>', 'Q<sub>t</sub>', ...cols], rows: rows.map((r) => [...r, ...cols.map(() => '')]),
      edit: cols.map((_, i) => i + 2), expected: rows.map(([a, b]) => types.flatMap((t) => FF_INPUTS[t].map((k) => excitation(t, a, b)[k]))),
      cycle: [0, 1, X], split: [2, 4, 6, 7],
    },
    hints: [
      'Tabuľku sa neuč naspamäť — odvoď ju. Napr. JK z 0 do 0: buď pamätá (JK = 00), alebo vynuluje (JK = 01) → J = 0, K = X.',
      'T = 1 práve vtedy, keď sa stav mení. D = nový stav Q<sub>t</sub>.',
      'SR z 1 do 1: buď pamätá (00), alebo nastaví (10) → S = X, R = 0.',
    ],
    explain: `<table class="tt small"><tr><th>Q<sub>t−1</sub></th><th>Q<sub>t</sub></th><th>SR</th><th>JK</th><th>T</th><th>D</th></tr>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td>${types.map((t) => `<td>${FF_INPUTS[t].map((k) => show(excitation(t, a, b)[k])).join('')}</td>`).join('')}</tr>`).join('')}</table>`,
  };
};

function timingSpec() {
  const type = pick(['D', 'T', 'JK']);
  const clock = pick(['rise', 'fall']);
  const ctrl = { kind: pick(['reset', 'set']), mode: pick(['sync', 'async']), active: ri(0, 1) };
  const n = 7;
  const inputs = [];
  const jk = shuffle([[0, 0], [1, 0], [0, 1], [1, 1]]);
  for (let k = 0; k < n; k++) {
    if (type === 'D') inputs.push({ D: k === 0 ? 0 : ri(0, 1) });
    if (type === 'T') inputs.push({ T: k < 2 ? k : ri(0, 3) ? 1 : 0 });
    if (type === 'JK') { const [J, K] = k >= 1 && k <= 4 ? jk[k - 1] : [ri(0, 1), ri(0, 1)]; inputs.push({ J, K }); }
  }
  const spec = { type, n, inputs, ctrl, syncAt: [0, ri(3, 5)], pulses: [-1, ri(2, 4)] };
  return { spec, clock };
}

const timingTask = () => {
  const { spec, clock } = timingSpec();
  const segs = simulateTiming(spec);
  const { ctrl, n } = spec;
  const clk = [];
  for (let t = 0; t <= n + 0.5; t += 0.5) clk.push([t, (Number.isInteger(t) ? 1 : 0) ^ (clock === 'fall' ? 1 : 0)]);
  const signals = [{ name: 'CLK', wave: clk }];
  for (const k of FF_INPUTS[spec.type]) signals.push({ name: k, wave: spec.inputs.map((inp, i) => [i === 0 ? 0 : i + 0.6, inp[k]]) });
  const act = ctrl.active, idle = 1 - act;
  const win = ctrl.mode === 'sync' ? spec.syncAt.map((k) => [k === 0 ? 0 : k + 0.6, k + 1.6]) : spec.pulses.map((p) => [p + 1.3, p + 1.6]);
  const raw = [[0, idle], ...win.flatMap(([a, b]) => [[a, act], [b, idle]])];
  const cw = raw.filter((p, i) => raw[i + 1]?.[0] !== p[0]);
  const cname = ctrl.kind === 'reset' ? 'R' : 'S';
  signals.push({ name: act === 0 ? `<tspan class="ovt">${cname}</tspan>` : cname, wave: cw });
  const what = `${spec.type} preklápací obvod synchronizovaný <b>${clock === 'rise' ? 'nábežnou' : 'dobežnou'}</b> hranou hodín, s <b>${ctrl.mode === 'sync' ? 'synchrónnym' : 'asynchrónnym'} ${ctrl.kind === 'reset' ? 'resetom' : 'setom'}</b> aktivovaným logickou <b>${act}</b>`;
  return {
    prompt: `${what}. Doplň priebeh výstupu Q.`,
    widget: 'timing', data: { signals, clock, n, segs },
    hints: [
      `${ctrl.mode === 'sync' ? 'Synchrónny' : 'Asynchrónny'} ${ctrl.kind} ${ctrl.mode === 'sync' ? 'sa uplatní až pri aktívnej hrane hodín' : 'zmení Q okamžite, bez ohľadu na hodiny'}; je aktívny, keď je signál ${cname} v logickej ${act}. Nastaví Q = ${ctrl.kind === 'reset' ? 0 : 1}.`,
      { D: 'Pri každej aktívnej hrane sa Q stane hodnotou D tesne pred hranou.', T: 'Pri hrane s T = 1 sa Q preklopí, pri T = 0 ostáva.', JK: 'Pri hrane: JK = 00 Memory, 10 Jump (1), 01 Kill (0), 11 Toggle.' }[spec.type],
      `Priebeh Q po úsekoch: ${segs.slice(0, 4).map((s) => s.q).join(', ')}, …`,
    ],
    explain: `Správny priebeh Q po úsekoch: <b>${segs.map((s) => s.q).join(' → ')}</b>. Pred prvým ${ctrl.kind}om je stav pamäte neznámy, preto obvod na začiatku vždy ${ctrl.kind === 'reset' ? 'resetujeme' : 'nastavíme'} (kap. 9.1).`,
  };
};

const quizPO = () => pick([
  nextChoice,
  () => { const [a, b] = [ri(0, 1), ri(0, 1)]; const e = excitation('JK', a, b); return { prompt: `Aké vstupy JK zabezpečia prechod Q: ${a} → ${b}?`, widget: 'choice', data: { options: shuffleOpts(`J = ${show(e.J)}, K = ${show(e.K)}`, [`J = ${show(e.K)}, K = ${show(e.J)}`, `J = ${b}, K = ${1 - b}`, 'J = 1, K = 1']), answer: 0 }, explain: `Z ${a} do ${b}: ${a === 0 ? `J rozhoduje (J = ${b}), K je jedno` : `K rozhoduje (K = ${1 - b}), J je jedno`}.` }; },
  () => ({ prompt: 'Čím sa líši latch (záchytný register) od preklápacieho obvodu?', widget: 'choice', data: { options: ['Latch reaguje na úroveň, preklápací obvod na hranu hodín', 'Latch nemá pamäť', 'Latch má viac vstupov', 'Nijako'], answer: 0 }, explain: 'RS latch nie je synchronizovaný hranou, preto ho nevoláme preklápací obvod (kap. 9).' }),
  () => ({ prompt: 'Ako dostaneme T preklápací obvod z JK?', widget: 'choice', data: { options: ['Spojíme vstupy J a K', 'J = 1 natrvalo', 'K uzemníme', 'Pridáme invertor na výstup'], answer: 0 }, explain: 'J = K = T: T = 0 → Memory, T = 1 → Toggle.' }),
])();

// ------------------------------------------------------------------ 10 Redukcia stavov

function randFsm() {
  const letters = 'ABCDEFG';
  for (;;) {
    const m = ri(3, 4);
    const base = Array.from({ length: m }, () => ({ next: [ri(0, m - 1), ri(0, m - 1)], out: Math.random() < 0.5 ? [ri(0, 1), ri(0, 1)] : (() => { const o = ri(0, 1); return [o, o]; })() }));
    const bfsm = { states: base.map((_, i) => 'S' + i), next: {}, out: {} };
    base.forEach((b, i) => { bfsm.next['S' + i] = b.next.map((t) => 'S' + t); bfsm.out['S' + i] = b.out; });
    const h = equivalenceClasses(bfsm);
    if (h[h.length - 1].length !== m) continue;
    const irreducible = Math.random() < 0.15;
    const extra = irreducible ? 0 : ri(2, 3);
    const owner = [...Array(m).keys(), ...Array.from({ length: extra }, () => ri(0, m - 1))];
    const names = shuffle([...letters.slice(0, owner.length)]);
    const members = (cls) => owner.flatMap((o, i) => (o === cls ? [names[i]] : []));
    const fsm = { states: [...names].sort(), next: {}, out: {} };
    owner.forEach((o, i) => {
      fsm.next[names[i]] = base[o].next.map((t) => pick(members(t)));
      fsm.out[names[i]] = base[o].out;
    });
    const hist = equivalenceClasses(fsm);
    if (!irreducible && hist[hist.length - 1].length === fsm.states.length) continue;
    return { fsm, hist };
  }
}

const fsmTableHTML = (fsm) => `<table class="tt small fsm"><tr><th>Stav</th><th>IN = 0</th><th>IN = 1</th></tr>${fsm.states.map((s) => `<tr><th>${s}</th>${fsm.next[s].map((t, i) => `<td>${t} / ${fsm.out[s][i]}</td>`).join('')}</tr>`).join('')}</table>`;

function reductionSteps(fsm, hist) {
  return hist.map((p, i) => `E<sub>${i + 1}</sub> = ${partitionText(p)}`).join('<br>') + `<br>E<sub>${hist.length + 1}</sub> = E<sub>${hist.length}</sub> → koniec.`;
}

const e1Task = () => {
  const { fsm, hist } = randFsm();
  return {
    prompt: 'Vytvor prvú triedu ekvivalencie <b>E<sub>1</sub></b>: daj do jednej skupiny stavy, ktoré pre IN = 0 aj IN = 1 generujú rovnaký výstup.',
    widget: 'partition', data: { fsm, expected: hist[0] },
    hints: ['Pozeraj iba na výstupy za lomítkom (napr. „C / 1“ má výstup 1). Stav s výstupmi {0 0} patrí do inej skupiny ako {1 1} alebo {0 1}.', `Výstupné vzory: ${fsm.states.map((s) => `${s}: {${fsm.out[s].join(' ')}}`).join(', ')}.`],
    explain: `E<sub>1</sub> = ${partitionText(hist[0])} — jedna množina pre každý výstupný vzor.`,
  };
};

const reduceTask = () => {
  const { fsm, hist } = randFsm();
  const fin = hist[hist.length - 1];
  return {
    prompt: 'Zredukuj automat: priraď ekvivalentným stavom rovnaký nový stav.',
    widget: 'partition', data: { fsm, expected: fin },
    hints: [
      'Postup z kap. 10: 1) E<sub>1</sub> podľa výstupov. 2) Dva stavy ostanú spolu v E<sub>2</sub>, ak pre IN = 0 aj IN = 1 vedú do stavov, ktoré sú spolu v E<sub>1</sub>. 3) Opakuj, kým sa triedy menia.',
      `E<sub>1</sub> = ${partitionText(hist[0])}`,
      hist.length > 1 ? `E<sub>2</sub> = ${partitionText(hist[1])}` : 'Už E<sub>1</sub> sa ďalej nerozpadá.',
    ],
    explain: `${reductionSteps(fsm, hist)}<br>Výsledok: ${fin.length === fsm.states.length ? '<b>automat nie je redukovateľný</b>' : `<b>${fin.length} ${plural(fin.length, 'stav', 'stavy', 'stavov')}</b> namiesto ${fsm.states.length}`}.`,
  };
};

const reducedTableTask = () => {
  let r;
  do r = randFsm(); while (r.hist[r.hist.length - 1].length === r.fsm.states.length);
  const { fsm, hist } = r;
  const fin = hist[hist.length - 1];
  const red = reducedTable(fsm, fin);
  const names = red.map((x) => x.state);
  return {
    prompt: `Automat sa redukuje na množiny ${fin.map((g, i) => `S${i + 1} = {${g.join(', ')}}`).join(', ')}. Vyplň tabuľku zredukovaného automatu.`,
    figure: fsmTableHTML(fsm),
    widget: 'table', data: {
      head: ['Nový stav', 'Pôvodné', 'IN=0: stav', 'výstup', 'IN=1: stav', 'výstup'],
      rows: red.map((x) => [x.state, x.members.join(', '), '', '', '', '']), edit: [2, 3, 4, 5],
      expected: red.map((x) => [x.next[0], x.out[0], x.next[1], x.out[1]]), cycles: [names, [0, 1], names, [0, 1]], split: [2, 4],
    },
    hints: ['Množiny použi ako prekladový slovník: vezmi ľubovoľný pôvodný stav z množiny, pozri jeho prechody a prelož cieľové stavy na nové mená.', `Napr. ${red[0].members[0]} → ${fsm.next[red[0].members[0]].join(', ')} (pre IN = 0, 1).`],
    explain: `<table class="tt small"><tr><th></th><th>IN = 0</th><th>IN = 1</th></tr>${red.map((x) => `<tr><th>${x.state}</th><td>${x.next[0]} / ${x.out[0]}</td><td>${x.next[1]} / ${x.out[1]}</td></tr>`).join('')}</table>`,
  };
};

const quizRED = () => pick([
  () => { const { fsm, hist } = randFsm(); const k = hist[hist.length - 1].length; return { prompt: `Koľko stavov bude mať automat po redukcii?`, figure: fsmTableHTML(fsm), widget: 'input', data: { fields: [numField('Stavov:', k)] }, explain: reductionSteps(fsm, hist) }; },
  () => ({ prompt: 'Kedy končíme redukciu stavov?', widget: 'choice', data: { options: ['Keď E<sub>i+1</sub> = E<sub>i</sub>', 'Po E<sub>2</sub>', 'Keď ostane jeden stav', 'Keď sú všetky výstupy 0'], answer: 0 }, explain: 'Ďalšie triedy by už vyzerali rovnako.' }),
  () => ({ prompt: 'Podľa čoho vytvárame prvú triedu ekvivalencie E<sub>1</sub>?', widget: 'choice', data: { options: ['podľa výstupných hodnôt stavov', 'podľa mien stavov', 'podľa počtu prechodov', 'náhodne'], answer: 0 }, explain: 'E<sub>1</sub> združí stavy s rovnakým výstupom.' }),
])();

// ------------------------------------------------------------------ 11 Návrh automatov

const ffCols = (type, bits) => bits.flatMap((b) => FF_INPUTS[type].map((k) => `${k}${b}`));

const turnstile = () => {
  const type = pick(['JK', 'T', 'D', 'SR']);
  const rows = [...Array(8).keys()].map((r) => [r >> 2, (r >> 1) & 1, r & 1]);
  const next = (s, m, t) => (s === 0 ? m : t ? 0 : 1);
  const cols = FF_INPUTS[type];
  return {
    prompt: `<b>Turniket (vzorový príklad 11.1).</b> Stav 0 = zamknuté, 1 = odomknuté. Zamknutý turniket sa odomkne po vhodení mince (Minca má prioritu). Odomknutý ostáva odomknutý, kým užívateľ nezatlačí na zábranu (prioritu má Tlak) — potom sa zamkne. Ďalšie mince sa ignorujú. Použi preklápací obvod <b>${type}</b>.`,
    widget: 'table', data: {
      head: ['Stav<sub>t−1</sub>', 'Minca', 'Tlak', 'Stav<sub>t</sub>', ...cols], rows: rows.map((r) => [...r, '', ...cols.map(() => '')]),
      edit: [3, ...cols.map((_, i) => 4 + i)], cycle: [0, 1, X], split: [3, 4], groups: 4,
      expected: rows.map(([s, m, t]) => { const n = next(s, m, t); return [n, ...cols.map((k) => excitation(type, s, n)[k])]; }),
    },
    hints: [
      'Najprv vyplň stĺpec Stav<sub>t</sub> podľa slovného opisu, potom budiace premenné podľa tabuľky prechodov obvodu.',
      `Tabuľka prechodov ${type}: 0→0: ${cols.map((k) => show(excitation(type, 0, 0)[k])).join('')}, 0→1: ${cols.map((k) => show(excitation(type, 0, 1)[k])).join('')}, 1→0: ${cols.map((k) => show(excitation(type, 1, 0)[k])).join('')}, 1→1: ${cols.map((k) => show(excitation(type, 1, 1)[k])).join('')}.`,
      'Stav<sub>t</sub>: zamknuté → Minca; odomknuté → negácia Tlaku.',
    ],
    explain: type === 'JK' ? 'Po minimalizácii: J = Minca, K = Tlak — celý turniket je jediný JK obvod (Obr. 11.4)!' : type === 'T' ? `Po minimalizácii: T = ${ovr('Stav')}.Minca + Stav.Tlak (Obr. 11.5).` : type === 'D' ? `D = ${ovr('Stav')}.Minca + Stav.${ovr('Tlak')}.` : `S = ${ovr('Stav')}.Minca (alebo len Minca s X), R = Stav.Tlak.`,
  };
};

/** Detektor sekvencie podľa zbierky: posledný stav sa vždy vracia do A. */
function detector(seq) {
  const Lq = seq.length;
  const next = [], out = [];
  for (let i = 0; i < Lq; i++) {
    next[i] = []; out[i] = [];
    for (const b of [0, 1]) {
      if (i === Lq - 1) { next[i][b] = 0; out[i][b] = +(b === +seq[i]); continue; }
      out[i][b] = 0;
      if (b === +seq[i]) { next[i][b] = i + 1; continue; }
      const s = seq.slice(0, i) + b;
      let k = Math.min(i, Lq - 1);
      while (k > 0 && !s.endsWith(seq.slice(0, k))) k--;
      next[i][b] = k;
    }
  }
  return { next, out };
}

function detectorData(seq, type) {
  const d = detector(seq);
  const rows = [...Array(8).keys()].map((r) => [r >> 2, (r >> 1) & 1, r & 1]);
  const cols = ffCols(type, [1, 0]);
  const expected = rows.map(([inb, q1, q0]) => {
    const s = q1 * 2 + q0;
    const n = d.next[s][inb];
    const n1 = n >> 1, n0 = n & 1;
    const ex = [[q1, n1], [q0, n0]].flatMap(([a, b]) => FF_INPUTS[type].map((k) => excitation(type, a, b)[k]));
    return [n1, n0, d.out[s][inb], ...ex];
  });
  return { d, rows, cols, expected };
}

const SEQS = ['1011', '1101', '1001', '0110', '1100', '0111', '1010', '0010'];
const detTableHTML = (seq, d) => `<table class="tt small fsm"><tr><th>Stav</th><th>Kód Q1Q0</th><th>IN = 0</th><th>IN = 1</th></tr>${d.next.map((nx, i) => `<tr><th>${'ABCD'[i]}</th><td>${bin(i, 2)}</td>${nx.map((t, b) => `<td>${'ABCD'[t]} / ${d.out[i][b]}</td>`).join('')}</tr>`).join('')}</table>`;

const detectorTask = () => {
  const seq = pick(SEQS);
  const type = pick(['D', 'T', 'JK']);
  const { d, rows, cols, expected } = detectorData(seq, type);
  return {
    prompt: `<b>Detektor sekvencie ${seq}</b> (Mealy, bez prekrývania). Stavový diagram je prepísaný do tabuľky, stavy sú kódované A = 00, B = 01, C = 10, D = 11. Vyplň tabuľku stavov pre preklápacie obvody <b>${type}</b>.`,
    figure: detTableHTML(seq, d),
    widget: 'table', data: {
      head: ['IN', 'Q1<sub>t−1</sub>', 'Q0<sub>t−1</sub>', 'Q1<sub>t</sub>', 'Q0<sub>t</sub>', 'OUT', ...cols], rows: rows.map((r) => [...r, '', '', '', ...cols.map(() => '')]),
      edit: [3, 4, 5, ...cols.map((_, i) => 6 + i)], expected, cycle: [0, 1, X], split: [3, 6], groups: 4,
    },
    hints: [
      'Riadok = (IN, starý stav). Z tabuľky diagramu zisti nový stav a výstup, nový stav prepíš na kód Q1Q0.',
      `Napr. riadok IN = 1, stav A (00): ${'ABCD'[d.next[0][1]]} / ${d.out[0][1]} → Q1Q0 = ${bin(d.next[0][1], 2)}, OUT = ${d.out[0][1]}.`,
      `Budiace premenné ${type}: pre každý bit zvlášť použi tabuľku prechodov (Q<sub>t−1</sub> → Q<sub>t</sub>).`,
    ],
    explain: `${type === 'D' ? 'Pri D obvode sú budiace premenné priamo nový stav: D1 = Q1<sub>t</sub>, D0 = Q0<sub>t</sub>.' : 'Budiace premenné odvodíme bit po bite z tabuľky prechodov.'} OUT je 1 iba pri prechode, ktorý dokončí sekvenciu ${seq}.`,
  };
};

const fsmEquation = () => {
  const seq = pick(SEQS);
  const { rows, expected } = detectorData(seq, 'D');
  const which = pick([0, 1, 2]);
  const name = ['D1', 'D0', 'OUT'][which];
  const vars = ['I', 'Q1', 'Q0'];
  const fn = { vars, out: rows.map((_, r) => expected[r][which]) };
  if (L.onesOf(fn.out).length === 0) return fsmEquation();
  const ans = L.mdnfAst(fn);
  return {
    prompt: `Detektor sekvencie ${seq} s D obvodmi: z K-mapy napíš MDNF budiacej/výstupnej premennej <b>${name}</b> (I = vstup IN, Q1 a Q0 = starý stav).`,
    figure: { kmap: { vars, values: fn.out } },
    widget: 'input', data: { vars, fields: [exprField(`${name} =`, fn, 'mdnf', ans, "napr. I.Q1' + Q0")] },
    hints: [`Riadky mapy sú I = 0 / 1, stĺpce Q1Q0 = 00, 01, 11, 10.${LOOP_RULES}`, essentialHint(fn, false)],
    explain: `${name} = <span class="ex">${H(ans)}</span>`,
  };
};

const quizFSM = () => pick([
  () => { const k = ri(3, 12); return { prompt: `Koľko bitov pamäte (preklápacích obvodov) treba pre automat s ${k} stavmi pri binárnom kódovaní?`, widget: 'input', data: { fields: [numField('Bitov:', Math.ceil(Math.log2(k)))] }, explain: `2<sup>${Math.ceil(Math.log2(k))}</sup> ≥ ${k}. One-hot kódovanie by potrebovalo ${k} bitov.` }; },
  () => ({ prompt: 'Výstup Mealyho automatu závisí od…', widget: 'choice', data: { options: ['aktuálneho stavu aj vstupov', 'iba od stavu', 'iba od vstupov', 'iba od hodín'], answer: 0 }, explain: 'Mooreov automat má výstup iba zo stavu; Mealyho zo stavu aj vstupov.' }),
  () => ({ prompt: 'Čo znamená X v tabuľke stavov pri JK obvode?', widget: 'choice', data: { options: ['na hodnote nezáleží — v K-mape ho použijeme ako 0 aj 1', 'chyba návrhu', 'zakázaný stav', 'hodnota 1'], answer: 0 }, explain: 'X zjednodušuje minimalizáciu — preto JK často vedie k jednoduchšej logike.' }),
])();

// ------------------------------------------------------------------ 12 Počítadlá

function counterSpec() {
  const fwd = Math.random() < 0.5;
  const step = pick([1, 1, 2]);
  const top = ri(4, 7);
  const seq = fwd ? counterSequence(0, top, step) : counterSequence(top, 0, step);
  return { fwd, step, seq, desc: `synchrónne počítadlo ${fwd ? 'vpred' : 'vzad'} ${fwd ? `od 0 do ${seq[seq.length - 1]}` : `od ${top} do ${seq[seq.length - 1]}`} s krokom ${step}` };
}
const bitsCols = (n, suf) => [...Array(n).keys()].map((b) => `Q${n - 1 - b}<sub>${suf}</sub>`);

const counterNext = () => {
  const c = counterSpec();
  const rows = counterTable(c.seq, 3, 'D');
  return {
    prompt: `Navrhujeme ${c.desc}. Vyplň nové stavy Q<sub>t</sub> (stavy, ktoré nenastanú, označ X).`,
    widget: 'table', data: {
      head: [...bitsCols(3, 't−1'), ...bitsCols(3, 't')], rows: rows.map((r) => [...r.q0, '', '', '']),
      edit: [3, 4, 5], expected: rows.map((r) => r.q1), cycle: [0, 1, X], split: [3], groups: 4,
    },
    hints: [`Postupnosť: ${c.seq.join(' → ')} → ${c.seq[0]} …`, 'Riadok = starý stav (číslo v dvojkovej sústave). Nový stav je nasledujúce číslo postupnosti. Čísla mimo postupnosti nikdy nenastanú → X.'],
    explain: `Postupnosť ${c.seq.join(' → ')} → ${c.seq[0]}. Nepoužité stavy ${[...Array(8).keys()].filter((v) => !c.seq.includes(v)).join(', ') || '(žiadne)'} majú X — v K-mape ich využijeme pri minimalizácii.`,
  };
};

const counterExc = () => {
  const c = counterSpec();
  const type = pick(['T', 'D', 'JK']);
  const rows = counterTable(c.seq, 3, type);
  const cols = ffCols(type, [2, 1, 0]);
  return {
    prompt: `${c.desc[0].toUpperCase() + c.desc.slice(1)} s obvodmi <b>${type}</b>. Nové stavy sú dané — vyplň budiace premenné.`,
    widget: 'table', data: {
      head: [...bitsCols(3, 't−1'), ...bitsCols(3, 't'), ...cols], rows: rows.map((r) => [...r.q0, ...r.q1, ...cols.map(() => '')]),
      edit: cols.map((_, i) => 6 + i), expected: rows.map((r) => r.exc.flat()), cycle: [0, 1, X], split: [3, 6], groups: 4,
    },
    hints: [
      { T: 'T = 1 tam, kde sa bit mení (Q<sub>t−1</sub> ≠ Q<sub>t</sub>).', D: 'D = nový stav bitu.', JK: 'JK: 0→0 = 0X, 0→1 = 1X, 1→0 = X1, 1→1 = X0.' }[type],
      'Riadky, kde je nový stav X, majú X aj v budiacich premenných.',
    ],
    explain: `Budiace premenné vznikajú bit po bite z tabuľky prechodov ${type}. Potom ich minimalizujeme v K-mapách (s využitím X), ako v Tab. 12.1.`,
  };
};

const asyncCounter = () => {
  const N = ri(9, 14);
  const vars = ['Q3', 'Q2', 'Q1', 'Q0'];
  const out = Array.from({ length: 16 }, (_, v) => (v <= N ? 1 : v === N + 1 ? 0 : X));
  const fn = { vars, out };
  const det = L.cubeAst({ mask: 15, val: N + 1 }, vars);
  const ans = L.mknfAst(fn);
  return {
    prompt: `Asynchrónne počítadlo vpred od 0 do <b>${N}</b> (kap. 12.1.2) skracuje cyklus interným reštartom R<sub>int</sub> aktivovaným logickou 0.`,
    widget: 'input', data: { vars, fields: [numField('Pri ktorom čísle sa aktivuje R<sub>int</sub>?', N + 1), exprField('R<sub>int</sub> =', fn, 'any', ans, "napr. !(Q3.Q1.Q0)")] },
    hints: [
      `Počítadlo sa po ${N} pokúsi prejsť do ${N + 1} — práve tento stav zachytíme a okamžite vynulujeme (detektor čísla ${N + 1}).`,
      `R<sub>int</sub> = 0 iba v bode ${N + 1} = ${bin(N + 1, 4)}<sub>B</sub>; stavy nad ${N + 1} nenastanú (X). Stačí ÚKNF = negácia elementárneho súčinu.`,
      `Napr. R<sub>int</sub> = ${H({ t: 'not', a: det })} — a vďaka X sa dá aj skrátiť.`,
    ],
    explain: `R<sub>int</sub> = ${H({ t: 'not', a: det })}, s využitím X až <span class="ex">${H(ans)}</span>. Zlúčený reštart je R = Restart . R<sub>int</sub> (hradlo AND, Tab. 12.4).`,
  };
};

const quizPOC = () => pick([
  () => { const v = ri(5, 14); const nb = v.toString(2).length; const bits = bin(v, nb); return { prompt: `Počítadlo má po reštarte začínať číslom ${v}. Ktoré bity musia použiť funkciu <b>set</b>?`, widget: 'choice', data: { options: shuffleOpts(bits.split('').flatMap((b, i) => (b === '1' ? [`Q${nb - 1 - i}`] : [])).join(', '), [bits.split('').flatMap((b, i) => (b === '0' ? [`Q${nb - 1 - i}`] : [])).join(', ') || 'žiadne', 'všetky', `Q${nb - 1}`]), answer: 0 }, explain: `${v} = ${bits}<sub>B</sub>: bity v 1 použijú set, bity v 0 reset.` }; },
  () => ({ prompt: 'Asynchrónne počítadlo môže počítať…', widget: 'choice', data: { options: ['iba s krokom 1 (vpred aj vzad)', 's ľubovoľným krokom', 'iba vpred', 'iba s krokom 2'], answer: 0 }, explain: 'Je to daň za jednoduchosť kaskády — kap. 12.1.2.' }),
  () => { const k = ri(5, 30); return { prompt: `Koľko preklápacích obvodov potrebuje počítadlo od 0 do ${k}?`, widget: 'input', data: { fields: [numField('Obvodov:', k.toString(2).length)] }, explain: `${k + 1} stavov → ${k.toString(2).length} bitov.` }; },
])();

// ------------------------------------------------------------------ bonus: Výroková logika (Kaprálik, Olejček)

const P3 = ['P', 'Q', 'R'];
const TAUT = ["(P→Q)↔(Q'→P')", "P + P'", '((P→Q).P)→Q', '(P.Q)→P', 'P→(P + Q)', "((P→Q).(Q→R))→(P→R)", "(P↔Q)↔((P→Q).(Q→P))", "(P.(Q + R))↔(P.Q + P.R)", "!(P.Q)↔(P' + Q')"];
const SAT = ['P→Q', '(P→Q)→P', 'P↔Q', "(P + Q).R'", '(P→Q)→R', "P.(Q→R)", "(P↔Q) + R", "(P→Q).(Q→P')"];
const classOf = (ast) => { const t = L.truth(ast, P3); return t.every((v) => v) ? 0 : t.every((v) => !v) ? 1 : 2; };

const tautTask = () => {
  const kind = ri(0, 2);
  let ast = L.parse(kind === 2 ? pick(SAT) : pick(TAUT));
  if (kind === 1) ast = { t: 'not', a: ast };
  const c = classOf(ast);
  return {
    prompt: `Je formula <span class="ex">${H(ast)}</span> tautológia, kontradikcia alebo splniteľná formula?`,
    widget: 'choice', data: { options: ['tautológia', 'kontradikcia', 'splniteľná (nie tautológia)'], answer: c, fixed: true },
    hints: ['Tautológia je pravdivá pre všetky ohodnotenia, kontradikcia pre žiadne. Inak je splniteľná.', 'Implikácia P → Q je nepravdivá iba pre P = 1, Q = 0. Ekvivalencia P ↔ Q je pravdivá, keď majú rovnakú hodnotu.'],
    explain: `${ptHTML(P3, [{ name: 'formula', vals: L.truth(ast, P3) }])}${['Všade 1 → tautológia.', 'Všade 0 → kontradikcia.', 'Niekde 1, niekde 0 → splniteľná formula.'][c]}`,
  };
};

const EQV = [["P→Q", "P' + Q", 1], ['P→Q', 'Q→P', 0], ["P→Q", "Q'→P'", 1], ['P↔Q', '(P→Q).(Q→P)', 1], ["!(P + Q)", "P'.Q'", 1], ["!(P.Q)", "P'.Q'", 0], ['P + P.Q', 'P', 1], ['P.(P + Q)', 'P + Q', 0], ['(P→Q)→R', 'P→(Q→R)', 0], ['P→(Q→R)', '(P.Q)→R', 1], ["P↔Q", "(P.Q) + (P'.Q')", 1], ["P↔Q", "P ⊕ Q", 0]];

const eqvTask = () => {
  const [a, b, same] = pick(EQV);
  const A = L.parse(a), B = L.parse(b);
  return {
    prompt: `Sú formuly tautologicky ekvivalentné?<br><span class="ex">a = ${H(A)}</span><br><span class="ex">b = ${H(B)}</span>`,
    widget: 'choice', data: { options: ['áno', 'nie'], answer: same ? 0 : 1 },
    hints: ['Formuly sú ekvivalentné, ak majú rovnakú pravdivostnú tabuľku (a ↔ b je tautológia).'],
    explain: ptHTML(P3, [{ name: 'a', vals: L.truth(A, P3) }, { name: 'b', vals: L.truth(B, P3) }]),
  };
};

const noImp = (n) => !['imp', 'eqv', 'xor'].includes(n.t) && (n.a ? (Array.isArray(n.a) ? n.a : [n.a]).every(noImp) : true);
const rewriteTask = () => {
  const src = pick(['P→Q', '(P→Q).R', 'P↔Q', 'P→(Q + R)', '(P.Q)→R', "P'→Q"]);
  const ast = L.parse(src);
  const vars = P3.filter((v) => L.varsIn(ast).has(v));
  const fn = fnOf(ast, vars);
  const ans = L.mdnfAst(fn);
  return {
    prompt: `Prepíš formulu <span class="ex">${H(ast)}</span> iba pomocou negácie, súčinu a súčtu (bez → a ↔).`,
    widget: 'input', data: { vars, fields: [{ label: 'Formula:', kind: 'expr', answer: L.toInput(ans), placeholder: "napr. P' + Q", check: (s) => { const r = L.checkExpr(s, fn); if (!r.ok) return r; return noImp(r.ast) ? ok() : no('Formula je ekvivalentná, ale ešte obsahuje →, ↔ alebo ⊕.'); } }] },
    hints: ["P → Q ≡ P' + Q", 'P ↔ Q ≡ (P → Q).(Q → P) ≡ P.Q + P\'.Q\''],
    explain: `${H(ast)} ≡ <span class="ex">${H(ans)}</span>`,
  };
};

// ------------------------------------------------------------------ mapa

/**
 * Hexy na mape. col/row = pozícia v mriežke, realm = pás (časť zbierky).
 * Výzva = { id, title, tasks (koľko úloh), gen }. Test (diamant) = 5 otázok z `quiz`, všetky musia byť správne.
 */
export const REALMS = [
  { id: 'zaklady', title: 'Základy Booleovej algebry', blurb: 'Číselné sústavy, pravdivostné tabuľky, K-mapy a normálne formy.' },
  { id: 'komb', title: 'Kombinačné obvody', blurb: 'Minimalizácia, optimalizácia a návrh na úrovni hradiel aj tranzistorov.' },
  { id: 'sekv', title: 'Sekvenčné obvody', blurb: 'Pamäťové elementy, konečné stavové automaty a počítadlá.' },
];

export const HEXES = [
  {
    id: 'sustavy', code: 'ČS', ch: 1, col: 0, row: 0, realm: 'zaklady', title: 'Číselné sústavy', requires: [],
    blurb: 'Bity, váhy, prevody medzi desiatkovou, dvojkovou a šestnástkovou sústavou.',
    challenges: [
      { id: 'cs-bity', title: 'Bitové váhy', tasks: 3, gen: decToBin },
      { id: 'cs-b2d', title: 'Z dvojkovej do desiatkovej', tasks: 3, gen: binToDec },
      { id: 'cs-hex', title: 'Šestnástková sústava', tasks: 3, gen: hexTask },
    ],
    quiz: quizSustavy,
  },
  {
    id: 'pt', code: 'PT', ch: 2, col: 1, row: 0, realm: 'zaklady', title: 'Pravdivostná tabuľka', requires: ['sustavy'],
    blurb: 'Booleovské funkcie, ÚSBF, De Morganovo pravidlo a ekvivalencia funkcií.',
    challenges: [
      { id: 'pt-3', title: 'PT troch premenných', tasks: 3, gen: ptFill(V3) },
      { id: 'pt-4', title: 'PT štyroch premenných', tasks: 2, gen: ptFill(V4) },
      { id: 'pt-eq', title: 'Sú ekvivalentné?', tasks: 3, gen: ptEquiv },
    ],
    quiz: quizPT,
  },
  {
    id: 'kmapa', code: 'KM', ch: 3, col: 2, row: 0, realm: 'zaklady', title: 'Karnaughova mapa', requires: ['pt'],
    blurb: 'Pruhy premenných, poradie políčok 0 1 3 2 a 3D susednosť okrajov.',
    challenges: [
      { id: 'km-pick', title: 'Kde je políčko?', tasks: 4, gen: kmPick },
      { id: 'km-pt', title: 'Z PT do K-mapy', tasks: 3, gen: kmFromPT },
      { id: 'km-expr', title: 'Z výrazu do K-mapy', tasks: 3, gen: kmFromExpr },
    ],
    quiz: quizKM,
  },
  {
    id: 'udnf', code: 'ÚF', ch: 4, col: 3, row: 0, realm: 'zaklady', title: 'ÚDNF a ÚKNF', requires: ['kmapa'],
    blurb: 'Jednotkové a nulové body, elementárne súčiny a súčty, úplné normálne formy.',
    challenges: [
      { id: 'uf-elem', title: 'Elementárne členy', tasks: 4, gen: elemTerm },
      { id: 'uf-udnf', title: 'ÚDNF z tabuľky', tasks: 3, gen: udnfTask },
      { id: 'uf-uknf', title: 'ÚKNF z K-mapy', tasks: 3, gen: uknfTask },
    ],
    quiz: quizUF,
  },
  {
    id: 'min', code: 'MIN', ch: 5, col: 3, row: 1, realm: 'komb', title: 'Minimalizácia', requires: ['udnf'],
    blurb: 'Slučky v K-mape: MDNF z jednotiek, MKNF z núl, neurčené stavy X.',
    challenges: [
      { id: 'min-mdnf3', title: 'Slučky pre MDNF', tasks: 3, gen: loopsTask(V3, false, 0, [3, 5]) },
      { id: 'min-mknf', title: 'Slučky pre MKNF', tasks: 3, gen: loopsTask(V3, true, 0, [3, 5]) },
      { id: 'min-4x', title: 'Štyri premenné a X', tasks: 3, gen: loopsTask(V4, false, 2, [4, 8]) },
      { id: 'min-write', title: 'Napíš minimálnu formu', tasks: 3, gen: writeMin },
    ],
    quiz: quizMIN,
  },
  {
    id: 'opt', code: 'OPT', ch: 6, col: 2, row: 1, realm: 'komb', title: 'Optimalizácia', requires: ['min'],
    blurb: 'De Morganove pravidlá: MDNF iba cez NAND, MKNF iba cez NOR.',
    challenges: [
      { id: 'opt-dm', title: 'De Morgan', tasks: 3, gen: deMorgan },
      { id: 'opt-nand', title: 'Iba NAND', tasks: 3, gen: nandTask(false) },
      { id: 'opt-nor', title: 'Iba NOR', tasks: 3, gen: nandTask(true) },
    ],
    quiz: quizOPT,
  },
  {
    id: 'hradla', code: 'HR', ch: 7, col: 1, row: 1, realm: 'komb', title: 'Hradlová úroveň', requires: ['opt'],
    blurb: 'Schémy z hradiel, slovné úlohy (komparátor, násobička, selektor) a počet tranzistorov.',
    challenges: [
      { id: 'hr-read', title: 'Čítaj schému', tasks: 2, gen: readSchem },
      { id: 'hr-word', title: 'Slovné úlohy', tasks: 3, gen: wordTask },
      { id: 'hr-tr', title: 'Počítaj tranzistory', tasks: 3, gen: transistorTask },
    ],
    quiz: quizHR,
  },
  {
    id: 'cmos', code: 'CMOS', ch: 8, col: 0, row: 1, realm: 'komb', title: 'Tranzistorová úroveň', requires: ['hradla'],
    blurb: 'Pull-up z PMOS, pull-down z NMOS: séria = súčin, paralela = súčet.',
    challenges: [
      { id: 'cmos-read', title: 'Čítaj CMOS hradlo', tasks: 3, gen: cmosRead },
      { id: 'cmos-design', title: 'Navrhni PU a PD', tasks: 3, gen: cmosDesign },
      { id: 'cmos-save', title: 'Úspora tranzistorov', tasks: 2, gen: cmosSave },
    ],
    quiz: quizCMOS,
  },
  {
    id: 'pamat', code: 'PO', ch: 9, col: 0, row: 2, realm: 'sekv', title: 'Pamäťové elementy', requires: ['cmos'],
    blurb: 'Preklápacie obvody SR, JK, T, D: funkcie, tabuľka prechodov a časové priebehy.',
    challenges: [
      { id: 'po-fn', title: 'Čo urobí obvod?', tasks: 4, gen: nextChoice },
      { id: 'po-exc', title: 'Tabuľka prechodov', tasks: 1, gen: excTable },
      { id: 'po-time', title: 'Časové priebehy', tasks: 3, gen: timingTask },
    ],
    quiz: quizPO,
  },
  {
    id: 'redukcia', code: 'RED', ch: 10, col: 1, row: 2, realm: 'sekv', title: 'Redukcia stavov', requires: ['pamat'],
    blurb: 'Triedy ekvivalencie E1, E2, … a zredukovaný konečný automat.',
    challenges: [
      { id: 'red-e1', title: 'Trieda E1', tasks: 2, gen: e1Task },
      { id: 'red-full', title: 'Redukuj automat', tasks: 3, gen: reduceTask },
      { id: 'red-table', title: 'Nová tabuľka', tasks: 2, gen: reducedTableTask },
    ],
    quiz: quizRED,
  },
  {
    id: 'fsm', code: 'FSM', ch: 11, col: 2, row: 2, realm: 'sekv', title: 'Návrh automatov', requires: ['redukcia'],
    blurb: 'Turniket a detektor sekvencie: tabuľka stavov, budiace premenné, rovnice.',
    challenges: [
      { id: 'fsm-turn', title: 'Turniket', tasks: 2, gen: turnstile },
      { id: 'fsm-det', title: 'Detektor sekvencie', tasks: 2, gen: detectorTask },
      { id: 'fsm-eq', title: 'Rovnice automatu', tasks: 3, gen: fsmEquation },
    ],
    quiz: quizFSM,
  },
  {
    id: 'pocitadla', code: 'POČ', ch: 12, col: 3, row: 2, realm: 'sekv', title: 'Počítadlá', requires: ['fsm'],
    blurb: 'Synchrónne počítadlá s krokom, asynchrónne skrátenie cyklu.',
    challenges: [
      { id: 'poc-next', title: 'Postupnosť stavov', tasks: 2, gen: counterNext },
      { id: 'poc-exc', title: 'Budiace premenné', tasks: 2, gen: counterExc },
      { id: 'poc-async', title: 'Asynchrónne počítadlo', tasks: 2, gen: asyncCounter },
    ],
    quiz: quizPOC,
  },
  {
    id: 'vyroky', code: 'VL', ch: 0, col: 1.5, row: -0.85, realm: 'zaklady', title: 'Výroková logika', requires: ['pt'], bonus: true,
    blurb: 'Bonus z prednášok (Kaprálik) a príkladov (Olejček): tautológie, implikácia, ekvivalencia formúl.',
    challenges: [
      { id: 'vl-taut', title: 'Tautológia?', tasks: 3, gen: tautTask },
      { id: 'vl-eqv', title: 'Ekvivalentné formuly', tasks: 3, gen: eqvTask },
      { id: 'vl-rew', title: 'Bez implikácie', tasks: 3, gen: rewriteTask },
    ],
    quiz: () => pick([tautTask, eqvTask, rewriteTask])(),
  },
];

export const QUIZ_LEN = 5;
export const hexById = (id) => HEXES.find((x) => x.id === id);
