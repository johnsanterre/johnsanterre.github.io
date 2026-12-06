// Newton and gradient steps from one start. On a stretched bowl the gradient steps zigzag across the valley, while a
// Newton step divides the slope by the curvature and lands on the bottom at once. On a bumpy surface Newton heads
// for the nearest place where the slope is zero, and that can be a saddle or a hilltop.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 0.1, LIM = 1.95, DROP = 0.5, NG = 20, NN = 12, cs = Math.cos(-0.6), sn = Math.sin(-0.6), A = 0.0144, B = 0.36, W = 2, Q = 0.375, STARTS = [[-1.9, 0.4], [0.35, -0.1]];
// Each surface gives its height, its slope [fx, fy] and its curvature [fxx, fxy, fyy], with the step size gradient descent uses on it.
export const SURF = [
  { name: 'Stretched bowl', eta: 4.7,
    f: (x, y) => { const u = x * cs + y * sn, v = -x * sn + y * cs; return 0.5 * (A * u * u + B * v * v); },
    grad: (x, y) => { const u = x * cs + y * sn, v = -x * sn + y * cs; return [A * u * cs - B * v * sn, A * u * sn + B * v * cs]; },
    hess: () => [A * cs * cs + B * sn * sn, (A - B) * cs * sn, A * sn * sn + B * cs * cs] },
  { name: 'Bumpy surface', eta: 0.5,
    f: (x, y) => 0.2 * (x * x + y * y) + Q * Math.cos(W * x) * Math.cos(W * y) + 0.15,
    grad: (x, y) => [0.4 * x - Q * W * Math.sin(W * x) * Math.cos(W * y), 0.4 * y - Q * W * Math.cos(W * x) * Math.sin(W * y)],
    hess: (x, y) => { const cc = Q * W * W * Math.cos(W * x) * Math.cos(W * y); return [0.4 - cc, Q * W * W * Math.sin(W * x) * Math.sin(W * y), 0.4 - cc]; } },
];
export function gradPath(S, x, y, n = NG) { const out = [[x, y]]; for (let i = 0; i < n; i++) { const [gx, gy] = S.grad(x, y); x -= S.eta * gx; y -= S.eta * gy; out.push([x, y]); } return out; }
// Newton's step solves (curvature) (step) = -(slope). It stops at a flat spot, or when it leaves the picture.
export function newtonPath(S, x, y, n = NN) {
  const out = [[x, y]];
  for (let i = 0; i < n; i++) { const [gx, gy] = S.grad(x, y), [a, b, d] = S.hess(x, y), D = a * d - b * b; if (Math.hypot(gx, gy) < 1e-10 || Math.abs(D) < 1e-12) break; x -= (d * gx - b * gy) / D; y -= (a * gy - b * gx) / D; out.push([x, y]); if (Math.max(Math.abs(x), Math.abs(y)) > 2) break; }
  return out;
}
// What kind of place Newton ended at, read from the curvature there.
export function ending(S, p) { if (Math.max(Math.abs(p[0]), Math.abs(p[1])) > 2) return 'outside'; if (Math.hypot(...S.grad(p[0], p[1])) > 1e-6) return 'wandering'; const [a, b, d] = S.hess(p[0], p[1]), D = a * d - b * b; return D < 0 ? 'saddle' : a > 0 ? 'valley' : 'hilltop'; }
export default {
  id: 'newton-vs-gradient', group: 'Optimization', title: 'Newton and gradient steps', blurb: 'Newton uses the curvature, for better and for worse.',
  create(k) {
    const s = { i: 0, gp: [], np: [], end: 'valley', hg: [], hn: [] }, S = () => SURF[s.i];   // everything is drawn DROP lower, so the viewer looks down into it
    const meshes = SURF.map(u => k.surface((x, y) => u.f(x, y) - DROP, { n: 44, opacity: 0.85 })), show = () => meshes.forEach((m, i) => { m.visible = m.wire.visible = i === s.i; });
    const onSurface = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = S().f(v.x, v.y) - DROP + R; return v; };
    const start = k.handle(onSurface(new V3(STARTS[0][0], STARTS[0][1], 0)), C.yellow, { radius: 0.12, constrain: onSurface });
    start.mesh.renderOrder = 2; const tg = k.dyn(NG + 1, C.white, 0.9, true), tn = k.dyn(NN + 2, C.pink, 1, true), eg = k.ball(C.white, 0.07), dots = Array.from({ length: NN + 1 }, () => k.ball(C.pink, 0.06)), p = new V3();
    show();
    return {
      hint: 'Carry the yellow ball anywhere. White is twenty gradient steps from there; pink is Newton’s steps.',
      buttons: [{ label: () => SURF[1 - s.i].name, act: () => { s.i = 1 - s.i; show(); onSurface(start.p.set(STARTS[s.i][0], STARTS[s.i][1], 0)); } }],
      s, start,
      chart: () => ({ title: 'Height at each step', xlabel: 'Step', ylabel: s.i ? 'Height' : 'Height (log)', log: s.i === 0, floor: 1e-6, ymin: s.i ? 0 : 1e-6, ymax: s.i ? 2 : 10, xmax: NG,
        series: [{ name: 'Gradient steps', color: '#e8eaee', ys: s.hg }, { name: 'Newton steps', color: css(C.pink), ys: s.hn, dots: true }] }),
      update() {
        const u = S(), z = q => u.f(q[0], q[1]) - DROP + 0.02; onSurface(start.p); s.gp = gradPath(u, start.p.x, start.p.y); s.np = newtonPath(u, start.p.x, start.p.y);
        s.hg = s.gp.map(q => u.f(q[0], q[1])); s.hn = s.np.map(q => u.f(q[0], q[1])); s.end = ending(u, s.np[s.np.length - 1]);
        s.gp.forEach((q, i) => tg.put(i, p.set(q[0], q[1], z(q)))); tg.flush(NG + 1); const ge = s.gp[NG]; eg.position.set(ge[0], ge[1], z(ge) + 0.05);
        // Newton's path, cut off at the edge of the picture if its last jump leaves it
        let n = 0; for (const q of s.np) { if (Math.max(Math.abs(q[0]), Math.abs(q[1])) > 2) { const a = s.np[n - 1], t = Math.min(...[0, 1].map(c => q[c] === a[c] ? 1 : ((q[c] > a[c] ? 2 : -2) - a[c]) / (q[c] - a[c]))); p.set(a[0] + t * (q[0] - a[0]), a[1] + t * (q[1] - a[1]), 0); p.z = z([p.x, p.y]); tn.put(n, p); break; } tn.put(n, p.set(q[0], q[1], z(q))); dots[n].position.set(q[0], q[1], z(q) + 0.04); n++; }
        tn.flush(Math.min(n + 1, s.np.length)); dots.forEach((d, i) => { d.visible = i > 0 && i < n; }); k.dirty();
      },
      draw(x) {
        const u = S(), g = s.gp[NG], nw = s.np[s.np.length - 1], out = s.end === 'outside';
        const row = (label, a, b, y) => { x.font = '36px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(label, 44, y); x.fillText(a, 400, y); x.fillStyle = css(C.pink); x.fillText(b, 570, y); };
        x.font = '30px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText('Gradient', 400, 132); x.fillStyle = css(C.pink); x.fillText('Newton', 570, 132);
        row('Steps', String(NG), String(s.np.length - 1), 186); row('Height at the end', fmt(u.f(g[0], g[1]), 4), out ? 'off' : fmt(u.f(nw[0], nw[1]), 4), 240); row('Slope at the end', fmt(Math.hypot(...u.grad(g[0], g[1])), 4), out ? 'off' : fmt(Math.hypot(...u.grad(nw[0], nw[1])), 4), 294);
        x.font = '28px ' + SANS; x.fillStyle = s.end === 'valley' ? '#c3c9d3' : css(C.pink);
        const t = s.i === 0 ? ['The valley is ' + Math.round(B / A) + ' times steeper across than along.', 'A gradient step is the slope times a fixed size, so it', 'overshoots across the valley and creeps along it.', 'Newton divides the slope by the curvature in each', 'direction. On a bowl that single step is exact.']
          : s.end === 'valley' ? ['Newton ended in a valley. Near the bottom of a', 'valley the surface is almost a bowl, so Newton', 'closes in far faster than the gradient steps do.']
          : s.end === 'saddle' ? ['Newton ended on a saddle: a pass between two hills.', 'The slope is zero there, and that is all Newton looks', 'for. It does not check that the place is a valley.']
          : s.end === 'hilltop' ? ['Newton climbed to a hilltop. Where the surface', 'curves downward its step points uphill, toward the', 'nearest place with zero slope. Gradient steps always', 'go downhill, so they still reached a valley.']
          : s.end === 'outside' ? ['Newton jumped out of the picture. Where the', 'curvature is close to zero, dividing by it makes', 'the step enormous.'] : ['Newton is still wandering after ' + NN + ' steps:', 'far from any flat spot its jumps are erratic.'];
        t.forEach((l, i) => x.fillText(l, 44, 372 + 38 * i));
      },
      reset() { s.i = 0; show(); onSurface(start.p.set(STARTS[0][0], STARTS[0][1], 0)); k.dirty(); },
      test(T) {
        const o = {}, h = 1e-5, bowl = SURF[0], bump = SURF[1], last = a => a[a.length - 1]; T.step();
        o.newton_one_step_on_bowl = s.np.length === 2 && Math.hypot(...last(s.np)) < 1e-12 && s.end === 'valley' && [[1.7, -0.3], [-0.2, 1.9], [0.01, 0.02]].every(q => { const n = newtonPath(bowl, q[0], q[1]); return n.length === 2 && Math.hypot(...n[1]) < 1e-12; });
        // across the valley the gradient steps change side every time, and after twenty they are still not at the bottom
        const across = s.gp.map(q => -q[0] * sn + q[1] * cs); o.gradient_zigzags = across.slice(0, 12).every((v, i) => i === 0 || v * across[i - 1] < 0) && s.hg.every((v, i) => i === 0 || v < s.hg[i - 1]) && s.hg[NG] > 1e-6 && s.hn[1] < 1e-20;
        // the slopes and curvatures in the code against differences of the heights
        o.derivatives = SURF.every(u => [[0.3, -0.4], [1.1, 0.7], [-1.6, 1.2]].every(([x, y]) => { const g = u.grad(x, y), H = u.hess(x, y), gx1 = u.grad(x + h, y), gx0 = u.grad(x - h, y), gy1 = u.grad(x, y + h), gy0 = u.grad(x, y - h);
          return T.near(g[0], (u.f(x + h, y) - u.f(x - h, y)) / (2 * h), 1e-7) && T.near(g[1], (u.f(x, y + h) - u.f(x, y - h)) / (2 * h), 1e-7) && T.near(H[0], (gx1[0] - gx0[0]) / (2 * h), 1e-6) && T.near(H[1], (gy1[0] - gy0[0]) / (2 * h), 1e-6) && T.near(H[2], (gy1[1] - gy0[1]) / (2 * h), 1e-6); }));
        T.press(0); o.button = s.i === 1 && T.near(start.p.z, bump.f(STARTS[1][0], STARTS[1][1]) - DROP + R, 1e-9) && s.end === 'hilltop';
        // the kind of ending, checked by looking at the heights all round the end point
        const ring = q => { let up = 0, down = 0; for (let a = 0; a < 16; a++) { const d = bump.f(q[0] + 0.02 * Math.cos(a * Math.PI / 8), q[1] + 0.02 * Math.sin(a * Math.PI / 8)) - bump.f(q[0], q[1]); if (d > 0) up++; else down++; } return [up, down]; };
        T.dragTo(start, new V3(0.2, 0.1, 0)); T.step(); let e = last(s.np), rr = ring(e); o.newton_climbs_a_hill = s.end === 'hilltop' && rr[0] === 0 && rr[1] === 16 && bump.f(e[0], e[1]) > s.hn[0] + 0.02 && s.hg[NG] < s.hg[0] - 0.3 && ending(bump, s.gp[NG]) === 'valley';
        T.dragTo(start, new V3(0.75, 0.6, 0)); T.step(); e = last(s.np); rr = ring(e); o.newton_stops_on_a_saddle = s.end === 'saddle' && rr[0] > 0 && rr[1] > 0 && Math.hypot(...bump.grad(e[0], e[1])) < 1e-9;
        T.dragTo(start, new V3(1.3, -0.2, 0)); T.step(); e = last(s.np); rr = ring(e); o.newton_finds_a_valley = s.end === 'valley' && rr[1] === 0 && Math.hypot(e[0] - s.gp[NG][0], e[1] - s.gp[NG][1]) < 1e-6 && s.np.length < 8;
        T.dragTo(start, new V3(-1.5, 1.2, 0)); T.step(); o.newton_leaves_the_picture = s.end === 'outside' && s.np.length === 2 && Math.abs(last(s.np)[0]) > 2;
        o.on_surface = T.dragTo(start, new V3(-9, 9, 4)) && T.near(start.p.x, -LIM) && T.near(start.p.y, LIM) && T.near(start.p.z, bump.f(-LIM, LIM) - DROP + R, 1e-9);
        return o;
      },
    };
  },
};
