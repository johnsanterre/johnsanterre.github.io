// Parallel transport: an arrow is carried round a triangle on a sphere. Along each side it keeps its angle to the
// side, so it is never turned on the way. It still comes back turned, by an angle equal to the area of the triangle
// measured on a sphere of radius one, which is also the amount by which the three corners exceed a half turn.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 1.6, PIN = 0.3, NT = 60, NE = 24, DEG = Math.PI / 180, TWO = 2 * Math.PI, X = new V3(), Y = new V3();
const at = (lon, lat) => new V3(Math.cos(lat * DEG) * Math.sin(lon * DEG), -Math.cos(lat * DEG) * Math.cos(lon * DEG), Math.sin(lat * DEG)).multiplyScalar(R);
const SETS = [{ name: 'Big triangle', v: [at(45, 0), at(-45, 0), at(0, 90)] }, { name: 'Small triangle', v: [at(12, 22), at(-12, 22), at(0, 44)] }];
export const angle = (a, b) => Math.atan2(X.crossVectors(a, b).length(), a.dot(b));
// The point a fraction f of the way from a to b along their great circle (a and b are unit vectors).
export function along(a, b, f, out = new V3()) { const th = angle(a, b), s = Math.sin(th); return s < 1e-9 ? out.copy(a) : out.copy(a).multiplyScalar(Math.sin((1 - f) * th) / s).addScaledVector(b, Math.sin(f * th) / s); }
// Carry a tangent arrow v from a toward b: the whole sphere turns about the axis a × b, and the arrow rides with it.
export function carry(v, a, b, f = 1) { Y.crossVectors(a, b); return Y.lengthSq() < 1e-18 ? v : v.applyAxisAngle(Y.normalize(), f * angle(a, b)); }
// The place and the arrow after u sides of the triangle (u from 0 to 3). The arrow starts at corner 0 pointing along side 0.
export function transport(V, u, p = new V3(), v = new V3()) {
  const e = Math.min(2, Math.floor(u)), f = u - e; v.copy(V[1]).addScaledVector(V[0], -V[1].dot(V[0])); if (v.lengthSq() < 1e-18) v.set(V[0].y, -V[0].x, 0); v.normalize();
  for (let i = 0; i < e; i++) carry(v, V[i], V[(i + 1) % 3]); carry(v, V[e], V[(e + 1) % 3], f); along(V[e], V[(e + 1) % 3], f, p); return { p, v };
}
// The angle inside the triangle at corner a, between the directions toward b and toward c.
export function corner(a, b, c) { const tb = b.clone().addScaledVector(a, -b.dot(a)), tc = c.clone().addScaledVector(a, -c.dot(a)); return angle(tb, tc); }
export default {
  id: 'parallel-transport', group: 'Curves and surfaces', title: 'Parallel transport', blurb: 'Carry an arrow round a triangle on a sphere.',
  create(k) {
    k.add(new THREE.Mesh(new THREE.SphereGeometry(R, 40, 24), new THREE.MeshLambertMaterial({ color: C.blue, transparent: true, opacity: 0.22, depthWrite: false })));
    const w = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 48; j++) { const a = Math.PI * i / 6, t0 = TWO * j / 48, t1 = TWO * (j + 1) / 48; w.push(Math.cos(a) * Math.sin(t0), Math.sin(a) * Math.sin(t0), Math.cos(t0), Math.cos(a) * Math.sin(t1), Math.sin(a) * Math.sin(t1), Math.cos(t1)); }
    for (const z of [-0.866, -0.5, 0, 0.5, 0.866]) for (let j = 0; j < 48; j++) { const r = Math.sqrt(1 - z * z), t0 = TWO * j / 48, t1 = TWO * (j + 1) / 48; w.push(r * Math.cos(t0), r * Math.sin(t0), z, r * Math.cos(t1), r * Math.sin(t1), z); }
    k.add(k.segs(w.map(v => v * R), 0xffffff, 0.12));
    const s = { u: 0, set: 0, go: false, sum: 0, area: 0, turn: 0, p: new V3(), v: new V3() }, V = [new V3(), new V3(), new V3()], p = new V3(), v = new V3(), q = new V3();
    // Each corner is moved by a blue ball that floats on a short pin above it, so it never hides under the carried ball.
    const on = x => { if (x.lengthSq() < 1e-9) x.set(0, -1, 0); return x.setLength(R + PIN); };
    // The carried ball stays on the triangle, and looks only half a side each way from where it is, so it cannot skip a side.
    const onPath = x => { let best = s.u, bd = Infinity; for (const [span, n] of [[0.5, 30], [1 / 60, 20]]) { const c = best; for (let i = -n; i <= n; i++) { const u = Math.max(0, Math.min(3, c + span * i / n)), d = transport(V, u, p, v).p.multiplyScalar(R).distanceToSquared(x); if (d < bd) { bd = d; best = u; } } } s.u = best; return x.copy(transport(V, best, p, v).p).multiplyScalar(R); };
    const hu = k.handle(SETS[0].v[0], C.yellow, { radius: 0.12, solid: true, constrain: onPath }), hv = SETS[0].v.map(c => k.handle(on(c.clone()), C.blue, { radius: 0.1, constrain: on })), pins = k.dyn(6, C.blue, 0.8);
    const arrow = k.arrow(C.yellow, { shaft: 0.03, head: 0.2, headR: 0.08 }), ghost = k.arrow(C.grey, { shaft: 0.025, head: 0.18, headR: 0.07 }), sides = k.dyn(3 * NE + 1, C.blue, 1, true), trail = k.dyn(2 * (NT + 1), C.yellow, 0.7), arc = k.dyn(25, C.pink, 1, true);
    const load = n => { s.set = n; SETS[n].v.forEach((c, i) => on(hv[i].p.copy(c))); s.u = 0; s.go = false; k.dirty(); };
    return {
      hint: 'Carry the yellow ball round the triangle and watch its arrow. The blue balls on pins move the corners.',
      buttons: [{ label: () => s.go ? 'Going round' : 'Go round', act: () => { s.go = true; s.u = 0; } }, { label: () => SETS[1 - s.set].name, act: () => load(1 - s.set) }],
      s, hu, hv, V,
      update(dt) {
        hv.forEach((h, i) => { V[i].copy(h.p).normalize(); pins.put(2 * i, p.copy(V[i]).multiplyScalar(R)); pins.put(2 * i + 1, h.p); }); pins.flush(); if (hu.held) s.go = false;
        if (s.go) { s.u = Math.min(3, s.u + dt / 2.2); if (s.u >= 3) s.go = false; }
        transport(V, s.u, s.p, s.v); if (!hu.held) hu.p.copy(s.p).multiplyScalar(R);
        // the corners' sum, the area on a sphere of radius one (Girard: the sum less a half turn), and the turn of the arrow after all three sides
        s.sum = corner(V[0], V[1], V[2]) + corner(V[1], V[2], V[0]) + corner(V[2], V[0], V[1]); s.area = s.sum - Math.PI;
        const v0 = transport(V, 0, p, q).v.clone(), v3 = transport(V, 3, p, v).v, side = Math.sign(V[0].dot(X.crossVectors(V[1], V[2]))) || 1, signed = Math.atan2(X.crossVectors(v0, v3).dot(V[0]), v0.dot(v3));
        s.turn = ((side * signed) % TWO + TWO) % TWO; if (s.turn > TWO - 1e-9) s.turn = 0;
        q.copy(s.p).multiplyScalar(R * 1.01); arrow.set(q, p.copy(q).addScaledVector(s.v, 0.62)); q.copy(V[0]).multiplyScalar(R * 1.01); ghost.set(q, p.copy(q).addScaledVector(v0, 0.62));
        for (let e = 0; e < 3; e++) for (let i = 0; i <= NE; i++) sides.put(e * NE + i, along(V[e], V[(e + 1) % 3], i / NE, p).multiplyScalar(R * 1.006)); sides.flush();
        let n = 0; for (let i = 0; i <= NT && 3 * i / NT <= s.u + 1e-9; i++) { const t = transport(V, 3 * i / NT, p, v); p.multiplyScalar(R * 1.01); trail.put(n++, p); trail.put(n++, q.copy(p).addScaledVector(t.v, 0.3)); } trail.flush(n);
        // back at the start, a pink arc from the grey arrow to the yellow one
        const done = s.u >= 3 - 1e-9; arc.obj.visible = done; if (done) { X.crossVectors(V[0], v0); for (let i = 0; i <= 24; i++) { const a = side * s.turn * i / 24; arc.put(i, p.copy(V[0]).multiplyScalar(R * 1.01).addScaledVector(v0, 0.45 * Math.cos(a)).addScaledVector(X, 0.45 * Math.sin(a))); } arc.flush(); }
        k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 450, y); };
        row('The corners add to', fmt(s.sum / DEG, 1) + '°', 142, css(C.blue)); row('More than 180° by', fmt(s.area / DEG, 1) + '°', 194, css(C.blue)); row('Area of the triangle', fmt(s.area, 3) + ' = ' + fmt(s.area / DEG, 1) + '°', 246); row('Arrow returns turned', fmt(s.turn / DEG, 1) + '°', 298, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The yellow arrow is carried along each side with no', 'turning: its angle to the side it walks stays fixed.', 'Back at the start it still disagrees with the grey', 'arrow it set out as. The turn is the area enclosed,', 'counted on a sphere of radius 1 so that it reads as', 'an angle. On a flat sheet the turn would be zero.'].forEach((t, i) => x.fillText(t, 44, 358 + 38 * i));
        x.fillStyle = '#e8eaee'; x.fillText(s.u >= 3 - 1e-9 ? 'Round trip done: the pink arc is the turn.' : 'Trip so far: ' + fmt(s.u, 1) + ' of 3 sides.', 44, 598);
      },
      reset() { load(0); },
      test(T) {
        const o = {}, cl = a => a.map(c => c.clone()), vol = (a, b, c) => a.dot(new V3().crossVectors(b, c)), solid = (a, b, c) => 2 * Math.atan2(Math.abs(vol(a, b, c)), 1 + a.dot(b) + b.dot(c) + c.dot(a));
        const same = (a, b) => Math.abs(Math.sin((a - b) / 2)) < 1e-7;
        T.step(); o.eighth_of_sphere = T.near(s.sum, 1.5 * Math.PI, 1e-9) && T.near(s.area, 4 * Math.PI / 8, 1e-9) && T.near(s.turn, Math.PI / 2, 1e-9);
        // other triangles: the turn (from composing three rotations), the area (from the corners) and the solid angle (Van Oosterom and Strackee's formula) agree
        let agree = true; const spots = [[1.2, -1, 0.3], [-1.5, -0.4, 0.2], [0.1, -0.6, 1.5], [1.5, 0.3, -0.4], [-0.3, -1.5, -0.6], [-1, 1, 0.8], [0.9, 0.9, 1], [-1.4, 0.2, -0.9], [0.3, -1.2, 1.1]];
        spots.forEach((c, i) => { const got = T.dragTo(hv[i % 3], new V3(...c)); T.step(); if (!got || !same(s.turn, s.area) || !same(s.area, solid(V[0], V[1], V[2])) || !T.near(hv[i % 3].p.length(), R + PIN, 1e-9) || V[i % 3].distanceTo(new V3(...c).normalize()) > 1e-9) agree = false; });
        o.turn_equals_area = agree && s.area > 0.3;
        // on the way round, the arrow stays a unit tangent and keeps its angle to the side it is on
        let tangent = true, fixed = true; for (let e = 0; e < 3; e++) { const ang = f => { const t = transport(V, e + f), d = transport(V, e + f + 1e-6).p.sub(transport(V, e + f - 1e-6).p).normalize(); if (Math.abs(t.v.dot(t.p)) > 1e-9 || !T.near(t.v.length(), 1, 1e-9) || !T.near(t.p.length(), 1, 1e-9)) tangent = false; return Math.acos(Math.max(-1, Math.min(1, t.v.dot(d)))); }; if (!T.near(ang(0.1), ang(0.5), 1e-6) || !T.near(ang(0.5), ang(0.9), 1e-6)) fixed = false; }
        o.arrow_stays_tangent = tangent; o.angle_to_side_is_kept = fixed;
        T.dragTo(hu, cl(V)[1].multiplyScalar(R).add(new V3(0.05, 0, 0.1)), false); const far = s.u; T.dragTo(hu, along(V[0], V[1], 0.5).multiplyScalar(2.5)); T.step();
        o.ball_stays_on_triangle = far > 0.4 && far < 0.6 && T.near(s.u, 0.5, 0.01) && T.near(hu.p.length(), R, 1e-9) && Math.abs(hu.p.dot(new V3().crossVectors(V[0], V[1]))) < 1e-9;
        T.press(0); o.go_starts = s.go && s.u < 0.05; T.step(4); const u4 = s.u; s.u = 2.96; T.step(8); const back = transport(V, 0).v;
        o.round_trip_turn = T.near(u4, 5 / 60 / 2.2, 1e-9) && !s.go && s.u === 3 && s.p.distanceTo(V[0]) < 1e-9 && same(angle(back, s.v), Math.min(s.turn, TWO - s.turn)) && arc.obj.visible;
        T.press(1); T.step(); o.small_triangle_small_turn = s.set === 1 && s.u === 0 && T.near(s.turn, s.area, 1e-9) && s.area < 0.1 && s.area > 0.01 && same(s.area, solid(V[0], V[1], V[2]));
        // a tiny triangle is nearly flat: its area on the sphere is the flat area of its three corners, and its corners add to 180°
        const [a, b, c] = [[0, 0], [1, 0], [0.3, 0.8]].map(([lon, lat]) => at(20 + lon, 30 + lat).normalize()), tiny = corner(a, b, c) + corner(b, c, a) + corner(c, a, b) - Math.PI, flat = new V3().crossVectors(b.clone().sub(a), c.clone().sub(a)).length() / 2;
        o.tiny_triangle_is_flat = Math.abs(tiny / flat - 1) < 1e-3 && tiny < 1e-3;
        T.press(1); T.step(); o.preset_back = s.set === 0 && T.near(s.turn, Math.PI / 2, 1e-9);
        return o;
      },
    };
  },
};
