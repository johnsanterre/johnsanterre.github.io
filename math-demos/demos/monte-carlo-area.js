// Monte Carlo: random points thrown into a square estimate the area of a shape. The share of points that land inside,
// times the square's area, is the estimate, and its typical error shrinks as one over the square root of the count.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, K = 6, SC = 1.8, RMIN = 0.2, RMAX = 1, R0 = 0.8, M = 2000, BATCH = 500, RATE = 600, SEED = 9, CS = 20;
const DIR = [...Array(K).keys()].map(i => [Math.cos(2 * Math.PI * i / K), Math.sin(2 * Math.PI * i / K)]);
// The area of a polygon from its corners taken in order (the shoelace sum).
export const area = pts => Math.abs(pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
// Inside or outside: a ray from the point to the right crosses the polygon's edge an odd number of times when the point is inside.
export const inside = (x, y, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])) c = !c; } return c; };
export default {
  id: 'monte-carlo-area', group: 'Probability', title: 'Monte Carlo area', blurb: 'Random points measure the area of a shape.',
  create(k) {
    k.add(k.segs([-SC, 0, -SC, SC, 0, -SC, SC, 0, -SC, SC, 0, SC, SC, 0, SC, -SC, 0, SC, -SC, 0, SC, -SC, 0, -SC], 0xffffff, 0.7));
    const s = { target: BATCH, shown: 0, n: 0, hits: 0, area: 0, est: 0, typ: 0, seed: SEED };
    // each corner of the shape slides in and out along its own spoke, so the shape can never cross itself
    const hs = DIR.map(([cx, cz]) => k.handle(new V3(R0 * SC * cx, 0, R0 * SC * cz), C.yellow, { radius: 0.12, constrain: v => { const r = Math.max(RMIN, Math.min(RMAX, (v.x * cx + v.z * cz) / SC)); return v.set(r * SC * cx, 0, r * SC * cz); } }));
    const edge = k.dyn(K + 1, C.green, 1, true), farr = new Float32Array(9 * K), fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.BufferAttribute(farr, 3));
    const fill = k.add(new THREE.Mesh(fgeo, new THREE.MeshBasicMaterial({ color: C.green, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }))); fill.frustumCulled = false;
    const dots = k.add(new THREE.InstancedMesh(new THREE.CircleGeometry(0.022, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), M)); dots.frustumCulled = false;
    const U = new Float64Array(2 * M), err = new Float64Array(M / CS), typ = new Float64Array(M / CS), COL = [0x6b7482, C.green].map(c => new THREE.Color(c)), Mx = new THREE.Matrix4(), v = new V3(), pts = DIR.map(() => [0, 0]); let built = null, drawn = '';
    return {
      hint: 'Pull any yellow corner in or out along its spoke to reshape the green shape. The points stay where they fell.',
      buttons: [{ label: () => s.target < M ? 'Throw ' + BATCH + ' more' : 'Fresh points', act: () => { if (s.target < M) s.target += BATCH; else { s.seed++; s.target = BATCH; s.shown = 0; } } }],
      s, hs,
      chart: () => ({ title: 'Error of the estimate', xlabel: 'Points thrown', ylabel: 'Error in the area', log: true, ymin: 1e-3, ymax: 1, xmax: M / CS - 1, xticks: [500, 1000, 1500, 2000].map(n => ({ i: n / CS - 1, label: String(n) })),
        series: [{ name: 'Typical error, falling as 1 ÷ √count', color: css(C.pink), ys: typ, n: Math.floor(s.n / CS) }, { name: 'This run', color: css(C.blue), ys: err, n: Math.floor(s.n / CS) }] }),
      update(dt) {
        if (built !== s.seed) { built = s.seed; drawn = ''; const g = rng(s.seed); for (let i = 0; i < M; i++) { U[2 * i] = g(); U[2 * i + 1] = g(); dots.setMatrixAt(i, Mx.makeTranslation(SC * (2 * U[2 * i] - 1), -0.02, SC * (2 * U[2 * i + 1] - 1))); } dots.instanceMatrix.needsUpdate = true; }
        if (s.shown < s.target) s.shown = Math.min(s.target, s.shown + RATE * dt);
        hs.forEach((h, i) => { pts[i][0] = h.p.x / SC; pts[i][1] = h.p.z / SC; }); const n = Math.floor(s.shown), key = n + '|' + s.seed + '|' + pts.join(); if (key === drawn) return; drawn = key;
        s.area = area(pts); const q = s.area / 4; let hits = 0;
        for (let i = 0; i < n; i++) {
          const hit = inside(2 * U[2 * i] - 1, 2 * U[2 * i + 1] - 1, pts); if (hit) hits++; dots.setColorAt(i, COL[hit ? 1 : 0]);
          if ((i + 1) % CS === 0) { err[(i + 1) / CS - 1] = Math.abs(4 * hits / (i + 1) - s.area); typ[(i + 1) / CS - 1] = 4 * Math.sqrt(q * (1 - q) / (i + 1)); }
        }
        dots.count = n; if (dots.instanceColor) dots.instanceColor.needsUpdate = true; s.n = n; s.hits = hits; s.est = n ? 4 * hits / n : NaN; s.typ = n ? 4 * Math.sqrt(q * (1 - q) / n) : NaN;
        for (let i = 0; i <= K; i++) edge.put(i, v.copy(hs[i % K].p).setY(-0.03)); edge.flush();
        hs.forEach((h, i) => { const b = hs[(i + 1) % K].p; farr.set([0, 0, 0, h.p.x, 0, h.p.z, b.x, 0, b.z], 9 * i); }); fgeo.attributes.position.needsUpdate = true; k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 560, y); }, num = (a, d) => s.n ? fmt(a, d) : '';
        row('Points thrown', String(s.n), 140); row('Points inside the shape', String(s.hits), 192, css(C.green)); row('Estimate: 4 × share inside', num(s.est, 3), 244, css(C.green));
        row('True area of the shape', fmt(s.area, 3), 296); row('Error of the estimate', num(Math.abs(s.est - s.area), 3), 348, css(C.blue)); row('Typical error at this count', num(s.typ, 3), 400, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The square has area 4, so the share of random points', 'that land inside the shape, times 4, estimates its area.', 'The typical error falls as 1 ÷ √count: four times the', 'points only halve it.'].forEach((t, i) => x.fillText(t, 44, 468 + 38 * i));
      },
      reset() { s.seed = SEED; s.target = BATCH; s.shown = 0; drawn = ''; hs.forEach((h, i) => h.p.set(R0 * SC * DIR[i][0], 0, R0 * SC * DIR[i][1])); k.dirty(); },
      test(T) {
        const o = {}, rad = () => hs.map(h => Math.hypot(h.p.x, h.p.z) / SC), all = () => { s.shown = s.target; T.step(); }, A60 = Math.PI / 3;
        // the area again from the six spokes: six triangles, each half of r × r' × sin 60°
        const spokes = r => 0.5 * Math.sin(A60) * r.reduce((a, x, i) => a + x * r[(i + 1) % K], 0);
        // inside or outside again: the point's distance from the centre against the edge's distance in the same direction
        const within = (x, y, r) => { const ph = (Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI), i = Math.min(K - 1, Math.floor(ph / A60)), a = r[i], b = r[(i + 1) % K], t = ph - i * A60; return Math.hypot(x, y) < a * b * Math.sin(A60) / (a * Math.sin(t) + b * Math.sin(A60 - t)); };
        const count = (seed, n, r) => { const g = rng(seed); let c = 0; for (let i = 0; i < n; i++) { const x = 2 * g() - 1, y = 2 * g() - 1; if (within(x, y, r)) c++; } return c; };
        all(); o.hexagon = T.near(s.area, 1.5 * Math.sqrt(3) * R0 * R0, 1e-9) && s.n === BATCH && s.hits === count(SEED, BATCH, rad()) && T.near(s.est, 4 * s.hits / BATCH, 1e-12);
        o.estimate_near_area = Math.abs(s.est - s.area) < 4 * s.typ && T.near(s.typ, 4 * Math.sqrt(s.area / 4 * (1 - s.area / 4) / BATCH), 1e-12);
        T.dragTo(hs[0], new V3(0.3 * SC, 0.5, 0.4)); T.dragTo(hs[2], new V3(-9, 0, 9)); T.step();
        o.reshaped = T.near(rad()[0], 0.3, 1e-9) && T.near(hs[0].p.z, 0) && T.near(rad()[2], RMAX, 1e-9) && T.near(hs[2].p.x, -0.5 * SC, 1e-9) && T.near(s.area, spokes(rad()), 1e-9) && s.hits === count(SEED, BATCH, rad()) && Math.abs(s.est - s.area) < 4 * s.typ;
        T.dragTo(hs[4], new V3(0, 0, 0)); T.step(); o.spoke_limit = T.near(rad()[4], RMIN, 1e-9) && T.near(s.area, spokes(rad()), 1e-9);
        for (let i = 0; i < 3; i++) T.press(0); o.more_points = s.target === M && s.n < M; all();
        o.four_times_the_points = s.n === M && s.hits === count(SEED, M, rad()) && T.near(typ[M / CS - 1] / typ[BATCH / CS - 1], 0.5, 1e-9) && Math.abs(s.est - s.area) < 4 * s.typ && T.near(err[M / CS - 1], Math.abs(s.est - s.area), 1e-12);
        o.many_points = Math.abs(4 * count(1234, 200000, rad()) / 200000 - s.area) < 0.02;
        T.press(0); o.fresh_points = s.seed === SEED + 1 && s.target === BATCH && s.n < 30; all(); o.fresh_count = s.n === BATCH && s.hits === count(SEED + 1, BATCH, rad());
        return o;
      },
    };
  },
};
