import * as M from '../collatz.js?v=20261210b';
import { makeCanvas, plate, dial, at, dot, label, COL, dyadicGrid, triadicGrid, pairLayout, pairAspect, pairMaxH } from '../draw.js?v=20261210b';
import { el, nField, button, onVisible, f4 } from '../ui.js?v=20261210b';

/** Points being inserted: n = 1, 2, 3, ... on the binary clock. */
export function initInsertion(host) {
  const stage = el('div', { class: 'stage' });
  const read = el('p', { class: 'readout' });
  let N = 0, raf = 0, last = 0;
  const MAX = 64;
  const play = button('▶ Insert points', () => start(), 'primary');
  host.append(stage, el('div', { class: 'controls' }, play), read);
  const st = makeCanvas(stage, { aspect: (w) => (w < 560 ? 1.15 : 0.62), maxH: 520, label: 'Numbers 1, 2, 3, … placed on the binary clock' });
  function start() { cancelAnimationFrame(raf); N = 0; raf = requestAnimationFrame(tick); }
  function tick(t) { if (t - last > 260) { last = t; N++; render(); } if (N < MAX) raf = requestAnimationFrame(tick); }
  function render() {
    const { ctx, w, h } = st; if (!w) return;
    plate(ctx, w, h);
    const narrow = w < 560;
    const r = narrow ? Math.min(w * 0.36, h * 0.33) : Math.min(h * 0.4, w * 0.3), cx = narrow ? w / 2 : w * 0.36, cy = narrow ? h * 0.42 : h / 2;
    dial(ctx, cx, cy, r, { grid: [] });
    const placed = new Map();
    for (let n = 1; n <= N; n++) {
      const f = M.phi2Exact(n), key = M.toFloat(f.num, f.den);
      if (!placed.has(key)) placed.set(key, { n, level: f.k });
    }
    for (const [phi, p] of placed) {
      const [x, y] = at(cx, cy, r, phi);
      dot(ctx, x, y, Math.max(2, r * 0.05 * Math.pow(0.72, p.level)), COL.hole, COL.scribe);
      if (p.level <= 4) {
        const [lx, ly] = at(cx, cy, r * (1.13 + 0.07 * (p.level % 2)), phi);
        label(ctx, String(p.n), lx, ly, { size: 11, align: 'center', base: 'middle' });
      }
    }
    if (N) {
      const f = M.phi2Exact(N), phi = M.toFloat(f.num, f.den), [x, y] = at(cx, cy, r, phi);
      dot(ctx, x, y, 6, N % 2 ? COL.amber : 'transparent', COL.red);
      const tx = narrow ? 14 : w * 0.7, ty = narrow ? h * 0.84 : h * 0.38;
      label(ctx, `n = ${N}`, tx, ty, { size: 16, weight: 700 });
      label(ctx, N % 2 ? 'odd: a new hole' : `even: lands on ${N / 2 ** Math.log2(N & -N)}`, tx, ty + 22, { size: 12, color: N % 2 ? COL.amber : COL.scribeDim });
      label(ctx, `holes: ${placed.size}`, tx, ty + 44, { size: 12, color: COL.scribeDim });
    }
    read.textContent = N ? `Placed 1…${N}. Odd numbers drill new holes at odd/2^k; even numbers fall into an existing hole.` : 'Press the button to place n = 1, 2, 3, … on the clock.';
  }
  st.draw = render;
  onVisible(host, start);
}

/** The two blind spots: ×2 on the binary clock, ×3 (and almost 3x+1) on the ternary clock. */
export function initBlind(host) {
  let n = 7n;
  const stage = el('div', { class: 'stage' });
  const read = el('p', { class: 'readout' });
  host.append(stage, el('div', { class: 'controls' }, nField('n =', 7, (v) => { n = v; render(); }, { max: '1000000000000' })), read);
  const st = makeCanvas(stage, { aspect: pairAspect, maxH: pairMaxH, minH: 230, label: 'n, 2n, 3n and 3n+1 on the binary and the ternary clock' });
  function marks(ctx, cx, cy, r, pts) {
    pts.forEach(([phi, txt, col], i) => {
      const [x, y] = at(cx, cy, r, phi);
      dot(ctx, x, y, 5 - i * 0.6, col, COL.hole);
      const [lx, ly] = at(cx, cy, r * (0.72 - 0.13 * i), phi);
      label(ctx, txt, lx, ly, { size: 11, color: col, align: 'center', base: 'middle', weight: 600 });
    });
  }
  function render() {
    const { ctx, w, h } = st; if (!w) return;
    plate(ctx, w, h);
    const { r, c } = pairLayout(w, h);
    const [[c1, cy1], [c2, cy2]] = c;
    dial(ctx, c1, cy1, r, { grid: dyadicGrid(4), title: 'binary clock φ₂' });
    dial(ctx, c2, cy2, r, { grid: triadicGrid(2), title: 'ternary clock φ₃' });
    const p2 = (x) => M.phi2(x), p3 = (x) => M.phi3(x);
    marks(ctx, c1, cy1, r, [[p2(n), 'n', COL.amber], [p2(2n * n), '2n', COL.sky], [p2(3n * n + 1n), '3n+1', COL.red]]);
    marks(ctx, c2, cy2, r, [[p3(n), 'n', COL.amber], [p3(3n * n), '3n', COL.sky], [p3(3n * n + 1n), '3n+1', COL.red], [p3(2n * n), '2n', COL.odd]]);
    const k3 = M.k3(n).k;
    read.textContent = `Binary: φ₂(n) = φ₂(2n) = ${f4(p2(n))}, φ₂(3n+1) = ${f4(p2(3n * n + 1n))}. Ternary: φ₃(n) = φ₃(3n) = ${f4(p3(n))}, φ₃(3n+1) = ${f4(p3(3n * n + 1n))} (offset 1/3^${k3 + 1} = ${(1 / 3 ** (k3 + 1)).toExponential(2)}), φ₃(2n) = ${f4(p3(2n * n))}.`;
  }
  st.draw = render;
}
