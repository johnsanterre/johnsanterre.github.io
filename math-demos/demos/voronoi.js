// Voronoi cells: points on the floor, and round each one the region of floor that is closer to it than to any
// other point. The walls lie halfway between neighbours. Joining every pair of points whose regions share a wall
// gives the dual picture, a net of triangles (the Delaunay triangulation).
import { THREE, C, css, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, LIM = 1.9, HALF = 2, NMAX = 12, N0 = 8, BIG = 1000;
const START = (() => { const r = rng(7), out = []; while (out.length < NMAX) { const p = [3.4 * r() - 1.7, 3.4 * r() - 1.7]; if (out.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.75)) out.push(p); } return out; })();
// Cut a polygon by the half-plane nx x + ny y <= c. Each corner carries a tag for the edge that leaves it: the number
// of the point whose halfway line made that edge, or -1 for the outer border.
export function clip(poly, nx, ny, c, tag) {
  const out = [];
  for (let a = 0; a < poly.length; a++) { const A = poly[a], B = poly[(a + 1) % poly.length], da = nx * A[0] + ny * A[1] - c, db = nx * B[0] + ny * B[1] - c;
    if (da <= 0) out.push(A); if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); out.push([A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1]), da <= 0 ? tag : A[2]]); } }
  return out;
}
// The region of point i: a very large square, cut by the halfway line to every other point. Edges of no length are dropped.
export function cell(P, i) {
  let poly = [[-BIG, -BIG, -1], [BIG, -BIG, -1], [BIG, BIG, -1], [-BIG, BIG, -1]]; const p = P[i];
  P.forEach((q, j) => { if (j !== i) poly = clip(poly, q[0] - p[0], q[1] - p[1], (q[0] * q[0] + q[1] * q[1] - p[0] * p[0] - p[1] * p[1]) / 2, j); });
  return poly.filter((A, a) => { const B = poly[(a + 1) % poly.length]; return Math.hypot(B[0] - A[0], B[1] - A[1]) > 1e-9; });
}
// All the regions, with the dual read off them: a link for each wall, and a triangle for each corner where two walls meet.
export function diagram(P) {
  const links = new Set(), tris = new Set(), cells = P.map((p, i) => cell(P, i));
  cells.forEach((poly, i) => poly.forEach((A, a) => { if (A[2] < 0) return; const prev = poly[(a + poly.length - 1) % poly.length][2]; links.add(Math.min(i, A[2]) + ',' + Math.max(i, A[2])); if (prev >= 0) tris.add([i, A[2], prev].sort((m, n) => m - n).join()); }));
  return { cells, links: [...links].map(t => t.split(',').map(Number)), tris: [...tris].map(t => t.split(',').map(Number)) };
}
export default {
  id: 'voronoi', group: 'Geometry', title: 'Voronoi cells', blurb: 'The floor shared out by which point is nearest.',
  create(k) {
    k.add(k.segs([-HALF, -HALF, 0, HALF, -HALF, 0, HALF, -HALF, 0, HALF, HALF, 0, HALF, HALF, 0, -HALF, HALF, 0, -HALF, HALF, 0, -HALF, -HALF, 0], 0xffffff, 0.5));
    const s = { n: N0, links: 0, tris: 0, show: true }, v = new V3(), col = START.map((p, i) => new THREE.Color().setHSL(i / NMAX, 0.7, 0.55)), onFloor = p => p.set(Math.max(-LIM, Math.min(LIM, p.x)), Math.max(-LIM, Math.min(LIM, p.y)), 0);
    const hs = START.map((p, i) => k.handle(new V3(p[0], p[1], 0), col[i].getHex(), { radius: 0.12, constrain: onFloor })), cores = START.map(() => k.ball(0xffffff, 0.035));
    const park = () => hs.forEach((h, i) => { const on = i < s.n; if (on && h.p.z > 1) h.p.set(START[i][0], START[i][1], 0); if (!on) h.p.set(0, 0, 1e4); h.mesh.visible = cores[i].visible = on; }); park();
    const MAXV = NMAX * 13 * 3, pos = new Float32Array(MAXV * 3), cl = new Float32Array(MAXV * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    const fill = k.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }))); fill.frustumCulled = false;
    const walls = k.dyn(96, 0xffffff), links = k.dyn(96, C.yellow), P = () => hs.slice(0, s.n).map(h => [h.p.x, h.p.y]); let drawn = '', D = null, nw = 0;
    return {
      hint: 'Grab any point and slide it over the floor. Its region and its neighbours change as it moves.',
      buttons: [{ label: () => s.n < NMAX ? 'Add a point' : 'Back to 4', act: () => { s.n = s.n < NMAX ? s.n + 1 : 4; park(); } }, { label: () => s.show ? 'Hide links' : 'Show links', act: () => { s.show = !s.show; } }],
      s, hs, P, walls, links, get nw() { return nw; },
      update() {
        const pts = P(), key = pts.join(); links.obj.visible = s.show; hs.forEach((h, i) => cores[i].position.copy(h.p)); if (key === drawn) return; drawn = key;
        D = diagram(pts); s.links = D.links.length; s.tris = D.tris.length; let m = 0; nw = 0;
        D.cells.forEach((big, i) => {
          let poly = big; for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) poly = clip(poly, nx, ny, HALF, -1);       // the part of the region on the floor
          for (let a = 1; a < poly.length - 1; a++) for (const q of [poly[0], poly[a], poly[a + 1]]) { pos[m] = q[0]; pos[m + 1] = q[1]; pos[m + 2] = 0.004; cl[m] = col[i].r; cl[m + 1] = col[i].g; cl[m + 2] = col[i].b; m += 3; }
          poly.forEach((A, a) => { if (A[2] > i) { const B = poly[(a + 1) % poly.length]; walls.put(nw++, v.set(A[0], A[1], 0.012)); walls.put(nw++, v.set(B[0], B[1], 0.012)); } }); });
        geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, m / 3); walls.flush(nw);
        D.links.forEach(([i, j], e) => { links.put(2 * e, v.set(pts[i][0], pts[i][1], 0.03)); links.put(2 * e + 1, v.set(pts[j][0], pts[j][1], 0.03)); }); links.flush(2 * D.links.length); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col2) => { x.font = '38px ' + SERIF; x.fillStyle = col2; x.fillText(label, 44, y); x.fillText(text, 580, y); };
        row('Points, one region each', String(s.n), 150, '#e8eaee'); row('Walls = yellow links', String(s.links), 202, css(C.yellow)); row('Wall corners = triangles', String(s.tris), 254, css(C.yellow)); row('Points − links + triangles', String(s.n - s.links + s.tris), 306, '#e8eaee');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Each white wall lies halfway between two points, so', 'a region holds everything closer to its own point.', 'A yellow link joins two points whose regions share a', 'wall, and each corner where three walls meet is the', 'centre of a circle through three linked points.', 'Walls beyond the edge of the floor are counted too.'].forEach((l, i) => x.fillText(l, 44, 386 + 38 * i));
      },
      reset() { s.n = N0; s.show = true; hs.forEach((h, i) => h.p.set(START[i][0], START[i][1], 0)); park(); k.dirty(); },
      test(T) {
        const o = {}, dd = (p, x, y) => Math.hypot(p[0] - x, p[1] - y), inside = (poly, x, y) => poly.every((A, a) => { const B = poly[(a + 1) % poly.length]; return (B[0] - A[0]) * (y - A[1]) - (B[1] - A[1]) * (x - A[0]) >= -1e-9; });
        // Independent: for 400 scattered floor points, the nearest point found by measuring every distance must own the one region that holds it.
        const nearest = () => { const r = rng(3), pts = P(), Dg = diagram(pts); for (let m = 0; m < 400; m++) { const x = 4 * r() - 2, y = 4 * r() - 2; let best = 0; pts.forEach((p, i) => { if (dd(p, x, y) < dd(pts[best], x, y)) best = i; }); if (!inside(Dg.cells[best], x, y) || Dg.cells.filter(c => inside(c, x, y)).length !== 1) return false; } return true; };
        // Independent: the Delaunay rule. Three points make a triangle exactly when the circle through them holds no other point.
        const brute = pts => { const tr = new Set(), ed = new Set(), n = pts.length; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let l = j + 1; l < n; l++) { const [ax, ay] = pts[i], [bx, by] = pts[j], [cx, cy] = pts[l], d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)); if (Math.abs(d) < 1e-12) continue;
          const A = ax * ax + ay * ay, B = bx * bx + by * by, Cc = cx * cx + cy * cy, ux = (A * (by - cy) + B * (cy - ay) + Cc * (ay - by)) / d, uy = (A * (cx - bx) + B * (ax - cx) + Cc * (bx - ax)) / d, rad = dd(pts[i], ux, uy);
          if (pts.every((p, m) => m === i || m === j || m === l || dd(p, ux, uy) > rad)) { tr.add([i, j, l].join()); ed.add(i + ',' + j); ed.add(j + ',' + l); ed.add(i + ',' + l); } } return { tr, ed }; };
        const agrees = () => { const pts = P(), Dg = diagram(pts), b = brute(pts); return Dg.links.length === b.ed.size && Dg.links.every(l => b.ed.has(l.join())) && Dg.tris.length === b.tr.size && Dg.tris.every(t => b.tr.has(t.join())) && s.links === b.ed.size && s.tris === b.tr.size; };
        // every drawn wall is equally far from its two nearest points
        const halfway = () => { const pts = P(); for (let e = 0; e < nw / 2; e++) { const x = (walls.arr[6 * e] + walls.arr[6 * e + 3]) / 2, y = (walls.arr[6 * e + 1] + walls.arr[6 * e + 4]) / 2, ds = pts.map(p => dd(p, x, y)).sort((m, n) => m - n); if (!T.near(ds[0], ds[1], 1e-5)) return false; } return nw > 0; };
        T.step(); o.regions_hold_the_nearest_points = s.n === N0 && nearest(); o.links_are_the_delaunay_triangles = agrees(); o.walls_lie_halfway = halfway(); o.euler_count = s.n - s.links + s.tris === 1;
        const two = diagram([[-1, 0], [1, 0]]); o.two_points_one_wall = two.links.length === 1 && two.tris.length === 0 && two.cells[0].every(A => A[0] <= 1e-9) && two.cells[0].some(A => A[2] === 1 && Math.abs(A[0]) < 1e-9);
        T.dragTo(hs[0], new V3(5, -5, 1)); T.step(); o.point_stays_on_the_floor = T.near(hs[0].p.x, LIM) && T.near(hs[0].p.y, -LIM) && hs[0].p.z === 0;
        T.dragTo(hs[2], new V3(0.1, 0.2, 0)); T.dragTo(hs[5], new V3(-0.4, -0.3, 0.5)); T.step(); o.still_right_after_moving = nearest() && agrees() && halfway() && s.n - s.links + s.tris === 1;
        T.press(0); T.step(); o.add_a_point = s.n === N0 + 1 && hs[N0].mesh.visible && hs[N0].p.z === 0 && nearest() && agrees() && s.n - s.links + s.tris === 1;
        for (let i = 0; i < NMAX - N0; i++) T.press(0); T.step(); o.back_to_four = s.n === 4 && !hs[4].mesh.visible && agrees() && nearest();
        T.press(1); T.step(); o.links_hide = !s.show && !links.obj.visible;
        return o;
      },
    };
  },
};
