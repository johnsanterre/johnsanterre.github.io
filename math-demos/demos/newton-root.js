// Newton's method: follow the tangent line to the axis and repeat from where it lands. Near a root each
// step about squares the error; an unlucky start is trapped in a loop or thrown away.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, LIM = 1.95, SHOWN = 8, MAXIT = 40, X0 = -0.9, SH = 0.5, NCH = 12, UP = new V3(0, 1, 0), CL = [0, 0, 0, 0];
const bisect = (f, a, b) => { for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (f(a) * f(m) <= 0) b = m; else a = m; } return (a + b) / 2; };
export const FUNCS = [
  { name: 'Cubic', text: 'f(x) = 0.3 (u³ − 2u + 2), where u = x − 0.5', f: x => 0.3 * ((x - SH) ** 3 - 2 * (x - SH) + 2), df: x => 0.3 * (3 * (x - SH) ** 2 - 2) },
  { name: 'S-curve', text: 'f(x) = 0.9 arctan(1.5x)', f: x => 0.9 * Math.atan(1.5 * x), df: x => 1.35 / (1 + 2.25 * x * x) },
];
for (const F of FUNCS) F.root = bisect(F.f, -2, 0.5);   // found by halving an interval, not by Newton's method
// x0, x1, x2, ... until the root, a level tangent, or a point far away
export function newton(F, x0, n = MAXIT) { const xs = [x0]; for (let i = 0; i < n; i++) { const x = xs[i], d = F.df(x); if (Math.abs(x - F.root) < 1e-12 || Math.abs(d) < 1e-12 || Math.abs(x) > 1e6) break; xs.push(x - F.f(x) / d); } return xs; }
export function verdict(F, xs) { const x = xs[xs.length - 1]; return Math.abs(x - F.root) < 1e-9 ? 'root' : Math.abs(x) > 1e6 ? 'away' : Math.abs(F.df(x)) < 1e-12 ? 'level' : 'loop'; }
// the part of a segment inside the wall, left in CL; false when there is none
function clip(x0, z0, x1, z1) {
  let t0 = 0, t1 = 1; const dx = x1 - x0, dz = z1 - z0;
  for (let j = 0; j < 2; j++) { const p = j ? z0 : x0, d = j ? dz : dx; if (Math.abs(d) < 1e-12) { if (Math.abs(p) > 2) return false; continue; } const a = (-2 - p) / d, b = (2 - p) / d; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }
  if (t1 <= t0) return false; CL[0] = x0 + t0 * dx; CL[1] = z0 + t0 * dz; CL[2] = x0 + t1 * dx; CL[3] = z0 + t1 * dz; return true;
}
export default {
  id: 'newton-root', group: 'Calculus', title: 'Newton’s method', blurb: 'Tangent lines hunt for a root, and sometimes miss.',
  create(k) {
    const grid = []; for (let a = -2; a <= 2; a++) grid.push(-2, 0, a, 2, 0, a, a, 0, -2, a, 0, 2);
    k.add(k.segs(grid, 0x9aa3b2, 0.2)); k.add(k.segs([-2, 0, 0, 2, 0, 0, 0, 0, -2, 0, 0, 2], 0xffffff, 0.7));
    const tubes = FUNCS.map(F => { const pts = []; for (let i = 0; i <= 80; i++) { const x = -2 + 4 * i / 80; if (Math.abs(F.f(x)) <= 2) pts.push(new V3(x, 0, F.f(x))); } return k.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.022, 6), new THREE.MeshBasicMaterial({ color: C.blue }))); });
    const rod = (color, r) => { const m = k.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color }))), d = new V3();
      m.set = (a, b) => { d.copy(b).sub(a); const L = d.length(); m.visible = L > 1e-6; if (m.visible) { m.position.copy(a); m.quaternion.setFromUnitVectors(UP, d.divideScalar(L)); m.scale.set(1, L, 1); } }; return m; };
    const axis = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = 0; v.z = 0; return v; };
    const hs = k.handle(new V3(X0, 0, 0), C.yellow, { radius: 0.13, constrain: axis }), tans = [], dots = [], names = [];
    for (let i = 0; i < SHOWN; i++) { tans.push(rod(C.pink, 0.013)); dots.push(k.ball(i ? C.pink : C.yellow, 0.045)); }
    ['x₀', 'x₁', 'x₂', 'x₃'].forEach((t, i) => names.push(k.label(t, css(i ? C.pink : C.yellow), { size: 0.6 })));
    const drops = k.dyn(2 * SHOWN, 0xffffff, 0.7), goal = k.ball(C.green, 0.06), s = { n: 0, x0: X0, xs: [X0], status: '', steps: 0, errs: [] }, p = new V3(), q = new V3();
    const show = () => { tubes.forEach((m, i) => { m.visible = i === s.n; }); goal.position.set(FUNCS[s.n].root, 0, 0); }; show();
    return {
      hint: 'Slide the yellow ball along the axis to choose where the hunt starts. The green ball marks the root.',
      buttons: [{ label: () => FUNCS[(s.n + 1) % FUNCS.length].name, act: () => { s.n = (s.n + 1) % FUNCS.length; show(); } }],
      s, hs,
      chart: () => ({ title: 'Distance from the root', xlabel: 'Step', ylabel: 'Distance (log scale)', log: true, ymin: 1e-8, ymax: 100, xmax: NCH, series: [{ name: 'Distance from the root after each step', color: css(C.pink), ys: s.errs, dots: true }] }),
      update() {
        axis(hs.p); const F = FUNCS[s.n], xs = s.xs = newton(F, hs.p.x); s.x0 = xs[0]; s.status = verdict(F, xs); s.steps = xs.findIndex(x => Math.abs(x - F.root) < 1e-9);
        s.errs.length = 0; for (let i = 0; i < Math.min(NCH + 1, xs.length); i++) { const e = s.errs[i] = Math.abs(xs[i] - F.root); if (e < 1e-8 || e > 100) break; }
        let c = 0; for (let i = 0; i < SHOWN; i++) {
          const x = xs[i], on = i < xs.length && Math.abs(x) <= 2.001, z = on ? F.f(x) : 0; dots[i].visible = on; if (on) { dots[i].position.set(x, -0.02, 0); drops.put(c++, p.set(x, 0, 0)); drops.put(c++, q.set(x, 0, z)); }
          if (i < 4) { names[i].visible = on && xs.slice(0, i).every(v => Math.abs(x - v) > 0.2); names[i].position.set(x, -0.02, -0.24); }
          if (on && i + 1 < xs.length && clip(x, z, xs[i + 1], 0)) tans[i].set(p.set(CL[0], -0.02, CL[1]), q.set(CL[2], -0.02, CL[3])); else tans[i].visible = false;
        }
        drops.flush(c); k.dirty();
      },
      draw(x) {
        const F = FUNCS[s.n], xs = s.xs, row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        x.font = '32px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(F.text, 44, 136);
        row('Start', fmt(s.x0, 3), 196, css(C.yellow)); row('After one step', xs.length > 1 ? (Math.abs(xs[1]) > 999 ? 'far away' : fmt(xs[1], 3)) : 'no step', 250, css(C.pink)); row('Root', fmt(F.root, 4), 304, css(C.green));
        row('Steps to reach the root', s.status === 'root' ? String(s.steps) : 'never', 358);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const rule = ['Each step slides down the tangent line to the axis:', 'the next x is x − f(x) ÷ f′(x).'];
        const what = s.status === 'loop' ? ['After ' + MAXIT + ' steps it is still jumping between ' + fmt(xs[MAXIT - 1]), 'and ' + fmt(xs[MAXIT]) + '. Each tangent sends it back to the other', 'point, and the root is never reached.']
          : s.status === 'away' ? ['Each tangent lands further out than the last, where', 'the curve is flatter still. The steps run away.']
          : s.status === 'level' ? ['The curve is level here, so the tangent never meets', 'the axis and there is no next step.']
          : s.steps > 6 ? ['This start is thrown about before it settles: where', 'the curve is nearly level, the tangent meets the', 'axis far away.']
          : ['Close to the root each step about squares the error,', 'so the number of correct digits doubles: the chart', 'on the left drops faster and faster.'];
        rule.concat(what).forEach((l, i) => x.fillText(l, 44, 420 + 38 * i + (i > 1 ? 12 : 0)));
      },
      reset() { s.n = 0; show(); hs.p.set(X0, 0, 0); k.dirty(); },
      test(T) {
        const o = {}, c = x => 0.3 * ((x - 0.5) ** 3 - 2 * (x - 0.5) + 2), dc = x => (c(x + 1e-6) - c(x - 1e-6)) / 2e-6, r = FUNCS[0].root;
        T.step(); o.first_step_is_tangent_crossing = T.near(s.xs[1], X0 - c(X0) / dc(X0), 1e-8) && T.near(c(X0) + dc(X0) * (s.xs[1] - X0), 0, 1e-8) && T.near(s.xs[0], X0, 1e-12);
        o.finds_the_root = s.status === 'root' && Math.abs(c(r)) < 1e-12 && Math.abs(c(s.xs[s.xs.length - 1])) < 1e-12 && s.steps <= 6;
        const e = s.errs, n = e.findIndex((v, i) => v < 0.05 && e[i + 1] > 1e-9 && e[i + 2] < 1e-9); o.error_squares = n >= 0 && T.near(e[n + 1] / (e[n] * e[n]), Math.abs(3 * (r - 0.5) / (3 * (r - 0.5) ** 2 - 2)), 0.05);   // the constant is |f''| / (2|f'|) at the root
        T.dragTo(hs, new V3(0.5, 1, 1)); T.step(); o.trapped_in_a_loop = s.status === 'loop' && s.xs.length === MAXIT + 1 && T.near(s.xs[MAXIT], 0.5, 1e-9) && T.near(s.xs[MAXIT - 1], 1.5, 1e-9) && T.near(hs.p.z, 0) && T.near(0.5 - c(0.5) / dc(0.5), 1.5, 1e-8) && T.near(1.5 - c(1.5) / dc(1.5), 0.5, 1e-8);
        T.dragTo(hs, new V3(-0.4, 0, 0)); T.step(); o.thrown_about_then_settles = s.status === 'root' && s.steps > 6 && Math.abs(s.xs[1]) > 2;
        T.press(0); T.dragTo(hs, new V3(0.5, 0, 0)); T.step(); o.s_curve_near_start = s.n === 1 && s.status === 'root' && Math.abs(FUNCS[1].root) < 1e-12 && tubes[1].visible && !tubes[0].visible;
        let lo = 1, hi = 2; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (2 * m - (1 + m * m) * Math.atan(m) > 0) lo = m; else hi = m; }   // where one step lands exactly opposite
        T.dragTo(hs, new V3((lo - 0.02) / 1.5, 0, 0)); T.step(); const inside = s.status === 'root'; T.dragTo(hs, new V3((lo + 0.02) / 1.5, 0, 0)); T.step(); o.s_curve_edge = inside && s.status === 'away' && T.near(lo, 1.3917, 1e-3);
        T.dragTo(hs, new V3(9, 0, 0)); T.step(); o.runs_away = T.near(hs.p.x, LIM) && s.status === 'away' && s.errs.every(Number.isFinite) && Math.abs(s.xs[1]) > Math.abs(s.xs[0]);
        T.press(0); o.back_to_cubic = s.n === 0;
        return o;
      },
    };
  },
};
