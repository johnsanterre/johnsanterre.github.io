// Span and dependence: three vectors and a cloud of their combinations. While the vectors are independent the cloud
// fills space; drop one into the plane of the other two and the cloud collapses onto that plane, and the panel
// writes the dropped vector as a combination of the others.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, COL = [C.green, C.red, C.blue], NAME = ['u', 'v', 'w'], START = [[1.3, -0.3, 0.2], [0.2, 1.2, 0.3], [0.4, 0.3, 1.2]], SNAP = 0.12, EPS = 1e-6, STEPS = [-1, -0.5, 0, 0.5, 1];
export const det3 = (a, b, c) => a.x * (b.y * c.z - c.y * b.z) - b.x * (a.y * c.z - c.y * a.z) + c.x * (a.y * b.z - b.y * a.z);
const PAIRS = [[0, 1], [0, 2], [1, 2]], cross = (a, b) => new V3().crossVectors(a, b);
export function rank(u, v, w) { if (Math.abs(det3(u, v, w)) > EPS) return 3; const vs = [u, v, w]; return PAIRS.some(([i, j]) => cross(vs[i], vs[j]).length() > 1e-4) ? 2 : vs.some(p => p.length() > 1e-4) ? 1 : 0; }
// Numbers c, not all zero, with c[0] u + c[1] v + c[2] w = 0 when the vectors are dependent; null when they are independent.
export function relation(u, v, w) {
  if (rank(u, v, w) === 3) return null;
  const rows = ['x', 'y', 'z'].map(c => new V3(u[c], v[c], w[c])), best = new V3();   // c must be square to every row of [u v w]
  for (const [i, j] of PAIRS) { const t = cross(rows[i], rows[j]); if (t.lengthSq() > best.lengthSq()) best.copy(t); }
  if (best.length() > 1e-6) return best.normalize().toArray();
  const vs = [u, v, w], c = [0, 0, 0]; let m = 0; vs.forEach((p, i) => { if (p.lengthSq() > vs[m].lengthSq()) m = i; });   // all on one line
  const j = m === 2 ? 1 : 2; c[j] = 1; if (vs[m].lengthSq() > 1e-12) c[m] = -vs[j].dot(vs[m]) / vs[m].lengthSq(); return c;
}
export default {
  id: 'span-dependence', group: 'Linear algebra', title: 'Span and dependence', blurb: 'Three vectors fill space until one falls in line.',
  create(k) {
    k.refGrid(2);
    const hs = [], nrm = new V3(), d = new V3(), O = new V3(), foot = new V3();
    // a ball that comes within reach of the plane of the other two vectors settles into it
    const con = n => v => { v.clampLength(0, 2); const [a, b] = hs.filter((h, i) => i !== n).map(h => h.p); nrm.crossVectors(a, b); const L = nrm.length(); if (L > 0.05) { const dist = v.dot(nrm) / L; if (Math.abs(dist) < SNAP) v.addScaledVector(nrm, -dist / L); } return v; };
    START.forEach((p, n) => hs.push(k.handle(new V3(...p), COL[n], { constrain: con(n) })));
    const arrows = COL.map(c => k.arrow(c)), labels = NAME.map((t, n) => k.label(t, css(COL[n])));
    const N = STEPS.length ** 3, pts = Array.from({ length: N }, () => new V3()), shown = new Array(N).fill(false), m4 = new THREE.Matrix4();
    const dots = k.add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), N)); dots.frustumCulled = false;
    const plane = k.quad(C.teal, 0.2), line = k.dyn(2, C.teal, 1), drop = k.dyn(2, C.pink, 1), e1 = new V3(), e2 = new V3(), q = [0, 1, 2, 3].map(() => new V3());
    const s = { rank: 3, det: 0, dist: 0, plane: true, rel: null, who: 2 }, last = hs.map(() => new V3(NaN));
    return {
      hint: 'Grab the blue ball and lower w toward the teal plane of u and v. Close to the plane, it settles in.',
      buttons: [{ label: () => s.rank === 3 ? 'Drop w in' : 'Start again', act: () => { if (s.rank === 3) hs[2].p.copy(foot); else hs.forEach((h, i) => h.p.set(...START[i])); } }],
      s, hs, pts, shown,
      update() {
        if (hs.every((h, i) => h.p.equals(last[i]))) return; hs.forEach((h, i) => last[i].copy(h.p));   // nothing moved: nothing to do
        const [u, v, w] = hs.map(h => h.p); s.det = det3(u, v, w); s.rank = rank(u, v, w); s.rel = relation(u, v, w);
        if (s.rel) { const big = Math.max(...s.rel.map(Math.abs)); s.who = [2, 1, 0].find(i => Math.abs(s.rel[i]) > 0.02 * big); }
        nrm.crossVectors(u, v); const L = nrm.length(); s.plane = L > 1e-6; s.dist = s.plane ? w.dot(nrm) / L : 0; foot.copy(w); if (L > 1e-6) foot.addScaledVector(nrm, -s.dist / L);
        drop.put(0, w); drop.put(1, foot); drop.flush();
        // the cloud: every a u + b v + c w with a, b, c from -1 to 1 in halves
        let n = 0; for (const a of STEPS) for (const b of STEPS) for (const c of STEPS) { const p = pts[n].set(0, 0, 0).addScaledVector(u, a).addScaledVector(v, b).addScaledVector(w, c); shown[n] = Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) <= 2.05; m4.makeScale(shown[n] ? 1 : 0, shown[n] ? 1 : 0, shown[n] ? 1 : 0).setPosition(p); dots.setMatrixAt(n++, m4); }
        dots.instanceMatrix.needsUpdate = true; dots.material.color.setHex(s.rank === 3 ? 0xffffff : C.teal);
        // the teal sheet: the plane of u and v, or of whichever pair still spans a plane once the three are dependent
        const vs = [u, v, w]; let pair = PAIRS[0]; if (s.rank === 2) for (const pr of PAIRS) if (cross(vs[pr[0]], vs[pr[1]]).length() > cross(vs[pair[0]], vs[pair[1]]).length()) pair = pr;
        nrm.crossVectors(vs[pair[0]], vs[pair[1]]); const flat = nrm.length() > 1e-4 && s.rank >= 2; plane.mesh.visible = plane.edge.obj.visible = flat; plane.mesh.material.opacity = s.rank === 2 ? 0.32 : 0.14;
        if (flat) { e1.copy(vs[pair[0]]).normalize(); e2.crossVectors(nrm, e1).normalize(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => q[i].set(0, 0, 0).addScaledVector(e1, 1.7 * a).addScaledVector(e2, 1.7 * b)); plane.set(...q); }
        line.obj.visible = s.rank === 1; if (s.rank === 1) { d.copy(vs.reduce((a, b) => b.lengthSq() > a.lengthSq() ? b : a)).normalize().multiplyScalar(2.2); line.put(0, d); line.put(1, e1.copy(d).negate()); line.flush(); }
        hs.forEach((h, i) => { arrows[i].set(O, h.p); d.copy(h.p); const len = d.length(); if (len > 1e-5) d.divideScalar(len); else d.set(0, 0, 1); labels[i].position.copy(h.p).addScaledVector(d, 0.34); });
        k.dirty();
      },
      draw(x) {
        const what = ['only the origin', 'a line', 'a plane', 'all of space'][s.rank];
        x.font = '50px ' + SERIF; x.fillStyle = s.rank === 3 ? '#e8eaee' : css(C.teal); x.fillText('Span: ' + what, 44, 168);
        const row = (label, text, y, col) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 590, y); };
        row('Independent vectors (the rank)', String(s.rank), 236, '#e8eaee'); row('Height of w above the teal plane', s.plane ? fmt(s.dist) : 'none', 286, css(C.pink)); row('det [u v w]', fmt(s.det), 336, '#e8eaee');
        if (s.rel) {                                        // the relation, solved for one vector
          const i = s.who, others = [0, 1, 2].filter(j => j !== i); let X = 44; x.font = '42px ' + SERIF;
          const put = (t, col) => { x.fillStyle = col; x.fillText(t, X, 412); X += x.measureText(t).width; };
          put(NAME[i] + ' = ', css(COL[i])); others.forEach((j, n) => { const cf = -s.rel[j] / s.rel[i]; put((n ? (cf < 0 ? ' − ' : ' + ') : (cf < 0 ? '−' : '')) + Math.abs(cf).toFixed(2) + ' ', '#e8eaee'); put(NAME[j], css(COL[j])); });
        }
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const msg = s.rank === 3 ? ['The dots are the combinations a u + b v + c w with', 'a, b and c between −1 and 1. With three independent', 'vectors they fill a solid block, and every point of', 'space is some combination.']
          : s.rank === 2 ? ['One vector is a combination of the other two, so it', 'adds nothing new. Every dot now lies in one plane,', 'and no combination can leave it.']
          : ['All three vectors lie along one line through the', 'origin, and so does every combination of them.'];
        msg.forEach((l, i) => x.fillText(l, 44, (s.rel ? 476 : 420) + 38 * i));
      },
      reset() { hs.forEach((h, i) => h.p.set(...START[i])); k.dirty(); },
      test(T) {
        const o = {}, [u, v, w] = hs.map(h => h.p), comb = (a, b, c = 0) => u.clone().multiplyScalar(a).addScaledVector(v, b).add(cross(u, v).normalize().multiplyScalar(c));
        const resid = () => new V3().addScaledVector(u, s.rel[0]).addScaledVector(v, s.rel[1]).addScaledVector(w, s.rel[2]).length() / Math.hypot(...s.rel);
        const off = n => Math.max(...pts.map(p => Math.abs(p.dot(n))));   // how far the cloud reaches from the plane with unit normal n
        T.step(); o.start_independent = s.rank === 3 && s.rel === null && T.near(s.det, u.dot(cross(v, w)), 1e-12) && off(cross(u, v).normalize()) > 0.5;
        T.dragTo(hs[2], comb(0.7, -0.4, 0.05)); T.step(); o.settles_into_plane = s.rank === 2 && Math.abs(s.det) < 1e-9 && Math.abs(s.dist) < 1e-9;
        o.written_as_combination = s.who === 2 && resid() < 1e-9 && T.near(-s.rel[0] / s.rel[2], 0.7, 1e-6) && T.near(-s.rel[1] / s.rel[2], -0.4, 1e-6);
        o.cloud_is_flat = off(cross(u, v).normalize()) < 1e-9 && shown.filter(Boolean).length > 20;
        T.dragTo(hs[2], comb(0.7, -0.4, 0.4)); T.step(); o.lifted_out = s.rank === 3 && s.rel === null && T.near(s.dist, 0.4, 1e-9);
        T.dragTo(hs[0], v.clone().multiplyScalar(0.5).addScaledVector(w, -0.8).add(cross(v, w).normalize().multiplyScalar(-0.06))); T.step(); o.any_vector_can_fall_in = s.rank === 2 && resid() < 1e-9 && off(cross(v, w).normalize()) < 1e-9;
        this.reset(); T.dragTo(hs[1], u.clone().multiplyScalar(0.8)); T.step(); o.two_on_a_line = s.rank === 2 && s.who === 1 && resid() < 1e-9 && T.near(-s.rel[0] / s.rel[1], 0.8, 1e-6) && Math.abs(s.rel[2]) < 1e-9;
        T.dragTo(hs[2], u.clone().multiplyScalar(-0.5)); T.step(); o.all_on_a_line = s.rank === 1 && resid() < 1e-9 && pts.every(p => cross(p, u).length() < 1e-9);
        T.press(0); T.step(); o.button_restores = s.rank === 3 && T.near(w.z, START[2][2]); T.press(0); T.step(); o.button_drops_w = s.rank === 2 && Math.abs(s.dist) < 1e-9 && s.who === 2;
        return o;
      },
    };
  },
};
