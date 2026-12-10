// Widget F: the phase jump of a general map x → y·x ± z on the binary clock.
// Left: one step on the dial (e.g. 3 → 10, from 1/2 to 1/4, jump 3/4).
// Right: the global picture, jump against phase for all odd x up to N, with the predicted lines.
import * as M from '../collatz.js?v=20261210b';
import { makeCanvas, plate, dial, at, label, frame, dot, COL, dyadicGrid, TAU, NARROW } from '../draw.js?v=20261210b';
import { el, nField, select, short } from '../ui.js?v=20261210b';

const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
const fr = (n, d) => { const g = gcd(Math.abs(n), d) || 1; n /= g; d /= g; return d === 1 ? String(n) : `${n}/${d}`; };
const gcdB = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
const frB = (f) => { if (f.num === 0n) return '0'; const g = gcdB(f.num, f.den); return `${f.num / g}/${f.den / g}`; };

/** Text of one line piece: the jump (y/2^j − 1)(1+φ) + c, written with fractions. */
export function lineText(y, p) {
  const P = 2 ** p.j, d = y - P; // slope d/P
  if (d === 0) return `Δφ = ${p.c}`;
  const g = gcd(Math.abs(d), P), n = Math.abs(d) / g, q = P / g;
  const body = `${n === 1 ? '' : n + '·'}(1+φ)${q === 1 ? '' : '/' + q}`;
  if (p.c === 0) return `Δφ = ${d < 0 ? '−' : ''}${body}`;
  return `Δφ = ${p.c} ${d < 0 ? '−' : '+'} ${body}`;
}

/** Integer field that also accepts 0. */
function zField(labelText, value, onChange) {
  const inp = el('input', { type: 'text', inputmode: 'numeric', value: String(value), autocomplete: 'off', spellcheck: 'false' });
  const err = el('span', { class: 'err', 'aria-live': 'polite' });
  const apply = () => {
    const s = inp.value.trim();
    if (!/^\d{1,7}$/.test(s)) { err.textContent = 'integer 0 … 9999999'; return; }
    err.textContent = ''; onChange(Number(s));
  };
  inp.addEventListener('change', apply);
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') apply(); });
  return el('label', { class: 'field' }, el('span', {}, labelText), inp, err);
}

export function initF(host) {
  let y = 3, z = 1, sign = 1, x = 3n, N = 6001;
  const fy = nField('y =', y, (v) => { y = Number(v); run(); }, { max: 9999999 });
  const fs = select('sign', [['+', '+'], ['-', '−']], '+', (v) => { sign = v === '+' ? 1 : -1; run(); });
  const fz = zField('z =', z, (v) => { z = v; run(); });
  const fx = nField('example x =', x, (v) => { x = v; run(); });
  const fn = nField('odd x up to', N, (v) => { N = Number(v); run(); }, { max: 400001 });
  const stage = el('div', { class: 'stage' });
  const read = el('div', { class: 'readout' });
  host.append(el('div', { class: 'controls' }, fy, fs, fz, fx, fn), stage, read);
  const st = makeCanvas(stage, { aspect: (w) => (w < NARROW ? 1.9 : 0.5), maxH: (w) => (w < NARROW ? 980 : 440), minH: 260, label: 'One phase jump on the dial, and the jump against the phase for all odd x' });

  let ex = null, pts = [], lines = [];

  function run() {
    const sz = sign * z;
    ex = M.phaseJumpExact(x, y, sz);
    lines = M.jumpLines(y);
    pts = [];
    let sum = 0, mn = 1, mxv = 0, dev = 0;
    for (let n = 1; n <= N; n += 2) {
      const j = M.phaseJumpNum(n, y, sz);
      if (Number.isNaN(j)) continue;
      const a = M.phi2Num(n);
      pts.push([a, j]);
      sum += j; if (j < mn) mn = j; if (j > mxv) mxv = j;
      let d = Math.abs(j - M.jumpLineAt(y, a)); d = Math.min(d, 1 - d);
      if (n > 1000 && d > dev) dev = d;
    }
    // mean of the lines over φ uniform in [0,1)
    let lineMean = 0;
    for (const p of lines) { const s = y / 2 ** p.j - 1; lineMean += s * ((1 + p.a1) ** 2 - (1 + p.a0) ** 2) / 2 + p.c * (p.a1 - p.a0); }
    const map = `${y}·x ${sign > 0 ? '+' : '−'} ${z}`;
    const exTxt = ex
      ? `<p><b>${short(x)} → ${map} = ${short(ex.t)}</b> · φ(${short(x)}) = ${frB(ex.from)} → φ(${short(ex.t)}) = ${frB(ex.to)} · <b>jump = ${frB(ex)} = ${M.toFloat(ex.num, ex.den).toFixed(4)}</b> of a turn (clockwise)</p>`
      : `<p><b>${short(x)} → ${map} ≤ 0</b>: no phase, pick another x.</p>`;
    const linesTxt = lines.map((p) => `<li>${lineText(y, p)} for φ in [${fmtA(p.a0, y, p.j, 'lo')}, ${fmtA(p.a1, y, p.j, 'hi')})</li>`).join('');
    read.innerHTML = exTxt +
      `<p><b>Global picture</b> (${pts.length} odd x ≤ ${N}): jump min ${mn.toFixed(4)}, max ${mxv.toFixed(4)}, mean ${(sum / Math.max(1, pts.length)).toFixed(4)}; mean of the lines over φ = ${lineMean.toFixed(4)} turn</p>
       <p>Predicted lines (the jump of ${y}·x, without the ${sign > 0 ? '+' : '−'}${z}):</p><ul class="lines">${linesTxt}</ul>
       <p class="check">The ${sign > 0 ? '+' : '−'}${z} moves a point off its line by at most about ${z}/2<sup>k</sup> for x with k+1 binary digits. Largest distance seen for x > 1000: ${dev.toExponential(2)}.</p>`;
    st.draw();
  }

  // breakpoints are rational: 2^j/y − 1, or where the line crosses an integer
  function fmtA(a, yy, j, side) {
    if (a === 0) return '0';
    if (a === 1) return '1';
    for (const jj of [j, j + 1, j - 1]) {
      const P = 2 ** jj;
      if (Math.abs(P / yy - 1 - a) < 1e-12) return fr(P - yy, yy);
    }
    return a.toFixed(4);
  }

  st.draw = () => {
    const { ctx, w, h } = st; if (!w) return;
    plate(ctx, w, h);
    const narrow = w < NARROW;
    // ---- left: the dial ----
    const r = narrow ? Math.min(w * 0.36, h * 0.2) : Math.min(w * 0.17, h * 0.36);
    const cx = narrow ? w / 2 : w * 0.22, cy = narrow ? r * 1.25 : h * 0.47;
    dial(ctx, cx, cy, r, { grid: dyadicGrid(4) });
    label(ctx, ex ? `jump ${frB(ex)}` : 'no step', cx, cy, { size: narrow ? 12 : Math.max(12, Math.round(r * 0.1)), weight: 600, align: 'center', base: 'middle' });
    if (ex) {
      const a = M.toFloat(ex.from.num, ex.from.den), jv = M.toFloat(ex.num, ex.den);
      ctx.save(); ctx.strokeStyle = COL.amber; ctx.lineWidth = Math.max(2, r / 45); ctx.lineCap = 'round';
      const rr = r * 0.8, segs = Math.max(8, Math.ceil(jv * 120));
      ctx.beginPath();
      for (let s = 0; s <= segs; s++) { const [px, py] = at(cx, cy, rr, a + jv * s / segs); s ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke();
      // arrow head
      const e = a + jv, [hx, hy] = at(cx, cy, rr, e), ang = TAU * e; // tangent direction (clockwise)
      const tx = Math.cos(ang), ty = Math.sin(ang), nx = Math.sin(ang), ny = -Math.cos(ang), L = Math.max(7, r * 0.07);
      ctx.fillStyle = COL.amber; ctx.beginPath();
      ctx.moveTo(hx + tx * L * 0.9, hy + ty * L * 0.9);
      ctx.lineTo(hx - nx * L * 0.6 - tx * L * 0.2, hy - ny * L * 0.6 - ty * L * 0.2);
      ctx.lineTo(hx + nx * L * 0.6 - tx * L * 0.2, hy + ny * L * 0.6 - ty * L * 0.2);
      ctx.closePath(); ctx.fill(); ctx.restore();
      const [sx, sy] = at(cx, cy, r, a), [ex2, ey2] = at(cx, cy, r, e);
      dot(ctx, sx, sy, Math.max(4, r * 0.04), COL.sky);
      dot(ctx, ex2, ey2, Math.max(4.5, r * 0.045), COL.red, COL.scribe);
      const lab = (phi, txt, col) => { const [lx, ly] = at(cx, cy, r * 0.58, phi); label(ctx, txt, lx, ly, { size: 11, color: col, align: 'center', base: 'middle' }); };
      lab(a, `${short(x)}: ${frB(ex.from)}`, COL.sky);
      lab(e + (Math.abs(jv) < 0.06 ? 0.08 : 0), `${short(ex.t)}: ${frB(ex.to)}`, COL.red);
    }
    // ---- right: jump against phase ----
    const gx = narrow ? 44 : w * 0.47, gy = narrow ? cy + r * 1.2 + 30 : 30;
    const gw = narrow ? w - 58 : w - gx - 16, gh = narrow ? h - gy - 40 : h - 70;
    const { X, Y } = frame(ctx, gx, gy, gw, gh, { xmin: 0, xmax: 1, ymin: 0, ymax: 1, xlab: 'phase φ of x' });
    label(ctx, `jump of ${y}·x ${sign > 0 ? '+' : '−'} ${z} (turns)`, gx, gy - 10, { size: 11 });
    ctx.save(); ctx.beginPath(); ctx.rect(gx, gy, gw, gh); ctx.clip();
    // grid at 1/2, 1/4, 3/4
    ctx.strokeStyle = COL.scribeFaint; ctx.lineWidth = 1;
    for (const v of [0.25, 0.5, 0.75]) {
      ctx.beginPath(); ctx.moveTo(X(v), gy); ctx.lineTo(X(v), gy + gh); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(gx, Y(v)); ctx.lineTo(gx + gw, Y(v)); ctx.stroke();
    }
    // points
    ctx.fillStyle = 'rgba(255,195,90,0.55)';
    const ps = pts.length > 40000 ? 1.2 : 1.8;
    for (const [a, j] of pts) ctx.fillRect(X(a) - ps / 2, Y(j) - ps / 2, ps, ps);
    // predicted lines
    ctx.strokeStyle = COL.scribe; ctx.lineWidth = 1.2; ctx.setLineDash([5, 4]);
    for (const p of lines) {
      const s = y / 2 ** p.j - 1, f = (a) => s * (1 + a) + p.c;
      ctx.beginPath(); ctx.moveTo(X(p.a0), Y(f(p.a0))); ctx.lineTo(X(p.a1), Y(f(p.a1))); ctx.stroke();
    }
    ctx.setLineDash([]); ctx.restore();
    if (ex) {
      const a = M.toFloat(ex.from.num, ex.from.den), jv = M.toFloat(ex.num, ex.den);
      dot(ctx, X(a), Y(jv), 5, COL.red, COL.scribe);
    }
  };

  run();
}
