// Triangles on a sphere: three points joined by great circles, the straightest lines a sphere has. The three
// angles sum to more than 180°, and the excess, in radians, is exactly the triangle's area on a sphere of radius 1
// (Girard's theorem). The panel works the area out a second way, with no angles in it, and the two agree.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, RAD = 1.6, DEG = Math.PI / 180, M = 10, NS = 33, COL = [C.yellow, C.blue, C.green], START = [[0.1, -0.6, 0.8], [-0.75, -0.6, -0.1], [0.8, -0.55, -0.2]], Q = Math.SQRT1_2, OCTANT = [[0, 0, 1], [-Q, -Q, 0], [Q, -Q, 0]];
// The angle at corner a of the triangle a, b, c of unit vectors: the angle between the two sides as they leave a.
export function angleAt(a, b, c) { const u = b.clone().addScaledVector(a, -a.dot(b)), w = c.clone().addScaledVector(a, -a.dot(c)); return Math.atan2(u.clone().cross(w).length(), u.dot(w)); }
// The area on the unit sphere by the solid-angle formula for three directions, which uses no angles of the triangle.
export const area = (a, b, c) => 2 * Math.atan2(Math.abs(a.dot(b.clone().cross(c))), 1 + a.dot(b) + b.dot(c) + c.dot(a));
export default {
  id: 'spherical-triangle', group: 'Geometry', title: 'Triangles on a sphere', blurb: 'The angles sum to more than 180°: the extra is the area.',
  create(k) {
    k.add(new THREE.Mesh(new THREE.SphereGeometry(RAD, 40, 24), new THREE.MeshLambertMaterial({ color: 0x2b5f86, transparent: true, opacity: 0.3, depthWrite: false })));
    const grid = [], v = new V3(), w = new V3(), s = { ang: [0, 0, 0], sum: 0, excess: 0, area: 0, defined: true };
    for (let m = 0; m < 6; m++) for (let i = 0; i < 48; i++) for (const j of [i, i + 1]) { const t = j * Math.PI / 24, a = m * Math.PI / 6; if (m < 5) grid.push(RAD * Math.cos(t) * Math.cos(a), RAD * Math.cos(t) * Math.sin(a), RAD * Math.sin(t)); else grid.push(RAD * Math.cos(t), RAD * Math.sin(t), 0); }
    k.add(k.segs(grid, 0xffffff, 0.12));
    const hs = START.map((p, i) => k.handle(new V3(...p).setLength(RAD), COL[i], { radius: 0.12, constrain: p => p.lengthSq() < 1e-6 ? p.set(0, 0, RAD) : p.setLength(RAD) }));
    const side = [0, 1, 2].map(() => k.dyn(NS, 0xffffff, 1, true)), great = [0, 1, 2].map(() => k.dyn(65, 0xffffff, 0.22, true)), labs = ['A', 'B', 'C'].map((t, i) => k.label(t, css(COL[i]), { size: 0.8 }));
    // the filled triangle: a small net of points, each pushed out onto the sphere
    const pos = new Float32Array((M + 1) * (M + 2) / 2 * 3), idx = [], id = (i, j) => i * (M + 1) - i * (i - 1) / 2 + j; for (let i = 0; i < M; i++) for (let j = 0; j < M - i; j++) { idx.push(id(i, j), id(i + 1, j), id(i, j + 1)); if (j < M - i - 1) idx.push(id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
    const fill = k.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: C.pink, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }))); fill.frustumCulled = false;
    let drawn = ''; const unit = () => hs.map(h => h.p.clone().normalize()), place = P => hs.forEach((h, i) => h.p.set(...P[i]).setLength(RAD));
    return {
      hint: 'Grab a corner and slide it over the sphere. Each side is part of a great circle.',
      buttons: [{ label: () => 'Right angles', act: () => place(OCTANT) }, { label: () => 'Shrink', act: () => { const U = unit(), g = U[0].clone().add(U[1]).add(U[2]).normalize(); hs.forEach((h, i) => h.p.copy(g).lerp(U[i], 0.3).setLength(RAD)); } }],
      s, hs,
      update() {
        const key = hs.map(h => h.p.toArray()).join(); if (key === drawn) return; drawn = key;       // nothing moved: the picture stands
        const U = unit(), [a, b, c] = U; s.defined = U.every((p, i) => 1 - Math.abs(p.dot(U[(i + 1) % 3])) > 1e-5);
        s.ang = [angleAt(a, b, c), angleAt(b, c, a), angleAt(c, a, b)]; s.sum = s.ang[0] + s.ang[1] + s.ang[2]; s.excess = s.sum - Math.PI; s.area = area(a, b, c);
        U.forEach((p, i) => { const q = U[(i + 1) % 3], th = Math.acos(Math.max(-1, Math.min(1, p.dot(q)))), e = w.copy(q).addScaledVector(p, -p.dot(q)).normalize();
          for (let n = 0; n < NS; n++) { const t = th * n / (NS - 1); side[i].put(n, v.copy(p).multiplyScalar(Math.cos(t)).addScaledVector(e, Math.sin(t)).multiplyScalar(RAD * 1.004)); } side[i].flush();
          for (let n = 0; n < 65; n++) { const t = Math.PI * n / 32; great[i].put(n, v.copy(p).multiplyScalar(Math.cos(t)).addScaledVector(e, Math.sin(t)).multiplyScalar(RAD * 1.002)); } great[i].flush();
          labs[i].position.copy(p).multiplyScalar(RAD + 0.36); });
        let n = 0; for (let i = 0; i <= M; i++) for (let j = 0; j <= M - i; j++, n += 3) { v.set(0, 0, 0).addScaledVector(a, (M - i - j) / M).addScaledVector(b, i / M).addScaledVector(c, j / M).setLength(RAD * 1.003); pos[n] = v.x; pos[n + 1] = v.y; pos[n + 2] = v.z; }
        geo.attributes.position.needsUpdate = true; fill.visible = great[0].obj.visible = great[1].obj.visible = great[2].obj.visible = s.defined; k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col, X = 470) => { x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, X, y); }, d = r => fmt(r / DEG, 1) + '°';
        x.font = '38px ' + SERIF; if (!s.defined) { x.fillStyle = css(C.pink); x.fillText('No triangle here', 44, 160); x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3'; x.fillText('Two corners are at the same place, or at opposite', 44, 230); x.fillText('ends of the sphere. Slide one of them away.', 44, 268); return; }
        x.fillStyle = css(COL[0]); x.fillText('A  ' + d(s.ang[0]), 44, 150); x.fillStyle = css(COL[1]); x.fillText('B  ' + d(s.ang[1]), 274, 150); x.fillStyle = css(COL[2]); x.fillText('C  ' + d(s.ang[2]), 504, 150);
        row('Sum of the angles', d(s.sum), 212, '#e8eaee'); row('Excess over 180°', d(s.excess) + ' = ' + fmt(s.excess, 3), 264, css(C.pink)); row('Area, found without angles', fmt(s.area, 3), 316, css(C.pink), 540); row('Share of the whole sphere', fmt(100 * s.area / (4 * Math.PI), 1) + '%', 368, '#e8eaee', 540);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.ang.every(t => Math.abs(t - Math.PI / 2) < 1e-6) ? ['Three right angles. This triangle is one eighth of the', 'sphere, and an eighth of the sphere\'s area 4π is', 'π/2 = 1.571: the same as its excess of 90°.']
          : s.excess < 3 * DEG ? ['A small triangle hardly feels the curve of the sphere.', 'It is nearly flat, so its angles sum to barely more', 'than 180° and its area is close to nothing.']
          : ['On a sphere of radius 1 the excess, measured in', 'radians, is exactly the area (Girard\'s theorem).', 'A bigger triangle bends more, so its angles open wider.'])
          .concat(['The pink area is counted a second way, from the three', 'corner positions alone, and the two numbers agree.']).forEach((l, i) => x.fillText(l, 44, 432 + 38 * i));
      },
      reset() { place(START); k.dirty(); },
      test(T) {
        const o = {};
        // Independent: the share of 200,000 evenly scattered points of the sphere that fall inside the triangle, times 4π.
        const scatter = () => { const r = rng(11), [a, b, c] = unit(), n = [a.clone().cross(b), b.clone().cross(c), c.clone().cross(a)], sg = Math.sign(n[0].dot(c)); let hit = 0; const p = new V3();
          for (let i = 0; i < 200000; i++) { const z = 2 * r() - 1, t = 2 * Math.PI * r(), q = Math.sqrt(1 - z * z); p.set(q * Math.cos(t), q * Math.sin(t), z); if (n.every(m => sg * m.dot(p) > 0)) hit++; } return 4 * Math.PI * hit / 200000; };
        T.step(); o.excess_is_the_area = s.defined && s.excess > 0.2 && T.near(s.excess, s.area, 1e-9) && T.near(scatter(), s.excess, 0.04);
        T.press(0); T.step(); o.three_right_angles = s.ang.every(t => T.near(t, Math.PI / 2, 1e-9)) && T.near(s.excess, Math.PI / 2, 1e-9) && T.near(s.area, 4 * Math.PI / 8, 1e-9);
        T.press(1); T.press(1); T.press(1); T.step(); o.small_triangle_is_nearly_flat = s.excess > 0 && s.excess < 0.02 && T.near(s.excess, s.area, 1e-9) && s.sum > Math.PI;
        // a corner at the pole and two on the equator 150° apart: angles 150°, 90°, 90°, and 150/360 of a half sphere
        T.dragTo(hs[0], new V3(0, 0, 3)); T.dragTo(hs[1], new V3(2, 0, 0)); T.dragTo(hs[2], new V3(Math.cos(150 * DEG), Math.sin(150 * DEG), 0).multiplyScalar(0.7)); T.step();
        o.pole_and_equator = T.near(s.ang[0], 150 * DEG, 1e-9) && T.near(s.ang[1], 90 * DEG, 1e-9) && T.near(s.ang[2], 90 * DEG, 1e-9) && T.near(s.area, 2 * Math.PI * 150 / 360, 1e-9) && T.near(scatter(), s.area, 0.04);
        o.corners_stay_on_the_sphere = hs.every(h => T.near(h.p.length(), RAD, 1e-9));
        T.dragTo(hs[2], new V3(-1.2, -1.1, -0.4)); T.step(); o.big_triangle = s.excess > Math.PI / 2 && T.near(s.excess, s.area, 1e-9) && T.near(scatter(), s.area, 0.04);
        T.dragTo(hs[1], hs[0].p.clone().negate()); T.step(); o.opposite_corners_are_flagged = !s.defined;
        return o;
      },
    };
  },
};
