// Green's theorem: a loop on the floor in a swirling field. The field's push added up round the loop (the
// circulation) equals the curl added up over the inside. The posts show the curl: up where it adds to that total,
// down where it takes away. The viewer reshapes the loop and the two numbers move together.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 6, HS = 0.45, GN = 21, LIM = 1.95, TWO = 2 * Math.PI;
// A swirl that dies away at radius 1.73 and runs backwards beyond it. Its curl, worked out by hand, is 1 at the centre,
// 0 at radius 1.22 and negative beyond.
export const field = (x, y) => { const g = (1 - (x * x + y * y) / 3) / 2; return [-y * g, x * g]; };
export const curl = (x, y) => 1 - 2 * (x * x + y * y) / 3;
// The push of the field round a closed polygon [[x, y], ...]: Simpson's rule on each side, exact for this field.
export function circulation(P) { let sum = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], f0 = field(a[0], a[1]), f1 = field((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), f2 = field(b[0], b[1]);
  sum += ((f0[0] + 4 * f1[0] + f2[0]) * dx + (f0[1] + 4 * f1[1] + f2[1]) * dy) / 6; }); return sum; }
// The curl added up inside the polygon: signed triangles from the origin to each side, each by the three-midpoint rule, exact for this curl.
export function curlInside(P) { let sum = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length], area = (a[0] * b[1] - a[1] * b[0]) / 2;
  sum += area / 3 * (curl(a[0] / 2, a[1] / 2) + curl(b[0] / 2, b[1] / 2) + curl((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)); }); return sum; }
export const areaOf = P => P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + (a[0] * b[1] - a[1] * b[0]) / 2; }, 0);
// How many times the polygon goes round the point (x, y), anticlockwise counted positive.
export function winding(P, x, y) { let w = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length], side = (b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1]); if (a[1] <= y) { if (b[1] > y && side > 0) w++; } else if (b[1] <= y && side < 0) w--; }); return w; }
const hex = (cx, cy, r, turn = 0) => Array.from({ length: N }, (_, i) => [cx + r * Math.cos(TWO * i / N + turn), cy + r * Math.sin(TWO * i / N + turn)]);
const LOOPS = [{ name: 'Round the middle', pts: hex(0.25, -0.1, 1.0, 0.3) }, { name: 'Out at the edge', pts: hex(1.25, 0.95, 0.6) }, { name: 'Whole swirl', pts: hex(0, 0, Math.sqrt(3.6)) }];
function darts(k, n, color) {
  const m = k.add(new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 1, 8).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color }), n)); m.frustumCulled = false;
  const Mx = new THREE.Matrix4(), qu = new THREE.Quaternion(), sc = new V3(), u = new V3(), Y = new V3(0, 1, 0);
  return { put(i, p, v, len) { const L = v.length(), w = Math.min(1, len / 0.25); if (L > 1e-9) qu.setFromUnitVectors(Y, u.copy(v).divideScalar(L)); else len = 0;
    Mx.compose(u.multiplyScalar(-len / 2).add(p), qu, sc.set(w, len, w)); m.setMatrixAt(i, Mx); }, flush() { m.instanceMatrix.needsUpdate = true; } };
}
export default {
  id: 'greens-theorem', group: 'Vector calculus', title: 'Green’s theorem', blurb: 'Push round a loop equals the curl inside it.',
  create(k) {
    k.refGrid(2);
    const s = { loop: 0, circ: 0, inside: 0, area: 0 }, v = new V3(), p = new V3(), P = Array.from({ length: N }, () => [0, 0]);
    const fd = darts(k, 121, C.blue); for (let i = 0; i < 121; i++) { p.set(-2 + 0.4 * (i % 11), -2 + 0.4 * Math.floor(i / 11), 0.02); const [fx, fy] = field(p.x, p.y); fd.put(i, p, v.set(fx, fy, 0), Math.min(0.36, 0.75 * v.length())); } fd.flush();
    const flat = q => { q.x = Math.max(-LIM, Math.min(LIM, q.x)); q.y = Math.max(-LIM, Math.min(LIM, q.y)); q.z = 0; return q; };
    const hs = P.map(() => k.handle(new V3(), C.yellow, { radius: 0.11, constrain: flat }));
    const load = n => { s.loop = n; hs.forEach((h, i) => h.p.set(LOOPS[n].pts[i][0], LOOPS[n].pts[i][1], 0)); k.dirty(); };
    const loop = k.dyn(N + 1, C.yellow, 1, true), up = k.dyn(2 * GN * GN, C.green, 0.9), down = k.dyn(2 * GN * GN, C.red, 0.9), dir = k.arrow(C.yellow, { shaft: 0.03, head: 0.2, headR: 0.09 }); load(0);
    return {
      hint: 'Grab any yellow ball and reshape the loop. The yellow arrow shows which way round it runs.',
      buttons: [{ label: () => LOOPS[(s.loop + 1) % LOOPS.length].name, act: () => load((s.loop + 1) % LOOPS.length) }, { label: () => 'Reverse', act: () => { const q = hs.map(h => h.p.clone()).reverse(); hs.forEach((h, i) => h.p.copy(q[i])); } }],
      s, hs, P,
      update() {
        hs.forEach((h, i) => { P[i][0] = h.p.x; P[i][1] = h.p.y; loop.put(i, v.set(h.p.x, h.p.y, 0.012)); }); loop.put(N, v.set(P[0][0], P[0][1], 0.012)); loop.flush();
        s.circ = circulation(P); s.inside = curlInside(P); s.area = areaOf(P);
        // a post at each grid point the loop goes round: its height is the curl there, times the number of times round
        let nu = 0, nd = 0; for (let i = 0; i < GN * GN; i++) { const x = -2 + 0.2 * (i % GN), y = -2 + 0.2 * Math.floor(i / GN), w = winding(P, x, y); if (!w) continue; const z = w * curl(x, y) * HS;
          if (z > 0) { up.put(nu++, v.set(x, y, 0)); up.put(nu++, v.set(x, y, z)); } else { down.put(nd++, v.set(x, y, 0)); down.put(nd++, v.set(x, y, z)); } }
        up.flush(nu); down.flush(nd); dir.set(v.copy(hs[0].p).lerp(hs[1].p, 0.3).setZ(0.03), p.copy(hs[0].p).lerp(hs[1].p, 0.7).setZ(0.03)); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 560, y); };
        row('Circulation round the loop', fmt(s.circ, 3), 150, css(C.yellow)); row('Curl added up inside', fmt(s.inside, 3), 204);
        row('Area inside the loop', fmt(Math.abs(s.area)), 258); row('Average curl inside', Math.abs(s.area) > 0.01 ? fmt(s.inside / s.area) : 'none', 312);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const msg = Math.abs(s.circ) < 0.02 ? ['Here the two kinds of post cancel, so the field', 'gives the loop no net push round.'] : s.area < 0 ? ['The loop now runs clockwise, so every post counts', 'with the opposite sign, and so does the push.']
          : s.circ < 0 ? ['The loop runs anticlockwise, yet the total is', 'negative: the red posts outweigh the green ones.'] : ['Stretch the loop outward over the red posts and', 'both numbers fall together.'];
        ['Each post shows the curl at its foot: green and up', 'where it adds to the total, red and down where it', 'takes away. Added up over the inside, they give the', 'same number as the push of the field round the loop.'].concat(msg).forEach((l, i) => x.fillText(l, 44, 378 + 38 * i + (i > 3 ? 14 : 0)));
      },
      reset() { load(0); },
      test(T) {
        const o = {}, e = 1e-5, pts = () => hs.map(h => [h.p.x, h.p.y]);
        o.curl_matches_slopes = [[0.3, -0.4], [1.5, 1.1], [-1.9, 0.2], [0, 0]].every(([x, y]) => T.near(curl(x, y), (field(x + e, y)[1] - field(x - e, y)[1] - field(x, y + e)[0] + field(x, y - e)[0]) / (2 * e), 1e-8));
        // the curl inside by the textbook formulas for a polygon's area and its second moment, with no triangles
        const byMoments = Q => { let a = 0, m = 0; Q.forEach((u, i) => { const w = Q[(i + 1) % Q.length], c = u[0] * w[1] - w[0] * u[1]; a += c / 2; m += c * (u[0] ** 2 + u[0] * w[0] + w[0] ** 2 + u[1] ** 2 + u[1] * w[1] + w[1] ** 2) / 12; }); return a - 2 * m / 3; };
        // the circulation by brute force: 4000 short steps along each side
        const brute = Q => { let sum = 0; Q.forEach((u, i) => { const w = Q[(i + 1) % Q.length]; for (let j = 0; j < 4000; j++) { const t = (j + 0.5) / 4000, f = field(u[0] + (w[0] - u[0]) * t, u[1] + (w[1] - u[1]) * t); sum += (f[0] * (w[0] - u[0]) + f[1] * (w[1] - u[1])) / 4000; } }); return sum; };
        o.two_sides_agree = T.near(s.circ, s.inside, 1e-12) && s.circ > 1 && T.near(s.inside, byMoments(pts()), 1e-12) && T.near(s.circ, brute(pts()), 1e-7);
        o.unit_square_by_hand = T.near(circulation([[0, 0], [1, 0], [1, 1], [0, 1]]), 5 / 9, 1e-12) && T.near(curlInside([[0, 0], [1, 0], [1, 1], [0, 1]]), 5 / 9, 1e-12);
        T.dragTo(hs[0], new V3(1.9, 1.8, 0.7)); T.dragTo(hs[3], new V3(-1.2, 0.4, 0)); T.step(); o.reshaped_still_agree = T.near(s.circ, s.inside, 1e-12) && T.near(s.circ, brute(pts()), 1e-7) && T.near(s.inside, byMoments(pts()), 1e-12) && T.near(hs[0].p.z, 0);
        const c0 = s.circ; T.press(1); o.reverse_flips_both = T.near(s.circ, -c0, 1e-12) && T.near(s.inside, -c0, 1e-12) && s.area < 0;
        T.press(0); o.edge_loop_is_negative = s.loop === 1 && s.circ < -0.1 && s.area > 0 && T.near(s.circ, s.inside, 1e-12);
        // a regular hexagon of circumradius R has area 3 root 3 R^2 / 2 and second moment 5 root 3 R^4 / 8, so the curl inside is zero when R^2 = 3.6
        T.press(0); const R2 = 3.6, hexTotal = 1.5 * Math.sqrt(3) * R2 - 2 / 3 * 0.625 * Math.sqrt(3) * R2 * R2; o.whole_swirl_cancels = s.loop === 2 && Math.abs(hexTotal) < 1e-12 && Math.abs(s.circ) < 1e-12 && Math.abs(s.inside) < 1e-12 && T.near(s.area, 1.5 * Math.sqrt(3) * R2, 1e-9);
        // a figure of eight: one lobe anticlockwise and one clockwise, and the theorem still holds with signs
        const eight = [[-0.5, -0.5], [1.5, 0.5], [1.5, -0.5], [-0.5, 0.5]]; o.figure_of_eight = T.near(circulation(eight), curlInside(eight), 1e-12) && Math.abs(circulation(eight)) > 0.1 && winding(eight, -0.3, 0) === 1 && winding(eight, 1.3, 0) === -1 && winding(eight, 0.5, 1) === 0;
        T.dragTo(hs[2], new V3(-9, -9, 3)); o.kept_on_floor = T.near(hs[2].p.x, -LIM) && T.near(hs[2].p.y, -LIM) && T.near(hs[2].p.z, 0);
        return o;
      },
    };
  },
};
