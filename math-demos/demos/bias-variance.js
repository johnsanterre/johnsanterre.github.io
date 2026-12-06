// Bias and variance: every blue dot is one sample's estimate of the bullseye. Shrinking each estimate toward a guess
// (the green ball) pulls the shots together, which cuts the variance, and drags their centre off the bullseye, which
// adds bias. The total squared error is bias² + variance, and it is smallest part of the way along.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, M = 200, SIG = 0.55, V = SIG * SIG, TZ = 1.0, G0 = [0.7, 1.5], L0 = 0.1, STEPS = 40, WHITE = '#e8eaee';
// m unit shots [dx, dz]: their mean is exactly zero and their mean squared length exactly 1, so the sample obeys the theory to the last digit.
export function shots(seed, m = M) { const r = rng(seed), g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), P = []; let ax = 0, az = 0, q = 0; for (let i = 0; i < m; i++) { P.push([g(), g()]); ax += P[i][0] / m; az += P[i][1] / m; }
  for (const p of P) { p[0] -= ax; p[1] -= az; q += (p[0] ** 2 + p[1] ** 2) / m; } for (const p of P) { p[0] /= Math.sqrt(q); p[1] /= Math.sqrt(q); } return P; }
// Shrinking: move a share lam of the way from the raw estimate to the guess.
export const shrink = (raw, guess, lam) => raw + lam * (guess - raw);
// Expected squared errors of the shrunk estimate. D2 is the squared distance from the guess to the truth, V the raw variance.
export const errors = (lam, D2, V) => ({ bias2: lam * lam * D2, variance: (1 - lam) ** 2 * V, total: lam * lam * D2 + (1 - lam) ** 2 * V });
export const best = (D2, V) => V / (V + D2);              // where the total is smallest
export default {
  id: 'bias-variance', group: 'Statistics', title: 'Bias and variance', blurb: 'Shrink toward a guess: less scatter, more bias.',
  create(k) {
    k.refGrid(2);
    const s = { lam: L0, seed: 1, D2: 0, bias2: 0, variance: 0, total: 0, best: 0, key: '' }, v = new V3(), w = new V3(), Mx = new THREE.Matrix4(); let E = shots(1);
    const rail = k.rail(new V3(-1.5, -2.4, 0), new V3(1.5, -2.4, 0)), hl = k.handle(rail.at(L0), C.yellow, { constrain: rail.constrain }), ll = k.label('shrink', css(C.yellow), { size: 0.8, wide: 1.8, px: 64 });
    const hg = k.handle(new V3(G0[0], 0, G0[1]), C.green, { radius: 0.12, constrain: p => { p.x = Math.max(-1.7, Math.min(1.7, p.x)); p.y = 0; p.z = Math.max(0.1, Math.min(1.9, p.z)); return p; } });
    const rings = [-1.05, 0, TZ, 1.05, 0, TZ, 0, 0, TZ - 1.05, 0, 0, TZ + 1.05]; for (const R of [0.3, 0.6, 0.9]) for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * Math.PI, b = (i + 1) / 48 * 2 * Math.PI; rings.push(R * Math.cos(a), 0, TZ + R * Math.sin(a), R * Math.cos(b), 0, TZ + R * Math.sin(b)); }
    k.add(k.segs(rings, 0x9aa3b2, 0.55)); k.ball(C.white, 0.05).position.set(0, 0, TZ);
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: C.blue }), M); dots.frustumCulled = false; k.add(dots);
    const centre = k.ball(C.pink, 0.075), bias = k.arrow(C.pink, { shaft: 0.03, head: 0.16, headR: 0.07 }), ring = k.dyn(65, C.blue, 1, true), path = k.dyn(2, 0xffffff, 0.4), lg = k.label('guess', css(C.green), { size: 0.8, wide: 1.8, px: 64, upright: true });
    function build() {
      const gx = hg.p.x, gz = hg.p.z, lam = s.lam; let cx = 0, cz = 0, tot = 0, vr = 0; const P = E.map(e => [shrink(SIG * e[0], gx, lam), shrink(TZ + SIG * e[1], gz, lam)]);
      for (const p of P) { cx += p[0] / M; cz += p[1] / M; tot += (p[0] ** 2 + (p[1] - TZ) ** 2) / M; } for (const p of P) vr += ((p[0] - cx) ** 2 + (p[1] - cz) ** 2) / M;
      P.forEach((p, i) => { Mx.makeTranslation(p[0], -0.03, p[1]); dots.setMatrixAt(i, Mx); }); dots.instanceMatrix.needsUpdate = true;
      s.D2 = gx * gx + (gz - TZ) ** 2; s.bias2 = cx * cx + (cz - TZ) ** 2; s.variance = vr; s.total = tot; s.best = best(s.D2, V);   // all measured from the dots themselves
      centre.position.set(cx, -0.06, cz); bias.visible = s.bias2 > 0.004; bias.set(v.set(0, -0.06, TZ), w.copy(centre.position));
      for (let i = 0; i <= 64; i++) { const a = i / 64 * 2 * Math.PI, R = Math.sqrt(vr); ring.put(i, v.set(cx + R * Math.cos(a), -0.06, cz + R * Math.sin(a))); } ring.flush();
      path.put(0, v.set(0, 0, TZ)); path.put(1, hg.p); path.flush(); k.dirty();
    }
    const grid = f => Array.from({ length: STEPS + 1 }, (_, i) => f(errors(i / STEPS, s.D2, V)));
    return {
      hint: 'Slide the yellow ball to shrink every shot toward the guess. Move the green ball to change the guess.',
      buttons: [{ label: () => 'Best shrink', act: () => { hl.p.copy(rail.at(Math.round(s.best * STEPS) / STEPS)); } }, { label: () => 'New shots', act: () => { s.seed++; E = shots(s.seed); s.key = ''; } }],
      s, hl, hg, rail,
      chart: () => ({ title: 'Squared error against shrinking', xlabel: 'Share of the way to the guess', ylabel: 'Squared error', ymin: 0, xmax: STEPS, xticks: [0, 10, 20, 30, 40].map(i => ({ i, label: String(i / STEPS) })),
        series: [{ name: 'Bias²', color: css(C.pink), ys: grid(e => e.bias2), mark: Math.round(s.lam * STEPS) }, { name: 'Variance', color: css(C.blue), ys: grid(e => e.variance), mark: Math.round(s.lam * STEPS) }, { name: 'Total', color: WHITE, ys: grid(e => e.total), mark: Math.round(s.lam * STEPS) }] }),
      update() {
        s.lam = Math.round(rail.t(hl.p) * STEPS) / STEPS; const key = [s.lam, hg.p.x.toFixed(4), hg.p.z.toFixed(4), s.seed].join(); if (key !== s.key) { s.key = key; build(); }
        ll.position.set(hl.p.x, hl.p.y, 0.42); lg.position.set(hg.p.x, 0, hg.p.z + 0.3);
      },
      draw(x) {
        const row = (label, text, y, col = WHITE) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 540, y); }, pc = u => Math.round(u * 100) + '%';
        row('Shrink toward the guess', pc(s.lam), 136, css(C.yellow)); row('Bias²', fmt(s.bias2, 3), 186, css(C.pink)); row('Variance', fmt(s.variance, 3), 236, css(C.blue)); row('Total squared error', fmt(s.total, 3), 286); row('The total is smallest at', pc(s.best), 336);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.lam === 0 ? ['No shrinking: the shots centre on the bullseye, so', 'there is no bias, but they scatter widely. All of', 'the error is variance.'] : s.lam === 1 ? ['Full shrinking: every shot is the guess itself. No', 'scatter at all, and all of the error is bias: the', 'squared distance from the guess to the bullseye.']
          : ['The pink arrow is the bias: how far the centre of', 'the shots sits from the bullseye. The blue ring is', 'their scatter. Total error = bias² + variance.', 'Shrinking trades scatter for bias, and a little', 'shrinking always helps. A better guess earns more', 'shrinking; a worse one, less.']).forEach((l, i) => x.fillText(l, 44, 396 + 38 * i));
      },
      reset() { s.seed = 1; E = shots(1); s.key = ''; hl.p.copy(rail.at(L0)); hg.p.set(G0[0], 0, G0[1]); k.dirty(); },
      test(T) {
        // the three errors again from the raw shots, one coordinate at a time, without the demo's own sums
        const o = {}, D2 = () => hg.p.x ** 2 + (hg.p.z - TZ) ** 2, own = () => { const xs = E.map(e => (1 - s.lam) * SIG * e[0] + s.lam * hg.p.x), zs = E.map(e => (1 - s.lam) * (TZ + SIG * e[1]) + s.lam * hg.p.z), mu = a => a.reduce((p, q) => p + q, 0) / M, va = a => mu(a.map(u => u * u)) - mu(a) ** 2;
          return { bias2: mu(xs) ** 2 + (mu(zs) - TZ) ** 2, variance: va(xs) + va(zs), total: mu(xs.map(u => u * u)) + mu(zs.map(u => (u - TZ) ** 2)) }; };
        const agrees = () => { const a = own(), e = errors(s.lam, D2(), V); return T.near(s.bias2, a.bias2, 1e-9) && T.near(s.variance, a.variance, 1e-9) && T.near(s.total, a.total, 1e-9) && T.near(s.bias2, e.bias2, 1e-9) && T.near(s.variance, e.variance, 1e-9) && T.near(s.total, s.bias2 + s.variance, 1e-9); };
        T.step(); o.total_is_bias2_plus_variance = s.lam === L0 && agrees() && T.near(s.D2, G0[0] ** 2 + (G0[1] - TZ) ** 2, 1e-9);
        T.dragTo(hl, new V3(-9, 0, 1)); T.step(); o.no_shrinking_no_bias = s.lam === 0 && T.near(s.bias2, 0, 1e-12) && T.near(s.total, V, 1e-9) && agrees() && T.near(hl.p.y, -2.4) && T.near(hl.p.z, 0);
        T.dragTo(hl, new V3(9, -2.4, 0)); T.step(); o.full_shrinking_no_variance = s.lam === 1 && T.near(s.variance, 0, 1e-12) && T.near(s.total, D2(), 1e-9) && agrees();
        const tot = grid(e => e.total), arg = tot.indexOf(Math.min(...tot)); T.press(0); const b = V / (V + D2());
        o.best_is_in_between = s.lam === arg / STEPS && Math.abs(s.lam - b) <= 0.5 / STEPS + 1e-12 && b > 0 && b < 1 && s.total < V && s.total < D2() && T.near(errors(b, D2(), V).total, V * D2() / (V + D2()), 1e-12) && agrees();
        o.a_little_shrinking_always_helps = [0.01, 0.5, 4, 100].every(d => errors(0.5 * best(d, V), d, V).total < V && errors(best(d, V), d, V).total <= errors(best(d, V) + 0.01, d, V).total && errors(best(d, V), d, V).total <= errors(best(d, V) - 0.01, d, V).total);
        T.dragTo(hg, new V3(0, 1, TZ)); T.step(); o.a_perfect_guess_earns_full_shrinking = T.near(s.D2, 0, 1e-12) && T.near(s.best, 1, 1e-12) && T.near(hg.p.y, 0) && agrees();
        T.dragTo(hg, new V3(-9, 0, 9)); T.step(); const far = s.best; T.press(1); o.a_bad_guess_earns_little_and_new_shots_agree = T.near(hg.p.x, -1.7) && T.near(hg.p.z, 1.9) && far < 0.1 && s.seed === 2 && agrees();
        return o;
      },
    };
  },
};
