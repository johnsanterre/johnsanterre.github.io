// Buffon's needle: needles thrown on a floor ruled with parallel lines. A needle no longer than the gap crosses a
// line with chance 2 × length ÷ (π × gap), so the share of needles that cross gives an estimate of π.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, D = 0.8, HALF = 1.6, M = 800, BATCH = 100, FALLT = 0.5, SEED = 5, CS = 10;
// The lines sit at whole multiples of the gap d. A needle whose centre is cx across the lines, at angle th to that
// direction, crosses a line when its two ends lie in different gaps.
export const crosses = (cx, th, len, d) => { const r = 0.5 * len * Math.cos(th); return Math.floor((cx - r) / d) !== Math.floor((cx + r) / d); };
export const rule = (len, d) => 2 * len / (Math.PI * d);       // true for a needle no longer than the gap
export default {
  id: 'buffon-needle', group: 'Probability', title: 'Buffon’s needle', blurb: 'Thrown needles that cross a line estimate π.',
  create(k) {
    const ruled = []; for (let j = 0; j <= 4; j++) ruled.push(-HALF + j * D, -2, 0, -HALF + j * D, 2, 0); k.add(k.segs(ruled, 0xffffff, 0.85));
    k.quad(C.grey, 0.07).set(new V3(-2, -2, -0.01), new V3(2, -2, -0.01), new V3(2, 2, -0.01), new V3(-2, 2, -0.01));
    const s = { len: 0.5, n: BATCH, landed: 0, hits: 0, t: 0, seed: SEED, est: 0 };
    // the yellow needle lies between two lines, from the line at x = 0 to the ball, so its length shows against the gap
    const rail = k.rail(new V3(0.2 * D, -2, 0.02), new V3(D, -2, 0.02)), h = k.handle(new V3(0.5, -2, 0.02), C.yellow, { radius: 0.11, constrain: rail.constrain });
    const ref = k.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.04, 0.04).translate(0.5, 0, 0), new THREE.MeshBasicMaterial({ color: C.yellow }))); ref.position.set(0, -2, 0.02);
    const sticks = k.add(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.028, 0.028), new THREE.MeshBasicMaterial({ color: 0xffffff }), M)); sticks.frustumCulled = false;
    const U = new Float64Array(3 * M), land = new Float64Array(M), est = new Float64Array(M / CS), COL = [0x8a93a3, C.pink, 0xffffff].map(c => new THREE.Color(c));
    const Mx = new THREE.Matrix4(), v = new V3(), sc = new V3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ZA = new V3(0, 0, 1), YA = new V3(0, 1, 0); let built = null, drawn = '';
    const toss = (from, to, start) => { for (let i = from; i < to; i++) land[i] = start + (i - from) * 0.008; };
    return {
      hint: 'Slide the yellow ball to set the needle’s length against the gap. Pink needles cross a line.',
      buttons: [{ label: () => s.n < M ? 'Throw ' + BATCH + ' more' : 'Floor is full', act: () => { if (s.n < M) { toss(s.n, s.n + BATCH, s.t + FALLT); s.n += BATCH; } } },
        { label: () => 'Fresh floor', act: () => { s.seed++; s.n = BATCH; toss(0, BATCH, s.t + FALLT); } }],
      s, h,
      chart: () => ({ title: 'Estimate of π as needles land', xlabel: 'Needles on the floor', ylabel: 'Estimate of π', ymin: 2, ymax: 4.5, yn: 5, xmax: M / CS - 1, xticks: [200, 400, 600, 800].map(n => ({ i: n / CS - 1, label: String(n) })),
        series: [{ name: 'This floor', color: css(C.blue), ys: est, n: Math.floor(s.landed / CS) }], lines: [{ y: Math.PI, color: css(C.pink), name: 'π' }] }),
      update(dt) {
        s.t += dt; s.len = h.p.x; ref.scale.x = s.len;
        if (built !== s.seed) { built = s.seed; const g = rng(s.seed); for (let i = 0; i < U.length; i++) U[i] = g(); }
        const key = s.len + '|' + s.seed + '|' + s.n; if (s.landed === s.n && key === drawn) return; drawn = key;
        let landed = 0, hits = 0;
        for (let i = 0; i < s.n; i++) {
          const cx = 4 * D * U[3 * i], th = Math.PI * U[3 * i + 2], tau = land[i] - s.t, down = tau <= 0, hit = crosses(cx, th, s.len, D), f = Math.max(0, tau) / FALLT;
          // an estimate is recorded after every tenth needle; with no crossing yet it has no value, and 99 puts it off the top of the chart
          if (down) { landed++; if (hit) hits++; if (landed % CS === 0) est[landed / CS - 1] = hits ? 2 * s.len * landed / (D * hits) : 99; }
          qa.setFromAxisAngle(ZA, th + 5 * f); qb.setFromAxisAngle(YA, 3 * f); qa.multiply(qb);
          sticks.setMatrixAt(i, Mx.compose(v.set(-HALF + cx, -1.5 + 3 * U[3 * i + 1], 0.02 + 2.2 * (1 - (1 - Math.min(1, f)) ** 2)), qa, sc.set(f > 1 ? 1e-4 : s.len, 1, 1))); sticks.setColorAt(i, COL[down ? (hit ? 1 : 0) : 2]);
        }
        sticks.count = s.n; sticks.instanceMatrix.needsUpdate = true; sticks.instanceColor.needsUpdate = true;
        s.landed = landed; s.hits = hits; s.est = hits ? 2 * s.len * landed / (D * hits) : NaN; k.dirty();
      },
      draw(x) {
        const ratio = s.len / D, row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 560, y); };
        row('Needle length ÷ gap', fmt(ratio), 140, css(C.yellow)); row('Needles on the floor', String(s.landed), 192); row('Needles crossing a line', String(s.hits), 244, css(C.pink));
        row('Share that cross', s.landed ? fmt(s.hits / s.landed, 3) : '', 296, css(C.pink)); row('The rule: 2 × ' + fmt(ratio) + ' ÷ π', fmt(rule(s.len, D), 3), 348);
        x.font = '48px ' + SERIF; x.fillStyle = css(C.blue); x.fillText(s.hits ? 'π ≈ 2 × ' + fmt(ratio) + ' ÷ ' + fmt(s.hits / s.landed, 3) + ' = ' + fmt(s.est, 3) : 'No needle has crossed yet', 44, 422);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['A needle no longer than the gap crosses a line with', 'chance 2 × length ÷ (π × gap): its average reach across', 'the lines, over every angle. Turned round, the share', 'that cross estimates π, with error like 1 ÷ √needles.'].forEach((t, i) => x.fillText(t, 44, 476 + 38 * i));
      },
      reset() { s.seed = SEED; s.n = BATCH; s.t = 0; s.landed = 0; drawn = ''; toss(0, BATCH, -1); h.p.set(0.5, -2, 0.02); k.dirty(); },
      test(T) {
        const o = {}, wait = () => { s.t += 100; T.step(); }, sd = p => 4 * Math.sqrt(p * (1 - p) / M);
        // the rule against a plain average, over 20000 angles, of how far the needle reaches across the lines
        const reach = len => { let t = 0; for (let i = 0; i < 20000; i++) t += Math.min(1, len * Math.abs(Math.cos(Math.PI * (i + 0.5) / 20000)) / D); return t / 20000; };
        o.rule_is_average_reach = [0.2, 0.5, 0.8].every(len => T.near(reach(len), rule(len, D), 1e-6));
        // the crossings recounted from the seed by another test: the centre's distance to the nearest line against half the needle's reach
        const recount = (seed, n, len) => { const g = rng(seed); let c = 0; for (let i = 0; i < n; i++) { const m = (4 * D * g()) % D; g(); if (Math.min(m, D - m) < 0.5 * len * Math.abs(Math.cos(Math.PI * g()))) c++; } return c; };
        T.step(); o.start = s.landed === BATCH && T.near(s.len, 0.5, 1e-9) && s.hits === recount(SEED, BATCH, 0.5) && T.near(s.est * s.hits * D, 2 * s.len * BATCH, 1e-9);
        for (let i = 0; i < 7; i++) T.press(0); o.needles_in_the_air = s.n === M && s.landed < M; wait();
        o.full_floor = s.landed === M && s.hits === recount(SEED, M, 0.5) && Math.abs(s.hits / M - rule(0.5, D)) < sd(rule(0.5, D));
        o.estimates_pi = Math.abs(s.est - Math.PI) < Math.PI * sd(rule(0.5, D)) / (rule(0.5, D) - sd(rule(0.5, D))) && T.near(est[M / CS - 1], s.est, 1e-12);
        const g = rng(77), NN = 200000; let c = 0; for (let i = 0; i < NN; i++) if (crosses(4 * D * g(), Math.PI * g(), 0.6, D)) c++; o.many_needles = Math.abs(2 * 0.6 * NN / (D * c) - Math.PI) < 0.03;
        T.dragTo(h, new V3(5, 0, 1)); T.step(); o.needle_as_long_as_gap = T.near(s.len, D, 1e-9) && T.near(h.p.y, -2) && T.near(rule(s.len, D), 2 / Math.PI, 1e-12) && s.hits === recount(SEED, M, D) && Math.abs(s.hits / M - 2 / Math.PI) < sd(2 / Math.PI);
        T.dragTo(h, new V3(-5, 0, 1)); T.step(); o.shortest_needle = T.near(s.len, 0.2 * D, 1e-9) && s.hits === recount(SEED, M, 0.2 * D);
        T.press(1); o.fresh_floor = s.seed === SEED + 1 && s.n === BATCH && s.landed === 0; wait(); o.fresh_needles_land = s.landed === BATCH && s.hits === recount(SEED + 1, BATCH, 0.2 * D);
        return o;
      },
    };
  },
};
