// Null space and column space: a map of rank two slides every point along one direction until it lands on a plane.
// The line through the origin in that direction is sent to zero (the null space), and the plane is everything the
// map can reach (the column space). Moving a point along the null direction does not move its image.
import { THREE, C, css, fmt, vecText, rng, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, X0 = [1.3, -0.9, 1.4], N0 = [0.5, -0.4, 1.0], M0 = [-0.3, 0.2, 1.0], RN = 1.8, RM = 1.0, MINC = 0.3, NP = 36;
// The map with null direction n and landing plane square to m: A x = x − n (m·x)/(m·n). Its three columns.
export const columns = (n, m) => ['x', 'y', 'z'].map((c, j) => new V3().setComponent(j, 1).addScaledVector(n, -m[c] / m.dot(n)));
export const apply = (cols, p, out = new V3()) => out.set(0, 0, 0).addScaledVector(cols[0], p.x).addScaledVector(cols[1], p.y).addScaledVector(cols[2], p.z);
// The stretch of the line p + t d that lies inside the cube of half-width h, as [t0, t1].
const clip3 = (p, d, h) => { let t0 = -1e9, t1 = 1e9; for (const c of ['x', 'y', 'z']) if (Math.abs(d[c]) > 1e-9) { const a = (-h - p[c]) / d[c], b = (h - p[c]) / d[c]; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); } return [t0, t1]; };
// A 3 by 3 matrix, given by its columns, with room between the columns for minus signs.
const matrix = (x, cols, colours, X, Y, px) => { const dx = px * 3.1, dy = px * 1.5, R = X + 3 * dx + 18, B = Y + 3 * dy + 6; x.font = px + 'px ' + SERIF; x.textAlign = 'right';
  cols.forEach((c, j) => { x.fillStyle = colours[j]; c.toArray().forEach((v, i) => x.fillText(fmt(v), X + dx * (j + 1), Y + dy * (i + 0.75))); }); x.textAlign = 'left'; x.strokeStyle = '#e8eaee'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(X + 14, Y); x.lineTo(X, Y); x.lineTo(X, B); x.lineTo(X + 14, B); x.moveTo(R - 14, Y); x.lineTo(R, Y); x.lineTo(R, B); x.lineTo(R - 14, B); x.stroke(); };
export default {
  id: 'null-space', group: 'Linear algebra', title: 'Null space and column space', blurb: 'A map crushes space onto a plane along a line.',
  create(k) {
    k.refGrid(2);
    const s = { lock: false, cols: [], img: new V3(), anchor: new V3() }, nh = new V3(), mh = new V3(), t = new V3(), e1 = new V3(), e2 = new V3(), O = new V3();
    const hx = k.handle(new V3(...X0), C.yellow, { constrain: v => { if (!s.lock) return clampBox(v, 2); const [a, b] = clip3(s.anchor, nh, 2), u = t.copy(v).sub(s.anchor).dot(nh); return v.copy(s.anchor).addScaledVector(nh, Math.max(a, Math.min(b, u))); } });
    // the two directions may not come within about 17 degrees of square to each other, or the map would blow up
    const apart = (R, other) => v => { v.normalize(); const o = t.copy(other.p).normalize(), c = v.dot(o); if (Math.abs(c) < MINC) { v.addScaledVector(o, -c).normalize().multiplyScalar(Math.sqrt(1 - MINC * MINC)).addScaledVector(o, c < 0 ? -MINC : MINC); } return v.multiplyScalar(R); };
    const hn = k.handle(new V3(...N0).setLength(RN), C.red, { radius: 0.12 }), hm = k.handle(new V3(...M0).setLength(RM), C.blue, { radius: 0.12 }); hn.constrain = apart(RN, hm); hm.constrain = apart(RM, hn);
    const nullLine = k.arrow(C.red, { shaft: 0.028, head: 0.02, headR: 0.03 }), stick = k.arrow(C.blue, { shaft: 0.02, head: 0.16, headR: 0.06 }), plane = k.quad(C.blue, 0.22), fibre = k.dyn(2, C.red, 0.8), slide = k.dyn(2, 0xffffff, 0.9), ball = k.ball(C.green, 0.09);
    const r = rng(11), pts = Array.from({ length: NP }, () => new V3(r() * 3.2 - 1.6, r() * 3.2 - 1.6, r() * 3.2 - 1.6)), ims = pts.map(() => new V3()), links = k.dyn(2 * NP, 0x9aa3b2, 0.35), m4 = new THREE.Matrix4();
    const cloud = [0xffffff, C.green].map(c => { const m = k.add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: c }), NP)); m.frustumCulled = false; return m; });
    pts.forEach((p, i) => cloud[0].setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)));
    const ln = k.label('null line', css(C.red), { size: 0.6, wide: 2, upright: true, px: 64 }), q = [0, 1, 2, 3].map(() => new V3());
    return {
      hint: 'Move the yellow point and watch its green image. Red ball: turn the null line. Blue ball: tilt the plane.',
      buttons: [{ label: () => s.lock ? 'Free the point' : 'Lock to line', act: () => { s.lock = !s.lock; s.anchor.copy(hx.p); } }],
      s, hx, hn, hm, pts, ims,
      update() {
        if (hn.held || hm.held) s.lock = false;
        nh.copy(hn.p).normalize(); mh.copy(hm.p).normalize(); s.cols = columns(nh, mh); apply(s.cols, hx.p, s.img); ball.position.copy(s.img);
        pts.forEach((p, i) => { apply(s.cols, p, ims[i]); links.put(2 * i, p); links.put(2 * i + 1, ims[i]); cloud[1].setMatrixAt(i, m4.makeTranslation(ims[i].x, ims[i].y, ims[i].z)); }); links.flush(); cloud[1].instanceMatrix.needsUpdate = true;
        let [a, b] = clip3(O, nh, 2); nullLine.set(t.copy(nh).multiplyScalar(a), e1.copy(nh).multiplyScalar(b)); ln.position.copy(nh).multiplyScalar(-1.95).add(e2.set(0, 0, -0.22)); stick.set(O, hm.p);
        [a, b] = clip3(hx.p, nh, 2); fibre.put(0, t.copy(hx.p).addScaledVector(nh, a)); fibre.put(1, t.copy(hx.p).addScaledVector(nh, b)); fibre.flush(); slide.put(0, hx.p); slide.put(1, s.img); slide.flush();
        e1.set(1, 0, 0).addScaledVector(mh, -mh.x); if (e1.length() < 0.3) e1.set(0, 1, 0).addScaledVector(mh, -mh.y); e1.normalize(); e2.crossVectors(mh, e1);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], i) => q[i].set(0, 0, 0).addScaledVector(e1, 1.9 * u).addScaledVector(e2, 1.9 * v)); plane.set(...q); k.dirty();
      },
      draw(x) {
        x.font = 'italic 38px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('A =', 44, 184); matrix(x, s.cols, ['#e8eaee', '#e8eaee', '#e8eaee'], 150, 104, 30);
        x.font = '38px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('x = ' + vecText(hx.p), 44, 300); x.fillStyle = css(C.green); x.fillText('Ax = ' + vecText(s.img), 44, 350);
        x.font = '30px ' + SANS; x.fillStyle = css(C.red); x.fillText('Null space: the red line, 1 dimension', 44, 404); x.fillStyle = css(C.blue); x.fillText('Column space: the blue plane, 2 dimensions', 44, 442);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.lock ? ['The point is held on a line parallel to the null line.', 'Slide it: x changes and Ax does not, because the', 'difference of two points on this line is sent to zero.']
          : ['The map slides every point along the red direction', 'until it lands on the blue plane. All the points of', 'one red line land on the same spot. The rank is 2,', 'and 1 + 2 = 3, the dimension of the whole space.']).forEach((l, i) => x.fillText(l, 44, 494 + 37 * i));
      },
      reset() { s.lock = false; hx.p.set(...X0); hn.p.set(...N0).setLength(RN); hm.p.set(...M0).setLength(RM); k.dirty(); },
      test(T) {
        const o = {}, A = p => apply(s.cols, p), n = () => hn.p.clone().normalize(), m = () => hm.p.clone().normalize();
        // rank by elimination with pivoting, on the rows of the panel's matrix
        const rank = () => { const M = [0, 1, 2].map(i => s.cols.map(c => c.getComponent(i))); let r = 0; for (let c = 0; c < 3 && r < 3; c++) { let p = r; for (let i = r; i < 3; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i; if (Math.abs(M[p][c]) < 1e-9) continue; [M[r], M[p]] = [M[p], M[r]]; for (let i = r + 1; i < 3; i++) { const f = M[i][c] / M[r][c]; for (let j = 0; j < 3; j++) M[i][j] -= f * M[r][j]; } r++; } return r; };
        T.step(); o.null_line_goes_to_zero = A(n()).length() < 1e-12 && A(n().multiplyScalar(-1.7)).length() < 1e-12;
        o.everything_lands_on_the_plane = Math.abs(s.img.dot(m())) < 1e-12 && ims.every(p => Math.abs(p.dot(m())) < 1e-12) && ims.every((p, i) => p.clone().sub(pts[i]).cross(n()).length() < 1e-9);
        o.rank_two = rank() === 2 && T.near(s.cols[0].x + s.cols[1].y + s.cols[2].z, 2, 1e-12) && pts.every(p => A(A(p)).distanceTo(A(p)) < 1e-12);
        const img0 = s.img.clone(), x0 = hx.p.clone(); T.dragTo(hx, x0.clone().addScaledVector(n(), -0.8)); T.step(); o.along_the_null_line_nothing_changes = hx.p.distanceTo(x0) > 0.7 && s.img.distanceTo(img0) < 1e-9;
        T.dragTo(hx, x0.clone().add(new V3(-0.6, 0.5, 0))); T.step(); o.across_it_the_image_moves = s.img.distanceTo(img0) > 0.3;
        T.press(0); const a0 = s.img.clone(); T.dragTo(hx, new V3(-1.5, 1.2, 0.3)); T.step(); o.lock_holds_the_image = s.lock && s.img.distanceTo(a0) < 1e-9 && hx.p.clone().sub(a0).cross(n()).length() < 1e-9 && hx.p.distanceTo(a0) > 0.05;
        T.press(0); T.dragTo(hx, n().multiplyScalar(1.1)); T.step(); o.point_on_null_line = !s.lock && s.img.length() < 1e-9;
        T.dragTo(hx, new V3(1, 1, 1).cross(m())); T.step(); o.point_on_plane_stays = s.img.distanceTo(hx.p) < 1e-9;
        T.dragTo(hn, new V3(1, 1, 1).cross(m()).multiplyScalar(3)); T.step(); o.directions_kept_apart = T.near(Math.abs(n().dot(m())), MINC, 1e-9) && T.near(hn.p.length(), RN, 1e-9) && rank() === 2 && A(n()).length() < 1e-9;
        T.dragTo(hm, new V3(0.2, -0.9, 0.5)); T.step(); o.tilted_plane = T.near(hm.p.length(), RM, 1e-9) && ims.every(p => Math.abs(p.dot(m())) < 1e-9) && rank() === 2;
        return o;
      },
    };
  },
};
