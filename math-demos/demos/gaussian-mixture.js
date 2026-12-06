// Mixture of Gaussians: forty unlabelled points and two bells. Each point is shared between the bells in proportion
// to their heights there (its colour shows the split). A round refits each bell to its share of the points, and no
// round can lower the log likelihood.
import { THREE, C, css, fmt, rng, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 40, S0 = 0.7, HS = 2, STARTS = [[-1.4, -1.2], [-0.9, 1.5]], TRUE = [{ c: [0.7, 0.5], th: 0.6, sd: [0.6, 0.2] }, { c: [-0.7, -0.5], th: 2.1, sd: [0.55, 0.22] }];
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export function points(seed) { const r = rng(seed), out = []; for (let i = 0; i < N; i++) { const g = TRUE[i % 2], u = g.sd[0] * gauss(r), v = g.sd[1] * gauss(r); out.push(clampBox(new V3(g.c[0] + u * Math.cos(g.th) - v * Math.sin(g.th), g.c[1] + u * Math.sin(g.th) + v * Math.cos(g.th), 0), 1.9)); } return out; }
// A bell is { w, mx, my, a, b, c }: its weight, its centre and its spread [[a, b], [b, c]].
export const dens = (g, x, y) => { const det = g.a * g.c - g.b * g.b, dx = x - g.mx, dy = y - g.my; return Math.exp(-(g.c * dx * dx - 2 * g.b * dx * dy + g.a * dy * dy) / (2 * det)) / (2 * Math.PI * Math.sqrt(det)); };
export const share = (gs, x, y) => { const p = gs[0].w * dens(gs[0], x, y), q = gs[1].w * dens(gs[1], x, y); return p + q > 0 ? p / (p + q) : 0.5; };   // the first bell's share of a point
export const loglik = (gs, pts) => pts.reduce((s, p) => s + Math.log(Math.max(1e-300, gs[0].w * dens(gs[0], p.x, p.y) + gs[1].w * dens(gs[1], p.x, p.y))), 0) / pts.length;
// One round: share every point, then give each bell the weight, centre and spread of its share. A bell squeezed onto a line is given a little width.
export function round(gs, pts) {
  const r = pts.map(p => share(gs, p.x, p.y));
  return gs.map((g, j) => {
    let n = 0, mx = 0, my = 0, a = 0, b = 0, c = 0; const q = i => j ? 1 - r[i] : r[i];
    pts.forEach((p, i) => { n += q(i); mx += q(i) * p.x; my += q(i) * p.y; }); if (n < 1e-9) return g; mx /= n; my /= n;
    pts.forEach((p, i) => { const dx = p.x - mx, dy = p.y - my; a += q(i) * dx * dx; b += q(i) * dx * dy; c += q(i) * dy * dy; }); a /= n; b /= n; c /= n;
    if (a * c - b * b < 1e-6) { a += 1e-3; c += 1e-3; } return { w: n / pts.length, mx, my, a, b, c };
  });
}
const fresh = (mx, my) => ({ w: 0.5, mx, my, a: S0 * S0, b: 0, c: S0 * S0 });
export default {
  id: 'gaussian-mixture', group: 'ML: models', title: 'Mixture of Gaussians', blurb: 'Share the points between two bells, then refit.',
  create(k) {
    k.refGrid(2);
    const s = { seed: 4, rounds: 0, ll: 0, settled: false, built: '' }, hist = [], KC = [C.red, C.blue]; let pts = points(s.seed), gs = STARTS.map(p => fresh(...p));
    const hs = STARTS.map((p, j) => k.handle(new V3(p[0], p[1], 0), KC[j], { radius: 0.14, constrain: v => { clampBox(v, 1.95); v.z = 0; return v; } }));
    const mat = new THREE.Matrix4(), col = new THREE.Color(), cols = KC.map(c => new THREE.Color(c)), dots = k.add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), N)); dots.frustumCulled = false;
    const bells = KC.map(() => k.liveSurface({ n: 30, opacity: 0.38 })), rings = KC.map(c => [k.dyn(49, c, 1, true), k.dyn(49, c, 0.55, true)]), a = new V3();
    const restart = () => { gs = gs.map(g => fresh(g.mx, g.my)); s.rounds = 0; s.settled = false; hist.length = 0; };
    return {
      hint: 'Press Step for one round. Grab the red or blue ball to start a bell somewhere else.',
      buttons: [{ label: () => s.settled ? 'Settled' : 'Step', act: () => { const before = loglik(gs, pts); gs = round(gs, pts); s.rounds++; hist[s.rounds] = loglik(gs, pts); s.settled = hist[s.rounds] - before < 1e-7; } },
        { label: () => 'New points', act: () => { s.seed++; pts = points(s.seed); gs = STARTS.map(p => fresh(...p)); restart(); } }],
      s, hs, hist, get gs() { return gs; }, get pts() { return pts; },
      chart: () => { const v = hist.length ? hist : [s.ll], lo = Math.min(...v), hi = Math.max(...v), ymin = Math.floor(lo - 0.05); return { title: 'Log likelihood after each round', xlabel: 'Round', ylabel: 'Log likelihood per point', xmax: Math.max(10, hist.length - 1), ymin, ymax: Math.max(ymin + 1, Math.ceil(hi + 0.05)), yn: 4,
        series: [{ name: 'Log likelihood per point', color: '#e8eaee', ys: hist, dots: true }] }; },
      update() {
        hs.forEach((h, j) => { if (h.held) { restart(); gs[j].mx = h.p.x; gs[j].my = h.p.y; } }); hs.forEach((h, j) => { if (!h.held) h.p.set(gs[j].mx, gs[j].my, 0); });
        s.ll = loglik(gs, pts); if (s.rounds < hist.length - 1) hist.length = 0; hist[s.rounds] = s.ll;
        const key = s.seed + JSON.stringify(gs);
        if (key !== s.built) {
          s.built = key;
          pts.forEach((p, i) => { dots.setMatrixAt(i, mat.makeTranslation(p.x, p.y, 0.04)); dots.setColorAt(i, col.lerpColors(cols[1], cols[0], share(gs, p.x, p.y))); }); dots.instanceMatrix.needsUpdate = true; dots.instanceColor.needsUpdate = true;
          gs.forEach((g, j) => {
            bells[j].set((x, y) => Math.min(2, HS * g.w * dens(g, x, y)), (x, y, z, c) => c.copy(cols[j]).multiplyScalar(0.5 + 0.5 * Math.min(1, z)));
            const l11 = Math.sqrt(g.a), l21 = g.b / l11, l22 = Math.sqrt(Math.max(1e-12, g.c - l21 * l21));   // the one- and two-spread ovals, through the square root of the spread
            rings[j].forEach((rg, m) => { for (let i = 0; i < 49; i++) { const cs = (m + 1) * Math.cos(i * Math.PI / 24), sn = (m + 1) * Math.sin(i * Math.PI / 24); rg.put(i, clampBox(a.set(g.mx + l11 * cs, g.my + l21 * cs + l22 * sn, 0.015), 2)); } rg.flush(49); });
          });
        }
        k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee', X = 480) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, X, y); };
        row('Rounds', String(s.rounds), 140); row('Log likelihood per point', fmt(s.ll, 3), 196); row('Red bell holds', fmt(100 * gs[0].w, 0) + '% of the points', 252, css(C.red), 330); row('Blue bell holds', fmt(100 * gs[1].w, 0) + '% of the points', 308, css(C.blue), 330);
        x.font = '28px ' + SANS; x.fillStyle = s.settled ? '#83c167' : '#c3c9d3';
        (s.settled ? ['Settled: another round changes nothing.', 'The bells found two slanted groups without any labels.', 'A different start can settle somewhere else, on a', 'lower log likelihood.']
          : ['Each point’s colour is its share: all red, all blue, or', 'purple where both bells claim it. A round refits each', 'bell to its share: weight, centre and slant. The log', 'likelihood (how well the bells explain the points)', 'never falls from one round to the next.']).forEach((l, i) => x.fillText(l, 44, 380 + 38 * i));
      },
      reset() { s.seed = 4; pts = points(4); gs = STARTS.map(p => fresh(...p)); restart(); s.built = ''; k.dirty(); },
      test(T) {
        const o = {}, mean = v => v.reduce((p, w) => p + w, 0) / v.length;
        // the bell's height against the textbook formula written with two spreads and a correlation
        const g = { w: 1, mx: 0.2, my: -0.3, a: 0.5, b: 0.18, c: 0.2 }, sx = Math.sqrt(0.5), sy = Math.sqrt(0.2), rho = 0.18 / (sx * sy), zx = (1 - 0.2) / sx, zy = (0.4 + 0.3) / sy;
        o.bell_formula = T.near(dens(g, 1, 0.4), Math.exp(-(zx * zx - 2 * rho * zx * zy + zy * zy) / (2 * (1 - rho * rho))) / (2 * Math.PI * sx * sy * Math.sqrt(1 - rho * rho)), 1e-12);
        const flat = (m, x, y) => Math.exp(-((x - m[0]) ** 2 + (y - m[1]) ** 2) / (2 * S0 * S0)) / (2 * Math.PI * S0 * S0); o.start_likelihood = s.rounds === 0 && T.near(s.ll, mean(pts.map(p => Math.log(0.5 * flat(STARTS[0], p.x, p.y) + 0.5 * flat(STARTS[1], p.x, p.y)))), 1e-9);
        // two tight groups of three far apart: one round puts each centre on the middle of its group
        const P = [[-1, 0], [-1.2, 0.1], [-1.1, -0.1], [1, 0], [1.2, -0.1], [1.1, 0.1]].map(([x, y]) => ({ x, y })), two = round([{ w: 0.5, mx: -1, my: 0, a: 0.04, b: 0, c: 0.04 }, { w: 0.5, mx: 1, my: 0, a: 0.04, b: 0, c: 0.04 }], P);
        o.refit_is_shared_average = T.near(two[0].mx, -1.1, 1e-6) && T.near(two[0].my, 0, 1e-6) && T.near(two[1].mx, 1.1, 1e-6) && T.near(two[0].w, 0.5, 1e-6) && T.near(two[0].a, 0.02 / 3, 1e-6);
        let prev = s.ll, mono = true, n = 0; while (!s.settled && n++ < 200) { T.press(0); if (s.ll < prev - 1e-12) mono = false; prev = s.ll; }
        o.never_falls = mono && hist.length === s.rounds + 1 && hist[s.rounds] > hist[0] + 0.3; o.settles = s.settled && s.rounds < 200;
        o.weights_sum_to_one = T.near(gs[0].w + gs[1].w, 1, 1e-12); o.centre_of_mass_kept = T.near(gs[0].w * gs[0].mx + gs[1].w * gs[1].mx, mean(pts.map(p => p.x)), 1e-9) && T.near(gs[0].w * gs[0].my + gs[1].w * gs[1].my, mean(pts.map(p => p.y)), 1e-9);
        const near2 = (g, t) => Math.hypot(g.mx - t.c[0], g.my - t.c[1]) < 0.3; o.finds_both_groups = (near2(gs[0], TRUE[0]) && near2(gs[1], TRUE[1])) || (near2(gs[0], TRUE[1]) && near2(gs[1], TRUE[0]));
        const again = round(gs, pts); o.fixed_point = again.every((g, j) => Math.hypot(g.mx - gs[j].mx, g.my - gs[j].my) < 1e-3) && T.near(hs[0].p.x, gs[0].mx, 1e-12);
        T.dragTo(hs[0], new V3(1.5, 1.4, 1)); o.grab_restarts = s.rounds === 0 && !s.settled && hs[0].p.z === 0 && T.near(gs[0].mx, 1.5) && gs[1].a === S0 * S0 && hist.length === 1;
        T.press(1); o.new_points = s.seed === 5 && s.rounds === 0 && T.near(gs[0].mx, STARTS[0][0]);
        return o;
      },
    };
  },
};
