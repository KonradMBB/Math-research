import * as M from '../collatz.js';
import { makeCanvas, plate, label, COL, frame, dot, dyadicGrid, pairLayout, pairAspect, pairMaxH } from '../draw.js';
import { el, nField, slider, animator, short, select } from '../ui.js';
import { trajData, drawTrajDial } from './common.js';

// Gray clock holes: φ_G of all n up to depth 5 is the same dyadic grid, so we reuse it.
export function initC(host) {
  let dB, dG, step;
  const clocks = el('div', { class: 'stage' });
  const read = el('div', { class: 'readout wind' });
  const sl = slider('step', 0, 1, 0, (v) => { step = v; draw(); });
  const anim = animator(sl, (v) => { step = v; draw(); }, { fps: 14 });
  const nf = nField('n =', 27, (v) => { anim.stop(); load(v); });
  host.append(el('div', { class: 'controls' }, nf, sl, anim.btn), clocks, read);
  const cst = makeCanvas(clocks, { aspect: pairAspect, maxH: pairMaxH, minH: 240, label: 'Ordinary and Gray clock, signed jumps' });

  function load(v) {
    dB = trajData(v, M.phi2Exact, 'signed');
    dG = trajData(v, M.phiGExact, 'signed');
    step = dB.jumps.length; sl.setMax(step); sl.set(step);
    draw();
  }
  function draw() {
    const { ctx, w, h } = cst; if (!w || !dB) return;
    plate(ctx, w, h);
    const { r, c } = pairLayout(w, h);
    drawTrajDial(ctx, c[0][0], c[0][1], r, dB, step, { title: 'ordinary φ₂', grid: dyadicGrid(5) });
    drawTrajDial(ctx, c[1][0], c[1][1], r, dG, step, { title: 'Gray φ_G (reversed hands)', grid: dyadicGrid(5), color: COL.amber });
    const Wf = dB.E - dB.O - dB.k;
    const exB = M.windingExact(dB.traj, M.phi2Exact, 'signed'), exG = M.windingExact(dG.traj, M.phiGExact, 'signed');
    read.innerHTML = `<p>n = ${short(dB.n)} · O = ${dB.O} odd steps, E = ${dB.E} even steps, k₂(n) = ${dB.k}</p>
      <p>ordinary, forward jumps: W = ${Wf} <span class="tagi trivial">= E − O − k₂</span></p>
      <p>ordinary, signed jumps: W = ${dB.W} <span class="tagi trivial">= −(O − ${Wf}), every non-wrapping 3x+1 step jumps more than ½</span></p>
      <p>Gray, signed jumps: <b>W_G = ${dG.W}</b> <span class="tagi open">no formula known to me</span></p>
      <p class="check">${exB.ok && exG.ok ? '✓' : '✗'} exact telescoping check on both clocks (BigInt)</p>`;
  }
  cst.draw = draw;
  load(27n);
  initRange(host.parentElement.querySelector('[data-range]') || host);
}

function initRange(host) {
  let from = 1, to = 10000, variant = 'p';
  const f1 = nField('from', from, (v) => { from = Number(v); run(); }, { max: 2000000 });
  const f2 = nField('to', to, (v) => { to = Number(v); run(); }, { max: 2000000 });
  const vs = select('map', [['p', '3x+1'], ['m', '3x−1 (colour = final cycle)']], 'p', (v) => { variant = v; run(); });
  const stats = el('div', { class: 'readout wind' });
  const histHost = el('div', { class: 'stage' });
  const rHost = el('div', { class: 'stage' });
  host.append(el('div', { class: 'controls' }, f1, f2, vs), el('div', { class: 'split' }, histHost, stats), rHost);
  const hst = makeCanvas(histHost, { aspect: 0.6, maxH: 300, minH: 180, label: 'Histogram of the Gray winding number' });
  const rst = makeCanvas(rHost, { aspect: (w) => (w < 560 ? 1.7 : 0.48), maxH: (w) => (w < 560 ? 800 : 420), minH: 240, label: 'R scatter: phase against jump at odd steps, both clocks' });
  let hist = null, scat = null;

  function run() {
    if (to < from) [from, to] = [to, from];
    if (to - from > 199999) { to = from + 199999; f2.set(to); }
    // winding numbers (counting method, exact for these sizes)
    const WG = [], WF = [], Os = [];
    let exactOk = 0, exactN = 0;
    for (let n = from; n <= to; n++) {
      const t = M.trajectoryNum(n);
      let O = 0, E = 0; for (let i = 0; i + 1 < t.length; i++) (t[i] % 2 ? O++ : E++);
      WG.push(M.windingCount(t.map(M.phiGNum), 'signed'));
      WF.push(E - O - M.k2(n)); Os.push(O);
      if (exactN < 2000) {
        exactN++;
        const tb = t.map(BigInt);
        if (M.windingExact(tb, M.phiGExact, 'signed').ok && M.windingExact(tb, M.phi2Exact, 'forward').ok) exactOk++;
      }
    }
    const cnt = new Map(); for (const w of WG) cnt.set(w, (cnt.get(w) || 0) + 1);
    hist = cnt;
    const corr = (a, b) => {
      const n = a.length, ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n;
      let sab = 0, sa = 0, sb = 0;
      for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; }
      return sa && sb ? sab / Math.sqrt(sa * sb) : 0;
    };
    const mean = WG.reduce((s, v) => s + v, 0) / WG.length;
    const zero = cnt.get(0) || 0;
    stats.innerHTML = `<p><b>n = ${from} … ${to}</b> (${WG.length} numbers; winding statistics always use 3x+1, the map selector only changes the R panel)</p>
      <p class="check">✓ telescoping identity, exact BigInt check: ${exactOk}/${exactN} (first ${exactN} n) — expected 100%, it is TRIVIAL</p>
      <p>Gray winding W_G: min ${Math.min(...WG)}, max ${Math.max(...WG)}, mean ${mean.toFixed(3)}, W_G = 0 for ${(100 * zero / WG.length).toFixed(1)}%</p>
      <p>correlation(W_G, W_forward) = ${corr(WG, WF).toFixed(3)} · correlation(W_G, O) = ${corr(WG, Os).toFixed(3)}</p>`;
    // R scatter (odd steps) on a smaller sample
    const pts = { b: [], g: [] };
    const top = Math.min(to, from + 2999);
    for (let n = from; n <= top; n++) {
      let orbit, cyc = 0;
      if (variant === 'p') orbit = M.trajectoryNum(n);
      else { const o = M.orbitMinus(n); orbit = o.orbit; cyc = o.cycleMin; }
      const next = (x) => (variant === 'p' ? 3 * x + 1 : 3 * x - 1);
      for (let i = 0; i < orbit.length; i++) {
        const x = orbit[i];
        if (x % 2 === 0 || (x === 1 && variant === 'p')) continue;
        const y = next(x);
        const a = M.phi2Num(x), b = M.phi2Num(y), ag = M.phiGNum(x), bg = M.phiGNum(y);
        pts.b.push([a, M.jumpFwd(a, b), cyc]);
        pts.g.push([ag, M.jumpSigned(ag, bg), cyc]);
      }
    }
    scat = pts;
    hst.draw(); rst.draw();
  }

  hst.draw = () => {
    const { ctx, w, h } = hst; if (!w || !hist) return;
    plate(ctx, w, h);
    const keys = [...hist.keys()].sort((a, b) => a - b);
    const kmin = keys[0], kmax = keys[keys.length - 1];
    const ymax = Math.max(...hist.values());
    const { X, Y } = frame(ctx, 44, 22, w - 58, h - 54, { xmin: kmin - 0.5, xmax: kmax + 0.5, ymin: 0, ymax, xlab: 'Gray winding number W_G' });
    label(ctx, 'count', 44, 14, { size: 10, color: COL.scribeDim });
    const bw = Math.max(1, (X(1) - X(0)) * 0.8);
    for (const k of keys) {
      ctx.fillStyle = k === 0 ? COL.scribe : COL.amber;
      ctx.fillRect(X(k) - bw / 2, Y(hist.get(k)), bw, Y(0) - Y(hist.get(k)));
    }
  };

  const cycCol = { 0: COL.scribe, 1: COL.sky, 5: COL.amber, 17: COL.red };
  rst.draw = () => {
    const { ctx, w, h } = rst; if (!w || !scat) return;
    plate(ctx, w, h);
    const narrow = w < 560, gap = 44;
    const pw = narrow ? w - gap - 14 : (w - gap * 2 - 20) / 2;
    const ph = narrow ? (h - 120) / 2 : h - 70;
    const panels = [
      { pts: scat.b, x: gap, y: 30, ymin: 0, ymax: 1, title: 'ordinary: (φ₂, forward jump)' },
      { pts: scat.g, x: narrow ? gap : gap * 2 + pw, y: narrow ? 30 + ph + 50 : 30, ymin: -0.5, ymax: 0.5, title: 'Gray: (φ_G, signed jump)' },
    ];
    for (const p of panels) {
      const { X, Y } = frame(ctx, p.x, p.y, pw, ph, { xmin: 0, xmax: 1, ymin: p.ymin, ymax: p.ymax, xlab: 'φ' });
      label(ctx, p.title, p.x, p.y - 10, { size: 11 });
      // guide lines through (1, 0): Δφ = R (1 − φ)
      ctx.save(); ctx.beginPath(); ctx.rect(p.x, p.y, pw, ph); ctx.clip();
      ctx.strokeStyle = COL.scribeFaint; ctx.lineWidth = 1;
      for (const R of [-2, -1, -0.5, -0.25, 0.25, 0.5, 1, 2, 4]) {
        ctx.beginPath(); ctx.moveTo(X(0), Y(R)); ctx.lineTo(X(1), Y(0)); ctx.stroke();
      }
      for (const [a, j, c] of p.pts) { ctx.fillStyle = cycCol[c] || COL.scribe; ctx.globalAlpha = 0.55; ctx.fillRect(X(a) - 1, Y(j) - 1, 2, 2); }
      ctx.restore();
      dot(ctx, X(1), Y(0), 4, COL.red, COL.scribe);
    }
    label(ctx, `${scat.b.length} odd steps · faint lines: constant R through (1, 0)`, gap, h - 8, { size: 10, color: COL.scribeDim });
  };
  run();
}
