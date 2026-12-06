// Regression to the mean: 400 people take two tests whose scores have correlation r. The pink group is picked for its
// first score. On the second test the same people sit closer to the average, about r times as far out, because the
// luck in the first score does not repeat. Nothing pushes them back.
import { THREE, C, css, fmt, rng, Phi, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 400, S = 0.36, ZC = 1.1, YC = -0.6, CMAX = 2.5, R0 = 0.5, C0 = 1, Z = u => Math.max(0.02, Math.min(2.18, ZC + S * u));
// Two columns of standard scores: each has mean 0 and spread 1, and the two have no correlation at all (made exact).
export function scores(seed, n = N) {
  const r = rng(seed), g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), a = [], b = []; for (let i = 0; i < n; i++) { a.push(g()); b.push(g()); }
  const std = v => { let m = 0, q = 0; for (const x of v) m += x / n; for (let i = 0; i < n; i++) { v[i] -= m; q += v[i] ** 2 / n; } for (let i = 0; i < n; i++) v[i] /= Math.sqrt(q); };
  std(a); std(b); let d = 0; for (let i = 0; i < n; i++) d += a[i] * b[i] / n; for (let i = 0; i < n; i++) b[i] -= d * a[i]; std(b); return { a, b };
}
// The second score: r of the first score plus fresh luck, which makes the correlation between the two exactly r.
export const second = (a, b, r) => r * a + Math.sqrt(1 - r * r) * b;
export default {
  id: 'regression-to-mean', group: 'Statistics', title: 'Regression to the mean', blurb: 'The best first time are less extreme next time.',
  create(k) {
    k.refGrid(2);
    const s = { r: R0, c: C0, side: 1, n: 0, m1: 0, m2: 0, key: '' }, { a, b } = scores(4), Mx = new THREE.Matrix4(), col = new THREE.Color(), v = new V3(), w = new V3();
    const rail = k.rail(new V3(-1.5, -1.6, 0), new V3(1.5, -1.6, 0)), hr = k.handle(rail.at(R0), C.yellow, { constrain: rail.constrain }), lr = k.label('r', css(C.yellow), { size: 0.8 });
    const hc = k.handle(new V3(S * C0, YC, 0), C.pink, { radius: 0.12, constrain: p => { p.x = Math.max(-S * CMAX, Math.min(S * CMAX, p.x)); p.y = YC; p.z = 0; return p; } });
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), N); dots.frustumCulled = false; k.add(dots);
    // the picture stands on a wall: first score to the right, second score upward, both measured from the average
    const E = 2.9 * S; k.add(k.segs([-E, 0, ZC, E, 0, ZC, 0, 0, ZC - E, 0, 0, ZC + E], 0x9aa3b2, 0.6)); k.add(k.segs([-E, 0, ZC - E, E, 0, ZC + E], 0xffffff, 0.7));
    const trend = k.dyn(2, C.yellow, 1), cut = k.quad(C.pink, 0.12), was = k.ball(C.white, 0.06), now = k.ball(C.pink, 0.08), fall = k.arrow(C.pink, { shaft: 0.03, head: 0.14, headR: 0.07 });
    k.label('first score', '#9aa3b2', { size: 0.8, wide: 2.4, px: 64, upright: true }).position.set(E + 0.55, 0, ZC - 0.05); k.label('second score', '#9aa3b2', { size: 0.8, wide: 2.6, px: 64, upright: true }).position.set(0, 0, ZC + E + 0.18);
    function build() {
      let n = 0, m1 = 0, m2 = 0;
      for (let i = 0; i < N; i++) {
        const y = second(a[i], b[i], s.r), inGroup = s.side > 0 ? a[i] > s.c : a[i] < s.c; if (inGroup) { n++; m1 += a[i]; m2 += y; }
        Mx.makeTranslation(S * a[i], inGroup ? -0.02 : 0, Z(y)); dots.setMatrixAt(i, Mx); dots.setColorAt(i, col.setHex(inGroup ? C.pink : 0x4f7f96));
      }
      dots.instanceMatrix.needsUpdate = dots.instanceColor.needsUpdate = true; s.n = n; s.m1 = n ? m1 / n : 0; s.m2 = n ? m2 / n : 0;
      trend.put(0, v.set(-E, -0.01, ZC - E * s.r)); trend.put(1, v.set(E, -0.01, ZC + E * s.r)); trend.flush();
      const xc = S * s.c; cut.set(new V3(xc, YC, 0), new V3(xc, 0.05, 0), new V3(xc, 0.05, 2.15), new V3(xc, YC, 2.15));
      was.position.set(S * s.m1, -0.06, ZC + S * s.m1); now.position.set(S * s.m1, -0.06, ZC + S * s.m2); was.visible = now.visible = fall.visible = n > 0; fall.set(v.copy(was.position), w.copy(now.position)); k.dirty();
    }
    return {
      hint: 'Slide the yellow ball to set the correlation r. Slide the pink ball to choose who counts as the best.',
      buttons: [{ label: () => s.side > 0 ? 'Pick the worst' : 'Pick the best', act: () => { s.side = -s.side; hc.p.x = -hc.p.x; } }],
      s, hr, hc, rail,
      update() { s.r = Math.round(rail.t(hr.p) * 100) / 100; s.c = hc.p.x / S; const key = s.r + '|' + s.c.toFixed(4) + '|' + s.side; if (key !== s.key) { s.key = key; build(); } lr.position.set(hr.p.x, hr.p.y, 0.42); },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 560, y); };
        row('Correlation r', fmt(s.r), 136, css(C.yellow)); row('People in the pink group', String(s.n), 186, css(C.pink));
        row('Their mean on the first test', s.n ? fmt(s.m1) : 'nobody', 236); row('Their mean on the second', s.n ? fmt(s.m2) : 'nobody', 286, css(C.pink)); row('Second ÷ first', s.n ? fmt(s.m2 / s.m1) : 'nobody', 336);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.r === 1 ? ['With r = 1 the first score has no luck in it, so', 'everybody repeats it exactly and nobody moves.'] : s.r === 0 ? ['With r = 0 the first score is all luck, so the pink', 'group lands on the average, give or take chance.']
          : ['Each dot is a person: first score to the right,', 'second score upward, both counted in spreads from', 'the average. On the white line the two are equal.', 'The pink group was picked for a first score that', 'was part luck. Luck does not repeat, so the group', 'ends about r as far from the average: the pink arrow.']).forEach((l, i) => x.fillText(l, 44, 396 + 38 * i));
      },
      reset() { s.side = 1; s.key = ''; hr.p.copy(rail.at(R0)); hc.p.set(S * C0, YC, 0); k.dirty(); },
      test(T) {
        const o = {}, ys = () => a.map((u, i) => second(u, b[i], s.r)), corr = (p, q) => { const n = p.length; let sp = 0, sq = 0, spp = 0, sqq = 0, spq = 0; for (let i = 0; i < n; i++) { sp += p[i]; sq += q[i]; spp += p[i] * p[i]; sqq += q[i] * q[i]; spq += p[i] * q[i]; } return (n * spq - sp * sq) / Math.sqrt((n * spp - sp * sp) * (n * sqq - sq * sq)); };
        const group = keep => { const y = ys(); let n = 0, m1 = 0, m2 = 0; a.forEach((u, i) => { if (keep(u)) { n++; m1 += u; m2 += y[i]; } }); return { n, m1: m1 / n, m2: m2 / n }; };
        T.step(); let g = group(u => u > 1); o.correlation_is_what_the_ball_says = s.r === 0.5 && T.near(corr(a, ys()), 0.5, 1e-9) && T.near(corr(a, b), 0, 1e-9);
        o.best_group_falls_back = s.n === g.n && s.n > 40 && T.near(s.m1, g.m1, 1e-9) && T.near(s.m2, g.m2, 1e-9) && s.m2 > 0 && s.m2 < s.m1 && Math.abs(s.m2 - 0.5 * s.m1) < 3 * Math.sqrt(0.75 / s.n);   // the luck left in the group's mean has spread √(1 − r²) / √n
        // a large population against the textbook: the mean of a standard score above c is the bell's height at c over the tail's area
        const big = scores(9, 40000); let n = 0, m1 = 0, m2 = 0; big.a.forEach((u, i) => { if (u > 1) { n++; m1 += u; m2 += second(u, big.b[i], 0.3); } });
        o.large_sample_keeps_r_of_the_lead = T.near(m1 / n, Math.exp(-0.5) / Math.sqrt(2 * Math.PI) / (1 - Phi(1)), 0.03) && T.near(m2 / m1, 0.3, 0.03) && T.near(n / 40000, 1 - Phi(1), 0.006);
        T.dragTo(hr, new V3(5, -2, 1)); T.step(); o.perfect_correlation_nobody_moves = s.r === 1 && T.near(s.m2, s.m1, 1e-12) && T.near(corr(a, ys()), 1, 1e-9) && T.near(hr.p.y, -1.6) && T.near(hr.p.z, 0);
        T.dragTo(hr, new V3(-5, -1.6, 0)); T.step(); o.no_correlation_lands_on_average = s.r === 0 && Math.abs(s.m2) < 3 / Math.sqrt(s.n) && T.near(corr(a, ys()), 0, 1e-9);
        T.dragTo(hr, rail.at(0.7)); T.press(0); g = group(u => u < -1); o.worst_group_rises = s.side === -1 && T.near(s.c, -1, 1e-9) && s.n === g.n && T.near(s.m2, g.m2, 1e-9) && s.m1 < s.m2 && s.m2 < 0;
        T.dragTo(hc, new V3(-9, 1, 1)); T.step(); o.cut_stays_on_its_line = T.near(hc.p.x, -S * CMAX) && T.near(hc.p.y, YC) && T.near(hc.p.z, 0) && s.n < 10;
        return o;
      },
    };
  },
};
