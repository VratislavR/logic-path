/**
 * Nepovinné vedľajšie hexy: doplnkové témy predmetu, ktoré v zbierke nie sú.
 * Formát úloh je rovnaký ako v levels.js.
 */

import * as L from './logic.js';
import { X } from './logic.js';
import { excitation, ffNext, simulateLatch, shiftStates, FF_INPUTS } from './seq.js';
import { ri, pick, shuffle, V3, V4, bin, H, show, ok, no, numField, exprField, ptHTML, randExpr, randFn, ptTask, ptExplain, LOOP_RULES, essentialHint, ffCols } from './kit.js';

// ------------------------------------------------------------------ pomocníci

/** Striedavo vyberá z ponuky, kým sa neminie — otázky sa v jednej výzve neopakujú. */
const bank = (items) => {
  let bag = [];
  return () => { if (!bag.length) bag = shuffle(items); return bag.pop()(); };
};

/** Otázka s možnosťami: prvá možnosť je správna, widget ich zamieša. */
const q = (prompt, right, wrong, explain, hint) => () => ({
  prompt, widget: 'choice', data: { options: [right, ...wrong], answer: 0 }, hints: [hint || 'Pozri si teóriu (i) k tomuto hexu.'], explain,
});

const sk = (v, d = 3) => String(+v.toFixed(d)).replace('.', ',');
const decField = (label, answer, unit) => ({
  label, kind: 'number', answer: sk(answer), placeholder: unit,
  check: (s) => {
    const v = Number(String(s).trim().replace(',', '.').replace(/\s*[a-zA-Zµ]+$/, ''));
    if (Number.isNaN(v)) return no(`„${s}“ nie je číslo.`);
    return Math.abs(v - answer) <= Math.abs(answer) * 0.01 + 1e-9 ? ok() : no(`${s} ${unit} nie je správne.`);
  },
});
const inputs = (n) => Array.from({ length: 1 << n }, (_, r) => bin(r, n).split('').map(Number));

/** Tabuľka: vstupné stĺpce sú dané, výstupné sa vypĺňajú. out(riadok) → hodnoty výstupov. */
const fillTable = (ins, outs, rows, out, opt = {}) => ({
  head: [...ins, ...outs], rows: rows.map((r) => [...r, ...outs.map(() => '')]), edit: outs.map((_, i) => ins.length + i),
  expected: rows.map(out), split: [ins.length], groups: 4, ...opt,
});

// ------------------------------------------------------------------ Zákony Booleovej algebry

const LAWS = [
  ['Asociatívny zákon', 'A.(B.C) = (A.B).C', 'A + (B + C) = (A + B) + C'],
  ['Komutatívny zákon', 'A.B = B.A', 'A + B = B + A'],
  ['Distributívny zákon', 'A.(B + C) = A.B + A.C', 'A + B.C = (A + B).(A + C)'],
  ['Zákon agresivity a neutrality', 'A.0 = 0', 'A + 1 = 1', 'A.1 = A', 'A + 0 = A'],
  ['Zákon komplementárnosti', "A.A' = 0", "A + A' = 1"],
  ['Zákon dvojitej negácie', "A'' = A"],
  ['Zákon idempotencie', 'A.A = A', 'A + A = A'],
  ['Zákon absorpcie', 'A.(A + B) = A', 'A + A.B = A', "A + A'.B = A + B", "A.(A' + B) = A.B"],
  ['De Morganov zákon', "!(A.B) = A' + B'", "!(A + B) = A'.B'"],
];
const eqHTML = (s) => `<span class="ex">${s.split(' = ').map(L.html).join(' = ')}</span>`;

const lawTask = () => {
  const law = pick(LAWS);
  const ident = pick(law.slice(1));
  const others = shuffle(LAWS.filter((l) => l !== law)).slice(0, 3);
  const byName = Math.random() < 0.5;
  return {
    prompt: byName ? `Ktorá rovnosť je <b>${law[0]}</b>?` : `Ktorý zákon hovorí, že ${eqHTML(ident)}?`,
    widget: 'choice',
    data: { options: byName ? [eqHTML(ident), ...others.map((l) => eqHTML(pick(l.slice(1))))] : [law[0], ...others.map((l) => l[0])], answer: 0 },
    hints: ['Idempotencia = opakovanie tej istej premennej. Komplementárnosť = premenná a jej negácia. Agresivita a neutralita = premenná a konštanta 0 alebo 1.'],
    explain: `${law[0]}: ${law.slice(1).map(eqHTML).join(' &nbsp; ')}`,
  };
};

/** Šablóny úprav: f(a, b, c, n) → [zadanie, [krok, zákon]…]; a, b, c sú literály, n neguje literál. */
export const ALGEBRA = [
  (a, b, c, n) => [`${a}.${b} + ${a}.${n(b)} + ${c}`, [`${a}.(${b} + ${n(b)}) + ${c}`, 'distributívny'], [`${a}.1 + ${c}`, 'komplementárnosť'], [`${a} + ${c}`, 'neutralita']],
  (a, b, c) => [`(${a} + ${b}).(${a} + ${c})`, [`${a} + ${a}.${c} + ${a}.${b} + ${b}.${c}`, 'distributívny a idempotencia'], [`${a}.(1 + ${c} + ${b}) + ${b}.${c}`, 'distributívny'], [`${a} + ${b}.${c}`, 'agresivita a neutralita']],
  (a, b, c, n) => [`${a} + ${n(a)}.${b} + ${c}`, [`${a} + ${b} + ${c}`, 'absorpcia']],
  (a, b, c, n) => [`${a}.${b} + ${n(a)}.${c} + ${b}.${c}`, [`${a}.${b} + ${n(a)}.${c} + ${b}.${c}.(${a} + ${n(a)})`, 'komplementárnosť'], [`${a}.${b}.(1 + ${c}) + ${n(a)}.${c}.(1 + ${b})`, 'distributívny'], [`${a}.${b} + ${n(a)}.${c}`, 'agresivita a neutralita']],
  (a, b, c) => [`(${a} + ${b} + ${c}).(${a} + ${b}.${c})`, [`${a} + ${a}.${b}.${c} + ${a}.${b} + ${b}.${c} + ${a}.${c}`, 'distributívny a idempotencia'], [`${a}.(1 + ${b}.${c} + ${b} + ${c}) + ${b}.${c}`, 'distributívny'], [`${a} + ${b}.${c}`, 'agresivita a neutralita']],
  (a, b, c, n) => [`${a}.${b}.${c} + ${a}.${n(b)} + ${a}.${b}.${n(c)}`, [`${a}.${b}.(${c} + ${n(c)}) + ${a}.${n(b)}`, 'distributívny'], [`${a}.(${b} + ${n(b)})`, 'komplementárnosť a distributívny'], [a, 'komplementárnosť']],
  (a, b, c, n) => [`!(${a} + ${b}) + ${n(a)}.${b}`, [`${n(a)}.${n(b)} + ${n(a)}.${b}`, 'De Morgan'], [`${n(a)}.(${n(b)} + ${b})`, 'distributívny'], [n(a), 'komplementárnosť']],
  (a, b, c, n) => [`!(${a}.${b}).(${a} + ${n(b)})`, [`(${n(a)} + ${n(b)}).(${a} + ${n(b)})`, 'De Morgan'], [`${n(b)} + ${n(a)}.${a}`, 'distributívny'], [n(b), 'komplementárnosť']],
  (a, b, c, n) => [`${n(a)}.${n(c)} + ${b}.${n(c)} + ${n(a)}.${b}.${c} + ${a}.${c}`, [`${n(a)}.${n(c)} + ${b}.${n(c)} + ${c}.(${a} + ${n(a)}.${b})`, 'distributívny'], [`${n(a)}.${n(c)} + ${b}.${n(c)} + ${a}.${c} + ${b}.${c}`, 'absorpcia a distributívny'], [`${n(a)}.${n(c)} + ${a}.${c} + ${b}`, 'komplementárnosť']],
];

const algebraTask = () => {
  const [a, b, c] = shuffle(V3).map((v) => (Math.random() < 0.35 ? `${v}'` : v));
  const n = (l) => (l.endsWith("'") ? l[0] : `${l}'`);
  const [src, ...steps] = pick(ALGEBRA)(a, b, c, n);
  const fn = { vars: V3, out: L.truth(L.parse(src), V3) };
  const line = ([e, law]) => `= ${L.html(e)} <small class="muted">(${law})</small>`;
  return {
    prompt: `Algebraicky zminimalizuj (bez K-mapy): <span class="ex">f = ${L.html(src)}</span>`,
    widget: 'input', data: { vars: V3, fields: [exprField('f =', fn, 'mdnf', L.mdnfAst(fn))] },
    hints: [
      'Hľadaj spoločnú premennú, ktorú vyberieš pred zátvorku, potom použi komplementárnosť (A + negácia A = 1), agresivitu (1 + čokoľvek = 1) alebo absorpciu.',
      `Prvý krok — ${steps[0][1]}: <span class="ex">${L.html(steps[0][0])}</span>`,
    ],
    explain: `f = ${L.html(src)}<br>${steps.map(line).join('<br>')}`,
  };
};

const OPS = ['NAND', 'NOR', 'XOR', 'NXOR', 'A → B'];
const opVal = (a, b) => [+!(a & b), +!(a | b), a ^ b, +(a === b), +(!a || b)];
const opsTask = () => {
  const cols = shuffle([0, 1, 2, 3, 4]).slice(0, 4);
  return {
    prompt: 'Vyplň pravdivostnú tabuľku zložených operácií.',
    widget: 'table', data: fillTable(['A', 'B'], cols.map((c) => OPS[c]), inputs(2), ([a, b]) => cols.map((c) => opVal(a, b)[c])),
    hints: ['NAND a NOR sú negácie súčinu a súčtu. XOR je nezhoda, NXOR zhoda vstupov. Implikácia A → B je to isté ako „nie A alebo B“.'],
    explain: ptHTML(['A', 'B'], OPS.map((name, c) => ({ name, vals: inputs(2).map(([a, b]) => opVal(a, b)[c]) }))),
  };
};

const lawQuiz = bank([
  lawTask, lawTask, algebraTask, algebraTask, opsTask,
  q('Pre ktorú operáciu <b>neplatí</b> asociatívny zákon?', 'NAND', ['AND', 'OR', 'XOR'], 'NAND ani NOR nie sú asociatívne: záleží na tom, ktorú dvojicu vstupov spracuješ prvú.'),
  q('Implikácia A → B sa dá zapísať ako…', L.html("A' + B"), [L.html("A + B'"), L.html('A.B'), L.html('!(A + B)')], 'Nepravdivá je iba pre A = 1, B = 0.'),
]);

// ------------------------------------------------------------------ Kombinačné bloky

const halfAdder = () => ({
  prompt: '<b>Polosčítačka (HA)</b> sčíta dva bity A a B. Vyplň súčet Y a prenos C<sub>OUT</sub>.',
  widget: 'table', data: fillTable(['A', 'B'], ['C<sub>OUT</sub>', 'Y'], inputs(2), ([a, b]) => [a & b, a ^ b]),
  hints: ['Dvojica C<sub>OUT</sub> Y je výsledok sčítania v dvojkovej sústave: 1 + 1 = 10<sub>B</sub>.'],
  explain: 'Y = A ⊕ B, C<sub>OUT</sub> = A.B — stačí jedno hradlo XOR a jedno AND.',
});
const fullAdder = () => ({
  prompt: '<b>Úplná sčítačka (FA)</b> sčíta bity A, B a prenos z nižšieho rádu C<sub>IN</sub>. Vyplň súčet Y a prenos C<sub>OUT</sub>.',
  widget: 'table', data: fillTable(['C<sub>IN</sub>', 'A', 'B'], ['C<sub>OUT</sub>', 'Y'], inputs(3), ([c, a, b]) => [(a + b + c) >> 1, (a + b + c) & 1]),
  hints: ['Spočítaj jednotky v riadku. Výsledok 0 až 3 zapíš dvoma bitmi C<sub>OUT</sub> Y.', 'Tri jednotky: 3 = 11<sub>B</sub>, teda C<sub>OUT</sub> = 1 a Y = 1.'],
  explain: 'Y = A ⊕ B ⊕ C<sub>IN</sub>, C<sub>OUT</sub> = A.B + A.C<sub>IN</sub> + B.C<sub>IN</sub> (majorita). Dá sa zložiť z dvoch polosčítačiek a hradla OR.',
});
const rippleAdder = () => {
  const a = ri(3, 15), b = ri(3, 15);
  const bit = (v, i) => (v >> i) & 1;
  const rows = [];
  let c = 0;
  for (let i = 0; i < 4; i++) { const s = bit(a, i) + bit(b, i) + c; rows.push([i, bit(a, i), bit(b, i), c, s & 1, s >> 1]); c = s >> 1; }
  return {
    prompt: `<b>Paralelná sčítačka</b> zo 4 úplných sčítačiek počíta ${a} + ${b} = ${bin(a, 4)} + ${bin(b, 4)}. Vyplň prenosy a súčet v každom ráde (C<sub>IN0</sub> = 0).`,
    widget: 'table', data: {
      head: ['rád i', 'A<sub>i</sub>', 'B<sub>i</sub>', 'C<sub>INi</sub>', 'Y<sub>i</sub>', 'C<sub>OUTi</sub>'],
      rows: rows.map((r) => [...r.slice(0, 3), '', '', '']), edit: [3, 4, 5], expected: rows.map((r) => r.slice(3)), split: [3],
    },
    hints: ['Začni rádom 0 (LSB). Prenos C<sub>OUT</sub> jedného rádu je C<sub>IN</sub> nasledujúceho rádu.', `Výsledok má byť ${a + b} = ${bin(a + b, 5)}<sub>B</sub> (najvyšší bit je C<sub>OUT3</sub>).`],
    explain: `${a} + ${b} = ${a + b} = ${bin(a + b, 5)}<sub>B</sub>. Prenos sa šíri od najnižšieho rádu, preto je táto sčítačka jednoduchá, ale pomalá. Carry look-ahead počíta prenosy vopred z P<sub>i</sub> = A<sub>i</sub> ⊕ B<sub>i</sub> a G<sub>i</sub> = A<sub>i</sub>.B<sub>i</sub>.`,
  };
};

const muxExpr = () => {
  const vars = ['A0', 'X0', 'X1'];
  const ast = L.parse("A0'.X0 + A0.X1");
  const fn = { vars, out: L.truth(ast, vars) };
  return {
    prompt: '<b>Multiplexor 2 na 1:</b> pri A0 = 0 prepustí na výstup Y vstup X0, pri A0 = 1 vstup X1. Napíš MDNF výstupu Y.',
    widget: 'input', data: { vars, fields: [exprField('Y =', fn, 'mdnf', ast, "napr. A0.X0' + X1")] },
    hints: ['Každý dátový vstup prejde cez AND, ktorý otvára adresa. Výsledky spojí OR.', 'Vstup X0 sa má prepustiť pri A0 = 0, teda cez negovanú adresu.'],
    explain: `Y = <span class="ex">${H(ast)}</span> — invertor, dve AND a jedno OR.`,
  };
};
const demuxExpr = () => {
  const vars = ['A1', 'A0', 'X'];
  const k = ri(0, 3);
  const ast = L.parse(`A1${k >> 1 ? '' : "'"}.A0${k & 1 ? '' : "'"}.X`);
  const fn = { vars, out: L.truth(ast, vars) };
  return {
    prompt: `<b>Demultiplexor 1 na 4:</b> adresa A1A0 vyberá výstup, na ktorý sa prenesie X; neaktívne výstupy sú v logickej 0. Napíš funkciu výstupu <b>Y${k}</b>.`,
    widget: 'input', data: { vars, fields: [exprField(`Y${k} =`, fn, 'mdnf', ast, 'napr. A1.A0.X')] },
    hints: [`Výstup Y${k} je aktívny pri adrese A1A0 = ${bin(k, 2)}.`, 'Adresný bit, ktorý má byť 0, vstupuje do AND negovaný.'],
    explain: `Y${k} = <span class="ex">${H(ast)}</span>`,
  };
};
const muxPick = () => {
  const x = [0, 1, 2, 3].map(() => ri(0, 1));
  const a = ri(0, 3);
  return {
    prompt: `Multiplexor 4 na 1 má na vstupoch X0 X1 X2 X3 = <b>${x.join(' ')}</b> a adresu A1A0 = <b>${bin(a, 2)}</b>. Aký je výstup Y?`,
    widget: 'choice', data: { options: ['0', '1'], answer: x[a] },
    hints: [`Adresa ${bin(a, 2)}<sub>B</sub> je číslo ${a} — vyberá vstup X${a}.`], explain: `Adresa ${bin(a, 2)} = ${a} → Y = X${a} = ${x[a]}.`,
  };
};
const muxAddr = () => {
  const n = ri(2, 5);
  return {
    prompt: `Koľko adresných vstupov potrebuje multiplexor s ${2 ** n} dátovými vstupmi?`,
    widget: 'input', data: { fields: [numField('Adresných vstupov:', n)] }, hints: ['n adresných bitov rozlíši 2<sup>n</sup> vstupov.'], explain: `log<sub>2</sub>(${2 ** n}) = ${n}.`,
  };
};

/** BCD → a…g v negatívnej logike (cvičenie 5): 6 a 9 majú päť segmentov, kombinácia 1111 displej vypne. */
export const SEG7 = ['0000001', '1001111', '0010010', '0000110', '1001100', '0100100', '1100000', '0001111', '0000000', '0001100'];
const segVals = (s) => inputs(4).map((_, v) => (v < 10 ? +SEG7[v][s] : v === 15 ? 1 : X));
const lit = (v) => [...'abcdefg'].filter((_, i) => SEG7[v][i] === '0').join(', ');

const segLight = () => {
  const v = ri(0, 9);
  return {
    prompt: `Na vstup dekódera BCD pre 7-segmentový displej príde ABCD = <b>${bin(v, 4)}</b>. Rozsvieť správnu číslicu.${v === 6 ? ' (Šestka sa tu kreslí z piatich segmentov, bez horného.)' : v === 9 ? ' (Deviatka sa tu kreslí z piatich segmentov, bez spodného.)' : ''}`,
    widget: 'seg7', data: { code: SEG7[v] },
    hints: [`${bin(v, 4)}<sub>B</sub> = ${v}`, 'Segmenty: a hore, b a c vpravo, d dole, e a f vľavo, g v strede.'],
    explain: `${bin(v, 4)} = ${v}, svieti ${lit(v)}. Budiace signály abcdefg = <b>${SEG7[v]}</b>: pri spoločnej anóde svieti segment, ktorý má 0.`,
  };
};
const segRead = () => {
  const v = ri(0, 9);
  return {
    prompt: `Dekóder so spoločnou anódou (0 = svieti) dáva abcdefg = <b>${SEG7[v]}</b>. Ktorú číslicu vidíš?`,
    widget: 'input', data: { fields: [numField('Číslica:', v)] },
    hints: [`Svietia segmenty ${lit(v)}.`, 'Segmenty: a hore, b a c vpravo, d dole, e a f vľavo, g v strede.'], explain: `Svieti ${lit(v)} → číslica ${v}.`,
  };
};
const segMap = () => {
  let s;
  do s = ri(0, 6); while (L.minimalSOP({ vars: V4, out: segVals(s) }).terms < 2);
  const fn = { vars: V4, out: segVals(s) };
  return {
    prompt: `Budiaca funkcia segmentu <b>${'abcdefg'[s]}</b> dekódera BCD (negatívna logika). Kombinácie 10 až 14 nenastanú (X), 15 displej vypne. Nakresli slučky pre <b>MDNF</b>.`,
    widget: 'kmap', data: { vars: V4, mode: 'loops', values: fn.out, target: 1 },
    hints: [`X využi na zväčšenie slučiek.${LOOP_RULES}`, essentialHint(fn, false)],
    explain: `${'abcdefg'[s]} = <span class="ex">${H(L.mdnfAst(fn))}</span> — môže existovať aj iné rovnako dobré riešenie.`,
  };
};

const blkAdd = bank([halfAdder, fullAdder, rippleAdder, rippleAdder]);
const blkMux = bank([muxExpr, demuxExpr, muxPick, muxAddr]);
const blkSeg = bank([segLight, segRead, segMap]);
const blkQuiz = bank([
  halfAdder, muxPick, muxAddr, demuxExpr, segLight, segRead,
  q('Čím sa líši úplná sčítačka od polosčítačky?', 'Uvažuje aj vstupný prenos z nižšieho rádu', ['Má dva výstupy', 'Sčíta viacbitové čísla', 'Potrebuje hodiny'], 'Polosčítačka vstupný prenos nemá. Výstupy majú obe dva: súčet a prenos.'),
  q('Prečo je carry look-ahead sčítačka rýchlejšia?', 'Prenosy vypočíta vopred, nečaká na ich postupné šírenie', ['Má menej hradiel', 'Nepotrebuje prenosy', 'Pracuje s vyšším napätím'], 'Cenou je väčšia zložitosť a spotreba obvodu.'),
  q('Selektor vznikne spojením…', 'multiplexora a demultiplexora', ['dvoch sčítačiek', 'kódera a komparátora', 'latchu a registra'], 'Vstupy zdieľajú jeden dátový kanál, čo šetrí vodiče.'),
]);

// ------------------------------------------------------------------ Hazardy

/** Funkcia, ktorej minimálne pokrytie má hazard statickej 1 a aspoň dva bezpečné prechody. */
function hazardFn(vars) {
  for (;;) {
    const fn = randFn(vars, vars.length === 3 ? [4, 6] : [5, 8]);
    const on = L.onesOf(fn.out), cubes = L.minimalSOP(fn).cubes;
    const bad = L.hazards(on, cubes);
    const safe = L.hazards(on, []).filter((p) => !bad.some((b) => b.join() === p.join()));
    if (bad.length && safe.length >= 2) return { fn, cubes, bad, safe };
  }
}

const hazFind = () => {
  const { fn, cubes, bad, safe } = hazardFn(V3);
  const name = ([a, b]) => `${bin(a, 3)} ↔ ${bin(b, 3)}`;
  const changed = V3.find((v, k) => bin(bad[0][0], 3)[k] !== bin(bad[0][1], 3)[k]);
  return {
    prompt: `Obvod realizuje <span class="ex">f = ${H(L.sumAst(cubes, V3))}</span>. Pri ktorom prechode vstupov (ABC) hrozí <b>hazard statickej 1</b>?`,
    figure: { kmap: { vars: V3, values: fn.out } },
    widget: 'choice', data: { options: [name(bad[0]), ...shuffle(safe).slice(0, 3).map(name)], answer: 0 },
    hints: [
      'Pri hazarde statickej 1 má výstup ostať v 1, ale na chvíľu klesne. Stane sa to, keď sa zmení jedna premenná a jednotku preberá iný člen (iná slučka).',
      `Slučky: ${cubes.map((c) => `${H(L.cubeAst(c, V3))} = políčka ${c.cells.join(', ')}`).join('; ')}. Hľadaj susedné body, ktoré nie sú v spoločnej slučke.`,
    ],
    explain: `Body ${bad[0].join(' a ')} susedia (mení sa iba ${changed}), ale žiadna slučka nepokrýva oba. Kým jeden člen klesne a druhý stúpne, výstup môže krátko spadnúť do 0.`,
  };
};

const hazFix = () => {
  const { fn, cubes, bad } = hazardFn(pick([V3, V3, V4]));
  const n = fn.vars.length;
  const add = L.primeImplicants(L.onesOf(fn.out), [], n).find((p) => bad[0].every((c) => p.cells.includes(c)));
  return {
    prompt: `Minimálna forma <span class="ex">f = ${H(L.sumAst(cubes, fn.vars))}</span> má statický hazard. Nakresli slučky tak, aby bol obvod <b>bez hazardu</b>.`,
    widget: 'kmap', data: { vars: fn.vars, mode: 'loops', values: fn.out, target: 1, hazardFree: true },
    hints: [
      'Huffmanova metóda: k minimálnym slučkám pridaj nadbytočnú slučku všade, kde dva susedné jednotkové body nemajú spoločnú slučku.',
      `Chýbajúca dvojica je napr. ${bad[0].join(' a ')}.`,
      `Pridaj člen <span class="ex">${H(L.cubeAst(add, fn.vars))}</span> (políčka ${add.cells.join(', ')}).`,
    ],
    explain: `Nadbytočný člen <span class="ex">${H(L.cubeAst(add, fn.vars))}</span> podrží výstup v 1 počas prechodu. Je to kompromis: viac hradiel za menej hazardov.`,
  };
};

const hazBank = bank([
  q('Výstup má ostať v logickej 1, ale na okamih klesne do 0. Ide o…', 'hazard statickej 1', ['hazard statickej 0', 'dynamický hazard', 'metastabilitu'], 'Statická 1 = správna hodnota je stále 1.'),
  q('Výstup má ostať v logickej 0, ale na okamih vyskočí do 1. Ide o…', 'hazard statickej 0', ['hazard statickej 1', 'dynamický hazard', 'funkčný hazard'], 'Statická 0 = správna hodnota je stále 0.'),
  q('Pri jedinej zmene vstupu sa výstup zmení viackrát (1 → 0 → 1 → 0), kým sa ustáli. Ide o…', 'dynamický hazard', ['hazard statickej 1', 'hazard statickej 0', 'funkčný hazard'], 'Vzniká vo vetvených obvodoch, kde majú cesty zo vstupu na výstup rôzne oneskorenia.'),
  q('Hazard spôsobený rôznym oneskorením prepojov pri súčasnej zmene viacerých vstupov je…', 'funkčný hazard', ['statický hazard', 'dynamický hazard', 'zakázaný stav'], 'Dá sa obmedziť vyrovnaním oneskorení spojov, nie vždy sa však dá odstrániť.'),
  q('Ako sa odstraňuje statický hazard?', 'Pridaním nadbytočnej slučky (hradla)', ['Vynechaním jednej slučky', 'Zvýšením frekvencie hodín', 'Zámenou AND za OR'], 'Nadbytočná slučka spojí susedné body z rôznych slučiek.'),
  q('Čo je príčinou hazardov?', 'Konečné a rozdielne oneskorenia hradiel a spojov', ['Chybná pravdivostná tabuľka', 'Neurčené stavy X', 'Príliš málo vstupov'], 'V ideálnom obvode s nulovým oneskorením by hazardy nevznikli.'),
]);

// ------------------------------------------------------------------ Elektrické vlastnosti

function levels() {
  const vdd = pick([5, 3.3, 2.5]);
  const r = (lo, hi) => +((vdd * ri(lo, hi)) / 100).toFixed(1);
  const v = { vdd, vol: r(3, 6), vil: r(24, 32), vih: r(68, 76), voh: r(92, 97) };
  return { ...v, txt: `V<sub>DD</sub> = ${sk(vdd)} V, V<sub>OH</sub> = ${sk(v.voh)} V, V<sub>IH</sub> = ${sk(v.vih)} V, V<sub>IL</sub> = ${sk(v.vil)} V, V<sub>OL</sub> = ${sk(v.vol)} V` };
}
const noiseMargin = () => {
  const v = levels();
  return {
    prompt: `Hradlo má ${v.txt}. Vypočítaj šumovú imunitu v oboch logických stavoch.`,
    widget: 'input', data: { fields: [decField('NM<sub>H</sub> =', v.voh - v.vih, 'V'), decField('NM<sub>L</sub> =', v.vil - v.vol, 'V')] },
    hints: ['O = výstup (output), I = vstup (input), H = logická 1, L = logická 0. Imunita je rozdiel medzi najhorším výstupom a tým, čo ešte vstup rozozná.', 'NM<sub>H</sub> = V<sub>OH</sub> − V<sub>IH</sub>, NM<sub>L</sub> = V<sub>IL</sub> − V<sub>OL</sub>'],
    explain: `NM<sub>H</sub> = ${sk(v.voh)} − ${sk(v.vih)} = <b>${sk(v.voh - v.vih)} V</b>, NM<sub>L</sub> = ${sk(v.vil)} − ${sk(v.vol)} = <b>${sk(v.vil - v.vol)} V</b>. Taký veľký rušivý signál ešte výsledok nepokazí.`,
  };
};
const levelRead = () => {
  const v = levels();
  const k = ri(0, 2);
  const u = [ri(0, Math.round(v.vil * 10) - 1) / 10, +((v.vil + v.vih) / 2).toFixed(1), ri(Math.round(v.vih * 10) + 1, Math.round(v.vdd * 10)) / 10][k];
  return {
    prompt: `Hradlo má ${v.txt}. Na <b>vstup</b> príde napätie <b>${sk(u)} V</b>. Ako ho hradlo vyhodnotí?`,
    widget: 'choice', data: { options: ['logická 0', 'nerozlíšiteľné (zakázané pásmo)', 'logická 1'], answer: k, fixed: true },
    hints: ['Pre vstup platia hranice V<sub>IL</sub> a V<sub>IH</sub>. Medzi nimi je zakázané pásmo.'],
    explain: `Vstup do ${sk(v.vil)} V je logická 0, od ${sk(v.vih)} V logická 1, medzi nimi je zakázané pásmo.`,
  };
};
const powerTask = () => {
  const a = pick([0.1, 0.2, 0.25, 0.5]), c = pick([10, 20, 50, 100]), v = pick([1, 1.2, 2, 3.3]), f = pick([10, 50, 100, 200]);
  const p = a * c * v * v * f;
  return {
    prompt: `Vypočítaj dynamickú spotrebu CMOS obvodu: α<sub>0→1</sub> = ${sk(a)}, C<sub>par</sub> = ${c} pF, V<sub>DD</sub> = ${sk(v)} V, f = ${f} MHz.`,
    widget: 'input', data: { fields: [decField('P<sub>dynam</sub> =', p, 'µW')] },
    hints: ['P<sub>dynam</sub> = α . C<sub>par</sub> . V<sub>DD</sub><sup>2</sup> . f', 'pF · MHz = 10<sup>−12</sup> · 10<sup>6</sup> = 10<sup>−6</sup>, výsledok teda vyjde rovno v µW.'],
    explain: `P = ${sk(a)} · ${c} · ${sk(v)}<sup>2</sup> · ${f} = <b>${sk(p)} µW</b>${p >= 1000 ? ` = ${sk(p / 1000)} mW` : ''}.`,
  };
};
const powerScale = () => {
  const [what, k] = pick([['napájacie napätie V<sub>DD</sub> znížime na polovicu', 4], ['frekvenciu hodín znížime na polovicu', 2], ['V<sub>DD</sub> aj frekvenciu znížime na polovicu', 8], ['V<sub>DD</sub> znížime na tretinu', 9]]);
  return {
    prompt: `Koľkokrát klesne dynamická spotreba, ak ${what}?`, widget: 'input', data: { fields: [numField('Klesne krát:', k)] },
    hints: ['Dynamická spotreba rastie s druhou mocninou V<sub>DD</sub> a priamo úmerne s frekvenciou.'], explain: `Klesne <b>${k}-krát</b>, lebo P ~ V<sub>DD</sub><sup>2</sup> . f.`,
  };
};
const RAM = [
  q('Koľko tranzistorov má typická bunka statickej RAM (SRAM)?', '6', ['1', '2', '4'], 'Dva krížovo zapojené invertory (4 T) a dva prístupové tranzistory.'),
  q('Ako uchováva bit bunka dynamickej RAM (DRAM)?', 'ako náboj v kondenzátore', ['v slučke dvoch invertorov', 'v D preklápacom obvode', 'prepálením spoja'], 'Bunku tvorí jeden tranzistor a kondenzátor.'),
  q('Prečo potrebuje DRAM pravidelnú obnovu (refresh)?', 'Kondenzátor sa postupne vybíja', ['Invertory sa preklápajú', 'Hodiny sa oneskorujú', 'Word line sa prehrieva'], 'Obnova prebieha najčastejšie po 64 ms a zvyšuje spotrebu.'),
  q('Ktorá pamäť sa používa ako cache v procesore?', 'SRAM', ['DRAM', 'ROM', 'Flash'], 'Je rýchlejšia, ale na bit zaberie viac plochy a je drahšia.'),
  q('Načo slúži word line (WL)?', 'Aktivuje zápis alebo čítanie riadku buniek', ['Prenáša zapisovaný bit', 'Napája bunku', 'Nuluje celú pamäť'], 'Samotný bit prenášajú vodiče bit line.'),
  q('Čítanie bunky DRAM je deštruktívne. Čo to znamená?', 'Pôvodný náboj sa stratí a treba ho zapísať späť', ['Bunka sa čítaním poškodí', 'Prečíta sa vždy nula', 'Čítať sa dá iba raz'], 'Náboj z malého kondenzátora sa rozdelí do vodiča bit line.'),
];
const POWER = [
  q('Ktorá zložka spotreby CMOS obvodu je nezávislá od hodín a aktivity obvodu?', 'statická', ['dynamická', 'skratová', 'žiadna'], 'Statickú spotrebu tvoria najmä podprahové (leakage) prúdy, ktoré tečú aj v pokoji.'),
  q('Čo robí clock gating (hradlovanie hodín)?', 'Odpojí hodiny od neaktívnych registrov', ['Odpojí blok od napájania', 'Zvýši frekvenciu hodín', 'Zníži prahové napätie'], 'Odstráni zbytočné prechody, teda dynamickú spotrebu.'),
  q('Čo robí power gating?', 'Úplne odpojí blok od napájania', ['Zastaví hodiny registrov', 'Použije Grayov kód', 'Zvýši logický zisk'], 'Znižuje statickú spotrebu, komplikuje však časovanie.'),
];
const elNoise = bank([noiseMargin, levelRead, levelRead]);
const elPower = bank([powerTask, powerScale, ...POWER]);
const elRam = bank(RAM);
const elQuiz = bank([noiseMargin, levelRead, powerTask, powerScale, ...RAM, ...POWER]);

// ------------------------------------------------------------------ Časovanie a latche

const latchTask = () => {
  const n = 4;
  const low = Math.random() < 0.5;
  let d, segs;
  do {
    let v = ri(0, 1);
    d = [[0, v]];
    for (let k = 1; k <= n; k++) for (const t of [k + 0.25, k + 0.75]) if (Math.random() < 0.6) d.push([t, (v ^= 1)]);
    segs = simulateLatch(n, d);
  } while (d.length < 5 || d.length > 7 || !segs.some((s) => s.q === 0) || !segs.some((s) => s.q === 1));
  const clk = [[0, 0]];
  for (let k = 1; k <= n; k++) clk.push([k, 1], [k + 0.5, 0]);
  return {
    prompt: `<b>D latch</b> citlivý na <b>${low ? 'nízku' : 'vysokú'}</b> úroveň hodín. Doplň priebeh výstupu Q.`,
    widget: 'timing', data: { n, segs, signals: [{ name: 'CLK', wave: clk.map(([t, v]) => [t, v ^ +low]) }, { name: 'D', wave: d }], note: `Zvislé čiary označujú, kedy sa latch otvorí (CLK = ${+!low}).` },
    hints: [
      `Latch je priepustný celý čas, keď je CLK = ${+!low}: Q vtedy kopíruje každú zmenu D.`,
      `Keď je CLK = ${+low}, latch pamätá poslednú hodnotu a zmeny D sa na výstupe neprejavia.`,
      `Priebeh Q po úsekoch: ${segs.slice(0, 5).map((s) => s.q).join(', ')}, …`,
    ],
    explain: `Priebeh Q po úsekoch: <b>${segs.map((s) => s.q).join(' → ')}</b>. Preklápací obvod by naproti tomu prečítal D iba raz, pri hrane hodín.`,
  };
};
const maxFreq = () => {
  const T = pick([4, 5, 8, 10, 20, 25, 40, 50]);
  const su = ri(1, Math.max(1, Math.floor(T / 5))), cto = ri(1, Math.max(1, Math.floor(T / 5)));
  const k = T - su - cto;
  return {
    prompt: `Medzi dvoma registrami je kombinačná logika. T<sub>CTO</sub> = ${cto} ns (hodiny → výstup registra), oneskorenie logiky ${k} ns, T<sub>SETUP</sub> = ${su} ns. Aká je najkratšia perióda a najvyššia frekvencia hodín?`,
    widget: 'input', data: { fields: [decField('T<sub>min</sub> =', T, 'ns'), decField('f<sub>max</sub> =', 1000 / T, 'MHz')] },
    hints: ['Do ďalšej hrany musia dáta vyjsť z prvého registra, prejsť logikou a ustáliť sa aspoň T<sub>SETUP</sub> pred hranou.', 'T<sub>min</sub> = T<sub>CTO</sub> + T<sub>logika</sub> + T<sub>SETUP</sub>, f = 1/T (1/ns = 1000 MHz)'],
    explain: `T<sub>min</sub> = ${cto} + ${k} + ${su} = <b>${T} ns</b>, f<sub>max</sub> = 1000/${T} = <b>${sk(1000 / T)} MHz</b>.`,
  };
};
const periodTask = () => {
  const f = pick([1, 2, 4, 5]), [fu, tu] = pick([['kHz', 'µs'], ['MHz', 'ns'], ['GHz', 'ps']]);
  return {
    prompt: `Hodiny majú frekvenciu ${f} ${fu}. Aká je ich perióda v ${tu}?`, widget: 'input', data: { fields: [decField('T =', 1000 / f, tu)] },
    hints: ['T = 1/f', `1/(1 ${fu}) = 1000 ${tu}`], explain: `T = 1/(${f} ${fu}) = <b>${sk(1000 / f)} ${tu}</b>.`,
  };
};
const TIMING = [
  q('Setup time je najkratší čas, počas ktorého musia byť dáta stabilné…', 'pred hranou hodín', ['po hrane hodín', 'počas celej periódy', 'pri resete'], 'Po hrane je to hold time.'),
  q('Hold time je najkratší čas, počas ktorého musia byť dáta stabilné…', 'po hrane hodín', ['pred hranou hodín', 'počas celej periódy', 'pred resetom'], 'Pred hranou je to setup time.'),
  q('Register nedokáže rozhodnúť, či má na vstupe 0 alebo 1. Tento stav sa volá…', 'metastabilita', ['hazard', 'skrat', 'obnova'], 'Hrozí pri porušení setup alebo hold času.'),
  q('Čím sa líši latch od preklápacieho obvodu?', 'Reaguje na úroveň hodín, nie na hranu', ['Reaguje na hranu, nie na úroveň', 'Nemá výstup Q', 'Nevie si nič zapamätať'], 'Počas aktívnej úrovne je latch priepustný.'),
  q('Výhoda asynchrónneho resetu je, že…', 'pôsobí okamžite a nepotrebuje hodiny', ['je odolný voči rušeniu', 'netreba dodržať žiadne časovanie', 'obvod ostane úplne synchrónny'], 'Nevýhodou je citlivosť na presluchy a nutnosť dodržať reset recovery.'),
  q('Výhoda synchrónneho resetu je, že…', 'je odolnejší voči rušeniu a obvod ostáva synchrónny', ['pôsobí okamžite', 'funguje aj bez hodín', 'má vždy najvyššiu prioritu'], 'Uplatní sa až pri hrane hodín, preto je pomalší.'),
  q('Z čoho sa skladá master-slave D preklápací obvod?', 'z dvoch D latchov s opačnými hodinami', ['z dvoch sčítačiek', 'z jedného JK latchu', 'z multiplexora a dekódera'], 'Kým jeden latch prijíma dáta, druhý drží výstup.'),
];
const casFreq = bank([maxFreq, maxFreq, periodTask]);
const casFacts = bank(TIMING);
const casQuiz = bank([maxFreq, periodTask, latchTask, ...TIMING]);

// ------------------------------------------------------------------ Ďalšie návrhy: prevody obvodov a automaty

function conversion() {
  const target = pick(['D', 'T', 'JK']);
  const source = pick(['D', 'T', 'JK', 'SR'].filter((t) => t !== target));
  const ins = FF_INPUTS[target];
  const rows = inputs(ins.length + 1);
  const next = (r) => ffNext(target, r[ins.length], Object.fromEntries(ins.map((k, i) => [k, r[i]])));
  return { target, source, ins, rows, next, exc: (r) => excitation(source, r[ins.length], next(r)) };
}
const eqsHTML = (c) => FF_INPUTS[c.source].map((k) => `${k} = <span class="ex">${H(L.mdnfAst({ vars: [...c.ins, 'Q'], out: c.rows.map((r) => c.exc(r)[k]) }))}</span>`).join(', ');

const convTable = () => {
  const c = conversion();
  const src = FF_INPUTS[c.source];
  return {
    prompt: `Zrealizuj <b>${c.target}</b> preklápací obvod pomocou <b>${c.source}</b> obvodu a kombinačnej logiky. Vyplň nový stav a budiace premenné ${src.join(', ')}.`,
    widget: 'table', data: fillTable([...c.ins, 'Q<sub>t−1</sub>'], ['Q<sub>t</sub>', ...src], c.rows, (r) => [c.next(r), ...src.map((k) => c.exc(r)[k])], { cycle: [0, 1, X], split: [c.ins.length + 1, c.ins.length + 2] }),
    hints: [`Najprv Q<sub>t</sub>: navonok sa má obvod správať ako ${c.target}.`, `Potom podľa tabuľky prechodov ${c.source} obvodu zisti, čo treba na jeho vstupoch pre prechod Q<sub>t−1</sub> → Q<sub>t</sub>.`],
    explain: `Po minimalizácii (Q je starý stav): ${eqsHTML(c)}.`,
  };
};
const convEq = () => {
  const c = conversion();
  const k = pick(FF_INPUTS[c.source]);
  const vars = [...c.ins, 'Q'];
  const fn = { vars, out: c.rows.map((r) => c.exc(r)[k]) };
  return {
    prompt: `<b>${c.target}</b> preklápací obvod je postavený z <b>${c.source}</b> obvodu. Aká logika budí vstup <b>${k}</b>? (Q = starý stav)`,
    figure: ptHTML(vars, [{ name: 'Q<sub>t</sub>', vals: c.rows.map(c.next) }]),
    widget: 'input', data: { vars, fields: [exprField(`${k} =`, fn, 'any', L.mdnfAst(fn), `napr. ${vars[0]}.Q'`)] },
    hints: [`Doplň si stĺpec ${k} podľa tabuľky prechodov ${c.source} obvodu a nájdi výraz. Kde je X, môžeš si hodnotu zvoliť.`, `Stĺpec ${k} zhora nadol: ${fn.out.map(show).join(' ')}`],
    explain: eqsHTML(c),
  };
};

/** Automaty: f(riadok) → [nové stavové bity, výstup]. */
const MACHINES = [
  {
    text: '<b>Automat na nápoje:</b> nápoj stojí 1,50 €. IN = 0 je minca 50 c, IN = 1 je 1 €, automat nevydáva. Stavy Q1Q0: 00 = 0 €, 01 = 50 c, 10 = 1 €, 11 = 1,50 €. OUT = 1 pri prechode do stavu 11. Zo stavu 11 vedie iba externý reset: nový stav je X a OUT = 0.',
    ins: ['IN'], bits: 2, out: 'OUT',
    f: ([i, q1, q0]) => { const s = q1 * 2 + q0; if (s === 3) return [[X, X], 0]; const n = Math.min(3, s + 1 + i); return [[n >> 1, n & 1], +(n === 3)]; },
    explain: 'Stav je suma v 50-centovkách. OUT je 1, keď suma dosiahne (alebo presiahne) 1,50 €.',
  },
  {
    text: '<b>Sériová sčítačka:</b> čísla A a B prichádzajú bit po bite od LSB. Stav Q0 je prenos do vyššieho rádu, výstup S je bit súčtu.',
    ins: ['A', 'B'], bits: 1, out: 'S', f: ([a, b, c]) => [[(a + b + c) >> 1], (a + b + c) & 1],
    explain: 'S = A ⊕ B ⊕ Q0, nový prenos je majorita A, B a Q0. Jedna úplná sčítačka a jeden preklápací obvod sčítajú ľubovoľne dlhé čísla.',
  },
  {
    text: '<b>Porovnanie s minulosťou:</b> Z = 1, ak sa vstup X rovná vstupu spred dvoch taktov (s prekrývaním). Stav: Q1 = posledný vstup, Q0 = predposledný vstup.',
    ins: ['X'], bits: 2, out: 'Z', f: ([x, q1, q0]) => [[x, q1], +(x === q0)],
    explain: 'Nový stav je posun: Q1 ← X, Q0 ← Q1. Výstup Z = zhoda X a Q0 (NXOR). Pri D obvodoch teda D1 = X, D0 = Q1.',
  },
];
const machineBank = bank(MACHINES.map((m) => () => {
  const type = pick(['D', 'T', 'JK']);
  const bits = [...Array(m.bits).keys()].reverse();
  const n = m.ins.length;
  return {
    prompt: `${m.text}<br>Vyplň tabuľku stavov s obvodmi <b>${type}</b>.`,
    widget: 'table', data: fillTable([...m.ins, ...bits.map((b) => `Q${b}<sub>t−1</sub>`)], [...bits.map((b) => `Q${b}<sub>t</sub>`), m.out, ...ffCols(type, bits)], inputs(n + m.bits), (r) => {
      const [nx, o] = m.f(r);
      return [...nx, o, ...nx.flatMap((b, i) => FF_INPUTS[type].map((k) => (b === X ? X : excitation(type, r[n + i], b)[k])))];
    }, { cycle: [0, 1, X], split: [n + m.bits, n + 2 * m.bits + 1] }),
    hints: ['Najprv zo slovného opisu vyplň nový stav a výstup, až potom budiace premenné.', `Tabuľka prechodov ${type}: ${inputs(2).map(([a, b]) => `${a}→${b}: ${FF_INPUTS[type].map((k) => show(excitation(type, a, b)[k])).join('')}`).join(', ')}.`],
    explain: m.explain,
  };
}));
const navQuiz = bank([
  convEq, convEq, convTable,
  q('Čo nasleduje v návrhu sekvenčného obvodu hneď po slovnom zadaní?', 'diagram a tabuľka stavov', ['schéma z hradiel', 'minimalizácia v K-mape', 'voľba frekvencie hodín'], 'Potom prichádza výber pamäťového elementu, tabuľka prechodov, minimalizácia, optimalizácia a implementácia.'),
  q('Čo uchováva stav sériovej sčítačky?', 'prenos do vyššieho rádu', ['celý doterajší súčet', 'počet sčítaných bitov', 'znamienko'], 'Preto stačí jeden preklápací obvod.'),
  q('Výstup Moorovho automatu závisí…', 'iba od stavu', ['iba od vstupu', 'od stavu aj vstupu', 'od frekvencie hodín'], 'Od stavu aj vstupu závisí výstup Mealyho automatu.'),
]);

// ------------------------------------------------------------------ Registre a špeciálne čítače

const Q4 = ['Q0', 'Q1', 'Q2', 'Q3'];
const shiftTask = () => {
  const init = Q4.map(() => ri(0, 1));
  const data = Array.from({ length: 5 }, () => ri(0, 1));
  const st = shiftStates(init, 5, (_, t) => data[t]);
  return {
    prompt: `Posuvný register zo štyroch D obvodov (DATA IN → Q0 → Q1 → Q2 → Q3) obsahuje Q0Q1Q2Q3 = <b>${init.join('')}</b>. Vyplň jeho obsah po každom takte.`,
    widget: 'table', data: fillTable(['takt', 'DATA IN'], Q4, data.map((d, i) => [i + 1, d]), (r) => st[r[0] - 1], { groups: 0 }),
    hints: ['Pri hrane hodín každý obvod prevezme hodnotu predchádzajúceho; do Q0 vstúpi DATA IN.', `Po 1. takte: ${st[0].join(' ')}`],
    explain: `Obsah po taktoch: ${st.map((s) => s.join('')).join(' → ')}. Po 4 taktoch je pôvodný obsah preč — sériové čítanie je deštruktívne.`,
  };
};
const ringTask = (john) => () => {
  const init = john ? [0, 0, 0, 0] : [1, 0, 0, 0];
  const st = shiftStates(init, john ? 8 : 5, (s) => (john ? 1 - s[3] : s[3]));
  return {
    prompt: john
      ? '<b>Johnsonov čítač:</b> posuvný register, do ktorého sa vracia <b>negovaný</b> výstup Q3. Začína stavom Q0Q1Q2Q3 = 0000. Vyplň stav po každom takte.'
      : '<b>Kruhový čítač</b> (pochodujúca jednotka): výstup Q3 sa vracia na vstup Q0. Po resete je Q0 nastavený, začína teda stavom Q0Q1Q2Q3 = 1000. Vyplň stav po každom takte.',
    widget: 'table', data: fillTable(['takt'], Q4, st.map((_, i) => [i + 1]), (r) => st[r[0] - 1]),
    hints: [`Q1 ← Q0, Q2 ← Q1, Q3 ← Q2 a Q0 ← ${john ? 'negácia Q3' : 'Q3'}.`, `Prvé stavy: ${st.slice(0, 2).map((s) => s.join('')).join(', ')}`],
    explain: `${[init, ...st].map((s) => s.join('')).join(' → ')}. ${john ? 'N obvodov dáva 2N stavov a medzi susednými stavmi sa mení jediný bit.' : 'N obvodov dáva iba N stavov (one-hot kód).'}`,
  };
};
const divTask = () => {
  const k = ri(0, 3), f = pick([16, 32, 48, 80, 160]);
  return {
    prompt: `Dvojkový čítač vpred má hodiny f<sub>CLK</sub> = ${f} MHz. Akú frekvenciu má signál na výstupe <b>Q${k}</b>?`,
    widget: 'input', data: { fields: [decField(`f<sub>Q${k}</sub> =`, f / 2 ** (k + 1), 'MHz')] },
    hints: ['Každý stupeň delí frekvenciu dvoma. Q0 má už polovicu frekvencie hodín.'], explain: `f<sub>Q${k}</sub> = ${f}/2<sup>${k + 1}</sup> = <b>${sk(f / 2 ** (k + 1))} MHz</b>.`,
  };
};
const stateCount = () => {
  const n = ri(3, 6);
  const [name, v, why] = pick([['dvojkový', 2 ** n, `2<sup>${n}</sup>`], ['kruhový', n, 'N'], ['Johnsonov', 2 * n, `2 · ${n}`]]);
  return {
    prompt: `Koľko rôznych stavov prejde úplný <b>${name}</b> čítač z ${n} preklápacích obvodov?`, widget: 'input', data: { fields: [numField('Stavov:', v)] },
    hints: ['Dvojkový 2<sup>N</sup>, Johnsonov 2N, kruhový N.'], explain: `${why} = <b>${v}</b>.`,
  };
};
const modTask = () => {
  const n = ri(5, 14);
  return {
    prompt: `Čítač počíta od 0 do ${n} s krokom 1. Aký má mód a koľko preklápacích obvodov potrebuje?`,
    widget: 'input', data: { fields: [numField('Mód:', n + 1), numField('Obvodov:', n.toString(2).length)] },
    hints: ['Mód je počet stavov, kapacita najväčšie číslo. Nezabudni na nulu.'], explain: `Mód = ${n + 1} (stavy 0 až ${n}), kapacita = ${n}, treba ${n.toString(2).length} obvodov.`,
  };
};
const regRing = bank([ringTask(false), ringTask(true)]);
const regDiv = bank([divTask, stateCount, modTask]);
const regQuiz = bank([
  divTask, stateCount, modTask,
  q('Posuvný register so sériovým zápisom a paralelným čítaním…', 'načíta N bitov za N taktov a vydá ich naraz', ['načíta všetky bity naraz', 'nepotrebuje hodiny', 'počíta hrany hodín'], 'Opačný smer (paralelne dnu, sériovo von) potrebuje multiplexory, ktoré prepínajú zápis a posun.'),
  q('Čo riadi hodinový vstup druhého stupňa v asynchrónnom čítači?', 'výstup predchádzajúceho stupňa', ['priamo CLK', 'signál reset', 'kombinačná logika zo všetkých bitov'], 'Hodiny budia iba LSB, zmeny sa šíria kaskádou.'),
  q('Ktorý obvod slúži ako delička frekvencie dvoma?', 'T preklápací obvod s T = 1', ['D latch', 'multiplexor 2 na 1', 'polosčítačka'], 'Výstup sa preklopí pri každej aktívnej hrane.'),
]);

// ------------------------------------------------------------------ VHDL

const code = (s) => `<pre class="steps">${s.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`;
const CODES = [
  ['polosčítačka', 'architecture rtl of obvod is\nbegin\n  y <= a xor b;\n  c <= a and b;\nend rtl;', 'XOR dáva súčet, AND prenos.'],
  ['úplná sčítačka', 'architecture rtl of obvod is\nbegin\n  y <= a xor b xor cin;\n  c <= (a and b) or (a and cin) or (b and cin);\nend rtl;', 'Tri sčítané bity a majorita ako prenos.'],
  ['multiplexor 2 na 1', "architecture rtl of obvod is\nbegin\n  y <= x1 when s = '1' else x0;\nend rtl;", 'Podľa s sa na výstup prenesie x1 alebo x0.'],
  ['D obvod s asynchrónnym resetom', "process (clk, nr)\nbegin\n  if nr = '0' then\n    q <= '0';\n  elsif rising_edge(clk) then\n    q <= d;\n  end if;\nend process;", 'Reset sa testuje pred hranou hodín a je v zozname citlivosti, pôsobí teda hneď.'],
  ['D obvod so synchrónnym resetom', "process (clk)\nbegin\n  if rising_edge(clk) then\n    if nr = '0' then\n      q <= '0';\n    else\n      q <= d;\n    end if;\n  end if;\nend process;", 'Reset sa testuje až vnútri podmienky na hranu hodín.'],
  ['D latch', "process (en, d)\nbegin\n  if en = '1' then\n    q <= d;\n  end if;\nend process;", 'Chýba hrana hodín: kým je en = 1, výstup sleduje vstup; inak si pamätá.'],
  ['T preklápací obvod', "process (clk)\nbegin\n  if rising_edge(clk) then\n    if t = '1' then\n      q <= not q;\n    end if;\n  end if;\nend process;", 'Pri t = 1 sa stav pri hrane neguje.'],
];
const codeBank = bank(CODES.map(([name, src, why]) => () => ({
  prompt: `Aký obvod opisuje tento kód?${code(src)}`,
  widget: 'choice', data: { options: [name, ...shuffle(CODES.filter((c) => c[0] !== name)).slice(0, 3).map((c) => c[0])], answer: 0 },
  hints: ['Hľadaj rising_edge: ak tam je, ide o obvod riadený hranou hodín. Bez process ide spravidla o kombinačný obvod.'],
  explain: `<b>${name[0].toUpperCase() + name.slice(1)}.</b> ${why}`,
})));

/** Výraz v syntaxi VHDL — and/or sa nesmú miešať bez zátvoriek. */
const vhdl = (n) => {
  const kid = (k) => (k.t === 'var' ? k.n : `(${vhdl(k)})`);
  return n.t === 'var' ? n.n : n.t === 'not' ? `not ${kid(n.a)}` : n.a.map(kid).join(` ${n.t} `);
};
const vhdlTable = () => {
  const ast = randExpr(V3);
  return {
    prompt: `Vyplň pravdivostnú tabuľku výstupu Y:${code(`Y <= ${vhdl(ast)};`)}`,
    widget: 'table', data: ptTask(V3, L.truth(ast, V3), 'Y'),
    hints: ['not = negácia, and = súčin, or = súčet. Prepíš si výraz do tvaru z cvičení.', `Y = <span class="ex">${H(ast)}</span>`],
    explain: `Y = <span class="ex">${H(ast)}</span><br>${ptExplain(ast, V3)}`,
  };
};
const VHDL_Q = [
  q('Čo opisuje <b>entita</b> vo VHDL?', 'rozhranie bloku: názvy, smer a šírku portov', ['správanie obvodu', 'frekvenciu hodín', 'rozmiestnenie na čipe'], 'Správanie alebo štruktúru opisuje architektúra.'),
  q('Čo opisuje <b>architektúra</b>?', 'funkciu alebo štruktúru entity', ['iba názvy portov', 'napájanie čipu', 'poradie prekladu súborov'], 'Jedna entita môže mať viac architektúr.'),
  q('Príkazy v architektúre mimo process sa vykonávajú…', 'paralelne, všetky naraz', ['postupne zhora nadol', 'iba raz po resete', 'v náhodnom poradí pri štarte'], 'Opisujeme hardvér, nie program. Sekvenčne sa vyhodnocujú príkazy vnútri process.'),
  q('Ako sa volá preklad HDL opisu na hradlovú schému?', 'syntéza', ['simulácia', 'place and route', 'redukcia'], 'Simulácia overuje funkciu, place and route umiestni a prepojí hradlá.'),
  q('Čo nasleduje pri návrhu čipu po syntéze?', 'rozmiestnenie a prepojenie (place and route)', ['písanie entity', 'slovné zadanie', 'minimalizácia v K-mape'], 'Ako prvý sa pri prepájaní tvorí strom hodín.'),
  q('Ktorý opis skladá obvod z hotových podblokov?', 'štrukturálny', ['behaviorálny', 'data flow', 'časový'], 'Používa component a port map.'),
  q('Ktorá úroveň abstrakcie je najvyššia?', 'systémová', ['tranzistorová', 'hradlová', 'RTL'], 'Čím vyššia úroveň, tým rýchlejší vývoj, ale menej efektívny obvod.'),
];
const vhQuestions = bank(VHDL_Q);
const vhQuiz = bank([codeBank, codeBank, vhdlTable, ...VHDL_Q]);

// ------------------------------------------------------------------ hexy

/** Vedľajšie hexy: nepovinné (bonus), na mape pod hlavným radom svojho pásu. */
export const LECTURE_HEXES = [
  {
    id: 'zakony', code: 'ZÁK', col: 1.5, row: 0, realm: 'zaklady', title: 'Zákony algebry', requires: ['pt'], bonus: true,
    blurb: 'Zákony Booleovej algebry a minimalizácia úpravami, bez K-mapy.',
    challenges: [
      { id: 'zak-law', title: 'Ktorý zákon?', tasks: 4, gen: lawTask },
      { id: 'zak-ops', title: 'Zložené operácie', tasks: 1, gen: opsTask },
      { id: 'zak-alg', title: 'Algebraická minimalizácia', tasks: 3, gen: algebraTask },
    ],
    quiz: lawQuiz,
  },
  {
    id: 'hazardy', code: 'HAZ', col: 2.5, row: 1, realm: 'komb', title: 'Hazardy', requires: ['min'], bonus: true,
    blurb: 'Prečo výstup na okamih preskočí a ako tomu zabráni nadbytočná slučka.',
    challenges: [
      { id: 'haz-typ', title: 'Druhy hazardov', tasks: 4, gen: hazBank },
      { id: 'haz-find', title: 'Nájdi hazard', tasks: 3, gen: hazFind },
      { id: 'haz-fix', title: 'Odstráň hazard', tasks: 3, gen: hazFix },
    ],
    quiz: bank([hazFind, hazFind, hazBank, hazBank, hazBank]),
  },
  {
    id: 'bloky', code: 'BLK', col: 1.5, row: 1, realm: 'komb', title: 'Kombinačné bloky', requires: ['hradla'], bonus: true,
    blurb: 'Sčítačky, multiplexory a dekóder pre 7-segmentový displej.',
    challenges: [
      { id: 'blk-add', title: 'Sčítačky', tasks: 3, gen: blkAdd },
      { id: 'blk-mux', title: 'Multiplexory', tasks: 4, gen: blkMux },
      { id: 'blk-seg', title: '7-segmentový displej', tasks: 3, gen: blkSeg },
    ],
    quiz: blkQuiz,
  },
  {
    id: 'elektro', code: 'EL', col: 0.5, row: 1, realm: 'komb', title: 'Napätie a spotreba', requires: ['cmos'], bonus: true,
    blurb: 'Šumová imunita, dynamická spotreba CMOS a pamäte SRAM a DRAM.',
    challenges: [
      { id: 'el-nm', title: 'Šumová imunita', tasks: 3, gen: elNoise },
      { id: 'el-power', title: 'Spotreba', tasks: 4, gen: elPower },
      { id: 'el-ram', title: 'SRAM a DRAM', tasks: 4, gen: elRam },
    ],
    quiz: elQuiz,
  },
  {
    id: 'casovanie', code: 'ČAS', col: 0.5, row: 2, realm: 'sekv', title: 'Časovanie', requires: ['pamat'], bonus: true,
    blurb: 'D latch na úroveň hodín, setup a hold time, najvyššia frekvencia.',
    challenges: [
      { id: 'cas-latch', title: 'Priebeh D latchu', tasks: 2, gen: latchTask },
      { id: 'cas-freq', title: 'Perióda a frekvencia', tasks: 3, gen: casFreq },
      { id: 'cas-facts', title: 'Setup, hold a reset', tasks: 4, gen: casFacts },
    ],
    quiz: casQuiz,
  },
  {
    id: 'navrhy', code: 'NÁV', col: 1.5, row: 2, realm: 'sekv', title: 'Ďalšie návrhy', requires: ['fsm'], bonus: true,
    blurb: 'Jeden preklápací obvod z druhého, automat na nápoje a sériová sčítačka.',
    challenges: [
      { id: 'nav-conv', title: 'Obvod z obvodu', tasks: 2, gen: convTable },
      { id: 'nav-eq', title: 'Budiaca logika', tasks: 3, gen: convEq },
      { id: 'nav-fsm', title: 'Automaty zo života', tasks: 3, gen: machineBank },
    ],
    quiz: navQuiz,
  },
  {
    id: 'registre', code: 'REG', col: 2.5, row: 2, realm: 'sekv', title: 'Registre a čítače', requires: ['pocitadla'], bonus: true,
    blurb: 'Posuvný register, kruhový a Johnsonov čítač, delenie frekvencie.',
    challenges: [
      { id: 'reg-shift', title: 'Posuvný register', tasks: 2, gen: shiftTask },
      { id: 'reg-ring', title: 'Kruhový a Johnsonov', tasks: 2, gen: regRing },
      { id: 'reg-div', title: 'Delička a mód', tasks: 3, gen: regDiv },
    ],
    quiz: regQuiz,
  },
  {
    id: 'vhdl', code: 'HDL', col: 3.5, row: 2, realm: 'sekv', title: 'VHDL', requires: ['pocitadla'], bonus: true,
    blurb: 'Opis hardvéru textom: čítanie kódu, entita, architektúra, syntéza.',
    challenges: [
      { id: 'vh-code', title: 'Čo opisuje kód?', tasks: 4, gen: codeBank },
      { id: 'vh-pt', title: 'Z VHDL do tabuľky', tasks: 2, gen: vhdlTable },
      { id: 'vh-flow', title: 'Pojmy a postup', tasks: 4, gen: vhQuestions },
    ],
    quiz: vhQuiz,
  },
];
