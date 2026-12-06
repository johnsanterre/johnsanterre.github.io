// Conjugate gradient: on a bowl in two variables, steepest descent goes to the lowest point along the downhill
// line, turns a right angle and repeats, so it zigzags. Conjugate gradient bends its second step by a share of
// the first, and that second direction points straight at the bottom: two steps, however stretched the bowl is.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, DROP = 0.5, R = 0.1, LIM = 1.95, LMAX = 0.5, KMAX = 25, K0 = 10, NS = 60, DONE = 1e-8, RY = -2.5, START = [-1.7, 1.2], cs = Math.cos(-0.5), sn = Math.sin(-0.5);
// The bowl f = ½ pᵀA p, with curvature LMAX across the valley and LMAX / stretch along it. A is [Axx, Axy, Ayy].
export const matrix = stretch => { const a = LMAX / stretch, b = LMAX; return [a * cs * cs + b * sn * sn, (a - b) * cs * sn, a * sn * sn + b * cs * cs]; };
export const f = (x, y, A) => 0.5 * (A[0] * x * x + 2 * A[1] * x * y + A[2] * y * y);
export const mul = (A, v) => [A[0] * v[0] + A[1] * v[1], A[1] * v[0] + A[2] * v[1]], dot = (u, v) => u[0] * v[0] + u[1] * v[1];
// Steepest descent with an exact line search: along -g the height is lowest at t = g·g / g·Ag.
export function steepest(x, y, A, n = NS) { const out = [[x, y]]; for (let i = 0; i < n; i++) { const g = mul(A, [x, y]), gg = dot(g, g); if (gg < 1e-30) break; const t = gg / dot(g, mul(A, g)); x -= t * g[0]; y -= t * g[1]; out.push([x, y]); } return out; }
// Conjugate gradient: the same first step, then the new downhill direction plus β times the old direction.
export function conjugate(x, y, A) {
  const out = [[x, y]], dirs = []; let g = mul(A, [x, y]), d = [-g[0], -g[1]];
  for (let i = 0; i < 2 && dot(g, g) > 1e-30; i++) { const t = dot(g, g) / dot(d, mul(A, d)); x += t * d[0]; y += t * d[1]; out.push([x, y]); dirs.push(d); const g2 = mul(A, [x, y]), beta = dot(g2, g2) / dot(g, g); d = [-g2[0] + beta * d[0], -g2[1] + beta * d[1]]; g = g2; }
  return { out, dirs };
}
const stepsTo = (path, A) => { const i = path.findIndex(q => f(q[0], q[1], A) < DONE); return i < 0 ? Infinity : i; };
export default {
  id: 'conjugate-gradient', group: 'Optimization', title: 'Conjugate gradient', blurb: 'Two well-chosen steps reach the bottom of a bowl.',
  create(k) {
    const s = { stretch: K0, A: matrix(K0), sd: [], cg: null, nsd: 0, ncg: 0, conj: 0, hsd: [], hcg: [] }; let drawn = 0;
    const surf = k.liveSurface({ n: 36, opacity: 0.8 }), grid = k.dyn(2 * 20 * 36, 0xffffff, 0.2), lo = new THREE.Color(0x173a5e), mid = new THREE.Color(0x3aa7c4), hi = new THREE.Color(0xf0e6a0);
    const onSurface = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = f(v.x, v.y, s.A) - DROP + R; return v; };
    const start = k.handle(onSurface(new V3(START[0], START[1], 0)), C.yellow, { radius: 0.12, constrain: onSurface });
    const rail = k.rail(new V3(-1.6, RY, 0), new V3(1.6, RY, 0)), tOf = st => Math.log(st) / Math.log(KMAX), hk = k.handle(rail.at(tOf(K0)), C.white, { radius: 0.12, constrain: rail.constrain });
    k.label('round', '#e8eaee', { size: 0.6, wide: 2, px: 64, upright: true }).position.set(-1.6, RY, 0.3); k.label('stretched', '#e8eaee', { size: 0.6, wide: 2, px: 64, upright: true }).position.set(1.6, RY, 0.3);
    start.mesh.renderOrder = 2; const tsd = k.dyn(NS + 1, C.white, 0.95, true), tcg = k.dyn(3, C.pink, 1, true), dots = [k.ball(C.pink, 0.07), k.ball(C.pink, 0.07)], p = new V3();
    function reshape() {
      const A = s.A; surf.set((x, y) => f(x, y, A) - DROP, (x, y, z, c) => { const t = Math.min(1, (z + DROP) / 1.9); if (t < 0.4) c.lerpColors(lo, mid, t / 0.4); else c.lerpColors(mid, hi, (t - 0.4) / 0.6); });
      let n = 0; for (let a = 0; a <= 36; a += 4) for (let e = 0; e < 36; e++) { const u = -2 + a / 9, v0 = -2 + e / 9, v1 = v0 + 1 / 9; const zz = (a, e) => f(a, e, A) - DROP + 0.006; grid.put(n++, p.set(u, v0, zz(u, v0))); grid.put(n++, p.set(u, v1, zz(u, v1))); grid.put(n++, p.set(v0, u, zz(v0, u))); grid.put(n++, p.set(v1, u, zz(v1, u))); } grid.flush(n); drawn = s.stretch;
    }
    return {
      hint: 'Carry the yellow ball anywhere on the bowl. Slide the white ball to stretch the bowl or make it round.',
      s, start, hk, rail,
      chart: () => ({ title: 'Height at each step', xlabel: 'Step', ylabel: 'Height (log)', log: true, floor: 1e-8, ymin: 1e-8, ymax: 10, xmax: 20,
        series: [{ name: 'Steepest descent', color: '#e8eaee', ys: s.hsd, n: 21, dots: true }, { name: 'Conjugate gradient', color: css(C.pink), ys: s.hcg, dots: true }],
        lines: [{ y: DONE, color: css(C.green), name: 'The bottom' }] }),
      update() {
        const st = Math.pow(KMAX, rail.t(hk.p)); s.stretch = st < 1.05 ? 1 : st; s.A = matrix(s.stretch); if (s.stretch !== drawn) reshape(); onSurface(start.p);
        const A = s.A, z = q => f(q[0], q[1], A) - DROP + 0.02; s.sd = steepest(start.p.x, start.p.y, A); s.cg = conjugate(start.p.x, start.p.y, A);
        s.hsd = s.sd.map(q => f(q[0], q[1], A)); s.hcg = s.cg.out.map(q => f(q[0], q[1], A)); s.nsd = stepsTo(s.sd, A); s.ncg = stepsTo(s.cg.out, A);
        s.conj = s.cg.dirs.length === 2 ? dot(s.cg.dirs[0], mul(A, s.cg.dirs[1])) : 0;
        s.sd.forEach((q, i) => tsd.put(i, p.set(q[0], q[1], z(q)))); tsd.flush(s.sd.length); s.cg.out.forEach((q, i) => tcg.put(i, p.set(q[0], q[1], z(q) + 0.01))); tcg.flush(s.cg.out.length);
        dots.forEach((d, i) => { const q = s.cg.out[i + 1]; d.visible = !!q; if (q) d.position.set(q[0], q[1], z(q) + 0.05); }); k.dirty();
      },
      draw(x) {
        const row = (label, a, b, y) => { x.font = '36px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(label, 44, y); x.fillText(a, 420, y); x.fillStyle = css(C.pink); x.fillText(b, 590, y); }, cnt = n => Number.isFinite(n) ? String(n) : 'over ' + NS;
        x.font = '30px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText('Steepest', 420, 132); x.fillStyle = css(C.pink); x.fillText('Conjugate', 590, 132);
        row('Steps to the bottom', cnt(s.nsd), cnt(s.ncg), 186); row('Height after 2 steps', fmt(s.hsd[Math.min(2, s.hsd.length - 1)], 4), fmt(s.hcg[s.hcg.length - 1], 4), 240);
        x.fillStyle = '#e8eaee'; x.fillText('Stretch of the bowl', 44, 294); x.fillText(fmt(s.stretch, 1), 420, 294);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const t = s.stretch === 1 ? ['The bowl is round, so straight downhill already', 'points at the bottom. Both methods arrive in one step.']
          : s.nsd <= 1 ? ['This start lies on an axis of the bowl, where straight', 'downhill happens to point at the bottom. Move the', 'ball off the axis to see the two methods part.']
          : ['Steepest descent (white) goes to the lowest point on', 'the downhill line, and its next step is at a right', 'angle to the last, so it zigzags down the valley.', 'Conjugate gradient (pink) adds a share of its first', 'step to the second. That direction points at the', 'bottom, so a bowl in two variables takes two steps.'];
        t.forEach((l, i) => x.fillText(l, 44, 366 + 38 * i));
      },
      reset() { hk.p.copy(rail.at(tOf(K0))); s.stretch = K0; s.A = matrix(K0); onSurface(start.p.set(START[0], START[1], 0)); k.dirty(); },
      test(T) {
        const o = {}, rnd = rng(5); T.step(); o.start = T.near(s.stretch, K0, 1e-9) && s.ncg === 2 && s.nsd > 10 && Math.hypot(...s.cg.out[2]) < 1e-12 && Math.abs(s.conj) < 1e-12;
        // forty random bowls and starts: two steps reach the bottom, the two directions are conjugate, and they are not at right angles
        let two = true, conj = true, skew = 0, right = true, rate = true, line = true;
        for (let i = 0; i < 40; i++) { const st = 2 + rnd() * 23, A = matrix(st), x = rnd() * 4 - 2, y = rnd() * 4 - 2, c = conjugate(x, y, A), sd = steepest(x, y, A, 12), [d0, d1] = c.dirs;
          if (Math.hypot(...c.out[2]) > 1e-9) two = false; if (Math.abs(dot(d0, mul(A, d1))) > 1e-9 * Math.hypot(...d0) * Math.hypot(...d1)) conj = false; if (Math.abs(dot(d0, d1)) > 1e-3 * Math.hypot(...d0) * Math.hypot(...d1)) skew++;
          // steepest descent: each step is at a right angle to the one before, lands on the lowest point of its line, and obeys Kantorovich's bound
          for (let j = 1; j + 1 < sd.length && j < 6; j++) { const u = [sd[j][0] - sd[j - 1][0], sd[j][1] - sd[j - 1][1]], v = [sd[j + 1][0] - sd[j][0], sd[j + 1][1] - sd[j][1]], h = q => f(q[0], q[1], A);
            if (Math.abs(dot(u, v)) > 1e-9 * Math.hypot(...u) * Math.hypot(...v)) right = false; if (h(sd[j + 1]) > h(sd[j]) * ((st - 1) / (st + 1)) ** 2 * (1 + 1e-9)) rate = false;
            const a = sd[j - 1]; if (h([a[0] + 0.99 * u[0], a[1] + 0.99 * u[1]]) < h(sd[j]) || h([a[0] + 1.01 * u[0], a[1] + 1.01 * u[1]]) < h(sd[j])) line = false; } }
        o.two_steps_always = two; o.directions_conjugate = conj && skew > 30; o.steepest_right_angles = right; o.steepest_rate_bound = rate; o.exact_line_search = line;
        const A = matrix(7), tr = A[0] + A[2], det = A[0] * A[2] - A[1] * A[1]; o.bowl_curvatures = T.near(tr, LMAX * (1 + 1 / 7), 1e-12) && T.near(det, LMAX * LMAX / 7, 1e-12);
        o.axis_start_one_step = stepsTo(steepest(1.5 * cs, 1.5 * sn, matrix(K0)), matrix(K0)) === 1 && stepsTo(steepest(-sn, cs, matrix(K0)), matrix(K0)) === 1;
        T.dragTo(hk, rail.at(0)); T.step(); o.round_bowl_one_step = s.stretch === 1 && s.nsd === 1 && s.ncg === 1 && T.near(start.p.z, f(START[0], START[1], matrix(1)) - DROP + R, 1e-9);
        // the worst start for steepest descent is far along the valley and a little to one side: (stretch, 1) in the bowl's own axes
        T.dragTo(hk, rail.at(1)); T.dragTo(start, new V3(2 * cs - 0.08 * sn, 2 * sn + 0.08 * cs, 0)); T.step(); o.most_stretched = T.near(s.stretch, KMAX, 1e-9) && s.ncg === 2 && s.nsd > 40 && s.hsd[1] > 0.84 * s.hsd[0];
        T.dragTo(start, new V3(9, -9, 0)); T.step(); o.on_surface = T.near(start.p.x, LIM) && T.near(start.p.y, -LIM) && T.near(start.p.z, f(LIM, -LIM, s.A) - DROP + R, 1e-9) && s.ncg === 2;
        return o;
      },
    };
  },
};
