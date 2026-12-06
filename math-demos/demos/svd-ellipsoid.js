// Singular value decomposition: every matrix is a turn, a stretch along the axes, and a second turn. The unit sphere
// is taken through the three stages and comes out as an ellipsoid whose half-axes are the singular values.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, COL = [C.green, C.red, C.blue], START = [[1.4, 0.5, 0.1], [-0.5, 0.9, 0.4], [0.2, -0.3, 0.7]], PAIRS = [[0, 1], [0, 2], [1, 2]];
// Eigenvalues and eigenvectors of a symmetric 3 by 3 matrix, by Jacobi rotations; the vectors are the columns of v.
function jacobi(a) {
  const v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let sweep = 0; sweep < 40; sweep++) {
    let off = 0;
    for (const [p, q] of PAIRS) {
      off += a[p][q] * a[p][q]; if (Math.abs(a[p][q]) < 1e-300) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th < 0 ? -1 : 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      const turn = (m, cols) => { for (let i = 0; i < 3; i++) { const x = cols ? m[i][p] : m[p][i], y = cols ? m[i][q] : m[q][i]; if (cols) { m[i][p] = c * x - s * y; m[i][q] = s * x + c * y; } else { m[p][i] = c * x - s * y; m[q][i] = s * x + c * y; } } };
      turn(a, true); turn(a, false); turn(v, true);
    }
    if (off < 1e-30) break;
  }
  return [0, 1, 2].map(i => ({ val: a[i][i], vec: new V3(v[0][i], v[1][i], v[2][i]) })).sort((x, y) => y.val - x.val);
}
// A = U S Vᵀ for the matrix with columns a, b, c. U and V are rotations (columns u and v); s holds the stretches, largest
// first. The last stretch is negative when the matrix mirrors space, so that both turns can stay true rotations.
export function svd(a, b, c) {
  const cols = [a, b, c], A = p => new V3().addScaledVector(a, p.x).addScaledVector(b, p.y).addScaledVector(c, p.z);
  const e = jacobi(cols.map(p => cols.map(q => p.dot(q)))), v = e.map(x => x.vec), sig = e.map(x => Math.sqrt(Math.max(x.val, 0)));
  if (v[0].dot(new V3().crossVectors(v[1], v[2])) < 0) v[2].negate();
  const u0 = sig[0] > 1e-9 ? A(v[0]).divideScalar(sig[0]) : new V3(1, 0, 0), u1 = A(v[1]); u1.addScaledVector(u0, -u1.dot(u0));
  if (u1.length() < 1e-9) { u1.set(0, 0, 1).cross(u0); if (u1.length() < 0.1) u1.set(0, 1, 0).cross(u0); }
  u1.normalize(); const u2 = new V3().crossVectors(u0, u1);
  return { u: [u0, u1, u2], v, s: [u0.dot(A(v[0])), u1.dot(A(v[1])), u2.dot(A(v[2]))] };
}
// A 3 by 3 matrix, given by its columns, with room between the columns for minus signs.
const matrix = (x, cols, colours, X, Y, px) => { const dx = px * 3.1, dy = px * 1.5, R = X + 3 * dx + 18, B = Y + 3 * dy + 6; x.font = px + 'px ' + SERIF; x.textAlign = 'right';
  cols.forEach((c, j) => { x.fillStyle = colours[j]; c.toArray().forEach((v, i) => x.fillText(fmt(v), X + dx * (j + 1), Y + dy * (i + 0.75))); }); x.textAlign = 'left'; x.strokeStyle = '#e8eaee'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(X + 14, Y); x.lineTo(X, Y); x.lineTo(X, B); x.lineTo(X + 14, B); x.moveTo(R - 14, Y); x.lineTo(R, Y); x.lineTo(R, B); x.lineTo(R - 14, B); x.stroke(); };
export default {
  id: 'svd-ellipsoid', group: 'Linear algebra', title: 'Singular values', blurb: 'A matrix is a turn, a stretch and a turn.',
  create(k) {
    k.refGrid(2);
    const hs = START.map(p => k.handle(new V3(...p), C.yellow, { radius: 0.12, constrain: v => v.clampLength(0.2, 1.7) }));
    const rail = k.rail(new V3(-1.5, -2.45, 0), new V3(1.5, -2.45, 0)), stage = k.handle(rail.at(1), C.pink, { constrain: rail.constrain });
    ['sphere', 'turn', 'stretch', 'turn'].forEach((t, i) => k.label(t, '#9aa3b2', { size: 0.55, wide: 2, upright: true, px: 70 }).position.copy(rail.at(i / 3)).add(new V3(0, 0, -0.3)));
    const tags = ['1', '2', '3'].map(t => k.label(t, css(C.yellow), { size: 0.6, upright: true })), spokes = k.dyn(6, C.yellow, 0.7), w = new V3();
    const geo = new THREE.SphereGeometry(1, 24, 14).rotateX(Math.PI / 2), mk = (op, wire, color) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, wireframe: wire, depthWrite: false, side: THREE.DoubleSide }));
    const body = new THREE.Group(), ghost = new THREE.Group(); body.add(mk(0.14, false, C.teal), mk(0.16, true, C.teal)); ghost.add(mk(0.07, true, C.grey)); for (const g of [body, ghost]) { g.matrixAutoUpdate = false; g.children.forEach(m => { m.frustumCulled = false; }); k.add(g); }
    const arrows = COL.map(c => k.arrow(c, { shaft: 0.04 })), cur = [new V3(), new V3(), new V3()], O = new V3(), M = new THREE.Matrix4(), R = new THREE.Matrix4(), S = new THREE.Matrix4(), I = new Q(), q = new Q(), qt = new Q();
    const s = { t: 3, d: null, det: 0, play: false }, last = hs.map(() => new V3(NaN));
    return {
      hint: 'Slide the pink ball to run the three stages. Grab a yellow ball to change a column of the matrix.',
      buttons: [{ label: () => s.play ? 'Playing' : 'Play stages', act: () => { s.play = true; stage.p.copy(rail.at(0)); } }],
      s, hs, stage, rail, cur, M,
      update(dt) {
        if (stage.held || hs.some(h => h.held)) s.play = false;
        if (s.play) { const u = Math.min(1, rail.t(stage.p) + dt / 5); stage.p.copy(rail.at(u)); if (u >= 1) s.play = false; }
        const [a, b, c] = hs.map(h => h.p); if (!hs.every((h, i) => h.p.equals(last[i]))) { hs.forEach((h, i) => last[i].copy(h.p)); s.d = svd(a, b, c); }   // decompose only when a column moves
        const d = s.d, t = s.t = 3 * rail.t(stage.p), tau = t <= 1 ? t : t <= 2 ? t - 1 : t - 2;
        s.det = a.dot(w.crossVectors(b, c));
        // Vᵀ has the v's as its rows: it turns each v onto an axis. U has the u's as its columns.
        R.set(d.v[0].x, d.v[0].y, d.v[0].z, 0, d.v[1].x, d.v[1].y, d.v[1].z, 0, d.v[2].x, d.v[2].y, d.v[2].z, 0, 0, 0, 0, 1);
        if (t <= 1) M.makeRotationFromQuaternion(q.copy(I).slerp(qt.setFromRotationMatrix(R), tau));
        else { const g = t <= 2 ? tau : 1; M.copy(R).premultiply(S.makeScale(1 + (d.s[0] - 1) * g, 1 + (d.s[1] - 1) * g, 1 + (d.s[2] - 1) * g));
          if (t > 2) { S.makeBasis(d.u[0], d.u[1], d.u[2]); M.premultiply(S.makeRotationFromQuaternion(q.copy(I).slerp(qt.setFromRotationMatrix(S), tau))); } }
        body.matrix.copy(M); body.matrixWorldNeedsUpdate = true; ghost.matrix.makeBasis(a, b, c); ghost.matrixWorldNeedsUpdate = true;
        cur.forEach((p, i) => { p.copy(d.v[i]).applyMatrix4(M); arrows[i].set(O, p); });
        hs.forEach((h, i) => { spokes.put(2 * i, O); spokes.put(2 * i + 1, h.p); tags[i].position.copy(h.p).multiplyScalar(1 + 0.3 / h.p.length()); }); spokes.flush(); k.dirty();
      },
      draw(x) {
        const d = s.d, t = s.t; x.font = 'italic 40px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('A =', 44, 198);
        matrix(x, hs.map(h => h.p), [0, 0, 0].map(() => css(C.yellow)), 150, 108, 34);
        x.font = '30px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText('Singular values, the half-axes of the ellipsoid', 44, 322);
        x.font = '44px ' + SERIF; d.s.forEach((v, i) => { x.fillStyle = css(COL[i]); x.fillText(fmt(Math.abs(v)), 44 + 170 * i, 374); });
        x.font = '34px ' + SANS; x.fillStyle = css(C.pink); x.fillText(t < 0.02 ? 'The unit sphere' : t <= 1 ? 'Stage 1: turn' : t <= 2 ? 'Stage 2: stretch along the axes' : t < 2.98 ? 'Stage 3: turn' : 'The image of the sphere', 44, 440);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const msg = t < 0.02 ? ['Before the matrix acts. The three arrows mark the', 'directions that the matrix will stretch.']
          : t <= 1 ? ['The sphere turns rigidly until the three marked', 'directions lie along the axes. No shape changes.']
          : t <= 2 ? ['Each axis is scaled by its singular value. This is', 'the only stage that changes the shape.'].concat(s.det < -1e-9 ? ['The determinant is negative, so the blue axis is', 'scaled through zero and comes out reversed.'] : [])
          : t < 2.98 ? ['The ellipsoid turns rigidly into its final place.', 'A second turn changes no lengths.']
          : ['This is where the matrix sends the unit sphere. The', 'arrows are its half-axes; the longest, ' + fmt(d.s[0]) + ', is the', 'most that the matrix can stretch any vector.'];
        msg.forEach((l, i) => x.fillText(l, 44, 490 + 38 * i));
      },
      reset() { s.play = false; hs.forEach((h, i) => h.p.set(...START[i])); stage.p.copy(rail.at(1)); k.dirty(); },
      test(T) {
        const o = {}, [a, b, c] = hs.map(h => h.p), A = p => new V3().addScaledVector(a, p.x).addScaledVector(b, p.y).addScaledVector(c, p.z), E = [new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1)];
        const rebuilt = d => [a, b, c].every((col, j) => new V3().addScaledVector(d.u[0], d.s[0] * d.v[0].getComponent(j)).addScaledVector(d.u[1], d.s[1] * d.v[1].getComponent(j)).addScaledVector(d.u[2], d.s[2] * d.v[2].getComponent(j)).distanceTo(col) < 1e-9);
        const rot = f => PAIRS.every(([i, j]) => Math.abs(f[i].dot(f[j])) < 1e-9) && f.every(p => T.near(p.length(), 1, 1e-9)) && T.near(f[0].dot(new V3().crossVectors(f[1], f[2])), 1, 1e-9);
        const det = () => a.dot(new V3().crossVectors(b, c)), ok = d => rebuilt(d) && rot(d.u) && rot(d.v) && d.s[0] >= d.s[1] && d.s[1] >= Math.abs(d.s[2]) && T.near(d.s[0] * d.s[1] * d.s[2], det(), 1e-9);
        T.step(); const d = s.d; o.three_factors_rebuild_A = ok(d) && T.near(d.s[0] ** 2 + d.s[1] ** 2 + d.s[2] ** 2, a.lengthSq() + b.lengthSq() + c.lengthSq(), 1e-9);
        o.final_shape_is_A = s.t === 3 && cur.every((p, i) => p.distanceTo(A(d.v[i])) < 1e-9 && T.near(p.length(), Math.abs(d.s[i]), 1e-9)) && E.every(e => e.clone().applyMatrix4(M).distanceTo(A(e)) < 1e-9);
        // no unit vector is stretched more than the first singular value or less than the last, and some come close to both
        let hi = 0, lo = 9; for (let i = 0; i < 4000; i++) { const z = -1 + 2 * (i + 0.5) / 4000, r = Math.sqrt(1 - z * z), th = i * 2.399963, L = A(new V3(r * Math.cos(th), r * Math.sin(th), z)).length(); hi = Math.max(hi, L); lo = Math.min(lo, L); }
        o.largest_and_smallest_stretch = hi <= d.s[0] + 1e-9 && hi > d.s[0] - 0.01 && lo >= Math.abs(d.s[2]) - 1e-9 && lo < Math.abs(d.s[2]) + 0.01;
        T.dragTo(stage, rail.at(0)); T.step(); o.starts_as_the_sphere = E.every(e => e.clone().applyMatrix4(M).distanceTo(e) < 1e-9) && cur.every((p, i) => p.distanceTo(d.v[i]) < 1e-9);
        T.dragTo(stage, rail.at(1 / 3)); T.step(); o.first_turn_lays_them_on_the_axes = cur.every((p, i) => p.distanceTo(E[i]) < 1e-9);
        T.dragTo(stage, rail.at(2 / 3)); T.step(); o.stretch_along_the_axes = cur.every((p, i) => p.distanceTo(E[i].clone().multiplyScalar(d.s[i])) < 1e-9);
        T.dragTo(stage, rail.at(1)); T.dragTo(hs[0], new V3(1.5, 0, 0)); T.dragTo(hs[1], new V3(0, 0.5, 0)); T.dragTo(hs[2], new V3(0, 0, 1)); T.step(); o.diagonal_matrix = T.near(s.d.s[0], 1.5, 1e-9) && T.near(s.d.s[1], 1, 1e-9) && T.near(s.d.s[2], 0.5, 1e-9) && ok(s.d);
        T.dragTo(hs[2], new V3(0.3, 0.2, -1)); T.step(); o.mirror_matrix = det() < 0 && s.d.s[2] < 0 && ok(s.d) && cur.every((p, i) => p.distanceTo(A(s.d.v[i])) < 1e-9);
        T.dragTo(hs[2], new V3(0.75, 0.25, 0)); T.step(); o.flat_matrix = Math.abs(s.d.s[2]) < 1e-7 && rebuilt(s.d) && rot(s.d.u) && rot(s.d.v);
        T.press(0); o.play_starts = s.play && s.t < 0.1; T.step(130); o.play_passes_the_stretch = s.play && s.t > 1 && s.t < 2; T.step(190); o.play_ends = !s.play && s.t === 3;
        return o;
      },
    };
  },
};
