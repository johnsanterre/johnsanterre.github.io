// The Hopf fibration: each point of an ordinary sphere stands for one circle of the three-sphere. Thrown into
// ordinary space by stereographic projection the circles stay round, the circles over one ring of latitude cover a
// torus, and any two circles are linked exactly once.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, S = 0.7, CLIP = 2.15, BC = new V3(-1.8, -1.35, -0.85), BR = 0.45, ZMIN = -0.97, NF = 240, NR = 16, NQ = 96, A0 = [0.41, -0.71, 0.574], B0 = [-0.75, -0.6, -0.25], ZAX = new V3(0, 0, 1);
// The circle of the three-sphere over the point n of the sphere, as (x1, x2, x3, x4) with z1 = x1 + i x2 and z2 = x3 + i x4.
export function lift(n, t) { const th = Math.acos(Math.max(-1, Math.min(1, n.z))), ph = Math.atan2(n.y, n.x), c = Math.cos(th / 2), s = Math.sin(th / 2); return [c * Math.cos(t + ph), c * Math.sin(t + ph), s * Math.cos(t), s * Math.sin(t)]; }
// The Hopf map itself, (z1, z2) -> (2 z1 conj(z2), |z1|^2 - |z2|^2), which sends that whole circle back to n.
export const hopf = x => [2 * (x[0] * x[2] + x[1] * x[3]), 2 * (x[1] * x[2] - x[0] * x[3]), x[0] * x[0] + x[1] * x[1] - x[2] * x[2] - x[3] * x[3]];
// Stereographic projection of the three-sphere from (0, 0, 0, 1) into ordinary space.
export const fibre = (n, t, out) => { const x = lift(n, t); return out.set(x[0], x[1], x[2]).divideScalar(1 - x[3]); };
// The projected circle over n: its centre c, radius r, the unit arrow m it runs counter-clockwise about, and a unit arrow u from c to a point of it.
export function circleOf(n) {
  const p = fibre(n, 0, new V3()), a = fibre(n, 2.1, new V3()).sub(p), b = fibre(n, 4.2, new V3()).sub(p), m = a.clone().cross(b);
  const c = b.clone().multiplyScalar(a.lengthSq()).addScaledVector(a, -b.lengthSq()).cross(m).divideScalar(2 * m.lengthSq()).add(p); return { c, r: c.distanceTo(p), m: m.normalize(), u: p.sub(c).normalize() };
}
// The linking number of two round circles: the flat disc inside B is a surface with B as its edge, and A is counted each
// time it passes through that disc, +1 or -1 by the direction it passes. at is the place where it passes.
export function link(A, B) {
  const w = A.m.clone().cross(A.u), g = A.c.clone().sub(B.c).dot(B.m), al = A.r * A.u.dot(B.m), be = A.r * w.dot(B.m), h = Math.hypot(al, be), out = { lk: 0, at: null }; if (Math.abs(g) >= h) return out;
  for (const sg of [1, -1]) { const a = Math.atan2(be, al) + sg * Math.acos(-g / h), x = A.c.clone().addScaledVector(A.u, A.r * Math.cos(a)).addScaledVector(w, A.r * Math.sin(a)); if (x.distanceTo(B.c) < B.r) { out.lk += Math.sign(Math.cos(a) * be - Math.sin(a) * al); out.at = x; } }
  return out;
}
export default {
  id: 'hopf-fibration', group: 'Topology', title: 'Hopf fibration', blurb: 'Each point of a sphere is a circle, and all are linked.',
  create(k) {
    const s = { ring: true, play: false, lk: 0, ra: 0, rb: 0, same: false, key: '' }, A = new V3(...A0).normalize(), B = new V3(...B0).normalize(), v = new V3(), w = new V3(), q = new V3();
    k.add(new THREE.Mesh(new THREE.SphereGeometry(BR, 32, 20), new THREE.MeshLambertMaterial({ color: C.blue, transparent: true, opacity: 0.3, depthWrite: false }))).position.copy(BC);
    const onto = D => p => { p.sub(BC); if (p.lengthSq() < 1e-9) p.set(0, 0, 1); p.normalize(); if (p.z < ZMIN) { const f = Math.sqrt(1 - ZMIN * ZMIN) / (Math.hypot(p.x, p.y) || 1); p.set(p.x * f || Math.sqrt(1 - ZMIN * ZMIN), p.y * f, ZMIN); } D.copy(p); return p.multiplyScalar(BR).add(BC); };
    const ha = k.handle(A.clone().multiplyScalar(BR).add(BC), C.yellow, { radius: 0.09, solid: true, constrain: onto(A) }), hb = k.handle(B.clone().multiplyScalar(BR).add(BC), C.pink, { radius: 0.09, solid: true, constrain: onto(B) });
    const fa = k.dyn(2 * NF, C.yellow, 1), fb = k.dyn(2 * NF, C.pink, 1), ring = k.dyn(2 * NQ * (NR - 1), C.teal, 0.5), lat = k.dyn(65, C.teal, 1, true), pierce = k.ball(C.white, 0.06);
    const disc = k.add(new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color: C.pink, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })));
    // one projected circle as short pieces, leaving out whatever runs off beyond the picture
    const draw = (line, n, np, from) => { let m = from; for (let i = 0; i < np; i++) { fibre(n, TWO * i / np, v).multiplyScalar(S); fibre(n, TWO * (i + 1) / np, w).multiplyScalar(S); if (v.length() < CLIP && w.length() < CLIP) { line.put(m++, v); line.put(m++, w); } } return m; };
    return {
      hint: 'Move the yellow and pink balls over the small sphere. Each ball stands for the circle of its own colour.',
      buttons: [{ label: () => s.ring ? 'Hide the torus' : 'Show the torus', act: () => { s.ring = !s.ring; } }, { label: () => s.play ? 'Stop' : 'Go round', act: () => { s.play = !s.play; } }],
      s, ha, hb, A, B,
      update(dt) {
        if (s.play && !ha.held) A.applyAxisAngle(ZAX, dt * 0.5); if (!ha.held) ha.p.copy(A).multiplyScalar(BR).add(BC); if (!hb.held) hb.p.copy(B).multiplyScalar(BR).add(BC);
        const key = [A.x, A.y, A.z, B.x, B.y, B.z, s.ring].join(); if (key === s.key) return; s.key = key;
        fa.flush(draw(fa, A, NF, 0)); fb.flush(draw(fb, B, NF, 0)); let m = 0; const rho = Math.hypot(A.x, A.y), ph = Math.atan2(A.y, A.x);
        if (s.ring) for (let j = 1; j < NR; j++) m = draw(ring, q.set(rho * Math.cos(ph + TWO * j / NR), rho * Math.sin(ph + TWO * j / NR), A.z), NQ, m); ring.flush(m);
        for (let i = 0; i <= 64; i++) lat.put(i, v.set(rho * Math.cos(TWO * i / 64), rho * Math.sin(TWO * i / 64), A.z).multiplyScalar(BR * 1.01).add(BC)); lat.flush();
        const ca = circleOf(A), cb = circleOf(B), l = link(ca, cb); s.ra = ca.r; s.rb = cb.r; s.lk = l.lk; s.same = A.distanceTo(B) < 0.03;
        disc.visible = cb.r * S < CLIP; disc.position.copy(cb.c).multiplyScalar(S); disc.scale.setScalar(cb.r * S); disc.quaternion.setFromUnitVectors(ZAX, cb.m); pierce.visible = !!l.at && l.at.length() * S < CLIP; if (l.at) pierce.position.copy(l.at).multiplyScalar(S); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 540, y); };
        row('Radius of the yellow circle', fmt(s.ra), 150, css(C.yellow)); row('Radius of the pink circle', fmt(s.rb), 204, css(C.pink));
        x.font = '52px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(s.same ? 'One and the same circle' : 'Linking number = ' + (s.lk < 0 ? '−' : '') + Math.abs(s.lk), 44, 288);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Every point of the small sphere stands for one circle', 'in space. The circles never meet and together they fill', 'space; the lowest point stands for the upright line.', 'The teal circles lie over the ring of latitude through', 'the yellow ball and cover a torus. Any two circles are', 'linked once: yellow passes through the pink disc at', 'the white dot.'].forEach((l, i) => x.fillText(l, 44, 356 + 38 * i));
      },
      reset() { s.ring = true; s.play = false; A.set(...A0).normalize(); B.set(...B0).normalize(); k.dirty(); },
      test(T) {
        const o = {}, at = n => n.clone().normalize().multiplyScalar(BR).add(BC), aim = (h, x, y, z) => { T.dragTo(h, at(new V3(x, y, z))); T.step(); }, p = new V3(), r = new V3();
        // second opinion on the linking number: Gauss's double integral over the two circles as 300 short pieces each
        const gauss = (n1, n2) => { const M = 300, P = [], Q = [], da = new V3(), db = new V3(), d = new V3(); let sum = 0; for (let i = 0; i < M; i++) { P.push(fibre(n1, TWO * i / M, new V3())); Q.push(fibre(n2, TWO * i / M, new V3())); }
          for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) { da.subVectors(P[(i + 1) % M], P[i]); db.subVectors(Q[(j + 1) % M], Q[j]); d.addVectors(P[i], P[(i + 1) % M]).sub(Q[j]).sub(Q[(j + 1) % M]).multiplyScalar(0.5); sum += d.dot(da.cross(db)) / d.length() ** 3; } return sum / (4 * Math.PI); };
        T.step(); let back = 0, round = 0, on3 = 0; for (const n of [A, B, new V3(0.6, 0.64, -0.48)]) { const c = circleOf(n); for (const t of [0.4, 1.7, 3.3, 5.9]) { const x = lift(n, t), hx = hopf(x); back = Math.max(back, Math.hypot(hx[0] - n.x, hx[1] - n.y, hx[2] - n.z)); on3 = Math.max(on3, Math.abs(Math.hypot(...x) - 1)); fibre(n, t, p); round = Math.max(round, Math.abs(p.distanceTo(c.c) - c.r), Math.abs(p.clone().sub(c.c).dot(c.m))); } }
        o.circle_maps_back_to_its_point = back < 1e-12 && on3 < 1e-12; o.projected_circles_are_round = round < 1e-9;
        const g0 = gauss(A, B); o.linked_once = Math.abs(s.lk) === 1 && Math.abs(g0 - s.lk) < 0.01; o.radius_is_one_over_cos_half_angle = T.near(s.ra, 1 / Math.cos(Math.acos(A.z) / 2), 1e-9) && T.near(s.rb, 1 / Math.cos(Math.acos(B.z) / 2), 1e-9);
        let torus = 0; const th = Math.acos(A.z), rho = Math.hypot(A.x, A.y); for (let j = 0; j < NR; j++) for (const t of [0.5, 2, 4.4]) { fibre(r.set(rho * Math.cos(j), rho * Math.sin(j), A.z), t, p); torus = Math.max(torus, Math.abs((Math.hypot(p.x, p.y) - 1 / Math.cos(th / 2)) ** 2 + p.z * p.z - Math.tan(th / 2) ** 2)); } o.ring_of_latitude_fills_a_torus = torus < 1e-9;
        let always = true; for (const [x, y, z] of [[0, 0, 1], [1, 0, 0.2], [-0.5, 0.5, -0.6], [0.3, -0.9, -0.3], [0.1, 0.2, 0.9]]) { aim(hb, x, y, z); if (s.lk !== Math.sign(g0) || Math.abs(gauss(A, B) - s.lk) > 0.02) always = false; } o.every_pair_linked_the_same_way = always;
        aim(ha, 0, 0, 1); o.top_point_is_the_unit_circle = T.near(s.ra, 1, 1e-6) && circleOf(A).c.length() < 1e-4 && Math.abs(circleOf(A).m.z) > 1 - 1e-6; aim(ha, 0.2, 0.1, -5); o.kept_off_the_bottom_point = T.near(A.z, ZMIN) && T.near(ha.p.distanceTo(BC), BR) && s.ra > 4;
        aim(ha, 0.4, 0.3, 0.5); aim(hb, 0.4, 0.3, 0.5); o.same_point_same_circle = s.same; T.press(0); o.torus_button = !s.ring; const a0 = Math.atan2(A.y, A.x), z0 = A.z; T.press(1); T.step(30); o.goes_round_the_ring = s.play && T.near(A.z, z0, 1e-9) && Math.atan2(A.y, A.x) > a0 + 0.2;
        return o;
      },
    };
  },
};
