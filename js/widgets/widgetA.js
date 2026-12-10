import * as M from '../collatz.js?v=20261210b';
import { makeCanvas, plate, COL, label, fmt } from '../draw.js?v=20261210b';
import { el, nField, slider, animator, short, f4, button } from '../ui.js?v=20261210b';
import { trajData, drawTrajDial } from './common.js?v=20261210b';

const MAX_ROWS = 800;

export function initA(host) {
  let d = trajData(27n), step = 0;
  const stage = el('div', { class: 'stage' });
  const list = el('div', { class: 'jumplist', tabindex: '0', 'aria-label': 'list of jumps' });
  const wind = el('div', { class: 'wind' });
  const sl = slider('steps', 0, d.jumps.length, d.jumps.length, (v) => { step = v; render(); });
  step = d.jumps.length;
  const anim = animator(sl, (v) => { step = v; render(); }, { fps: 20 });
  const nf = nField('n =', 27, (v) => { anim.stop(); load(v); }, { hint: 'BigInt OK' });
  host.append(
    el('div', { class: 'controls' }, nf, sl, anim.btn),
    el('div', { class: 'split' }, stage, el('div', { class: 'side' }, wind, list)),
  );
  const st = makeCanvas(stage, { aspect: 1, maxH: 480, label: 'Trajectory on the binary clock' });

  function load(v) {
    d = trajData(v); step = d.jumps.length;
    sl.setMax(d.jumps.length); sl.set(step);
    buildList(); exactCheck(); render(); tower.mark(d.n);
  }
  function buildList() {
    const rows = [];
    const N = Math.min(d.jumps.length, MAX_ROWS);
    for (let i = 0; i < N; i++) {
      const odd = d.traj[i] & 1n;
      rows.push(`<tr data-i="${i + 1}" class="${odd ? 'odd' : 'even'}"><td>${i + 1}</td><td>${short(d.traj[i])}</td><td>${odd ? '3x+1' : 'x/2'}</td><td>${f4(d.jumps[i])}</td></tr>`);
    }
    list.innerHTML = `<table><thead><tr><th>#</th><th>from x</th><th>step</th><th>jump</th></tr></thead><tbody>${rows.join('')}</tbody></table>` +
      (d.jumps.length > MAX_ROWS ? `<p class="note">first ${MAX_ROWS} of ${d.jumps.length} steps shown</p>` : '');
  }
  let exact = null;
  function exactCheck() { exact = M.windingExact(d.traj, M.phi2Exact, 'forward'); }
  function render() {
    const { ctx, w, h } = st; if (!w) return;
    plate(ctx, w, h);
    const r = Math.min(w, h) * 0.37;
    drawTrajDial(ctx, w / 2, h / 2 - r * 0.03, r, d, step, { title: `n = ${short(d.n)}` });
    // live counter
    const i = Math.min(step, d.jumps.length);
    let sum = 0; for (let j = 0; j < i; j++) sum += d.jumps[j];
    const done = i === d.jumps.length;
    const k = d.k, E = d.E, O = d.O;
    wind.innerHTML = `
      <p><b>step ${i}/${d.jumps.length}</b> · x = ${short(d.traj[i])}</p>
      <p>φ₀ + Σ jumps so far = ${f4(d.phases[0])} + ${f4(sum)} = <b>${f4(d.phases[0] + sum)}</b></p>
      <p>${done ? `Arrived at 1. Winding number <b>W = ${d.W}</b>.` : 'Not at 1 yet: the total is φ(x) + (wraps so far).'}</p>
      <p class="check">${exact.ok ? '✓' : '✗'} exact check (BigInt, denominator 2^${exact.den.toString(2).length - 1}): φ₀ + Σ jumps = ${exact.ok ? exact.W : 'NOT an integer'}</p>
      <p class="check">${d.W === E - O - k ? '✓' : '✗'} W = E − O − k₂(n) = ${E} − ${O} − ${k} = ${E - O - k}</p>`;
    // highlight row
    const prev = list.querySelector('tr.cur'); if (prev) prev.classList.remove('cur');
    const row = list.querySelector(`tr[data-i="${i}"]`);
    if (row) { row.classList.add('cur'); list.scrollTop = row.offsetTop - list.clientHeight / 2; }
  }
  st.draw = render;

  // ---- parity tower ----
  const tHost = host.parentElement.querySelector('[data-tower]') || host;
  const tower = initTower(tHost, (n) => { anim.stop(); nf.set(n); load(BigInt(n)); });
  buildList(); exactCheck(); render(); tower.mark(d.n);
}

function initTower(host, onPick) {
  let from = 1024, to = 2047, cols = null, cellN = null, maxLen = 0, W = 0, marked = null, x0 = 0, x1 = 1;
  const stage = el('div', { class: 'stage' });
  const read = el('p', { class: 'readout' }, 'Hover or tap a column to read n; tap to load it in the clock above.');
  const f1 = nField('from', from, (v) => { from = Number(v); compute(); }, { max: 10000000 });
  const f2 = nField('to', to, (v) => { to = Number(v); compute(); }, { max: 10000000 });
  const presets = [[1024, 2047], [1, 4095], [65536, 69631]].map(([a, b]) => button(`${a}–${b}`, () => { from = a; to = b; f1.set(a); f2.set(b); compute(); }));
  host.append(el('div', { class: 'controls' }, f1, f2, ...presets), stage, read);
  const st = makeCanvas(stage, { aspect: 0.55, maxH: 520, minH: 220, label: 'Parity tower: x = φ₂ of the start, y = step, light = odd step' });
  const img = document.createElement('canvas');

  function compute() {
    if (to < from) [from, to] = [to, from];
    if (to - from > 16383) { to = from + 16383; f2.set(to); read.textContent = 'Range capped at 16384 numbers.'; }
    const kmax = M.k2(to);
    // zoom the x-axis to the φ₂-range actually covered by [from, to]
    x0 = 1; x1 = 0;
    for (let n = from; n <= to; n++) { const f = M.phi2Num(n); if (f < x0) x0 = f; if (f > x1) x1 = f; }
    x1 = Math.min(1, x1 + 2 ** -kmax);
    W = Math.max(1, Math.min(Math.round((x1 - x0) * 2 ** kmax), 4096));
    read.textContent = (to - from + 1 > W) ? `${to - from + 1} numbers on ${W} pixel columns: where several n share a column, the last one is shown.` : 'Hover or tap a column to read n; tap to load it in the clock above.';
    const trs = [];
    maxLen = 0;
    for (let n = from; n <= to; n++) { const t = M.trajectoryNum(n); trs.push(t); if (t.length > maxLen) maxLen = t.length; }
    img.width = W; img.height = maxLen;
    const ictx = img.getContext('2d');
    const data = ictx.createImageData(W, maxLen);
    const buf = new Uint32Array(data.data.buffer);
    const bg = 0xff6b2a12, ev = 0xffcf663f, od = 0xfff7f2ee; // ABGR little-endian: deep plate, even blue, odd light
    buf.fill(bg);
    cellN = new Array(W).fill(null);
    cols = new Array(W).fill(0);
    trs.forEach((t, idx) => {
      const n = from + idx, x = Math.min(W - 1, Math.floor(((M.phi2Num(n) - x0) / (x1 - x0)) * W));
      cellN[x] = n; cols[x] = t.length - 1;
      for (let s = 0; s < t.length - 1; s++) buf[(maxLen - 1 - s) * W + x] = t[s] % 2 ? od : ev;
    });
    ictx.putImageData(data, 0, 0);
    draw();
  }
  function draw() {
    const { ctx, w, h } = st; if (!w || !cellN) return;
    plate(ctx, w, h);
    const pad = { l: 44, r: 10, t: 12, b: 30 };
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, pad.l, pad.t, pw, ph);
    ctx.strokeStyle = COL.scribeDim; ctx.strokeRect(pad.l + 0.5, pad.t + 0.5, pw, ph);
    label(ctx, fmt(x0), pad.l, h - 10, { size: 10, color: COL.scribeDim });
    label(ctx, 'φ₂(n) →', pad.l + pw / 2, h - 10, { size: 11, align: 'center' });
    label(ctx, fmt(x1), pad.l + pw, h - 10, { size: 10, color: COL.scribeDim, align: 'right' });
    label(ctx, String(maxLen - 1), pad.l - 4, pad.t + 9, { size: 10, color: COL.scribeDim, align: 'right' });
    label(ctx, '0', pad.l - 4, pad.t + ph, { size: 10, color: COL.scribeDim, align: 'right' });
    label(ctx, 'step', pad.l - 4, pad.t + ph / 2, { size: 10, color: COL.scribeDim, align: 'right' });
    if (marked !== null && marked >= from && marked <= to) {
      const x = pad.l + ((M.phi2Num(marked) - x0) / (x1 - x0)) * pw;
      ctx.fillStyle = COL.red; ctx.fillRect(x - 1, pad.t, 2, ph);
    }
    st.geo = { pad, pw, ph };
  }
  st.draw = draw;
  const pick = (e, load) => {
    if (!st.geo) return;
    const rect = st.c.getBoundingClientRect();
    const x = (e.clientX - rect.left - st.geo.pad.l) / st.geo.pw; // fraction of the zoomed axis
    if (x < 0 || x >= 1) return;
    const i = Math.floor(x * W);
    let j = i; while (j > 0 && cellN[j] === null) j--;
    const n = cellN[j];
    if (n === null) return;
    read.textContent = `n = ${n} · φ₂ = ${fmt(M.phi2Num(n))} · ${cols[j]} steps to reach 1`;
    if (load) onPick(n);
  };
  st.c.addEventListener('mousemove', (e) => pick(e, false));
  st.c.addEventListener('click', (e) => pick(e, true));
  compute();
  return { mark(n) { marked = n <= 10000000n ? Number(n) : null; draw(); } };
}
