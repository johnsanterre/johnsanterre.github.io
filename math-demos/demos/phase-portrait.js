// Phase portraits of the plane system x′ = Ax. The trace and the determinant of A alone decide the type, so the viewer
// picks the matrix by moving a ball on the trace-determinant chart on the back wall, and the flow on the floor follows.
import { THREE, C, css, fmt, clipLine, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, Z0 = 0.7, ZS = 0.6, SEEDS = 12, STEPS = 100, DT = 0.07, LIFE = 5, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PRESETS = [[0, 1], [0.5, -0.6], [-1.8, 0.5], [1.2, 0.2], [-0.6, 1]], zD = D => Z0 + ZS * D, XS = 0.85;
// The matrix used for trace T and determinant D is [[0, 1], [−D, T]], that is x′ = y, y′ = −D x + T y.
// flow gives e^{At} for it as [m11, m12, m21, m22]: A − (T/2) I squares to (T²/4 − D) I, which sums the series.
export function flow(T, D, t) {
  const q = T * T / 4 - D, w = Math.sqrt(Math.abs(q)), e = Math.exp(T * t / 2), c = q > 0 ? Math.cosh(w * t) : Math.cos(w * t), sn = w < 1e-9 ? t : (q > 0 ? Math.sinh(w * t) : Math.sin(w * t)) / w;
  return [e * (c - sn * T / 2), e * sn, -e * sn * D, e * (c + sn * T / 2)];
}
// The two growth rates (the eigenvalues): re ± im i when they are complex, otherwise the real pair lo ≤ hi.
export function rates(T, D) { const q = T * T / 4 - D, w = Math.sqrt(Math.abs(q)); return q < 0 ? { re: T / 2, im: w } : { lo: T / 2 - w, hi: T / 2 + w, im: 0 }; }
export function kind(T, D) {
  const q = T * T - 4 * D;
  return D < 0 ? 'Saddle' : D === 0 || q === 0 ? 'Border case' : q > 0 ? (T < 0 ? 'Stable node' : 'Unstable node') : T === 0 ? 'Centre' : T < 0 ? 'Stable spiral' : 'Unstable spiral';
}
export default {
  id: 'phase-portrait', group: 'Differential equations', title: 'Phase portraits', blurb: 'Trace and determinant choose the flow.',
  create(k) {
    k.refGrid(2);
    const s = { T: NaN, D: NaN, kind: '', preset: 4 }, v = new V3(), par = [];
    for (let i = 0; i < 40; i++) { const a = -2 + i / 10, b = a + 0.1; par.push(XS * a, 2, zD(a * a / 4), XS * b, 2, zD(b * b / 4)); }
    k.add(k.segs(par, 0xffffff, 0.9)); const W = 2 * XS; k.add(k.segs([-W, 2, Z0, W, 2, Z0, 0, 2, 0.1, 0, 2, 1.9], 0x9aa3b2, 0.7)); k.add(k.segs([-W, 2, 0.1, W, 2, 0.1, W, 2, 0.1, W, 2, 1.9, W, 2, 1.9, -W, 2, 1.9, -W, 2, 1.9, -W, 2, 0.1], 0x9aa3b2, 0.3));
    [['saddle', 0.85, 0.4], ['node', -1.36, 0.9], ['node', 1.36, 0.9], ['spiral', -0.7, 1.6], ['spiral', 0.7, 1.6], ['stable', -1, 2.12], ['centre', 0, 2.12], ['unstable', 1, 2.12]]
      .forEach(([t, x, z]) => k.label(t, '#9aa3b2', { size: 0.62, wide: 2, px: 64, upright: true }).position.set(x, 2, z));
    const onWall = p => { p.y = 2; p.x = Math.abs(p.x) < 0.06 ? 0 : clamp(p.x, -W, W); p.z = clamp(p.z, 0.1, 1.9); return p; };
    const hd = k.handle(new V3(XS * PRESETS[4][0], 2, zD(PRESETS[4][1])), C.yellow, { radius: 0.13, constrain: onWall });
    const paths = k.dyn(SEEDS * 4 * STEPS, C.blue, 0.8), lines = [k.dyn(2, C.green), k.dyn(2, C.pink)];
    const seeds = Array.from({ length: SEEDS }, (_, i) => { const a = 2 * Math.PI * i / SEEDS + 0.2, r = [0.6, 1.1, 1.6][i % 3]; return [r * Math.cos(a), r * Math.sin(a)]; });
    const dots = seeds.map((p, i) => ({ m: k.ball(C.white, 0.05), x: p[0], y: p[1], age: i * LIFE / SEEDS }));
    function redraw() {                                 // the paths through the seeds, forward and backward, and the straight paths
      let n = 0; for (const p of seeds) for (const M of [flow(s.T, s.D, DT), flow(s.T, s.D, -DT)]) {
        let x = p[0], y = p[1]; for (let j = 0; j < STEPS; j++) {
          let x1 = M[0] * x + M[1] * y, y1 = M[2] * x + M[3] * y, f = 1; for (const [a, b] of [[x, x1], [y, y1]]) if (Math.abs(b) > 2) f = Math.min(f, (2 - Math.abs(a)) / (Math.abs(b) - Math.abs(a)));
          paths.put(n++, v.set(x, y, 0.01)); paths.put(n++, v.set(x + f * (x1 - x), y + f * (y1 - y), 0.01)); if (f < 1) break; x = x1; y = y1;
        }
      }
      paths.flush(n); const r = rates(s.T, s.D);
      [r.lo, r.hi].forEach((l, i) => { const on = r.im === 0 && r.lo !== r.hi && l !== 0, e = on && clipLine(0, 0, 1, l, 2); lines[i].obj.visible = !!e; if (!e) return;
        lines[i].obj.material.color.setHex(l < 0 ? C.green : C.pink); lines[i].put(0, v.set(e[0][0], e[0][1], 0.02)); lines[i].put(1, v.set(e[1][0], e[1][1], 0.02)); lines[i].flush(); });
    }
    return {
      hint: 'Grab the yellow ball on the back wall: across is the trace, up is the determinant.',
      buttons: [{ label: () => 'Next type', act: () => { s.preset = (s.preset + 1) % PRESETS.length; hd.p.set(XS * PRESETS[s.preset][0], 2, zD(PRESETS[s.preset][1])); } }],
      s, hd, dots, lines,
      update(dt) {
        const T = hd.p.x / XS, D = (hd.p.z - Z0) / ZS; if (T !== s.T || D !== s.D) { s.T = T; s.D = D; s.kind = kind(T, D); redraw(); k.dirty(); }
        const M = flow(s.T, s.D, dt);
        for (const [i, d] of dots.entries()) { const x = M[0] * d.x + M[1] * d.y; d.y = M[2] * d.x + M[3] * d.y; d.x = x; d.age += dt;
          if (d.age > LIFE || Math.max(Math.abs(d.x), Math.abs(d.y)) > 2 || Math.hypot(d.x, d.y) < 0.04) { d.x = seeds[i][0]; d.y = seeds[i][1]; d.age = 0; } d.m.position.set(d.x, d.y, 0.03); }
      },
      draw(x) {
        const r = rates(s.T, s.D), row = (label, text, y) => { x.font = '38px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(label, 44, y); x.fillText(text, 400, y); };
        x.font = '52px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText(s.kind, 44, 162);
        row('Trace T', fmt(s.T), 230); row('Determinant D', fmt(s.D), 282); row('T² − 4D', fmt(s.T * s.T - 4 * s.D), 334);
        row('Growth rates', r.im ? fmt(r.re) + ' ± ' + fmt(r.im) + ' i' : fmt(r.lo) + ' and ' + fmt(r.hi), 386);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const turn = w => ['Above the white curve, where T² = 4D, the growth', 'rates are complex and paths circle. Their real part', 'is half the trace. It is ' + w + ' here, so each turn', 'is ' + (w === 'negative' ? 'smaller' : 'larger') + ' than the last.'];
        ({ 'Saddle': ['A negative determinant gives one growth rate of each', 'sign. Paths come in along the green line, where the', 'flow shrinks, and leave along the pink line, where', 'it grows.'],
          'Stable node': ['Both growth rates are real and negative, so every', 'path runs into the rest point without circling.', 'The green lines are the two straight paths.'],
          'Unstable node': ['Both growth rates are real and positive, so every', 'path runs away from the rest point without circling.', 'The pink lines are the two straight paths.'],
          'Stable spiral': turn('negative'), 'Unstable spiral': turn('positive'),
          'Centre': ['The trace is exactly zero, so nothing grows or', 'shrinks. Every path is a closed loop, and every loop', 'takes the same time, 2π / √determinant = ' + fmt(2 * Math.PI / Math.sqrt(s.D)) + '.'],
          'Border case': ['This matrix sits exactly on a border between', 'two types.'] })[s.kind].forEach((l, i) => x.fillText(l, 44, 452 + 38 * i));
      },
      reset() { s.preset = 4; hd.p.set(XS * PRESETS[4][0], 2, zD(PRESETS[4][1])); dots.forEach((d, i) => { d.x = seeds[i][0]; d.y = seeds[i][1]; d.age = i * LIFE / SEEDS; }); k.dirty(); },
      test(T) {
        const o = {}, mul = (M, p) => [M[0] * p[0] + M[1] * p[1], M[2] * p[0] + M[3] * p[1]], P0 = [0.7, -0.4];
        const rk = (Tr, D, t) => { const f = q => [q[1], -D * q[0] + Tr * q[1]], n = 2000, h = t / n, ax = (q, a, c) => [q[0] + c * a[0], q[1] + c * a[1]]; let q = P0;       // Runge-Kutta on the equation itself
          for (let i = 0; i < n; i++) { const a = f(q), b = f(ax(q, a, h / 2)), c = f(ax(q, b, h / 2)), d = f(ax(q, c, h)); q = [q[0] + h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]), q[1] + h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])]; } return q; };
        T.step(); let r = rates(s.T, s.D); o.starts_as_spiral = s.kind === 'Stable spiral' && T.near(s.T, -0.6) && T.near(s.D, 1) && T.near(2 * r.re, s.T) && T.near(r.re * r.re + r.im * r.im, s.D);
        o.flow_matches_runge_kutta = PRESETS.concat([[1, 0.25], [-2, 1]]).every(([a, b]) => { const p = mul(flow(a, b, 1.3), P0), q = rk(a, b, 1.3); return Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-8; });
        o.area_grows_at_the_trace = PRESETS.every(([a, b]) => { const M = flow(a, b, 0.8); return T.near(M[0] * M[3] - M[1] * M[2], Math.exp(0.8 * a), 1e-9); });
        T.dragTo(hd, new V3(0.04, 0, zD(1.5))); T.step(); let M = flow(0, s.D, 2 * Math.PI / Math.sqrt(s.D)), p = mul(flow(0, s.D, 0.9), P0);
        o.on_wall = hd.p.y === 2; o.centre = s.T === 0 && s.kind === 'Centre' && T.near(M[0], 1, 1e-9) && T.near(M[1], 0, 1e-9) && T.near(M[2], 0, 1e-9) && T.near(M[3], 1, 1e-9) && T.near(s.D * p[0] ** 2 + p[1] ** 2, s.D * 0.49 + 0.16, 1e-9);
        T.dragTo(hd, new V3(XS, 2, zD(-0.5))); T.step(); r = rates(s.T, s.D); p = mul(flow(s.T, s.D, 1), [1, r.hi]); const a = lines[1].arr;
        o.saddle = s.kind === 'Saddle' && r.lo < 0 && r.hi > 0 && T.near(r.lo + r.hi, s.T) && T.near(r.lo * r.hi, s.D) && T.near(p[0], Math.exp(r.hi), 1e-9) && T.near(p[1], r.hi * Math.exp(r.hi), 1e-9);
        o.straight_paths_drawn = lines[0].obj.visible && lines[1].obj.visible && T.near((a[4] - a[1]) / (a[3] - a[0]), r.hi, 1e-4);
        T.dragTo(hd, new V3(-1.8 * XS, 2, zD(0.5))); T.step(60); r = rates(s.T, s.D); p = mul(flow(s.T, s.D, 30), P0);
        o.stable_node = s.kind === 'Stable node' && r.hi < 0 && Math.hypot(p[0], p[1]) < 1e-3 && dots.every(d => Number.isFinite(d.x) && Math.max(Math.abs(d.x), Math.abs(d.y)) <= 2);
        T.press(0); o.next_type = s.kind === 'Centre' && s.T === 0 && T.near(s.D, 1) && !lines[0].obj.visible; T.press(0); o.then_saddle = s.kind === 'Saddle';
        T.dragTo(hd, new V3(9, 0, 9)); T.step(); o.kept_on_chart = T.near(s.T, 2, 1e-12) && hd.p.z === 1.9 && s.kind === 'Unstable spiral';
        return o;
      },
    };
  },
};
