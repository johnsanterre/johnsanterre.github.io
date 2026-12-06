// Logistic growth: P′ = rP(1 − P/K). A small population grows almost exponentially, crowding slows it, and it levels
// off at the capacity K. The surface is the solution for every start at once; the yellow curve is the viewer's start.
import { THREE, C, css, fmt, niceCeil, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TM = 8, N = 80, R0 = 1, P0 = 0.1, K0 = 1.5, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), tx = t => -1.6 + 3.2 * t / TM;
export const logistic = (p0, r, K, t) => K / (1 + (K / p0 - 1) * Math.exp(-r * t));   // the solution that starts at p0
export const growth = (P, r, K) => r * P * (1 - P / K);                                // the equation's right-hand side
export default {
  id: 'logistic-growth', group: 'Differential equations', title: 'Logistic growth', blurb: 'Fast growth that levels off at a capacity.',
  create(k) {
    const s = { r: 0, K: 0, p0: 0, t: 0, P: 0, half: 0, key: '' }, v = new V3(), lo = new THREE.Color(0x173a5e), mid = new THREE.Color(0x3aa7c4), hi = new THREE.Color(0xf0e6a0);
    const rr = k.rail(new V3(-1.2, -1.9, 0), new V3(1.2, -1.9, 0)), hr = k.handle(rr.at((R0 - 0.3) / 1.7), C.blue, { constrain: rr.constrain });
    const rs = k.rail(new V3(-1.6, -1.4, 0), new V3(-1.6, 1.8, 2)); let hk = null;
    // the start slides up the left edge of the surface, where the height is the start itself; it catches on the capacity
    const hs = k.handle(rs.at(P0 / 2), C.yellow, { radius: 0.13, constrain: p => { let u = Math.max(0.01, rs.t(p)); if (hk && Math.abs(2 * u - hk.p.z) < 0.04) u = hk.p.z / 2; return p.copy(rs.at(u)); } });
    k.rail(new V3(1.6, 1.8, 0.5), new V3(1.6, 1.8, 1.9)); hk = k.handle(new V3(1.6, 1.8, K0), C.green, { radius: 0.13, constrain: p => p.set(1.6, 1.8, clamp(p.z, 0.5, 1.9)) });
    const surf = k.liveSurface({ n: 32, half: 1.6, cy: 0.2, opacity: 0.85 }), slice = k.dyn(N + 1, C.yellow, 1, true), level = k.dyn(8, C.green, 0.9), now = k.ball(C.white, 0.07), ys = new Array(N + 1).fill(0);
    const lr = k.label('rate', css(C.blue), { size: 0.6, upright: true }), ls = k.label('start', css(C.yellow), { size: 0.6, upright: true }), lk = k.label('capacity', css(C.green), { size: 0.6, wide: 2, upright: true });
    k.label('time', '#9aa3b2', { size: 0.6, upright: true }).position.set(1.5, -1.4, -0.18); k.add(k.segs([-1.6, -1.4, 0, 1.6, -1.4, 0, 1.6, -1.4, 0, 1.6, 1.8, 0], 0x9aa3b2, 0.5));
    return {
      hint: 'Slide the blue ball for the rate, the yellow ball for the start and the green ball for the capacity.',
      s, hr, hs, hk, surf,
      chart: () => { const top = niceCeil(0.3125 * s.r * s.K), m = Math.round(s.P / s.K * 0.8 * N); return { title: 'Growth at each population size', xlabel: 'Population size', ylabel: 'Growth a unit of time', ymin: -top, ymax: top, yn: 4, xmax: N,
        xticks: [[0, '0'], [0.4, 'half of K'], [0.8, 'K']].map(([u, label]) => ({ i: u * N, label })), series: [{ name: 'Growth  rP(1 − P/K)', color: css(C.yellow), ys, mark: m <= N ? m : -1 }], lines: [{ y: 0, color: css(C.green), name: 'No growth' }] }; },
      update(dt) {
        const r = 0.3 + 1.7 * rr.t(hr.p), K = hk.p.z, p0 = 2 * rs.t(hs.p), key = [r, K, p0].join();
        if (r !== s.r || K !== s.K) { surf.set((x, y) => y < -1.399 ? 0 : logistic((y + 1.4) / 1.6, r, K, (x + 1.6) * TM / 3.2), (x, y, z, c) => { const u = z / 2; if (u < 0.4) c.lerpColors(lo, mid, u / 0.4); else c.lerpColors(mid, hi, Math.min(1, (u - 0.4) / 0.6)); });
          [[-1.6, -1.4], [1.6, -1.4], [1.6, -1.4], [1.6, 1.8], [1.6, 1.8], [-1.6, 1.8], [-1.6, 1.8], [-1.6, -1.4]].forEach((c, i) => level.put(i, v.set(c[0], c[1], K))); level.flush(); }
        if (key !== s.key) { s.key = key; s.r = r; s.K = K; s.p0 = p0; s.half = p0 < K / 2 ? Math.log(K / p0 - 1) / r : -1;
          for (let i = 0; i <= N; i++) { slice.put(i, v.set(tx(i * TM / N), hs.p.y, logistic(p0, r, K, i * TM / N) + 0.015)); ys[i] = growth(1.25 * K * i / N, r, K); } slice.flush(); }
        s.t = hr.held || hs.held || hk.held || s.t > TM + 1.5 ? 0 : s.t + dt; const t = Math.min(s.t, TM); s.P = logistic(p0, r, K, t); now.position.set(tx(t), hs.p.y, s.P + 0.015);
        lr.position.set(hr.p.x, -1.9, 0.32); ls.position.set(-1.6, hs.p.y, hs.p.z + 0.32); lk.position.set(1.6, 1.8, K + 0.32); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 430, y); }, t = Math.min(s.t, TM), d = s.p0 - s.K;
        row('Start', fmt(s.p0), 150, css(C.yellow)); row('Rate r', fmt(s.r), 202, css(C.blue)); row('Capacity K', fmt(s.K), 254, css(C.green));
        row('Half of K is reached', s.half >= 0 ? 'at time ' + fmt(s.half) : d > 0 ? 'never' : 'before the start', 306); row('Size at time ' + fmt(t, 1), fmt(s.P), 358); row('Growth there', fmt(growth(s.P, s.r, s.K)), 410);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (Math.abs(d) < 1e-9 ? ['A start exactly at the capacity stays there: births', 'and deaths balance, and the growth is zero.']
          : d > 0 ? ['A start above the capacity falls back to it, because', 'growth is negative there. Every start except zero', 'ends at K: the surface flattens to one level.']
          : ['While small, the population grows almost freely, at', 'r times its size a unit of time. Growth is fastest at', 'half the capacity; crowding then slows it to a stop', 'at K. The surface shows every other start as well.']).forEach((l, i) => x.fillText(l, 44, 474 + 38 * i));
      },
      reset() { hr.p.copy(rr.at((R0 - 0.3) / 1.7)); hs.p.copy(rs.at(P0 / 2)); hk.p.set(1.6, 1.8, K0); s.t = 0; k.dirty(); },
      test(T) {
        const o = {};       // an independent answer: Runge-Kutta on P′ = rP(1 − P/K)
        const rk = (p, r, K, t) => { const n = 4000, h = t / n; for (let i = 0; i < n; i++) { const a = growth(p, r, K), b = growth(p + h * a / 2, r, K), c = growth(p + h * b / 2, r, K), d = growth(p + h * c, r, K); p += h * (a + 2 * b + 2 * c + d) / 6; } return p; };
        T.step(30); o.marker_follows_the_equation = T.near(s.r, R0) && T.near(s.p0, P0) && s.K === K0 && T.near(s.t, 32 / 60, 1e-9) && T.near(s.P, rk(P0, R0, K0, 32 / 60), 1e-9);
        o.formula_matches_runge_kutta = [[0.02, 2, 0.5, 3], [0.4, 0.3, 1.9, 7], [2, 1.2, 0.8, 2.5], [1, 1, 1, 4]].every(([p, r, K, t]) => T.near(logistic(p, r, K, t), rk(p, r, K, t), 1e-9));
        o.levels_off_at_capacity = T.near(logistic(s.p0, s.r, s.K, 40), K0, 1e-9) && ys.every((g, i) => g >= 0 === (i <= 64)) && T.near(ys[32], s.r * K0 / 4, 1e-12) && T.near(growth(K0, s.r, K0), 0, 1e-12);
        o.fastest_at_half_capacity = T.near(s.half, Math.log(14) / R0, 1e-9) && T.near(logistic(s.p0, s.r, s.K, s.half), K0 / 2, 1e-9) && T.near(growth(K0 / 2, s.r, s.K), s.r * K0 / 4, 1e-9) && ys.every(g => g <= s.r * K0 / 4 + 1e-12);
        o.small_start_is_exponential = Math.abs(logistic(0.001, 1, 1.5, 2) / (0.001 * Math.exp(2)) - 1) < 0.01 && Math.abs(logistic(0.1, 1, 1.5, 2) / (0.1 * Math.exp(2)) - 1) > 0.2;
        const a = surf.mesh.geometry.attributes.position, q = 8 * 33 + 20; o.surface_is_the_solution = T.near(a.getX(q), 0.4, 1e-6) && T.near(a.getY(q), -0.6, 1e-6) && T.near(a.getZ(q), logistic(0.5, s.r, s.K, 5), 1e-5);
        T.dragTo(hr, new V3(1.5, 0, 0)); T.step(); o.faster_rate = T.near(s.r, 2) && hr.p.y === -1.9 && T.near(s.half, Math.log(14) / 2, 1e-9);
        T.dragTo(hs, new V3(0, 1.5, 0)); T.step(); o.start_on_its_rail = hs.p.x === -1.6 && T.near(hs.p.z, (hs.p.y + 1.4) / 1.6, 1e-9) && T.near(s.p0, hs.p.z, 1e-9);
        T.dragTo(hs, new V3(-1.6, 1.8, 2)); T.step(20); o.above_capacity_falls = s.p0 > s.K && s.half < 0 && s.P < s.p0 && s.P > s.K && T.near(logistic(s.p0, s.r, s.K, 30), s.K, 1e-9) && growth(s.p0, s.r, s.K) < 0;
        T.dragTo(hk, new V3(0, 0, 0.9)); T.dragTo(hs, rs.at(0.46)); T.step(); o.start_at_capacity_stays = hk.p.x === 1.6 && hk.p.y === 1.8 && T.near(s.K, 0.9, 1e-5) && T.near(s.p0, s.K, 1e-12) && T.near(s.P, s.K, 1e-12) && T.near(logistic(s.p0, s.r, s.K, 5), s.K, 1e-12) && Math.abs(growth(s.p0, s.r, s.K)) < 1e-12;
        return o;
      },
    };
  },
};
