import * as M from '../collatz.js?v=20261210b';
import { makeCanvas, plate, dial, at, dot, label, COL, triadicGrid, frame, pairLayout, pairAspect, pairMaxH } from '../draw.js?v=20261210b';
import { el, nField, slider, animator, short, f4 } from '../ui.js?v=20261210b';
import { trajData, drawTrajDial } from './common.js?v=20261210b';

export function initB(host) {
  let d, p3, leads, tor, corr, step, mag = 0;
  const clocks = el('div', { class: 'stage' });
  const torHost = el('div', { class: 'stage' });
  const chartHost = el('div', { class: 'stage' });
  const read = el('div', { class: 'readout wind' });
  const sl = slider('step', 0, 1, 0, (v) => { step = v; drawAll(); });
  const anim = animator(sl, (v) => { step = v; drawAll(); }, { fps: 12 });
  const magS = slider('magnify corrections ×10^', 0, 9, 0, (v) => { mag = v; tst.draw(); });
  const nf = nField('n =', 27, (v) => { anim.stop(); load(v); });
  host.append(el('div', { class: 'controls' }, nf, sl, anim.btn), clocks,
    el('div', { class: 'split' }, torHost, el('div', { class: 'side' }, chartHost, el('div', { class: 'controls' }, magS), read)));

  const cst = makeCanvas(clocks, { aspect: pairAspect, maxH: pairMaxH, minH: 240, label: 'Binary clock and ternary clock side by side' });
  const tst = makeCanvas(torHost, { aspect: 1, maxH: 460, label: 'Torus ({log2 x}, {log3 x}) with the trajectory' });
  const gst = makeCanvas(chartHost, { aspect: 0.62, maxH: 260, minH: 170, label: 'Size of the +1 correction at each odd step' });

  function load(v) {
    d = trajData(v);
    const f3 = d.traj.map(M.phi3Exact);
    p3 = f3.map((f) => M.toFloat(f.num, f.den)); leads = f3.map((f) => f.lead);
    tor = d.traj.map(M.torusPoint);
    corr = d.traj.map((x) => (x & 1n ? M.torusCorrection(x) : null));
    // auto magnification: make the largest correction about 0.06 of the square
    const big = Math.max(...corr.filter(Boolean).map((c) => Math.hypot(c[0], c[1])), 1e-12);
    mag = Math.max(0, Math.min(9, Math.round(Math.log10(0.06 / big))));
    magS.set(mag);
    step = d.jumps.length; sl.setMax(step); sl.set(step);
    drawAll();
  }
  function drawAll() { cst.draw(); tst.draw(); gst.draw(); text(); }

  cst.draw = () => {
    const { ctx, w, h } = cst; if (!w || !d) return;
    plate(ctx, w, h);
    const { r, c } = pairLayout(w, h);
    drawTrajDial(ctx, c[0][0], c[0][1], r, d, step, { title: 'φ₂: blind to ÷2' });
    // ternary clock: outer ring = first digit 1, inner ring = first digit 2
    const [cx, cy] = c[1];
    dial(ctx, cx, cy, r, { grid: triadicGrid(2), title: 'φ₃: nearly blind to 3x+1' });
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2); ctx.strokeStyle = COL.scribeFaint; ctx.stroke();
    const rad = (i) => (leads[i] === 1 ? r : r * 0.78);
    const from = Math.max(0, step - 14);
    ctx.lineWidth = 1.2;
    for (let i = from; i < step; i++) {
      const [x1, y1] = at(cx, cy, rad(i), p3[i]), [x2, y2] = at(cx, cy, rad(i + 1), p3[i + 1]);
      ctx.globalAlpha = 0.25 + 0.75 * (i - from) / 14;
      ctx.strokeStyle = d.traj[i] & 1n ? COL.red : COL.scribe;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const [x, y] = at(cx, cy, rad(step), p3[step]);
    dot(ctx, x, y, Math.max(4.5, r * 0.04), COL.red, COL.scribe);
    label(ctx, 'outer ring: first digit 1 · inner: 2', cx, cy + r * 1.16 + 16, { size: 10, align: 'center', color: COL.scribeDim });
  };

  tst.draw = () => {
    const { ctx, w, h } = tst; if (!w || !d) return;
    plate(ctx, w, h);
    const pad = 34, S = Math.min(w, h) - pad * 1.6;
    const ox = (w - S) / 2 + 8, oy = (h - S) / 2 - 6;
    const { X, Y } = frame(ctx, ox, oy, S, S, { xlab: '{log₂ x}', ylab: '{log₃ x}' });
    ctx.save();
    ctx.beginPath(); ctx.rect(ox, oy, S, S); ctx.clip();
    const seg = (a, b, col, lw, alpha) => {
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.globalAlpha = alpha;
      for (const ex of [-1, 0, 1]) for (const ey of [-1, 0, 1]) {
        ctx.beginPath(); ctx.moveTo(X(a[0] + ex), Y(a[1] + ey)); ctx.lineTo(X(b[0] + ex), Y(b[1] + ey)); ctx.stroke();
      }
    };
    const wrap = (v) => v - Math.round(v);
    for (let i = 0; i < Math.min(step, tor.length - 1); i++) {
      const a = tor[i], b = tor[i + 1];
      const v = [wrap(b[0] - a[0]), wrap(b[1] - a[1])];
      const odd = d.traj[i] & 1n;
      const fade = 0.25 + 0.75 * (i + 1) / Math.max(1, step);
      seg(a, [a[0] + v[0], a[1] + v[1]], odd ? COL.amber : COL.sky, 1, fade * 0.8);
      if (odd) {
        const c = M.torusConst(true), cr = corr[i], m = 10 ** mag;
        const q = [a[0] + c[0], a[1] + c[1]];
        seg(q, [q[0] + cr[0] * m, q[1] + cr[1] * m], COL.red, 2.4, 1);
      }
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i <= step; i++) dot(ctx, X(tor[i][0]), Y(tor[i][1]), i === step ? 5 : 1.6, i === step ? COL.red : COL.scribe, i === step ? COL.scribe : null);
    ctx.restore();
    label(ctx, 'amber: 3x+1 · blue: ÷2 · red: the "+1" correction, magnified', ox, oy - 8, { size: 10, color: COL.scribeDim });
  };

  gst.draw = () => {
    const { ctx, w, h } = gst; if (!w || !d) return;
    plate(ctx, w, h);
    const pts = [];
    corr.forEach((c, i) => { if (c) pts.push([i, Math.log10(c[0])]); });
    if (!pts.length) { label(ctx, 'no odd steps', w / 2, h / 2, { align: 'center' }); return; }
    const ymin = Math.floor(Math.min(...pts.map((p) => p[1]))), ymax = Math.ceil(Math.max(...pts.map((p) => p[1])));
    const { X, Y } = frame(ctx, 46, 22, w - 60, h - 52, { xmin: 0, xmax: d.jumps.length || 1, ymin, ymax: ymax === ymin ? ymin + 1 : ymax, xlab: 'step' });
    label(ctx, 'log₁₀ of correction (log₂ part)', 46, 14, { size: 10, color: COL.scribeDim });
    for (const [i, y] of pts) dot(ctx, X(i), Y(y), i <= step ? 2.6 : 1.6, i <= step ? COL.red : COL.scribeFaint, null);
  };

  function text() {
    let O = 0, E = 0, sum = 0;
    for (let i = 0; i < step; i++) { if (d.traj[i] & 1n) { O++; sum += corr[i][0]; } else E++; }
    const x = d.traj[step];
    const lhs = sum, rhs = M.log2Big(x) - M.log2Big(d.n) - O * Math.log2(3) + E;
    read.innerHTML = `<p>step ${step}: x = ${short(x)} · first ternary digit ${leads[step]} · φ₃ = ${f4(p3[step])}</p>
      <p>Σ corrections so far = ${lhs.toPrecision(10)}</p>
      <p class="check">${Math.abs(lhs - rhs) < 1e-8 ? '✓' : '✗'} = log₂ x − log₂ n − O·log₂3 + E = ${rhs.toPrecision(10)} (O = ${O}, E = ${E})</p>`;
  }
  load(27n);
}
