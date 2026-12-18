/**
 * Interaktívne prvky úloh. Každý: mount(el, data) → { check(): {ok, msg}, reveal() }.
 * Dáta a správne odpovede pripravuje js/levels.js; tu je len zobrazenie a porovnanie.
 */

import { parse, toHTML, kmapLayout, cubeOf, cubeAst, sumAst, primeImplicants, minimalCover, hazards, X } from './logic.js';

export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}

const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const show = (v) => (v === X ? 'X' : v === '' || v == null ? '' : String(v));
const ok = (msg) => ({ ok: true, msg });
const no = (msg) => ({ ok: false, msg });

// ------------------------------------------------------------------ bity

function bits(el, d) {
  const val = Array(d.n).fill(0);
  const row = h('div', { class: 'bits' });
  const draw = () => {
    row.replaceChildren(...val.map((b, k) => h('button', {
      class: 'bit' + (b ? ' on' : ''), 'aria-label': `bit ${d.n - 1 - k}, váha ${2 ** (d.n - 1 - k)}, hodnota ${b}`,
      onclick: () => { val[k] ^= 1; draw(); },
    }, h('small', {}, String(2 ** (d.n - 1 - k))), h('b', {}, String(b)), h('i', { html: `2<sup>${d.n - 1 - k}</sup>` }))));
  };
  draw();
  el.append(row);
  const value = () => val.reduce((s, b, k) => s + b * 2 ** (d.n - 1 - k), 0);
  return {
    check: () => (value() === d.target ? ok('Správne!') : no(`Tvoje bity majú hodnotu ${value()} (súčet váh jednotkových bitov), cieľ je ${d.target}.`)),
    reveal() { for (let k = 0; k < d.n; k++) val[k] = (d.target >> (d.n - 1 - k)) & 1; draw(); },
  };
}

// ------------------------------------------------------------------ textové / výrazové políčka

const KEYS = ["'", '.', '+', '(', ')', '!', '⊕', '0', '1'];

function input(el, d) {
  let last = null;
  const fields = d.fields.map((f) => {
    const inp = h('input', {
      type: 'text', class: 'field', placeholder: f.placeholder || '', autocomplete: 'off', spellcheck: 'false',
      inputmode: f.kind === 'number' ? 'decimal' : 'text', 'aria-label': f.label.replace(/<[^>]+>/g, ''),
    });
    const prev = h('div', { class: 'preview' });
    const upd = () => {
      inp.classList.remove('good', 'bad');
      if (f.kind !== 'expr') return;
      try { prev.innerHTML = inp.value.trim() ? '= ' + toHTML(parse(inp.value)) : ''; prev.classList.remove('err'); }
      catch { prev.textContent = '…'; prev.classList.add('err'); }
    };
    inp.addEventListener('input', upd);
    inp.addEventListener('focus', () => (last = { inp, upd }));
    inp.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault(); // inak Enter „klikne“ aj na tlačidlo Ďalej, ktoré po vyriešení dostane fokus
      el.dispatchEvent(new CustomEvent('submit-task', { bubbles: true }));
    });
    el.append(h('label', { class: 'fieldrow' }, h('span', { class: 'flabel', html: f.label }), inp), prev);
    last ??= { inp, upd };
    return { f, inp, upd };
  });
  if (d.fields.some((f) => f.kind === 'expr')) {
    const vars = d.vars || ['A', 'B', 'C', 'D'];
    const pad = h('div', { class: 'keypad', 'aria-label': 'Klávesnica pre výrazy' },
      ...[...vars, ...KEYS].map((k) => h('button', {
        type: 'button', class: 'key', onmousedown: (e) => e.preventDefault(),
        onclick: () => {
          const { inp, upd } = last;
          const s = inp.selectionStart ?? inp.value.length;
          inp.value = inp.value.slice(0, s) + k + inp.value.slice(inp.selectionEnd ?? s);
          inp.focus();
          inp.setSelectionRange(s + k.length, s + k.length);
          upd();
        },
      }, k)),
      h('button', { type: 'button', class: 'key wide', onmousedown: (e) => e.preventDefault(), onclick: () => { last.inp.value = last.inp.value.slice(0, -1); last.inp.focus(); last.upd(); } }, '⌫'));
    el.append(pad, h('p', { class: 'syntax', html: "Negácia: <code>A'</code> alebo <code>!A</code>, skupina <code>!(A+B)</code>. Súčin <code>A.B</code> alebo <code>AB</code>, súčet <code>A+B</code>." }));
  }
  setTimeout(() => fields[0]?.inp.focus({ preventScroll: true }), 50);
  return {
    check() {
      for (const { f, inp } of fields) {
        if (!inp.value.trim()) { inp.classList.add('bad'); return no(`Vyplň políčko „${f.label.replace(/<[^>]+>/g, '')}“.`); }
        const r = f.check(inp.value.trim());
        inp.classList.toggle('good', r.ok);
        inp.classList.toggle('bad', !r.ok);
        if (!r.ok) return r;
      }
      return ok(fields.length === 1 ? fields[0].f.check(fields[0].inp.value.trim()).msg : 'Všetko sedí!');
    },
    reveal() { for (const { f, inp, upd } of fields) { inp.value = f.answer; upd(); } },
  };
}

// ------------------------------------------------------------------ výber z možností

function choice(el, d) {
  let sel = -1;
  // správna odpoveď je v dátach často prvá — premiešame, okrem krátkych pevných sád (0/1, áno/nie)
  const order = d.fixed || d.options.length < 3 ? d.options.map((_, i) => i) : shuffle(d.options.map((_, i) => i));
  const btns = order.map((oi, i) => h('button', {
    class: 'opt', html: d.options[oi], onclick: () => { sel = i; btns.forEach((b, j) => b.classList.toggle('sel', j === i)); },
  }));
  el.append(h('div', { class: 'opts' + (d.options.some((o) => o.length > 40) ? ' long' : '') }, ...btns));
  return {
    check() {
      if (sel < 0) return no('Vyber jednu možnosť.');
      const right = order[sel] === d.answer;
      btns[sel].classList.toggle('bad', !right);
      return right ? ok('Správne!') : no('Nie je to tak. Skús sa na úlohu pozrieť znova alebo si vezmi nápovedu.');
    },
    reveal() { sel = order.indexOf(d.answer); btns.forEach((b, j) => { b.classList.toggle('sel', j === sel); b.classList.remove('bad'); }); },
  };
}

// ------------------------------------------------------------------ tabuľka na vyplnenie (PT, tabuľky stavov)

/**
 * d = { head: [html], rows: [[bunka]], edit: [indexy stĺpcov], expected: [[hodnoty editovaných stĺpcov]],
 *       cycle: [0,1] alebo [0,1,'x'], groups: 4 (čiara po N riadkoch), split: [indexy stĺpcov s oddeľovačom pred nimi] }
 */
function table(el, d) {
  const cycle = d.cycle || [0, 1];
  const cyc = (k) => d.cycles?.[k] || cycle;
  const state = d.rows.map(() => d.edit.map(() => ''));
  const cells = [];
  const set = (r, k, v) => { state[r][k] = v; const b = cells[r][k]; b.textContent = show(v); b.classList.remove('bad'); b.classList.toggle('one', v === 1); };
  const tbody = h('tbody');
  d.rows.forEach((row, r) => {
    cells[r] = [];
    const tr = h('tr', { class: d.groups && r % d.groups === 0 && r ? 'grp' : '' });
    row.forEach((c, ci) => {
      const k = d.edit.indexOf(ci);
      const cls = (d.split || []).includes(ci) ? 'split' : '';
      if (k < 0) { tr.append(h('td', { class: cls, html: show(c) })); return; }
      const b = h('button', {
        class: 'cell', 'aria-label': `riadok ${r}, ${String(d.head[ci]).replace(/<[^>]+>/g, '')}`,
        onclick: () => { const c = cyc(k); const i = c.indexOf(state[r][k]); set(r, k, c[(i + 1) % c.length]); },
        onkeydown: (e) => {
          const v = { 0: 0, 1: 1, x: X, X }[e.key];
          if (v !== undefined && cyc(k).includes(v)) { set(r, k, v); e.preventDefault(); }
          if (e.key === 'Backspace' || e.key === 'Delete') set(r, k, '');
          const mv = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1], Enter: [1, 0] }[e.key];
          if (mv) { cells[r + mv[0]]?.[k + mv[1]]?.focus(); e.preventDefault(); }
        },
      });
      cells[r].push(b);
      tr.append(h('td', { class: 'ed ' + cls }, b));
    });
    tbody.append(tr);
  });
  const fillBtns = d.cycles ? '' : h('div', { class: 'fillrow' },
    h('span', {}, 'Prázdne políčka vyplniť: '),
    ...cycle.map((v) => h('button', { class: 'mini', onclick: () => state.forEach((row, r) => row.forEach((s, k) => s === '' && set(r, k, v))) }, show(v))));
  el.append(
    h('div', { class: 'tablewrap' }, h('table', { class: 'tt' },
      h('thead', {}, h('tr', {}, ...d.head.map((t, ci) => h('th', { class: ((d.split || []).includes(ci) ? 'split ' : '') + (d.edit.includes(ci) ? 'edh' : ''), html: t })))),
      tbody)),
    fillBtns,
    h('p', { class: 'syntax' }, d.cycles ? 'Klik mení hodnotu políčka.' : 'Klik mení hodnotu' + (cycle.includes(X) ? ' 0 → 1 → X' : ' 0 ↔ 1') + '. Klávesy 0, 1' + (cycle.includes(X) ? ', X' : '') + ' a šípky fungujú tiež.'),
  );
  return {
    check() {
      let bad = 0, empty = 0;
      state.forEach((row, r) => row.forEach((v, k) => {
        const wrong = v !== d.expected[r][k];
        if (v === '') empty++;
        else if (wrong) bad++;
        cells[r][k].classList.toggle('bad', wrong && v !== '');
      }));
      if (empty) return no(`Ešte ${empty} prázdnych políčok.` + (bad ? ` A ${bad} zlých (červené).` : ''));
      if (bad) return no(`${bad} ${bad === 1 ? 'políčko je zlé' : bad < 5 ? 'políčka sú zlé' : 'políčok je zlých'} — označil som ich červeno.`);
      return ok('Tabuľka sedí!');
    },
    reveal() { d.expected.forEach((row, r) => row.forEach((v, k) => set(r, k, v))); },
  };
}

// ------------------------------------------------------------------ Karnaughova mapa

const LOOP_COLORS = ['#e8a33d', '#4fb3d9', '#c77dff', '#5cc98a', '#ef6f6c', '#f2d45c', '#8aa1ff', '#ff9fd2'];
const GRAY = [0, 1, 3, 2];

/** Behy po sebe idúcich indexov (cyklicky) — slučka cez okraj sa kreslí ako dva kusy. */
function runs(idx, len) {
  const s = [...new Set(idx)].sort((a, b) => a - b);
  const out = [];
  for (const i of s) {
    const last = out[out.length - 1];
    if (last && last[1] === i - 1) last[1] = i;
    else out.push([i, i]);
  }
  return out.length === len ? [[0, len - 1]] : out;
}

/**
 * d = { vars, mode: 'show'|'fill'|'pick'|'loops', values (show/loops/pick), expected (fill), cycle,
 *       hazardFree: susedné body musia mať spoločnú slučku (nadbytočné slučky sú dovolené),
 *       target: 1|0 (loops), pick: číslo riadku PT (pick), nums: zobraziť čísla políčok }
 */
function kmap(el, d) {
  const n = d.vars.length;
  const L = kmapLayout(n);
  const nr = n === 4 ? 2 : 1;
  const rowVars = d.vars.slice(0, nr);
  const colVars = d.vars.slice(nr);
  const vals = d.mode === 'fill' ? Array(1 << n).fill('') : [...d.values];
  const cycle = d.cycle || [0, 1];
  const S = 54;
  const grid = h('div', { class: 'kgrid', style: `--S:${S}px;grid-template-columns:repeat(${L.cols},var(--S)) repeat(${rowVars.length},20px);grid-template-rows:repeat(${colVars.length},20px) repeat(${L.rows},var(--S))` });
  // pruhy premenných: oblasť, kde je premenná v logickej 1 (Obr. 3.1)
  colVars.forEach((v, k) => {
    const b = colVars.length - 1 - k;
    const pos = (n === 2 ? [0, 1] : GRAY).flatMap((code, c) => ((code >> b) & 1 ? [c] : []));
    grid.append(h('div', { class: 'bar ktop', style: `grid-row:${colVars.length - k};grid-column:${pos[0] + 1}/${pos[pos.length - 1] + 2}` }, h('span', {}, v)));
  });
  rowVars.forEach((v, k) => {
    const b = rowVars.length - 1 - k;
    const pos = (n === 4 ? GRAY : [0, 1]).flatMap((code, r) => ((code >> b) & 1 ? [r] : []));
    grid.append(h('div', { class: 'bar kside', style: `grid-column:${L.cols + 1 + k};grid-row:${colVars.length + pos[0] + 1}/${colVars.length + pos[pos.length - 1] + 2}` }, h('span', {}, v)));
  });
  const cellEl = {};
  const area = h('div', { class: 'karea', style: `grid-row:${colVars.length + 1}/span ${L.rows};grid-column:1/span ${L.cols};grid-template-columns:repeat(${L.cols},var(--S))` });
  let sel = new Set();
  const loops = [];
  const overlay = h('div', { class: 'koverlay' });
  const paint = () => {
    for (const [r, b] of Object.entries(cellEl)) {
      b.querySelector('b').textContent = show(vals[r]);
      b.classList.toggle('one', vals[r] === 1);
      b.classList.toggle('sel', sel.has(+r));
    }
    overlay.replaceChildren();
    loops.forEach((lp, i) => {
      const rs = new Set(), cs = new Set();
      L.cell.forEach((row, r) => row.forEach((x, c) => { if (lp.cells.includes(x)) { rs.add(r); cs.add(c); } }));
      const inset = 3 + (i % 4) * 4;
      for (const [r1, r2] of runs([...rs], L.rows))
        for (const [c1, c2] of runs([...cs], L.cols))
          overlay.append(h('div', { class: 'loop', style: `left:${c1 * S + inset}px;top:${r1 * S + inset}px;width:${(c2 - c1 + 1) * S - 2 * inset}px;height:${(r2 - r1 + 1) * S - 2 * inset}px;border-color:${LOOP_COLORS[i % 8]}` }));
    });
  };
  L.cell.forEach((row) => row.forEach((r) => {
    const b = h('button', {
      class: 'kcell', 'aria-label': `políčko ${r}`,
      onclick: () => {
        if (d.mode === 'fill') { const i = cycle.indexOf(vals[r]); vals[r] = cycle[(i + 1) % cycle.length]; b.classList.remove('bad'); }
        else if (d.mode === 'pick') { sel = new Set([r]); b.classList.remove('bad'); }
        else if (d.mode === 'loops') sel.has(r) ? sel.delete(r) : sel.add(r);
        paint();
      },
    }, h('b'), d.nums ? h('small', {}, String(r)) : null);
    if (d.mode === 'show') b.disabled = true;
    cellEl[r] = b;
    area.append(b);
  }));
  area.append(overlay);
  grid.append(area);
  el.append(h('div', { class: 'kwrap' }, grid));

  const msgEl = h('div', { class: 'loopmsg' });
  const list = h('ol', { class: 'looplist' });
  const exprEl = h('div', { class: 'kexpr' });
  const zeros = d.target === 0;
  const termOf = (lp) => toHTML(cubeAst(lp, d.vars, zeros));
  const drawList = () => {
    list.replaceChildren(...loops.map((lp, i) => h('li', { style: `--c:${LOOP_COLORS[i % 8]}` },
      h('span', { class: 'sw' }), h('span', { html: termOf(lp) }), h('small', {}, ` (${lp.cells.length} ${lp.cells.length === 1 ? 'bod' : lp.cells.length < 5 ? 'body' : 'bodov'})`),
      h('button', { class: 'mini', 'aria-label': 'zmazať slučku', onclick: () => { loops.splice(i, 1); drawList(); paint(); } }, '✕'))));
    exprEl.innerHTML = loops.length ? `${d.hazardFree ? 'f' : zeros ? 'MKNF' : 'MDNF'} = ${toHTML(sumAst(loops, d.vars, zeros))}` : '';
  };
  if (d.mode === 'loops') {
    const add = () => {
      const cells = [...sel];
      if (!cells.length) { msgEl.textContent = 'Najprv klikni na políčka, ktoré má slučka obsahovať.'; return; }
      const cube = cubeOf(cells, n);
      if (!cube) { msgEl.textContent = 'Toto nie je platná slučka: počet bodov musí byť mocnina 2 (1, 2, 4, 8) a musia tvoriť obdĺžnik — aj cez okraj mapy, nikdy diagonálne.'; return; }
      const wrong = cells.filter((c) => vals[c] !== d.target && vals[c] !== X);
      if (wrong.length) { msgEl.textContent = `Slučka pre ${zeros ? 'MKNF smie obsahovať len nulové body' : 'MDNF smie obsahovať len jednotkové body'} (a X). Políčko ${wrong[0]} má hodnotu ${vals[wrong[0]]}.`; return; }
      if (cells.every((c) => vals[c] === X)) { msgEl.textContent = 'Slučka iba z X nič nepokrýva — je zbytočná.'; return; }
      loops.push({ ...cube, cells: cells.sort((a, b) => a - b) });
      sel = new Set();
      msgEl.textContent = '';
      drawList();
      paint();
    };
    el.append(h('div', { class: 'kbtns' },
      h('button', { class: 'btn sm', onclick: add }, '+ Pridať slučku z výberu'),
      h('button', { class: 'btn sm ghost', onclick: () => { sel = new Set(); paint(); } }, 'Zrušiť výber')),
    msgEl, list, exprEl,
    h('p', { class: 'syntax' }, `Klikaním vyber ${zeros ? 'nulové' : 'jednotkové'} body jednej slučky a pridaj ju. Okraje mapy susedia (3D mapa).`));
  }
  paint();

  const target = (v) => Object.keys(vals).map(Number).filter((r) => vals[r] === v);
  return {
    check() {
      if (d.mode === 'fill') {
        const bad = d.expected.flatMap((v, r) => (vals[r] !== v ? [r] : []));
        bad.forEach((r) => cellEl[r].classList.add('bad'));
        const empty = vals.filter((v) => v === '').length;
        if (empty) return no(`Ešte ${empty} prázdnych políčok.`);
        return bad.length ? no(`${bad.length} ${bad.length === 1 ? 'políčko je zlé' : 'políčka sú zlé'}. Pozor na poradie 0, 1, 3, 2 — nie je to monotónne!`) : ok('K-mapa je vyplnená správne!');
      }
      if (d.mode === 'pick') {
        const r = [...sel][0];
        if (r === undefined) return no('Klikni na jedno políčko.');
        if (r !== d.pick) { cellEl[r].classList.add('bad'); return no(`Toto je políčko riadku ${r} (${r.toString(2).padStart(n, '0')}). Hľadáme riadok ${d.pick}.`); }
        return ok('Presne tak!');
      }
      if (d.mode !== 'loops') return ok('');
      if (!loops.length) return no('Zatiaľ nemáš žiadnu slučku.');
      const tgt = target(d.target);
      const covered = new Set(loops.flatMap((l) => l.cells));
      const miss = tgt.filter((c) => !covered.has(c));
      if (miss.length) { miss.forEach((r) => cellEl[r].classList.add('bad')); return no(`Pravidlo: každý ${zeros ? 'nulový' : 'jednotkový'} bod musí byť aspoň v jednej slučke. Nepokrytých: ${miss.length} (označené).`); }
      const dc = target(X);
      const primes = primeImplicants(tgt, dc, n);
      for (const [i, lp] of loops.entries())
        if (primes.some((p) => p.cells.length > lp.cells.length && lp.cells.every((c) => p.cells.includes(c))))
          return no(`Slučka ${i + 1} sa dá zväčšiť (pravidlo: maximalizujeme počet bodov v slučke). Väčšia slučka = menej písmen v člene.`);
      if (d.hazardFree) {
        const hz = hazards(tgt, loops);
        if (hz.length) return no(`Hazard ostáva medzi bodmi ${hz[0].join(' a ')} (${hz[0].map((c) => c.toString(2).padStart(n, '0')).join(' ↔ ')}): susedia, ale nemajú spoločnú slučku.`);
        return ok(`Bez statického hazardu! f = ${toHTML(sumAst(loops, d.vars))}`);
      }
      for (const [i, lp] of loops.entries()) {
        const rest = new Set(loops.filter((_, j) => j !== i).flatMap((l) => l.cells));
        if (lp.cells.filter((c) => vals[c] === d.target).every((c) => rest.has(c)))
          return no(`Slučka ${i + 1} je zbytočná — všetky jej body už pokrývajú iné slučky (pravidlo: minimalizujeme počet slučiek).`);
      }
      const best = minimalCover(tgt, dc, n);
      const lit = loops.reduce((s, l) => s + (n - Math.log2(l.cells.length)), 0);
      if (loops.length > best.terms || lit > best.literals)
        return no(`Všetko je pokryté, ale ide to lepšie: najmenej ${best.terms} ${best.terms < 5 ? 'slučky' : 'slučiek'} s ${best.literals} písmenami. Skús iný výber slučiek.`);
      return ok(`Výborne! ${zeros ? 'MKNF' : 'MDNF'} = ${toHTML(sumAst(loops, d.vars, zeros))}`);
    },
    reveal() {
      if (d.mode === 'fill') d.expected.forEach((v, r) => (vals[r] = v));
      if (d.mode === 'pick') sel = new Set([d.pick]);
      if (d.mode === 'loops') {
        loops.length = 0;
        for (const c of d.hazardFree ? primeImplicants(target(d.target), target(X), n) : minimalCover(target(d.target), target(X), n).cubes) loops.push({ ...c, cells: [...c.cells] });
        drawList();
      }
      Object.values(cellEl).forEach((b) => b.classList.remove('bad'));
      paint();
    },
  };
}

// ------------------------------------------------------------------ časový priebeh preklápacieho obvodu

/**
 * d = { signals: [{ name (html), wave: [[t, v], …] }], clock: 'rise'|'fall', n, segs: [{from,to,q}] }
 * Používateľ nastavuje úroveň Q v každom úseku.
 */
function timing(el, d) {
  const U = Math.max(46, Math.min(70, Math.floor(620 / (d.n + 1))));
  const W = (d.n + 1) * U + 70;
  const RH = 44;
  const rows = d.signals.length + 1;
  const H = rows * RH + 16;
  const val = d.segs.map((s) => (s.q === '?' ? '?' : ''));
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('class', 'wave');
  const x = (t) => 64 + t * U;
  const y = (row, v) => row * RH + 12 + (v ? 6 : 30);
  let s = '';
  for (let k = 0; k < d.n; k++) s += `<line x1="${x(k + 1)}" x2="${x(k + 1)}" y1="4" y2="${H - 4}" class="edge"/>`;
  d.signals.forEach((sig, i) => {
    s += `<text x="4" y="${i * RH + 34}" class="wl">${sig.name}</text>`;
    let p = '';
    sig.wave.forEach(([t, v], j) => {
      const t2 = sig.wave[j + 1]?.[0] ?? d.n + 1;
      p += `${j ? 'L' : 'M'}${x(t)},${y(i, v)} L${x(t2)},${y(i, v)} `;
    });
    s += `<path d="${p}" class="wv"/>`;
  });
  const qi = d.signals.length;
  s += `<text x="4" y="${qi * RH + 34}" class="wl q">Q</text><g class="qrow"></g>`;
  svg.innerHTML = s;
  const g = svg.querySelector('.qrow');
  const draw = () => {
    let p = '';
    let out = '';
    d.segs.forEach((sg, i) => {
      const v = val[i];
      const x1 = x(sg.from), x2 = x(sg.to);
      out += `<rect data-i="${i}" x="${x1 + 1}" y="${qi * RH + 10}" width="${x2 - x1 - 2}" height="34" class="qseg ${v === '?' ? 'unk' : v === '' ? 'empty' : ''}"/>`;
      if (v === 0 || v === 1) p += `${p && (val[i - 1] === 0 || val[i - 1] === 1) ? 'L' : 'M'}${x1},${y(qi, v)} L${x2},${y(qi, v)} `;
      if (v === '?') out += `<text x="${(x1 + x2) / 2}" y="${qi * RH + 33}" class="qq">?</text>`;
      if (v === '') out += `<text x="${(x1 + x2) / 2}" y="${qi * RH + 33}" class="qq dim">klik</text>`;
    });
    g.innerHTML = out + `<path d="${p}" class="wv qline"/>`;
  };
  g.addEventListener('click', (e) => {
    const i = e.target.dataset?.i;
    if (i == null || val[i] === '?') return;
    val[i] = val[i] === 1 ? 0 : 1;
    g.querySelectorAll('.qseg.bad').forEach((r) => r.classList.remove('bad'));
    draw();
  });
  draw();
  el.append(h('div', { class: 'wavewrap' }, svg), h('p', { class: 'syntax' }, `Klikaj na úseky v riadku Q a nastav úroveň (prvý klik = 1, ďalší = 0). ${d.note || `Zvislé čiary sú ${d.clock === 'rise' ? 'nábežné' : 'dobežné'} hrany hodín.`}`));
  return {
    check() {
      const empty = val.filter((v) => v === '').length;
      if (empty) return no(`Nastav ešte ${empty} ${empty === 1 ? 'úsek' : 'úsekov'} Q.`);
      const bad = d.segs.flatMap((sg, i) => (sg.q !== val[i] ? [i] : []));
      draw();
      bad.forEach((i) => g.querySelector(`[data-i="${i}"]`).classList.add('bad'));
      return bad.length ? no(`Priebeh Q nesedí v ${bad.length} ${bad.length === 1 ? 'úseku' : 'úsekoch'} (označené). Prvý zlý úsek začína v čase ${d.segs[bad[0]].from}.`) : ok('Priebeh sedí!');
    },
    reveal() { d.segs.forEach((sg, i) => (val[i] = sg.q)); draw(); },
  };
}

// ------------------------------------------------------------------ rozdelenie stavov do tried ekvivalencie

const GROUP_COLORS = ['#e8a33d', '#4fb3d9', '#c77dff', '#5cc98a', '#ef6f6c', '#f2d45c', '#8aa1ff'];

function partition(el, d) {
  const { fsm } = d;
  const grp = Object.fromEntries(fsm.states.map((s) => [s, 0]));
  const chips = {};
  const tbody = h('tbody');
  const paint = () => {
    for (const s of fsm.states) {
      chips[s].textContent = 'S' + (grp[s] + 1);
      chips[s].style.setProperty('--c', GROUP_COLORS[grp[s] % 7]);
    }
  };
  for (const s of fsm.states) {
    chips[s] = h('button', { class: 'chip', 'aria-label': `skupina stavu ${s}`, onclick: () => { grp[s] = (grp[s] + 1) % fsm.states.length; paint(); } });
    tbody.append(h('tr', {}, h('th', {}, s), ...fsm.next[s].map((t, i) => h('td', {}, `${t} / ${fsm.out[s][i]}`)), h('td', {}, chips[s])));
  }
  el.append(h('div', { class: 'tablewrap' }, h('table', { class: 'tt fsm' },
    h('thead', {}, h('tr', {}, h('th', {}, 'Stav'), h('th', {}, 'IN = 0'), h('th', {}, 'IN = 1'), h('th', {}, 'Nový stav'))), tbody)),
  h('p', { class: 'syntax' }, 'Klikaním na štítok priraď každému pôvodnému stavu nový stav. Ekvivalentné stavy musia dostať rovnaký štítok.'));
  paint();
  const key = (part) => part.map((g) => [...g].sort().join()).sort().join('|');
  return {
    check() {
      const mine = Object.values(fsm.states.reduce((m, s) => ((m[grp[s]] ||= []).push(s), m), {}));
      if (key(mine) === key(d.expected)) return ok(`Správne! Zredukovaný automat má ${d.expected.length} ${d.expected.length < 5 ? 'stavy' : 'stavov'}.`);
      const same = (a, b) => d.expected.some((g) => g.includes(a) && g.includes(b));
      for (const a of fsm.states) for (const b of fsm.states) {
        if (a >= b) continue;
        if (grp[a] === grp[b] && !same(a, b)) return no(`Stavy ${a} a ${b} máš spolu, ale nie sú ekvivalentné. Porovnaj ich výstupy a kam vedú prechody.`);
      }
      for (const a of fsm.states) for (const b of fsm.states)
        if (a < b && grp[a] !== grp[b] && same(a, b)) return no(`Stavy ${a} a ${b} sú ekvivalentné — mali by byť v jednom novom stave.`);
      return no('Rozdelenie nesedí.');
    },
    reveal() { d.expected.forEach((g, i) => g.forEach((s) => (grp[s] = i))); paint(); },
  };
}

// ------------------------------------------------------------------ 7-segmentový displej

const SEG_XY = { a: [22, 8, 56, 10], b: [80, 20, 10, 56], c: [80, 88, 10, 56], d: [22, 146, 56, 10], e: [10, 88, 10, 56], f: [10, 20, 10, 56], g: [22, 77, 56, 10] };

/** d = { code: '0000001' } — budiace signály a…g v negatívnej logike (0 = segment svieti). */
function seg7(el, d) {
  const val = Array(7).fill(1);
  const code = h('p', { class: 'segcode' });
  const box = h('div', { class: 'seg7' });
  const draw = () => {
    box.innerHTML = `<svg viewBox="0 0 100 164">${[...'abcdefg'].map((s, i) => { const [x, y, w, hh] = SEG_XY[s]; return `<g data-i="${i}" class="${val[i] ? '' : 'on'}" tabindex="0" role="button" aria-pressed="${!val[i]}" aria-label="segment ${s}"><rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="4"/><text x="${x + w / 2}" y="${y + hh / 2 + 4}">${s}</text></g>`; }).join('')}</svg>`;
    code.textContent = `abcdefg = ${val.join('')}`;
  };
  const flip = (e) => {
    const i = e.target.closest('[data-i]')?.dataset.i;
    if (i == null) return;
    val[i] ^= 1;
    draw();
    if (e.type === 'keydown') { e.preventDefault(); box.querySelector(`[data-i="${i}"]`).focus(); }
  };
  box.addEventListener('click', flip);
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') flip(e); });
  draw();
  el.append(box, code, h('p', { class: 'syntax' }, 'Klikaním zapínaj segmenty. Spoločná anóda = negatívna logika: segment svieti pri 0.'));
  return {
    check() {
      const bad = [...'abcdefg'].filter((_, i) => val[i] !== +d.code[i]);
      return bad.length ? no(`Nesprávne segmenty: ${bad.join(', ')}.`) : ok(`Správne! Kód je ${d.code}.`);
    },
    reveal() { [...d.code].forEach((c, i) => (val[i] = +c)); draw(); },
  };
}

export const WIDGETS = { seg7, bits, input, choice, table, kmap, timing, partition };

/** Statická K-mapa (iba na zobrazenie v zadaní). */
export function kmapStatic(vars, values) {
  const el = h('div', { class: 'kstatic' });
  kmap(el, { vars, mode: 'show', values });
  return el;
}
