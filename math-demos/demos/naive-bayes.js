// Naive Bayes: two classes, two features. The naive model reads one feature at a time (the bells on the two walls)
// and adds the evidence from each as if they were independent. When the features are correlated they repeat each
// other, the honest total is smaller, and the naive answer is too sure.
import { THREE, C, css, fmt, rng, sigmoid, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, M = 0.6, SD = 0.7, NP = 40, SC = 0.27, LIM = 1.5, HB = 2.1, RMAX = 0.9, Q0 = [0.7, 0.4], R0 = 2 / 3;
const lpdf = (v, m) => -((v - m) ** 2) / (2 * SD * SD) - Math.log(SD * Math.sqrt(2 * Math.PI));
// What one feature says for red: the log of red's bell over blue's bell at that feature's value. Red sits at (M, M), blue at (-M, -M).
export const evidence = v => lpdf(v, M) - lpdf(v, -M);
export const naive = (x, y) => evidence(x) + evidence(y);
// The honest log odds use the two-feature bells with their correlation rho (the inverse covariance does the work).
export function exact(x, y, rho) { const q = (dx, dy) => (dx * dx - 2 * rho * dx * dy + dy * dy) / (2 * SD * SD * (1 - rho * rho)); return q(x + M, y + M) - q(x - M, y - M); }
export const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export default {
  id: 'naive-bayes', group: 'ML: models', title: 'Naive Bayes', blurb: 'Evidence added one feature at a time.',
  create(k) {
    k.refGrid(2);
    const s = { rho: 0, e1: 0, e2: 0, sum: 0, ex: 0, built: -1, pts: [[], []] }, flat = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = 0; return v; };
    const q = k.handle(new V3(Q0[0], Q0[1], 0), C.yellow, { radius: 0.12, constrain: flat });
    const rail = k.rail(new V3(-1.2, -2.4, 0), new V3(1.2, -2.4, 0)), hr = k.handle(rail.at(R0), C.grey, { radius: 0.12, constrain: rail.constrain });
    k.label('correlation', '#e8eaee', { size: 0.6, wide: 2.4, px: 56, upright: true }).position.set(0, -2.4, -0.3);
    k.label('feature x alone', '#ffffff', { size: 0.8, wide: 3, px: 54, upright: true }).position.set(0, 2, 1.6); k.label('feature y alone', css(C.pink), { size: 0.8, wide: 3, px: 54, upright: true }).position.set(-2, -0.2, 1.6);
    // the bells of each feature alone: feature x on the back wall, feature y on the left wall
    const bell = (m, wall) => { const p = []; for (let i = 0; i < 80; i++) for (const u of [i, i + 1]) { const v = -2 + 4 * u / 80, z = HB * Math.exp(lpdf(v, m)); wall ? p.push(-2, v, z) : p.push(v, 2, z); } return p; };
    for (const wall of [0, 1]) { k.add(k.segs(bell(M, wall), C.red)); k.add(k.segs(bell(-M, wall), C.blue)); }
    const Z = (() => { const r = rng(11); return [0, 1].map(() => Array.from({ length: NP }, () => [gauss(r), gauss(r)])); })(), mat = new THREE.Matrix4();
    const clouds = [C.red, C.blue].map(c => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: c }), NP); m.frustumCulled = false; return k.add(m); });
    const ax = k.arrow(C.white, { shaft: 0.04, head: 0.16, headR: 0.09 }), ay = k.arrow(C.pink, { shaft: 0.04, head: 0.16, headR: 0.09 }), ah = k.arrow(C.green, { shaft: 0.04, head: 0.16, headR: 0.09 });
    const drops = k.dyn(4, C.white, 0.8), dropy = k.dyn(4, C.pink, 0.8), level = k.dyn(2, 0xffffff, 0.7), a = new V3(), b = new V3();
    return {
      hint: 'Move the yellow ball to ask about a point. Slide the grey ball to make the two features move together.',
      buttons: [],
      s, q, hr, rail,
      update() {
        s.rho = RMAX * rail.t(hr.p); const x = q.p.x, y = q.p.y;
        if (s.rho !== s.built) {                        // the same eighty draws, bent to the correlation asked for
          s.built = s.rho; const c = Math.sqrt(1 - s.rho * s.rho);
          clouds.forEach((m, j) => { const sg = j ? -1 : 1; Z[j].forEach(([z1, z2], i) => { const px = sg * M + SD * z1, py = sg * M + SD * (s.rho * z1 + c * z2); s.pts[j][i] = [px, py];
            if (Math.abs(px) > 2 || Math.abs(py) > 2) mat.makeScale(0, 0, 0); else mat.makeTranslation(px, py, 0.03); m.setMatrixAt(i, mat); }); m.instanceMatrix.needsUpdate = true; });
        }
        s.e1 = evidence(x); s.e2 = evidence(y); s.sum = naive(x, y); s.ex = exact(x, y, s.rho);
        // the naive stack: x's evidence, then y's on top of it; beside it the honest total
        ax.set(a.set(x, y, 0), b.set(x, y, SC * s.e1)); ay.set(a.set(x + 0.09, y, SC * s.e1), b.set(x + 0.09, y, SC * s.sum)); ah.set(a.set(x - 0.3, y, 0), b.set(x - 0.3, y, SC * s.ex));
        level.put(0, a.set(x - 0.42, y, SC * s.sum)); level.put(1, b.set(x + 0.2, y, SC * s.sum)); level.flush(2);
        drops.put(0, a.set(x, y, 0)); drops.put(1, b.set(x, 2, 0)); drops.put(2, b); drops.put(3, a.set(x, 2, HB * Math.exp(Math.max(lpdf(x, M), lpdf(x, -M))))); drops.flush(4);
        dropy.put(0, a.set(x, y, 0)); dropy.put(1, b.set(-2, y, 0)); dropy.put(2, b); dropy.put(3, a.set(-2, y, HB * Math.exp(Math.max(lpdf(y, M), lpdf(y, -M))))); dropy.flush(4);
        k.dirty();
      },
      draw(x) {
        const row = (label, v, y, col, p) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(fmt(v), 380, y); if (p) x.fillText('P(red) ' + fmt(sigmoid(v), 3), 500, y); };
        row('Evidence from x', s.e1, 138, '#ffffff'); row('Evidence from y', s.e2, 188, css(C.pink)); row('Naive sum', s.sum, 248, '#ffffff', true); row('Honest total', s.ex, 298, css(C.green), true); row('Correlation', s.rho, 358, '#e8eaee');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const sure = Math.abs(sigmoid(s.sum) - 0.5) - Math.abs(sigmoid(s.ex) - 0.5);
        (s.rho < 0.02 ? ['Evidence is the log of red’s bell over blue’s bell,', 'one feature at a time: above zero favours red.', 'With no correlation the features are separate news,', 'so adding them is exactly right.']
          : ['Evidence is the log of red’s bell over blue’s bell,', 'one feature at a time. The wall bells never change', 'with the correlation, so the naive sum cannot either.', 'But the features now repeat each other: here the', 'honest total is the sum divided by 1 + correlation.']).forEach((l, i) => x.fillText(l, 44, 418 + 38 * i));
        if (s.rho >= 0.02) { x.fillStyle = css(C.yellow); x.fillText(sure > 0.0005 ? 'Naive Bayes is too sure by ' + fmt(sure, 3) + ' in probability.' : 'On the tie line both say one half.', 44, 612); }
      },
      reset() { q.p.set(Q0[0], Q0[1], 0); hr.p.copy(rail.at(R0)); k.dirty(); },
      test(T) {
        const o = {}, pdf1 = (v, m) => Math.exp(-((v - m) ** 2) / (2 * SD * SD)) / (SD * Math.sqrt(2 * Math.PI));
        const pdf2 = (x, y, m, r) => { const dx = (x - m) / SD, dy = (y - m) / SD; return Math.exp(-(dx * dx - 2 * r * dx * dy + dy * dy) / (2 * (1 - r * r))) / (2 * Math.PI * SD * SD * Math.sqrt(1 - r * r)); };
        T.dragTo(q, new V3(0.8, 0.3, 1)); T.step(); o.on_floor = q.p.z === 0 && T.near(q.p.x, 0.8);
        o.sum_of_parts = T.near(s.e1 + s.e2, s.sum, 1e-12) && T.near(s.sum, Math.log(pdf1(0.8, M) * pdf1(0.3, M) / (pdf1(0.8, -M) * pdf1(0.3, -M))), 1e-9);
        o.honest_from_density = T.near(s.rho, 0.6, 1e-9) && T.near(s.ex, Math.log(pdf2(0.8, 0.3, M, 0.6) / pdf2(0.8, 0.3, -M, 0.6)), 1e-9);
        o.too_sure_by_1_plus_rho = T.near(s.sum, 1.6 * s.ex, 1e-9) && sigmoid(s.sum) > sigmoid(s.ex) + 0.05;
        // a simulation of the correlated classes: near (0.5, 0.5) the share that is red matches the honest answer, not the naive one
        const r = rng(3), c = Math.sqrt(1 - 0.81); let red = 0, all = 0;
        for (let i = 0; i < 60000; i++) { const sg = i % 2 ? -1 : 1, z1 = gauss(r), z2 = gauss(r), px = sg * M + SD * z1, py = sg * M + SD * (0.9 * z1 + c * z2); if (Math.abs(px - 0.5) < 0.1 && Math.abs(py - 0.5) < 0.1) { all++; if (sg > 0) red++; } }
        o.simulation_agrees = all > 500 && Math.abs(red / all - sigmoid(exact(0.5, 0.5, 0.9))) < 0.04 && sigmoid(naive(0.5, 0.5)) - red / all > 0.08;
        T.dragTo(hr, rail.at(0)); T.step(); o.independent_is_exact = s.rho === 0 && T.near(s.sum, s.ex, 1e-12);
        T.dragTo(hr, new V3(9, -2.4, 0)); T.step(); o.rail_end = T.near(s.rho, RMAX, 1e-9) && T.near(hr.p.x, 1.2);
        const mean = v => v.reduce((p, w) => p + w, 0) / v.length, xs = s.pts[0].map(p => p[0]), ys = s.pts[0].map(p => p[1]), mx = mean(xs), my = mean(ys);
        const corr = mean(xs.map((v, i) => (v - mx) * (ys[i] - my))) / Math.sqrt(mean(xs.map(v => (v - mx) ** 2)) * mean(ys.map(v => (v - my) ** 2))); o.cloud_has_the_correlation = Math.abs(corr - RMAX) < 0.08;
        T.dragTo(q, new V3(0.7, -0.7, 0)); T.step(); o.tie_line = T.near(s.sum, 0, 1e-9) && T.near(s.ex, 0, 1e-9);
        return o;
      },
    };
  },
};
