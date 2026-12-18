/** Logic Path — obrazovky (menu, mapa, výzva, test), postup a zvuky. */

import { HEXES, REALMS, QUIZ_LEN, hexById } from './levels.js';
import { WIDGETS, kmapStatic, h } from './widgets.js';
import { THEORY, HOWTO } from './theory.js';

// ------------------------------------------------------------------ uložený postup

const KEY = 'logic-path/save';
const defaults = () => ({ v: 1, xp: 0, stars: {}, quiz: {}, seen: false, settings: { night: true, sound: true } });
let save = (() => {
  try { const d = JSON.parse(localStorage.getItem(KEY)); return d?.v === 1 ? { ...defaults(), ...d, settings: { ...defaults().settings, ...d.settings } } : defaults(); }
  catch { return defaults(); }
})();
const persist = () => {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* súkromný režim: postup len do zavretia */ }
  const x = document.getElementById('xp');
  if (x) x.textContent = `${save.xp} XP · ${rank()}`;
};

const UNLOCK_ALL = new URLSearchParams(location.search).has('vsetko');
const mastered = (hx) => hx.challenges.every((c) => save.stars[c.id] > 0);
const crowned = (hx) => hx.challenges.every((c) => save.stars[c.id] === 3) && save.quiz[hx.id];
const unlocked = (hx) => UNLOCK_ALL || hx.requires.every((r) => mastered(hexById(r)));
const percent = () => {
  const all = HEXES.reduce((s, x) => s + x.challenges.length + 1, 0);
  const done = HEXES.reduce((s, x) => s + x.challenges.filter((c) => save.stars[c.id] > 0).length + (save.quiz[x.id] ? 1 : 0), 0);
  return Math.round((done / all) * 100);
};
const RANKS = [[0, 'Bit'], [80, 'Hradlo'], [250, 'Klopný obvod'], [500, 'Register'], [900, 'Automat'], [1400, 'Procesor']];
const rank = () => RANKS.filter(([x]) => save.xp >= x).pop()[1];

// ------------------------------------------------------------------ zvuk

let actx;
function beep(kind) {
  if (!save.settings.sound) return;
  try {
    actx ??= new AudioContext();
    const notes = { ok: [660, 880], bad: [220, 180], done: [523, 659, 784, 1047], hint: [520] }[kind];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = kind === 'bad' ? 'square' : 'triangle';
      o.frequency.value = f;
      const t = actx.currentTime + i * 0.09;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.08, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(actx.destination);
      o.start(t);
      o.stop(t + 0.18);
    });
  } catch { /* bez zvuku */ }
}

// ------------------------------------------------------------------ spoločné

const app = document.getElementById('app');
const applyTheme = () => (document.documentElement.dataset.theme = save.settings.night ? 'night' : 'day');
applyTheme();
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

function modal(title, body, actions = []) {
  const dlg = h('dialog', { class: 'modal' },
    h('div', { class: 'mhead' }, h('h2', { html: title }), h('button', { class: 'icon', 'aria-label': 'Zavrieť', onclick: () => dlg.close() }, '✕')),
    h('div', { class: 'mbody', html: typeof body === 'string' ? body : '' }),
    actions.length ? h('div', { class: 'mfoot' }, ...actions.map(([label, fn, cls]) => h('button', { class: 'btn ' + (cls || ''), onclick: () => { dlg.close(); fn?.(); } }, label))) : null);
  if (typeof body !== 'string') dlg.querySelector('.mbody').append(body);
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
  return dlg;
}
const theory = (hx) => modal(`(i) ${hx.title}`, THEORY[hx.id] || '');

function topbar(left, right = []) {
  return h('header', { class: 'top' },
    h('div', { class: 'tl' }, ...left),
    h('div', { class: 'tr' },
      ...right,
      h('span', { class: 'xp', id: 'xp', title: 'Skúsenosti' }, `${save.xp} XP · ${rank()}`),
      h('button', { class: 'icon', title: 'Zvuk', 'aria-label': 'Zvuk', onclick: (e) => { save.settings.sound = !save.settings.sound; persist(); e.currentTarget.textContent = save.settings.sound ? '🔊' : '🔈'; } }, save.settings.sound ? '🔊' : '🔈'),
      h('button', { class: 'icon', title: 'Nočný režim', 'aria-label': 'Nočný režim', onclick: () => { save.settings.night = !save.settings.night; persist(); applyTheme(); } }, '◐')));
}

// ------------------------------------------------------------------ menu

function menu() {
  const logo = `<svg viewBox="0 0 120 120" class="logo" aria-hidden="true"><polygon points="60,6 107,33 107,87 60,114 13,87 13,33" class="lh"/><path d="M34 44 h22 a16 16 0 0 1 0 32 h-22 z" class="lg"/><line x1="22" y1="52" x2="34" y2="52" class="lw"/><line x1="22" y1="68" x2="34" y2="68" class="lw"/><line x1="72" y1="60" x2="94" y2="60" class="lw"/><circle cx="94" cy="60" r="4" class="ld"/></svg>`;
  app.replaceChildren(h('main', { class: 'menu' }, h('div', { class: 'card center' },
    h('div', { html: logo }),
    h('h1', {}, 'Logic Path'),
    h('p', { class: 'lead' }, 'Logické systémy FEI STU ako hra: od bitov a pravdivostných tabuliek cez K-mapy a CMOS hradlá až po automaty a počítadlá.'),
    h('button', { class: 'btn big', onclick: () => { if (!save.seen) { save.seen = true; persist(); modal('Vitaj!', HOWTO, [['Poďme na to', mapScreen, 'primary']]); } else mapScreen(); } }, save.xp || Object.keys(save.stars).length ? 'Pokračovať' : 'Štart'),
    h('div', { class: 'menulinks' },
      h('button', { class: 'link', onclick: overviewScreen }, 'Prehľad hexov'),
      h('button', { class: 'link', onclick: () => modal('Ako sa hrá', HOWTO) }, 'Ako sa hrá'),
      h('button', { class: 'link', onclick: credits }, 'Zdroje a licencia'),
      h('button', { class: 'link danger', onclick: () => modal('Vymazať postup?', '<p>Zmažú sa hviezdy, testy aj XP. Nedá sa to vrátiť.</p>', [['Zrušiť'], ['Vymazať', () => { save = { ...defaults(), settings: save.settings }; persist(); menu(); }, 'danger']]) }, 'Vymazať postup')),
    h('p', { class: 'ver' }, '© 2026 Ing. Vratislav Režo, PhD. · podľa zbierky Nagy & Stopjaková (STU 2024)'))));
}

function credits() {
  modal('Zdroje a licencia', `
<p><b>Autor hry: Ing. Vratislav Režo, PhD.</b> — © 2026, všetky autorské práva vyhradené okrem práv udelených licenciou.</p>
<p>Úlohy, postupy a vysvetlivky hlavných hexov sú spracované podľa diela <b>L. Nagy, V. Stopjaková: Logické systémy — Zbierka riešených príkladov</b>, Slovenská technická univerzita v Bratislave, 2024, ISBN 978-80-227-5414-9, licencia <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Zmeny: texty sú skrátené a prepísané, príklady sa generujú náhodne podľa postupov zo zbierky.</p>
<p>Malé hexy sú doplnkové témy nad rámec zbierky.</p>
<p>Hex Výroková logika vychádza z učebného textu <b>P. Kaprálik: Logické systémy</b> a zbierky príkladov k predmetu.</p>
<p>Herná mechanika (hexová mapa, testy, korunky) je inšpirovaná hrou <a href="https://zdenekru.github.io/embedded-path/" target="_blank" rel="noopener">Embedded Path</a>. Autorom kódu aj textov hry je Ing. Vratislav Režo, PhD.; hra je dostupná pod licenciou <a href="https://github.com/VratislavR/logic-path/blob/main/LICENSE" target="_blank" rel="noopener">PolyForm Noncommercial 1.0.0</a> — zadarmo na nekomerčné použitie vrátane výučby.</p>
<p>Hra nie je oficiálnym materiálom FEI STU.</p>`);
}

// ------------------------------------------------------------------ mapa

const R = 56;
const HW = Math.sqrt(3) * R;
const ROW = R * 4.7, SIDE = R * 2.15; // rozostup pásov; vedľajšie hexy sú pod hlavným radom
const pos = (hx) => ({ x: 90 + hx.col * HW * 1.3 + (hx.row === 1 ? HW * 0.65 : 0), y: 110 + hx.row * ROW + (hx.bonus ? SIDE : 0) });
const hexPts = (x, y, r) => [...Array(6)].map((_, i) => { const a = (Math.PI / 3) * i - Math.PI / 2; return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`; }).join(' ');

let selected = null;

function mapScreen() {
  const ps = Object.fromEntries(HEXES.map((x) => [x.id, pos(x)]));
  const xs = Object.values(ps).map((p) => p.x), ys = Object.values(ps).map((p) => p.y);
  const vb = [Math.min(...xs) - 150, Math.min(...ys) - 90, Math.max(...xs) - Math.min(...xs) + 250, Math.max(...ys) - Math.min(...ys) + 170];
  let s = '';
  REALMS.forEach((rl, i) => {
    const row = HEXES.filter((x) => x.realm === rl.id);
    const y = ps[row[0].id].y;
    const x1 = Math.min(...row.map((x) => ps[x.id].x)) - HW * 0.85, x2 = Math.max(...row.map((x) => ps[x.id].x)) + HW * 0.85;
    s += `<rect x="${x1 - 60}" y="${y - R - 16}" width="${x2 - x1 + 70}" height="${SIDE + 1.72 * R + 32}" rx="26" class="band b${i}"/><text x="${x1 - 36}" y="${y + SIDE / 2}" class="bandt" transform="rotate(-90 ${x1 - 36} ${y + SIDE / 2})">${rl.title.split(' ')[0]}</text>`;
  });
  for (const hx of HEXES) for (const r of hx.requires) {
    const a = ps[r], b = ps[hx.id];
    s += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="edge${mastered(hexById(r)) ? ' on' : ''}${hx.bonus ? ' dash' : ''}"/>`;
  }
  for (const hx of HEXES) {
    const { x, y } = ps[hx.id];
    const open = unlocked(hx), done = mastered(hx), crown = crowned(hx);
    const st = done ? 'done' : open ? 'open' : 'locked';
    const r = hx.bonus ? R * 0.72 : R;
    s += `<g class="hex ${st}${selected === hx.id ? ' sel' : ''}" data-id="${hx.id}" tabindex="0" role="button" aria-label="${hx.title}${open ? '' : ' (zamknuté)'}">`;
    s += `<polygon points="${hexPts(x, y, r)}" class="hb"/>`;
    if (open) {
      s += `<text x="${x}" y="${y - r * (hx.bonus ? 0.46 : 0.38)}" class="hc">${hx.code}</text>`;
      const words = hx.title.split(' ');
      const lines = words.length > 1 && hx.title.length > 11 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [hx.title];
      lines.forEach((ln, i) => (s += `<text x="${x}" y="${y + 4 + i * (hx.bonus ? 12 : 15) - (lines.length - 1) * 6}" class="ht${hx.bonus ? ' sm' : ''}">${ln}</text>`));
      const got = hx.challenges.filter((c) => save.stars[c.id] > 0).length;
      s += `<text x="${x}" y="${y + r * (hx.bonus ? 0.72 : 0.62)}" class="hp">${crown ? '👑' : `${got}/${hx.challenges.length}`}</text>`;
      // diamant = test
      const dx = x + r * 0.92, dy = y - r * 0.8;
      s += `<g class="dia${save.quiz[hx.id] ? ' on' : ''}" data-quiz="${hx.id}" role="button" aria-label="Test ${hx.title}"><rect x="${dx - 11}" y="${dy - 11}" width="22" height="22" transform="rotate(45 ${dx} ${dy})"/><text x="${dx}" y="${dy + 4}">${save.quiz[hx.id] ? '✓' : '?'}</text></g>`;
    } else s += `<text x="${x}" y="${y + 9}" class="hq">?</text>`;
    s += '</g>';
  }
  const svg = h('div', { class: 'mapwrap', html: `<svg viewBox="${vb.join(' ')}" class="map" role="group" aria-label="Mapa kapitol">${s}</svg>` });
  const panel = h('aside', { class: 'panel' });
  const choose = (id) => { selected = id; mapScreen(); };
  svg.addEventListener('click', (e) => {
    const q = e.target.closest('[data-quiz]');
    if (q) { quizScreen(hexById(q.dataset.quiz)); return; }
    const g = e.target.closest('.hex');
    if (!g) return;
    const hx = hexById(g.dataset.id);
    if (selected === hx.id && unlocked(hx)) { const next = hx.challenges.find((c) => !(save.stars[c.id] > 0)) || hx.challenges[0]; challengeScreen(hx, next); }
    else choose(hx.id);
  });
  svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList.contains('hex')) choose(e.target.dataset.id); });

  const hx = selected && hexById(selected);
  if (hx) {
    const open = unlocked(hx);
    panel.append(
      h('div', { class: 'phead' }, h('span', { class: 'tag ' + (mastered(hx) ? 'done' : open ? 'open' : '') }, mastered(hx) ? 'ZVLÁDNUTÉ' : open ? 'PRIPRAVENÉ' : 'ZAMKNUTÉ'), h('button', { class: 'icon', 'aria-label': 'Zavrieť', onclick: () => choose(null) }, '✕')),
      h('h2', {}, h('span', { class: 'code' }, hx.code), ' ', hx.title),
      h('p', {}, hx.blurb),
      hx.ch ? h('p', { class: 'muted' }, `Zbierka, kapitola ${hx.ch}`) : h('p', { class: 'muted' }, 'Nepovinná téma'));
    if (!open) panel.append(h('p', { class: 'muted' }, `Otvorí sa po zvládnutí: ${hx.requires.map((r) => hexById(r).title).join(', ')}.`));
    else {
      panel.append(h('button', { class: 'btn ghost info', onclick: () => theory(hx) }, '(i) Teória ku kapitole'),
        h('ul', { class: 'chlist' }, ...hx.challenges.map((c, i) => h('li', {},
          h('span', { class: 'cid' }, `${hx.code}-${i + 1}`), h('span', { class: 'ct' }, c.title),
          h('span', { class: 'stars', 'aria-label': `${save.stars[c.id] || 0} z 3 hviezd` }, starStr(save.stars[c.id] || 0)),
          h('button', { class: 'btn sm', onclick: () => challengeScreen(hx, c) }, save.stars[c.id] ? 'Znova' : 'Hraj')))),
        h('div', { class: 'quizrow' }, h('span', { class: 'dia-i' + (save.quiz[hx.id] ? ' on' : '') }, '◆'), h('span', {}, `Test: ${QUIZ_LEN} otázok bez nápovied`), h('button', { class: 'btn sm', onclick: () => quizScreen(hx) }, save.quiz[hx.id] ? 'Znova' : 'Test')),
        h('p', { class: 'muted small' }, crowned(hx) ? '👑 Korunka získaná!' : '👑 Korunka: všetky výzvy na ★★★ a test.'));
    }
  } else {
    panel.append(h('h2', {}, 'Mapa kapitol'), h('p', {}, 'Klikni na hex. Druhý klik na otvorený hex spustí ďalšiu výzvu. Diamant pri hexe je test. Malé hexy sú nepovinné doplnkové témy.'),
      h('div', { class: 'progress' }, h('b', {}, `${percent()} %`), h('span', {}, ' hotovo'), h('div', { class: 'bar' }, h('i', { style: `width:${percent()}%` }))),
      h('ul', { class: 'legend' }, h('li', {}, h('i', { class: 'lg done' }), 'zvládnuté'), h('li', {}, h('i', { class: 'lg open' }), 'pripravené'), h('li', {}, h('i', { class: 'lg locked' }), 'zamknuté'), h('li', {}, '◆ test'), h('li', {}, '👑 všetko na max')));
  }
  app.replaceChildren(topbar([h('button', { class: 'brand', onclick: menu }, 'Logic Path'), h('span', { class: 'crumb' }, 'Mapa')], [h('button', { class: 'btn sm', onclick: overviewScreen }, 'Prehľad hexov')]), h('main', { class: 'mapscreen' }, svg, panel));
}

// ------------------------------------------------------------------ prehľad všetkých hexov

/** Obsah všetkých hexov vrátane zamknutých. Ukážky nedávajú XP ani hviezdy. */
function overviewScreen() {
  const card = (hx) => h('article', { class: 'ohex' },
    h('h3', {}, h('span', { class: 'code' }, hx.code), ' ', hx.title),
    h('p', { class: 'muted small' }, (hx.bonus ? 'Nepovinný. ' : '') + hx.blurb),
    h('ul', { class: 'olist' }, ...hx.challenges.map((c) => h('li', {}, h('span', {}, c.title), h('button', { class: 'btn sm', 'aria-label': `Ukážka úlohy: ${c.title}`, onclick: () => preview(hx, c) }, 'Ukážka')))),
    h('button', { class: 'btn sm ghost info', onclick: () => theory(hx) }, '(i) Teória'));
  app.replaceChildren(
    topbar([h('button', { class: 'brand', onclick: mapScreen }, '← Mapa'), h('span', { class: 'crumb' }, 'Prehľad hexov')]),
    h('main', { class: 'overview' }, ...REALMS.map((rl) => h('section', {}, h('h2', {}, rl.title), h('p', { class: 'muted' }, rl.blurb),
      h('div', { class: 'ogrid' }, ...HEXES.filter((x) => x.realm === rl.id).sort((a, b) => !!a.bonus - !!b.bonus || a.ch - b.ch).map(card))))));
  scrollTo(0, 0);
}

function preview(hx, ch) {
  const body = h('div', { class: 'preview-task' });
  const fresh = () => {
    const task = ch.gen();
    const box = h('div');
    const sol = h('div', { class: 'explain' });
    const w = renderTask(task, box);
    body.replaceChildren(box, sol, h('div', { class: 'actions' },
      h('button', { class: 'btn ghost', onclick: fresh }, 'Iná úloha'),
      h('button', { class: 'btn primary', onclick: () => { w.reveal(); sol.innerHTML = `<h4>Nápovedy</h4><ol>${task.hints.map((x) => `<li>${x}</li>`).join('')}</ol><h4>Vysvetlenie</h4>${task.explain || ''}`; } }, 'Ukáž riešenie')));
  };
  fresh();
  modal(`${hx.code}: ${ch.title}`, body);
}

// ------------------------------------------------------------------ úloha (spoločné pre výzvu aj test)

function renderTask(task, host) {
  host.replaceChildren();
  host.append(h('div', { class: 'prompt', html: task.prompt }));
  if (task.figure) {
    const fig = h('div', { class: 'figure' });
    if (typeof task.figure === 'string') fig.innerHTML = task.figure;
    else if (task.figure.kmap) fig.append(kmapStatic(task.figure.kmap.vars, task.figure.kmap.values));
    host.append(fig);
  }
  const wEl = h('div', { class: 'widget w-' + task.widget });
  host.append(wEl);
  return WIDGETS[task.widget](wEl, task.data);
}

function challengeScreen(hx, ch) {
  let i = 0, gained = 0, anyHint = false, anyReveal = false;
  const body = h('section', { class: 'task' });
  const fb = h('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
  const hintBox = h('div', { class: 'hints' });
  const dots = h('div', { class: 'dots' });
  const actions = h('div', { class: 'actions' });
  const side = h('div', { class: 'tside' }, hintBox);
  app.replaceChildren(
    topbar([h('button', { class: 'brand', onclick: mapScreen }, '← Mapa'), h('span', { class: 'crumb' }, h('b', {}, `${hx.code}-${hx.challenges.indexOf(ch) + 1}`), ` ${ch.title}`), dots]),
    h('main', { class: 'taskscreen' }, h('div', { class: 'tmain' }, body, fb, actions), side));

  const next = () => {
    if (i >= ch.tasks) return finish();
    const task = ch.gen();
    let hints = 0, revealed = false, solved = false;
    dots.replaceChildren(...Array.from({ length: ch.tasks }, (_, k) => h('i', { class: k < i ? 'done' : k === i ? 'cur' : '' })));
    const w = renderTask(task, body);
    fb.className = 'feedback';
    fb.replaceChildren();
    hintBox.replaceChildren(h('h3', {}, '💡 Nápovedy'), h('p', { class: 'muted small' }, 'Zatiaľ žiadna. Každá stojí 3 XP.'));
    const hintBtn = h('button', { class: 'btn ghost', onclick: () => {
      if (hints >= task.hints.length) return;
      if (hints === 0) hintBox.querySelector('p')?.remove();
      hintBox.append(h('div', { class: 'hint', html: `<b>${hints + 1}.</b> ${task.hints[hints]}` }));
      hints++; anyHint = true; beep('hint');
      hintBtn.textContent = hints < task.hints.length ? `💡 Nápoveda (${task.hints.length - hints})` : '💡 Nápovedy minuté';
      hintBtn.disabled = hints >= task.hints.length;
      hintBox.lastChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } }, `💡 Nápoveda (${task.hints.length})`);
    const checkBtn = h('button', { class: 'btn primary', onclick: () => check() }, 'Skontrolovať');
    const revealBtn = h('button', { class: 'btn ghost', onclick: () => { w.reveal(); revealed = true; anyReveal = true; check(true); } }, 'Ukáž riešenie');
    actions.replaceChildren(h('button', { class: 'btn ghost info', title: 'Teória', onclick: () => theory(hx) }, '(i)'), hintBtn, revealBtn, checkBtn);
    const check = (fromReveal) => {
      if (solved) return;
      const r = w.check();
      if (!r.ok) {
        fb.className = 'feedback bad';
        fb.innerHTML = r.msg;
        beep('bad');
        return;
      }
      solved = true;
      const xp = revealed ? 0 : Math.max(2, 10 - 3 * hints);
      gained += xp;
      save.xp += xp;
      persist();
      fb.className = 'feedback good';
      fb.innerHTML = `<b>${fromReveal ? 'Toto je riešenie.' : r.msg}</b> ${xp ? `+${xp} XP` : ''}<div class="explain"><h4>Vysvetlenie</h4>${task.explain || ''}</div>`;
      beep(fromReveal ? 'hint' : 'ok');
      i++;
      actions.replaceChildren(h('button', { class: 'btn ghost info', onclick: () => theory(hx) }, '(i)'), h('button', { class: 'btn primary', onclick: next }, i >= ch.tasks ? 'Dokončiť' : 'Ďalšia úloha →'));
      actions.lastChild.focus();
    };
    onEnter = () => (solved ? next() : check());
  };
  let onEnter = () => {};
  body.addEventListener('submit-task', () => onEnter());

  const finish = () => {
    const stars = anyReveal ? 1 : anyHint ? 2 : 3;
    const wasMastered = mastered(hx);
    const opened = HEXES.filter((x) => !unlocked(x));
    save.stars[ch.id] = Math.max(save.stars[ch.id] || 0, stars);
    persist();
    beep('done');
    const newly = opened.filter((x) => unlocked(x));
    const nextCh = hx.challenges.find((c) => !(save.stars[c.id] > 0));
    let msg = `<p class="bigstars">${starStr(stars)}</p><p>+${gained} XP · spolu ${save.xp} XP (${rank()})</p>`;
    if (stars < 3) msg += `<p class="muted">${stars === 2 ? 'Bez nápovied by boli ★★★.' : 'Pri odhalenom riešení je ★. Skús výzvu znova sám.'}</p>`;
    if (!wasMastered && mastered(hx)) msg += `<p><b>Hex ${hx.title} je zvládnutý!</b>${newly.length ? ` Otvára sa: ${newly.map((x) => x.title).join(', ')}.` : ''}</p>`;
    modal('Výzva splnená', msg, [
      ['Mapa', mapScreen],
      nextCh ? ['Ďalšia výzva', () => challengeScreen(hx, nextCh), 'primary'] : ['Test ◆', () => quizScreen(hx), 'primary'],
    ]);
  };
  next();
}

// ------------------------------------------------------------------ test (diamant)

function quizScreen(hx) {
  if (!unlocked(hx)) return;
  let i = 0, right = 0;
  const body = h('section', { class: 'task' });
  const fb = h('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
  const actions = h('div', { class: 'actions' });
  const dots = h('div', { class: 'dots' });
  app.replaceChildren(
    topbar([h('button', { class: 'brand', onclick: mapScreen }, '← Mapa'), h('span', { class: 'crumb' }, h('b', {}, '◆ Test'), ` ${hx.title}`), dots]),
    h('main', { class: 'taskscreen' }, h('div', { class: 'tmain' }, body, fb, actions), h('div', { class: 'tside' }, h('h3', {}, '◆ Test'), h('p', { class: 'muted small' }, `${QUIZ_LEN} otázok, jeden pokus na každú, bez nápovied. Na diamant musia byť všetky správne.`))));
  const marks = [];
  const next = () => {
    if (i >= QUIZ_LEN) return finish();
    dots.replaceChildren(...Array.from({ length: QUIZ_LEN }, (_, k) => h('i', { class: k < i ? (marks[k] ? 'done' : 'miss') : k === i ? 'cur' : '' })));
    const task = hx.quiz();
    const w = renderTask(task, body);
    fb.className = 'feedback';
    fb.replaceChildren();
    let answered = false;
    const go = () => {
      if (answered) return next();
      const r = w.check();
      if (!r.ok && /Vyplň|Vyber|prázdn|Klikni|Nastav/.test(r.msg)) { fb.className = 'feedback'; fb.innerHTML = r.msg; return; }
      answered = true;
      marks[i] = r.ok;
      if (r.ok) right++;
      else w.reveal();
      beep(r.ok ? 'ok' : 'bad');
      fb.className = 'feedback ' + (r.ok ? 'good' : 'bad');
      fb.innerHTML = `<b>${r.ok ? 'Správne!' : 'Nesprávne.'}</b>${r.ok ? '' : ' Správna odpoveď je vyplnená.'}<div class="explain">${task.explain || ''}</div>`;
      i++;
      btn.textContent = i >= QUIZ_LEN ? 'Výsledok' : 'Ďalšia otázka →';
      btn.focus();
    };
    const btn = h('button', { class: 'btn primary', onclick: go }, 'Odpovedať');
    actions.replaceChildren(btn);
    onEnter = go;
  };
  let onEnter = () => {};
  body.addEventListener('submit-task', () => onEnter());
  const finish = () => {
    const pass = right === QUIZ_LEN;
    if (pass) { save.quiz[hx.id] = true; save.xp += 15; persist(); beep('done'); }
    modal(pass ? 'Diamant získaný! ◆' : 'Test nevyšiel', `<p class="bigstars">${right} / ${QUIZ_LEN}</p><p>${pass ? '+15 XP' : 'Na diamant treba všetky odpovede správne. Pozri si teóriu (i) a skús to znova — otázky budú iné.'}</p>`, [
      ['Mapa', mapScreen], [pass ? 'Hotovo' : 'Skúsiť znova', pass ? mapScreen : () => quizScreen(hx), 'primary']]);
  };
  next();
}

menu();
