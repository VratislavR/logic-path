/** Statické SVG obrázky do zadaní: hradlová schéma (značky IEC ako v zbierke) a CMOS sieť. Čisté reťazce, bez DOM. */

const ov = (v, neg) => (neg ? `<tspan class="ovt">${v}</tspan>` : v);

/**
 * Dvojúrovňová schéma pre súčet súčinov. lits: [[{v, neg}]] — jeden člen = pole literálov.
 * kind 'andor': AND + OR; 'nand': NAND + NAND (jednopísmenový člen ide do koncového NAND negovaný).
 * Vstupy sú pomenované uzly (moderný spôsob kreslenia, ktorý zbierka spomína pri Obr. 11.9).
 */
export function gateSVG(lits, kind = 'andor') {
  const gx = 74, gw = 44, fx = 196;
  const gh = (k) => Math.max(36, k * 16 + 8);
  let y = 10, s = '';
  const outs = [];
  for (const t of lits) {
    if (t.length === 1) {
      const neg = kind === 'nand' ? !t[0].neg : t[0].neg;
      s += `<text x="${gx + gw - 6}" y="${y + 17}" class="pin" text-anchor="end">${ov(t[0].v, neg)}</text>`;
      outs.push([gx + gw, y + 13]);
      y += 32;
      continue;
    }
    const hh = gh(t.length);
    t.forEach((l, i) => {
      const py = y + ((i + 1) * hh) / (t.length + 1);
      s += `<line x1="${gx - 16}" y1="${py}" x2="${gx}" y2="${py}" class="w"/><text x="${gx - 20}" y="${py + 5}" class="pin" text-anchor="end">${ov(l.v, l.neg)}</text>`;
    });
    s += `<rect x="${gx}" y="${y}" width="${gw}" height="${hh}" class="g"/><text x="${gx + gw / 2}" y="${y + 22}" class="sym">&amp;</text>`;
    if (kind === 'nand') s += `<circle cx="${gx + gw + 5}" cy="${y + hh / 2}" r="5" class="g"/>`;
    outs.push([gx + gw + (kind === 'nand' ? 10 : 0), y + hh / 2]);
    y += hh + 14;
  }
  const H = Math.max(y, 60);
  if (outs.length === 1 && lits[0].length > 1) {
    const [ox, oy] = outs[0];
    s += `<line x1="${ox}" y1="${oy}" x2="${fx + 60}" y2="${oy}" class="w"/><text x="${fx + 66}" y="${oy + 5}" class="pin">f</text>`;
    return `<svg viewBox="0 0 ${fx + 90} ${H}" class="schem" role="img" aria-label="hradlová schéma">${s}</svg>`;
  }
  const fh = gh(outs.length);
  const fy = Math.max(6, H / 2 - fh / 2);
  outs.forEach(([ox, oy], i) => {
    const py = fy + ((i + 1) * fh) / (outs.length + 1);
    const ex = 150 + (i % 3) * 8;
    s += `<polyline points="${ox},${oy} ${ex},${oy} ${ex},${py} ${fx},${py}" class="w"/>`;
  });
  s += `<rect x="${fx}" y="${fy}" width="${gw}" height="${fh}" class="g"/><text x="${fx + gw / 2}" y="${fy + 22}" class="sym">${kind === 'nand' ? '&amp;' : '≥1'}</text>`;
  if (kind === 'nand') s += `<circle cx="${fx + gw + 5}" cy="${fy + fh / 2}" r="5" class="g"/>`;
  const ox = fx + gw + (kind === 'nand' ? 10 : 0);
  s += `<line x1="${ox}" y1="${fy + fh / 2}" x2="${ox + 26}" y2="${fy + fh / 2}" class="w"/><text x="${ox + 30}" y="${fy + fh / 2 + 5}" class="pin">f</text>`;
  return `<svg viewBox="0 0 ${fx + 100} ${Math.max(H, fy + fh + 6)}" class="schem" role="img" aria-label="hradlová schéma">${s}</svg>`;
}

// ------------------------------------------------------------------ CMOS sieť (séria = súčin, paralela = súčet)

function layout(n, pmos) {
  if (n.t === 'var' || n.t === 'not') {
    const v = n.t === 'var' ? n.n : n.a.n;
    return {
      w: 56, h: 46,
      draw: (x, y) => `<line x1="${x + 28}" y1="${y}" x2="${x + 28}" y2="${y + 11}" class="w"/>` +
        `<rect x="${x + 16}" y="${y + 11}" width="24" height="24" rx="3" class="${pmos ? 'pm' : 'nm'}"/>` +
        `<line x1="${x + 28}" y1="${y + 35}" x2="${x + 28}" y2="${y + 46}" class="w"/>` +
        (pmos ? `<circle cx="${x + 11}" cy="${y + 23}" r="4" class="g"/>` : `<line x1="${x + 7}" y1="${y + 23}" x2="${x + 16}" y2="${y + 23}" class="w"/>`) +
        `<text x="${x + 2}" y="${y + 18}" class="pin sm">${v}</text><text x="${x + 28}" y="${y + 28}" class="sym sm">${pmos ? 'P' : 'N'}</text>`,
    };
  }
  const kids = n.a.map((k) => layout(k, pmos));
  if (n.t === 'and') {
    const w = Math.max(...kids.map((k) => k.w));
    return {
      w, h: kids.reduce((s, k) => s + k.h, 0),
      draw: (x, y) => {
        let s = '', yy = y;
        for (const k of kids) { s += k.draw(x + (w - k.w) / 2, yy); yy += k.h; }
        return s;
      },
    };
  }
  const gap = 6;
  const w = kids.reduce((s, k) => s + k.w, 0) + gap * (kids.length - 1);
  const h = Math.max(...kids.map((k) => k.h)) + 16;
  return {
    w, h,
    draw: (x, y) => {
      let s = '', xx = x;
      const cs = [];
      for (const k of kids) {
        const cx = xx + k.w / 2;
        cs.push(cx);
        const ky = y + 8 + (h - 16 - k.h) / 2;
        s += `<line x1="${cx}" y1="${y + 8}" x2="${cx}" y2="${ky}" class="w"/>` + k.draw(xx, ky) + `<line x1="${cx}" y1="${ky + k.h}" x2="${cx}" y2="${y + h - 8}" class="w"/>`;
        xx += k.w + gap;
      }
      s += `<line x1="${cs[0]}" y1="${y + 8}" x2="${cs[cs.length - 1]}" y2="${y + 8}" class="w"/><line x1="${cs[0]}" y1="${y + h - 8}" x2="${cs[cs.length - 1]}" y2="${y + h - 8}" class="w"/>`;
      s += `<line x1="${x + w / 2}" y1="${y}" x2="${x + w / 2}" y2="${y + 8}" class="w"/><line x1="${x + w / 2}" y1="${y + h - 8}" x2="${x + w / 2}" y2="${y + h}" class="w"/>`;
      return s;
    },
  };
}

/** Celé CMOS hradlo: VDD – pull-up (PMOS) – výstup – pull-down (NMOS) – GND. Hocktorá časť môže chýbať (null). */
export function cmosSVG(pu, pd) {
  const P = pu && layout(pu, true);
  const N = pd && layout(pd, false);
  const w = Math.max(P?.w || 56, N?.w || 56) + 80;
  const cx = 40 + Math.max(P?.w || 56, N?.w || 56) / 2;
  let y = 26, s = `<text x="${cx}" y="16" class="sym sm">VDD</text><line x1="${cx - 22}" y1="${y - 4}" x2="${cx + 22}" y2="${y - 4}" class="w"/>`;
  if (P) { s += P.draw(cx - P.w / 2, y); y += P.h; } else { s += `<text x="${cx}" y="${y + 30}" class="sym q">?</text>`; y += 46; }
  s += `<circle cx="${cx}" cy="${y}" r="3" class="dot"/><line x1="${cx}" y1="${y}" x2="${w - 10}" y2="${y}" class="w"/><text x="${w - 12}" y="${y - 6}" class="pin" text-anchor="end">f</text>`;
  if (N) { s += N.draw(cx - N.w / 2, y); y += N.h; } else { s += `<text x="${cx}" y="${y + 30}" class="sym q">?</text>`; y += 46; }
  s += `<line x1="${cx - 22}" y1="${y + 4}" x2="${cx + 22}" y2="${y + 4}" class="w"/><text x="${cx}" y="${y + 22}" class="sym sm">GND</text>`;
  return `<svg viewBox="0 0 ${w} ${y + 30}" class="schem cmos" role="img" aria-label="CMOS hradlo">${s}</svg>`;
}
