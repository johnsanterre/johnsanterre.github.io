// Three planes: each of three linear equations in x, y, z is a plane, and a solution is a point on all three. The
// planes meet in one point, in a whole line, or not at all. Two planes are fixed upright walls; the viewer tilts
// the third, and the two ranks on the panel say which case it is.
import { THREE, C, css, fmt, vecText, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, H = 2, COL = [C.blue, C.green, C.yellow], N1 = new V3(1, 1, 0), N2 = new V3(1, -1, 0), D1 = 0.6, D2 = 0.2, Q = new V3(0.4, 0.2, 0);   // Q is on the line where the walls meet
const CASES = [[0.3, -0.4, 0.9], [0.352, 0.264, 0], [0.96, 0.72, 0], [0.9, 0.9, 0]], PAIRS = [[0, 1], [0, 2], [1, 2]], cross = (a, b) => new V3().crossVectors(a, b);
// The rank of a matrix given as rows, by elimination with the largest pivot first.
export function rank(rows, tol = 1e-7) { const M = rows.map(r => r.slice()), w = M[0].length; let r = 0; for (let c = 0; c < w && r < M.length; c++) { let p = r; for (let i = r; i < M.length; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i; if (Math.abs(M[p][c]) < tol) continue; [M[r], M[p]] = [M[p], M[r]]; for (let i = r + 1; i < M.length; i++) { const f = M[i][c] / M[r][c]; for (let j = c; j < w; j++) M[i][j] -= f * M[r][j]; } r++; } return r; }
// The single point on three planes n·x = d (Cramer's rule in vector form), or null when the normals are dependent.
export function point(n, d) { const det = n[0].dot(cross(n[1], n[2])); return Math.abs(det) < 1e-7 ? null : cross(n[1], n[2]).multiplyScalar(d[0]).add(cross(n[2], n[0]).multiplyScalar(d[1])).add(cross(n[0], n[1]).multiplyScalar(d[2])).divideScalar(det); }
// The line where two planes meet, as a point p and a unit direction l, or null when the planes are parallel.
export function meet(n1, d1, n2, d2) { const l = cross(n1, n2), L2 = l.lengthSq(); return L2 < 1e-12 ? null : { p: cross(n2, l).multiplyScalar(d1).add(cross(l, n1).multiplyScalar(d2)).divideScalar(L2), l: l.normalize() }; }
// The corners of the piece of the plane n·x = d that lies inside the cube, in order round its edge.
export function slice(n, d) {
  const pts = [];
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3, na = n.getComponent(a); if (Math.abs(na) < 1e-9) continue;
    for (const sb of [-H, H]) for (const sc of [-H, H]) { const t = (d - n.getComponent(b) * sb - n.getComponent(c) * sc) / na; if (Math.abs(t) <= H + 1e-9) pts.push(new V3().setComponent(a, t).setComponent(b, sb).setComponent(c, sc)); } }
  if (pts.length < 3) return [];
  const cen = pts.reduce((s, p) => s.add(p), new V3()).divideScalar(pts.length), e1 = pts[0].clone().sub(cen).normalize(), e2 = cross(n, e1).normalize(), ang = p => Math.atan2(p.clone().sub(cen).dot(e2), p.clone().sub(cen).dot(e1));
  return pts.sort((p, q) => ang(p) - ang(q));
}
const clip3 = (p, d) => { let t0 = -1e9, t1 = 1e9; for (const c of ['x', 'y', 'z']) if (Math.abs(d[c]) > 1e-9) { const a = (-H - p[c]) / d[c], b = (H - p[c]) / d[c]; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); } else if (Math.abs(p[c]) > H) return null; return t1 > t0 ? [p.clone().addScaledVector(d, t0), p.clone().addScaledVector(d, t1)] : null; };
export default {
  id: 'three-planes', group: 'Linear algebra', title: 'Three planes', blurb: 'Three equations meet in a point, a line or nowhere.',
  create(k) {
    k.refGrid(2);
    const U = [[N1.clone().normalize(), D1 / N1.length()], [N2.clone().normalize(), D2 / N2.length()]];
    // the yellow plane is square to the stick from the origin to the ball, and passes through the ball
    const con = v => { v.z = Math.max(0, v.z); v.clampLength(0.3, 1.8); const L = v.length(); if (v.z / L >= 0.08) return v;
      v.z = 0; v.setLength(L);                             // nearly upright: stand it upright, like the walls
      for (const [n, d] of U) { const c = v.dot(n) / L; if (Math.abs(c) > 0.997) { v.copy(n).multiplyScalar(c < 0 ? -L : L); if (c > 0 && Math.abs(L - d) < 0.08 && d >= 0.3) v.setLength(d); return v; } }
      const want = v.dot(Q) / L; if (Math.abs(want - L) < 0.1 && want >= 0.3) v.setLength(want); return v; };   // close to the walls' line: pass through it
    const hp = k.handle(new V3(...CASES[0]), C.yellow, { constrain: con }), stick = k.arrow(C.yellow, { shaft: 0.02, head: 0.16, headR: 0.06 }), O = new V3();
    const sheet = (color, op) => { const arr = new Float32Array(108), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const mesh = k.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }))); mesh.frustumCulled = false; const edge = k.dyn(24, color, 0.9);
      return { set(n, d) { const P = slice(n, d), m = P.length, cen = new V3(); P.forEach(p => cen.add(p)); cen.divideScalar(m || 1);
        P.forEach((p, i) => { const q = P[(i + 1) % m]; cen.toArray(arr, 9 * i); p.toArray(arr, 9 * i + 3); q.toArray(arr, 9 * i + 6); edge.put(2 * i, p); edge.put(2 * i + 1, q); }); g.attributes.position.needsUpdate = true; g.setDrawRange(0, 3 * m); edge.flush(2 * m); } }; };
    const sheets = COL.map((c, i) => sheet(c, i === 2 ? 0.3 : 0.17)); sheets[0].set(N1, D1); sheets[1].set(N2, D2);
    const lines = k.dyn(6, 0xffffff, 0.95), common = k.arrow(C.pink, { shaft: 0.035, head: 0.02, headR: 0.04 }), ball = k.ball(C.pink, 0.11), last = new V3(1e9, 0, 0);
    const s = { n: [N1, N2, new V3()], d: [D1, D2, 0], rN: 3, rA: 3, kind: 'point', sol: null, line: null, ex: 0 }; let anim = null;
    const goTo = i => { s.ex = (i + CASES.length) % CASES.length; anim = { from: hp.p.clone(), to: new V3(...CASES[s.ex]), t: 0 }; };
    return {
      hint: 'Grab the yellow ball to tilt the yellow plane. Lower the ball to the floor and the plane stands upright.',
      buttons: [{ label: () => 'Next case', act: () => goTo(s.ex + 1) }],
      s, hp, goTo,
      update(dt) {
        if (hp.held) anim = null;
        if (anim) { anim.t += dt; const u = Math.min(1, anim.t / 1.3), e = u * u * (3 - 2 * u); hp.p.lerpVectors(anim.from, anim.to, e); if (u >= 1) anim = null; }
        if (hp.p.equals(last)) return; last.copy(hp.p);
        s.n[2].copy(hp.p).normalize(); s.d[2] = hp.p.length(); stick.set(O, hp.p); sheets[2].set(s.n[2], s.d[2]);
        s.rN = rank(s.n.map(v => v.toArray())); s.rA = rank(s.n.map((v, i) => [v.x, v.y, v.z, s.d[i]])); s.kind = s.rN === 3 ? 'point' : s.rA === s.rN ? 'line' : 'none';
        s.sol = s.kind === 'point' ? point(s.n, s.d) : null; ball.visible = !!s.sol && Math.max(Math.abs(s.sol.x), Math.abs(s.sol.y), Math.abs(s.sol.z)) <= H; if (s.sol) ball.position.copy(s.sol);
        // the white lines: where each pair of planes meets
        let m = 0, best = null; for (const [i, j] of PAIRS) { const L = meet(s.n[i], s.d[i], s.n[j], s.d[j]), seg = L && clip3(L.p, L.l); if (seg) { lines.put(m++, seg[0]); lines.put(m++, seg[1]); if (!best) best = seg; } } lines.flush(m);
        s.line = s.kind === 'line' ? meet(N1, D1, N2, D2) : null; common.visible = s.kind === 'line' && !!best; if (common.visible) common.set(best[0], best[1]); else common.set(O, O); k.dirty();
      },
      draw(x) {
        const term = (v, name, first) => (first ? (v < 0 ? '−' : '') : (v < 0 ? ' − ' : ' + ')) + fmt(Math.abs(v)) + ' ' + name, n = s.n[2];
        x.font = '36px ' + SERIF; [['x + y = ' + fmt(D1), C.blue], ['x − y = ' + fmt(D2), C.green], [term(n.x, 'x', true) + term(n.y, 'y') + term(n.z, 'z') + ' = ' + fmt(s.d[2]), C.yellow]].forEach(([t, c], i) => { x.fillStyle = css(c); x.fillText(t, 44, 144 + 48 * i); });
        const row = (label, v, y) => { x.font = '32px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(label, 44, y); x.fillText(String(v), 600, y); };
        row('Rank of the left sides (the normals)', s.rN, 306); row('Rank with the right sides added', s.rA, 350);
        x.font = '40px ' + SERIF; x.fillStyle = css(C.pink); x.fillText(s.kind === 'point' && s.sol ? 'One solution: ' + vecText(s.sol) : s.kind === 'line' ? 'A whole line of solutions' : 'No solution', 44, 424);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const par = s.kind !== 'point' && PAIRS.some(([i, j]) => cross(s.n[i], s.n[j]).length() < 1e-6);
        (s.kind === 'point' ? ['The three normals point in three independent', 'directions, so the planes pin down exactly one', 'point' + (ball.visible ? ': the pink ball.' : ', which is outside the picture here.')]
          : s.kind === 'line' ? (par ? ['The yellow plane is the same plane as the blue', 'wall, so it adds no new condition.'] : ['The yellow plane passes through the line where', 'the walls meet, so it adds no new condition.']).concat(['The ranks agree at 2, one short of 3: the solutions', 'fill the pink line.'])
          : (par ? ['The yellow plane is parallel to a wall, and the', 'two never meet.'] : ['Each pair of planes meets in a white line, but the', 'three lines are parallel and never meet.']).concat(['The left sides have rank 2, but the right sides', 'raise it to 3: the equations contradict each other.'])).forEach((l, i) => x.fillText(l, 44, 484 + 38 * i));
      },
      reset() { anim = null; s.ex = 0; hp.p.set(...CASES[0]); k.dirty(); },
      test(T) {
        const o = {}, res = p => Math.max(...s.n.map((n, i) => Math.abs(n.dot(p) - s.d[i])));
        // a combination of the three equations whose left side is zero: y is square to all three columns of the normals
        const cert = () => { const cols = ['x', 'y', 'z'].map(c => new V3(s.n[0][c], s.n[1][c], s.n[2][c])); let y = new V3(); for (const [i, j] of PAIRS) { const t = cross(cols[i], cols[j]); if (t.length() > y.length()) y = t; } y.normalize(); return { left: new V3().addScaledVector(s.n[0], y.x).addScaledVector(s.n[1], y.y).addScaledVector(s.n[2], y.z).length(), right: y.x * s.d[0] + y.y * s.d[1] + y.z * s.d[2] }; };
        T.step(); const inv = new THREE.Matrix3().set(...s.n.flatMap(n => n.toArray())).invert(), viaInv = new V3(...s.d).applyMatrix3(inv);
        o.one_point_on_all_three = s.kind === 'point' && s.rN === 3 && res(s.sol) < 1e-9 && s.sol.distanceTo(viaInv) < 1e-9 && ball.visible && T.near(s.sol.x, 0.4, 1e-9) && T.near(s.sol.y, 0.2, 1e-9);
        o.plane_goes_through_the_ball = T.near(s.n[2].dot(hp.p), s.d[2], 1e-12) && slice(s.n[2], s.d[2]).length >= 3 && [0, 1, 2].every(i => slice(s.n[i], s.d[i]).every(p => Math.abs(s.n[i].dot(p) - s.d[i]) < 1e-9 && Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) <= H + 1e-9));
        T.dragTo(hp, new V3(0.9, 0.5, 0.05)); T.step(); const c1 = cert(); o.upright_plane_no_solution = hp.p.z === 0 && s.kind === 'none' && s.rN === 2 && s.rA === 3 && c1.left < 1e-9 && Math.abs(c1.right) > 0.05 && !ball.visible;
        o.three_parallel_lines = PAIRS.every(([i, j]) => { const L = meet(s.n[i], s.d[i], s.n[j], s.d[j]); return L && Math.abs(Math.abs(L.l.z) - 1) < 1e-9; });
        T.dragTo(hp, new V3(0.36, 0.25, 0.02)); T.step(); const c2 = cert(), L = s.line; o.through_the_line = s.kind === 'line' && s.rN === 2 && s.rA === 2 && c2.left < 1e-9 && Math.abs(c2.right) < 1e-9 && [-1.5, 0, 0.7, 1.9].every(t => res(L.p.clone().addScaledVector(L.l, t)) < 1e-9);
        T.dragTo(hp, new V3(0.8, 0.86, 0.03)); T.step(); o.parallel_to_a_wall = s.kind === 'none' && cross(s.n[2], N1).length() < 1e-9 && meet(s.n[0], s.d[0], s.n[2], s.d[2]) === null && Math.abs(cert().right) > 0.05;
        T.dragTo(hp, new V3(0.33, 0.29, 0.01)); T.step(); o.same_plane_as_a_wall = s.kind === 'line' && s.rN === 2 && s.rA === 2 && T.near(s.d[2], D1 / Math.SQRT2, 1e-9);
        T.dragTo(hp, new V3(0.1, 0.1, -3)); T.step(); o.ball_kept_above_the_floor = hp.p.z === 0 && T.near(hp.p.length(), 0.3, 1e-9); T.dragTo(hp, new V3(0, 0, 9)); T.step(); o.flat_plane = T.near(hp.p.z, 1.8, 1e-9) && s.kind === 'point' && T.near(s.sol.z, 1.8, 1e-9) && res(s.sol) < 1e-9;
        this.reset(); T.press(0); T.step(100); o.button_line = s.kind === 'line'; T.press(0); T.step(100); o.button_none = s.kind === 'none' && s.rA === 3; T.press(0); T.step(100); o.button_parallel = s.kind === 'none' && cross(s.n[2], N1).length() < 1e-6; T.press(0); T.step(100); o.button_back_to_one = s.ex === 0 && s.kind === 'point' && res(s.sol) < 1e-9;
        return o;
      },
    };
  },
};
