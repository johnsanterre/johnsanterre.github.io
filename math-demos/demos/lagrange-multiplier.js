// Lagrange multipliers: a surface, and a circle on the floor that the ball must stay on. At the highest point
// on the circle the gradient of the height and the gradient of the constraint line up, and the multiplier is
// their ratio. The multiplier is also the rate at which that highest height rises as the circle grows.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R0 = 1.3, RMIN = 0.6, RMAX = 1.6, TH0 = -0.9, SC = 1.2, NC = 96, SNAP = 0.06, RAY = 2.2, TWO = 2 * Math.PI;
export const f = (x, y) => 0.65 + 0.3 * x + 0.18 * y + 0.15 * x * y;
export const gradF = (x, y) => [0.3 + 0.15 * y, 0.18 + 0.15 * x];
export const g = (x, y) => (x * x + y * y) / 4;                  // the constraint is g = c, a circle of radius 2 sqrt(c); its gradient is (x / 2, y / 2)
// the slope of the height along the circle of radius R at the angle th, per unit of distance
export const along = (R, th) => { const [fx, fy] = gradF(R * Math.cos(th), R * Math.sin(th)); return -fx * Math.sin(th) + fy * Math.cos(th); };
// the angles where that slope is zero, by a change of sign and bisection: the high and low points on the circle
export function critical(R) {
  const out = [], n = 360;
  for (let i = 0; i < n; i++) { let a = i * TWO / n, b = (i + 1) * TWO / n, fa = along(R, a); if (fa * along(R, b) >= 0) continue;
    for (let j = 0; j < 60; j++) { const m = (a + b) / 2; if (fa * along(R, m) <= 0) b = m; else a = m; } out.push({ th: (a + b) / 2, h: f(R * Math.cos(a), R * Math.sin(a)) }); }
  return out;
}
export default {
  id: 'lagrange-multiplier', group: 'Calculus', title: 'Lagrange multipliers', blurb: 'At the top of the circle, two gradients line up.',
  create(k) {
    k.refGrid(2); k.surface(f, { half: 1.7, opacity: 0.5, every: 11 });
    const s = { R: R0, th: TH0, h: 0, fx: 0, fy: 0, lam: 0, tan: 0, angle: 0, aligned: false, kind: '', hs: [] }; let crit = critical(R0), built = 0;
    const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const hb = k.handle(new V3(R0 * Math.cos(TH0), R0 * Math.sin(TH0), 0), C.yellow, { radius: 0.13, constrain: v => { const a = Math.atan2(v.y, v.x); return v.set(s.R * Math.cos(a), s.R * Math.sin(a), 0); },
      onRelease: () => { let best = SNAP; for (const c of crit) if (turn(c.th, s.th) < best) { best = turn(c.th, s.th); s.th = c.th; } } });   // close to a high or low point, the ball settles on it
    const rr = k.rail(new V3(RMIN * Math.cos(RAY), RMIN * Math.sin(RAY), 0), new V3(RMAX * Math.cos(RAY), RMAX * Math.sin(RAY), 0)), tOf = R => (R - RMIN) / (RMAX - RMIN);
    const hr = k.handle(rr.at(tOf(R0)), C.white, { radius: 0.11, constrain: rr.constrain });
    const ring = k.dyn(NC + 1, 0xffffff, 0.9, true), lift = k.param(NC, 1, C.yellow, { opacity: 1, wire: 0 }); lift.mesh.material.emissive.setHex(C.yellow); lift.mesh.material.emissiveIntensity = 0.7;
    const af = k.arrow(C.pink, { shaft: 0.04, head: 0.16, headR: 0.08 }), ag = k.arrow(C.blue, { shaft: 0.022, head: 0.2, headR: 0.07 }), ball = k.ball(C.yellow, 0.07), post = k.dyn(2, C.yellow, 0.7), p = new V3(), q = new V3();
    const goTo = pick => { const c = crit.reduce((a, b) => pick(a.h, b.h) === a.h ? a : b); s.th = c.th; };
    return {
      hint: 'Slide the yellow ball round the circle to find its highest point. The white ball changes the size of the circle.',
      buttons: [{ label: () => 'Highest point', act: () => goTo(Math.max) }, { label: () => 'Lowest point', act: () => goTo(Math.min) }],
      s, hb, hr, rr,
      chart: () => ({ title: 'Height round the circle', xlabel: 'Angle round the circle', ylabel: 'Height', ymin: 0, ymax: 2, xmax: 72, xticks: [0, 90, 180, 270, 360].map(d => ({ i: d / 5, label: d + '°' })),
        series: [{ name: 'Height on the circle', color: css(C.yellow), ys: s.hs, mark: Math.round(((s.th % TWO + TWO) % TWO) / TWO * 72) }] }),
      update() {
        const R = s.R = RMIN + rr.t(hr.p) * (RMAX - RMIN); if (hb.held) s.th = Math.atan2(hb.p.y, hb.p.x); const x = R * Math.cos(s.th), y = R * Math.sin(s.th); hb.p.set(x, y, 0);
        if (R !== built) { built = R; crit = critical(R); for (let i = 0; i <= 72; i++) s.hs[i] = f(R * Math.cos(i * TWO / 72), R * Math.sin(i * TWO / 72));
          for (let i = 0; i <= NC; i++) ring.put(i, p.set(R * Math.cos(i * TWO / NC), R * Math.sin(i * TWO / NC), 0.006)); ring.flush();
          lift.set((u, v, out) => { const cx = R * Math.cos(TWO * u), cy = R * Math.sin(TWO * u); return out.set(cx, cy, f(cx, cy) + (v - 0.5) * 0.06); }); }
        [s.fx, s.fy] = gradF(x, y); s.h = f(x, y); s.tan = along(R, s.th); s.lam = 2 * (s.fx * x + s.fy * y) / (R * R);            // the part of grad f along grad g, as a multiple of grad g
        s.angle = Math.acos(Math.max(-1, Math.min(1, (s.fx * x + s.fy * y) / (Math.hypot(s.fx, s.fy) * R)))) * 180 / Math.PI; s.aligned = Math.abs(s.tan) < 1e-4;
        const hi = Math.max(...crit.map(c => c.h)), lo = Math.min(...crit.map(c => c.h)); s.kind = !s.aligned ? '' : s.h > hi - 1e-6 ? 'top' : s.h < lo + 1e-6 ? 'bottom' : 'local';
        af.set(p.set(x, y, 0.04), q.set(x + SC * s.fx, y + SC * s.fy, 0.04)); ag.set(p.set(x, y, 0.01), q.set(x + SC * x / 2, y + SC * y / 2, 0.01));
        ball.position.set(x, y, s.h); post.put(0, p.set(x, y, 0)); post.put(1, ball.position); post.flush(); k.dirty();
      },
      draw(x) {
        x.font = '32px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Stay on the circle g = (x² + y²) / 4 = ' + fmt(g(s.R, 0)), 44, 136);
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 490, y); };
        row('Height f', fmt(s.h, 3), 196, css(C.yellow)); row('Slope along the circle', fmt(s.tan, 3), 250); row('Angle between ∇f and ∇g', fmt(s.angle, 1) + '°', 304);
        row('Multiplier λ', s.aligned ? fmt(s.lam, 3) : 'not lined up', 358, s.aligned ? css(C.green) : '#9aa3b2');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const where = { top: 'The highest point on the circle.', bottom: 'The lowest point on the circle.', local: 'A high or low point among its neighbours.' }[s.kind];
        (s.aligned ? [where + ' Here ∇f has no', 'part along the circle: it lies on ∇g, and', '∇f = λ ∇g with λ = ' + fmt(s.lam, 3) + '.', 'λ is also how fast this height changes as the circle', 'grows, per unit of g.']
          : ['Pink is ∇f, the uphill direction of the surface.', 'Blue is ∇g, which points straight out of the circle.', 'Pink still leans along the circle, so the ball gains', 'height by sliding that way. At the highest point', 'the lean is gone and the two arrows line up.']).forEach((l, i) => x.fillText(l, 44, 432 + 38 * i));
      },
      reset() { hr.p.copy(rr.at(tOf(R0))); s.th = TH0; s.R = R0; hb.p.set(R0 * Math.cos(TH0), R0 * Math.sin(TH0), 0); k.dirty(); },
      test(T) {
        const o = {}, F = (x, y) => 0.65 + 0.3 * x + 0.18 * y + 0.15 * x * y, e = 1e-3, c0 = R0 * R0 / 4, on = (R, a) => F(R * Math.cos(a), R * Math.sin(a));
        const brute = (R, sign = 1) => { let b = -Infinity, at = 0; for (let i = 0; i < 200000; i++) { const v = sign * on(R, i * TWO / 200000); if (v > b) { b = v; at = i * TWO / 200000; } } return [sign * b, at]; };   // the best height by trying every angle
        T.step(); o.start = T.near(hb.p.length(), R0, 1e-9) && T.near(s.h, on(R0, TH0), 1e-12) && T.near(s.tan, (on(R0, TH0 + 1e-5) - on(R0, TH0 - 1e-5)) / (2e-5 * R0), 1e-7) && !s.aligned;
        T.press(0); const [top, at] = brute(R0); o.highest_point = T.near(s.h, top, 1e-8) && s.aligned && s.kind === 'top' && T.near(s.fx * hb.p.y - s.fy * hb.p.x, 0, 1e-9);
        o.gradients_in_ratio = T.near(s.fx, s.lam * hb.p.x / 2, 1e-9) && T.near(s.fy, s.lam * hb.p.y / 2, 1e-9) && s.angle < 0.01 && s.lam > 0;
        o.multiplier_is_sensitivity = T.near(s.lam, (brute(2 * Math.sqrt(c0 + e))[0] - brute(2 * Math.sqrt(c0 - e))[0]) / (2 * e), 1e-4);
        T.press(1); const lam1 = s.lam, low = brute(R0, -1)[0]; o.lowest_point = T.near(s.h, low, 1e-8) && s.aligned && s.kind === 'bottom' && T.near(s.fx, s.lam * hb.p.x / 2, 1e-9) && T.near(s.fy, s.lam * hb.p.y / 2, 1e-9);
        o.lowest_sensitivity = T.near(lam1, (brute(2 * Math.sqrt(c0 + e), -1)[0] - brute(2 * Math.sqrt(c0 - e), -1)[0]) / (2 * e), 1e-4);
        T.dragTo(hb, new V3(0, -5, 1)); T.step(); o.rides_the_circle = T.near(hb.p.length(), R0, 1e-9) && T.near(hb.p.z, 0) && T.near(hb.p.x, 0, 1e-9) && !s.aligned && s.kind === '';
        T.dragTo(hb, new V3(R0 * Math.cos(at + 0.03), R0 * Math.sin(at + 0.03), 0)); T.step(); o.settles_on_the_top = s.aligned && T.near(s.h, top, 1e-8);
        T.dragTo(hr, rr.at(1)); T.step(); const still = T.near(hb.p.length(), RMAX, 1e-9); T.press(0); o.bigger_circle = still && T.near(s.R, RMAX, 1e-9) && T.near(s.h, brute(RMAX)[0], 1e-8) && s.h > top;
        return o;
      },
    };
  },
};
