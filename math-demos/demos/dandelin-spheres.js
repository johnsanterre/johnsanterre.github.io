// Dandelin spheres: two spheres inside a cone, each touching the cone along a circle and the cutting plane at one
// point. The two points are the foci of the ellipse. From a point P of the ellipse, the line to a focus and the
// line along the cone to that sphere's circle are tangents to one sphere, so they are equal, and the sum of the
// two distances to the foci is the fixed distance between the circles.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, DEG = Math.PI / 180, AL = 20 * DEG, M = Math.tan(AL), SA = Math.sin(AL), CA = Math.cos(AL), ZA = 2, D = 1.6, WMAX = 3.95, RT = 1.6, BMAX = 40 * DEG, WX = Math.cos(110 * DEG), WY = Math.sin(110 * DEG), N = 97;
// The maths lives in a frame turned 110° about the axis, so that the plane rises away from the viewer. Depth w is
// measured down the axis from the tip of the cone, where the cone's radius is M w.
const world = (x, y, z, out) => out.set(x * WX - y * WY, x * WY + y * WX, z), along = v => v.x * WX + v.y * WY, across = v => v.y * WX - v.x * WY;
const onCone = (w, phi, out) => world(M * w * Math.cos(phi), M * w * Math.sin(phi), ZA - w, out);
// The plane crosses the axis at depth D with tilt beta. Depth of the cut on the cone line at angle phi:
export const cutW = (beta, phi) => D * Math.cos(beta) / (Math.cos(beta) + M * Math.sin(beta) * Math.cos(phi));
// The two spheres: centre at depth c on the axis, radius c sin(half-angle), touching the cone at depth c cos²(half-angle).
export const spheres = beta => [1, -1].map(sg => { const c = D * Math.cos(beta) / (Math.cos(beta) + sg * SA); return { c, r: c * SA, ring: c * CA * CA, sg }; });
export default {
  id: 'dandelin-spheres', group: 'Geometry', title: 'Dandelin spheres', blurb: 'Two spheres in a cone find the foci of the cut.',
  create(k) {
    const s = { beta: 25 * DEG, phi: 200 * DEG, pf: [0, 0], pq: [0, 0], gap: 0 }, v = new V3(), q = [0, 1, 2, 3].map(() => new V3()), COL = [C.blue, C.green];
    k.param(48, 6, C.teal, { opacity: 0.13, everyU: 6, everyV: 6, wire: 0.14 }).set((u, t, out) => onCone(WMAX * t, 2 * Math.PI * u, out));
    const tiltAt = (b, out) => world(-RT * Math.cos(b), 0, ZA - D - RT * Math.sin(b), out), arc = [];
    for (let i = 0; i < 16; i++) for (const j of [i, i + 1]) arc.push(...tiltAt(j * BMAX / 16, v).toArray()); k.add(k.segs(arc, 0xffffff, 0.35));
    const hp = k.handle(onCone(cutW(s.beta, s.phi), s.phi, new V3()), C.yellow, { radius: 0.11, constrain: p => { s.phi = Math.atan2(across(p), along(p)); return onCone(cutW(s.beta, s.phi), s.phi, p); } });
    const ht = k.handle(tiltAt(s.beta, new V3()), C.white, { radius: 0.12, constrain: p => { let b = Math.atan2(ZA - D - p.z, -along(p)); if (b < -Math.PI / 2) b = BMAX; b = Math.max(0, Math.min(BMAX, b)); if (b < 1.5 * DEG) b = 0; return tiltAt(b, p); } });
    const geo = new THREE.SphereGeometry(1, 32, 20), ball = COL.map(c => k.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: 0.42, depthWrite: false }))));
    const ring = COL.map(c => k.dyn(49, c, 1, true)), line = COL.map(c => k.dyn(4, c)), F = COL.map(c => k.ball(c, 0.055)), Q = COL.map(c => k.ball(c, 0.045)), plane = k.quad(C.grey, 0.14), cut = k.dyn(N, C.pink, 1, true), gen = k.dyn(2, 0xffffff, 0.35);
    const lf = ['F₁', 'F₂'].map((t, i) => k.label(t, css(COL[i]), { size: 0.7 })), lp = k.label('P', css(C.yellow), { size: 0.7 });
    return {
      hint: 'Slide the yellow point P round the pink ellipse. The white ball tilts the plane.',
      buttons: [], s, hp, ht, F, Q, cut,
      update() {
        const be = s.beta = Math.max(0, Math.atan2(ZA - D - ht.p.z, -along(ht.p))), cb = Math.cos(be), sb = Math.sin(be), wp = cutW(be, s.phi); if (!hp.held) onCone(wp, s.phi, hp.p);
        for (let i = 0; i < N; i++) { const f = 2 * Math.PI * i / (N - 1); cut.put(i, onCone(cutW(be, f), f, v)); } cut.flush();
        spheres(be).forEach((sp, i) => {
          ball[i].position.set(0, 0, ZA - sp.c); ball[i].scale.setScalar(sp.r); for (let j = 0; j < 49; j++) ring[i].put(j, onCone(sp.ring, 2 * Math.PI * j / 48, v)); ring[i].flush();
          world(sp.sg * sp.r * sb, 0, ZA - sp.c - sp.sg * sp.r * cb, F[i].position); onCone(sp.ring, s.phi, Q[i].position);      // where the sphere touches the plane, and its circle on P's cone line
          s.pf[i] = hp.p.distanceTo(F[i].position); s.pq[i] = hp.p.distanceTo(Q[i].position); [hp.p, F[i].position, hp.p, Q[i].position].forEach((p, j) => line[i].put(j, p)); line[i].flush();
          lf[i].position.copy(F[i].position).add(v.set(i ? 0.3 : -0.3, 0, 0.12));
        });
        s.gap = Q[0].position.distanceTo(Q[1].position); gen.put(0, v.set(0, 0, ZA)); gen.put(1, onCone(WMAX, s.phi, v)); gen.flush();
        [[-1.75, -1.2], [1.4, -1.2], [1.4, 1.2], [-1.75, 1.2]].forEach(([u, y], i) => world(u * cb, y, ZA - D + u * sb, q[i])); plane.set(q[0], q[1], q[2], q[3]);
        lp.position.copy(hp.p).add(v.set(0, -0.3, 0.22)); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 600, y); }, b = css(C.blue), g = css(C.green);
        row('P to the focus F₁', fmt(s.pf[0], 3), 146, b); row('P to the blue ring', fmt(s.pq[0], 3), 192, b); row('P to the focus F₂', fmt(s.pf[1], 3), 250, g); row('P to the green ring', fmt(s.pq[1], 3), 296, g);
        row('Sum of distances to the foci', fmt(s.pf[0] + s.pf[1], 3), 354, css(C.pink)); row('Ring to ring along the cone', fmt(s.gap, 3), 400, '#e8eaee');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.beta === 0 ? ['The plane is level: both spheres touch it at its', 'centre, the two foci are one point and the cut is a', 'circle. Tilt the plane and the foci move apart.']
          : ['Each sphere touches the plane at one point, a focus.', 'From P, the line to a focus and the line along the', 'cone to that sphere\'s ring both just touch the sphere,', 'so they are equal. The sum is the ring-to-ring', 'distance, which is the same for every P.']).forEach((l, i) => x.fillText(l, 44, 458 + 38 * i));
      },
      reset() { s.phi = 200 * DEG; tiltAt(25 * DEG, ht.p); onCone(cutW(25 * DEG, s.phi), s.phi, hp.p); k.dirty(); },
      test(T) {
        const o = {}, tip = new V3(0, 0, ZA), pt = i => new V3(cut.arr[3 * i], cut.arr[3 * i + 1], cut.arr[3 * i + 2]);
        // Independent: the plane is rebuilt from three drawn points of the cut, and each sphere must be exactly its own
        // radius away from that plane and from the cone line through P.
        const touching = () => { const p0 = pt(0), n = pt(30).sub(p0).cross(pt(60).sub(p0)).normalize(), u = hp.p.clone().sub(tip).normalize(); return spheres(s.beta).every(sp => { const c = new V3(0, 0, ZA - sp.c); return T.near(Math.abs(c.clone().sub(p0).dot(n)), sp.r, 1e-5) && T.near(c.clone().sub(tip).cross(u).length(), sp.r, 1e-9); }); };
        // Independent: the touch points are the foci if every drawn point of the cut has the same sum of distances to them,
        // equal to the length of the cut from end to end (its major axis).
        const foci = () => { const major = pt(0).distanceTo(pt((N - 1) / 2)); let ok = true; for (let i = 0; i < N; i++) if (!T.near(pt(i).distanceTo(F[0].position) + pt(i).distanceTo(F[1].position), major, 1e-5)) ok = false; return ok; };
        const equal = () => T.near(s.pf[0], s.pq[0], 1e-9) && T.near(s.pf[1], s.pq[1], 1e-9) && T.near(s.pf[0] + s.pf[1], s.gap, 1e-9);
        T.step(); o.spheres_touch_plane_and_cone = T.near(s.beta, 25 * DEG, 1e-9) && touching(); o.touch_points_are_the_foci = foci() && F[0].position.distanceTo(F[1].position) > 0.3;
        o.tangents_are_equal = equal() && s.pf[0] > 0.1 && Math.abs(s.pf[0] - s.pf[1]) > 0.01;
        const gap0 = s.gap; let all = true; for (const p of [[2, 0, 0], [-1, 2, 1], [0.3, -2, -1], [-2, -1, 0.5]]) { T.dragTo(hp, new V3(...p)); T.step(); if (!equal() || !T.near(s.gap, gap0, 1e-9) || !touching()) all = false; }
        o.sum_is_the_same_for_every_p = all; const w = ZA - hp.p.z; o.p_stays_on_cone_and_cut = T.near(Math.hypot(hp.p.x, hp.p.y), M * w, 1e-9) && T.near(w, cutW(s.beta, s.phi), 1e-9);
        T.dragTo(ht, tiltAt(60 * DEG, new V3()).add(world(0, 0.5, 0, v))); T.step(); o.tilt_limit = T.near(s.beta, BMAX, 1e-9) && touching() && foci() && equal() && T.near(s.gap, (spheres(BMAX)[1].c - spheres(BMAX)[0].c) * CA, 1e-9) && ZA - spheres(BMAX)[1].c - spheres(BMAX)[1].r > -2;
        T.dragTo(ht, tiltAt(0.5 * DEG, new V3())); T.step(); let round = true; for (let i = 0; i < N; i++) if (!T.near(Math.hypot(pt(i).x, pt(i).y), M * D, 1e-5)) round = false;
        o.level_cut_is_a_circle = s.beta === 0 && round && F[0].position.distanceTo(F[1].position) < 1e-9 && F[0].position.distanceTo(new V3(0, 0, ZA - D)) < 1e-9 && equal();
        return o;
      },
    };
  },
};
