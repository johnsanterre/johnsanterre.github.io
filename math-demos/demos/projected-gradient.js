// Projected gradient: take a step straight downhill; if it lands outside the allowed region, go back to the nearest
// allowed point. Repeated, the path meets the edge of the region and slides along it to the lowest allowed point,
// where downhill points straight out of the region and the two halves of the step cancel.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 0.1, LIM = 1.95, LIMC = 1.5, A = 0.1, B = 0.25, ETAS = [1, 2, 4], NP = 40, SUBS = 6, START = [-1.1, 0.6], BOTTOM = [1.3, -1.3];
export const POLY = [[-1.1, -0.8], [0.4, -1.4], [1.5, -0.2], [0.9, 1.3], [-1.4, 1.0]];   // the allowed region, corners in anticlockwise order
export const f = (x, y, c) => 0.5 * (A * (x - c[0]) ** 2 + B * (y - c[1]) ** 2);
export const inside = (p, tol = 0) => POLY.every((a, i) => { const b = POLY[(i + 1) % POLY.length]; return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= -tol; });
// The nearest allowed point: the point itself if it is inside, otherwise the nearest point of the nearest edge.
export function project(p) {
  if (inside(p)) return p.slice(); let best = null, bd = Infinity;
  POLY.forEach((a, i) => { const b = POLY[(i + 1) % POLY.length], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / (ex * ex + ey * ey))), q = [a[0] + t * ex, a[1] + t * ey], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; best = q; } });
  return best;
}
// The whole path: the point after each round, with the place its next downhill step lands before that is carried back
// in between. A start outside the region comes first, followed by its own way back.
export function path(p, c, eta, n = NP) { const out = [project(p)]; if (!inside(p)) out.unshift(p.slice()); for (let i = 0; i < n; i++) { const a = out[out.length - 1], q = [a[0] - eta * A * (a[0] - c[0]), a[1] - eta * B * (a[1] - c[1])]; out.push(q, project(q)); } return out; }
// The lowest allowed point, found without any stepping: the bottom itself if it is allowed, otherwise the best of each edge's own lowest point.
export function lowest(c) {
  if (inside(c)) return c.slice(); let best = null, bh = Infinity;
  POLY.forEach((a, i) => { const b = POLY[(i + 1) % POLY.length], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, -(A * (a[0] - c[0]) * ex + B * (a[1] - c[1]) * ey) / (A * ex * ex + B * ey * ey))), q = [a[0] + t * ex, a[1] + t * ey], h = f(q[0], q[1], c); if (h < bh) { bh = h; best = q; } });
  return best;
}
export default {
  id: 'projected-gradient', group: 'Optimization', title: 'Projected gradient', blurb: 'Step downhill, then step back into the region.',
  create(k) {
    const s = { ei: 0, c: BOTTOM.slice(), pts: [], hts: [], low: [0, 0], lowH: 0, settle: 0 }; let key = '';
    const surf = k.liveSurface({ n: 40, opacity: 0.85 }), lo = new THREE.Color(0x1d6a86), hi = new THREE.Color(0xf0e6a0), dim = new THREE.Color(0x20262f);
    const onSurface = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = f(v.x, v.y, s.c) + R; return v; };
    const start = k.handle(onSurface(new V3(START[0], START[1], 0)), C.yellow, { radius: 0.12, constrain: onSurface });
    const hb = k.handle(new V3(BOTTOM[0], BOTTOM[1], 0), C.white, { radius: 0.12, constrain: v => { v.x = Math.max(-LIMC, Math.min(LIMC, v.x)); v.y = Math.max(-LIMC, Math.min(LIMC, v.y)); v.z = 0; return v; } });
    start.mesh.renderOrder = hb.mesh.renderOrder = 2; const edge = k.dyn(POLY.length * 16 + 1, C.blue, 1, true), down = k.dyn(2 * NP * SUBS, C.white, 1), back = k.dyn(2 * (NP + 1) * SUBS, C.pink, 1), end = k.ball(C.yellow, 0.05), goal = k.ball(C.green, 0.07), p = new V3(), q = new V3();
    const z = (x, y) => f(x, y, s.c) + 0.02;
    function rebuild() {
      const c = s.c; surf.set((x, y) => f(x, y, c), (x, y, h, col) => { col.lerpColors(lo, hi, Math.min(1, h / 1.6)); if (!inside([x, y])) col.lerp(dim, 0.72); });
      let n = 0; POLY.forEach((a, i) => { const b = POLY[(i + 1) % POLY.length]; for (let j = 0; j < 16; j++) { const x = a[0] + (b[0] - a[0]) * j / 16, y = a[1] + (b[1] - a[1]) * j / 16; edge.put(n++, p.set(x, y, z(x, y))); } }); edge.put(n, p.set(POLY[0][0], POLY[0][1], z(POLY[0][0], POLY[0][1]))); edge.flush();
      s.low = lowest(c); s.lowH = f(s.low[0], s.low[1], c); goal.position.set(s.low[0], s.low[1], s.lowH + 0.07);
    }
    // a straight piece of the path, laid on the curved surface in SUBS short pieces
    const lay = (d, n, a, b) => { for (let j = 0; j < SUBS; j++) { const u = j / SUBS, v = (j + 1) / SUBS, x0 = a[0] + (b[0] - a[0]) * u, y0 = a[1] + (b[1] - a[1]) * u, x1 = a[0] + (b[0] - a[0]) * v, y1 = a[1] + (b[1] - a[1]) * v; d.put(n++, p.set(x0, y0, z(x0, y0))); d.put(n++, q.set(x1, y1, z(x1, y1))); } return n; };
    return {
      hint: 'Carry the yellow ball to choose the start. The white ball is the bottom of the bowl: move that too.',
      buttons: [{ label: () => 'Step size ' + ETAS[(s.ei + 1) % ETAS.length], act: () => { s.ei = (s.ei + 1) % ETAS.length; } }],
      s, start, hb,
      chart: () => ({ title: 'Height after each round', xlabel: 'Round', ylabel: 'Height', ymin: 0, ymaxMin: 0.5, xmax: NP,
        series: [{ name: 'Path', color: css(C.yellow), ys: s.hts }], lines: [{ y: s.lowH, color: css(C.green), name: 'Lowest allowed' }] }),
      update() {
        s.c = [hb.p.x, hb.p.y]; const K = s.c.join(); if (K !== key) { key = K; rebuild(); } onSurface(start.p);
        const out = path([start.p.x, start.p.y], s.c, ETAS[s.ei]), first = out.length - 2 * NP - 1; s.pts = out.filter((_, i) => i >= first && (i - first) % 2 === 0); s.hts = s.pts.map(v => f(v[0], v[1], s.c));
        let nd = 0, nb = 0; for (let i = 0; i + 1 < out.length; i++) { const outward = (i - first) % 2 === 0 && i >= first; if (outward) nd = lay(down, nd, out[i], out[i + 1]); else nb = lay(back, nb, out[i], out[i + 1]); } down.flush(nd); back.flush(nb);
        const e = s.pts[NP]; end.position.set(e[0], e[1], f(e[0], e[1], s.c) + 0.19); s.settle = s.pts.findIndex((v, i) => i > 0 && Math.hypot(v[0] - s.pts[i - 1][0], v[1] - s.pts[i - 1][1]) < 1e-3); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 460, y); }, free = inside(s.c);
        row('Step size', String(ETAS[s.ei]), 150); row('Height after ' + NP + ' rounds', fmt(s.hts[NP], 3), 204, css(C.yellow)); row('Lowest allowed height', fmt(s.lowH, 3), 258, css(C.green)); row('Rounds to settle', s.settle < 0 ? 'over ' + NP : String(s.settle), 312);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const t = free ? ['The bottom of the bowl is inside the allowed region', '(the bright part), so the steps never need carrying', 'back. This is plain gradient descent.']
          : ['Each white piece is a step straight downhill. When', 'it lands outside the allowed region (the bright part),', 'a pink piece carries it back to the nearest allowed', 'point. The path meets the edge, slides along it and', 'stops at the lowest allowed point (green), where', 'downhill points straight out of the region.'];
        t.forEach((l, i) => x.fillText(l, 44, 380 + 38 * i));
      },
      reset() { s.ei = 0; hb.p.set(BOTTOM[0], BOTTOM[1], 0); s.c = BOTTOM.slice(); onSurface(start.p.set(START[0], START[1], 0)); k.dirty(); },
      test(T) {
        const o = {}, rnd = rng(4), c = BOTTOM, eta = ETAS[0]; T.step();
        o.reaches_the_lowest_allowed_point = Math.hypot(s.pts[NP][0] - s.low[0], s.pts[NP][1] - s.low[1]) < 2e-3 && T.near(s.hts[NP], s.lowH, 1e-6) && !inside(c) && s.pts.length === NP + 1 && s.lowH > 0.01;
        // the lowest allowed height, found again by brute force: 20 000 points on every edge and a grid of points inside
        let brute = Infinity; POLY.forEach((a, i) => { const b = POLY[(i + 1) % POLY.length]; for (let j = 0; j <= 20000; j++) brute = Math.min(brute, f(a[0] + (b[0] - a[0]) * j / 20000, a[1] + (b[1] - a[1]) * j / 20000, c)); });
        for (let i = -40; i <= 40; i++) for (let j = -40; j <= 40; j++) if (inside([i / 20, j / 20])) brute = Math.min(brute, f(i / 20, j / 20, c));
        o.lowest_by_brute_force = T.near(s.lowH, brute, 1e-8) && s.lowH <= brute + 1e-12;
        const g = [A * (s.low[0] - c[0]), B * (s.low[1] - c[1])], back1 = project([s.low[0] - eta * g[0], s.low[1] - eta * g[1]]); o.stops_where_step_and_return_cancel = Math.hypot(back1[0] - s.low[0], back1[1] - s.low[1]) < 1e-12 && Math.hypot(...g) > 0.05;
        // the nearest allowed point: it is allowed, and every other allowed point makes an angle of 90 degrees or more with the way back
        let obtuse = true, allowed = true, same = true; const ins = []; while (ins.length < 60) { const v = [rnd() * 4 - 2, rnd() * 4 - 2]; if (inside(v)) ins.push(v); }
        for (let i = 0; i < 300; i++) { const v = [rnd() * 5 - 2.5, rnd() * 5 - 2.5], w = project(v); if (!inside(w, 1e-9)) allowed = false; if (inside(v) && (w[0] !== v[0] || w[1] !== v[1])) same = false; for (const u of ins) if ((v[0] - w[0]) * (u[0] - w[0]) + (v[1] - w[1]) * (u[1] - w[1]) > 1e-9) obtuse = false; }
        o.projection_is_nearest = obtuse && allowed && same;
        o.heights_never_rise = ETAS.every(e => { const out = path(START, c, e).filter((_, i) => i % 2 === 0), h = out.map(v => f(v[0], v[1], c)); return out.every(v => inside(v, 1e-9)) && h.every((v, i) => i === 0 || v <= h[i - 1] + 1e-12) && T.near(h[NP], brute, 1e-6); });
        T.press(0); const quick = s.settle; o.button = ETAS[s.ei] === 2 && Math.hypot(s.pts[NP][0] - s.low[0], s.pts[NP][1] - s.low[1]) < 1e-6 && quick > 0; T.press(0); o.bigger_steps_settle_sooner = ETAS[s.ei] === 4 && s.settle > 0 && s.settle < quick && Math.hypot(s.pts[NP][0] - s.low[0], s.pts[NP][1] - s.low[1]) < 1e-9;
        T.dragTo(hb, new V3(0.2, 0.1, 0)); T.step(); o.bottom_inside_is_free = inside(s.c) && s.lowH === 0 && s.hts[NP] < 1e-6 && Math.hypot(s.pts[NP][0] - 0.2, s.pts[NP][1] - 0.1) < 1e-3;
        T.dragTo(start, new V3(1.9, 1.9, 0)); T.step(); o.outside_start_is_carried_in = !inside([start.p.x, start.p.y]) && inside(s.pts[0], 1e-9) && T.near(start.p.z, f(1.9, 1.9, s.c) + R, 1e-9);
        o.handles_stay = T.dragTo(hb, new V3(9, -9, 3)) && hb.p.x === LIMC && hb.p.y === -LIMC && hb.p.z === 0;
        return o;
      },
    };
  },
};
