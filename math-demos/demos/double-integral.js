// Double integral: the volume under a surface over a rectangle of the floor, built from columns.
// Finer columns close in on the exact value, and the viewer moves two opposite corners of the rectangle.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, LIM = 1.8, NS = [1, 2, 4, 8, 16], I0 = 2, CA = [1.3, 0.9], CB = [-1.2, -1.0];
export const f = (x, y) => 1.1 + 0.6 * Math.sin(1.6 * x) * Math.cos(1.3 * y);
// the exact volume over x0..x1 by y0..y1: integrate along x, then along y
export const exact = (x0, x1, y0, y1) => 1.1 * (x1 - x0) * (y1 - y0) + 0.6 * (Math.cos(1.6 * x0) - Math.cos(1.6 * x1)) / 1.6 * (Math.sin(1.3 * y1) - Math.sin(1.3 * y0)) / 1.3;
// n by n columns, each as tall as the surface above the middle of its base
export function columns(x0, x1, y0, y1, n) { const hx = (x1 - x0) / n, hy = (y1 - y0) / n; let s = 0; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) s += f(x0 + (a + 0.5) * hx, y0 + (b + 0.5) * hy) * hx * hy; return s; }
export default {
  id: 'double-integral', group: 'Calculus', title: 'Double integral', blurb: 'Columns over a rectangle close in on the volume.',
  create(k) {
    k.refGrid(2); k.surface(f, { opacity: 0.3, every: 4 });
    const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), new THREE.MeshLambertMaterial({ color: C.blue, emissive: C.blue, emissiveIntensity: 0.12 }), 256); boxes.frustumCulled = false; k.add(boxes);
    const floor = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = 0; return v; };
    const ha = k.handle(new V3(CA[0], CA[1], 0), C.yellow, { radius: 0.13, constrain: floor }), hb = k.handle(new V3(CB[0], CB[1], 0), C.yellow, { radius: 0.13, constrain: floor });
    const edge = k.dyn(8, C.yellow, 1), s = { i: I0, n: NS[I0], x0: 0, x1: 0, y0: 0, y1: 0, sum: 0, exact: 0, sums: [] }, M = new THREE.Matrix4(), p = new V3(); let built = '';
    function build() {
      const { x0, x1, y0, y1, n } = s, hx = (x1 - x0) / n, hy = (y1 - y0) / n, thin = hx < 1e-9 || hy < 1e-9; let c = 0;
      if (!thin) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const x = x0 + (a + 0.5) * hx, y = y0 + (b + 0.5) * hy; M.makeScale(hx * 0.94, hy * 0.94, f(x, y)).setPosition(x, y, 0); boxes.setMatrixAt(c++, M); }
      boxes.count = c; boxes.instanceMatrix.needsUpdate = true; NS.forEach((m, j) => { s.sums[j] = columns(x0, x1, y0, y1, m); }); s.sum = s.sums[s.i]; s.exact = exact(x0, x1, y0, y1);
      [[x0, y0], [x1, y0], [x1, y0], [x1, y1], [x1, y1], [x0, y1], [x0, y1], [x0, y0]].forEach(([x, y], j) => edge.put(j, p.set(x, y, 0.008))); edge.flush(); k.dirty();
    }
    return {
      hint: 'Carry either yellow ball over the floor to move a corner of the rectangle. Finer makes more columns.',
      buttons: [{ label: () => 'Finer', act: () => { s.i = Math.min(NS.length - 1, s.i + 1); } }, { label: () => 'Coarser', act: () => { s.i = Math.max(0, s.i - 1); } }],
      s, ha, hb, boxes,
      chart: () => { const d = Math.max(0.01, 1.25 * Math.max(...s.sums.map(v => Math.abs(v - s.exact)))); return { title: 'Columns against the exact volume', xlabel: 'Columns along each side', ylabel: 'Volume', ymin: s.exact - d, ymax: s.exact + d, xmax: NS.length - 1,
        xticks: NS.map((n, i) => ({ i, label: String(n) })), series: [{ name: 'Volume of the columns', color: css(C.blue), ys: s.sums, dots: true, mark: s.i }], lines: [{ y: s.exact, color: css(C.yellow), name: 'Exact volume' }] }; },
      update() {
        floor(ha.p); floor(hb.p); s.x0 = Math.min(ha.p.x, hb.p.x); s.x1 = Math.max(ha.p.x, hb.p.x); s.y0 = Math.min(ha.p.y, hb.p.y); s.y1 = Math.max(ha.p.y, hb.p.y); s.n = NS[s.i];
        const key = [s.x0, s.x1, s.y0, s.y1, s.n].join(); if (key !== built) { built = key; build(); }
      },
      draw(x) {
        x.font = '32px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('z = 1.1 + 0.6 sin(1.6x) cos(1.3y)', 44, 136);
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 430, y); };
        row('Rectangle', fmt(s.x1 - s.x0) + ' by ' + fmt(s.y1 - s.y0), 196); row('Columns', s.n + ' × ' + s.n + ' = ' + s.n * s.n, 248); row('Volume of the columns', fmt(s.sum, 4), 300, css(C.blue));
        row('Exact volume', fmt(s.exact, 4), 352, css(C.yellow)); row('Difference', fmt(s.sum - s.exact, 4), 404, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (boxes.count === 0 ? ['The rectangle has no area, so there is no volume', 'over it. Pull the corners apart.']
          : ['Each column stands on a small piece of the rectangle', 'and is as tall as the surface above its middle.', 'The double integral is the value these sums close in', 'on as the columns get thinner. Twice as many each', 'way leaves about a quarter of the difference.']).forEach((l, i) => x.fillText(l, 44, 452 + 38 * i));
      },
      reset() { s.i = I0; ha.p.set(CA[0], CA[1], 0); hb.p.set(CB[0], CB[1], 0); k.dirty(); },
      test(T) {
        const o = {}, F = (x, y) => 1.1 + 0.6 * Math.sin(1.6 * x) * Math.cos(1.3 * y);
        const fine = (x0, x1, y0, y1) => { const n = 400, hx = (x1 - x0) / n, hy = (y1 - y0) / n; let t = 0; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) t += F(x0 + (a + 0.5) * hx, y0 + (b + 0.5) * hy); return t * hx * hy; };   // 160,000 tiny columns
        T.step(); let sum = 0; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) sum += F(-1.2 + (a + 0.5) * 0.625, -1.0 + (b + 0.5) * 0.475) * 0.625 * 0.475;
        o.start = s.n === 4 && boxes.count === 16 && T.near(s.sum, sum, 1e-9) && T.near(s.exact, fine(-1.2, 1.3, -1.0, 0.9), 1e-4);
        const d4 = Math.abs(s.sum - s.exact); T.press(0); T.press(0); o.finest = s.n === 16 && boxes.count === 256 && Math.abs(s.sum - s.exact) < d4 / 10 && T.near((s.sums[3] - s.exact) / (s.sums[4] - s.exact), 4, 0.05);
        T.press(0); o.finer_stops = s.n === 16; for (let i = 0; i < 4; i++) T.press(1); o.one_column = s.n === 1 && boxes.count === 1 && T.near(s.sum, F(0.05, -0.05) * 2.5 * 1.9, 1e-9); T.press(1); o.coarser_stops = s.n === 1;
        T.dragTo(ha, new V3(-1.5, -1.6, 1)); T.dragTo(hb, new V3(0.5, 0.2, 0.4)); T.step(); o.corners_swap = T.near(ha.p.z, 0) && T.near(s.x0, -1.5) && T.near(s.y1, 0.2) && T.near(s.exact, fine(-1.5, 0.5, -1.6, 0.2), 1e-4);
        o.splits_add_up = T.near(exact(-1.5, 0.5, -1.6, 0.2), exact(-1.5, -0.3, -1.6, 0.2) + exact(-0.3, 0.5, -1.6, -0.9) + exact(-0.3, 0.5, -0.9, 0.2), 1e-12);
        T.dragTo(hb, new V3(-1.5, 1, 0)); T.step(); o.no_width_no_volume = boxes.count === 0 && T.near(s.exact, 0, 1e-9) && T.near(s.sum, 0, 1e-9);
        T.dragTo(hb, new V3(9, 9, 0)); T.step(); o.kept_on_floor = T.near(hb.p.x, LIM) && T.near(hb.p.y, LIM) && T.near(s.exact, fine(-1.5, LIM, -1.6, LIM), 1e-4);
        return o;
      },
    };
  },
};
