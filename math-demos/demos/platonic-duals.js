// Platonic solids and their duals. A corner is put at the centre of every face of a solid and neighbouring
// centres are joined: the result is another Platonic solid, with the numbers of corners and faces swapped and
// the same number of edges. Grown until the edges cross, each edge of one cuts an edge of the other at right angles.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, PHI = (1 + Math.sqrt(5)) / 2, R = 1.5, CEN = new V3(0, 0, 0.25);
const signs = (x, y, z) => { const o = []; for (const a of x ? [x, -x] : [0]) for (const b of y ? [y, -y] : [0]) for (const c of z ? [z, -z] : [0]) o.push(new V3(a, b, c)); return o; };
const cyc = (x, y, z) => [...signs(x, y, z), ...signs(z, x, y), ...signs(y, z, x)];
const CORNERS = [[new V3(1, 1, 1), new V3(1, -1, -1), new V3(-1, 1, -1), new V3(-1, -1, 1)], signs(1, 1, 1), cyc(1, 0, 0), [...signs(1, 1, 1), ...cyc(0, 1 / PHI, PHI)], cyc(0, 1, PHI)];
export const NAMES = ['Tetrahedron', 'Cube', 'Octahedron', 'Dodecahedron', 'Icosahedron'], DUAL = [0, 2, 1, 4, 3];
// The faces and edges of a convex solid from its corners alone: a face is a plane through three corners that has
// every other corner on one side. Each face lists its corners in order round the face.
export function poly(V) {
  const F = [], E = [], seen = new Set(), es = new Set(), n = V.length;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) {
    const nrm = V[b].clone().sub(V[a]).cross(V[c].clone().sub(V[a])).normalize(), d = V.map(v => v.dot(nrm) - V[a].dot(nrm));
    const hi = d.some(x => x > 1e-6); if (hi && d.some(x => x < -1e-6)) continue;
    const on = []; d.forEach((x, i) => { if (Math.abs(x) < 1e-6) on.push(i); }); if (seen.has(on.join())) continue; seen.add(on.join());
    if (hi) nrm.negate();                                  // now the normal points out of the solid
    const cen = on.reduce((s, i) => s.add(V[i]), new V3()).divideScalar(on.length), e1 = V[on[0]].clone().sub(cen).normalize(), e2 = nrm.clone().cross(e1);
    const ang = i => Math.atan2(V[i].clone().sub(cen).dot(e2), V[i].clone().sub(cen).dot(e1));
    F.push(on.sort((i, j) => ang(i) - ang(j)));
  }
  for (const f of F) f.forEach((i, m) => { const j = f[(m + 1) % f.length], key = Math.min(i, j) + ',' + Math.max(i, j); if (!es.has(key)) { es.add(key); E.push([i, j]); } });
  return { V, E, F };
}
export const solid = i => poly(CORNERS[i].map(v => v.clone().setLength(R)));
export const dual = S => poly(S.F.map(f => f.reduce((s, i) => s.add(S.V[i]), new V3()).divideScalar(f.length)));
const mid = S => S.V[S.E[0][0]].clone().add(S.V[S.E[0][1]]).length() / 2;      // distance from the centre to the middle of an edge
let ALL = null;                                           // worked out once, the first time the demo opens
export const all = () => ALL || (ALL = NAMES.map((name, i) => { const S = solid(i), D = dual(S); return { name, S, D, lam: mid(S) / mid(D) }; }));
export default {
  id: 'platonic-duals', group: 'Geometry', title: 'Platonic solids and duals', blurb: 'Join the face centres and get another solid.',
  create(k) {
    const s = { i: 1, g: 0, scale: 1 }, A = all();
    const fans = S => { const p = []; for (const f of S.F) for (let i = 1; i < f.length - 1; i++) for (const j of [f[0], f[i], f[i + 1]]) p.push(...S.V[j].toArray()); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
    const edges = (S, col) => k.segs(S.E.flatMap(([a, b]) => [...S.V[a].toArray(), ...S.V[b].toArray()]), col), dot = new THREE.SphereGeometry(0.05, 10, 8), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const groups = A.map(({ S, D }) => {
      const grp = new THREE.Group(), inner = new THREE.Group(); grp.position.copy(CEN); grp.rotation.set(0.3, 0, 0.35);
      grp.add(new THREE.Mesh(fans(S), new THREE.MeshLambertMaterial({ color: C.blue, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide })), edges(S, C.blue));
      inner.add(new THREE.Mesh(fans(D), new THREE.MeshLambertMaterial({ color: C.pink })), edges(D, 0xffffff)); grp.add(inner);
      for (const v of D.V) { const m = new THREE.Mesh(dot, white); m.position.copy(v); grp.add(m); }           // the centres of the blue faces
      grp.inner = inner; return k.add(grp);
    });
    const ra = k.rail(new V3(-1.9, -1.7, -1.8), new V3(-0.1, -1.7, -1.8)), rb = k.rail(new V3(0.4, -1.7, -1.8), new V3(1.9, -1.7, -1.8));
    const ha = k.handle(ra.at(0.25), C.yellow, { constrain: ra.constrain, onRelease: h => h.p.copy(ra.at(Math.round(ra.t(h.p) * 4) / 4)) }), hb = k.handle(rb.at(0), C.pink, { constrain: rb.constrain });
    A.forEach(({ S }, i) => k.label(String(S.F.length), '#e8eaee', { size: 0.6, upright: true }).position.copy(ra.at(i / 4)).add(new V3(0, 0, -0.3)));
    k.label('faces', '#9aa3b2', { size: 0.6, wide: 2, upright: true, px: 64 }).position.set(-2.3, -1.7, -2.1); k.label('grow the dual', css(C.pink), { size: 0.6, wide: 3, upright: true, px: 64 }).position.set(1.15, -1.7, -2.1);
    return {
      hint: 'Slide the yellow ball to choose a solid by its number of faces. Slide the pink ball to grow the dual.',
      buttons: [{ label: () => 'Take the dual', act: () => { ha.p.copy(ra.at(DUAL[s.i] / 4)); } }],
      s, ha, hb, groups,
      update(dt, t) {
        s.i = Math.round(ra.t(ha.p) * 4); s.g = rb.t(hb.p) > 0.96 ? 1 : rb.t(hb.p); s.scale = 1 + s.g * (A[s.i].lam - 1);
        groups.forEach((g, i) => { g.visible = i === s.i; g.inner.scale.setScalar(s.scale); g.rotation.z = 0.35 + 0.12 * t; }); k.dirty();
      },
      draw(x) {
        const { S, D, name } = A[s.i], dn = NAMES[DUAL[s.i]], blue = css(C.blue), pink = css(C.pink);
        x.font = '44px ' + SERIF; x.fillStyle = blue; x.fillText(name, 300, 150); x.fillStyle = pink; x.fillText(dn, 300, 204);
        x.font = '28px ' + SANS; x.fillStyle = '#9aa3b2'; x.fillText('The solid', 44, 146); x.fillText('Its dual', 44, 200);
        const row = (label, a, b, y) => { x.font = '38px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(label, 44, y); x.fillStyle = blue; x.fillText(String(a), 330, y); x.fillStyle = pink; x.fillText(String(b), 480, y); };
        row('Corners', S.V.length, D.V.length, 272); row('Edges', S.E.length, D.E.length, 322); row('Faces', S.F.length, D.F.length, 372);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const why = s.g === 1 ? ['Grown this far, every pink edge crosses one blue edge', 'at right angles, in the middle of both. That pairing', 'is why the two solids have the same number of edges.']
          : ['Each pink corner sits at the centre of a blue face (the', 'white dots), so pink corners = blue faces. Each pink', 'face is cut off by one blue corner, so the counts swap.'];
        why.concat(s.i === 0 ? ['The tetrahedron is its own dual: 4 corners, 4 faces.'] : ['The dual of the ' + dn.toLowerCase() + ' is the ' + name.toLowerCase() + ' again.']).forEach((l, i) => x.fillText(l, 44, 440 + 38 * i));
        x.fillText('Corners − edges + faces = ' + (S.V.length - S.E.length + S.F.length) + ' for both.', 44, 606);
      },
      reset() { ha.p.copy(ra.at(0.25)); hb.p.copy(rb.at(0)); k.dirty(); },
      test(T) {
        const o = {}, KNOWN = [[4, 6, 4], [8, 12, 6], [6, 12, 8], [20, 30, 12], [12, 30, 20]], count = S => [S.V.length, S.E.length, S.F.length], same = (a, b) => a.every((v, i) => v === b[i]);
        T.step(); o.starts_with_cube = s.i === 1 && groups[1].visible && groups.filter(g => g.visible).length === 1 && s.scale === 1;
        o.counts_match_the_classical_table = A.every(({ S }, i) => same(count(S), KNOWN[i])); o.dual_swaps_corners_and_faces = A.every(({ D }, i) => same(count(D), KNOWN[DUAL[i]]) && same(count(D), KNOWN[i].slice().reverse()));
        o.euler = A.every(({ S, D }) => S.V.length - S.E.length + S.F.length === 2 && D.V.length - D.E.length + D.F.length === 2);
        // the dual is itself regular: corners all one distance from the centre, edges all one length, faces all one size
        o.dual_is_regular = A.every(({ D }) => { const r = D.V[0].length(), e = D.V[D.E[0][0]].distanceTo(D.V[D.E[0][1]]); return D.V.every(v => T.near(v.length(), r, 1e-9)) && D.E.every(([a, b]) => T.near(D.V[a].distanceTo(D.V[b]), e, 1e-9)) && D.F.every(f => f.length === D.F[0].length); });
        o.dual_of_dual_is_the_solid = A.every(({ S, D }) => { const DD = dual(D); return DD.V.length === S.V.length && S.V.every(v => DD.V.some(w => w.clone().setLength(R).distanceTo(v) < 1e-9)); });
        // fully grown: every edge of the solid meets one edge of the dual, at right angles, at the middle of both
        const crossing = ({ S, D, lam }) => S.E.every(([a, b]) => { const m = S.V[a].clone().add(S.V[b]).multiplyScalar(0.5); return D.E.filter(([c, d]) => D.V[c].clone().add(D.V[d]).multiplyScalar(0.5 * lam).distanceTo(m) < 1e-9 && Math.abs(D.V[c].clone().sub(D.V[d]).dot(S.V[a].clone().sub(S.V[b]))) < 1e-9).length === 1; });
        T.dragTo(hb, rb.at(1)); T.step(); o.grown_edges_cross_at_right_angles = s.g === 1 && T.near(s.scale, 2, 1e-9) && T.near(groups[1].inner.scale.x, 2, 1e-9) && A.every(crossing);
        T.dragTo(ha, ra.at(0.93).add(new V3(0, 0.5, 0.4))); T.step(); o.rail_picks_and_snaps = s.i === 4 && ha.p.distanceTo(ra.at(1)) < 1e-9 && groups[4].visible && !groups[1].visible;
        T.press(0); T.step(); o.take_the_dual = s.i === 3; T.press(0); T.step(); o.twice_returns = s.i === 4; T.dragTo(ha, ra.at(0)); T.press(0); T.step(); o.tetrahedron_is_self_dual = s.i === 0 && same(count(A[0].S), count(A[0].D));
        return o;
      },
    };
  },
};
