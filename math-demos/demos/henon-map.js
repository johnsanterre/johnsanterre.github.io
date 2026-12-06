// The Hénon map (x, y) → (1 − a x² + y, b x). A small round cloud of points is the bottom floor of a tower. Each press
// of Step applies the rule to every point and sets the result on the next floor up, so the tower shows the cloud being
// stretched, bent and folded until it traces the attractor. Colour runs across the first cloud to show which part went where.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, A = 1.4, B = 0.3, N = 1500, FLOORS = 9, SX = 1.4, SY = 2.6, Z0 = -1.8, DZ = 0.45, RB = 0.1, LIMX = 0.9, LIMY = 0.1, FX = 1.9, FY = 1.15;
export const henon = (x, y) => [1 - A * x * x + y, B * x];
export default {
  id: 'henon-map', group: 'Dynamics', title: 'Hénon map', blurb: 'Step by step, a round cloud becomes the attractor.',
  create(k) {
    const r = rng(3), du = [], dv = []; while (du.length < N) { const a = 2 * r() - 1, b = 2 * r() - 1; if (a * a + b * b <= 1) { du.push(a); dv.push(b); } }
    const pos = new Float32Array(FLOORS * N * 3), col = new Float32Array(FLOORS * N * 3), c0 = new THREE.Color(C.blue), c1 = new THREE.Color(C.pink), cc = new THREE.Color();
    for (let i = 0; i < N; i++) { cc.lerpColors(c0, c1, (du[i] + 1) / 2); for (let f = 0; f < FLOORS; f++) col.set([cc.r, cc.g, cc.b], (f * N + i) * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const cloud = k.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true }))); cloud.frustumCulled = false;
    const frames = [], box = (x, y, z) => frames.push(-x, -y, z, x, -y, z, x, -y, z, x, y, z, x, y, z, -x, y, z, -x, y, z, -x, -y, z);
    for (let f = 0; f < FLOORS; f++) { box(FX, FY, Z0 + DZ * f); k.label(String(f), '#9aa3b2', { size: 0.42, upright: true }).position.set(-FX - 0.16, -FY, Z0 + DZ * f - 0.05); }
    k.add(k.segs(frames, 0x9aa3b2, 0.22)); frames.length = 0; box(SX * LIMX, SY * LIMY, Z0); k.add(k.segs(frames, C.yellow, 0.6));
    const cx = new Float64Array(N), cy = new Float64Array(N), px = new Float64Array(N), py = new Float64Array(N), x0 = new Float64Array(N), y0 = new Float64Array(N);
    const s = { steps: 0, anim: 1, width: 2 * RB, hx: NaN, hy: NaN };
    const keep = v => { v.x = Math.max(-SX * LIMX, Math.min(SX * LIMX, v.x)); v.y = Math.max(-SY * LIMY, Math.min(SY * LIMY, v.y)); v.z = Z0; return v; };
    const h = k.handle(new V3(0, 0, Z0), C.yellow, { radius: 0.13, constrain: keep });
    // floor f at stage t: every point part of the way from its old place on the floor below to its new place
    const lay = (f, t) => { for (let i = 0, j = f * N * 3; i < N; i++, j += 3) { pos[j] = SX * (px[i] + (cx[i] - px[i]) * t); pos[j + 1] = SY * (py[i] + (cy[i] - py[i]) * t); pos[j + 2] = Z0 + DZ * (f - 1 + t); } geo.attributes.position.needsUpdate = true; };
    const span = () => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < N; i++) { lo = Math.min(lo, cx[i]); hi = Math.max(hi, cx[i]); } return hi - lo; };
    function seed() { s.hx = h.p.x; s.hy = h.p.y; for (let i = 0; i < N; i++) { x0[i] = px[i] = cx[i] = h.p.x / SX + RB * du[i]; y0[i] = py[i] = cy[i] = h.p.y / SY + RB * dv[i]; } s.steps = 0; s.anim = 1; s.width = span(); lay(0, 1); geo.setDrawRange(0, N); k.dirty(); }
    function step() {
      if (s.anim < 1) { s.anim = 1; lay(s.steps, 1); } if (s.steps === FLOORS - 1) { seed(); return; }
      px.set(cx); py.set(cy); for (let i = 0; i < N; i++) { cx[i] = 1 - A * px[i] * px[i] + py[i]; cy[i] = B * px[i]; }
      s.steps++; s.anim = 0; s.width = span(); geo.setDrawRange(0, (s.steps + 1) * N);
    }
    seed();
    return {
      hint: 'Press Step to apply the rule once. Grab the yellow ball to move the first cloud inside the yellow frame.',
      buttons: [{ label: () => s.steps === FLOORS - 1 ? 'Start again' : 'Step', act: step }],
      s, h, pos, x0, y0,
      update(dt) {
        if (h.p.x !== s.hx || h.p.y !== s.hy) seed();
        if (s.anim < 1) { s.anim = Math.min(1, s.anim + dt / 0.6); lay(s.steps, s.anim * s.anim * (3 - 2 * s.anim)); k.dirty(); }
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 540, y); }, n = s.steps;
        row('Steps taken', String(n), 150); row('Area, as a share of the start', '1 / ' + Math.round(B ** -n), 204, css(C.yellow)); row('Width of the cloud', fmt(s.width), 258);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (n === 0 ? ['The yellow ball carries a round cloud of ' + N + ' points.', 'Step applies (x, y) → (1 − ' + A + ' x² + y, ' + B + ' x) to every', 'point and sets the result one floor up. Blue points', 'begin on the left of the cloud and pink on the right.']
          : n < 4 ? ['One step stretches the cloud along its length, bends', 'it into an arc and squeezes it thin. Its area falls', 'to exactly ' + B + ' of what it was at every step, wherever', 'it is, while its length keeps growing.']
          : ['Stretched and folded again and again, the cloud is', 'now a set of thin folded layers: the attractor. Blue', 'and pink are mixed along it. Any first cloud inside', 'the yellow frame ends on this same shape.']).forEach((l, i) => x.fillText(l, 44, 340 + 38 * i));
      },
      reset() { h.p.set(0, 0, Z0); seed(); },
      test(T) {
        const o = {}, fx = (-(1 - B) + Math.sqrt((1 - B) ** 2 + 4 * A)) / (2 * A), im = henon(fx, B * fx);
        o.fixed_point = T.near(im[0], fx, 1e-12) && T.near(im[1], B * fx, 1e-12);
        const area = (p, q, w) => Math.abs((q[0] - p[0]) * (w[1] - p[1]) - (w[0] - p[0]) * (q[1] - p[1])) / 2, tri = [[0.3, 0.1], [0.3 + 1e-4, 0.1], [0.3, 0.1 + 1e-4]];
        o.area_shrinks_by_b = T.near(area(...tri.map(p => henon(...p))) / area(...tri), B, 1e-4);
        const back = (([x, y]) => [y / B, x - 1 + A * y * y / (B * B)])(henon(0.37, -0.12)); o.rule_can_be_undone = T.near(back[0], 0.37, 1e-12) && T.near(back[1], -0.12, 1e-12);
        let round = true; for (let i = 0; i < N; i++) round = round && Math.hypot(pos[i * 3] / SX, pos[i * 3 + 1] / SY) <= RB + 1e-6 && T.near(pos[i * 3 + 2], Z0, 1e-6); o.cloud_round_the_ball = round && s.steps === 0 && T.near(s.width, 2 * RB, 0.01);
        for (let i = 0; i < FLOORS - 1; i++) T.press(0); T.step(40); const top = (FLOORS - 1) * N * 3;
        const ref = []; { let p = [0, 0]; for (let i = 0; i < 20100; i++) { p = henon(...p); if (i >= 100) ref.push(p); } }
        let rule = true, onIt = true, lo = Infinity, hi = -Infinity;
        for (let i = 0; i < N; i++) { let p = [x0[i], y0[i]]; for (let j = 0; j < FLOORS - 1; j++) p = henon(...p); lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); rule = rule && T.near(pos[top + i * 3], SX * p[0], 1e-5) && T.near(pos[top + i * 3 + 1], SY * p[1], 1e-5) && T.near(pos[top + i * 3 + 2], Z0 + DZ * (FLOORS - 1), 1e-5);
          if (i % 15 === 0) onIt = onIt && ref.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.01); }
        o.top_floor_is_the_rule_8_times = s.steps === FLOORS - 1 && s.anim === 1 && rule; o.cloud_lies_on_the_attractor = onIt; o.stretched = T.near(s.width, hi - lo, 1e-9) && s.width > 10 * RB;
        T.press(0); o.start_again = s.steps === 0 && T.near(s.width, 2 * RB, 0.01);
        let caught = true; for (const [a, b] of [[9, 9], [-9, 9], [9, -9], [-9, -9]]) { T.dragTo(h, new V3(a, b, 3)); caught = caught && T.near(Math.abs(h.p.x), SX * LIMX) && T.near(Math.abs(h.p.y), SY * LIMY) && T.near(h.p.z, Z0);
          for (let i = 0; i < N; i++) { let p = [x0[i], y0[i]]; for (let j = 0; j < 80; j++) p = henon(...p); caught = caught && Math.abs(p[0]) < 2; } }
        o.frame_is_inside_the_basin = caught;
        T.press(0); T.dragTo(h, new V3(0.2, 0.1, 0)); o.moving_the_ball_starts_over = s.steps === 0 && T.near(x0[0] - RB * du[0], 0.2 / SX, 1e-9);
        return o;
      },
    };
  },
};
