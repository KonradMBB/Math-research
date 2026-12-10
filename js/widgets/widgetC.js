import * as M from '../collatz.js?v=20261210b';
import { makeCanvas, plate, label, COL, frame, dyadicGrid, pairLayout, pairAspect, pairMaxH } from '../draw.js?v=20261210b';
import { el, nField, slider, animator, short } from '../ui.js?v=20261210b';
import { trajData, drawTrajDial } from './common.js?v=20261210b';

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
  let from = 1, to = 10000;
  const f1 = nField('from', from, (v) => { from = Number(v); run(); }, { max: 2000000 });
  const f2 = nField('to', to, (v) => { to = Number(v); run(); }, { max: 2000000 });
  const stats = el('div', { class: 'readout wind' });
  const histHost = el('div', { class: 'stage' });
  host.append(el('div', { class: 'controls' }, f1, f2), el('div', { class: 'split' }, histHost, stats));
  const hst = makeCanvas(histHost, { aspect: 0.6, maxH: 300, minH: 180, label: 'Histogram of the Gray winding number' });
  let hist = null;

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
    stats.innerHTML = `<p><b>n = ${from} … ${to}</b> (${WG.length} numbers)</p>
      <p class="check">✓ telescoping identity, exact BigInt check: ${exactOk}/${exactN} (first ${exactN} n) — expected 100%, it is TRIVIAL</p>
      <p>Gray winding W_G: min ${Math.min(...WG)}, max ${Math.max(...WG)}, mean ${mean.toFixed(3)}, W_G = 0 for ${(100 * zero / WG.length).toFixed(1)}%</p>
      <p>correlation(W_G, W_forward) = ${corr(WG, WF).toFixed(3)} · correlation(W_G, O) = ${corr(WG, Os).toFixed(3)}</p>`;
    hst.draw();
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

  run();
}
