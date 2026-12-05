// Tangent plane: a ball on a surface carries the flat sheet that touches the surface there, and its two slopes.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 0.1, LIM = 1.9, START = [0.6, -0.5];
const SURF = [
  { name: 'Waves', text: 'z = 0.8 sin(1.2x) cos(1.2y)', f: (x, y) => 0.8 * Math.sin(1.2 * x) * Math.cos(1.2 * y) },
  { name: 'Saddle', text: 'z = 0.25 (x² − y²)', f: (x, y) => 0.25 * (x * x - y * y) },
  { name: 'Bowl', text: 'z = 0.2 (x² + y²) − 0.6', f: (x, y) => 0.2 * (x * x + y * y) - 0.6 },
];
export default {
  id: 'tangent-plane', group: 'Calculus', title: 'Tangent plane', blurb: 'The flat sheet that touches a surface at one point.',
  create(k) {
    const meshes = SURF.map(sf => k.surface(sf.f, { opacity: 0.8 })), s = { n: 0, fx: 0, fy: 0, z: 0 };
    const show = () => meshes.forEach((m, i) => { m.visible = m.wire.visible = i === s.n; });
    const f = (x, y) => SURF[s.n].f(x, y);
    const on = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = f(v.x, v.y) + R; return v; };
    const ball = k.handle(on(new V3(START[0], START[1], 0)), C.yellow, { radius: R, solid: true, constrain: on });
    const sheet = k.quad(C.yellow, 0.3), ax = k.arrow(C.green, { shaft: 0.03, head: 0.2, headR: 0.08 }), ay = k.arrow(C.red, { shaft: 0.03, head: 0.2, headR: 0.08 }), an = k.arrow(C.white, { shaft: 0.02, head: 0.16, headR: 0.06 });
    const p = new V3(), q = [new V3(), new V3(), new V3(), new V3()], tip = new V3(), H = 0.85, E = 1e-4; show();
    return {
      hint: 'Grab the yellow ball and carry it over the surface. The green and red arrows show the slope along x and along y.',
      buttons: [{ label: () => SURF[(s.n + 1) % SURF.length].name, act: () => { s.n = (s.n + 1) % SURF.length; show(); on(ball.p); } }],
      s, ball,
      update() {
        on(ball.p); const x = ball.p.x, y = ball.p.y; s.z = f(x, y); s.fx = (f(x + E, y) - f(x - E, y)) / (2 * E); s.fy = (f(x, y + E) - f(x, y - E)) / (2 * E);
        p.set(x, y, s.z + 0.012);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => q[i].set(x + a * H, y + b * H, p.z + a * H * s.fx + b * H * s.fy)); sheet.set(q[0], q[1], q[2], q[3]);
        ax.set(p, tip.set(x + H, y, p.z + H * s.fx)); ay.set(p, tip.set(x, y + H, p.z + H * s.fy)); an.set(p, tip.set(-s.fx, -s.fy, 1).normalize().multiplyScalar(0.7).add(p));
      },
      draw(x) {
        x.font = '34px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(SURF[s.n].text, 44, 138);
        const row = (label, text, y, col) => { x.font = '40px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 400, y); };
        row('Point (x, y)', '(' + fmt(ball.p.x) + ', ' + fmt(ball.p.y) + ')', 210, '#e8eaee'); row('Height', fmt(s.z), 268, css(C.yellow));
        row('Slope along x', fmt(s.fx), 326, css(C.green)); row('Slope along y', fmt(s.fy), 384, css(C.red));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3'; x.fillText('The yellow sheet is the tangent plane:', 44, 462);
        x.font = '30px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('z ≈ ' + fmt(s.z) + ' + ' + fmt(s.fx) + ' Δx + ' + fmt(s.fy) + ' Δy', 44, 506);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3'; x.fillText(Math.hypot(s.fx, s.fy) < 0.03 ? 'Both slopes are zero here, so the sheet lies level.' : 'Close to the ball, the sheet and the surface agree.', 44, 560);
      },
      reset() { s.n = 0; show(); on(ball.p.set(START[0], START[1], 0)); k.dirty(); },
      test(T) {
        const o = {}; T.dragTo(ball, new V3(0, 0, 3)); T.step(); o.waves_origin = T.near(s.fx, 0.96) && T.near(s.fy, 0) && T.near(ball.p.z, R);
        T.press(0); T.dragTo(ball, new V3(1, 1, 0)); T.step(); o.saddle = s.n === 1 && T.near(s.fx, 0.5) && T.near(s.fy, -0.5) && T.near(s.z, 0);
        T.dragTo(ball, new V3(0, 0, 0)); T.step(); o.level_at_saddle_point = T.near(s.fx, 0) && T.near(s.fy, 0);
        T.press(0); T.dragTo(ball, new V3(9, -1, 0)); T.step(); o.bowl_edge = s.n === 2 && T.near(ball.p.x, LIM) && T.near(s.fx, 0.4 * LIM) && T.near(s.fy, -0.4);
        o.only_one_surface = meshes.filter(m => m.visible).length === 1 && meshes[2].visible;
        return o;
      },
    };
  },
};
