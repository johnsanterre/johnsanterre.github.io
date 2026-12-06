// The hyperbolic plane, drawn as the Poincaré disk. Straight lines are arcs that meet the edge circle at right
// angles, and the edge is infinitely far away. A triangle's angles sum to less than 180° and the shortfall is its
// area; through a point off a line, a whole fan of lines never meets that line.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, DD = 1.8, ZC = 0.2, DEG = Math.PI / 180, RMAX = 0.94, NS = 33, NL = 65, FAN = 5, START = [[0.05, 0.55], [-0.5, -0.3], [0.55, -0.25]], FAR = [90, 210, 330].map(a => [0.93 * Math.cos(a * DEG), 0.93 * Math.sin(a * DEG)]);
const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
// The motion of the disk that carries p to the centre, and its inverse. Both keep every angle and every hyperbolic distance.
export const toCentre = (p, z) => cdiv([z[0] - p[0], z[1] - p[1]], [1 - p[0] * z[0] - p[1] * z[1], p[1] * z[0] - p[0] * z[1]]);
export const fromCentre = (p, w) => cdiv([w[0] + p[0], w[1] + p[1]], [1 + p[0] * w[0] + p[1] * w[1], p[0] * w[1] - p[1] * w[0]]);
export const dist = (p, q) => 2 * Math.atanh(Math.hypot(...toCentre(p, q)));
// Seen with a moved to the centre, the lines through a are straight, so the angle at a is the plain angle there.
export function angleAt(a, b, c) { const u = toCentre(a, b), w = toCentre(a, c); return Math.abs(Math.atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1])); }
// The point of the line from p toward q at s (0 at p, 1 at q), and the two ends of that whole line on the edge circle.
export const along = (p, q, s) => { const w = toCentre(p, q); return fromCentre(p, [s * w[0], s * w[1]]); };
// The same line in equal hyperbolic steps, which keeps a drawn arc smooth even when an end is far out near the edge.
export const even = (p, q, s) => { const w = toCentre(p, q), l = Math.hypot(w[0], w[1]), f = l < 1e-9 ? 0 : Math.tanh(s * Math.atanh(l)) / l; return fromCentre(p, [f * w[0], f * w[1]]); };
export const ends = (p, q) => { const w = toCentre(p, q), l = Math.hypot(w[0], w[1]); return [fromCentre(p, [w[0] / l, w[1] / l]), fromCentre(p, [-w[0] / l, -w[1] / l])]; };
// Area from the three side lengths alone (the hyperbolic form of L'Huilier's formula), with no angle in it.
export function area(a, b, c) { const x = dist(b, c), y = dist(c, a), z = dist(a, b), h = (x + y + z) / 2, t = v => Math.tanh(v / 2); return 4 * Math.atan(Math.sqrt(Math.max(0, t(h) * t(h - x) * t(h - y) * t(h - z)))); }
// Distance from a to the whole line through b and c, and the lines through a that miss it: the two pink limit lines
// leave a toward the ends of the line; miss is the angle filled by the lines that never meet it; dir(f) runs across that fan.
export function parallels(a, b, c) {
  const z = toCentre(b, a), w = toCentre(b, c), d = Math.asinh(2 * Math.abs(z[1] * w[0] - z[0] * w[1]) / Math.hypot(w[0], w[1]) / (1 - z[0] * z[0] - z[1] * z[1]));
  const e = ends(b, c), m = e.map(q => toCentre(a, q)), t1 = Math.atan2(m[0][1], m[0][0]), dl = Math.atan2(m[0][0] * m[1][1] - m[0][1] * m[1][0], m[0][0] * m[1][0] + m[0][1] * m[1][1]), miss = Math.PI - Math.abs(dl);
  return { d, e, miss, dir: f => t1 + dl + Math.sign(dl || 1) * miss * f, hit: t1 + dl / 2 };
}
export default {
  id: 'hyperbolic-disk', group: 'Geometry', title: 'Hyperbolic plane', blurb: 'A disk where triangles have too little angle.',
  create(k) {
    const s = { mode: 0, ang: [0, 0, 0], sum: 0, defect: 0, area: 0, d: 0, miss: 0 }, v = new V3(), W = (z, out, y = 0) => out.set(DD * z[0], y, ZC + DD * z[1]), ring = [];
    for (let i = 0; i < 96; i++) for (const j of [i, i + 1]) ring.push(DD * Math.cos(j * Math.PI / 48), 0, ZC + DD * Math.sin(j * Math.PI / 48)); k.add(k.segs(ring, 0xffffff, 0.9));
    const back = k.add(new THREE.Mesh(new THREE.CircleGeometry(DD, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1d3f5a, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }))); back.position.set(0, 0.04, ZC);
    const inDisk = p => { const x = p.x / DD, z = (p.z - ZC) / DD, r = Math.hypot(x, z), f = r > RMAX ? RMAX / r : 1; return p.set(DD * x * f, 0, ZC + DD * z * f); };
    const hs = START.map((p, i) => k.handle(W(p, new V3()), i ? C.blue : C.yellow, { radius: 0.11, constrain: inDisk })), P = () => hs.map(h => [h.p.x / DD, (h.p.z - ZC) / DD]);
    const fill = k.param(20, 20, C.pink, { opacity: 0.4, everyU: 5, everyV: 5, wire: 0.15 }), rim = k.dyn(3 * (NS - 1) + 1, 0xffffff, 1, true), whole = [0, 1, 2].map(() => k.dyn(NL, 0xffffff, 0.99, true)), lim = [0, 1].map(() => k.dyn(NL, C.pink, 1, true)), fan = k.dyn(FAN * (NL - 1) * 2, C.yellow, 0.6);
    const labs = ['A', 'B', 'C'].map((t, i) => k.label(t, css(i ? C.blue : C.yellow), { size: 0.7 })), tt = i => Math.sin(Math.PI * (i / (NL - 1) - 0.5)); let drawn = '';
    return {
      hint: 'Grab a corner and move it inside the disk. The edge circle is infinitely far away.',
      buttons: [{ label: () => s.mode ? 'Triangle' : 'Parallels', act: () => { s.mode = 1 - s.mode; } }, { label: () => 'Far corners', act: () => hs.forEach((h, i) => W(FAR[i], h.p)) }],
      s, hs, whole, P,
      update() {
        const key = P().join() + s.mode; if (key === drawn) return; drawn = key;       // nothing moved: the picture stands
        const [a, b, c] = P(), T3 = [a, b, c]; s.ang = [angleAt(a, b, c), angleAt(b, c, a), angleAt(c, a, b)]; s.sum = s.ang[0] + s.ang[1] + s.ang[2]; s.defect = Math.PI - s.sum; s.area = area(a, b, c);
        const par = parallels(a, b, c); s.d = par.d; s.miss = par.miss;
        // whole[i] is the complete line through corner i and the next one; whole[1], through B and C, is the blue line
        T3.forEach((p, i) => { const q = T3[(i + 1) % 3], e = ends(p, q)[0]; for (let n = 0; n < NS - 1 || (i === 2 && n < NS); n++) rim.put(i * (NS - 1) + n, W(even(p, q, n / (NS - 1)), v, -0.01)); for (let n = 0; n < NL; n++) whole[i].put(n, W(along(p, e, tt(n)), v)); whole[i].flush(); labs[i].position.set(hs[i].p.x, -0.05, hs[i].p.z + 0.3); });
        rim.flush(); fill.set((u, t, out) => W(even(a, even(b, c, u), t), out, 0.02));
        const tri = !s.mode; fill.mesh.visible = fill.wire.visible = rim.obj.visible = whole[0].obj.visible = whole[2].obj.visible = tri; whole[0].obj.material.opacity = whole[2].obj.material.opacity = 0.3; whole[1].obj.material.color.setHex(tri ? 0xffffff : C.blue); whole[1].obj.material.opacity = tri ? 0.3 : 1;
        lim[0].obj.visible = lim[1].obj.visible = fan.obj.visible = !tri;
        if (!tri) { par.e.forEach((e, i) => { for (let n = 0; n < NL; n++) lim[i].put(n, W(along(a, e, tt(n)), v, -0.01)); lim[i].flush(); });
          for (let j = 0, m = 0; j < FAN; j++) { const th = par.dir((j + 1) / (FAN + 1)), u = [Math.cos(th), Math.sin(th)]; for (let n = 0; n < NL - 1; n++) { fan.put(m++, W(fromCentre(a, [tt(n) * u[0], tt(n) * u[1]]), v)); fan.put(m++, W(fromCentre(a, [tt(n + 1) * u[0], tt(n + 1) * u[1]]), v)); } } fan.flush(); }
        k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col, X = 520) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, X, y); }, d = r => fmt(r / DEG, 1) + '°'; x.font = '38px ' + SERIF;
        if (!s.mode) {
          ['A', 'B', 'C'].forEach((n, i) => { x.fillStyle = css(i ? C.blue : C.yellow); x.fillText(n + '  ' + d(s.ang[i]), 44 + 230 * i, 150); });
          row('Sum of the angles', d(s.sum), 212, '#e8eaee'); row('Short of 180° by', d(s.defect) + ' = ' + fmt(s.defect, 3), 264, css(C.pink), 400); row('Area, from the side lengths', fmt(s.area, 3), 316, css(C.pink), 540);
          x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
          ['Straight lines here are arcs that meet the edge', 'circle at right angles, and a step near the edge is', 'far longer than it looks. A triangle\'s angles sum to', 'less than 180°, and the shortfall in radians is its area.'].concat(s.defect < 3 * DEG ? ['A small triangle is nearly flat: almost 180°.'] : s.sum < 30 * DEG ? ['However far the corners go, the area stays below π.'] : ['Bigger triangles have thinner corners.']).forEach((l, i) => x.fillText(l, 44, 392 + 38 * i));
        } else {
          row('From A to the blue line', fmt(s.d, 3), 150, css(C.yellow), 560); row('Fan of lines that miss it', d(s.miss), 212, css(C.pink), 560); row('The same fan in a flat plane', d(0), 264, '#9aa3b2', 560);
          x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
          (s.d < 0.01 ? ['A is on the blue line, so every line through A', 'crosses it. Move A off the line.'] : ['The two pink lines through A reach the blue line', 'only at the edge circle, which is infinitely far away,', 'so they never meet it. Nor does any line between', 'them, like the yellow ones. In a flat plane exactly', 'one line through A would miss the blue line. The', 'further A is from the line, the wider the fan.']).forEach((l, i) => x.fillText(l, 44, 340 + 38 * i));
        }
      },
      reset() { s.mode = 0; hs.forEach((h, i) => W(START[i], h.p)); k.dirty(); },
      test(T) {
        const o = {}, sq = p => p[0] * p[0] + p[1] * p[1];
        // Independent: distance by the cosh formula, angles by the hyperbolic law of cosines on the three side lengths.
        const far = (p, q) => Math.acosh(1 + 2 * sq([p[0] - q[0], p[1] - q[1]]) / ((1 - sq(p)) * (1 - sq(q)))), cosRule = (a, b, c) => { const X = far(b, c), Y = far(c, a), Z = far(a, b); return Math.acos((Math.cosh(Y) * Math.cosh(Z) - Math.cosh(X)) / (Math.sinh(Y) * Math.sinh(Z))); };
        // Independent: the circle through p and q that crosses the unit circle at right angles has centre c with 2 c.p = 1 + |p|²
        // and 2 c.q = 1 + |q|², and radius² = |c|² - 1. A point is on one side of the line or the other by being inside it or not.
        const circle = (p, q) => { const det = 2 * (p[0] * q[1] - p[1] * q[0]), u = 1 + sq(p), w = 1 + sq(q), c = [(u * q[1] - w * p[1]) / det, (w * p[0] - u * q[0]) / det]; return { c, r2: sq(c) - 1 }; }, side = (ci, z) => Math.sign(sq([z[0] - ci.c[0], z[1] - ci.c[1]]) - ci.r2);
        // Independent: the area as the sum of 4 dx dy / (1 - r²)² over a fine grid of cells inside the triangle.
        const count = (a, b, c) => { const cs = [circle(a, b), circle(b, c), circle(c, a)], want = [side(cs[0], c), side(cs[1], a), side(cs[2], b)], n = 900, hh = 2 / n; let A = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const z = [-1 + (i + 0.5) * hh, -1 + (j + 0.5) * hh], r2 = sq(z); if (r2 < 1 && cs.every((ci, m) => side(ci, z) === want[m])) A += 4 * hh * hh / (1 - r2) ** 2; } return A; };
        T.step(); let [a, b, c] = P(); o.angles_match_the_cosine_rule = T.near(s.ang[0], cosRule(a, b, c), 1e-9) && T.near(s.ang[1], cosRule(b, c, a), 1e-9) && T.near(s.ang[2], cosRule(c, a, b), 1e-9) && T.near(dist(a, b), far(a, b), 1e-9);
        o.shortfall_is_the_area = s.defect > 0.3 && T.near(s.defect, s.area, 1e-9) && T.near(count(a, b, c), s.defect, 0.02);
        // every whole line drawn ends on the edge circle and lies on a circle that crosses it at right angles
        o.lines_meet_the_edge_at_right_angles = whole.every((wl, i) => { const pt = n => [wl.arr[3 * n] / DD, (wl.arr[3 * n + 2] - ZC) / DD], ci = circle(P()[i], P()[(i + 1) % 3]); return T.near(sq(pt(0)), 1, 1e-5) && T.near(sq(pt(NL - 1)), 1, 1e-5) && [0, 9, 20, 32, 50, 64].every(n => Math.abs(sq([pt(n)[0] - ci.c[0], pt(n)[1] - ci.c[1]]) - ci.r2) < 1e-4); });
        T.dragTo(hs[0], new V3(0.054, 0.3, ZC + 0.066)); T.dragTo(hs[1], new V3(-0.06, 0, ZC - 0.036)); T.dragTo(hs[2], new V3(0.066, 0, ZC - 0.042)); T.step(); o.small_triangle_is_nearly_flat = s.sum < Math.PI && s.sum > 179 * DEG && T.near(s.defect, s.area, 1e-9) && T.near(hs[0].p.y, 0);
        T.press(1); T.step(); [a, b, c] = P(); o.far_corners = s.sum < 30 * DEG && s.area < Math.PI && s.area > 2.6 && T.near(s.defect, s.area, 1e-9) && T.near(s.ang[0], cosRule(a, b, c), 1e-7);
        T.dragTo(hs[0], new V3(3, 0, 3)); T.step(); o.corner_stays_inside = T.near(Math.hypot(hs[0].p.x, hs[0].p.z - ZC), RMAX * DD, 1e-9);
        T.press(0); T.dragTo(hs[0], new V3(0.2, 0, ZC + 1.0)); T.dragTo(hs[1], new V3(-0.9, 0, ZC - 0.5)); T.dragTo(hs[2], new V3(0.8, 0, ZC - 0.7)); T.step(); [a, b, c] = P();
        // Independent: the nearest point of the blue line, found by trying 20,001 of its points, and the classical angle of parallelism
        const e0 = ends(b, c)[0]; let near = 9; for (let i = 1; i < 20000; i++) near = Math.min(near, far(a, along(b, e0, Math.tanh(-9 + 18 * i / 20000)))); const par = parallels(a, b, c);
        o.fan_of_parallels = s.mode === 1 && T.near(s.d, near, 1e-5) && T.near(s.miss, Math.PI - 4 * Math.atan(Math.exp(-near)), 1e-5) && s.miss > 0.5;
        const bc = circle(b, c), crosses = th => { let lo = 0, hi = 0; for (let i = 0; i <= 400; i++) { const t = Math.tanh(-8 + i / 25), sd = side(bc, fromCentre(a, [t * Math.cos(th), t * Math.sin(th)])); if (sd < 0) lo++; else hi++; } return lo > 0 && hi > 0; };
        o.fan_lines_never_meet_the_line = [0.02, 0.3, 0.5, 0.8, 0.98].every(f => !crosses(par.dir(f))) && crosses(par.hit) && crosses(par.dir(-0.05)) && crosses(par.dir(1.05));
        return o;
      },
    };
  },
};
