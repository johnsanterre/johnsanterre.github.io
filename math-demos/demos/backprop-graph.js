// Backpropagation on a small graph: L = (tanh(w·x + b) − t)². Blue columns are the values, worked out left to
// right. Pink columns are the sensitivities dL/d(node), worked out right to left: each node takes the sensitivity
// passed back to it and multiplies by one local slope. A nudge of one input checks the result.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, T0 = -0.5, ZS = 0.6, VMAX = 1.5, EMAX = 0.5, START = { x: 1, w: 0.6, b: 0.3 }, INPUTS = ['x', 'w', 'b'];
// id, place on the floor, step of the forward pass, step of the backward pass, the rule
const NODES = [['L', 1.8, -0.3, 4, 0, 'L = (h − t)²'], ['h', 1.0, -0.3, 3, 1, 'h = tanh z'], ['z', 0.15, -0.3, 2, 2, 'z = a + b'], ['a', -0.75, 0.4, 1, 3, 'a = w·x'], ['b', -0.75, -1.0, 0, 3, 'b'], ['w', -1.7, -0.1, 0, 4, 'w'], ['x', -1.7, 0.9, 0, 4, 'x']];
const EDGES = [['x', 'a'], ['w', 'a'], ['a', 'z'], ['b', 'z'], ['z', 'h'], ['h', 'L']];
export function forward(x, w, b, t = T0) { const a = w * x, z = a + b, h = Math.tanh(z); return { x, w, b, a, z, h, L: (h - t) ** 2 }; }
// The backward pass. For each node: up is the sensitivity of the node it feeds, slope is that node's local slope
// with respect to this one, and grad = up × slope is dL/d(this node).
export function backward(f, t = T0) {
  const g = { L: { up: 1, slope: 1, grad: 1 } }, put = (id, to, slope) => { g[id] = { up: g[to].grad, slope, grad: g[to].grad * slope }; };
  put('h', 'L', 2 * (f.h - t)); put('z', 'h', 1 - f.h * f.h); put('a', 'z', 1); put('b', 'z', 1); put('w', 'a', f.x); put('x', 'a', f.w); return g;
}
export default {
  id: 'backprop-graph', group: 'ML: neural networks', title: 'Backpropagation', blurb: 'Values flow forward, sensitivities flow back.',
  create(k) {
    k.refGrid(2);
    const s = { sel: 1, eps: 0.05, tau: 2, f: null, g: null, actual: 0, pred: 0 }, at = {}; NODES.forEach(n => { at[n[0]] = new V3(n[1], n[2], 0); });
    k.add(k.segs(EDGES.flatMap(([a, b]) => [at[a].x, at[a].y, 0.01, at[b].x, at[b].y, 0.01]), 0xffffff, 0.6));
    const rail = k.rail(new V3(-1.2, -1.8, 0), new V3(1.2, -1.8, 0)), nudge = k.handle(rail.at(0.5 + s.eps / (2 * EMAX)), C.yellow, { constrain: rail.constrain });
    const hs = INPUTS.map(id => { const p = at[id]; k.add(k.segs([p.x, p.y, -VMAX * ZS, p.x, p.y, VMAX * ZS], 0xffffff, 0.5));
      return k.handle(new V3(p.x, p.y, START[id] * ZS), C.blue, { radius: 0.12, constrain: v => { v.x = p.x; v.y = p.y; v.z = Math.max(-VMAX * ZS, Math.min(VMAX * ZS, v.z)); return v; } }); });
    const box = new THREE.BoxGeometry(0.13, 0.13, 1).translate(0, 0, 0.5), col = (c, o = 1) => k.add(new THREE.Mesh(box, new THREE.MeshLambertMaterial({ color: c, transparent: o < 1, opacity: o })));
    const vcol = {}, gcol = {}; NODES.forEach(([id, x, y]) => { vcol[id] = col(C.blue); gcol[id] = col(C.pink); k.label(id, '#e8eaee', { size: 0.6 }).position.set(x + 0.08, y - 0.32, 0.12); });
    const ghost = col(C.yellow, 0.55), mark = k.ball(C.yellow, 0.06), eLab = k.label('nudge', css(C.yellow), { size: 0.55, wide: 2, upright: true }); eLab.position.set(0, -1.8, 0.42);
    const setCol = (m, x, y, v, show) => { const h = Math.max(-2, Math.min(2, v * ZS)); m.visible = show; m.position.set(x, y, Math.min(0, h)); m.scale.z = Math.max(Math.abs(h), 1e-3); };
    const values = () => INPUTS.map((id, i) => hs[i].p.z / ZS), shownV = n => s.tau * 5 >= n[3] - 1e-9, shownG = n => (s.tau - 1) * 5 >= n[4] - 1e-9;
    return {
      hint: 'Slide the yellow ball to nudge one input. Raise or lower a blue ball to change x, w or b.',
      buttons: [{ label: () => 'Nudge ' + INPUTS[(s.sel + 1) % 3], act: () => { s.sel = (s.sel + 1) % 3; } }, { label: () => s.tau < 2 ? 'Playing' : 'Replay', act: () => { s.tau = 0; } }],
      s, hs, nudge, rail,
      update(dt) {
        const v = values(), id = INPUTS[s.sel], e = (rail.t(nudge.p) - 0.5) * 2 * EMAX; s.eps = Math.abs(e) < 0.005 ? 0 : e;
        const f = s.f = forward(...v), g = s.g = backward(f); v[s.sel] += s.eps; const f2 = forward(...v); s.actual = f2.L - f.L; s.pred = g[id].grad * s.eps;
        if (s.tau < 2) s.tau = Math.min(2, s.tau + dt / 2.5);
        for (const n of NODES) { setCol(vcol[n[0]], n[1], n[2], f[n[0]], shownV(n)); setCol(gcol[n[0]], n[1] + 0.17, n[2], g[n[0]].grad, shownG(n)); }
        setCol(ghost, at.L.x - 0.17, at.L.y, f2.L, s.tau >= 2 && s.eps !== 0); mark.visible = s.eps !== 0; mark.position.set(at[id].x, at[id].y, Math.max(-2, Math.min(2, v[s.sel] * ZS))); k.dirty();
      },
      draw(x) {
        const f = s.f, g = s.g; if (!f) return; const id = INPUTS[s.sel];
        x.font = '24px ' + SANS; x.fillStyle = '#9aa3b2'; x.fillText('node', 44, 124); x.fillStyle = css(C.blue); x.fillText('value', 236, 124); x.fillStyle = css(C.pink); x.fillText('passed back × slope', 340, 124); x.fillText('= dL/d(node)', 588, 124);
        NODES.forEach((n, i) => { const y = 162 + 35 * i, r = g[n[0]]; x.font = '30px ' + SERIF; x.fillStyle = n[0] === id ? css(C.yellow) : '#e8eaee'; x.fillText(n[5], 44, y);
          x.fillStyle = css(C.blue); x.fillText(shownV(n) ? fmt(f[n[0]]) : '·', 236, y); x.fillStyle = css(C.pink); if (!shownG(n)) { x.fillText('·', 340, y); return; }
          x.fillText(i ? fmt(r.up) + ' × ' + fmt(r.slope) : 'starts at', 340, y); x.fillText('= ' + fmt(r.grad), 588, y); });
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        if (s.tau < 1) ['Forward: each node works out its value from the', 'nodes that feed it, from left to right.'].forEach((l, i) => x.fillText(l, 44, 440 + 38 * i));
        else if (s.tau < 2) ['Backward: each node takes the sensitivity passed', 'back to it and multiplies by one local slope,', 'the slope of the node it feeds. Read the rows down.'].forEach((l, i) => x.fillText(l, 44, 440 + 38 * i));
        else { x.font = '32px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('Nudge ' + id + ' by ' + fmt(s.eps), 44, 432); x.fillStyle = '#e8eaee'; x.fillText('L really changes by', 44, 474); x.fillText(fmt(s.actual, 4), 470, 474);
          x.fillStyle = css(C.pink); x.fillText('dL/d' + id + ' × nudge predicts', 44, 516); x.fillText(fmt(s.pred, 4), 470, 516); x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
          (s.eps === 0 ? ['Slide the yellow ball: ' + id + ' moves a little, and L', 'answers in proportion to the pink number for ' + id + '.'] : Math.abs(s.actual - s.pred) < 0.03 * Math.abs(s.pred) ? ['For a small nudge the two agree. That is the', 'meaning of the pink number for ' + id + '.'] : ['A larger nudge drifts from the straight-line', 'prediction, because the slope changes on the way.']).forEach((l, i) => x.fillText(l, 44, 562 + 38 * i)); }
      },
      reset() { s.sel = 1; s.tau = 2; nudge.p.copy(rail.at(0.55)); INPUTS.forEach((id, i) => hs[i].p.set(at[id].x, at[id].y, START[id] * ZS)); k.dirty(); },
      test(T) {
        const o = {}, e = 1e-5, fd = (v, i) => { const a = v.slice(), b = v.slice(); a[i] += e; b[i] -= e; return (forward(...a).L - forward(...b).L) / (2 * e); };
        const agrees = v => { const g = backward(forward(...v)); return INPUTS.every((id, i) => T.near(g[id].grad, fd(v, i), 1e-7)); };
        T.step(); o.start_values = T.near(s.f.x, 1) && T.near(s.f.w, 0.6) && T.near(s.f.b, 0.3) && T.near(s.f.L, (Math.tanh(0.9) + 0.5) ** 2, 1e-12);
        o.gradients_match_nudging = agrees(values()) && agrees([-1.2, 0.7, 0.4]) && agrees([0.3, -1.5, 1.1]) && agrees([1.5, 1.5, 1.5]);
        const Lz = z => (Math.tanh(z) - T0) ** 2, Lh = h => (h - T0) ** 2; o.inner_nodes = T.near(s.g.z.grad, (Lz(s.f.z + e) - Lz(s.f.z - e)) / (2 * e), 1e-7) && T.near(s.g.h.grad, (Lh(s.f.h + e) - Lh(s.f.h - e)) / (2 * e), 1e-7) && s.g.a.grad === s.g.z.grad && s.g.b.grad === s.g.z.grad;
        o.nudge_w = T.near(s.eps, 0.05, 1e-9) && T.near(s.actual, forward(1, 0.65, 0.3).L - forward(1, 0.6, 0.3).L, 1e-9) && T.near(s.pred, 0.05 * fd([1, 0.6, 0.3], 1), 1e-6);
        T.dragTo(nudge, rail.at(0.52)); const small = Math.abs(s.actual - s.pred); T.dragTo(nudge, rail.at(1)); o.small_nudge_agrees = small < 5e-4 && T.near(s.eps, 0.5) && Math.abs(s.actual - s.pred) > 20 * small;
        T.press(0); o.next_input = INPUTS[s.sel] === 'b' && T.near(s.actual, forward(1, 0.6, 0.8).L - s.f.L, 1e-9) && T.near(s.pred, 0.5 * s.g.b.grad, 1e-12);
        T.dragTo(hs[1], new V3(1, 1, -0.72)); o.rail_reads = T.near(s.f.w, -1.2) && T.near(hs[1].p.x, -1.7) && T.near(hs[1].p.y, -0.1) && T.near(s.f.a, -1.2) && agrees(values());
        T.dragTo(hs[0], new V3(0, 0, 9)); o.rail_stops = T.near(s.f.x, VMAX);
        T.press(1); o.replay_starts = s.tau < 0.05 && !gcol.L.visible && vcol.x.visible && !vcol.L.visible; T.step(3); const moving = s.tau > 0.02; s.tau = 1.3; T.step(); o.backward_runs_last = moving && s.tau > 1.3 && s.tau < 1.4 && vcol.L.visible && gcol.L.visible && gcol.h.visible && !gcol.z.visible && !gcol.x.visible; s.tau = 1.995; T.step(3); o.replay_ends = s.tau === 2 && gcol.x.visible;
        return o;
      },
    };
  },
};
