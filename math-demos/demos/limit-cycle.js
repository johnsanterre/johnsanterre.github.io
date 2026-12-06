// The van der Pol oscillator x'' − μ (1 − x²) x' + x = 0. The floor is the plane of position x and velocity v, and height
// is time. One closed loop on the floor draws in every other path: a start inside spirals out to it, a start outside
// falls in, and both end winding up the same green tube that stands on the loop.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, H = 0.02, TMAX = 24, NS = TMAX / H, KS = 0.5, ZF = -1.8, ZT = 1.8, MU0 = 0.2, MU1 = 2, LIM = 3.6, MUSTART = 1, SA = [0.4, 0.3], SB = [3.2, 3], SNAP = 0.07;
const acc = (x, v, mu) => mu * (1 - x * x) * v - x;
export function rk4(p, mu, h = H) {
  const [x, v] = p, a1 = acc(x, v, mu), x2 = x + h / 2 * v, v2 = v + h / 2 * a1, a2 = acc(x2, v2, mu), x3 = x + h / 2 * v2, v3 = v + h / 2 * a2, a3 = acc(x3, v3, mu), x4 = x + h * v3, v4 = v + h * a3, a4 = acc(x4, v4, mu);
  p[0] = x + h / 6 * (v + 2 * v2 + 2 * v3 + v4); p[1] = v + h / 6 * (a1 + 2 * a2 + 2 * a3 + a4); return p;
}
// The closed loop: run in from (2, 0) for 60 units of time, then follow the path from one top of its swing (v falling
// through zero) to the next. Returns the points of that one turn, the time it took and the farthest x reached.
export function cycle(mu, h = H) {
  const p = [2, 0], q = [0, 0], pts = []; for (let i = 0; i < 3000; i++) rk4(p, mu, h); let t = 0, t0 = -1, amp = 0;
  for (let i = 0; i < 2000; i++) {
    q[0] = p[0]; q[1] = p[1]; rk4(p, mu, h); const hit = q[1] > 0 && p[1] <= 0, f = hit ? q[1] / (q[1] - p[1]) : 0;
    if (hit && t0 >= 0) return { pts, period: t + f * h - t0, amp }; if (hit) t0 = t + f * h; t += h; if (t0 >= 0) { pts.push([p[0], p[1]]); amp = Math.max(amp, Math.abs(p[0])); }
  }
  return { pts, period: NaN, amp };
}
// How far the point (x, v) is from the loop, measured to its nearest edge.
export function offLoop(pts, x, v) { let best = Infinity; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dv = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (v - a[1]) * dv) / (dx * dx + dv * dv || 1))); best = Math.min(best, Math.hypot(x - a[0] - u * dx, v - a[1] - u * dv)); } return best; }
export default {
  id: 'limit-cycle', group: 'Dynamics', title: 'Limit cycle', blurb: 'Starts inside and outside end on one loop.',
  create(k) {
    const L = LIM * KS; k.add(k.segs([-L, -L, ZF, L, -L, ZF, L, -L, ZF, L, L, ZF, L, L, ZF, -L, L, ZF, -L, L, ZF, -L, -L, ZF, -L, 0, ZF, L, 0, ZF, 0, -L, ZF, 0, L, ZF, 0, 0, ZF, 0, 0, ZT], 0x9aa3b2, 0.3));
    k.label('x', '#9aa3b2', { size: 0.6 }).position.set(L + 0.15, 0, ZF); k.label('v', '#9aa3b2', { size: 0.6 }).position.set(0, L + 0.15, ZF); k.label('time', '#9aa3b2', { size: 0.5, wide: 2, upright: true }).position.set(0, 0, ZT + 0.18);
    // a start stays on the floor; within SNAP of the centre it sits exactly on it, the one point a hand could never hit
    const floor = v => { v.x = Math.max(-L, Math.min(L, v.x)); v.y = Math.max(-L, Math.min(L, v.y)); v.z = ZF; if (Math.hypot(v.x, v.y) < SNAP) v.x = v.y = 0; return v; };
    const ha = k.handle(new V3(SA[0] * KS, SA[1] * KS, ZF), C.yellow, { radius: 0.12, constrain: floor }), hb = k.handle(new V3(SB[0] * KS, SB[1] * KS, ZF), C.pink, { radius: 0.12, constrain: floor });
    const rm = k.rail(new V3(-1.5, -2, ZF), new V3(1.5, -2, ZF)), hm = k.handle(rm.at((MUSTART - MU0) / (MU1 - MU0)), C.blue, { radius: 0.12, constrain: rm.constrain }), lm = k.label('μ', css(C.blue), { size: 0.65 });
    const loop = k.dyn(420, C.green, 1, true), tube = k.param(96, 1, C.green, { opacity: 0.13, everyU: 8, everyV: 1, wire: 0.22 }), pa = k.dyn(NS + 1, C.yellow, 1, true), pb = k.dyn(NS + 1, C.pink, 1, true), ea = k.ball(C.yellow, 0.07), eb = k.ball(C.pink, 0.07);
    const v = new V3(), p = [0, 0], s = { mu: NaN, period: 0, amp: 0, da: 0, db: 0, cyc: [] }, was = new Float64Array(5);
    const run = (h, line, end) => { p[0] = h.p.x / KS; p[1] = h.p.y / KS; for (let i = 0; i <= NS; i++) { line.put(i, v.set(p[0] * KS, p[1] * KS, ZF + (ZT - ZF) * i / NS)); if (i < NS) rk4(p, s.mu); } line.flush(); end.position.copy(v); return offLoop(s.cyc, p[0], p[1]); };
    return {
      hint: 'Grab the yellow or pink ball to move a start on the floor. The blue ball sets μ.',
      s, ha, hb, hm, ea, eb,
      update() {
        const mu = MU0 + (MU1 - MU0) * rm.t(hm.p); lm.position.set(hm.p.x, hm.p.y, hm.p.z + 0.3);
        if (mu === was[0] && ha.p.x === was[1] && ha.p.y === was[2] && hb.p.x === was[3] && hb.p.y === was[4]) return; was[0] = mu; was[1] = ha.p.x; was[2] = ha.p.y; was[3] = hb.p.x; was[4] = hb.p.y;
        if (mu !== s.mu) { s.mu = mu; const c = cycle(mu), n = c.pts.length; s.cyc = c.pts; s.period = c.period; s.amp = c.amp;
          for (let i = 0; i <= n; i++) loop.put(i, v.set(c.pts[i % n][0] * KS, c.pts[i % n][1] * KS, ZF)); loop.flush(n + 1);
          tube.set((u, w, out) => { const q = c.pts[Math.round(u * n) % n]; return out.set(q[0] * KS, q[1] * KS, ZF + (ZT - ZF) * w); }); }
        s.da = run(ha, pa, ea); s.db = run(hb, pb, eb); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 545, y); };
        row('μ', fmt(s.mu), 150, css(C.blue)); row('One turn of the loop takes', fmt(s.period), 202, css(C.green)); row('The loop reaches x =', '± ' + fmt(s.amp), 254, css(C.green));
        row('Yellow ends off the loop by', fmt(s.da, 3), 306, css(C.yellow)); row('Pink ends off the loop by', fmt(s.db, 3), 358, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Height is time. While x is between −1 and 1 the swing', 'is pushed and grows; outside that it is braked and', 'shrinks. On one loop the two balance over a turn.'].forEach((l, i) => x.fillText(l, 44, 430 + 38 * i));
        const far = Math.max(s.da, s.db) > 0.05, still = (ha.p.x === 0 && ha.p.y === 0) || (hb.p.x === 0 && hb.p.y === 0);
        (still ? ['A start exactly at the centre never moves. The', 'smallest nudge away from it ends on the loop.']
          : far ? ['One path has not arrived yet. Near the centre, or', 'for small μ, it takes longer than the ' + TMAX + ' units shown.']
          : ['Both paths end winding up the green tube: wherever', 'a path starts, it ends on the same loop.']).forEach((l, i) => x.fillText(l, 44, 556 + 36 * i));
      },
      reset() { ha.p.set(SA[0] * KS, SA[1] * KS, ZF); hb.p.set(SB[0] * KS, SB[1] * KS, ZF); hm.p.copy(rm.at((MUSTART - MU0) / (MU1 - MU0))); was[0] = NaN; k.dirty(); },
      test(T) {
        const o = {}, small = cycle(0.2), one = cycle(1);
        o.period_for_small_mu = T.near(small.period, 2 * Math.PI * (1 + 0.2 ** 2 / 16 - 5 * 0.2 ** 4 / 3072), 1e-3); o.reach_for_small_mu = T.near(small.amp, 2 + 0.2 ** 2 / 96, 1e-3);
        let work = 0, size = 0; for (const [x, v] of one.pts) { work += (1 - x * x) * v * v; size += v * v; } o.push_and_brake_balance = Math.abs(work / size) < 0.01 && one.pts.length > 300;
        o.loop_closes = Math.hypot(one.pts[0][0] - one.pts[one.pts.length - 1][0], one.pts[0][1] - one.pts[one.pts.length - 1][1]) < 0.1 && T.near(one.period, one.pts.length * H, 2 * H);
        o.both_starts_end_on_the_loop = T.near(s.mu, MUSTART, 1e-9) && s.da < 0.01 && s.db < 0.01 && offLoop(one.pts, SA[0], SA[1]) > 1 && offLoop(one.pts, SB[0], SB[1]) > 1;
        const q = SA.slice(); for (let i = 0; i < NS; i++) rk4(q, 1); o.path_is_the_rule = T.near(ea.position.x, q[0] * KS, 1e-5) && T.near(ea.position.y, q[1] * KS, 1e-5) && T.near(ea.position.z, ZT, 1e-6);
        const e1 = rk4(rk4([1, 0], 1, 0.1), 1, 0.1), e2 = [1, 0], e3 = [1, 0]; for (let i = 0; i < 4; i++) rk4(e2, 1, 0.05); for (let i = 0; i < 8; i++) rk4(e3, 1, 0.025); const ratio = Math.hypot(e1[0] - e3[0], e1[1] - e3[1]) / Math.hypot(e2[0] - e3[0], e2[1] - e3[1]);
        o.fourth_order_steps = ratio > 12 && ratio < 24;
        T.dragTo(hm, new V3(9, 0, 0)); T.step(); o.strong_push = T.near(s.mu, MU1, 1e-9) && T.near(s.period, 7.6299, 5e-3) && s.da < 0.01 && s.db < 0.01 && T.near(hm.p.y, -2) && T.near(hm.p.z, ZF);
        const still = rk4([0, 0], MU1); T.dragTo(ha, new V3(0.03, -0.04, 1)); T.step(); o.centre_never_leaves = still[0] === 0 && still[1] === 0 && T.near(ha.p.z, ZF) && ha.p.x === 0 && ha.p.y === 0 && ea.position.x === 0 && ea.position.y === 0 && s.da > 1.2 && T.near(s.da, offLoop(cycle(MU1).pts, 0, 0), 1e-9);
        const nq = [0.1 / KS, 0]; for (let i = 0; i < NS; i++) rk4(nq, MU1); T.dragTo(ha, new V3(0.1, 0, 0)); T.step(); o.a_nudge_off_centre_ends_on_the_loop = T.near(ha.p.x, 0.1) && T.near(ea.position.x, nq[0] * KS, 1e-4) && T.near(ea.position.y, nq[1] * KS, 1e-4) && s.da < 0.01;
        T.dragTo(hb, new V3(9, -9, 9)); T.step(); o.start_kept_on_floor = T.near(hb.p.x, LIM * KS) && T.near(hb.p.y, -LIM * KS) && T.near(hb.p.z, ZF) && s.db < 0.01;
        return o;
      },
    };
  },
};
