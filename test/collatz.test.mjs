// Run with: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/collatz.js';

// deterministic sample: small n, random n up to 1e6, and a few huge BigInts
let seed = 12345;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const SAMPLE = [];
for (let n = 1; n <= 300; n++) SAMPLE.push(BigInt(n));
for (let i = 0; i < 300; i++) SAMPLE.push(BigInt(1 + Math.floor(rnd() * 1e6)));
SAMPLE.push(10n ** 30n + 7n, 2n ** 100n - 1n, 3n ** 70n + 1n, 123456789012345678901234567890n);

test('k2 and k3 are floor logs', () => {
  for (const n of SAMPLE) {
    const k = C.k2(n);
    assert.ok((1n << BigInt(k)) <= n && n < (1n << BigInt(k + 1)), `k2(${n})`);
    const { k: t, p } = C.k3(n);
    assert.equal(p, 3n ** BigInt(t));
    assert.ok(p <= n && n < 3n * p, `k3(${n})`);
  }
});

test('TRIVIAL: φ₂(2n) = φ₂(n)', () => {
  for (const n of SAMPLE) assert.ok(C.fracEq(C.phi2Exact(2n * n), C.phi2Exact(n)), `n=${n}`);
});

test('TRIVIAL: φ₃(3n) = φ₃(n) (same first digit too)', () => {
  for (const n of SAMPLE) {
    const a = C.phi3Exact(3n * n), b = C.phi3Exact(n);
    assert.ok(C.fracEq(a, b), `n=${n}`);
    assert.equal(a.lead, b.lead);
  }
});

test('TRIVIAL: φ₃(3n+1) = φ₃(n) + 1/3^(k₃+1), exactly', () => {
  for (const n of SAMPLE) {
    const a = C.phi3Exact(3n * n + 1n), b = C.phi3Exact(n);
    const pk1 = 3n ** BigInt(b.k + 1);
    // b.num/b.den + 1/pk1 = (3 b.num + 1)/pk1
    assert.ok(C.fracEq(a, { num: 3n * b.num + 1n, den: pk1 }), `n=${n}`);
  }
});

test('TRIVIAL: odd numbers in [2^k, 2^(k+1)) are exactly the new dyadic points of level k', () => {
  for (let k = 1; k <= 14; k++) {
    const lo = 1 << k, seen = new Set();
    for (let n = lo; n < 2 * lo; n++) {
      const f = C.phi2Exact(n);
      // reduced denominator is 2^k  <=>  numerator is odd  <=>  n odd
      assert.equal((f.num & 1n) === 1n, n % 2 === 1, `n=${n}`);
      if (n % 2) seen.add(Number(f.num));
    }
    assert.equal(seen.size, lo / 2); // all 2^(k-1) odd numerators appear once
  }
});

test('TRIVIAL: 1/2 + 1/4 + … + 1/2^k = (2^k − 1)/2^k, and it is φ₂(2^(k+1) − 1)', () => {
  for (let k = 1; k <= 60; k++) {
    const D = 1n << BigInt(k);
    let s = 0n;
    for (let j = 1; j <= k; j++) s += D >> BigInt(j);
    assert.equal(s, D - 1n);
    assert.ok(C.fracEq(C.phi2Exact((1n << BigInt(k + 1)) - 1n), { num: D - 1n, den: D }));
  }
});

test('TRIVIAL: torus step = constant vector + correction, correction < 1/(3n ln 2)', () => {
  const wrap = (x) => x - Math.round(x);
  for (let n = 1; n <= 20000; n += 2) {
    const [a1, b1] = C.torusPoint(n), [a2, b2] = C.torusPoint(3 * n + 1);
    const [c1, c2] = C.torusConst(true), [e1, e2] = C.torusCorrection(n);
    assert.ok(Math.abs(wrap(a2 - a1 - c1 - e1)) < 1e-9, `n=${n}`);
    assert.ok(Math.abs(wrap(b2 - b1 - c2 - e2)) < 1e-9, `n=${n}`);
    assert.ok(e1 > 0 && e1 < 1 / (3 * n * Math.LN2));
  }
  for (let n = 2; n <= 20000; n += 2) {
    const [a1, b1] = C.torusPoint(n), [a2, b2] = C.torusPoint(n / 2);
    const [c1, c2] = C.torusConst(false);
    assert.ok(Math.abs(wrap(a2 - a1 - c1)) < 1e-9 && Math.abs(wrap(b2 - b1 - c2)) < 1e-9, `n=${n}`);
  }
});

test('TRIVIAL: winding invariant (telescoping) holds exactly, forward and signed, binary and Gray', () => {
  const ns = [...SAMPLE.slice(0, 400), 27n, 97n, 871n, 837799n, 2n ** 100n - 1n];
  for (const n of ns) {
    const tr = C.trajectory(n);
    for (const [fn, mode] of [[C.phi2Exact, 'forward'], [C.phi2Exact, 'signed'], [C.phiGExact, 'forward'], [C.phiGExact, 'signed']]) {
      const r = C.windingExact(tr, fn, mode);
      assert.ok(r.ok, `n=${n} ${mode}`);
    }
  }
});

test('winding by counting wraps equals the exact winding number', () => {
  for (let n = 1; n <= 3000; n++) {
    const tr = C.trajectoryNum(n), trB = C.trajectory(n);
    assert.equal(C.windingCount(tr.map(C.phi2Num), 'forward'), C.windingExact(trB, C.phi2Exact, 'forward').W, `n=${n}`);
    assert.equal(C.windingCount(tr.map(C.phiGNum), 'signed'), C.windingExact(trB, C.phiGExact, 'signed').W, `n=${n}`);
  }
});

test('Number and BigInt versions agree', () => {
  for (let n = 1; n <= 5000; n++) {
    assert.equal(C.phi2Num(n), C.phi2(n));
    assert.equal(C.phiGNum(n), C.phiG(n));
  }
  assert.deepEqual(C.trajectoryNum(837799).map(BigInt), C.trajectory(837799n));
});

test('known trajectory lengths', () => {
  assert.equal(C.trajectory(27n).length - 1, 111);
  assert.equal(C.trajectory(97n).length - 1, 118);
  assert.equal(C.trajectory(837799n).length - 1, 524);
  assert.equal(C.trajectory(1n).length - 1, 0);
});

test('φ_G permutes the points of each level', () => {
  for (let k = 0; k <= 12; k++) {
    const set = new Set();
    for (let n = 1 << k; n < 2 << k; n++) set.add(Number(C.phiGExact(n).num));
    assert.equal(set.size, 1 << k);
  }
});

test('clock builder presets reproduce φ₂, φ₃ (with layers) and φ_G', () => {
  for (const n of SAMPLE) {
    assert.ok(C.fracEq(C.builderExact(n, C.PRESETS.binary), C.phi2Exact(n)), `binary n=${n}`);
    const t = C.builderExact(n, C.PRESETS.ternary), p3 = C.phi3Exact(n);
    assert.ok(C.fracEq(t, p3), `ternary n=${n}`);
    assert.equal(t.layer + 1, p3.lead);
    assert.ok(C.fracEq(C.builderExact(n, C.PRESETS.gray), C.phiGExact(n)), `gray n=${n}`);
  }
});

test('clock builder: rule 2-3-2-3 does not see ×6 (and does see ×2)', () => {
  let diff2 = 0;
  for (const n of SAMPLE) {
    const a = C.builderExact(6n * n, C.PRESETS['2-3-2-3']), b = C.builderExact(n, C.PRESETS['2-3-2-3']);
    assert.ok(C.fracEq(a, b) && a.layer === b.layer, `n=${n}`);
    if (!C.fracEq(C.builderExact(2n * n, C.PRESETS['2-3-2-3']), b)) diff2++;
  }
  assert.ok(diff2 > 0);
});

test('parseN', () => {
  assert.equal(C.parseN('27'), 27n);
  assert.equal(C.parseN('1e6'), 1000000n);
  assert.equal(C.parseN('2^10+1'), 1025n);
  assert.equal(C.parseN('1 000'), 1000n);
  assert.equal(C.parseN('0'), null);
  assert.equal(C.parseN('abc'), null);
});

test('3x−1 orbits end in the known cycles 1, 5, 17', () => {
  const mins = new Set();
  for (let n = 1; n <= 2000; n++) mins.add(C.orbitMinus(n).cycleMin);
  assert.deepEqual([...mins].sort((a, b) => a - b), [1, 5, 17]);
});

// ---------- Collatz Sun identities ----------
const STARTS = [];
for (let n = 3; n < 6000; n += 6) STARTS.push(n);
for (let i = 0; i < 200; i++) STARTS.push(6 * Math.floor(rnd() * 1.5e7) + 3);

test('TRIVIAL: W (halvings − s − ⌊log₂n⌋) equals the winding number of widget A', () => {
  for (const n of STARTS.slice(0, 400)) {
    const p = C.oddPath(n);
    const t = C.trajectory(BigInt(n));
    assert.equal(p.W, C.windingCount(t.map(C.phi2), 'forward'), `n=${n}`);
    assert.equal(p.h, t.length - 1 - p.s);
  }
});

test('TRIVIAL: L = W − m (sum of forward jumps telescopes)', () => {
  for (const n of STARTS) {
    const p = C.oddPath(n, true);
    const L = p.jumps.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(L - (p.W - C.phi2(n))) < 1e-9, `n=${n}`);
  }
});

test('TRIVIAL: a step wraps past 12 exactly when 3x+1 has 2 more bits than x', () => {
  for (const n of STARTS.slice(0, 300)) {
    let x = n;
    while (x !== 1) {
      const y0 = 3 * x + 1; let y = y0; while (y % 2 === 0) y /= 2;
      const wraps = C.phi2Num(y) < C.phi2Num(x);
      assert.equal(wraps, C.k2(y0) - C.k2(x) === 2, `x=${x}`);
      x = y;
    }
  }
});

test('TRIVIAL: every forward jump lies in [1/2, 2/3 + 1/(3·2^k)] (exact formulas (1+a)/2, (3−a)/4 plus the +1)', () => {
  for (let x = 3; x < 200001; x += 2) {
    const a = C.phi2Num(x), j = C.jumpFwd(a, C.phi2Num(3 * x + 1));
    assert.ok(j >= 0.5 && j <= 2 / 3 + 1 / (3 * 2 ** C.k2(x)) + 1e-12, `x=${x} jump=${j}`);
    const exact = a < 1 / 3 ? (1 + a) / 2 : (3 - a) / 4;
    assert.ok(Math.abs(j - exact) <= 1 / x, `x=${x}`); // the +1 shifts it by at most 1/2^(k+1)
  }
  assert.equal(C.jumpFwd(C.phi2Num(3), C.phi2Num(5)), 0.75);
});

test('TRIVIAL: W = μ + s(log₂3 − 1) + C', () => {
  for (const n of STARTS) {
    const p = C.oddPath(n);
    const mu = C.frac(Math.log2(n));
    assert.ok(Math.abs(p.W - (mu + p.s * (C.CONST.LOG2_3 - 1) + p.C)) < 1e-8, `n=${n}`);
  }
});

test('OPEN (empirical): C < 0.33 and W = ⌈μ + s(log₂3 − 1)⌉ for the first 100 000 starts', () => {
  let maxC = 0, arg = 0;
  for (let i = 0; i < 100000; i++) {
    const n = 6 * i + 3, p = C.oddPath(n);
    if (p.C > maxC) { maxC = p.C; arg = n; }
    assert.equal(p.W, Math.ceil(C.frac(Math.log2(n)) + p.s * (C.CONST.LOG2_3 - 1)), `n=${n}`);
  }
  assert.ok(maxC < 0.33);
  assert.equal(arg, 993);
});

test('TRIVIAL: x and 4x+1 have the same odd successor', () => {
  for (let x = 1; x < 100000; x += 2) {
    const nxt = (v) => { let y = 3 * v + 1; while (y % 2 === 0) y /= 2; return y; };
    assert.equal(nxt(x), nxt(4 * x + 1));
  }
});

test('Sun: BigInt fallback agrees with Number path; sunBatch matches oddPath', () => {
  for (const n of STARTS.slice(0, 100)) {
    const a = C.oddPath(n), b = C.oddPath(BigInt(n));
    assert.deepEqual([a.s, a.h, a.W, a.route], [b.s, b.h, b.W, b.route]);
  }
  const r = C.sunBatch(100, 200);
  for (let j = 0; j < 100; j++) {
    const p = C.oddPath(6 * (100 + j) + 3);
    assert.equal(r.W[j], p.W); assert.equal(r.s[j], p.s); assert.equal(r.route[j], p.route);
  }
  assert.equal(C.oddPath(27).route, 2); // 27 enters via 35 → 53 → 5
});

// ---------- widget F: phase jump of y·x ± z ----------

test('phase jump of 3x+1 at x = 3 is exactly 3/4 (1/2 → 1/4)', () => {
  const j = C.phaseJumpExact(3n, 3, 1);
  assert.equal(j.t, 10n);
  assert.deepEqual([j.from.num, j.from.den, j.num, j.den], [1n, 2n, 3n, 4n]);
  assert.equal(C.phaseJumpExact(1n, 1, -1), null); // 1·1 − 1 = 0 has no phase
});

test('TRIVIAL: lines for y = 3 are (1+φ)/2 and (3−φ)/4', () => {
  for (let a = 0; a < 1; a += 0.01) {
    const want = a < 1 / 3 ? (1 + a) / 2 : (3 - a) / 4;
    assert.ok(Math.abs(C.jumpLineAt(3, a) - want) < 1e-12, `a=${a}`);
  }
});

test('TRIVIAL: jumpLines cover [0,1) with values in [0,1), two pieces unless y is a power of 2', () => {
  for (let y = 1; y <= 300; y++) {
    const L = C.jumpLines(y);
    assert.equal(L[0].a0, 0); assert.equal(L.at(-1).a1, 1);
    for (let i = 0; i + 1 < L.length; i++) assert.ok(Math.abs(L[i].a1 - L[i + 1].a0) < 1e-15);
    assert.equal(L.length, (y & (y - 1)) === 0 ? 1 : 2, `y=${y}`);
    for (let a = 0; a < 1; a += 0.0137) { const v = C.jumpLineAt(y, a); assert.ok(v > -1e-12 && v < 1, `y=${y} a=${a}`); }
  }
});

test('TRIVIAL: without ±z the jump lies exactly on the line; with ±z within z/2^k (mod 1)', () => {
  for (const y of [3, 5, 7, 9, 11, 13, 6, 12, 101]) {
    for (let x = 1; x < 3000; x += 2) {
      const a = C.phi2Num(x);
      assert.ok(Math.abs(C.phaseJumpNum(x, y, 0) - C.jumpLineAt(y, a)) < 1e-9, `y=${y} x=${x}`);
    }
    for (const sz of [1, -1, 5, -7]) for (let x = 2 ** 20 + 1; x < 2 ** 20 + 4000; x += 2) {
      let d = Math.abs(C.phaseJumpNum(x, y, sz) - C.jumpLineAt(y, C.phi2Num(x)));
      d = Math.min(d, 1 - d);
      assert.ok(d <= Math.abs(sz) / 2 ** 20 + 1e-12, `y=${y} z=${sz} x=${x} d=${d}`);
    }
  }
});

test('exact and float phase jumps agree', () => {
  for (const [y, sz] of [[3, 1], [3, -1], [5, 1], [7, 3], [2, 1]]) for (let x = 1; x < 2000; x += 2) {
    const e = C.phaseJumpExact(BigInt(x), y, sz); if (!e) continue;
    assert.ok(Math.abs(C.toFloat(e.num, e.den) - C.phaseJumpNum(x, y, sz)) < 1e-12);
  }
});

// ---------- widget G: cycles as stars ----------

test('3x−1 cycles: 1, 5 (star {2/1}), 17 (star {7/4}, W = 4)', () => {
  const cs = C.findCycles(3, -1, 2001).map((c) => c.cycle);
  assert.deepEqual(cs, [[1], [5, 7], [17, 25, 37, 55, 41, 61, 91]]);
  const a = C.cycleStar(cs[1]), b = C.cycleStar(cs[2]);
  assert.deepEqual([a.W, a.star, a.p], [1, true, 1]);
  assert.deepEqual([b.s, b.W, b.star, b.p], [7, 4, true, 4]);
});

test('TRIVIAL: every cycle makes W = s·{log2 y} + C turns', () => {
  for (const y of [3, 5, 7]) for (const sz of [1, -1, 5, -5, 13, 29, -77]) {
    for (const { cycle } of C.findCycles(y, sz, 2001)) {
      const info = C.cycleStar(cycle, y, sz);
      const Cc = cycle.reduce((u, x) => u + Math.log2(1 + sz / (y * x)), 0);
      const fl = Math.log2(y) - Math.floor(Math.log2(y));
      assert.ok(Math.abs(info.s * fl + Cc - info.W) < 1e-9, `${y}x${sz} from ${cycle[0]}`);
    }
  }
});

test('convergents of log2 3 − 1', () => {
  assert.deepEqual(C.convergents(Math.log2(3) - 1, 6), [[0, 1], [1, 1], [1, 2], [3, 5], [7, 12], [24, 41]]);
});

test('cycle kinds: 3x−1 from 17 is a guaranteed star with wrap word 0101011; 3x+59 from 133 is a compound star', () => {
  const a = C.cycleClass([17, 25, 37, 55, 41, 61, 91], 3, -1);
  assert.equal(a.cls, 'star'); assert.equal(a.wrap.join(''), '0101011'); assert.ok(a.balanced);
  const b = C.cycleClass(C.findCycles(3, 59, 2001).find((c) => c.cycle[0] === 133).cycle, 3, 59);
  assert.deepEqual([b.cls, b.d, b.s, b.W], ['compound', 2, 6, 4]);
});

test('TRIVIAL: spread < 1 and gcd(W,s) = 1 give a star {s/(W mod s)}; gcd > 1 never does; stars have balanced wrap words', () => {
  let stars = 0, comp = 0;
  for (let c = -999; c <= 999; c += 2) for (const { cycle, primitive } of C.findCycles(3, c, 1001)) {
    if (!primitive) continue;
    const k = C.cycleClass(cycle, 3, c);
    if (k.cls === 'star') { stars++; assert.ok(k.star && k.p === ((k.W % k.s) + k.s) % k.s, `3x+${c} from ${cycle[0]}`); }
    if (k.cls === 'compound') { comp++; assert.ok(!k.star, `3x+${c} from ${cycle[0]}`); }
    if (k.star && k.W === k.Wfwd) assert.ok(k.balanced, `3x+${c} from ${cycle[0]}`);
  }
  assert.ok(stars > 20 && comp > 20);
});

// ---------- intro: the doubling cylinder ----------
test('doubling cylinder: one turn per octave, every n printed at φ₂(n)', async () => {
  const R = await import('../js/widgets/roll.js');
  for (const p of [1, 2, 4, 8, 16, 32]) assert.ok(Math.abs(R.turnsOfX(p) % 1) < 1e-12);
  for (let n = 1; n <= 200; n++) {
    assert.ok(Math.abs((R.turnsOfX(n) % 1) - C.phi2(n)) < 1e-12, `n=${n}`);
    assert.ok(Math.abs(R.xOfTurns(R.turnsOfX(n)) - n) < 1e-9);
  }
});
