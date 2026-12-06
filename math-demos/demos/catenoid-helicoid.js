// Catenoid to helicoid: one family of surfaces bends a spiral ramp (the helicoid) into the soap film between two
// rings (the catenoid). The bending never stretches the sheet, so a curve drawn on it keeps its length, and every
// stage is a minimal surface: its two principal curvatures are equal and opposite.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, SC = 0.62, UM = Math.PI, VM = 1.2, NU = 72, NV = 20, NC = 120, Q0 = [-0.9, -0.7], Q1 = [1.0, 0.7], HALF = Math.PI / 2;
const clamp = (v, m) => Math.max(-m, Math.min(m, v));
// The family: th = 0 is the helicoid and th = π/2 the catenoid. u runs round (−π to π) and v runs across (−VM to VM).
export function point(u, v, th, out = new V3()) {
  const c = Math.cos(th), s = Math.sin(th), ch = Math.cosh(v), sh = Math.sinh(v);
  return out.set(c * sh * Math.sin(u) + s * ch * Math.cos(u), -c * sh * Math.cos(u) + s * ch * Math.sin(u), c * u + s * v).multiplyScalar(SC);
}
// The two principal curvatures at a point of one stage, from the first and second fundamental forms taken by differences.
export function curvatures(u, v, th) {
  const e = 1e-3, P = (a, b) => point(u + a * e, v + b * e, th), p0 = P(0, 0), xu = P(1, 0).sub(P(-1, 0)).divideScalar(2 * e), xv = P(0, 1).sub(P(0, -1)).divideScalar(2 * e), n = new V3().crossVectors(xu, xv).normalize();
  const xuu = P(1, 0).add(P(-1, 0)).addScaledVector(p0, -2).divideScalar(e * e), xvv = P(0, 1).add(P(0, -1)).addScaledVector(p0, -2).divideScalar(e * e), xuv = P(1, 1).sub(P(1, -1)).sub(P(-1, 1)).add(P(-1, -1)).divideScalar(4 * e * e);
  const E = xu.dot(xu), F = xu.dot(xv), G = xv.dot(xv), L = xuu.dot(n), Mm = xuv.dot(n), N = xvv.dot(n), D = E * G - F * F, H = (E * N - 2 * F * Mm + G * L) / (2 * D), K = (L * N - Mm * Mm) / D, r = Math.sqrt(Math.max(0, H * H - K));
  return { k1: H + r, k2: H - r, H, K };
}
// The length of the curve that is a straight line in (u, v) from a to b, measured along the surface at stage th.
export function curveLength(a, b, th, n = NC) { let L = 0; const p = point(a[0], a[1], th), q = new V3(); for (let i = 1; i <= n; i++) { point(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, th, q); L += p.distanceTo(q); p.copy(q); } return L; }
export default {
  id: 'catenoid-helicoid', group: 'Curves and surfaces', title: 'Catenoid to helicoid', blurb: 'Bend a spiral ramp into a soap film without stretching.',
  create(k) {
    k.refGrid(2);
    const s = { th: -1, u: Q1[0], v: Q1[1], len: 0, k1: 0, k2: 0, H: 0, play: false, dir: 1, drawn: '' }, p = new V3(), q = new V3();
    const rail = k.rail(new V3(-1.2, -1.95, 0), new V3(1.2, -1.95, 0)), sheet = k.param(NU, NV, C.teal, { opacity: 0.55, everyU: 6, everyV: 5, wire: 0.35 }), line = k.dyn(NC + 1, C.yellow, 1, true), foot = k.ball(C.yellow, 0.06);
    // The yellow ball stays on the sheet: the nearest point of a coarse grid in (u, v), then of two finer grids round it.
    const onSheet = x => { let bu = 0, bv = 0, bd = Infinity, su = UM, sv = VM, cu = 0, cv = 0; for (let pass = 0; pass < 3; pass++) { const n = pass ? 6 : 24, m = pass ? 6 : 10; for (let i = -n; i <= n; i++) for (let j = -m; j <= m; j++) { const u = clamp(cu + su * i / n, UM), v = clamp(cv + sv * j / m, VM), d = point(u, v, s.th, p).distanceToSquared(x); if (d < bd) { bd = d; bu = u; bv = v; } } cu = bu; cv = bv; su = pass ? su / 6 : UM / 24; sv = pass ? sv / 6 : VM / 10; } s.u = bu; s.v = bv; return point(bu, bv, s.th, x); };
    const hr = k.handle(rail.at(0.5), C.pink, { radius: 0.12, constrain: rail.constrain }), hy = k.handle(new V3(), C.yellow, { radius: 0.1, solid: true, constrain: onSheet });
    k.label('helicoid', '#9aa3b2', { size: 0.5, wide: 3, upright: true }).position.set(-1.2, -1.95, -0.25); k.label('catenoid', '#9aa3b2', { size: 0.5, wide: 3, upright: true }).position.set(1.2, -1.95, -0.25);
    return {
      hint: 'Slide the pink ball to bend the sheet. Move the yellow ball to draw another curve on it.',
      buttons: [{ label: () => s.play ? 'Stop' : 'Bend', act: () => { s.play = !s.play; } }],
      s, hr, hy, rail,
      update(dt) {
        if (hr.held) s.play = false;
        if (s.play) { let t = rail.t(hr.p) + s.dir * dt / 4; if (t >= 1) { t = 1; s.dir = -1; } if (t <= 0) { t = 0; s.dir = 1; } hr.p.copy(rail.at(t)); }
        const t = rail.t(hr.p), th = (t < 0.02 ? 0 : t > 0.98 ? 1 : t) * HALF, key = th + '|' + s.u + '|' + s.v;
        if (th !== s.th) { s.th = th; sheet.set((a, b, out) => point(UM * (2 * a - 1), VM * (2 * b - 1), th, out)); }
        if (!hy.held) point(s.u, s.v, th, hy.p);
        if (key !== s.drawn) { s.drawn = key; for (let i = 0; i <= NC; i++) line.put(i, point(Q0[0] + (s.u - Q0[0]) * i / NC, Q0[1] + (s.v - Q0[1]) * i / NC, th, p)); line.flush(); point(Q0[0], Q0[1], th, foot.position);
          s.len = curveLength(Q0, [s.u, s.v], th); const c = curvatures(s.u, s.v, th); s.k1 = c.k1; s.k2 = c.k2; s.H = c.H; k.dirty(); }
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee', X = 440) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, X, y); };
        row('Stage of the bend', fmt(s.th / HALF * 90, 0) + '°', 142, css(C.pink)); row('Yellow curve length', fmt(s.len, 3), 194, css(C.yellow)); row('Curvatures at the ball', fmt(s.k1) + ' and ' + fmt(s.k2), 246); row('Their mean', fmt(s.H, 3), 298);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The bend never stretches the sheet: every grid cell', 'keeps its size and its right angles, and the yellow', 'curve keeps its length from one end to the other.', 'At each point the sheet curves up one way exactly as', 'much as it curves down the other, so the mean is 0.', 'Soap films have that property; it is called minimal.'].forEach((t, i) => x.fillText(t, 44, 356 + 38 * i));
        x.fillStyle = '#e8eaee'; x.fillText(s.th === 0 ? 'This end is the helicoid, a spiral ramp.' : s.th === HALF ? 'This end is the catenoid, the film between two rings.' : 'Part-way, it is still a minimal surface.', 44, 596);
      },
      reset() { s.play = false; s.dir = 1; s.u = Q1[0]; s.v = Q1[1]; hr.p.copy(rail.at(0.5)); k.dirty(); },
      test(T) {
        const o = {}, e = 1e-3, spots = [[0.4, 0.3], [-2.1, 1.0], [2.6, -0.8], [0, 0]], stages = [0, 0.4, HALF / 2, 1.1, HALF];
        // from differences of the points alone: the grid's stretch is cosh v at every stage (no stretching), and x_uu + x_vv = 0 (minimal)
        let iso = true, harm = true; for (const th of stages) for (const [u, v] of spots) { const P = (a, b) => point(u + a * e, v + b * e, th), xu = P(1, 0).sub(P(-1, 0)).divideScalar(2 * e), xv = P(0, 1).sub(P(0, -1)).divideScalar(2 * e), E = SC * SC * Math.cosh(v) ** 2;
          if (!T.near(xu.dot(xu), E, 1e-5) || !T.near(xv.dot(xv), E, 1e-5) || !T.near(xu.dot(xv), 0, 1e-5)) iso = false; if (P(1, 0).add(P(-1, 0)).add(P(0, 1)).add(P(0, -1)).addScaledVector(P(0, 0), -4).length() / (e * e) > 1e-4) harm = false; }
        o.no_stretching = iso; o.minimal_at_every_stage = harm;
        T.step(); const len = s.len, speed = t => SC * Math.cosh(Q0[1] + (Q1[1] - Q0[1]) * t) * Math.hypot(Q1[0] - Q0[0], Q1[1] - Q0[1]); let I = speed(0) + speed(1); for (let i = 1; i < 200; i++) I += (i % 2 ? 4 : 2) * speed(i / 200);
        o.length_by_formula = T.near(len, I / 600, 1e-3) && T.near(s.th, HALF / 2, 1e-9);
        o.curvatures_equal_and_opposite = T.near(s.k1, 1 / (SC * Math.cosh(s.v) ** 2), 1e-4) && T.near(s.k2, -s.k1, 1e-4) && Math.abs(s.H) < 1e-5;
        T.dragTo(hr, rail.at(0)); T.step(); const l0 = s.len; let ramp = s.th === 0; for (const [u, v] of spots) { const a = point(u, v, 0), z = a.z / SC; if (Math.abs(a.x * Math.cos(z) + a.y * Math.sin(z)) > 1e-9) ramp = false; }
        T.dragTo(hr, rail.at(1)); T.step(); const l1 = s.len; let film = s.th === HALF; for (const [u, v] of spots) { const a = point(u, v, HALF); if (!T.near(Math.hypot(a.x, a.y), SC * Math.cosh(a.z / SC), 1e-9)) film = false; }
        o.ends_are_helicoid_and_catenoid = ramp && film; o.curve_keeps_its_length = T.near(l0, len, 2e-4) && T.near(l1, len, 2e-4) && Math.abs(s.H) < 1e-5;
        const target = new V3(-0.9, 0.5, -0.4); T.dragTo(hy, target); T.step(); let closer = false; for (let i = 0; i <= 200; i++) for (let j = 0; j <= 60; j++) if (point(UM * (i / 100 - 1), VM * (j / 30 - 1), s.th).distanceTo(target) < hy.p.distanceTo(target) - 0.01) closer = true;
        o.ball_stays_on_sheet = hy.p.distanceTo(point(s.u, s.v, s.th)) < 1e-12 && !closer && T.near(s.k1 * s.k2, -1 / (SC * Math.cosh(s.v) ** 2) ** 2, 1e-4);
        const u1 = s.u, v1 = s.v; T.dragTo(hr, rail.at(0.3)); T.step(); o.ball_rides_the_bend = s.u === u1 && s.v === v1 && hy.p.distanceTo(point(u1, v1, 0.3 * HALF)) < 1e-12;
        T.press(0); T.step(12); const t1 = rail.t(hr.p); hr.p.copy(rail.at(0.99)); T.step(6); o.bend_button = s.play && T.near(t1, 0.3 + 13 / 240, 1e-9) && s.dir === -1 && rail.t(hr.p) < 1 && s.th === HALF; T.press(0); o.stop_button = !s.play;
        return o;
      },
    };
  },
};
