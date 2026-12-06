// The map z squared doubles every angle from 0, so each half plane is spread over the whole plane. The white ball
// raises the power from 1 to 2: the upper half (blue) opens like a fan and rises, the lower half (green) opens and sinks.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 1.4, H = 0.65, Z0 = [0.9, 0.6], DEG = 180 / Math.PI, M = 20;
// z to the power p, with the angle of z measured from the positive real axis between -180 and 180 degrees.
export function pw(x, y, p) { const r = Math.pow(Math.hypot(x, y), p), a = p * Math.atan2(y, x); return [r * Math.cos(a), r * Math.sin(a)]; }
// A square grid on the upper half of the disc of radius R, as pairs of points: seven upright lines, three level lines, the rim and the real axis.
const GRID = (() => { const g = [], line = f => { for (let i = 0; i < M; i++) g.push(f(i / M), f((i + 1) / M)); };
  for (let a = -1.2; a < 1.21; a += 0.4) { const t = Math.sqrt(R * R - a * a); line(u => [a, t * u]); }
  for (let b = 0.4; b < 1.21; b += 0.4) { const t = Math.sqrt(R * R - b * b); line(u => [t * (2 * u - 1), b]); }
  line(u => [R * Math.cos(Math.PI * u), R * Math.sin(Math.PI * u)]); line(u => [R * (2 * u - 1), 0]); return g; })();
const cx = (a, b) => fmt(a) + (b < 0 ? ' − ' : ' + ') + fmt(Math.abs(b)) + 'i', sgn = n => (n < 0 ? '−' : '') + Math.abs(n) + '°';
export default {
  id: 'squaring-map', group: 'Complex numbers', title: 'The map z squared', blurb: 'Squaring doubles angles and covers the plane twice.',
  create(k) {
    k.refGrid(2);
    const disc = v => { v.z = 0; const r = Math.hypot(v.x, v.y); if (r > R) { v.x *= R / r; v.y *= R / r; } return v; };
    const hz = k.handle(new V3(Z0[0], Z0[1], 0), C.yellow, { radius: 0.12, constrain: disc });
    const rail = k.rail(new V3(-1, -2.4, 0), new V3(1, -2.4, 0)), hp = k.handle(rail.at(1), C.white, { radius: 0.12, constrain: rail.constrain });
    k.label('z', '#e8eaee', { size: 0.6 }).position.set(-1.25, -2.4, 0); k.label('z²', '#e8eaee', { size: 0.6 }).position.set(1.3, -2.4, 0);
    const up = k.param(48, 4, C.blue, { opacity: 0.2 }), lo = k.param(48, 4, C.green, { opacity: 0.2 }); up.wire.visible = lo.wire.visible = false;
    const gu = k.dyn(GRID.length, C.blue), gl = k.dyn(GRID.length, C.green), img = k.ball(C.pink, 0.085), twin = k.ball(C.yellow, 0.05), timg = k.ball(C.pink, 0.05), link = k.dyn(2, 0xffffff, 0.7);
    const arcZ = k.dyn(33, C.yellow, 1, true), arcI = k.dyn(33, C.pink, 1, true), s = { p: 2, built: -1, z: [0, 0], w: [0, 0], w2: [0, 0], th: 0 }, v = new V3();
    const lift = (x, y) => (y >= 0 ? 1 : -1) * H * (s.p - 1);   // the upper half's sheet rises and the lower half's sinks
    return {
      hint: 'Grab the yellow ball z and move it on the floor. Slide the white ball to open the fans from z to z².',
      buttons: [],
      s, hz, hp, rail,
      update() {
        s.p = 1 + rail.t(hp.p); s.z = [hz.p.x, hz.p.y]; s.th = Math.atan2(s.z[1], s.z[0]); s.w = pw(s.z[0], s.z[1], s.p); s.w2 = pw(-s.z[0], -s.z[1], s.p);
        if (s.built !== s.p) {
          s.built = s.p; const h = H * (s.p - 1);
          GRID.forEach((g, i) => { const q = pw(g[0], g[1], s.p); gu.put(i, v.set(q[0], q[1], h)); gl.put(i, v.set(q[0], -q[1], -h)); }); gu.flush(); gl.flush();
          up.set((a, b, out) => { const q = pw(R * b * Math.cos(Math.PI * a), R * b * Math.sin(Math.PI * a), s.p); return out.set(q[0], q[1], h - 0.004); });
          lo.set((a, b, out) => { const q = pw(R * b * Math.cos(Math.PI * a), R * b * Math.sin(Math.PI * a), s.p); return out.set(q[0], -q[1], -h + 0.004); });
        }
        const hi = lift(s.z[0], s.z[1]); img.position.set(s.w[0], s.w[1], hi); twin.position.set(-s.z[0], -s.z[1], 0); timg.position.set(s.w2[0], s.w2[1], -hi);
        link.put(0, img.position); link.put(1, timg.position); link.flush();
        for (let i = 0; i <= 32; i++) { const a = s.th * i / 32; arcZ.put(i, v.set(0.4 * Math.cos(a), 0.4 * Math.sin(a), 0.01)); arcI.put(i, v.set(0.4 * Math.cos(s.p * a), 0.4 * Math.sin(s.p * a), hi + 0.01)); } arcZ.flush(); arcI.flush(); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 330, y); };
        const sq = Math.abs(s.p - 2) < 1e-6, flat = Math.abs(s.p - 1) < 1e-6, name = sq ? 'z²' : 'z to the ' + fmt(s.p), A = Math.round(s.th * DEG);
        row('Power', fmt(s.p), 150); row('z', cx(s.z[0], s.z[1]), 204, css(C.yellow)); row('Angle of z', sgn(A), 258, css(C.yellow));
        row(name, cx(s.w[0], s.w[1]), 312, css(C.pink)); row('Its angle', fmt(s.p) + ' × ' + sgn(A) + ' = ' + sgn(Math.round(s.p * A)), 366, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const half = s.z[1] >= 0 ? 'upper' : 'lower', other = s.z[1] >= 0 ? 'lower' : 'upper';
        (sq ? ['Squaring doubles every angle measured from 0. So the', 'upper half plane (blue) is spread over the whole plane,', 'and so is the lower half (green): two full sheets.', 'The small yellow ball is −z, in the ' + other + ' half. Its square', 'sits on the other sheet at the very same number.', 'Every number but 0 is the square of exactly two numbers.']
          : flat ? ['At power 1 nothing has moved: this is the plane itself,', 'blue for the upper half and green for the lower half.', 'Slide the white ball toward z² and watch each half', 'open like a fan.']
            : ['Each angle from 0 is multiplied by ' + fmt(s.p) + ', so each half', 'plane has opened into a fan of ' + Math.round(180 * s.p) + '°. The blue fan is', 'drawn rising and the green one sinking, to keep them', 'apart. At z² both fans close into full sheets.']).forEach((l, i) => x.fillText(l, 44, 424 + 36 * i));
      },
      reset() { hz.p.set(Z0[0], Z0[1], 0); hp.p.copy(rail.at(1)); k.dirty(); },
      test(T) {
        const o = {}; T.step(); const [a, b] = Z0;
        o.square_by_x_and_y = T.near(s.p, 2, 1e-12) && T.near(img.position.x, a * a - b * b, 1e-9) && T.near(img.position.y, 2 * a * b, 1e-9) && T.near(img.position.z, H, 1e-9);
        o.angle_doubles = T.near(Math.atan2(s.w[1], s.w[0]), 2 * Math.atan2(b, a), 1e-9) && T.near(Math.hypot(...s.w), a * a + b * b, 1e-9);
        o.minus_z_has_the_same_square = T.near(timg.position.x, img.position.x, 1e-9) && T.near(timg.position.y, img.position.y, 1e-9) && T.near(timg.position.z, -H, 1e-9) && T.near(twin.position.x, -a, 1e-9);
        // every target has one square root in each half plane: found here by the half-angle formula, then squared by the demo's map
        let covers = true; for (let i = 0; i < 24; i++) { const ph = 0.13 + 2 * Math.PI * i / 24, t = [1.7 * Math.cos(ph), 1.7 * Math.sin(ph)], m = Math.hypot(...t); let rx = Math.sqrt((m + t[0]) / 2), ry = Math.sign(t[1]) * Math.sqrt((m - t[0]) / 2); if (ry < 0) { rx = -rx; ry = -ry; }
          const q1 = pw(rx, ry, 2), q2 = pw(-rx, -ry, 2); if (!(ry > 0 && Math.hypot(rx, ry) < R && T.near(q1[0], t[0], 1e-9) && T.near(q1[1], t[1], 1e-9) && T.near(q2[0], t[0], 1e-9) && T.near(q2[1], t[1], 1e-9))) covers = false; }
        o.each_half_covers_the_plane = covers;
        // the upright grid line x = 0.4 lands on the parabola u = 0.16 - v²/0.64
        let par = true, n = 0; GRID.forEach((g, i) => { if (Math.abs(g[0] - 0.4) < 1e-9 && g[1] > 0 && i < 7 * 2 * M) { n++; const u = gu.arr[3 * i], w = gu.arr[3 * i + 1]; if (!T.near(u, 0.16 - w * w / 0.64, 1e-5)) par = false; } }); o.lines_become_parabolas = par && n >= 2 * M - 1;
        T.dragTo(hz, new V3(-0.5, -0.8, 0.6)); T.step(); o.lower_half_sinks = T.near(img.position.x, 0.25 - 0.64, 1e-9) && T.near(img.position.y, 0.8, 1e-9) && T.near(img.position.z, -H, 1e-9) && T.near(hz.p.z, 0);
        T.dragTo(hp, new V3(0, -2.4, 0)); T.step(); const hr = Math.hypot(0.5, 0.8) ** 1.5, ha = 1.5 * Math.atan2(-0.8, -0.5); o.half_way = T.near(s.p, 1.5, 1e-9) && T.near(s.w[0], hr * Math.cos(ha), 1e-9) && T.near(s.w[1], hr * Math.sin(ha), 1e-9) && T.near(img.position.z, -H / 2, 1e-9);
        T.dragTo(hp, new V3(-5, -2, 1)); T.step(); o.power_one_is_the_plane = T.near(s.p, 1, 1e-12) && T.near(img.position.x, -0.5, 1e-9) && T.near(img.position.y, -0.8, 1e-9) && T.near(img.position.z, 0, 1e-9) && Math.abs(gu.arr[2]) < 1e-9;
        T.dragTo(hz, new V3(3, 4, 0)); T.step(); o.kept_in_the_disc = T.near(Math.hypot(hz.p.x, hz.p.y), R, 1e-9);
        return o;
      },
    };
  },
};
