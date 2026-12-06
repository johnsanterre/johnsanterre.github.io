// Random walk: 200 walkers take unit steps in random directions along a line, across a floor or through space.
// Steps cancel as often as they add, so the crowd's typical distance from the start grows as the square root of the steps.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, M = 200, N = 400, L = 0.05, RATE = 70, SEED = 21, CS = 4, NAMES = ['', 'On a line', 'On a floor', 'In space'], ZONE = ['', 'band', 'ring', 'ball'];
const WHERE = ['', 'left or right along a line, at random.', 'along the grid lines of a floor, at random.', 'along one of the three axes of space, at random.'];
// The paths of m walkers in d dimensions: each step is one unit, forward or back, along one of the d axes.
export function walks(d, m, n, rand) {
  const pos = new Int16Array(m * (n + 1) * 3);
  for (let w = 0; w < m; w++) for (let i = 0, a = w * (n + 1) * 3; i < n; i++, a += 3) { pos[a + 3] = pos[a]; pos[a + 4] = pos[a + 1]; pos[a + 5] = pos[a + 2]; pos[a + 3 + Math.floor(rand() * d)] += rand() < 0.5 ? -1 : 1; }
  return pos;
}
// The root of the mean squared distance from the start, after each number of steps.
export function rms(pos, m, n) { const out = new Float64Array(n + 1); for (let i = 0; i <= n; i++) { let q = 0; for (let w = 0; w < m; w++) { const a = (w * (n + 1) + i) * 3; q += pos[a] ** 2 + pos[a + 1] ** 2 + pos[a + 2] ** 2; } out[i] = Math.sqrt(q / m); } return out; }
export default {
  id: 'random-walk', group: 'Probability', title: 'Random walk', blurb: 'A crowd of random walkers spreads as √steps.',
  create(k) {
    k.refGrid(2); k.ball(C.white, 0.05);
    const s = { dim: 2, n: 100, nf: 100, play: false, rms: 0, inside: 0 }, HOME = new V3(0.5 * Math.cos(-0.5), 0.5 * Math.sin(-0.5), 0); let pos, dist, built = 0, drawn = '';
    // the ball stays on the line, on the floor or in space, as the walkers do, and between one step and 400 steps out
    const fit = v => { if (s.dim < 3) v.z = 0; if (s.dim < 2) v.y = 0; const r = v.length(); return r < 1e-6 ? v.set(L, 0, 0) : v.multiplyScalar(Math.max(L, Math.min(L * Math.sqrt(N), r)) / r); };
    const h = k.handle(HOME, C.yellow, { radius: 0.11, constrain: fit });
    const crowd = k.add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.032, 8, 6), new THREE.MeshLambertMaterial({ color: C.blue, emissive: C.blue, emissiveIntensity: 0.4 }), M)); crowd.frustumCulled = false;
    const trails = [0, 1, 2].map(() => k.dyn(N + 1, C.white, 0.8, true)), shell = k.dyn(288, C.pink), band = k.quad(C.pink, 0.14), Mx = new THREE.Matrix4(), v = new V3(), p = new V3(), q = new V3(), cy = new Float64Array(N / CS + 1), root = Array.from(cy, (_, i) => Math.sqrt(i * CS));
    const zone = k.add(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: C.pink, transparent: true, opacity: 0.13, depthWrite: false })));
    const lane = w => s.dim === 1 ? -1.2 + 2.4 * w / (M - 1) : 0;      // on a line every walker keeps a lane of its own, so the crowd can be seen
    const place = (w, i, out) => { const a = (w * (N + 1) + i) * 3; return out.set(pos[a] * L, pos[a + 1] * L + lane(w), pos[a + 2] * L); };
    const round = (pl, t, r, out) => pl === 0 ? out.set(r * Math.cos(t), r * Math.sin(t), 0) : pl === 1 ? out.set(r * Math.cos(t), 0, r * Math.sin(t)) : out.set(0, r * Math.cos(t), r * Math.sin(t));
    function build() {
      built = s.dim; drawn = ''; pos = walks(s.dim, M, N, rng(SEED + s.dim)); dist = rms(pos, M, N); for (let i = 0; i < cy.length; i++) cy[i] = dist[i * CS];
      trails.forEach((t, j) => { for (let i = 0; i <= N; i++) t.put(i, place(j * 67, i, v)); t.flush(); }); fit(h.p).setLength(L * Math.sqrt(s.n));
    }
    return {
      hint: 'Hold the yellow ball at any distance from the start. The pink zone is how far the crowd typically gets.',
      buttons: [{ label: () => NAMES[s.dim % 3 + 1], act: () => { s.dim = s.dim % 3 + 1; } }, { label: () => s.play ? 'Walking' : 'Walk again', act: () => { s.play = true; s.nf = 1; h.p.setLength(L); } }],
      s, h,
      chart: () => ({ title: 'Typical distance against steps', xlabel: 'Steps', ylabel: 'Distance, in steps', ymin: 0, ymax: 25, yn: 5, xmax: N / CS, xstep: CS,
        series: [{ name: 'The crowd', color: css(C.blue), ys: cy, mark: Math.round(s.n / CS) }, { name: '√steps', color: css(C.pink), ys: root, mark: Math.round(s.n / CS) }] }),
      update(dt) {
        if (built !== s.dim) build(); if (h.held) s.play = false;
        if (s.play) { s.nf = Math.min(N, s.nf + RATE * dt); h.p.setLength(L * Math.sqrt(s.nf)); if (s.nf >= N) s.play = false; }
        const n = s.n = Math.max(1, Math.min(N, Math.round((h.p.length() / L) ** 2))), r = L * Math.sqrt(n); if (drawn === s.dim + '|' + n) return; drawn = s.dim + '|' + n;
        s.inside = 0; for (let w = 0; w < M; w++) { const a = (w * (N + 1) + n) * 3; if (pos[a] ** 2 + pos[a + 1] ** 2 + pos[a + 2] ** 2 <= n) s.inside++; place(w, n, v); crowd.setMatrixAt(w, Mx.makeTranslation(v.x, v.y, v.z)); }
        crowd.instanceMatrix.needsUpdate = true; trails.forEach(t => t.obj.geometry.setDrawRange(0, n + 1)); s.rms = dist[n]; let c = 0;
        zone.visible = s.dim > 1; zone.scale.set(r, r, s.dim === 3 ? r : 1e-3); band.mesh.visible = band.edge.obj.visible = s.dim === 1;
        if (s.dim === 1) band.set(p.set(-r, -1.3, 0), q.set(r, -1.3, 0), new V3(r, 1.3, 0), new V3(-r, 1.3, 0));
        else for (let pl = 0; pl < (s.dim === 2 ? 1 : 3); pl++) for (let i = 0; i < 48; i++) { shell.put(c++, round(pl, Math.PI * i / 24, r, p)); shell.put(c++, round(pl, Math.PI * (i + 1) / 24, r, q)); }
        shell.flush(c); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 560, y); };
        row('Steps taken', String(s.n), 140, css(C.yellow)); row('√steps, the pink ' + ZONE[s.dim], fmt(Math.sqrt(s.n)), 192, css(C.pink)); row('Typical distance of the crowd', fmt(s.rms), 244, css(C.blue)); row('Walkers inside the ' + ZONE[s.dim], s.inside + ' of ' + M, 296);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Each of the ' + M + ' walkers steps one unit at a time,', WHERE[s.dim], 'Steps cancel as often as they add, so the typical', 'distance after n steps is √n, not n. (Typical means', 'the root of the mean squared distance.)', 'Hold the ball twice as far out, and the crowd needs', 'four times the steps to reach it.'].forEach((t, i) => x.fillText(t, 44, 366 + 38 * i));
      },
      reset() { s.dim = 2; s.play = false; h.p.copy(HOME); k.dirty(); },
      test(T) {
        const o = {}, len = () => h.p.length();
        // every path of 4 and of 5 steps, counted out one by one: the mean squared distance is exactly the number of steps
        const exact = (d, n) => { let tot = 0, cnt = 0; const at = [0, 0, 0], go = i => { if (i === n) { tot += at[0] ** 2 + at[1] ** 2 + at[2] ** 2; cnt++; return; } for (let a = 0; a < d; a++) for (const sg of [-1, 1]) { at[a] += sg; go(i + 1); at[a] -= sg; } }; go(0); return tot / cnt; };
        o.mean_square_is_n = [1, 2, 3].every(d => exact(d, 4) === 4 && exact(d, 5) === 5);
        const legal = d => { for (let w = 0; w < M; w++) for (let i = 0; i < N; i++) { const a = (w * (N + 1) + i) * 3, e = [0, 1, 2].map(c => Math.abs(pos[a + 3 + c] - pos[a + c])); if (e[0] + e[1] + e[2] !== 1 || e.some((x, c) => c >= d && x)) return false; } return true; };
        const shown = () => { let t = 0; for (let w = 0; w < M; w++) { crowd.getMatrixAt(w, Mx); t += (Mx.elements[12] ** 2 + Mx.elements[13] ** 2 + Mx.elements[14] ** 2) / L / L; } return Math.sqrt(t / M); };
        T.step(); o.start = s.dim === 2 && s.n === 100 && T.near(len(), 0.5, 1e-9);
        o.floor_walk = legal(2) && T.near(shown(), s.rms, 1e-3) && Math.abs(s.rms / 10 - 1) < 0.2 && Math.abs(dist[N] / 20 - 1) < 0.2;
        const dir = h.p.clone().normalize(); T.dragTo(h, dir.clone().multiplyScalar(0.25)); T.step(); const n1 = s.n; T.dragTo(h, dir.clone().multiplyScalar(0.5).setZ(0.5)); T.step();
        o.twice_as_far_four_times_steps = n1 === 25 && s.n === 100 && T.near(h.p.z, 0);
        T.dragTo(h, new V3(9, 9, 9)); T.step(); o.farthest = s.n === N && T.near(len(), L * 20, 1e-9); T.dragTo(h, new V3(0, 0, 0)); T.step(); o.nearest = s.n === 1 && T.near(len(), L, 1e-9) && T.near(s.rms, 1, 1e-12);
        T.press(0); T.step(); T.dragTo(h, new V3(0, 0, 0.6)); T.step(); o.space_walk = s.dim === 3 && legal(3) && Math.abs(dist[N] / 20 - 1) < 0.2 && T.near(h.p.z, 0.6) && s.n === 144 && T.near(shown(), dist[144], 1e-3);
        T.press(0); T.step(); o.line_walk = s.dim === 1 && legal(1) && Math.abs(dist[N] / 20 - 1) < 0.2 && T.near(h.p.y, 0) && T.near(h.p.z, 0) && s.n === 144;
        T.press(1); o.walk_starts = s.play && s.n <= 3; T.step(60); o.walk_grows_as_root = s.play && T.near(s.nf, 1 + 61 * RATE / 60, 1e-6) && T.near(len(), L * Math.sqrt(s.nf), 1e-9);
        return o;
      },
    };
  },
};
