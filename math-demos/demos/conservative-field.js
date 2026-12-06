// Conservative fields: the arrows are the slope of this surface (its gradient), pointing straight uphill. The
// work along a path from A to B is then the height gained, whatever path the viewer bends between the two ends.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, SEG = 24, M = 3 * SEG, LIM = 1.9, UP = 0.03, START = { m1: [-0.5, 0.9], m2: [0.6, -1.1], a: [-1.4, -1.0], b: [1.3, 1.0] };
const hills = (x, y) => [0.9 * Math.exp(-((x - 0.8) ** 2 + (y - 0.6) ** 2) / 0.9), 0.6 * Math.exp(-((x + 0.9) ** 2 + (y + 0.7) ** 2) / 0.7)];
// The height of the surface (the potential), and its slope worked out by hand (the field).
export const phi = (x, y) => { const [a, b] = hills(x, y); return 0.3 + 0.12 * x + a - b; };
export const grad = (x, y) => { const [a, b] = hills(x, y); return [0.12 - a * 2 * (x - 0.8) / 0.9 + b * 2 * (x + 0.9) / 0.7, -a * 2 * (y - 0.6) / 0.9 + b * 2 * (y + 0.7) / 0.7]; };
export function curve(P, n = SEG) {
  const out = [], at = i => P[Math.max(0, Math.min(P.length - 1, i))];
  for (let s = 0; s < P.length - 1; s++) for (let j = 0; j < n + (s === P.length - 2 ? 1 : 0); j++) { const t = j / n, a = at(s - 1), b = at(s), c = at(s + 1), e = at(s + 2);
    for (const q of ['x', 'y']) out.push(0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + e[q]) * t ** 3)); }
  return out;
}
// The work of the field F along the straight pieces of a path, as a running total (Simpson's rule on each piece).
export function work(pts, F = grad) {
  const run = [0]; for (let i = 0; i + 3 < pts.length; i += 2) { const x0 = pts[i], y0 = pts[i + 1], dx = pts[i + 2] - x0, dy = pts[i + 3] - y0, f0 = F(x0, y0), f1 = F(x0 + dx / 2, y0 + dy / 2), f2 = F(x0 + dx, y0 + dy);
    run.push(run[run.length - 1] + ((f0[0] + 4 * f1[0] + f2[0]) * dx + (f0[1] + 4 * f1[1] + f2[1]) * dy) / 6); }
  return run;
}
function darts(k, n, color) {
  const m = k.add(new THREE.InstancedMesh(new THREE.ConeGeometry(0.045, 1, 8).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color }), n)); m.frustumCulled = false;
  const Mx = new THREE.Matrix4(), qu = new THREE.Quaternion(), sc = new V3(), u = new V3(), Y = new V3(0, 1, 0);
  return { put(i, p, v, len) { const L = v.length(), w = Math.min(1, len / 0.25); if (L > 1e-9) qu.setFromUnitVectors(Y, u.copy(v).divideScalar(L)); else len = 0;
    Mx.compose(u.multiplyScalar(-len / 2).add(p), qu, sc.set(w, len, w)); m.setMatrixAt(i, Mx); }, flush() { m.instanceMatrix.needsUpdate = true; } };
}
export default {
  id: 'conservative-field', group: 'Vector calculus', title: 'Conservative fields', blurb: 'Work depends only on the two ends of the path.',
  create(k) {
    k.refGrid(2); k.surface(phi, { opacity: 0.9 });
    const s = { work: 0, gain: 0, length: 0 }, v = new V3(), p = new V3(); let pts = [], run = [0], drawn = '';
    // the field drawn on its own surface: each arrow lies on the slope, points straight uphill and is longer where it is steeper
    const fd = darts(k, 81, C.white); for (let i = 0; i < 81; i++) { const x = -1.8 + 0.45 * (i % 9), y = -1.8 + 0.45 * Math.floor(i / 9), [gx, gy] = grad(x, y), g = Math.hypot(gx, gy); fd.put(i, p.set(x, y, phi(x, y) + 0.04), v.set(gx, gy, g * g), Math.min(0.4, 0.42 * g)); } fd.flush();
    const on = q => { q.x = Math.max(-LIM, Math.min(LIM, q.x)); q.y = Math.max(-LIM, Math.min(LIM, q.y)); q.z = phi(q.x, q.y) + UP; return q; };
    const mk = ([x, y], col, r) => k.handle(on(new V3(x, y, 0)), col, { radius: r, constrain: on, solid: col !== C.yellow });
    const m1 = mk(START.m1, C.yellow, 0.12), m2 = mk(START.m2, C.yellow, 0.12), ha = mk(START.a, C.green, 0.1), hb = mk(START.b, C.pink, 0.1);
    const line = k.dyn(M + 1, C.yellow, 1, true), rise = k.dyn(4, C.pink), la = k.label('A', css(C.green), { size: 0.7 }), lb = k.label('B', css(C.pink), { size: 0.7 });
    const closed = () => ha.p.distanceTo(hb.p) < 1e-9;
    return {
      hint: 'Bend the path with the yellow balls: the work stays put. Move an end, A or B, and it changes.',
      buttons: [{ label: () => closed() ? 'Open the path' : 'Close the loop', act: () => { if (closed()) on(hb.p.set(START.b[0], START.b[1], 0)); else hb.p.copy(ha.p); } }],
      s, m1, m2, ha, hb, get run() { return run; }, get pts() { return pts; },
      chart: () => ({ title: 'Work so far along the path', xlabel: 'Along the path', ylabel: 'Work', xmax: M, xticks: [{ i: 0, label: 'A' }, { i: M, label: 'B' }], ymin: -2, ymax: 2, yn: 4,
        series: [{ name: 'Work so far', color: css(C.yellow), ys: run }], lines: [{ y: s.gain, color: css(C.pink), name: 'Height of B above A' }] }),
      update() {
        const key = [m1, m2, ha, hb].map(h => h.p.x + ',' + h.p.y).join(); if (key === drawn) return; drawn = key;
        pts = curve([ha.p, m1.p, m2.p, hb.p]); run = work(pts); s.work = run[M]; s.gain = phi(hb.p.x, hb.p.y) - phi(ha.p.x, ha.p.y); s.length = 0;
        for (let i = 0; i <= M; i++) { line.put(i, v.set(pts[2 * i], pts[2 * i + 1], phi(pts[2 * i], pts[2 * i + 1]) + UP)); if (i) s.length += Math.hypot(pts[2 * i] - pts[2 * i - 2], pts[2 * i + 1] - pts[2 * i - 1]); } line.flush();
        // the pink post at B runs from the height of A to the height of B: the height gained
        rise.put(0, ha.p); rise.put(1, v.set(hb.p.x, hb.p.y, ha.p.z)); rise.put(2, v); rise.put(3, hb.p); rise.flush();
        la.position.copy(ha.p).z += 0.3; lb.position.copy(hb.p).z += 0.3; if (closed()) { la.position.x -= 0.16; lb.position.x += 0.16; } k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 560, y); };
        row('Height at A', fmt(phi(ha.p.x, ha.p.y), 3), 146, css(C.green)); row('Height at B', fmt(phi(hb.p.x, hb.p.y), 3), 198, css(C.pink)); row('Height gained from A to B', fmt(s.gain, 3), 250);
        row('Work along the path', fmt(s.work, 3), 302, css(C.yellow)); row('Length of the path', fmt(s.length), 354, '#9aa3b2');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const msg = closed() ? ['The path ends where it began, so no height is', 'gained and the work round the loop is zero.'] : ['Bend the path: its length changes and the work', 'does not. Only the two ends matter.'];
        ['The white arrows are the slope of the surface. They', 'point straight uphill, longer where it is steeper.', 'Work along a path adds up the climb, step by step,', 'so it equals the height gained.'].concat(msg).forEach((l, i) => x.fillText(l, 44, 412 + 36 * i + (i > 3 ? 10 : 0)));
      },
      reset() { on(m1.p.set(...START.m1, 0)); on(m2.p.set(...START.m2, 0)); on(ha.p.set(...START.a, 0)); on(hb.p.set(...START.b, 0)); k.dirty(); },
      test(T) {
        const o = {}, e = 1e-5, gain = () => phi(hb.p.x, hb.p.y) - phi(ha.p.x, ha.p.y);
        o.arrows_are_the_slope = [[0.3, -0.2], [-1.1, 0.8], [1.5, 1.2], [0.8, 0.6]].every(([x, y]) => { const g = grad(x, y); return T.near(g[0], (phi(x + e, y) - phi(x - e, y)) / (2 * e), 1e-7) && T.near(g[1], (phi(x, y + e) - phi(x, y - e)) / (2 * e), 1e-7); });
        o.work_is_height_gained = T.near(s.work, gain(), 1e-5) && Math.abs(s.work) > 0.3 && T.near(s.gain, gain(), 1e-12);
        const w0 = s.work, len0 = s.length; T.dragTo(m1, new V3(-1.7, 1.8, 0)); T.dragTo(m2, new V3(1.8, -1.7, 2)); T.step();
        o.bending_changes_nothing = T.near(s.work, w0, 1e-4) && s.length > len0 + 1.5 && T.near(m2.p.z, phi(1.8, -1.7) + UP, 1e-9);
        // the running total is the height above A at every point of the path, not only at the end
        o.work_so_far_is_height_so_far = run.every((w, i) => Math.abs(w - (phi(pts[2 * i], pts[2 * i + 1]) - phi(ha.p.x, ha.p.y))) < 1e-4) && run.length === M + 1;
        T.dragTo(hb, new V3(-0.9, -0.7, 0)); T.step(); o.moving_an_end_changes_it = T.near(s.work, gain(), 1e-4) && s.work < w0 - 0.5 && T.near(gain(), phi(-0.9, -0.7) - phi(...START.a), 1e-9);
        T.press(0); o.closed_loop_is_zero = T.near(s.work, 0, 1e-4) && s.gain === 0 && s.length > 3; T.press(0); o.opens_again = T.near(hb.p.x, START.b[0]) && T.near(s.work, gain(), 1e-4);
        // the same adding-up rule on a field with curl does depend on the path, so the agreement above is not built in
        const turn = (x, y) => [-y, x], sq = [0, 0, 1, 0, 1, 1, 0, 1, 0, 0]; o.a_turning_field_differs = T.near(work(sq, turn)[4], 2, 1e-12) && T.near(work(sq)[4], 0, 1e-3);
        T.dragTo(ha, new V3(-9, 9, 0)); o.kept_on_surface = T.near(ha.p.x, -LIM) && T.near(ha.p.y, LIM) && T.near(ha.p.z, phi(-LIM, LIM) + UP);
        return o;
      },
    };
  },
};
