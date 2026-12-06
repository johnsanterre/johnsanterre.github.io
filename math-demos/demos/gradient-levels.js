// Gradient and level curves: a surface with its level curves dropped onto the floor. At the ball the gradient
// arrow crosses the level curve at a right angle and points uphill. A second ball picks any direction, and the
// slope that way is the steepest slope times the cosine of the angle between them.
import { THREE, C, css, fmt, contour, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, LIM = 1.5, RAD = 0.7, P0 = [0.5, -0.6], ANG0 = 2.4, SC = 1.2, LEVELS = [0.55, 0.65, 0.75, 0.85, 0.95, 1.05, 1.15, 1.25, 1.35, 1.45], UP = new V3(0, 1, 0);
export const f = (x, y) => 1.0 + 0.45 * Math.sin(1.2 * x) * Math.cos(y) + 0.12 * y;
export const grad = (x, y) => [0.54 * Math.cos(1.2 * x) * Math.cos(y), -0.45 * Math.sin(1.2 * x) * Math.sin(y) + 0.12];
export default {
  id: 'gradient-levels', group: 'Calculus', title: 'Gradient and level curves', blurb: 'The gradient crosses level curves at a right angle.',
  create(k) {
    k.surface(f, { opacity: 0.5, every: 44 }); k.add(k.segs([-2, -2, 0, 2, -2, 0, 2, -2, 0, 2, 2, 0, 2, 2, 0, -2, 2, 0, -2, 2, 0, -2, -2, 0], 0x9aa3b2, 0.4));
    // each level curve twice: on the surface at its own height, and straight below on the floor
    const curves = LEVELS.map(c => ({ c, seg: contour((x, y) => f(x, y) - c, 2, 48) })), low = [], high = [];
    for (const { c, seg } of curves) for (let i = 0; i < seg.length; i += 2) { low.push(seg[i], seg[i + 1], 0.004); high.push(seg[i], seg[i + 1], c + 0.012); }
    k.add(k.segs(low, 0x7fd6ea, 0.95)); k.add(k.segs(high, 0xffffff, 0.5));
    const rod = (color, r) => { const m = k.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color }))), d = new V3();
      m.set = (a, b) => { d.copy(b).sub(a); const L = d.length(); m.visible = L > 1e-6; if (m.visible) { m.position.copy(a); m.quaternion.setFromUnitVectors(UP, d.divideScalar(L)); m.scale.set(1, L, 1); } }; return m; };
    const s = { gx: 0, gy: 0, mag: 0, ang: ANG0, rel: 0, slope: 0 };
    const hp = k.handle(new V3(P0[0], P0[1], 0), C.yellow, { radius: 0.13, constrain: v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = 0; return v; } });
    const hd = k.handle(new V3(), C.blue, { radius: 0.11, constrain: v => { const dx = v.x - hp.p.x, dy = v.y - hp.p.y, L = Math.hypot(dx, dy) || 1; return v.set(hp.p.x + RAD * dx / L, hp.p.y + RAD * dy / L, 0); } });
    const ag = k.arrow(C.pink, { shaft: 0.03, head: 0.2, headR: 0.08 }), au = k.arrow(C.blue, { shaft: 0.025, head: 0.18, headR: 0.07 }), level = rod(0xffffff, 0.014), up = rod(C.blue, 0.02), steep = rod(C.pink, 0.02);
    const ball = k.ball(C.yellow, 0.07), post = k.dyn(2, C.yellow, 0.7), p = new V3(), q = new V3(), top = new V3();
    return {
      hint: 'Carry the yellow ball over the floor. Swing the blue ball round it to choose a direction.',
      buttons: [],
      s, hp, hd,
      update() {
        const x = hp.p.x, y = hp.p.y; if (hd.held) s.ang = Math.atan2(hd.p.y - y, hd.p.x - x); const ux = Math.cos(s.ang), uy = Math.sin(s.ang); hd.p.set(x + RAD * ux, y + RAD * uy, 0);
        [s.gx, s.gy] = grad(x, y); s.mag = Math.hypot(s.gx, s.gy); s.slope = s.gx * ux + s.gy * uy; s.rel = s.mag > 1e-9 ? Math.acos(Math.max(-1, Math.min(1, s.slope / s.mag))) * 180 / Math.PI : 0;
        const flat = s.mag < 1e-6, nx = flat ? 0 : s.gx / s.mag, ny = flat ? 0 : s.gy / s.mag; p.set(x, y, 0.01); top.set(x, y, f(x, y));
        ag.visible = !flat; ag.set(p, q.set(x + SC * s.gx, y + SC * s.gy, 0.01)); au.set(p, q.set(hd.p.x, hd.p.y, 0.01));
        level.set(q.set(x + 0.6 * ny, y - 0.6 * nx, 0.01), p.set(x - 0.6 * ny, y + 0.6 * nx, 0.01)); level.visible = !flat;
        ball.position.copy(top); post.put(0, p.set(x, y, 0)); post.put(1, top); post.flush();
        up.set(top, q.set(x + RAD * ux, y + RAD * uy, top.z + RAD * s.slope)); steep.set(top, q.set(x + RAD * nx, y + RAD * ny, top.z + RAD * s.mag)); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 480, y); };
        row('Gradient', '(' + fmt(s.gx) + ', ' + fmt(s.gy) + ')', 152, css(C.pink)); row('Steepest slope', fmt(s.mag, 3), 206, css(C.pink));
        row('Angle from the gradient', fmt(s.rel, 1) + '°', 260); row('Slope the blue way', fmt(s.slope, 3), 314, css(C.blue));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const case_ = s.mag < 0.02 ? ['The gradient is zero here: a top, a bottom or a pass.', 'Every direction has slope zero.']
          : s.rel < 4 ? ['Blue points along the gradient, the steepest way up.', 'No other direction climbs faster.']
          : Math.abs(s.rel - 90) < 4 ? ['Blue runs along the level curve (the white line), so', 'the height does not change that way: slope zero.']
          : s.rel > 176 ? ['Blue points against the gradient, the steepest way', 'down.']
          : ['The slope in any direction is the steepest slope', 'times the cosine of the angle from the gradient:', fmt(s.mag, 3) + ' × cos ' + fmt(s.rel, 1) + '° = ' + fmt(s.slope, 3) + '.'];
        ['Each curve on the floor joins points of one height.', 'The pink gradient crosses them at a right angle', 'and points uphill.'].forEach((l, i) => x.fillText(l, 44, 386 + 38 * i)); case_.forEach((l, i) => x.fillText(l, 44, 514 + 38 * i));
      },
      reset() { hp.p.set(P0[0], P0[1], 0); s.ang = ANG0; k.dirty(); },
      test(T) {
        const o = {}, e = 1e-5, g = (x, y) => 1.0 + 0.45 * Math.sin(1.2 * x) * Math.cos(y) + 0.12 * y, [x0, y0] = P0, dir = (x, y, a) => (g(x + e * Math.cos(a), y + e * Math.sin(a)) - g(x - e * Math.cos(a), y - e * Math.sin(a))) / (2 * e);
        T.step(); o.gradient = T.near(s.gx, dir(x0, y0, 0), 1e-7) && T.near(s.gy, dir(x0, y0, Math.PI / 2), 1e-7); o.slope_that_way = T.near(s.slope, dir(x0, y0, ANG0), 1e-7);
        let best = -9, bestA = 0; for (let i = 0; i < 3600; i++) { const d = dir(x0, y0, i * Math.PI / 1800); if (d > best) { best = d; bestA = i * Math.PI / 1800; } }
        o.gradient_is_steepest = T.near(best, s.mag, 1e-5) && T.near(bestA, Math.atan2(s.gy, s.gx), 0.002) && s.gx > 0 && s.gy > 0;
        T.dragTo(hd, new V3(x0 + 5 * s.gx, y0 + 5 * s.gy, 1)); T.step(); o.along_gradient = T.near(s.slope, s.mag, 1e-9) && s.rel < 0.01 && T.near(hd.p.distanceTo(hp.p), RAD, 1e-9) && T.near(hd.p.z, 0);
        T.dragTo(hd, new V3(x0 - s.gy, y0 + s.gx, 0)); T.step(); o.level_direction_is_flat = T.near(s.slope, 0, 1e-9) && T.near(s.rel, 90, 1e-6) && Math.abs(g(x0 - 0.01 * s.gy / s.mag, y0 + 0.01 * s.gx / s.mag) - g(x0, y0)) < 1e-4;
        T.dragTo(hd, new V3(x0 + 1, y0 - 2, 0)); T.step(); o.cosine_rule = T.near(s.slope, s.mag * Math.cos(s.rel * Math.PI / 180), 1e-9) && T.near(s.slope, (s.gx - 2 * s.gy) / Math.sqrt(5), 1e-9) && T.near(s.slope, dir(x0, y0, Math.atan2(-2, 1)), 1e-7);
        const off = hd.p.clone().sub(hp.p); T.dragTo(hp, new V3(-1, 0.8, 2)); T.step(); o.direction_ball_follows = hd.p.clone().sub(hp.p).distanceTo(off) < 1e-9 && T.near(hp.p.z, 0) && T.near(s.gx, dir(-1, 0.8, 0), 1e-7) && T.near(ball.position.z, g(-1, 0.8), 1e-9);
        o.level_curves_at_their_heights = curves.every(({ c, seg }) => { if (!seg.length) return false; for (let i = 0; i < seg.length; i += 2) if (Math.abs(g(seg[i], seg[i + 1]) - c) > 0.01) return false; return true; });
        T.dragTo(hp, new V3(9, -9, 0)); T.step(); o.kept_on_floor = T.near(hp.p.x, LIM) && T.near(hp.p.y, -LIM);
        return o;
      },
    };
  },
};
