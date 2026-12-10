// Shared drawing: canvases, the dividing-plate dial, small charts. No math here beyond geometry.

export const COL = {
  plate: '#1c3887',
  plateDeep: '#122a6b',
  scribe: '#e8edf4',
  scribeDim: 'rgba(232,237,244,0.38)',
  scribeFaint: 'rgba(232,237,244,0.14)',
  hole: '#0a1636',
  red: '#ff5a47',
  amber: '#ffc35a',
  sky: '#9cc0ff',
  even: '#3f66cf',
  odd: '#eef2f7',
  text: '#e8edf4',
};
export const TAU = Math.PI * 2;
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace';
export const font = (px, w = 400) => `${w} ${px}px ${MONO}`;

/** Create a canvas inside `host` that keeps a given aspect (h = w * aspect, capped). Calls draw() on resize. */
export function makeCanvas(host, { aspect = 1, maxH = 640, minH = 160, label = '' } = {}) {
  const c = document.createElement('canvas');
  c.setAttribute('role', 'img');
  if (label) c.setAttribute('aria-label', label);
  host.appendChild(c);
  const st = { c, ctx: c.getContext('2d'), w: 0, h: 0, draw: () => {} };
  const fit = () => {
    const w = Math.max(200, host.clientWidth);
    const a = typeof aspect === 'function' ? aspect(w) : aspect;
    const h = Math.max(minH, Math.min(typeof maxH === 'function' ? maxH(w) : maxH, Math.round(w * a)));
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    c.style.width = w + 'px'; c.style.height = h + 'px';
    st.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    st.w = w; st.h = h;
    st.draw();
  };
  st.fit = fit;
  new ResizeObserver(() => { if (Math.abs(host.clientWidth - st.w) > 1) fit(); }).observe(host);
  requestAnimationFrame(fit);
  return st;
}

// seeded random so textures do not flicker between redraws
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }

/** The plate background: blue layout dye with faint lathe rings. */
export function plate(ctx, w, h) {
  ctx.fillStyle = COL.plate;
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(w * 0.3, h * 0.25, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
  g.addColorStop(0, 'rgba(255,255,255,0.05)');
  g.addColorStop(1, 'rgba(0,0,20,0.22)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** Point on the dial: φ = 0 at 12 o'clock, clockwise. */
export const at = (cx, cy, r, phi) => [cx + r * Math.sin(TAU * phi), cy - r * Math.cos(TAU * phi)];

/**
 * Draw a dial (dividing plate).
 * grid: array of {phi, level} holes; level 0 = biggest.
 */
export function dial(ctx, cx, cy, r, { grid = dyadicGrid(5), title = '', ring = true, seed = 7 } = {}) {
  // turned face
  const R = rng(seed);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r * 1.12, 0, TAU); ctx.fillStyle = COL.plateDeep; ctx.fill();
  ctx.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    const rr = r * (0.12 + 0.07 * i + 0.02 * R());
    ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU);
    ctx.strokeStyle = `rgba(232,237,244,${0.025 + 0.03 * R()})`; ctx.stroke();
  }
  if (ring) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU);
    ctx.strokeStyle = COL.scribeDim; ctx.lineWidth = 1.2; ctx.stroke();
  }
  // holes
  for (const p of grid) {
    const [x, y] = at(cx, cy, r, p.phi);
    const hr = Math.max(1.2, r * 0.045 * Math.pow(0.68, p.level));
    ctx.beginPath(); ctx.arc(x, y, hr, 0, TAU);
    ctx.fillStyle = COL.hole; ctx.fill();
    ctx.strokeStyle = 'rgba(232,237,244,0.55)'; ctx.lineWidth = 0.8; ctx.stroke();
  }
  // 12 o'clock index
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 1.11); ctx.lineTo(cx - r * 0.03, cy - r * 1.18); ctx.lineTo(cx + r * 0.03, cy - r * 1.18); ctx.closePath();
  ctx.fillStyle = COL.scribe; ctx.fill();
  if (title) {
    ctx.fillStyle = COL.scribe; ctx.font = font(Math.max(11, Math.round(r * 0.075)), 600);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(title, cx, cy + r * 1.16);
  }
  ctx.restore();
}

/** Two dials side by side, or stacked on narrow screens. */
export const NARROW = 560;
export const pairAspect = (w) => (w < NARROW ? 1.85 : 0.5);
export const pairMaxH = (w) => (w < NARROW ? 900 : 380);
export function pairLayout(w, h) {
  if (w < NARROW) {
    const r = Math.min(w * 0.34, h * 0.18);
    return { r, c: [[w / 2, h * 0.23], [w / 2, h * 0.73]] };
  }
  const r = Math.min(w * 0.19, h * 0.36);
  return { r, c: [[w * 0.27, h * 0.46], [w * 0.73, h * 0.46]] };
}

export function dyadicGrid(depth) {
  const g = [{ phi: 0, level: 0 }];
  for (let j = 1; j <= depth; j++) for (let t = 1; t < 2 ** j; t += 2) g.push({ phi: t / 2 ** j, level: j });
  return g;
}
export function triadicGrid(depth) {
  const g = [{ phi: 0, level: 0 }];
  for (let j = 1; j <= depth; j++) for (let t = 1; t < 3 ** j; t++) if (t % 3) g.push({ phi: t / 3 ** j, level: j });
  return g;
}

/**
 * Draw a trajectory as a spiral groove: each jump is an arc from phase a to a + jump,
 * at a radius that shrinks with progress. jumps are signed turns.
 * progress(i) in [0,1] gives the radius position of step i.
 */
export function spiral(ctx, cx, cy, r0, r1, phases, jumps, upto, { color = COL.scribe, width = 1.6, progress } = {}) {
  ctx.save();
  ctx.lineCap = 'round';
  const n = Math.min(upto, jumps.length);
  for (let i = 0; i < n; i++) {
    const j = jumps[i];
    const pa = progress(i), pb = progress(i + 1);
    const alpha = 0.35 + 0.65 * ((i + 1) / Math.max(1, n));
    ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = width;
    if (Math.abs(j) < 1e-12) {
      // even step: invisible on this clock; draw a short radial notch
      const ra = r0 + (r1 - r0) * pa, rb = r0 + (r1 - r0) * pb;
      const [x1, y1] = at(cx, cy, ra, phases[i]); const [x2, y2] = at(cx, cy, rb, phases[i]);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      continue;
    }
    const segs = Math.max(4, Math.ceil(Math.abs(j) * 90));
    ctx.beginPath();
    for (let s = 0; s <= segs; s++) {
      const f = s / segs;
      const rr = r0 + (r1 - r0) * (pa + (pb - pa) * f);
      const [x, y] = at(cx, cy, rr, phases[i] + j * f);
      s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function dot(ctx, x, y, rad, fill, stroke = COL.hole) {
  ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.lineWidth = 1.5; ctx.strokeStyle = stroke; ctx.stroke(); }
}

export function label(ctx, txt, x, y, { size = 12, color = COL.text, align = 'left', base = 'alphabetic', weight = 400 } = {}) {
  ctx.font = font(size, weight); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base;
  ctx.fillText(txt, x, y);
}

/** Simple framed axes area; returns mapping helpers. */
export function frame(ctx, x, y, w, h, { xmin = 0, xmax = 1, ymin = 0, ymax = 1, xlab = '', ylab = '', ticks = true } = {}) {
  ctx.save();
  ctx.strokeStyle = COL.scribeDim; ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  const X = (v) => x + ((v - xmin) / (xmax - xmin)) * w;
  const Y = (v) => y + h - ((v - ymin) / (ymax - ymin)) * h;
  if (ticks) {
    label(ctx, fmt(xmin), x, y + h + 14, { size: 10, color: COL.scribeDim });
    label(ctx, fmt(xmax), x + w, y + h + 14, { size: 10, color: COL.scribeDim, align: 'right' });
    label(ctx, fmt(ymax), x - 4, y + 9, { size: 10, color: COL.scribeDim, align: 'right' });
    label(ctx, fmt(ymin), x - 4, y + h, { size: 10, color: COL.scribeDim, align: 'right' });
  }
  if (xlab) label(ctx, xlab, x + w / 2, y + h + 14, { size: 11, align: 'center' });
  if (ylab) { ctx.translate(x - 8, y + h / 2); ctx.rotate(-Math.PI / 2); label(ctx, ylab, 0, -4, { size: 11, align: 'center' }); }
  ctx.restore();
  return { X, Y };
}
export const fmt = (v) => (Math.abs(v) >= 1e5 || (Math.abs(v) < 1e-3 && v !== 0) ? v.toExponential(1) : String(+v.toFixed(3)));
