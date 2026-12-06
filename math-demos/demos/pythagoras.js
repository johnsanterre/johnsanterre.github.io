// Pythagoras by rearrangement. Four copies of a right triangle with legs a and b sit in a square of side a + b.
// Placed one way they leave a tilted square of side c uncovered; slid another way they leave the squares a² and
// b². The triangles never change, so the uncovered areas are equal: a² + b² = c².
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, L = 7, S = 2.8 / L, X0 = -1.4, Z0 = -0.75, AMIN = 1, AMAX = 6;
const clamp01 = v => Math.max(0, Math.min(1, v));
// The four triangles as corner lists [x, y] in the square from 0 to 7, for leg a and slide u from 0 to 1.
// The first never moves. One slides across the gap in the first half, the other two along the edges in the second.
export function tris(a, u) {
  const b = L - a, t3 = clamp01(2 * u), t2 = clamp01(2 * u - 1), sh = (t, dx, dy) => t.map(([x, y]) => [x + dx, y + dy]);
  return [[[0, 0], [a, 0], [0, b]], sh([[L, 0], [L, a], [a, 0]], 0, b * t2), sh([[L, L], [b, L], [L, a]], -b * t3, -a * t3), sh([[0, L], [0, b], [b, L]], a * t2, 0)];
}
export default {
  id: 'pythagoras', group: 'Geometry', title: 'Pythagoras\' theorem', blurb: 'Slide four triangles and a² + b² becomes c².',
  create(k) {
    const P = (x, y, out, dy = 0) => out.set(X0 + S * x, dy, Z0 + S * y), s = { a: 3, b: 4, c: 5, u: 0, go: 0 }, v = new V3(), q = [0, 1, 2, 3].map(() => new V3());
    k.add(k.segs([[0, 0, L, 0], [L, 0, L, L], [L, L, 0, L], [0, L, 0, 0]].flatMap(([x, y, X, Y]) => [...P(x, y, v).toArray(), ...P(X, Y, v).toArray()]), 0xffffff, 0.9));
    // the movable corner slides along the foot of the square; near 3 and 4 it clicks to the whole-number triangle
    const corner = k.handle(P(s.a, 0, new V3()), C.yellow, { constrain: w => { let a = Math.max(AMIN, Math.min(AMAX, (w.x - X0) / S)); for (const n of [3, 4]) if (Math.abs(a - n) < 0.08) a = n; return P(a, 0, w); } });
    const rail = k.rail(new V3(-1.4, 0, -1.4), new V3(1.4, 0, -1.4)), slide = k.handle(rail.at(0), C.teal, { constrain: rail.constrain });
    const pos = new Float32Array(36), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mesh = k.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x566074, side: THREE.DoubleSide }))); mesh.frustumCulled = false;
    const rim = k.dyn(24, 0xffffff, 0.85), qc = k.quad(C.pink, 0.6), qa = k.quad(C.blue, 0.6), qb = k.quad(C.green, 0.6);
    const lab = (t, col, size = 0.8) => k.label(t, css(col), { size }), la = lab('a', C.blue), lb = lab('b', C.green), lc = lab('c', C.pink), lcc = lab('c²', C.pink, 1.1), laa = lab('a²', C.blue, 1.1), lbb = lab('b²', C.green, 1.1);
    k.label('slide', css(C.teal), { size: 0.6, wide: 2, upright: true, px: 64 }).position.set(0, 0, -1.72);
    const fade = (qd, lbl, op) => { qd.mesh.material.opacity = 0.6 * op; qd.edge.obj.material.opacity = op; qd.mesh.visible = qd.edge.obj.visible = op > 0.01; lbl.material.opacity = op; };
    return {
      hint: 'Slide the teal ball to move the triangles. Slide the yellow ball to change the triangle.',
      buttons: [{ label: () => s.u < 0.5 ? 'Rearrange' : 'Put back', act: () => { s.go = s.u < 0.5 ? 1 : -1; } }],
      s, corner, slide, rail,
      update(dt) {
        if (slide.held) s.go = 0; if (s.go) { const u = clamp01(rail.t(slide.p) + s.go * dt / 2.2); slide.p.copy(rail.at(u)); if (u === 0 || u === 1) s.go = 0; }
        const a = s.a = Math.round((corner.p.x - X0) / S * 1e6) / 1e6, b = s.b = L - a, u = s.u = rail.t(slide.p), T4 = tris(a, u); s.c = Math.hypot(a, b);
        T4.forEach((t, i) => t.forEach(([x, y], j) => { P(x, y, v, -0.02); pos.set([v.x, v.y, v.z], 9 * i + 3 * j); rim.put(6 * i + 2 * j, v); rim.put(6 * i + (2 * j + 5) % 6, v); })); geo.attributes.position.needsUpdate = true; rim.flush();
        const sq = (qd, pts) => { pts.forEach(([x, y], i) => P(x, y, q[i], 0.02)); qd.set(q[0], q[1], q[2], q[3]); };
        sq(qc, [[a, 0], [L, a], [b, L], [0, b]]); sq(qa, [[0, b], [a, b], [a, L], [0, L]]); sq(qb, [[a, 0], [L, 0], [L, b], [a, b]]);
        const early = clamp01(1 - 2 * u), late = clamp01(2 * u - 1); fade(qc, lcc, early); fade(qa, laa, late); fade(qb, lbb, late);
        P(a / 2, -0.75, la.position, -0.05); P(-0.5, b / 2, lb.position, -0.05); P(a / 2 + 0.45, b / 2 + 0.35, lc.position, -0.05); P(L / 2, L / 2 - 0.3, lcc.position, -0.05); P(a / 2, b + a / 2 - 0.3, laa.position, -0.05); P(a + b / 2, b / 2 - 0.3, lbb.position, -0.05); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 490, y); }, { a, b, c } = s;
        x.font = '38px ' + SERIF; [['a', a, C.blue], ['b', b, C.green], ['c', c, C.pink]].forEach(([n, val, col], i) => { x.fillStyle = css(col); x.fillText(n + '  ' + fmt(val), 44 + 230 * i, 150); }); row('Whole square (a + b)²', fmt((a + b) ** 2), 204, '#e8eaee'); row('Four triangles 4 × ½ab', fmt(2 * a * b), 258, '#9aa3b2');
        row('Left uncovered', fmt((a + b) ** 2 - 2 * a * b), 312, css(C.yellow)); row('c²', fmt(c * c), 376, css(C.pink)); x.fillStyle = css(C.blue); x.fillText('a²', 44, 430); x.fillStyle = '#e8eaee'; x.fillText('+', 100, 430); x.fillStyle = css(C.green); x.fillText('b²', 140, 430); x.fillStyle = '#e8eaee'; x.fillText(fmt(a * a) + ' + ' + fmt(b * b) + ' = ' + fmt(a * a + b * b), 300, 430);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.u < 0.02 ? ['Four copies of the triangle sit in the corners of the', 'square. The gap they leave is a tilted square whose', 'side is the long side c of the triangle.']
          : s.u > 0.98 ? ['The same four triangles now leave two squares, one on', 'each short side. Nothing was added or taken away, so', 'the two gaps have the same area: a² + b² = c².']
          : ['The triangles slide without turning or changing size,', 'so the area they cover stays the same, and so does', 'the area they leave uncovered.']).forEach((l, i) => x.fillText(l, 44, 500 + 38 * i));
      },
      reset() { s.go = 0; P(3, 0, corner.p); slide.p.copy(rail.at(0)); k.dirty(); },
      test(T) {
        const o = {}, inside = ([A, B, D], x, y) => { const f = (p, r) => (r[0] - p[0]) * (y - p[1]) - (r[1] - p[1]) * (x - p[0]), d1 = f(A, B), d2 = f(B, D), d3 = f(D, A); return (d1 >= -1e-9 && d2 >= -1e-9 && d3 >= -1e-9) || (d1 <= 1e-9 && d2 <= 1e-9 && d3 <= 1e-9); };
        // Independent: the uncovered area, counted on a fine grid of sample points that lie in none of the four triangles.
        const bare = (a, u, only) => { const t = tris(a, u), N = 280, h = L / N; let n = 0, bad = 0; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const X = (i + 0.5) * h, Y = (j + 0.5) * h, free = !t.some(tr => inside(tr, X, Y)); if (free) n++; if (only && free !== only(X, Y)) bad++; } return [n * h * h, bad]; };
        const sides = t => { const d = (p, r) => Math.hypot(p[0] - r[0], p[1] - r[1]); return [d(t[0], t[1]), d(t[1], t[2]), d(t[2], t[0])].sort((m, n) => m - n); };
        T.step(); o.starts_3_4_5 = s.a === 3 && s.b === 4 && s.c === 5 && s.u === 0;
        const g = [[s.a, 0], [L, s.a], [s.b, L], [0, s.b]], d = (i, j) => Math.hypot(g[i][0] - g[j][0], g[i][1] - g[j][1]);
        o.gap_is_a_square_of_side_c = [0, 1, 2, 3].every(i => T.near(d(i, (i + 1) % 4), s.c, 1e-9)) && T.near(d(0, 2), d(1, 3), 1e-9) && T.near(d(0, 2), s.c * Math.SQRT2, 1e-9);
        o.gap_area_is_c_squared = T.near(bare(3, 0)[0], 25, 0.15) && T.near(bare(2.2, 0)[0], 2.2 ** 2 + 4.8 ** 2, 0.15);
        const two = bare(3, 1, (X, Y) => (X < 3 && Y > 4) || (X > 3 && Y < 4)); o.slid_leaves_a_squared_and_b_squared = T.near(two[0], 9 + 16, 0.15) && two[1] === 0;
        o.triangles_never_change = [0, 0.2, 0.5, 0.77, 1].every(u => tris(2.6, u).every(t => { const [p, q2, r] = sides(t); return T.near(p, 2.6, 1e-9) && T.near(q2, 4.4, 1e-9) && T.near(r, Math.hypot(2.6, 4.4), 1e-9); }));
        T.dragTo(corner, new V3(X0 + S * 2, 0.6, 1)); T.step(); o.corner_stays_on_the_side = T.near(corner.p.z, Z0) && T.near(corner.p.y, 0) && T.near(s.a, 2, 1e-9) && T.near(s.c * s.c, 29, 1e-9);
        T.dragTo(corner, new V3(-5, 0, 0)); T.step(); o.corner_limit = T.near(s.a, AMIN, 1e-9); T.dragTo(corner, new V3(X0 + S * 3.05, 0, 0)); T.step(); o.clicks_to_3 = s.a === 3;
        T.press(0); T.step(150); o.button_rearranges = s.u === 1 && s.go === 0; T.press(0); T.step(150); o.button_puts_back = s.u === 0;
        T.dragTo(slide, rail.at(0.5)); T.step(); o.half_way = T.near(s.u, 0.5, 1e-9) && T.near(tris(3, 0.5)[2][0][0], 3, 1e-9) && T.near(tris(3, 0.5)[2][0][1], 4, 1e-9);
        return o;
      },
    };
  },
};
