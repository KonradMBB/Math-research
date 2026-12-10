// Widget E: the Collatz Sun, and the control test "Is the Sun an artefact?".
import * as M from '../collatz.js?v=20261210b';
import { makeCanvas, plate, dial, at, label, COL, dyadicGrid, TAU } from '../draw.js?v=20261210b';
import { el, button, select, slider } from '../ui.js?v=20261210b';

const Q = 65536; // mu is stored quantised to 1/65536 of a turn
const SIZES = [[30000, '30 k'], [1000000, '1 M'], [5000000, '5 M'], [20000000, '20 M']];
const RAYS_MAX = 30000;

// ---------- colours ----------
function hsl2rgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(255 * f(0)), Math.round(255 * f(8)), Math.round(255 * f(4))];
}
const RAMP = Array.from({ length: 256 }, (_, i) => hsl2rgb(195 - 195 * (i / 255), 0.9, 0.62));
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
const ROUTE_COL = ['#8a97b8', '#ffc35a', '#9cc0ff', '#ff5a47', '#7ee0a1', '#e58cff', '#ffffff'].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const PLAIN = [232, 237, 244], DIM = [120, 135, 170];

// sin/cos lookup for both angle modes
const SIN = { mu: new Float32Array(Q), m: new Float32Array(Q) }, COS = { mu: new Float32Array(Q), m: new Float32Array(Q) };
for (let q = 0; q < Q; q++) {
  const a = { mu: q / Q, m: 2 ** (q / Q) - 1 };
  for (const k of ['mu', 'm']) { SIN[k][q] = Math.sin(TAU * a[k]); COS[k][q] = Math.cos(TAU * a[k]); }
}

/** Range statistics over chunks: s range and the 99.8% quantile of W. */
function stats(chunks) {
  const hist = new Uint32Array(65536);
  let total = 0, smin = 1e9, smax = 0;
  const shist = new Uint32Array(65536);
  for (const c of chunks) for (let j = 0; j < c.W.length; j++) { hist[c.W[j]]++; shist[c.s[j]]++; total++; if (c.s[j] < smin) smin = c.s[j]; if (c.s[j] > smax) smax = c.s[j]; }
  const qnt = (h, p) => { let acc = 0; for (let v = 0; v < h.length; v++) { acc += h[v]; if (acc >= p * total) return v; } return h.length - 1; };
  return { total, smin, smax, wq: qnt(hist, 0.998) + 1, sq: qnt(shist, 0.998), wmin: hist.findIndex((v) => v > 0), wmax: qnt(hist, 1) };
}

/**
 * Draw a sun. chunks: [{mu, W, s, route}], opt: {angle:'mu'|'m', radius:'W'|'L', colour:'s'|'route'|'plain', hiS, rays}.
 */
function drawSun(st, cx, cy, r, chunks, S, opt) {
  const { ctx } = st;
  const sin = SIN[opt.angle], cos = COS[opt.angle];
  const vmax = S.wq;
  const sSpan = Math.max(1, S.sq - S.smin);
  const colOf = (c, j) => {
    if (opt.colour === 'route') return ROUTE_COL[c.route[j]];
    if (opt.colour === 's') {
      if (opt.hiS && c.s[j] !== opt.hiS) return DIM;
      return RAMP[Math.min(255, Math.max(0, Math.round(255 * (c.s[j] - S.smin) / sSpan)))];
    }
    return PLAIN;
  };
  const radOf = (c, j) => (opt.radius === 'W' ? c.W[j] : c.W[j] - c.mu[j] / Q) / vmax;

  if (opt.rays) {
    // group rays by colour into one path each
    const groups = new Map();
    for (const c of chunks) for (let j = 0; j < c.W.length; j++) {
      const rr = radOf(c, j); if (rr > 1) continue;
      const col = colOf(c, j), key = col.join();
      let g = groups.get(key); if (!g) groups.set(key, (g = { col, dim: col === DIM, pts: [] }));
      g.pts.push(c.mu[j], rr);
    }
    ctx.save(); ctx.lineWidth = Math.max(0.5, r / 700);
    const order = [...groups.values()].sort((a, b) => b.dim - a.dim || b.pts.length - a.pts.length);
    for (const g of order) {
      ctx.strokeStyle = hex(g.col); ctx.globalAlpha = g.dim ? 0.05 : 0.11;
      ctx.beginPath();
      for (let i = 0; i < g.pts.length; i += 2) {
        const q = g.pts[i], rr = g.pts[i + 1] * r;
        ctx.moveTo(cx, cy); ctx.lineTo(cx + rr * sin[q], cy - rr * cos[q]);
      }
      ctx.stroke();
      ctx.fillStyle = hex(g.col); ctx.globalAlpha = g.dim ? 0.25 : 0.85;
      const d = Math.max(1, r / 260);
      for (let i = 0; i < g.pts.length; i += 2) {
        const q = g.pts[i], rr = g.pts[i + 1] * r;
        ctx.fillRect(cx + rr * sin[q] - d / 2, cy - rr * cos[q] - d / 2, d, d);
      }
    }
    ctx.restore();
    return;
  }
  // density of ray tips, drawn into an offscreen pixel buffer
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const size = Math.ceil(2 * r * dpr) + 2, half = size / 2;
  const cnt = new Float32Array(size * size), R = new Float32Array(size * size), G = new Float32Array(size * size), B = new Float32Array(size * size);
  const rp = r * dpr;
  for (const c of chunks) for (let j = 0; j < c.W.length; j++) {
    const rr = radOf(c, j); if (rr > 1) continue;
    const q = c.mu[j];
    const x = (half + rr * rp * sin[q]) | 0, y = (half - rr * rp * cos[q]) | 0;
    const p = y * size + x, col = colOf(c, j);
    const wgt = col === DIM ? 0.15 : 1;
    cnt[p] += wgt; R[p] += col[0] * wgt; G[p] += col[1] * wgt; B[p] += col[2] * wgt;
  }
  // tone map: log scale against the 99.5% busiest pixel
  const nz = []; for (let p = 0; p < cnt.length; p++) if (cnt[p] > 0) nz.push(cnt[p]);
  nz.sort((a, b) => a - b);
  const top = Math.log1p(nz.length ? nz[Math.floor(nz.length * 0.995)] : 1);
  const off = new OffscreenCanvas(size, size), octx = off.getContext('2d');
  const img = octx.createImageData(size, size), d = img.data;
  for (let p = 0; p < cnt.length; p++) {
    const v = cnt[p]; if (!v) continue;
    const a = Math.min(1, 0.25 + 0.75 * Math.log1p(v) / top);
    d[4 * p] = R[p] / v; d[4 * p + 1] = G[p] / v; d[4 * p + 2] = B[p] / v; d[4 * p + 3] = 255 * a;
  }
  octx.putImageData(img, 0, 0);
  ctx.drawImage(off, cx - half / dpr, cy - half / dpr, size / dpr, size / dpr);
}

function dialLabels(ctx, cx, cy, r) {
  for (const [phi, t] of [[0, '0'], [0.25, '1/4'], [0.5, '1/2'], [0.75, '3/4']]) {
    const [x, y] = at(cx, cy, r * 1.07, phi);
    label(ctx, t, x, y, { size: 11, color: COL.scribeDim, align: phi === 0.25 ? 'left' : phi === 0.75 ? 'right' : 'center', base: phi === 0 ? 'bottom' : phi === 0.5 ? 'top' : 'middle' });
  }
}

export function initE(host) {
  const opt = { angle: 'mu', radius: 'W', colour: 's', hiS: 0, rays: true };
  let chunks = [], S = null, N = 0, workers = [], t0 = 0, nBig = 0;
  const stage = el('div', { class: 'stage' });
  const read = el('div', { class: 'readout wind' });
  const bar = el('progress', { max: 1, value: 0, class: 'sunbar', hidden: true });
  const legend = el('div', { class: 'sunlegend' });
  const sizeBtns = SIZES.map(([n, t]) => button(t, () => run(n)));
  const hi = slider('highlight s (0 = all)', 0, 1, 0, (v) => { opt.hiS = v; draw(); });
  host.append(
    el('div', { class: 'controls' },
      select('angle', [['mu', 'μ = {log₂ n}'], ['m', 'm = φ₂(n)']], 'mu', (v) => { opt.angle = v; draw(); }),
      select('radius', [['W', 'W'], ['L', 'L = W − μ']], 'W', (v) => { opt.radius = v; draw(); }),
      select('colour', [['s', 's (odd steps)'], ['route', 'entry route into 1'], ['plain', 'plain']], 's', (v) => { opt.colour = v; hi.hidden = v !== 's'; draw(); }),
      hi),
    el('div', { class: 'controls' }, el('span', { class: 'field' }, el('span', {}, 'starts')), ...sizeBtns, bar),
    stage, legend, read);
  const st = makeCanvas(stage, { aspect: 1, maxH: 760, minH: 280, label: 'Collatz Sun: each start n ≡ 3 mod 6 as a ray at the angle of its mantissa' });

  function stop() { for (const w of workers) w.terminate(); workers = []; bar.hidden = true; }

  function finish() {
    S = stats(chunks);
    hi.setMax(S.smax); if (opt.hiS > S.smax) { opt.hiS = 0; hi.set(0); }
    opt.rays = N <= RAYS_MAX;
    sizeBtns.forEach((b, i) => b.classList.toggle('primary', SIZES[i][0] === N));
    const secs = ((performance.now() - t0) / 1000).toFixed(1);
    read.innerHTML = `<p><b>${N.toLocaleString('en')} starts</b> n = 3, 9, 15, …, ${(6 * N - 3).toLocaleString('en')} · computed in ${secs} s · ${opt.rays ? 'rays' : 'density of ray tips'}</p>
      <p>s from ${S.smin} to ${S.smax} · W from ${S.wmin} to ${S.wmax} · the farthest 0.2% (W &gt; ${S.wq}) are left off so the dense part fills the dial${nBig ? ` · ${nBig} paths went above 2<sup>53</sup>/3 and were computed exactly with BigInt` : ''}</p>`;
    draw();
  }

  function run(n) {
    stop(); N = n; nBig = 0; t0 = performance.now();
    if (n <= RAYS_MAX) { const r = M.sunBatch(0, n); chunks = [r]; finish(); return; }
    const k = Math.max(1, Math.min(8, navigator.hardwareConcurrency || 4));
    const per = Math.ceil(n / k), prog = new Array(k).fill(0);
    chunks = []; bar.hidden = false; bar.value = 0;
    let left = k;
    read.innerHTML = `<p>Computing ${n.toLocaleString('en')} starts in ${k} background workers…</p>`;
    for (let id = 0; id < k; id++) {
      const w = new Worker(new URL('../sunWorker.js?v=20261210b', import.meta.url), { type: 'module' });
      workers.push(w);
      w.onmessage = (e) => {
        const m = e.data;
        if (m.progress) { prog[m.id] = m.progress; bar.value = prog.reduce((a, b) => a + b, 0) / n; return; }
        chunks.push(m); nBig += m.nBig; w.terminate();
        if (--left === 0) { workers = []; bar.hidden = true; finish(); }
      };
      w.onerror = (e) => { read.innerHTML = `<p>Worker failed: ${e.message}</p>`; stop(); };
      w.postMessage({ id, i0: id * per, i1: Math.min(n, (id + 1) * per) });
    }
  }

  function draw() {
    const { ctx, w, h } = st; if (!w) return;
    plate(ctx, w, h);
    const r = Math.min(w, h) * 0.42, cx = w / 2, cy = h / 2 + r * 0.02;
    dial(ctx, cx, cy, r, { grid: dyadicGrid(2) });
    dialLabels(ctx, cx, cy, r);
    if (S) drawSun(st, cx, cy, r, chunks, S, opt);
    label(ctx, `angle ${opt.angle === 'mu' ? 'μ' : 'm'} · radius ${opt.radius === 'W' ? 'W' : 'W − μ'}`, 12, h - 10, { size: 11, color: COL.scribeDim });
    legend.innerHTML = opt.colour === 'route'
      ? M.ROUTES.map((rt, i) => `<span><i style="background:${hex(ROUTE_COL[i])}"></i>${rt ? `… ${rt[0]} → ${rt[1]} → 5 → 1` : 'other'}</span>`).join('')
      : opt.colour === 's' && S ? `<span><i style="background:${hex(RAMP[0])}"></i>s = ${S.smin}</span><span><i style="background:${hex(RAMP[128])}"></i>s ≈ ${Math.round((S.smin + S.sq) / 2)}</span><span><i style="background:${hex(RAMP[255])}"></i>s ≥ ${S.sq}</span>${opt.hiS ? `<span>highlighted: s = ${opt.hiS} (one frill)</span>` : ''}` : '';
  }
  st.draw = draw;
  run(30000);
  initControl(host.parentElement.querySelector('[data-control]'));
}

// ---------- control test ----------
function initControl(host) {
  if (!host) return;
  const N = 30000;
  const real = M.sunBatch(0, N);
  const m = new Float64Array(N);
  for (let j = 0; j < N; j++) m[j] = M.phi2Num(6 * j + 3);
  let A, B;
  const stage = el('div', { class: 'stage' });
  host.append(el('div', { class: 'controls' }, button('↻ Reroll models A and B', () => { roll(); st.draw(); }, 'primary')), stage);
  const st = makeCanvas(stage, { aspect: (w) => (w < 560 ? 3 : 0.4), maxH: (w) => (w < 560 ? 1200 : 420), minH: 240, label: 'Real Collatz Sun next to two random models' });
  function roll() {
    // Model A: true s, random jumps uniform in [1/2, 2/3], W = ceil(m + sum)
    const WA = new Uint16Array(N);
    for (let j = 0; j < N; j++) { let L = 0; for (let i = 0; i < real.s[j]; i++) L += 0.5 + Math.random() / 6; WA[j] = Math.ceil(m[j] + L); }
    A = { mu: real.mu, W: WA, s: real.s, route: real.route };
    // Model B: true (W, s) pairs given to a random other start
    const perm = Uint32Array.from({ length: N }, (_, i) => i);
    for (let i = N - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [perm[i], perm[k]] = [perm[k], perm[i]]; }
    const WB = new Uint16Array(N), sB = new Uint16Array(N);
    for (let j = 0; j < N; j++) { WB[j] = real.W[perm[j]]; sB[j] = real.s[perm[j]]; }
    B = { mu: real.mu, W: WB, s: sB, route: real.route };
  }
  roll();
  const S = stats([real]);
  st.draw = () => {
    const { ctx, w, h } = st; if (!w) return;
    plate(ctx, w, h);
    const narrow = w < 560;
    const r = narrow ? Math.min(w * 0.38, h * 0.13) : Math.min(w * 0.13, h * 0.36);
    const pos = narrow ? [[w / 2, h * 0.17], [w / 2, h * 0.5], [w / 2, h * 0.83]] : [[w / 6, h * 0.47], [w / 2, h * 0.47], [5 * w / 6, h * 0.47]];
    const titles = ['real', 'model A: random jumps, true s', 'model B: (W, s) shuffled'];
    [real, A, B].forEach((d, i) => {
      const [cx, cy] = pos[i];
      dial(ctx, cx, cy, r, { grid: [], seed: 3 + i });
      drawSun(st, cx, cy, r, [d], S, { angle: 'mu', radius: 'W', colour: 's', hiS: 0, rays: false });
      label(ctx, titles[i], cx, cy + r * 1.2, { size: 11, align: 'center', base: 'top', weight: 600 });
    });
  };
}
