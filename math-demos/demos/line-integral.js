// Line integral: the work a field does along a path from A to B. The yellow wall above the path shows the work
// added up so far. This field has curl 1 everywhere, so the work depends on the path: two paths between the same
// ends differ by exactly the area between them.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, A = new V3(-1.6, -0.9, 0), B = new V3(1.6, 0.9, 0), SEG = 16, M = 4 * SEG, ZS = 0.3, STARTS = [[-1.0, -1.45], [0.25, -1.2], [1.35, -0.35]];
// A steady wind toward +x plus a turn about the upright axis. Its curl is 1 at every point.
export const field = (x, y) => [0.4 - y / 2, x / 2];
// A smooth curve through the given points (Catmull-Rom), as n straight pieces between each pair: a flat list x, y, x, y, ...
export function curve(P, n = SEG) {
  const out = [], at = i => P[Math.max(0, Math.min(P.length - 1, i))];
  for (let s = 0; s < P.length - 1; s++) for (let j = 0; j < n + (s === P.length - 2 ? 1 : 0); j++) { const t = j / n, a = at(s - 1), b = at(s), c = at(s + 1), e = at(s + 2);
    for (const q of ['x', 'y']) out.push(0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + e[q]) * t ** 3)); }
  return out;
}
// The work along the straight pieces of a path, as a running total. The field is linear, so its value at the middle of a piece is its average over the piece.
export function work(pts, F = field) { const run = [0]; for (let i = 0; i + 3 < pts.length; i += 2) { const [fx, fy] = F((pts[i] + pts[i + 2]) / 2, (pts[i + 1] + pts[i + 3]) / 2); run.push(run[run.length - 1] + fx * (pts[i + 2] - pts[i]) + fy * (pts[i + 3] - pts[i + 1])); } return run; }
// The area between the path and the straight line back to its start, positive when the path runs anticlockwise round it.
export const areaBetween = pts => { let a = 0; for (let i = 0, n = pts.length / 2; i < n; i++) { const j = (i + 1) % n; a += pts[2 * i] * pts[2 * j + 1] - pts[2 * j] * pts[2 * i + 1]; } return a / 2; };
function darts(k, n, color) {
  const m = k.add(new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 1, 8).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color }), n)); m.frustumCulled = false;
  const Mx = new THREE.Matrix4(), qu = new THREE.Quaternion(), sc = new V3(), u = new V3(), UP = new V3(0, 1, 0);
  return { put(i, p, v, len) { const L = v.length(), w = Math.min(1, len / 0.25); if (L > 1e-9) qu.setFromUnitVectors(UP, u.copy(v).divideScalar(L)); else len = 0;
    Mx.compose(u.multiplyScalar(-len / 2).add(p), qu, sc.set(w, len, w)); m.setMatrixAt(i, Mx); }, flush() { m.instanceMatrix.needsUpdate = true; } };
}
export default {
  id: 'line-integral', group: 'Vector calculus', title: 'Line integral', blurb: 'Work along a path, and why the path matters.',
  create(k) {
    k.refGrid(2);
    const s = { work: 0, straight: 0, area: 0 }, v = new V3(), p = new V3(); let pts = [], run = [0], drawn = '';
    const fd = darts(k, 81, C.blue); for (let i = 0; i < 81; i++) { p.set(-1.8 + 0.45 * (i % 9), -1.8 + 0.45 * Math.floor(i / 9), 0.02); const [fx, fy] = field(p.x, p.y); fd.put(i, p, v.set(fx, fy, 0), Math.min(0.4, 0.3 * v.length())); } fd.flush();
    const flat = q => { q.x = Math.max(-1.95, Math.min(1.95, q.x)); q.y = Math.max(-1.95, Math.min(1.95, q.y)); q.z = 0; return q; };
    const hs = STARTS.map(([x, y]) => k.handle(new V3(x, y, 0), C.yellow, { radius: 0.12, constrain: flat }));
    const chord = work([A.x, A.y, B.x, B.y]); s.straight = chord[1];
    // the straight path and its wall never move; the yellow path and wall follow the three balls
    k.add(k.segs([A.x, A.y, 0.01, B.x, B.y, 0.01, B.x, B.y, -2, B.x, B.y, 2], C.grey, 0.8)); k.param(1, 1, C.grey, { opacity: 0.22, wire: 0.25, everyU: 1, everyV: 1 }).set((a, b, out) => out.lerpVectors(A, B, a).setZ(b * a * s.straight * ZS));
    const wall = k.param(M, 1, C.yellow, { opacity: 0.4, wire: 0.5, everyU: M, everyV: 1 }), line = k.dyn(M + 1, C.yellow, 1, true), top = k.ball(C.yellow, 0.075), top0 = k.ball(C.grey, 0.075); top0.position.set(B.x, B.y, s.straight * ZS);
    k.ball(C.white, 0.07).position.copy(A); k.ball(C.white, 0.07).position.copy(B); k.label('A', '#ffffff', { size: 0.7 }).position.set(A.x - 0.25, A.y, 0.25); k.label('B', '#ffffff', { size: 0.7 }).position.set(B.x + 0.28, B.y, 0.12);
    const onChord = () => hs.forEach((h, i) => h.p.lerpVectors(A, B, (i + 1) / 4));
    return {
      hint: 'Grab a yellow ball and bend the path from A to B. The height of the yellow wall is the work so far.',
      buttons: [{ label: () => 'Straight path', act: onChord }, { label: () => 'Other side', act: () => { const d = B.clone().sub(A).normalize(); hs.forEach(h => { const r = h.p.clone().sub(A); flat(h.p.copy(A).addScaledVector(d, 2 * r.dot(d)).sub(r)); }); } }],
      s, hs, top,
      update() {
        const key = hs.map(h => h.p.x + ',' + h.p.y).join(); if (key === drawn) return; drawn = key;
        pts = curve([A, hs[0].p, hs[1].p, hs[2].p, B]); run = work(pts); s.work = run[M]; s.area = areaBetween(pts);
        for (let i = 0; i <= M; i++) line.put(i, v.set(pts[2 * i], pts[2 * i + 1], 0.012)); line.flush();
        wall.set((a, b, out) => { const i = Math.round(a * M); return out.set(pts[2 * i], pts[2 * i + 1], b * run[i] * ZS); }); top.position.set(B.x, B.y, s.work * ZS); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 590, y); };
        row('Work along your path', fmt(s.work), 150, css(C.yellow)); row('Work along the straight path', fmt(s.straight), 204, '#9aa3b2'); row('Difference', fmt(s.work - s.straight), 258);
        row('Area between the two paths', fmt(Math.abs(s.area)), 312);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const same = Math.abs(s.area) < 0.005, msg = same ? ['Your path and the straight path enclose no area,', 'so the field does the same work along both.']
          : s.area > 0 ? ['Your path runs with the turn of the field, so the', 'field does more work on it than on the straight one.'] : ['Your path runs against the turn of the field, so the', 'field does less work on it than on the straight one.'];
        ['Work adds up the push of the field along the path.', 'With the arrows it rises; against them it falls.'].concat(msg, ['This field has curl 1 everywhere, so the difference', 'is exactly the area between the two paths.']).forEach((l, i) => x.fillText(l, 44, 378 + 38 * i + 12 * Math.floor(i / 2)));
      },
      reset() { STARTS.forEach(([x, y], i) => hs[i].p.set(x, y, 0)); k.dirty(); },
      test(T) {
        const o = {}, e = 1e-5, c = (x, y) => (field(x + e, y)[1] - field(x - e, y)[1] - field(x, y + e)[0] + field(x, y - e)[0]) / (2 * e);
        o.curl_is_one = [[0, 0], [1.3, -0.7], [-1.9, 1.1]].every(([x, y]) => T.near(c(x, y), 1, 1e-8));
        // the same work by a different rule: the trapezium rule on many more, shorter pieces of the same polyline
        const fine = P => { let w = 0; for (let i = 0; i + 3 < P.length; i += 2) for (let j = 0; j < 20; j++) { const x0 = P[i] + (P[i + 2] - P[i]) * j / 20, y0 = P[i + 1] + (P[i + 3] - P[i + 1]) * j / 20, x1 = P[i] + (P[i + 2] - P[i]) * (j + 1) / 20, y1 = P[i + 1] + (P[i + 3] - P[i + 1]) * (j + 1) / 20, f0 = field(x0, y0), f1 = field(x1, y1); w += ((f0[0] + f1[0]) * (x1 - x0) + (f0[1] + f1[1]) * (y1 - y0)) / 2; } return w; };
        o.work_matches_fine_sum = T.near(s.work, fine(pts), 1e-9) && T.near(top.position.z, s.work * ZS, 1e-9);
        o.difference_is_area = T.near(s.work - s.straight, s.area, 1e-9) && s.area > 1 && pts.length === 2 * (M + 1);
        o.straight_work_closed_form = T.near(s.straight, 0.4 * (B.x - A.x) + (A.x * B.y - A.y * B.x) / 2, 1e-12);
        T.dragTo(hs[1], new V3(-0.4, 1.7, 0.8)); T.step(); o.reshaped_still_area = T.near(s.work - s.straight, s.area, 1e-9) && T.near(hs[1].p.z, 0) && T.near(s.work, fine(pts), 1e-9);
        const d0 = s.work - s.straight; T.press(1); o.other_side_flips_difference = T.near(s.work - s.straight, -d0, 1e-9) && T.near(s.area, -d0, 1e-9);
        T.press(0); o.straight_agrees = T.near(s.work, s.straight, 1e-12) && T.near(s.area, 0, 1e-12);
        // a path of three straight legs worked by hand: along y = -0.9 to x = 1.6, then up to B
        o.corner_path_by_hand = T.near(work([A.x, A.y, 1.6, -0.9, B.x, B.y])[2], (0.4 + 0.45) * 3.2 + 0.8 * 1.8, 1e-12);
        T.dragTo(hs[0], new V3(-9, 9, 0)); o.kept_on_floor = T.near(hs[0].p.x, -1.95) && T.near(hs[0].p.y, 1.95);
        return o;
      },
    };
  },
};
