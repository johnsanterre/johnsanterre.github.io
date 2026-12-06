// Galton board: balls fall through rows of pegs and go right at each peg with a chance the viewer sets.
// The bin a ball reaches is its number of rights, so the pile takes the binomial shape, and with many rows a bell.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, M = 300, NMAX = 12, NMIN = 3, GAP = 0.03, FALL = 0.15, DROP = 3, ZT = 1.7, ZB = -1.9, HB = 1.4, SEED = 7;
// The chance of each bin after n rows, found by passing the chances down the pegs row by row.
export function binom(n, p) { let c = [1]; for (let r = 0; r < n; r++) { const d = new Array(r + 2).fill(0); c.forEach((v, j) => { d[j] += v * (1 - p); d[j + 1] += v * p; }); c = d; } return c; }
// The bell curve with the same mean n p and the same spread sqrt(n p (1 - p)).
export const bell = (x, n, p) => { const sd = Math.sqrt(n * p * (1 - p)); return Math.exp(-((x - n * p) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI)); };
export default {
  id: 'galton-board', group: 'Probability', title: 'Galton board', blurb: 'Balls bounce through pegs and pile into a bell.',
  create(k) {
    k.add(k.segs([-2, 0, ZB, 2, 0, ZB], 0x9aa3b2, 0.6));
    const s = { p: 0.5, n: 0, t: 0, seed: SEED, landed: 0, mean: 0, sd: 0, gap: 0, top: 1, pmf: [] }, cnt = new Int32Array(NMAX + 1);
    const rp = k.rail(new V3(-1.9, -1.2, ZB), new V3(-0.3, -1.2, ZB)), rn = k.rail(new V3(0.3, -1.2, ZB), new V3(1.9, -1.2, ZB));
    const hp = k.handle(rp.at(0.5), C.yellow, { constrain: rp.constrain }), hn = k.handle(rn.at(5 / 9), C.teal, { constrain: rn.constrain });
    const lp = k.label('chance of right', css(C.yellow), { size: 0.6, wide: 3, px: 60, upright: true }), ln = k.label('rows', css(C.teal), { size: 0.6, wide: 1.5, px: 60, upright: true });
    const U = new Float64Array(M * NMAX), ball = new THREE.SphereGeometry(1, 10, 8), mat = c => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.35 });
    const inst = (g, c, n) => { const m = new THREE.InstancedMesh(g, mat(c), n); m.frustumCulled = false; return k.add(m); };
    const pegs = inst(ball, C.grey, NMAX * (NMAX + 1) / 2), fly = inst(ball, C.blue, M), bars = inst(new THREE.BoxGeometry(1, 0.12, 1).translate(0, 0, 0.5), C.blue, NMAX + 1);
    const rule = k.dyn(2 * NMAX + 2, C.pink), curve = k.dyn(61, C.white, 0.7, true), Mx = new THREE.Matrix4(), v = new V3(); let built = null;
    const dx = () => Math.min(0.5, 3.8 / (s.n + 1)), dz = () => Math.min(0.3, 1.7 / s.n);
    const rights = (b, r) => { let j = 0; for (let i = 0; i < r; i++) if (U[b * NMAX + i] < s.p) j++; return j; };
    // Where ball b is after q rows: on a peg at each whole q, hopping half a gap left or right between, then dropping into its bin.
    function where(b, q, out) {
      const n = s.n, r = Math.max(0, Math.min(n, Math.floor(q))), f = Math.max(0, Math.min(1, q - r)), j = rights(b, r), side = r < n ? rights(b, r + 1) - j - 0.5 : 0;
      const z = q < 0 ? ZT - q * dz() : r < n ? ZT - (r + f) * dz() + 1.6 * dz() * f * (1 - f) : ZT - n * dz() + (ZB - ZT + n * dz()) * Math.min(1, (q - n) / DROP) ** 2;
      return out.set((j - r / 2 + side * f) * dx(), -0.07, z + 0.08);
    }
    function build() {
      if (built !== s.seed) { built = s.seed; const r = rng(s.seed); for (let i = 0; i < U.length; i++) U[i] = r(); }
      const n = s.n; let i = 0; for (let r = 0; r < n; r++) for (let j = 0; j <= r; j++) { Mx.makeScale(0.03, 0.03, 0.03).setPosition((j - r / 2) * dx(), 0, ZT - r * dz()); pegs.setMatrixAt(i++, Mx); }
      pegs.count = i; pegs.instanceMatrix.needsUpdate = true; s.pmf = binom(n, s.p); s.top = Math.max(...s.pmf); s.gap = Math.max(...s.pmf.map((q, j) => Math.abs(q - bell(j, n, s.p))));
      s.pmf.forEach((q, j) => { rule.put(2 * j, v.set((j - n / 2 - 0.45) * dx(), -0.08, ZB + HB * q / s.top)); rule.put(2 * j + 1, v.set((j - n / 2 + 0.45) * dx(), -0.08, ZB + HB * q / s.top)); }); rule.flush(2 * n + 2);
      for (let a = 0; a <= 60; a++) { const x = -0.5 + (n + 1) * a / 60; curve.put(a, v.set((x - n / 2) * dx(), -0.08, ZB + HB * bell(x, n, s.p) / s.top)); } curve.flush(61);
    }
    return {
      hint: 'Slide the yellow ball to set the chance of going right at each peg, and the teal ball to set the rows.',
      buttons: [{ label: () => 'Pour again', act: () => { s.seed++; s.t = 0; } }],
      s, cnt, hp, hn, where,
      update(dt) {
        const p0 = 0.1 + 0.8 * rp.t(hp.p), p = Math.abs(p0 - 0.5) < 0.015 ? 0.5 : p0, n = NMIN + Math.round(rn.t(hn.p) * (NMAX - NMIN));
        if (p !== s.p || n !== s.n || built !== s.seed) { s.p = p; s.n = n; build(); }
        s.t += dt; const life = (n + 1 + DROP) * FALL, first = Math.max(0, Math.min(M, Math.floor((s.t - life) / GAP) + 1)), last = Math.min(M - 1, Math.floor(s.t / GAP));
        cnt.fill(0); let sum = 0, sq = 0, c = 0; for (let b = 0; b < first; b++) { const j = rights(b, n); cnt[j]++; sum += j; sq += j * j; }
        s.landed = first; s.mean = first ? sum / first : 0; s.sd = first ? Math.sqrt(Math.max(0, sq / first - s.mean ** 2)) : 0;
        for (let b = first; b <= last; b++) { where(b, (s.t - b * GAP) / FALL - 1, v); Mx.makeScale(0.05, 0.05, 0.05).setPosition(v); fly.setMatrixAt(c++, Mx); } fly.count = c; fly.instanceMatrix.needsUpdate = true;
        for (let j = 0; j <= n; j++) { Mx.makeScale(0.86 * dx(), 1, Math.max(1e-4, HB * cnt[j] / M / s.top)).setPosition((j - n / 2) * dx(), 0, ZB); bars.setMatrixAt(j, Mx); } bars.count = n + 1; bars.instanceMatrix.needsUpdate = true;
        lp.position.set(hp.p.x, hp.p.y, ZB + 0.36); ln.position.set(hn.p.x, hn.p.y, ZB + 0.36); k.dirty();
      },
      draw(x) {
        const n = s.n, p = s.p, row = (label, a, y, col = '#e8eaee', b) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(a, 440, y); if (b) { x.fillStyle = css(C.pink); x.fillText(b, 600, y); } };
        row('Chance of going right', fmt(p), 140, css(C.yellow)); row('Rows of pegs', String(n), 192, css(C.teal)); row('Balls landed', s.landed + ' of ' + M, 244);
        x.font = '26px ' + SANS; x.fillStyle = css(C.blue); x.fillText('the pile', 440, 296); x.fillStyle = css(C.pink); x.fillText('the rule', 600, 296);
        row('Average bin', s.landed ? fmt(s.mean) : '', 340, css(C.blue), fmt(n * p)); row('Spread across bins', s.landed ? fmt(s.sd) : '', 392, css(C.blue), fmt(Math.sqrt(n * p * (1 - p))));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['A ball that goes right k times lands in bin k. The pink', 'marks count the paths to each bin: the binomial rule,', 'with average rows × chance. The white curve is the bell', 'with the same average and spread; here it misses the', 'pink marks by at most ' + fmt(s.gap, 3) + '.'].forEach((t, i) => x.fillText(t, 44, 456 + 38 * i));
      },
      reset() { s.seed = SEED; s.t = 0; hp.p.copy(rp.at(0.5)); hn.p.copy(rn.at(5 / 9)); k.dirty(); },
      test(T) {
        const o = {}, fact = m => m < 2 ? 1 : m * fact(m - 1), choose = (n, j) => fact(n) / fact(j) / fact(n - j), form = (n, p, j) => choose(n, j) * p ** j * (1 - p) ** (n - j);
        // the balls recounted straight from the seed: a ball's bin is how many of its first n numbers fall below p
        const recount = (seed, n, p) => { const g = rng(seed), c = new Array(n + 1).fill(0); for (let b = 0; b < M; b++) { let j = 0; for (let i = 0; i < NMAX; i++) { const u = g(); if (i < n && u < p) j++; } c[j]++; } return c; };
        const same = (seed, n, p) => recount(seed, n, p).every((c, j) => c === cnt[j]);
        T.step(); o.binomial_rule = [3, 8, 12].every(n => [0.2, 0.5, 0.9].every(p => binom(n, p).every((q, j) => T.near(q, form(n, p, j), 1e-12))));
        o.starts_empty = s.landed === 0 && s.n === 8 && s.p === 0.5 && T.near(s.pmf[4], 70 / 256, 1e-12);
        // a ball sits on a peg at every row, and each row moves it half a gap left or right
        const a = new V3(), b = new V3(), g5 = rng(SEED), u5 = []; let hops = true; for (let i = 0; i < 6 * NMAX; i++) u5.push(g5());
        for (let r = 0; r < 8; r++) { where(5, r, a); where(5, r + 1, b); if (!T.near(Math.abs(b.x - a.x), 0.5 * 3.8 / 9, 1e-9)) hops = false; }
        o.half_gap_each_row = hops && T.near(where(5, 0, a).x, 0) && T.near(where(5, 8, a).x, (u5.slice(5 * NMAX, 5 * NMAX + 8).filter(u => u < 0.5).length - 4) * 3.8 / 9, 1e-9);
        s.t = 1e3; T.step(); o.every_ball_counted = s.landed === M && same(SEED, 8, 0.5) && cnt.reduce((x, y) => x + y) === M;
        o.pile_near_rule = Math.abs(s.mean - 4) < 4 * Math.sqrt(2 / M) && T.near(s.sd, Math.sqrt(2), 0.25);
        const gapOf = (n, p) => Math.max(...[...Array(n + 1).keys()].map(j => Math.abs(form(n, p, j) - bell(j, n, p))));
        o.bell_gap = T.near(s.gap, gapOf(8, 0.5), 1e-12) && gapOf(12, 0.5) < gapOf(8, 0.5) && gapOf(8, 0.5) < gapOf(3, 0.5) && s.gap < 0.01;
        T.dragTo(hp, new V3(9, 0, 0)); T.step(); o.uneven_chance = T.near(s.p, 0.9, 1e-12) && T.near(hp.p.y, -1.2) && T.near(hp.p.z, ZB) && same(SEED, 8, 0.9) && Math.abs(s.mean - 7.2) < 4 * Math.sqrt(0.72 / M);
        T.dragTo(hn, new V3(9, 0, 0)); T.step(); o.twelve_rows = s.n === 12 && pegs.count === 78 && bars.count === 13 && same(SEED, 12, 0.9) && T.near(s.pmf.reduce((x, y) => x + y), 1, 1e-12);
        T.dragTo(hp, rp.at(0.51)); T.step(); o.snaps_to_even = s.p === 0.5 && Math.abs(s.mean - 6) < 4 * Math.sqrt(3 / M);
        T.press(0); o.pour_again = s.seed === SEED + 1 && s.landed === 0 && fly.count >= 1;
        return o;
      },
    };
  },
};
