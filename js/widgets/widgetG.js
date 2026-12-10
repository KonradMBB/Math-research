// Widget G: cycles of x → y·x ± z as star polygons on the binary clock, and a survey over many maps.
import * as M from '../collatz.js';
import { makeCanvas, plate, dial, at, label, frame, dot, COL, dyadicGrid, NARROW } from '../draw.js';
import { el, nField, select, button } from '../ui.js';

const gcdB = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
const frE = (f) => { if (f.num === 0n) return '0'; const g = gcdB(f.num, f.den); return `${f.num / g}/${f.den / g}`; };
const SIGN = (sz) => (sz < 0 ? '−' : '+');

/** C = Σ log2(1 + sz/(y·x)) over the cycle; W = s·{log2 y} + C exactly. */
export const cycleC = (cycle, y, sz) => cycle.reduce((u, x) => u + Math.log2(1 + sz / (y * x)), 0);

export function initG(host) {
  let y = 3, z = 1, sign = -1, limit = 2001, cycles = [], pick = 0;
  const fy = nField('y =', y, (v) => { y = Number(v); find(); }, { max: 99 });
  const fs = select('sign', [['+', '+'], ['-', '−']], '-', (v) => { sign = v === '+' ? 1 : -1; find(); });
  const fz = nField('z =', z, (v) => { z = Number(v); find(); }, { max: 9999 });
  const fl = nField('odd starts up to', limit, (v) => { limit = Number(v); find(); }, { max: 20001 });
  const cs = el('select', {});
  cs.addEventListener('change', () => { pick = +cs.value; show(); });
  const csWrap = el('label', { class: 'field' }, el('span', {}, 'cycle'), cs);
  const stage = el('div', { class: 'stage' });
  const read = el('div', { class: 'readout' });
  host.append(el('div', { class: 'controls' }, fy, fs, fz, fl, csWrap), stage, read);
  const st = makeCanvas(stage, { aspect: (w) => (w < NARROW ? 1.9 : 0.5), maxH: (w) => (w < NARROW ? 980 : 460), minH: 260, label: 'A cycle as a star polygon on the dial, and its points on the jump against phase plot' });
  let cur = null;

  function find() {
    cycles = M.findCycles(y, sign * z, limit).filter((c) => c.primitive);
    cs.innerHTML = '';
    cycles.forEach((c, i) => {
      const info = M.cycleStar(c.cycle, y, sign * z);
      cs.append(el('option', { value: i }, `from ${c.cycle[0]} · ${info.s} odd · ${info.star ? 'star' : 'not a star'}`));
    });
    // default: the longest star, else the longest cycle
    let best = 0;
    cycles.forEach((c, i) => { const a = M.cycleStar(c.cycle, y, sign * z), b = M.cycleStar(cycles[best].cycle, y, sign * z); if ((a.star && !b.star) || (a.star === b.star && a.s > b.s)) best = i; });
    pick = cycles.length ? best : 0; cs.value = pick;
    show();
  }

  function show() {
    const sz = sign * z, map = `${y}x ${SIGN(sz)} ${z}`;
    if (!cycles.length) { cur = null; read.innerHTML = `<p>No cycle of ${map} found from odd starts ≤ ${limit} (orbits are cut above 2<sup>50</sup> or after 2000 steps).</p>`; st.draw(); return; }
    const c = cycles[pick].cycle, info = M.cycleStar(c, y, sign * z);
    cur = { c, info };
    const C = cycleC(c, y, sz), fl = Math.log2(y) - Math.floor(Math.log2(y));
    const rows = c.map((x, i) => {
      const j = M.phaseJumpExact(BigInt(x), y, sz);
      return `<tr><td>${x}</td><td>${x.toString(2)}</td><td>${frE(j.from)}</td><td>${frE(j)}</td><td>${info.rank[i]}</td></tr>`;
    }).join('');
    const verdict = info.s < 4
      ? `with ${info.s} point${info.s > 1 ? 's' : ''} every cycle is a star, so this says nothing`
      : info.star ? `<b>regular star {${info.s}/${info.p}}</b>: every step moves ${info.p} places in the order around the dial`
        : `<b>not a star</b>: steps in the order around the dial are ${info.steps.join(', ')} places`;
    read.innerHTML =
      `<p><b>${map}, cycle from ${c[0]}</b>: s = ${info.s} odd numbers, W = ${info.W} turns, W/s = ${(info.W / info.s).toFixed(4)}; ${verdict}.${info.Wfwd !== info.W ? ` (The forward jumps add up to only ${info.Wfwd}: some step here is a whole turn or more, which the dial cannot show.)` : ''}</p>
       <p class="check">✓ W = s·{log₂${y}} + C: ${info.s}·${fl.toFixed(4)} + (${C.toFixed(4)}) = ${(info.s * fl + C).toFixed(6)}, where C = Σ log₂(1 ${SIGN(sz)} ${z}/(${y}x)) over the cycle.</p>
       <div class="jumplist"><table><thead><tr><th>x</th><th>binary</th><th>phase φ</th><th>jump</th><th>place on dial</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    st.draw();
  }

  st.draw = () => {
    const { ctx, w, h } = st; if (!w) return;
    plate(ctx, w, h);
    if (!cur) return;
    const { c, info } = cur, narrow = w < NARROW, sz = sign * z;
    const r = narrow ? Math.min(w * 0.33, h * 0.19) : Math.min(w * 0.16, h * 0.34);
    const cx = narrow ? w / 2 : w * 0.22, cy = narrow ? r * 1.35 : h * 0.5;
    dial(ctx, cx, cy, r, { grid: dyadicGrid(4) });
    // star polygon: chords between consecutive cycle points
    ctx.save(); ctx.strokeStyle = COL.amber; ctx.lineWidth = Math.max(1.5, r / 90); ctx.lineJoin = 'round';
    ctx.beginPath();
    info.phases.forEach((p, i) => { const [px, py] = at(cx, cy, r, p); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
    ctx.closePath(); ctx.stroke(); ctx.restore();
    const lab = c.length <= 24;
    info.phases.forEach((p, i) => {
      const [px, py] = at(cx, cy, r, p); dot(ctx, px, py, Math.max(3.5, r * 0.03), i ? COL.red : COL.sky, COL.scribe);
      if (lab) { const [lx, ly] = at(cx, cy, r * 1.22, p); label(ctx, String(c[i]), lx, ly, { size: 10, align: 'center', base: 'middle', color: COL.scribe }); }
    });
    label(ctx, info.star && info.s > 3 ? `{${info.s}/${info.p}}` : `${info.s} odd`, cx, cy, { size: 13, weight: 600, align: 'center', base: 'middle' });
    // right: jump against phase with the lines of widget F and the cycle as a closed path
    const gx = narrow ? 44 : w * 0.47, gy = narrow ? cy + r * 1.35 + 30 : 30;
    const gw = narrow ? w - 58 : w - gx - 16, gh = narrow ? h - gy - 40 : h - 70;
    const { X, Y } = frame(ctx, gx, gy, gw, gh, { xmin: 0, xmax: 1, ymin: 0, ymax: 1, xlab: 'phase φ of x' });
    label(ctx, `jump of ${y}x ${SIGN(sz)} ${z} (turns)`, gx, gy - 10, { size: 11 });
    ctx.save(); ctx.beginPath(); ctx.rect(gx, gy, gw, gh); ctx.clip();
    ctx.strokeStyle = COL.scribeDim; ctx.lineWidth = 1.2; ctx.setLineDash([5, 4]);
    for (const p of M.jumpLines(y)) { const s = y / 2 ** p.j - 1, f = (a) => s * (1 + a) + p.c; ctx.beginPath(); ctx.moveTo(X(p.a0), Y(f(p.a0))); ctx.lineTo(X(p.a1), Y(f(p.a1))); ctx.stroke(); }
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,195,90,0.6)'; ctx.lineWidth = 1; ctx.beginPath();
    info.phases.forEach((p, i) => { const px = X(p), py = Y(info.jumps[i]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
    ctx.closePath(); ctx.stroke();
    // the mean jump W/s
    ctx.strokeStyle = COL.sky; ctx.beginPath(); ctx.moveTo(gx, Y(info.Wfwd / info.s)); ctx.lineTo(gx + gw, Y(info.Wfwd / info.s)); ctx.stroke();
    ctx.restore();
    label(ctx, `mean jump = ${info.Wfwd}/${info.s}`, gx + gw - 4, Y(info.Wfwd / info.s) - 5, { size: 10, align: 'right', color: COL.sky });
    info.phases.forEach((p, i) => {
      dot(ctx, X(p), Y(info.jumps[i]), 4, i ? COL.red : COL.sky, COL.scribe);
      if (lab) label(ctx, String(c[i]), X(p) + 6, Y(info.jumps[i]) + 12, { size: 10, color: COL.scribe });
    });
  };

  find();
}

/** Survey: all primitive cycles of y·x ± z for y = 3, 5, 7, odd z ≤ zmax, both signs. */
export function survey(zmax = 99, limit = 2001) {
  const out = [];
  for (const y of [3, 5, 7]) for (let z = 1; z <= zmax; z += 2) for (const sg of [1, -1]) {
    for (const { cycle, primitive } of M.findCycles(y, sg * z, limit)) {
      if (!primitive) continue;
      const c = M.cycleStar(cycle, y, sg * z);
      out.push({ y, sz: sg * z, min: cycle[0], s: c.s, W: c.W, star: c.star, steps: c.steps, C: cycleC(cycle, y, sg * z) });
    }
  }
  return out;
}

export function initSurvey(host) {
  const read = el('div', { class: 'readout' });
  const btn = button('▶ Run the survey (about 1 s)', () => { btn.disabled = true; setTimeout(() => { run(); btn.disabled = false; }, 30); }, 'primary');
  host.append(el('div', { class: 'controls' }, btn), read);
  function run() {
    const all = survey();
    const big = all.filter((r) => r.s >= 4);
    const byS = new Map();
    for (const r of big) { const b = byS.get(r.s) || [0, 0]; b[0]++; if (r.star) b[1]++; byS.set(r.s, b); }
    const sRows = [...byS].sort((a, b) => a[0] - b[0]).slice(0, 14).map(([s, [n, k]]) => `<tr><td>${s}</td><td>${n}</td><td>${k}</td><td>${(100 * k / n).toFixed(0)}%</td></tr>`).join('');
    const yRows = [3, 5, 7].map((y) => {
      const fl = Math.log2(y) - Math.floor(Math.log2(y));
      const conv = M.convergents(fl, 7).filter(([p, q]) => q > 1).map(([p, q]) => `${p}/${q}`);
      const fr = new Map();
      for (const r of all.filter((u) => u.y === y && u.s >= 2)) { const g = gcdB(Math.abs(r.W), r.s) || 1, k = `${r.W < 0 ? '−' : ''}${Math.abs(r.W) / g}/${r.s / g}`; fr.set(k, (fr.get(k) || 0) + 1); }
      const top = [...fr].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${conv.includes(k) ? '<b>' + k + '</b>' : k} ×${v}`).join(', ');
      const ys = big.filter((r) => r.y === y);
      return `<tr><td>${y}</td><td>${fl.toFixed(4)}</td><td>${conv.slice(0, 5).join(', ')}</td><td>${top}</td><td>${ys.filter((r) => r.star).length}/${ys.length}</td></tr>`;
    }).join('');
    const near = big.filter((r) => !r.star && r.steps.length === 3 && r.steps[2] - r.steps[0] === 2).length;
    const smallC = big.filter((r) => Math.abs(r.C) < 0.3), bigC = big.filter((r) => Math.abs(r.C) >= 0.3);
    read.innerHTML = `<p><b>${all.length} primitive cycles</b> (y = 3, 5, 7; odd z ≤ 99; both signs; odd starts ≤ 2001). Cycles with 2 or 3 points are always stars, so the counts below use the ${big.length} cycles with s ≥ 4.</p>
      <div class="split"><div class="jumplist"><table><thead><tr><th>s</th><th>cycles</th><th>stars</th><th>share</th></tr></thead><tbody>${sRows}</tbody></table></div>
      <div><p>Stars become rare as cycles get longer. ${near} of the non-stars are <i>near stars</i>: their steps are p−1, p, p+1.</p>
      <p>Small total correction helps but does not decide: |C| &lt; 0.3 gives ${smallC.filter((r) => r.star).length}/${smallC.length} stars, |C| ≥ 0.3 gives ${bigC.filter((r) => r.star).length}/${bigC.length}.</p></div></div>
      <div class="jumplist"><table><thead><tr><th>y</th><th>{log₂y}</th><th>convergents</th><th>most common W/s (bold = convergent)</th><th>stars, s ≥ 4</th></tr></thead><tbody>${yRows}</tbody></table></div>`;
  }
}
