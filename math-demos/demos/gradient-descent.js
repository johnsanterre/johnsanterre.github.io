// Gradient descent: a ball on a surface with two valleys. The viewer sets it down, and it steps downhill.
import { THREE, C, css, fmt, niceCeil, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 0.11, LIM = 1.95, START = [-1.6, -1.5], ETAS = [0.05, 0.2, 0.55], MAXSTEPS = 120, STEP_S = 0.09;
const bumps = (x, y) => [0.9 * Math.exp(-((x - 0.9) ** 2 + (y + 0.5) ** 2) / 0.5), 0.65 * Math.exp(-((x + 1.0) ** 2 + (y - 0.8) ** 2) / 0.4)];
export const f = (x, y) => { const [a, b] = bumps(x, y); return 0.22 * (x * x + y * y) - a - b; };
export const grad = (x, y) => { const [a, b] = bumps(x, y); return [0.44 * x + a * 2 * (x - 0.9) / 0.5 + b * 2 * (x + 1.0) / 0.4, 0.44 * y + a * 2 * (y + 0.5) / 0.5 + b * 2 * (y - 0.8) / 0.4]; };
// The two levels the curve can flatten at: the floor of each valley, found by many small steps from near it.
const settle = (x, y) => { for (let i = 0; i < 600; i++) { const [gx, gy] = grad(x, y); x -= 0.05 * gx; y -= 0.05 * gy; } return f(x, y); };
export const DEEP = settle(0.8, -0.44), SHALLOW = settle(-0.88, 0.7);
export default {
  id: 'gradient-descent', group: 'ML: training', title: 'Gradient descent', blurb: 'Set the ball down and watch it step downhill.',
  create(k) {
    const N = 44, pos = [], col = [], idx = [], lo = new THREE.Color(0x173a5e), mid = new THREE.Color(0x3aa7c4), hi = new THREE.Color(0xf0e6a0), c = new THREE.Color();
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const x = -2 + 4 * i / N, y = -2 + 4 * j / N, z = f(x, y), t = Math.min(1, (z + 0.69) / 2.0);
      pos.push(x, y, z); if (t < 0.4) c.lerpColors(lo, mid, t / 0.4); else c.lerpColors(mid, hi, (t - 0.4) / 0.6); col.push(c.r, c.g, c.b);
      if (i < N && j < N) { const a = j * (N + 1) + i; idx.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const surf = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })); surf.frustumCulled = false; k.add(surf);
    const wire = []; for (let a = 0; a <= N; a += 4) for (let b = 0; b < N; b++) {
      const u = -2 + 4 * a / N, v0 = -2 + 4 * b / N, v1 = -2 + 4 * (b + 1) / N;
      wire.push(u, v0, f(u, v0) + 0.006, u, v1, f(u, v1) + 0.006, v0, u, f(v0, u) + 0.006, v1, u, f(v1, u) + 0.006);
    }
    k.add(k.segs(wire, 0xffffff, 0.22));
    const onSurface = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = f(v.x, v.y) + R; return v; };
    const s = { rolling: false, stopped: false, steps: 0, eta: 1, bouncing: false };
    let hist = [f(START[0], START[1])], prev = [];     // heights of this run, one per step, and of the run before it
    const ball = k.handle(onSurface(new V3(START[0], START[1], 0)), C.yellow, { radius: R, solid: true, constrain: onSurface, onRelease: () => roll() });
    const arrow = k.arrow(C.pink, { shaft: 0.03, head: 0.2, headR: 0.08 });
    const tpos = new Float32Array((MAXSTEPS + 2) * 6), tgeo = new THREE.BufferGeometry(); tgeo.setAttribute('position', new THREE.BufferAttribute(tpos, 3)); tgeo.setDrawRange(0, 0);
    const trail = new THREE.LineSegments(tgeo, new THREE.LineBasicMaterial({ color: C.yellow })); trail.frustumCulled = false; k.add(trail);
    const from = new V3(), to = new V3(), drop = new V3(), tip = new V3(); let phase = 0;
    function roll() { if (hist.length > 1) prev = hist; hist = [f(ball.p.x, ball.p.y)]; drop.copy(ball.p); s.rolling = true; s.stopped = false; s.bouncing = false; s.steps = 0; phase = 1; from.copy(ball.p); to.copy(ball.p); tgeo.setDrawRange(0, 0); k.dirty(); }
    function next() {
      const [gx, gy] = grad(to.x, to.y);
      if (Math.hypot(gx, gy) < 0.01) { s.rolling = false; s.stopped = true; k.dirty(); return; }
      if (s.steps >= MAXSTEPS) { s.rolling = false; s.stopped = true; s.bouncing = true; k.dirty(); return; }
      from.copy(to); to.set(to.x - ETAS[s.eta] * gx, to.y - ETAS[s.eta] * gy, 0); onSurface(to);
      tpos.set([from.x, from.y, from.z - R + 0.02, to.x, to.y, to.z - R + 0.02], s.steps * 6); tgeo.attributes.position.needsUpdate = true; s.steps++; hist.push(f(to.x, to.y)); tgeo.setDrawRange(0, s.steps * 2); phase = 0; k.dirty();
    }
    return {
      hint: 'Grab the yellow ball, carry it anywhere on the surface and let go. The pink arrow points straight downhill.',
      buttons: [{ label: () => 'Step ' + ETAS[s.eta].toFixed(2), act: () => { s.eta = (s.eta + 1) % ETAS.length; } }, { label: () => 'Roll again', act: () => { ball.p.copy(drop); roll(); } }],
      s, ball,
      chart: () => { const top = niceCeil(Math.max(0.5, ...hist, ...prev)); return { title: 'Height at each step', xlabel: 'Step', ylabel: 'Height (the loss)', ymin: -1, ymax: top, yn: top === 1 ? 4 : 3, xmax: Math.max(20, hist.length - 1, prev.length - 1),
        series: [{ name: 'Run before', color: '#9aa3b2', ys: prev, faint: true }, { name: 'This run', color: css(C.yellow), ys: hist }],
        lines: [{ y: DEEP, color: css(C.blue), name: 'Deep valley' }, { y: SHALLOW, color: css(C.green), name: 'Shallow valley' }] }; },
      update(dt) {
        if (ball.held) { s.rolling = false; s.stopped = false; tgeo.setDrawRange(0, 0); if (hist.length > 1) prev = hist; hist = [f(ball.p.x, ball.p.y)]; }
        if (s.rolling) { phase += dt / STEP_S; while (phase >= 1 && s.rolling) next(); if (s.rolling) { ball.p.lerpVectors(from, to, Math.min(1, phase)); onSurface(ball.p); } else ball.p.copy(to); }
        const [gx, gy] = grad(ball.p.x, ball.p.y), g = Math.hypot(gx, gy);
        tip.set(-gx, -gy, -(gx * gx + gy * gy)); if (g > 1e-4) tip.normalize().multiplyScalar(Math.min(1.1, 0.2 + 0.5 * g)).add(ball.p); else tip.copy(ball.p);
        arrow.visible = g > 0.012; arrow.set(ball.p, tip);
      },
      draw(x, W) {
        const [gx, gy] = grad(ball.p.x, ball.p.y), g = Math.hypot(gx, gy);
        const row = (label, text, y, colr = '#e8eaee') => { x.font = '40px ' + SERIF; x.fillStyle = colr; x.fillText(label, 44, y); x.fillText(text, 400, y); };
        row('Height', fmt(f(ball.p.x, ball.p.y)), 160); row('Slope', fmt(g), 222, css(C.pink)); row('Step size', ETAS[s.eta].toFixed(2), 284); row('Steps taken', String(s.steps), 346, css(C.yellow));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const msg = ball.held ? ['Let go, and the ball steps downhill.', 'Each step is the step size times the slope.']
          : s.rolling ? ['Each step moves against the slope.', 'Its length is the step size times the slope.']
          : s.bouncing ? ['Still bouncing after ' + MAXSTEPS + ' steps.', 'The step is too large for this narrow valley.']
          : s.stopped ? ['Stopped in a valley after ' + s.steps + ' steps.', 'Another start can end in the other valley.']
          : ['The surface has two valleys of different depth.', 'Where the ball ends depends on where it starts.'];
        x.fillText(msg[0], 44, 440); x.fillText(msg[1], 44, 478);
      },
      reset() { s.rolling = false; s.stopped = false; s.bouncing = false; s.steps = 0; s.eta = 1; tgeo.setDrawRange(0, 0); onSurface(ball.p.set(START[0], START[1], 0)); drop.copy(ball.p); hist = [f(START[0], START[1])]; prev = []; k.dirty(); },
      test(T) {
        const o = {}, at = (x, y) => Math.hypot(ball.p.x - x, ball.p.y - y) < 0.05;
        T.dragTo(ball, new V3(1.5, 0.5, 2.5), false); o.on_surface = T.near(ball.p.z, f(1.5, 0.5) + R) && !s.rolling;
        T.release(); o.rolls = s.rolling; T.step(200); o.deep_valley = s.stopped && !s.bouncing && at(0.80, -0.44) && s.steps === 8;
        o.curve_falls = hist.length === 9 && hist.every((v, i) => i === 0 || v <= hist[i - 1]) && T.near(hist[8], DEEP, 0.01) && T.near(hist[0], f(1.5, 0.5), 1e-9);
        T.dragTo(ball, new V3(-1.6, 1.4, 0)); T.step(200); o.other_valley = s.stopped && at(-0.88, 0.70) && T.near(hist[hist.length - 1], SHALLOW, 0.01) && prev.length === 9 && SHALLOW > DEEP;
        T.press(0); o.big_step = ETAS[s.eta] === 0.55; T.dragTo(ball, new V3(1.5, 0.5, 0)); T.step(800); o.bounces = s.stopped && s.bouncing && s.steps === MAXSTEPS; o.curve_bounces = hist.length === MAXSTEPS + 1 && hist.some((v, i) => i > 0 && v > hist[i - 1] + 0.01);
        T.press(1); o.roll_again = s.rolling && Math.abs(ball.p.x - 1.5) < 0.4 && s.steps <= 2; T.dragTo(ball, new V3(9, 9, 0), false); o.kept_on_surface = T.near(ball.p.x, LIM) && T.near(ball.p.y, LIM); T.release();
        return o;
      },
    };
  },
};
