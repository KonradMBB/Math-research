// Intro animation: a cylinder rolls along the number line and doubles its size at 2, 4, 8, …
// The cylinder is drawn at a fixed size; at each doubling the number line shrinks by half instead.
// Its circumference is 1 on [0, 2] and 2^k on [2^k, 2^(k+1)], so it makes one turn per octave and
// 0, 1, 2, 4, 8, 16, 32 are all printed by the same point of the rim. Every integer n is printed at
// the angle φ₂(n) of the binary clock.
import { makeCanvas, plate, label, COL, TAU, dot } from '../draw.js?v=20261210b';
import { el, button, slider, onVisible } from '../ui.js?v=20261210b';
import * as M from '../collatz.js?v=20261210b';

const TMAX = 6; // turns: x runs 0 … 32
const SHRINK_MS = 900;
/** Position x on the number line after T turns. */
export function xOfTurns(T) {
  if (T <= 1) return T;
  const k = Math.floor(T - 1), f = T - 1 - k;
  return 2 ** k * (1 + f);
}
/** Turns after rolling to x (inverse of xOfTurns). */
export function turnsOfX(x) {
  if (x <= 1) return x;
  const k = Math.floor(Math.log2(x) + 1e-12);
  return 1 + k + (x - 2 ** k) / 2 ** k;
}
/** Circumference of the cylinder at x. */
const circ = (x) => (x < 2 ? 1 : 2 ** Math.floor(Math.log2(x) + 1e-12));

export function initRoll(host) {
  let T = 0, raf = 0, last = 0, zoom = 1, shrink = null; // zoom > 1 while the line is shrinking
  const sl = slider('turns', 0, TMAX * 1000, 0, (v) => { stop(); shrink = null; zoom = 1; T = v / 1000; st.draw(); });
  const play = button('▶ Roll', () => (raf ? stop() : start()), 'primary');
  const again = button('↺ Restart', () => { T = 0; sl.set(0); start(); });
  const stage = el('div', { class: 'stage' });
  const read = el('div', { class: 'readout' });
  host.append(el('div', { class: 'controls' }, play, again, sl), stage, read);
  const st = makeCanvas(stage, { aspect: (w) => (w < 560 ? 0.9 : 0.42), maxH: 440, minH: 240, label: 'A cylinder rolling along the number line, doubling its size at every power of 2' });

  function stop() { cancelAnimationFrame(raf); raf = 0; play.textContent = '▶ Roll'; }
  function start() {
    if (T >= TMAX) { T = 0; }
    play.textContent = '❚❚ Pause'; last = 0;
    const tick = (t) => {
      if (shrink) {
        // the cylinder stands still while the line shrinks to half its scale
        const p = Math.min(1, (t - shrink) / SHRINK_MS), e = p * p * (3 - 2 * p);
        zoom = 2 ** (1 - e);
        if (p >= 1) { shrink = null; zoom = 1; }
      } else if (last) {
        const next = Math.min(TMAX, T + (t - last) / 1000 * 0.22);
        const k = Math.floor(next + 1e-9);
        if (k > Math.floor(T + 1e-9) && k >= 2 && k < TMAX) { T = k; shrink = t; zoom = 2; } else T = next;
      }
      last = t; sl.set(Math.round(T * 1000)); st.draw();
      if (T >= TMAX) { stop(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  st.draw = () => {
    const { ctx, w, h } = st; if (!w) return;
    plate(ctx, w, h);
    const x = xOfTurns(T);
    sl.querySelector('output').textContent = T.toFixed(2);
    const R = Math.min(h * 0.3, w < 560 ? w * 0.22 : w * 0.13); // fixed size
    const scale = (TAU * R) / circ(x) * zoom;                    // pixels per unit: halves at every doubling
    const gy = h * 0.8, cx = w * 0.42, cy = gy - R;
    const X = (u) => cx + (u - x) * scale;
    // number line
    ctx.strokeStyle = COL.scribeDim; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    const uMax = x + (w - cx) / scale, uMin = Math.max(0, x - cx / scale);
    const step = scale > 26 ? 1 : scale > 6 ? 2 : scale > 1.6 ? 8 : 32;
    for (let u = Math.ceil(uMin); u <= uMax; u++) {
      const p = u > 0 && (u & (u - 1)) === 0, passed = u <= x + 1e-9;
      if (!p && u % step && u !== 0) continue;
      const px = X(u);
      ctx.strokeStyle = p || u === 0 ? COL.amber : COL.scribeDim;
      ctx.beginPath(); ctx.moveTo(px, gy - (p ? 7 : 4)); ctx.lineTo(px, gy + (p ? 7 : 4)); ctx.stroke();
      label(ctx, String(u), px, gy + 20, { size: p || u === 0 ? 12 : 10, align: 'center', color: p || u === 0 ? COL.amber : passed ? COL.scribe : COL.scribeDim, weight: p ? 600 : 400 });
    }
    // cylinder (side view)
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fillStyle = COL.plateDeep; ctx.fill();
    ctx.strokeStyle = COL.scribe; ctx.lineWidth = 1.5; ctx.stroke();
    const rim = (turn, rr = R) => { const a = (T - turn) * TAU; return [cx - rr * Math.sin(a), cy + rr * Math.cos(a)]; };
    // spokes
    ctx.strokeStyle = COL.scribeFaint; ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) { const [px, py] = rim(i / 8); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke(); }
    // stamps: every integer n ≤ x was printed by the rim point at angle φ₂(n)
    const N = Math.floor(x + 1e-9);
    for (let n = N; n >= 1; n--) {
      const turn = turnsOfX(n), [px, py] = rim(turn);
      const odd = n % 2 === 1;
      if (!odd) continue; // even n prints on the same spot as n/2
      dot(ctx, px, py, n === 1 ? 5 : Math.max(2.2, 4.2 - Math.log2(n) * 0.5), n === 1 ? COL.red : COL.sky, null);
      if (n < 16 && R > 50) { const [lx, ly] = rim(turn, R * 0.8); label(ctx, String(n), lx, ly, { size: 10, align: 'center', base: 'middle', color: COL.scribe }); }
    }
    // the point that prints 0, 1, 2, 4, 8, …
    const [mx, my] = rim(0); dot(ctx, mx, my, 5.5, COL.red, COL.scribe);
    // readout
    const k = x < 2 ? 0 : Math.floor(Math.log2(x) + 1e-12);
    const near = Math.round(x), onInt = Math.abs(x - near) < 0.004 && near >= 1;
    const ph = onInt ? M.phi2Exact(near) : null;
    read.innerHTML = `<p>x = <b>${x.toFixed(2)}</b> · circumference ${circ(x)} · turns ${T.toFixed(2)}${onInt ? ` · <b>${near}</b> is printed at ${ph.num === 0n ? '0, by the red point, like every power of 2' : `${ph.num}/${ph.den} of a turn = φ₂(${near})`}` : ''}</p>`;
  };

  onVisible(host, () => start());
}
