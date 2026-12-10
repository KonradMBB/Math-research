import * as M from '../collatz.js?v=20261210b';
import { COL, at, dial, dyadicGrid, spiral, dot, plate, label } from '../draw.js?v=20261210b';

/** Trajectory with phases and jumps on a given clock. */
export function trajData(n, phaseExact = M.phi2Exact, mode = 'forward') {
  const traj = M.trajectory(n);
  const phases = traj.map((x) => { const f = phaseExact(x); return M.toFloat(f.num, f.den); });
  const jf = mode === 'forward' ? M.jumpFwd : M.jumpSigned;
  const jumps = [];
  for (let i = 0; i + 1 < phases.length; i++) jumps.push(jf(phases[i], phases[i + 1]));
  const cum = [phases[0]];
  for (const j of jumps) cum.push(cum[cum.length - 1] + j);
  const W = M.windingCount(phases, mode);
  let O = 0, E = 0;
  for (let i = 0; i + 1 < traj.length; i++) (traj[i] & 1n ? O++ : E++);
  return { n: M.big(n), traj, phases, jumps, cum, W, O, E, k: M.k2(n), mode };
}

/** Radius progress of step i: by accumulated turns (forward) or by step index (signed). */
export function progressFn(d) {
  const N = d.jumps.length || 1;
  if (d.mode === 'forward' && d.W > 0) {
    const span = d.cum[d.cum.length - 1] - d.cum[0] || 1;
    return (i) => (d.cum[i] - d.cum[0]) / span;
  }
  return (i) => i / N;
}

/** Draw a full trajectory dial into a canvas state at center/radius, up to step `upto`. */
export function drawTrajDial(ctx, cx, cy, r, d, upto, { grid = dyadicGrid(5), title = '', color = COL.scribe, phaseOverride } = {}) {
  dial(ctx, cx, cy, r, { grid, title });
  const pr = progressFn(d);
  spiral(ctx, cx, cy, r * 0.94, r * 0.22, d.phases, d.jumps, upto, { color, progress: pr, width: Math.max(1.1, r / 160) });
  // start and current points
  const [sx, sy] = at(cx, cy, r, d.phases[0]);
  dot(ctx, sx, sy, Math.max(3, r * 0.025), COL.sky);
  const i = Math.min(upto, d.phases.length - 1);
  const [x, y] = at(cx, cy, r, phaseOverride ?? d.phases[i]);
  dot(ctx, x, y, Math.max(4.5, r * 0.04), COL.red, COL.scribe);
}

export function emptyPlate(st) { plate(st.ctx, st.w, st.h); }
export { label, COL };
