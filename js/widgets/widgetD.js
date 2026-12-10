import * as M from '../collatz.js?v=20261210b';
import { makeCanvas, plate, dial, at, dot, label, COL } from '../draw.js?v=20261210b';
import { el, nField, slider, animator, button, short, f4 } from '../ui.js?v=20261210b';
import { progressFn } from './common.js?v=20261210b';
import { spiral } from '../draw.js?v=20261210b';

const DIRS = [['cw', 'clockwise'], ['ccw', 'counter-clockwise'], ['alt', 'alternate (flip under odd parent)']];

export function initD(host) {
  let rule = M.PRESETS['2-3-2-3'].map((x) => ({ ...x }));
  let n = 27n, built = 0, buildRaf = 0, step = 0, d = null, holes = [], buildMax = 0;

  const rows = el('div', { class: 'levels' });
  const presetBar = el('div', { class: 'controls' },
    el('span', { class: 'lbl' }, 'presets:'),
    ...Object.keys(M.PRESETS).map((k) => button(k, () => { rule = M.PRESETS[k].map((x) => ({ ...x })); changed(); })),
  );
  const stage = el('div', { class: 'stage' });
  const read = el('div', { class: 'readout wind' });
  const blind = el('div', { class: 'readout wind' });
  const sl = slider('step', 0, 1, 0, (v) => { step = v; render(); });
  const anim = animator(sl, (v) => { step = v; render(); }, { fps: 14 });
  const buildBtn = button('▶ Build points', () => startBuild(), 'primary');
  const nf = nField('n =', 27, (v) => { anim.stop(); n = v; traj(); render(); });
  host.append(
    el('div', { class: 'split' },
      el('div', {}, el('p', { class: 'lbl' }, 'Rule, level by level (the list repeats):'), rows,
        el('div', { class: 'controls' }, button('+ level', () => { if (rule.length < 6) { rule.push({ d: 2, dir: 'cw' }); changed(); } }), button('− level', () => { if (rule.length > 1) { rule.pop(); changed(); } })),
        presetBar, blind),
      el('div', {}, stage, el('div', { class: 'controls' }, buildBtn, nf, sl, anim.btn), read)),
  );
  const st = makeCanvas(stage, { aspect: 1, maxH: 480, label: 'Clock built from your rule' });

  function buildRows() {
    rows.replaceChildren(...rule.map((lv, j) => {
      const ins = el('select', { 'aria-label': `points inserted per arc at level ${j + 1}` },
        [1, 2, 3, 4].map((m) => el('option', { value: m + 1, selected: lv.d === m + 1 }, `${m} → ${m + 1} parts`)));
      ins.addEventListener('change', () => { lv.d = +ins.value; changed(); });
      const dir = el('select', { 'aria-label': `numbering direction at level ${j + 1}` }, DIRS.map(([v, t]) => el('option', { value: v, selected: lv.dir === v }, t)));
      dir.addEventListener('change', () => { lv.dir = dir.value; changed(); });
      return el('div', { class: 'level' }, el('span', { class: 'lvn' }, `L${j + 1}`), ins, dir);
    }));
  }
  function computeHoles() {
    // all numbers up to the end of the first level with at least 48 grid points (max 800 numbers)
    let B = 1n, L = 0;
    while (B < 48n && L < 12) { B *= BigInt(rule[L % rule.length].d); L++; }
    const top = Number(B * BigInt(rule[L % rule.length].d)) - 1;
    buildMax = Math.min(top, 800);
    const seen = new Map();
    holes = [];
    for (let m = 1; m <= buildMax; m++) {
      const f = M.builderExact(m, rule);
      const key = `${f.layer}:${M.toFloat(f.num, f.den)}`;
      if (!seen.has(key)) { seen.set(key, m); holes.push({ m, phi: M.toFloat(f.num, f.den), level: f.level, layer: f.layer }); }
    }
  }
  function traj() {
    const tr = M.trajectory(n);
    const phases = tr.map((x) => M.builder(x, rule));
    const layers = tr.map((x) => M.builderExact(x, rule).layer);
    const jumps = []; for (let i = 0; i + 1 < phases.length; i++) jumps.push(M.jumpFwd(phases[i], phases[i + 1]));
    const cum = [phases[0]]; for (const j of jumps) cum.push(cum.at(-1) + j);
    d = { traj: tr, phases, layers, jumps, cum, mode: 'forward', W: M.windingCount(phases, 'forward') };
    step = jumps.length; sl.setMax(step); sl.set(step);
  }
  function blindness() {
    const out = [];
    for (const m of [2n, 3n, 6n]) {
      let same = 0; const N = 3000;
      for (let k = 1n; k <= BigInt(N); k++) {
        const a = M.builderExact(k, rule), b = M.builderExact(m * k, rule);
        if (a.layer === b.layer && M.fracEq(a, b)) same++;
      }
      out.push(`<p>×${m}: position unchanged for <b>${(100 * same / N).toFixed(1)}%</b> of n ≤ ${N} ${same === N ? '→ this clock is <b>blind</b> to ×' + m : ''}</p>`);
    }
    blind.innerHTML = '<p class="lbl">Which multiplications does this clock not see?</p>' + out.join('');
  }
  function changed() { anim.stop(); cancelAnimationFrame(buildRaf); buildRows(); computeHoles(); traj(); blindness(); built = buildMax; render(); }
  function startBuild() {
    cancelAnimationFrame(buildRaf); anim.stop(); built = 0; let last = 0;
    const cap = Math.min(buildMax, 120);
    const tick = (t) => { if (t - last > 140) { last = t; built++; render(); } if (built < cap) buildRaf = requestAnimationFrame(tick); else { built = buildMax; render(); } };
    buildRaf = requestAnimationFrame(tick);
  }

  function render() {
    const { ctx, w, h } = st; if (!w || !d) return;
    plate(ctx, w, h);
    const r = Math.min(w, h) * 0.37, cx = w / 2, cy = h / 2 - r * 0.03;
    dial(ctx, cx, cy, r, { grid: [] });
    const maxLayer = Math.max(0, ...holes.map((p) => p.layer));
    const rad = (layer) => r * (1 - 0.09 * layer);
    for (let L = 1; L <= maxLayer; L++) { ctx.beginPath(); ctx.arc(cx, cy, rad(L), 0, Math.PI * 2); ctx.strokeStyle = COL.scribeFaint; ctx.stroke(); }
    const building = built < buildMax;
    for (const p of holes) {
      if (p.m > built) continue;
      const [x, y] = at(cx, cy, rad(p.layer), p.phi);
      dot(ctx, x, y, Math.max(1.6, r * 0.045 * Math.pow(0.7, p.level)), COL.hole, COL.scribe);
      if (p.m <= 20) {
        const [lx, ly] = at(cx, cy, rad(p.layer) + r * (0.09 + 0.05 * (p.level % 2)), p.phi);
        label(ctx, String(p.m), lx, ly, { size: 10, align: 'center', base: 'middle', color: p.m === built && building ? COL.amber : COL.scribe });
      }
    }
    if (building) {
      const f = M.builderExact(built, rule), [x, y] = at(cx, cy, rad(f.layer), M.toFloat(f.num, f.den));
      dot(ctx, x, y, 6, 'transparent', COL.amber);
      read.innerHTML = `<p>placing n = ${built} (level ${f.level}, layer ${f.layer})</p>`;
      return;
    }
    spiral(ctx, cx, cy, r * 0.8, r * 0.2, d.phases, d.jumps, step, { progress: progressFn(d), width: 1.4 });
    const i = Math.min(step, d.phases.length - 1);
    const [x, y] = at(cx, cy, rad(d.layers[i]), d.phases[i]);
    dot(ctx, x, y, 5, COL.red, COL.scribe);
    read.innerHTML = `<p>step ${i}/${d.jumps.length}: x = ${short(d.traj[i])}, position ${f4(d.phases[i])}, layer ${d.layers[i]} · forward winding so far ${f4(d.cum[i] - d.cum[0])}</p>`;
  }
  st.draw = render;
  changed();
}
