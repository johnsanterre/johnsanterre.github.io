// Nelder-Mead: a triangle that finds its way downhill by comparing the heights at its three corners. It never asks
// for a slope. Each move replaces the worst corner: flip it through the other two, stretch the flip if that went
// well, pull it in if it went badly, and shrink the whole triangle toward the best corner if nothing helped.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, DROP = 0.5, LIM = 1.95, SUB = 6, EDGE = 12, START = [[-1.9, -1.0], [-1.6, -1.1], [-1.8, -1.4]];
// A curved valley whose floor is the parabola y = 1/2 - x²/2, lowest (height 0) at (1, 0).
export const f = (x, y) => 0.4 * Math.log(1 + 2 * ((1 - x) ** 2 / 4 + 2 * (y + 0.5 * x * x - 0.5) ** 2));
const F = p => Math.abs(p[0]) <= LIM && Math.abs(p[1]) <= LIM ? f(p[0], p[1]) : Infinity;   // outside the picture counts as infinitely high
// One move on a triangle of points [x, y] for a height function h. The result keeps the corners in the order
// best, middle, worst of the old triangle: only the last changes, except in a shrink, where the last two do.
export function nmStep(tri, h = F) {
  const [b, m, w] = tri.slice().sort((p, q) => h(p) - h(q)), c = [(b[0] + m[0]) / 2, (b[1] + m[1]) / 2], at = t => [c[0] + t * (c[0] - w[0]), c[1] + t * (c[1] - w[1])];
  const r = at(1), hr = h(r), hb = h(b), hm = h(m), hw = h(w);
  if (hr < hb) { const e = at(2); return h(e) < hr ? { tri: [b, m, e], move: 'expand' } : { tri: [b, m, r], move: 'reflect' }; }
  if (hr < hm) return { tri: [b, m, r], move: 'reflect' };
  const q = hr < hw ? at(0.5) : at(-0.5);
  if (hr < hw ? h(q) <= hr : h(q) < hw) return { tri: [b, m, q], move: 'contract' };
  return { tri: [b, [(b[0] + m[0]) / 2, (b[1] + m[1]) / 2], [(b[0] + w[0]) / 2, (b[1] + w[1]) / 2]], move: 'shrink' };
}
const SAY = {
  none: ['The method never asks for a slope. It reads three', 'heights and decides where the worst corner (red)', 'should go. Press Step and watch it move.'],
  reflect: ['Reflect: the worst corner was flipped through the', 'middle of the other two, to the far side. The grey', 'outline is where the triangle was.'],
  expand: ['Expand: the flipped corner was the best yet, so the', 'move went twice as far in that direction. The', 'triangle stretches when it is on a good run.'],
  contract: ['Contract: the flip did not help enough, so the', 'worst corner moved only half way toward the', 'other two. The triangle narrows to fit the valley.'],
  shrink: ['Shrink: no new corner was better than the worst,', 'so both other corners moved half way toward the', 'best one. The triangle is searching more finely.'],
};
export default {
  id: 'nelder-mead', group: 'Optimization', title: 'Nelder-Mead', blurb: 'A triangle tumbles downhill using heights only.',
  create(k) {
    const H = (x, y) => f(x, y) - DROP; k.surface(H, { n: 44, opacity: 0.6 });   // drawn DROP lower and see-through, so the valley shows behind its walls
    const s = { steps: 0, move: 'none', hts: [0, 0, 0] }, hist = [], onSurface = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = H(v.x, v.y) + 0.03; return v; };
    const hs = START.map(q => k.handle(onSurface(new V3(q[0], q[1], 0)), C.white, { radius: 0.1, solid: true, constrain: onSurface }));
    hs.forEach(h => { h.mesh.renderOrder = 2; });
    // the triangle is draped over the surface: a small mesh of SUB rows, and its outline
    const nv = (SUB + 1) * (SUB + 2) / 2, pos = new Float32Array(nv * 3), idx = [], id = (i, j) => i * (2 * SUB + 3 - i) / 2 + j;
    for (let i = 0; i < SUB; i++) for (let j = 0; j < SUB - i; j++) { idx.push(id(i, j), id(i + 1, j), id(i, j + 1)); if (j < SUB - i - 1) idx.push(id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
    const fill = k.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: C.yellow, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }))); fill.frustumCulled = false; fill.renderOrder = 1;
    const edge = k.dyn(3 * EDGE + 1, C.yellow, 1, true), ghost = k.dyn(3 * EDGE + 1, C.grey, 0.9, true), target = k.ball(C.green, 0.05), p = new V3(); target.position.set(1, 0, H(1, 0) + 0.05); let old = null;
    const pts = () => hs.map(h => [h.p.x, h.p.y]), rank = () => [0, 1, 2].sort((a, b) => f(hs[a].p.x, hs[a].p.y) - f(hs[b].p.x, hs[b].p.y));
    const outline = (d, t) => { let n = 0; for (let e = 0; e < 3; e++) for (let i = 0; i < EDGE; i++) { const a = t[e], b = t[(e + 1) % 3], u = i / EDGE, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; d.put(n++, p.set(x, y, H(x, y) + 0.025)); } d.put(n, p.set(t[0][0], t[0][1], H(t[0][0], t[0][1]) + 0.025)); d.flush(n + 1); };
    function step() { const order = rank(), t = pts(), res = nmStep(t); old = t; res.tri.forEach((q, i) => onSurface(hs[order[i]].p.set(q[0], q[1], 0))); s.move = res.move; s.steps++; hist[s.steps] = Math.min(...pts().map(q => f(q[0], q[1]))); }
    return {
      hint: 'Press Step for one move. Grab any corner to reshape the triangle or carry it somewhere else.',
      buttons: [{ label: () => 'Step', act: step }, { label: () => 'Ten steps', act: () => { for (let i = 0; i < 10; i++) step(); } }],
      s, hs, hist,
      chart: () => ({ title: 'Best height after each move', xlabel: 'Move', ylabel: 'Height (log)', log: true, floor: 1e-8, ymin: 1e-8, ymax: 10, xmax: Math.max(20, hist.length - 1),
        series: [{ name: 'Lowest corner', color: css(C.green), ys: hist, dots: hist.length < 40 }] }),
      update() {
        if (hs.some(h => h.held)) { s.steps = 0; s.move = 'none'; old = null; }
        const t = pts(), order = rank(); s.hts = order.map(i => f(t[i][0], t[i][1])); if (s.steps < hist.length - 1) hist.length = 0; hist[s.steps] = s.hts[0];
        order.forEach((i, n) => hs[i].mat.color.setHex([C.green, C.white, C.red][n]));
        for (let i = 0, n = 0; i <= SUB; i++) for (let j = 0; j <= SUB - i; j++, n += 3) { const u = i / SUB, v = j / SUB, x = t[0][0] + (t[1][0] - t[0][0]) * u + (t[2][0] - t[0][0]) * v, y = t[0][1] + (t[1][1] - t[0][1]) * u + (t[2][1] - t[0][1]) * v; pos[n] = x; pos[n + 1] = y; pos[n + 2] = H(x, y) + 0.018; }
        geo.attributes.position.needsUpdate = true; outline(edge, t); if (old) outline(ghost, old); else ghost.flush(0); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 400, y); };
        row('Best corner', fmt(s.hts[0], 4), 150, css(C.green)); row('Middle corner', fmt(s.hts[1], 4), 204); row('Worst corner', fmt(s.hts[2], 4), 258, css(C.red)); row('Moves made', String(s.steps), 312); row('Last move', s.move === 'none' ? 'none yet' : s.move, 366, css(C.yellow));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3'; SAY[s.move].forEach((l, i) => x.fillText(l, 44, 440 + 38 * i));
        x.fillText('The green dot marks the lowest point of the valley.', 44, 440 + 38 * 3 + 14);
      },
      reset() { START.forEach((q, i) => onSurface(hs[i].p.set(q[0], q[1], 0))); s.steps = 0; s.move = 'none'; old = null; hist.length = 0; k.dirty(); },
      test(T) {
        const o = {}, tab = t => p => t[p.join()] ?? 9, eq = (a, b) => a.every((q, i) => Math.abs(q[0] - b[i][0]) < 1e-12 && Math.abs(q[1] - b[i][1]) < 1e-12), T0 = [[0, 0], [1, 0], [0, 1]]; let r; T.step();
        // each kind of move on the triangle (0,0), (1,0), (0,1), with heights given by a table: 0, 2 and 3 at the corners
        r = nmStep(T0, p => (p[0] - 3) ** 2 + (p[1] - 3) ** 2); o.expand = r.move === 'expand' && eq(r.tri, [[1, 0], [0, 1], [1.5, 1.5]]);
        r = nmStep(T0, tab({ '0,0': 0, '1,0': 2, '0,1': 3, '1,-1': 1 })); o.reflect = r.move === 'reflect' && eq(r.tri, [[0, 0], [1, 0], [1, -1]]);
        r = nmStep(T0, tab({ '0,0': 0, '1,0': 2, '0,1': 3, '1,-1': 2.5, '0.75,-0.5': 2.2 })); o.contract_outside = r.move === 'contract' && eq(r.tri, [[0, 0], [1, 0], [0.75, -0.5]]);
        r = nmStep(T0, tab({ '0,0': 0, '1,0': 2, '0,1': 3, '0.25,0.5': 2.9 })); o.contract_inside = r.move === 'contract' && eq(r.tri, [[0, 0], [1, 0], [0.25, 0.5]]);
        r = nmStep(T0, tab({ '0,0': 0, '1,0': 2, '0,1': 3 })); o.shrink = r.move === 'shrink' && eq(r.tri, [[0, 0], [0.5, 0], [0, 0.5]]);
        // only the order of the heights matters: the path on e^height is the path on height
        let a = START, b = START, same = true; for (let i = 0; i < 40; i++) { const ra = nmStep(a), rb = nmStep(b, p => Math.exp(F(p))); if (ra.move !== rb.move || !eq(ra.tri, rb.tri)) same = false; a = ra.tri; b = rb.tri; } o.heights_only = same;
        const h0 = s.hts[0]; T.press(0); T.step(); o.step_button = s.steps === 1 && s.move !== 'none' && s.hts[0] <= h0 && hist.length === 2 && eq(pts().sort((u, v) => f(...u) - f(...v)), nmStep(START).tri.sort((u, v) => f(...u) - f(...v)));
        for (let i = 0; i < 8; i++) T.press(1); T.step(); const best = hs.map(h => h.p).sort((u, v) => f(u.x, u.y) - f(v.x, v.y))[0];
        o.reaches_the_bottom = s.steps === 81 && s.hts[0] < 1e-6 && Math.hypot(best.x - 1, best.y) < 0.01 && f(1, 0) === 0 && [[0.99, 0], [1.01, 0], [1, 0.01], [1, -0.01]].every(q => f(q[0], q[1]) > 0);
        o.never_rises = hist.length === 82 && hist.every((v, i) => i === 0 || v <= hist[i - 1]) && hs.every(h => Math.abs(h.p.x) <= LIM && Math.abs(h.p.y) <= LIM && T.near(h.p.z, f(h.p.x, h.p.y) - DROP + 0.03, 1e-9));
        T.dragTo(hs[0], new V3(-9, 0.5, 2)); T.step(); o.grab_restarts = s.steps === 0 && s.move === 'none' && hist.length === 1 && T.near(hs[0].p.x, -LIM) && T.near(hs[0].p.z, f(-LIM, 0.5) - DROP + 0.03, 1e-9);
        return o;
      },
    };
  },
};
