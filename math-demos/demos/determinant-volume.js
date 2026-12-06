// Determinant as volume: three vectors are the columns of a matrix and the edges of a slanted box. The size of the
// determinant is the box's volume (base area times height), and its sign flips when the box is turned inside out.
import { THREE, C, css, fmt, softSnap, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, COL = [C.green, C.red, C.blue], START = [[1.5, 0, 0], [0.5, 1.5, 0], [0.3, 0.4, 1.4]], FLAT = 0.005;
// Cofactor expansion along the first row of the matrix whose columns are a, b, c.
export const det3 = (a, b, c) => a.x * (b.y * c.z - c.y * b.z) - b.x * (a.y * c.z - c.y * a.z) + c.x * (a.y * b.z - b.y * a.z);
// The box's corners are numbered in binary (1 = a, 2 = b, 4 = c); every face is listed with its outside facing out.
const QUADS = [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]], FACES = QUADS.flatMap(([p, q, r, s]) => [p, q, r, p, r, s]);
// A 3 by 3 matrix, given by its columns, with room between the columns for minus signs.
const matrix = (x, cols, colours, X, Y, px) => { const dx = px * 3.1, dy = px * 1.5, R = X + 3 * dx + 18, B = Y + 3 * dy + 6; x.font = px + 'px ' + SERIF; x.textAlign = 'right';
  cols.forEach((c, j) => { x.fillStyle = colours[j]; c.toArray().forEach((v, i) => x.fillText(fmt(v), X + dx * (j + 1), Y + dy * (i + 0.75))); }); x.textAlign = 'left'; x.strokeStyle = '#e8eaee'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(X + 14, Y); x.lineTo(X, Y); x.lineTo(X, B); x.lineTo(X + 14, B); x.moveTo(R - 14, Y); x.lineTo(R, Y); x.lineTo(R, B); x.lineTo(R - 14, B); x.stroke(); };
export default {
  id: 'determinant-volume', group: 'Linear algebra', title: 'Determinant as volume', blurb: 'Three vectors span a box; det is its volume.',
  create(k) {
    k.refGrid(2);
    const hs = START.map((p, n) => k.handle(new V3(...p), COL[n], { constrain: v => softSnap(v.clampLength(0, 2)) }));
    const arrows = COL.map(c => k.arrow(c)), labels = ['a', 'b', 'c'].map((t, n) => k.label(t, css(COL[n])));
    const pos = new Float32Array(24), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(FACES);
    const mat = new THREE.MeshBasicMaterial({ color: C.yellow, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
    const box = k.add(new THREE.Mesh(geo, mat)); box.frustumCulled = false;
    const edges = k.dyn(24, C.yellow, 0.95), base = k.quad(C.teal, 0.3), drop = k.dyn(2, 0xffffff, 0.9), lh = k.label('h', '#ffffff', { size: 0.7 });
    const O = new V3(), n = new V3(), foot = new V3(), d = new V3(), P = Array.from({ length: 8 }, () => new V3()), s = { det: 0, base: 0, height: 0 };
    let anim = null;
    const move = to => { anim = { from: hs.map(h => h.p.clone()), to, t: 0 }; };
    // The volume inside the drawn faces, summed as one signed pyramid per triangle from the origin (used by the test).
    const meshVolume = () => { let v = 0; for (let i = 0; i < FACES.length; i += 3) v += P[FACES[i]].dot(d.crossVectors(P[FACES[i + 1]], P[FACES[i + 2]])) / 6; return v; };
    return {
      hint: 'Grab a ball to move an edge of the box. Push c through the teal base and the box turns inside out.',
      buttons: [{ label: () => 'Swap a and b', act: () => move([hs[1].p.clone(), hs[0].p.clone(), hs[2].p.clone()]) },
        { label: () => 'Flatten', act: () => move([hs[0].p.clone(), hs[1].p.clone(), foot.clone()]) }],
      s, hs, meshVolume,
      update(dt) {
        if (hs.some(h => h.held)) anim = null;
        if (anim) { anim.t += dt; const u = Math.min(1, anim.t / 1.2), e = u * u * (3 - 2 * u); hs.forEach((h, i) => h.p.lerpVectors(anim.from[i], anim.to[i], e)); if (u >= 1) anim = null; }
        const [a, b, c] = hs.map(h => h.p);
        P.forEach((p, i) => { p.set(0, 0, 0); if (i & 1) p.add(a); if (i & 2) p.add(b); if (i & 4) p.add(c); p.toArray(pos, i * 3); }); geo.attributes.position.needsUpdate = true;
        let e = 0; for (let i = 0; i < 8; i++) for (const bit of [1, 2, 4]) if (!(i & bit)) { edges.put(e++, P[i]); edges.put(e++, P[i | bit]); } edges.flush();
        n.crossVectors(a, b); s.base = n.length(); s.height = s.base > 1e-9 ? c.dot(n) / s.base : 0; s.det = det3(a, b, c);
        foot.copy(c); if (s.base > 1e-9) foot.addScaledVector(n, -c.dot(n) / (s.base * s.base));
        base.set(O, a, P[3], b); drop.put(0, c); drop.put(1, foot); drop.flush(); lh.position.lerpVectors(c, foot, 0.5).add(d.set(0.16, 0, 0)); lh.visible = Math.abs(s.height) > 0.25;
        const col = s.det < -FLAT ? C.pink : Math.abs(s.det) <= FLAT ? C.grey : C.yellow; mat.color.setHex(col); edges.obj.material.color.setHex(col);
        hs.forEach((h, i) => { arrows[i].set(O, h.p); d.copy(h.p); const L = d.length(); if (L > 1e-5) d.divideScalar(L); else d.set(0, 0, 1); labels[i].position.copy(h.p).addScaledVector(d, 0.34); });
        k.dirty();
      },
      draw(x) {
        const flat = Math.abs(s.det) <= FLAT, neg = s.det < -FLAT;
        matrix(x, hs.map(h => h.p), COL.map(css), 150, 112, 40);
        x.font = '54px ' + SERIF; x.fillStyle = css(neg ? C.pink : flat ? C.grey : C.yellow); x.fillText('det = ' + fmt(s.det), 44, 372);
        const row = (label, text, y, col) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        row('Base area, |a × b|', fmt(s.base), 432, css(C.teal)); row('Height of c above the base', fmt(s.height), 482, '#ffffff');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const msg = flat ? ['The three vectors lie in one plane. The box is flat,', 'it holds no volume, and the determinant is zero.']
          : neg ? ['c has crossed to the other side of the base, so the', 'box is inside out: its volume is ' + fmt(-s.det) + ', and the', 'determinant is minus that.']
          : ['Base area times height gives the volume, ' + fmt(s.det) + '.', 'Sliding c level with the base leaves it unchanged.'];
        msg.forEach((l, i) => x.fillText(l, 44, 540 + 36 * i));
      },
      reset() { anim = null; hs.forEach((h, i) => h.p.set(...START[i])); k.dirty(); },
      test(T) {
        const o = {}, [a, b, c] = hs.map(h => h.p), gram = () => { const g = (p, q) => p.dot(q); return det3(new V3(g(a, a), g(a, b), g(a, c)), new V3(g(b, a), g(b, b), g(b, c)), new V3(g(c, a), g(c, b), g(c, c))); };
        T.step(); o.start_is_triangular = T.near(s.det, 1.5 * 1.5 * 1.4, 1e-9) && T.near(s.base * s.height, s.det, 1e-9);
        o.drawn_box_volume = T.near(meshVolume(), s.det, 1e-5) && mat.color.getHex() === C.yellow;
        T.dragTo(hs[2], new V3(0.9, 0.4, 1.4)); T.step(); o.shear_keeps_volume = T.near(c.x, 0.9) && T.near(s.det, 3.15, 1e-6);
        T.dragTo(hs[0], new V3(1.1, -0.7, 0.3)); T.dragTo(hs[1], new V3(-0.4, 1.2, 0.8)); T.step(); o.gram_determinant = T.near(gram(), s.det * s.det, 1e-5) && T.near(meshVolume(), s.det, 1e-5) && T.near(s.base * s.height, s.det, 1e-9);
        const before = s.det; T.press(0); T.step(100); o.swap_flips_sign = T.near(s.det, -before, 1e-6) && mat.color.getHex() === C.pink;
        T.press(1); T.step(100); o.flatten = Math.abs(s.det) < 1e-6 && Math.abs(s.height) < 1e-6 && s.base > 0.5 && mat.color.getHex() === C.grey;
        this.reset(); T.dragTo(hs[2], new V3(0.3, 0.4, -1.4)); T.step(); o.inside_out = T.near(s.det, -3.15, 1e-6) && T.near(s.height, -1.4, 1e-6) && T.near(meshVolume(), -3.15, 1e-5);
        T.dragTo(hs[2], new V3(9, 0, 0), false); o.handle_kept_in_reach = T.near(c.length(), 2, 1e-6); T.release();
        return o;
      },
    };
  },
};
