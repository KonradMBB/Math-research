// Pure math for "Collatz on the Cylinder". No DOM. Works in browsers and in Node.
// Exact values use BigInt. Phases are dyadic (or triadic) fractions {num, den}.

const LOG2_3 = Math.log2(3);
export const CONST = { LOG2_3, LOG3_2: 1 / LOG2_3 };

export const big = (n) => (typeof n === 'bigint' ? n : BigInt(n));

/** Parse user input like "27", "1e6", "2^40+1", "1 000 000" into a positive BigInt, or null. */
export function parseN(str) {
  if (typeof str === 'bigint') return str > 0n ? str : null;
  const s = String(str).replace(/[\s_,]/g, '');
  let m;
  if (/^\d+$/.test(s)) return BigInt(s) > 0n ? BigInt(s) : null;
  if ((m = s.match(/^(\d+)e(\d+)$/i))) return BigInt(m[1]) * 10n ** BigInt(m[2]) || null;
  if ((m = s.match(/^(\d+)\^(\d+)([+-]\d+)?$/))) {
    const v = BigInt(m[1]) ** BigInt(m[2]) + (m[3] ? BigInt(m[3]) : 0n);
    return v > 0n ? v : null;
  }
  return null;
}

/** floor(log2 n) for BigInt n >= 1. */
export function k2(n) {
  n = big(n);
  if (n < 4294967296n) return 31 - Math.clz32(Number(n));
  return n.toString(2).length - 1;
}

/** floor(log3 n) and 3^k for BigInt n >= 1. */
export function k3(n) {
  n = big(n);
  let k = 0, p = 1n;
  while (p * 3n <= n) { p *= 3n; k++; }
  return { k, p };
}

/** Convert a fraction num/den (BigInt, 0 <= num < den) to a float in [0,1). */
export function toFloat(num, den) {
  const L = den.toString(2).length;
  if (L > 60) { const s = BigInt(L - 60); num >>= s; den >>= s; }
  return Number(num) / Number(den);
}

// ---------- the binary cylinder ----------

/** φ₂(n) = (n − 2^k)/2^k, exact. */
export function phi2Exact(n) {
  n = big(n);
  const k = k2(n), den = 1n << BigInt(k);
  return { num: n - den, den, k };
}
export const phi2 = (n) => { const f = phi2Exact(n); return toFloat(f.num, f.den); };

/** Gray code of a BigInt (or Number) t. */
export const gray = (t) => (typeof t === 'bigint' ? t ^ (t >> 1n) : t ^ (t >>> 1));

/** φ_G(n) = gray(n − 2^k)/2^k, exact. */
export function phiGExact(n) {
  const f = phi2Exact(n);
  return { num: gray(f.num), den: f.den, k: f.k };
}
export const phiG = (n) => { const f = phiGExact(n); return toFloat(f.num, f.den); };

// ---------- the ternary clock ----------

/** φ₃(n) = frac(n/3^k₃), exact; lead = first ternary digit (1 or 2). */
export function phi3Exact(n) {
  n = big(n);
  const { k, p } = k3(n);
  return { num: n % p, den: p, k, lead: Number(n / p) };
}
export const phi3 = (n) => { const f = phi3Exact(n); return toFloat(f.num, f.den); };

// ---------- trajectories ----------

/** Full 3x+1 trajectory (no shortcut) from n down to 1, as BigInt array. */
export function trajectory(n, maxSteps = 100000) {
  let x = big(n);
  const out = [x];
  while (x !== 1n && out.length <= maxSteps) {
    x = (x & 1n) ? 3n * x + 1n : x >> 1n;
    out.push(x);
  }
  return out;
}

/** Fast Number trajectory (safe while all values < 2^53; fine for n <= 1e7). */
export function trajectoryNum(n, maxSteps = 100000) {
  const out = [n];
  let x = n;
  while (x !== 1 && out.length <= maxSteps) {
    x = x % 2 ? 3 * x + 1 : x / 2;
    out.push(x);
  }
  return out;
}

/** Number version of φ₂ (exact for integers < 2^53). */
export function phi2Num(x) {
  let p = 1;
  while (p * 2 <= x) p *= 2;
  return (x - p) / p;
}
export function phiGNum(x) {
  let p = 1, k = 0;
  while (p * 2 <= x) { p *= 2; k++; }
  const t = x - p;
  // gray for t up to 2^53: use BigInt only when needed
  const g = t < 2 ** 31 ? gray(t) : Number(gray(BigInt(t)));
  return g / p;
}

// ---------- jumps and winding numbers ----------

/** Forward jump (b − a) mod 1 in [0,1). */
export const jumpFwd = (a, b) => { const d = b - a; return d < 0 ? d + 1 : d; };
/** Shortest signed jump in (−1/2, 1/2]. */
export const jumpSigned = (a, b) => { let d = b - a; if (d > 0.5) d -= 1; else if (d <= -0.5) d += 1; return d; };

/**
 * Exact winding check on a BigInt trajectory.
 * phaseFn: phi2Exact or phiGExact. mode: 'forward' or 'signed'.
 * Returns {W, start, sumJumps, ok} where start + sumJumps = W must be an integer.
 * All arithmetic is exact over the common denominator 2^K.
 */
export function windingExact(traj, phaseFn = phi2Exact, mode = 'forward') {
  const ph = traj.map(phaseFn);
  const K = BigInt(Math.max(...ph.map((p) => p.k)));
  const D = 1n << K;
  const nums = ph.map((p) => p.num << (K - BigInt(p.k))); // numerators over D
  let sum = 0n;
  const half = D >> 1n;
  for (let i = 0; i + 1 < nums.length; i++) {
    let d = nums[i + 1] - nums[i];
    if (mode === 'forward') { if (d < 0n) d += D; }
    else { if (d > half) d -= D; else if (d <= -half) d += D; }
    sum += d;
  }
  const total = nums[0] + sum;
  const ok = total % D === 0n;
  return { W: ok ? Number(total / D) : null, startNum: nums[0], sumNum: sum, den: D, ok };
}

/**
 * Winding number by counting wraps (exact, Numbers). For a trajectory ending at 1 (φ = 0):
 * forward: W = number of steps where φ goes "backwards" (wraps past 12 o'clock);
 * signed:  W = #(d <= −1/2) − #(d > 1/2), d = φ_next − φ.
 */
export function windingCount(phases, mode = 'forward') {
  let W = 0;
  for (let i = 0; i + 1 < phases.length; i++) {
    const d = phases[i + 1] - phases[i];
    if (mode === 'forward') { if (d < 0) W++; }
    else { if (d > 0.5) W--; else if (d <= -0.5) W++; }
  }
  return W;
}


// ---------- logs and the torus ----------

/** log2 of a BigInt or Number, accurate also for huge BigInts. */
export function log2Big(n) {
  if (typeof n === 'number') return Math.log2(n);
  if (n < 9007199254740992n) return Math.log2(Number(n));
  const L = n.toString(2).length;
  const s = L - 60;
  return s + Math.log2(Number(n >> BigInt(s)));
}
export const frac = (x) => x - Math.floor(x);
/** Torus point ({log2 n}, {log3 n}). */
export function torusPoint(n) {
  const l2 = log2Big(n);
  return [frac(l2), frac(l2 / LOG2_3)];
}
/** Constant part of a step: odd (3x+1) → (log2 3, 1) mod 1; even (/2) → (−1, −log3 2) mod 1. */
export function torusConst(odd) {
  return odd ? [frac(LOG2_3), 0] : [0, frac(-1 / LOG2_3)];
}
/** Correction of a 3x+1 step at x: (log2(1+1/(3x)), log3(1+1/(3x))). Zero for even steps. */
export function torusCorrection(x) {
  const inv = typeof x === 'bigint' ? 1 / (3 * Math.exp(Math.log(2) * log2Big(x))) : 1 / (3 * x);
  const l = Math.log1p(inv);
  return [l / Math.LN2, l / Math.log(3)];
}

// ---------- the clock builder ----------

/**
 * A rule is an array of levels {d, dir}; d = number of slots per arc (points inserted = d − 1),
 * dir ∈ 'cw' | 'ccw' | 'alt'. The list repeats periodically.
 * B_0 = 1, B_L = d_1⋯d_L. Level L holds n ∈ [B_L, B_{L+1}).
 * r = (n − B_L) mod B_L is written in mixed radix (d_1 … d_L), most significant first;
 * digit j is reversed (d_j − 1 − a_j) if dir = 'ccw', or if dir = 'alt' and the parent digit a_{j−1} is odd.
 * position = Σ a'_j / (d_1⋯d_j); layer = ⌊(n − B_L)/B_L⌋.
 */
export function builderExact(n, rule) {
  n = big(n);
  const dAt = (j) => rule[(j - 1) % rule.length]; // level j >= 1
  let L = 0, B = 1n;
  while (B * BigInt(dAt(L + 1).d) <= n) { B *= BigInt(dAt(L + 1).d); L++; }
  const t = n - B;
  const layer = Number(t / B);
  let r = t % B;
  const digits = new Array(L);
  for (let j = L; j >= 1; j--) { const d = BigInt(dAt(j).d); digits[j - 1] = r % d; r /= d; }
  let num = 0n, scale = B;
  for (let j = 1; j <= L; j++) {
    const { d, dir } = dAt(j);
    const D = BigInt(d);
    let a = digits[j - 1];
    const rev = dir === 'ccw' || (dir === 'alt' && j > 1 && (digits[j - 2] & 1n) === 1n);
    if (rev) a = D - 1n - a;
    scale /= D;
    num += a * scale;
  }
  return { num, den: B, level: L, layer };
}
export const builder = (n, rule) => { const f = builderExact(n, rule); return toFloat(f.num, f.den); };

export const PRESETS = {
  binary: [{ d: 2, dir: 'cw' }],
  ternary: [{ d: 3, dir: 'cw' }],
  gray: [{ d: 2, dir: 'alt' }],
  '2-3-2-3': [{ d: 2, dir: 'cw' }, { d: 3, dir: 'cw' }],
};

/** Equal fractions? */
export const fracEq = (a, b) => a.num * b.den === b.num * a.den;

// ---------- 3x−1 (for the R experiment) ----------

/** Orbit of n under 3x−1 (full steps) until a value repeats; returns {orbit, cycleMin}. */
export function orbitMinus(n, maxSteps = 10000) {
  const seen = new Map();
  const orbit = [];
  let x = n;
  while (!seen.has(x) && orbit.length < maxSteps) {
    seen.set(x, orbit.length);
    orbit.push(x);
    x = x % 2 ? 3 * x - 1 : x / 2;
  }
  const cyc = orbit.slice(seen.get(x) ?? orbit.length);
  return { orbit, cycleMin: cyc.length ? Math.min(...cyc) : null };
}

// ---------- the Collatz Sun (odd-only paths from starts n ≡ 3 mod 6) ----------

/** Entry routes into 1: the two odd numbers before 5. Index 0 = other. */
export const ROUTES = [null, [17, 13], [35, 53], [151, 227], [605, 227], [1205, 113], [1109, 13]];
const SAFE = 2 ** 53 / 3;

/**
 * Odd-only path x -> (3x+1)/2^v from n to 1.
 * Returns s (3x+1 steps), h (halvings), W = h - s - floor(log2 n), C = sum log2(1 + 1/(3x)),
 * route (index into ROUTES), jumps (forward jumps of φ₂, only if withJumps), big (BigInt was needed).
 */
export function oddPath(n, withJumps = false) {
  if (typeof n === 'bigint' || n > SAFE) return oddPathBig(big(n), withJumps);
  let x = n, s = 0, h = 0, C = 0, a = 0, b = 0, route = 0;
  const jumps = withJumps ? [] : null;
  while (x !== 1) {
    if (x > SAFE) return oddPathBig(big(n), withJumps);
    if (x === 5) route = routeIndex(a, b);
    C += Math.log2(1 + 1 / (3 * x));
    let y = 3 * x + 1; s++;
    while (y % 2 === 0) { y /= 2; h++; }
    if (withJumps) jumps.push(jumpFwd(phi2Num(x), phi2Num(y)));
    a = b; b = x; x = y;
  }
  return { s, h, W: h - s - k2(n), C, route, jumps, big: false };
}

function oddPathBig(n, withJumps) {
  let x = n, s = 0, h = 0, C = 0, a = 0, b = 0, route = 0;
  const jumps = withJumps ? [] : null;
  while (x !== 1n) {
    if (x === 5n) route = routeIndex(a, b);
    C += Math.log2(1 + 2 ** -(log2Big(3n * x)));
    let y = 3n * x + 1n; s++;
    while ((y & 1n) === 0n) { y >>= 1n; h++; }
    if (withJumps) jumps.push(jumpFwd(phi2(x), phi2(y)));
    a = b; b = x < 1000000n ? Number(x) : -1; x = y;
  }
  return { s, h, W: h - s - k2(n), C, route, jumps, big: true };
}

function routeIndex(a, b) {
  for (let i = 1; i < ROUTES.length; i++) if (ROUTES[i][0] === a && ROUTES[i][1] === b) return i;
  return 0;
}

/**
 * Sun data for starts n = 6i + 3, i in [i0, i1).
 * mu: {log2 n} quantised to Uint16 (65536 steps); W, s: Uint16; route: Uint8.
 * (m = 2^mu - 1 is the linear mantissa, so it need not be stored.)
 */
export function sunBatch(i0, i1, onProgress) {
  const N = i1 - i0;
  const mu = new Uint16Array(N), W = new Uint16Array(N), s = new Uint16Array(N), route = new Uint8Array(N);
  let nBig = 0;
  for (let j = 0; j < N; j++) {
    const n = 6 * (i0 + j) + 3;
    const p = oddPath(n);
    mu[j] = Math.min(65535, Math.floor(frac(Math.log2(n)) * 65536));
    W[j] = p.W; s[j] = p.s; route[j] = p.route;
    if (p.big) nBig++;
    if (onProgress && (j & 65535) === 65535) onProgress(j + 1);
  }
  return { mu, W, s, route, nBig };
}

// ---------- the phase jump of a general map x → y·x ± z (widget F) ----------

const gcdBig = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };

/**
 * Exact forward phase jump of one step x → t = y·x + sz (sz = ±z) on the binary clock.
 * Returns {t, from, to, num, den} with the jump num/den in [0,1) reduced, or null if t ≤ 0.
 */
export function phaseJumpExact(x, y, sz) {
  x = big(x); const t = big(y) * x + big(sz);
  if (t <= 0n) return null;
  const a = phi2Exact(x), b = phi2Exact(t);
  const den = a.den > b.den ? a.den : b.den;
  let num = b.num * (den / b.den) - a.num * (den / a.den);
  if (num < 0n) num += den;
  const g = gcdBig(num, den) || 1n;
  return { t, from: a, to: b, num: num / g, den: den / g };
}

/** Float version for x, y·x ± z below 2^53. Returns NaN if t ≤ 0. */
export function phaseJumpNum(x, y, sz) {
  const t = y * x + sz;
  if (t <= 0) return NaN;
  return jumpFwd(phi2Num(x), phi2Num(t));
}

/**
 * The jump without the ±z, as a function of the phase φ ∈ [0,1): the lines of widget F.
 * x = 2^k(1+φ) and y(1+φ) has j+1 binary digits before the point, so the jump is
 * (y/2^j − 1)(1+φ) + c for an integer c that puts it in [0,1).
 * Returns pieces [{a0, a1, j, c}] covering [0,1), in order.
 */
export function jumpLines(y) {
  const J = k2(y), pieces = [];
  for (const j of [J, J + 1]) {
    const a0 = Math.max(0, 2 ** j / y - 1), a1 = Math.min(1, 2 ** (j + 1) / y - 1);
    if (a1 <= a0) continue;
    const s = y / 2 ** j - 1; // slope; value at φ is s(1+φ)
    // cut where s(1+φ) crosses an integer
    const lo = s * (1 + a0), hi = s * (1 + a1);
    const cuts = [a0];
    for (let m = Math.ceil(Math.min(lo, hi)); m <= Math.floor(Math.max(lo, hi)); m++) {
      const a = m / s - 1; if (a > a0 + 1e-15 && a < a1 - 1e-15) cuts.push(a);
    }
    cuts.sort((p, q) => p - q).push(a1);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const mid = (cuts[i] + cuts[i + 1]) / 2;
      pieces.push({ a0: cuts[i], a1: cuts[i + 1], j, c: -Math.floor(s * (1 + mid)) || 0 });
    }
  }
  return pieces;
}

/** Value of the line at phase a (the jump of y·x ignoring ±z). */
export function jumpLineAt(y, a) {
  const p = jumpLines(y).find((q) => a >= q.a0 && a < q.a1) || jumpLines(y).at(-1);
  return (y / 2 ** p.j - 1) * (1 + a) + p.c;
}

// ---------- cycles of x → odd part of (y·x ± z), seen on the binary clock (widget G) ----------

const gcdNum = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const oddPart = (t) => { if (t <= 0) return t; while (t % 2 === 0) t /= 2; return t; };

/**
 * Cycles of the odd map x → oddPart(y·x + sz) reached from odd starts 1 … limit.
 * Orbits are cut at maxSteps steps or above 2^50 (treated as escaping).
 * Each cycle is listed once, rotated to start at its smallest element.
 * primitive: false if every element shares a factor with z (a scaled copy of a cycle of a smaller z).
 */
export function findCycles(y, sz, limit = 2001, maxSteps = 2000) {
  const seen = new Set(), out = [], dead = new Set();
  for (let n = 1; n <= limit; n += 2) {
    let x = n; const path = [], pos = new Map();
    for (let i = 0; i < maxSteps; i++) {
      if (x <= 0 || x > 2 ** 50 || dead.has(x) || seen.has(x)) break;
      if (pos.has(x)) {
        const c = path.slice(pos.get(x));
        const m = Math.min(...c), k = c.indexOf(m), cyc = c.slice(k).concat(c.slice(0, k));
        for (const v of cyc) seen.add(v);
        let g = 0; for (const v of cyc) g = gcdNum(g, v);
        out.push({ cycle: cyc, primitive: gcdNum(g, sz) === 1 });
        break;
      }
      pos.set(x, path.length); path.push(x);
      x = oddPart(y * x + sz);
    }
    for (const v of path) if (!seen.has(v)) dead.add(v);
  }
  return out.sort((a, b) => a.cycle[0] - b.cycle[0]);
}

/**
 * Phase picture of a cycle: phases, forward jumps, Wfwd = Σ jumps, W = turns by digit count (needs y, sz), s = length,
 * rank of each phase in sorted order, the set of rank steps, and whether it is a regular star {s/p}.
 */
export function cycleStar(cycle, y = null, sz = 0) {
  const s = cycle.length, ph = cycle.map(phi2Num);
  const jumps = ph.map((a, i) => jumpFwd(a, ph[(i + 1) % s]));
  const Wfwd = Math.round(jumps.reduce((u, v) => u + v, 0));
  // turns counted with binary digits: h halvings minus s·⌊log2 y⌋. Equals Wfwd unless some step jumps a whole turn or more.
  let W = Wfwd;
  if (y) { let h = 0; cycle.forEach((x, i) => { h += Math.round(Math.log2((y * x + sz) / cycle[(i + 1) % s])); }); W = h - s * k2(y); }
  const order = ph.map((_, i) => i).sort((i, j) => ph[i] - ph[j]);
  const rank = new Array(s); order.forEach((i, r) => { rank[i] = r; });
  const steps = rank.map((r, i) => (((rank[(i + 1) % s] - r) % s) + s) % s);
  const set = [...new Set(steps)].sort((a, b) => a - b);
  return { s, W, Wfwd, phases: ph, jumps, rank, steps: set, star: set.length === 1, p: set.length === 1 ? set[0] : null };
}

/** Continued fraction convergents p/q of a real number t (first `count`). */
export function convergents(t, count = 8) {
  const out = []; let [p0, q0, p1, q1] = [0, 1, 1, 0], x = t;
  for (let i = 0; i < count; i++) {
    const a = Math.floor(x); [p0, p1] = [p1, a * p1 + p0]; [q0, q1] = [q1, a * q1 + q0];
    out.push([p1, q1]); if (x - a < 1e-12) break; x = 1 / (x - a);
  }
  return out;
}

/** Cyclic balance of a 0/1 word: every two factors of the same length differ by at most one 1. */
export function isBalanced(w) {
  const n = w.length, d = w.concat(w);
  for (let L = 1; L < n; L++) {
    let mn = Infinity, mx = -Infinity;
    for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < L; k++) s += d[i + k]; if (s < mn) mn = s; if (s > mx) mx = s; }
    if (mx - mn > 1) return false;
  }
  return true;
}

/**
 * Why a cycle is or is not a star. On the logarithmic dial μ = log2(1+φ) the step is a rotation by log2 y
 * plus the correction δ = log2(1 ± z/(y·x)). Write μ_i = μ_0 + i·W/s + E_i; spread = s·(max E − min E).
 * If gcd(W, s) = 1 and spread < 1, the points sit in distinct slots of width 1/s, so the cycle is the star {s/(W mod s)}.
 * If 1 < gcd(W, s) = d < s and spread < 1, it is a compound star: d interleaved polygons (checked, not proved: never a single star).
 * If s divides W all points share one slot and only the corrections decide the order.
 * Also returns the wrap word: 1 where the hand passes twelve.
 */
export function cycleClass(cycle, y, sz) {
  const info = cycleStar(cycle, y, sz), s = info.s;
  const dl = cycle.map((x) => Math.log2(1 + sz / (y * x)));
  const C = dl.reduce((u, v) => u + v, 0);
  let D = 0; const E = [];
  for (let i = 0; i < s; i++) { E.push(D - (i * C) / s); D += dl[i]; }
  const spread = s * (Math.max(...E) - Math.min(...E));
  const d = gcdNum(info.W, s) || s;
  const wrap = info.phases.map((p, i) => (p + info.jumps[i] >= 1 - 1e-12 ? 1 : 0));
  let cls;
  if (s < 4) cls = 'short';
  else if (spread < 1 && d === 1) cls = 'star';
  else if (spread < 1 && d < s) cls = 'compound';
  else cls = info.star ? 'star-wide' : 'scrambled';
  return { ...info, C, spread, d, wrap, balanced: isBalanced(wrap), cls };
}
