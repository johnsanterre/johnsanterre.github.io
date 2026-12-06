// Linear programming: a solid cut out of space by flat constraints, and a plane on which the profit is the same
// everywhere. Pushed as far along the profit arrow as the solid allows, the plane always comes to rest on a corner.
import { THREE, C, css, fmt, rng, vecText, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, B = 0.85, RS = 1.95, CUT = new V3(1, 1, 1).normalize(), DMIN = 0.15, DMAX = B * Math.sqrt(3), START = new V3(0.45, -0.5, 0.74).normalize();
const SNAP = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(a => new V3(...a)).concat(CUT);
// The constraints n . p <= b as rows [nx, ny, nz, b]: the six faces of a box, and one slanted cut at distance d.
export const planes = d => [[1, 0, 0, B], [-1, 0, 0, B], [0, 1, 0, B], [0, -1, 0, B], [0, 0, 1, B], [0, 0, -1, B], [CUT.x, CUT.y, CUT.z, d]];
export const det3 = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
const side = (q, p) => q[0] * p.x + q[1] * p.y + q[2] * p.z - q[3];
// Every corner of the region: three planes meet in a point (Cramer's rule), and it is kept if it breaks no constraint.
export function corners(P) {
  const out = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) for (let l = j + 1; l < P.length; l++) {
    const a = P[i], b = P[j], c = P[l], D = det3(a, b, c); if (Math.abs(D) < 1e-9) continue;
    const p = new V3(det3([a[3], a[1], a[2]], [b[3], b[1], b[2]], [c[3], c[1], c[2]]), det3([a[0], a[3], a[2]], [b[0], b[3], b[2]], [c[0], c[3], c[2]]), det3([a[0], a[1], a[3]], [b[0], b[1], b[3]], [c[0], c[1], c[3]])).divideScalar(D);
    if (P.some(q => side(q, p) > 1e-7) || out.some(o => o.p.distanceTo(p) < 1e-6)) continue;
    out.push({ p, on: P.map((q, n) => Math.abs(side(q, p)) < 1e-6 ? n : -1).filter(n => n >= 0) });
  }
  return out;
}
// Two corners are joined by an edge when two of the same planes pass through both.
export const edges = cs => { const out = []; for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) if (cs[i].on.filter(n => cs[j].on.includes(n)).length >= 2) out.push([i, j]); return out; };
export function best(cs, c) { let hi = -Infinity, lo = Infinity; for (const o of cs) { const v = o.p.dot(c); hi = Math.max(hi, v); lo = Math.min(lo, v); } return { hi, lo, at: cs.filter(o => o.p.dot(c) > hi - 1e-6) }; }
export default {
  id: 'linear-program', group: 'Optimization', title: 'Linear programming', blurb: 'The best point of a flat-sided region is a corner.',
  create(k) {
    k.refGrid(2);
    const s = { d: -1, lev: 1, play: false, n: 0, hi: 0, lo: 0, L: 0, ties: 1, c: new V3(), top: new V3() }; let cs = [], es = [];
    const onSphere = v => { if (v.lengthSq() < 1e-8) v.set(0, 0, 1); v.normalize(); for (const a of SNAP) if (v.dot(a) > 0.995) v.copy(a); return v.multiplyScalar(RS); };
    const hc = k.handle(START.clone().multiplyScalar(RS), C.yellow, { radius: 0.14, constrain: onSphere });
    const rail = k.rail(CUT.clone().multiplyScalar(DMIN), CUT.clone().multiplyScalar(DMAX)), hd = k.handle(rail.at(0.5), C.pink, { radius: 0.11, solid: true, constrain: rail.constrain });
    hc.mesh.renderOrder = hd.mesh.renderOrder = 2; const MAXT = 60, fpos = new Float32Array(MAXT * 9), fcol = new Float32Array(MAXT * 9), fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fpos, 3)); fg.setAttribute('color', new THREE.BufferAttribute(fcol, 3));
    const solid = k.add(new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }))); solid.frustumCulled = false;
    const wire = k.dyn(80, C.white, 0.85), sect = k.dyn(14, C.yellow, 1, true), plane = k.quad(C.yellow, 0.16), arrow = k.arrow(C.yellow, { shaft: 0.025, head: 0.2, headR: 0.07 });
    const tops = [0, 1, 2, 3, 4, 5].map(() => k.ball(C.green, 0.08)), lab = k.label('profit', css(C.yellow), { size: 0.7, wide: 2, px: 64 });
    const teal = new THREE.Color(C.teal), pink = new THREE.Color(C.pink), m = new V3(), u = new V3(), w = new V3(), q = new V3(), o = new V3(), O = new V3(), qs = [0, 1, 2, 3].map(() => new V3()), lp = Array.from({ length: 14 }, () => new V3());
    function build() {
      const P = planes(s.d); cs = corners(P); es = edges(cs); let t = 0;
      P.forEach((pl, n) => {                               // each face is a fan of triangles round its corners in order
        const pts = cs.filter(c => c.on.includes(n)).map(c => c.p); if (pts.length < 3) return;
        m.set(0, 0, 0); pts.forEach(p => m.add(p)); m.divideScalar(pts.length); u.copy(pts[0]).sub(m).normalize(); w.set(pl[0], pl[1], pl[2]).cross(u);
        const ang = p => { q.copy(p).sub(m); return Math.atan2(q.dot(w), q.dot(u)); }, col = n === 6 ? pink : teal; pts.sort((a, b) => ang(a) - ang(b));
        for (let i = 1; i + 1 < pts.length && t < MAXT * 3 - 2; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) { fpos.set([p.x, p.y, p.z], t * 3); fcol.set([col.r, col.g, col.b], t * 3); t++; }
      });
      fg.attributes.position.needsUpdate = fg.attributes.color.needsUpdate = true; fg.setDrawRange(0, t);
      es.slice(0, 40).forEach(([i, j], n) => { wire.put(2 * n, cs[i].p); wire.put(2 * n + 1, cs[j].p); }); wire.flush(2 * Math.min(40, es.length));
    }
    return {
      hint: 'Turn the yellow ball to aim the profit. Slide the pink ball to move the slanted constraint.',
      buttons: [{ label: () => s.play ? 'Sliding' : 'Slide the plane', act: () => { s.play = true; s.lev = 0; } }],
      s, hc, hd, rail, get cs() { return cs; }, get es() { return es; },
      update(dt) {
        const d = hd.p.dot(CUT); if (Math.abs(d - s.d) > 1e-9) { s.d = d; build(); }
        s.c.copy(hc.p).normalize(); const b = best(cs, s.c); s.hi = b.hi; s.lo = b.lo; s.ties = b.at.length; s.top.copy(b.at[0].p); s.n = cs.length;
        if (s.play) { s.lev = Math.min(1, s.lev + dt / 2.5); if (s.lev >= 1) s.play = false; }
        s.L = s.lo + (s.hi - s.lo) * s.lev;
        u.set(0, 0, 1).cross(s.c); if (u.lengthSq() < 1e-6) u.set(1, 0, 0); u.normalize(); w.crossVectors(s.c, u); o.copy(s.c).multiplyScalar(s.L);
        [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([a, e], i) => qs[i].copy(o).addScaledVector(u, 1.15 * a).addScaledVector(w, 1.15 * e)); plane.set(qs[0], qs[1], qs[2], qs[3]);
        arrow.set(O, q.copy(hc.p).multiplyScalar(0.92)); lab.position.copy(hc.p).multiplyScalar(1.02); lab.position.z += 0.3;
        // where the plane cuts the solid: one point on every edge whose ends lie on opposite sides of it
        let n = 0; m.set(0, 0, 0); for (const [i, j] of es) { const a = cs[i].p.dot(s.c) - s.L, e = cs[j].p.dot(s.c) - s.L; if (a * e < 0 && n < 13) { lp[n].lerpVectors(cs[i].p, cs[j].p, a / (a - e)); m.add(lp[n++]); } }
        if (n >= 3) { m.divideScalar(n); const ang = p => { q.copy(p).sub(m); return Math.atan2(q.dot(w), q.dot(u)); }, loop = lp.slice(0, n).sort((a, e) => ang(a) - ang(e)); loop.forEach((p, i) => sect.put(i, p)); sect.put(n, loop[0]); sect.flush(n + 1); } else sect.flush(0);
        tops.forEach((t, i) => { t.visible = i < b.at.length; if (t.visible) t.position.copy(b.at[i].p); });
        k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 400, y); };
        row('Profit direction', vecText(s.c), 150, css(C.yellow)); row('Profit on the plane', fmt(s.L), 204, css(C.yellow)); row('Best profit', fmt(s.hi), 258, css(C.green)); row('Best corner', vecText(s.top), 312, css(C.green)); row('Corners', String(s.n), 366);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const t = s.lev < 1 ? ['Profit is the same everywhere on the yellow plane.', 'It slides along the arrow, and the yellow outline is', 'the part of the solid that earns exactly that much.', 'The outline shrinks to a point as the plane leaves.']
          : s.ties > 1 ? ['The plane lies flat against the solid and touches', s.ties + ' corners at once. They tie, and so does every', 'point between them. A corner is still among the best.']
          : ['Profit is the same everywhere on the yellow plane.', 'Pushed as far along the arrow as the solid allows,', 'it is left touching one corner (green). Profit rises', 'in a straight line, so it can never peak in the', 'middle of a face. Only the corners need checking.'];
        t.forEach((l, i) => x.fillText(l, 44, 430 + 38 * i));
      },
      reset() { s.play = false; s.lev = 1; hc.p.copy(START).multiplyScalar(RS); hd.p.copy(rail.at(0.5)); k.dirty(); },
      test(T) {
        const r = {}; T.step();
        // a box with one corner sliced off: 10 corners, 15 edges, 7 faces, and Euler's count V - E + F = 2
        r.cut_box = cs.length === 10 && es.length === 15 && planes(s.d).filter((p, n) => cs.filter(c => c.on.includes(n)).length >= 3).length === 7;
        // duality: at the best corner the profit direction is a mix, with no negative share, of the three tight constraints' normals
        const dual = (list, v) => { const b = best(list, v).at[0], P = planes(s.d), c = [v.x, v.y, v.z]; if (b.on.length !== 3) return null; const [n1, n2, n3] = b.on.map(n => P[n]), D = det3(n1, n2, n3); return [det3(c, n2, n3) / D, det3(n1, c, n3) / D, det3(n1, n2, c) / D].every(l => l > -1e-9); };
        r.dual_at_start = dual(cs, s.c) === true && s.ties === 1;
        const rnd = rng(7); let all = true, seen = 0, onCut = 0; for (let i = 0; i < 60; i++) { const c = new V3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), ok = dual(cs, c); if (ok === false) all = false; if (ok) seen++; if (best(cs, c).at[0].on.includes(6)) onCut++; }
        r.dual_for_60_directions = all && seen > 50 && onCut > 3;
        // no point of the region earns more than the corner does
        let beat = false, close = 0, inside = 0; const P0 = planes(s.d); for (let i = 0; i < 6000; i++) { const p = new V3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).multiplyScalar(B); if (P0.some(pl => side(pl, p) > 0)) continue; inside++; const v = p.dot(s.c); if (v > s.hi + 1e-9) beat = true; if (v > s.hi - 0.35) close++; }
        r.no_point_beats_the_corner = !beat && inside > 4000 && close > 0;
        T.dragTo(hd, rail.at(1)); T.step(); r.whole_box = s.n === 8 && T.near(s.hi, B * (Math.abs(s.c.x) + Math.abs(s.c.y) + Math.abs(s.c.z)), 1e-9);
        T.dragTo(hc, new V3(1.9, 0.05, 0.03)); T.step(); r.flat_on_a_face = s.ties === 4 && T.near(s.hi, B, 1e-9) && T.near(hc.p.length(), RS, 1e-9) && T.near(hc.p.x, RS, 1e-9);
        T.dragTo(hd, rail.at(0.3)); T.dragTo(hc, CUT.clone().multiplyScalar(3)); T.step(); const d = DMIN + 0.3 * (DMAX - DMIN); r.cut_sets_the_profit = T.near(s.d, d, 1e-9) && T.near(s.hi, d, 1e-9) && s.ties >= 3;
        T.dragTo(hc, new V3(0.3, -1.2, 0.9)); T.step(); r.on_sphere = T.near(hc.p.length(), RS, 1e-9) && s.ties === 1;
        T.press(0); r.slide_starts = s.play && s.lev < 0.05 && T.near(s.L, s.lo, 0.05); const L0 = s.L; T.step(12); r.slide_rises = s.L > L0 && s.L < s.hi; s.lev = 0.99; T.step(3); r.slide_ends = !s.play && s.lev === 1 && T.near(s.L, s.hi, 1e-12);
        return r;
      },
    };
  },
};
