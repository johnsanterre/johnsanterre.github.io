// k-means: three centres; every point joins its nearest centre, then every centre moves to the middle of its points.
// Repeating the two steps never raises the total squared distance, and it stops when nothing changes.
import { THREE, C, css, fmt, rng, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, KC = [C.red, C.green, C.blue], N = 36, STARTS = [[-1.6, 1.6, 1.4], [-1.4, 1.5, -1.2], [-1.8, 0.9, 0.2]];
function points(seed) { const r = rng(seed), g = () => (r() + r() + r() - 1.5) * 0.75, cs = [[1.1, 0.9, 0.6], [-1.0, -0.6, 0.9], [0.4, -1.0, -1.0]], out = []; for (let i = 0; i < N; i++) { const c = cs[i % 3]; out.push(clampBox(new V3(c[0] + g(), c[1] + g(), c[2] + g()), 1.95)); } return out; }
export const assign = (pts, cs) => pts.map(p => { let b = 0; cs.forEach((c, j) => { if (p.distanceToSquared(c) < p.distanceToSquared(cs[b])) b = j; }); return b; });
export const inertia = (pts, cs, a) => pts.reduce((s, p, i) => s + p.distanceToSquared(cs[a[i]]), 0);
export function step(pts, cs) { const a = assign(pts, cs); let moved = 0; cs.forEach((c, j) => { const m = new V3(); let n = 0; pts.forEach((p, i) => { if (a[i] === j) { m.add(p); n++; } }); if (n) { m.divideScalar(n); moved = Math.max(moved, m.distanceTo(c)); c.copy(m); } }); return moved; }
export default {
  id: 'kmeans', group: 'ML: data and probability', title: 'k-means clustering', blurb: 'Points join the nearest centre; centres move.',
  create(k) {
    k.refGrid(2);
    const s = { seed: 5, steps: 0, inertia: 0, sizes: [0, 0, 0], settled: false }; let pts = points(s.seed);
    const hs = STARTS.map((p, j) => k.handle(new V3(...p), KC[j], { radius: 0.15, constrain: v => clampBox(v, 2) }));
    const geo = new THREE.SphereGeometry(0.06, 12, 8), dots = pts.map(p => { const m = k.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }))); m.position.copy(p); return m; }), links = k.dyn(2 * N, 0xffffff, 0.25);
    const cores = hs.map((h, j) => k.ball(KC[j], 0.08));
    const hist = [];                                   // the total squared distance after each round; hist[0] is the start
    return {
      hint: 'Press Step to run one round. Grab a centre to start it somewhere else.',
      buttons: [{ label: () => s.settled ? 'Settled' : 'Step', act: () => { const cs = hs.map(h => h.p), m = step(pts, cs); s.steps++; s.settled = m < 1e-9; hist[s.steps] = inertia(pts, cs, assign(pts, cs)); } }, { label: () => 'New points', act: () => { s.seed++; pts = points(s.seed); dots.forEach((d, i) => d.position.copy(pts[i])); s.steps = 0; s.settled = false; } }],
      s, hs, hist, get pts() { return pts; },
      chart: () => ({ title: 'Squared distance after each round', xlabel: 'Round', ylabel: 'Total squared distance', xmax: Math.max(6, hist.length - 1),
        series: [{ name: 'Total squared distance', color: '#e8eaee', ys: hist, dots: true }] }),
      update() {
        if (hs.some(h => h.held)) { s.steps = 0; s.settled = false; }
        const cs = hs.map(h => h.p), a = assign(pts, cs); s.inertia = inertia(pts, cs, a); s.sizes = [0, 1, 2].map(j => a.filter(v => v === j).length);
        if (s.steps < hist.length - 1) hist.length = 0; hist[s.steps] = s.inertia;
        pts.forEach((p, i) => { dots[i].material.color.setHex(KC[a[i]]); links.put(2 * i, p); links.put(2 * i + 1, cs[a[i]]); }); links.flush(2 * N); hs.forEach((h, j) => cores[j].position.copy(h.p)); k.dirty();
      },
      draw(x) {
        x.font = '40px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Rounds  ' + s.steps, 44, 140); x.fillText('Total squared distance  ' + fmt(s.inertia), 44, 200);
        x.font = '36px ' + SERIF; s.sizes.forEach((n, j) => { x.fillStyle = css(KC[j]); x.fillText(n + ' points', 44 + 220 * j, 266); });
        x.font = '28px ' + SANS; x.fillStyle = s.settled ? '#83c167' : '#c3c9d3';
        (s.settled ? ['Settled: another round changes nothing.', 'A different start can settle on different groups,', 'which is why k-means is usually run several times.'] :
          ['Each round can only lower the total squared distance,', 'so the rounds always come to a stop.']).forEach((l, i) => x.fillText(l, 44, 350 + 40 * i));
      },
      reset() { s.seed = 5; pts = points(5); dots.forEach((d, i) => d.position.copy(pts[i])); STARTS.forEach((p, j) => hs[j].p.set(...p)); s.steps = 0; s.settled = false; k.dirty(); },
      test(T) {
        const o = {}, cs = hs.map(h => h.p); let prev = Infinity, mono = true;
        for (let i = 0; i < 30 && !s.settled; i++) { T.step(); if (s.inertia > prev + 1e-9) mono = false; prev = s.inertia; T.press(0); }
        T.step(); o.never_rises = mono && s.inertia <= prev + 1e-9; o.settles = s.settled && s.steps < 30;
        o.curve_never_rises = hist.length === s.steps + 1 && hist.every((v, i) => i === 0 || v <= hist[i - 1] + 1e-9) && hist[0] > hist[hist.length - 1];
        const before = cs.map(c => c.clone()); step(pts, cs); o.fixed_point = cs.every((c, j) => c.distanceTo(before[j]) < 1e-12);
        o.mean_rule = (() => { const P = [new V3(0, 0, 0), new V3(2, 0, 0), new V3(9, 9, 9)], Cc = [new V3(1, 0, 0), new V3(8, 8, 8)]; step(P, Cc); return Cc[0].distanceTo(new V3(1, 0, 0)) < 1e-12 && Cc[1].distanceTo(new V3(9, 9, 9)) < 1e-12; })();
        T.press(1); o.new_points = s.seed === 6 && s.steps === 0 && hist.length === 1;
        return o;
      },
    };
  },
};
