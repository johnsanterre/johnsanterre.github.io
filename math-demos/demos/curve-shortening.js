// Curve shortening: every point of a closed curve moves toward the inside of its own bend, at a speed equal to the
// curvature there. Sharp bends flatten first, the curve rounds out, and the area inside a loop that does not cross
// itself falls at the steady rate 2π whatever its shape, so the loop vanishes at the time (starting area) / 2π. The stack above the floor is the curve's history: height is time.
import { THREE, C, css, fmt, niceCeil, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 128, NH = 8, RMIN = 0.45, RMAX = 1.9, TWO = 2 * Math.PI, RINGS = 11, CAP = 400, GONE = 0.004, SECONDS = 8, NCH = 60;
const SHAPES = [{ name: 'Star', r: [1.7, 0.8, 1.6, 0.7, 1.75, 0.9, 1.5, 0.75] }, { name: 'Bean', r: [1.8, 1.3, 0.6, 1.2, 1.7, 1.4, 0.55, 1.3] }, { name: 'Circle', r: [1.4, 1.4, 1.4, 1.4, 1.4, 1.4, 1.4, 1.4] }];
// A closed curve round the origin through the given radii, as n points; between two radii the radius is blended smoothly.
// Every radius stays positive, so the curve never crosses itself.
export function outline(r, n = N) {
  const P = { x: new Float64Array(n), y: new Float64Array(n), vx: new Float64Array(n), vy: new Float64Array(n) }, m = r.length;
  for (let i = 0; i < n; i++) { const u = m * i / n, j = Math.floor(u), t = u - j, a = r[(j + m - 1) % m], b = r[j % m], c = r[(j + 1) % m], d = r[(j + 2) % m], rad = 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); P.x[i] = rad * Math.cos(TWO * i / n); P.y[i] = rad * Math.sin(TWO * i / n); }
  return P;
}
export function area(P) { let A = 0; const n = P.x.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += P.x[i] * P.y[j] - P.x[j] * P.y[i]; } return A / 2; }
export function length(P) { let L = 0; const n = P.x.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; L += Math.hypot(P.x[j] - P.x[i], P.y[j] - P.y[i]); } return L; }
// One step of the flow, of at most dtMax; it returns the time it took. Each corner moves along its curvature vector, the change of
// the unit tangent per unit length, scaled so that the area falls by exactly (turning angle) × dt. It also slides along the line
// through its two neighbours toward their middle, which keeps the points evenly spread and cannot change the area.
export function flowStep(P, dtMax) {
  const { x, y, vx, vy } = P, n = x.length; let hmin = Infinity;
  for (let i = 0; i < n; i++) { const b = (i + 1) % n; hmin = Math.min(hmin, Math.hypot(x[b] - x[i], y[b] - y[i])); }
  const dt = Math.min(dtMax, 0.2 * hmin * hmin), w = 0.25 * dt / (0.2 * hmin * hmin);
  for (let i = 0; i < n; i++) {
    const a = (i + n - 1) % n, b = (i + 1) % n, ax = x[i] - x[a], ay = y[i] - y[a], bx = x[b] - x[i], by = y[b] - y[i], la = Math.hypot(ax, ay), lb = Math.hypot(bx, by), tax = ax / la, tay = ay / la, tbx = bx / lb, tby = by / lb;
    const sn = tax * tby - tay * tbx, th = Math.atan2(sn, tax * tbx + tay * tby), m = 2 * (Math.abs(sn) < 1e-9 ? 1 : th / sn) / (la + lb), cx = x[b] - x[a], cy = y[b] - y[a], sl = w * (lb - la) / (Math.hypot(cx, cy) || 1);
    vx[i] = dt * m * (tbx - tax) + sl * cx; vy[i] = dt * m * (tby - tay) + sl * cy;
  }
  for (let i = 0; i < n; i++) { x[i] += vx[i]; y[i] += vy[i]; }
  return dt;
}
export default {
  id: 'curve-shortening', group: 'Curves and surfaces', title: 'Curve shortening', blurb: 'A wiggly loop rounds out, shrinks and vanishes on time.',
  create(k) {
    k.refGrid(2);
    const s = { shape: 0, run: false, gone: false, t: 0, tEnd: 0, A0: 0, T0: 0, area: 0, len: 0, round: 1, rings: 0, key: '' }, p = new V3(), hist = [];
    const rails = [], hs = []; for (let i = 0; i < NH; i++) { const a = TWO * i / NH, rl = k.rail(new V3(RMIN * Math.cos(a), RMIN * Math.sin(a), 0), new V3(RMAX * Math.cos(a), RMAX * Math.sin(a), 0)); rails.push(rl); hs.push(k.handle(rl.at(0.5), C.blue, { radius: 0.1, constrain: rl.constrain })); }
    const radii = () => hs.map((h, i) => RMIN + (RMAX - RMIN) * rails[i].t(h.p)), load = n => { s.shape = n; SHAPES[n].r.forEach((r, i) => hs[i].p.copy(rails[i].at((r - RMIN) / (RMAX - RMIN)))); s.key = ''; };
    const first = k.dyn(N + 1, C.blue, 1, true), now = k.dyn(N + 1, C.yellow, 1, true), stack = k.dyn(RINGS * N * 2, C.yellow, 0.4), lid = k.quad(C.pink, 0.1); let P = outline(SHAPES[0].r);
    const put = (d, z) => { for (let i = 0; i <= N; i++) d.put(i, p.set(P.x[i % N], P.y[i % N], z)); d.flush(); };
    const start = () => { P = outline(radii()); s.A0 = s.area = area(P); s.len = length(P); s.round = s.len * s.len / (4 * Math.PI * s.area); s.T0 = s.A0 / TWO; s.t = 0; s.tEnd = 0; s.run = false; s.gone = false; s.rings = 0; hist.length = 0; hist.push(s.A0); stack.flush(0); put(first, 0); put(now, 0.004); now.obj.visible = true;
      const z = s.T0; lid.set(new V3(-1, -1, z), new V3(1, -1, z), new V3(1, 1, z), new V3(-1, 1, z)); k.dirty(); };
    // Run the flow for a stretch of time, in as many small steps as it needs (at most CAP in one call).
    const flow = time => { let left = time; for (let n = 0; n < CAP && left > 1e-15 && s.area > GONE; n++) { const d = flowStep(P, left); left -= d; s.t += d; s.area = area(P);
      if (s.rings < RINGS && s.t >= (s.rings + 1) * s.T0 / (RINGS + 1)) { for (let i = 0; i < N; i++) { stack.put((s.rings * N + i) * 2, p.set(P.x[i], P.y[i], s.t)); stack.put((s.rings * N + i) * 2 + 1, p.set(P.x[(i + 1) % N], P.y[(i + 1) % N], s.t)); } s.rings++; stack.flush(s.rings * N * 2); }
      while (hist.length <= NCH && s.t >= hist.length * s.T0 / NCH) hist.push(s.area); }
      s.len = length(P); s.round = s.len * s.len / (4 * Math.PI * s.area); put(now, s.t);
      if (s.area <= GONE) { s.gone = true; s.run = false; s.tEnd = s.t + s.area / TWO; now.obj.visible = false; while (hist.length <= NCH) hist.push(0); } k.dirty();
    };
    load(0);
    return {
      hint: 'Press Flow. Slide a blue ball along its rail to reshape the starting curve.',
      buttons: [{ label: () => s.gone ? 'Flow again' : s.run ? 'Pause' : 'Flow', act: () => { if (s.gone) { start(); s.run = true; } else s.run = !s.run; } }, { label: () => SHAPES[(s.shape + 1) % SHAPES.length].name, act: () => load((s.shape + 1) % SHAPES.length) }],
      s, hs, rails, now, hist, get P() { return P; },
      chart: () => ({ title: 'Area inside the curve', xlabel: 'Time', ylabel: 'Area', ymin: 0, ymax: niceCeil(s.A0), xmax: NCH, xticks: [0, 15, 30, 45, 60].map(i => ({ i, label: fmt(s.T0 * i / NCH) })),
        series: [{ name: 'Steady fall at the rate 2π', color: css(C.pink), ys: Array.from({ length: NCH + 1 }, (_, i) => s.A0 * (1 - i / NCH)), faint: true }, { name: 'Measured', color: css(C.yellow), ys: hist }] }),
      update(dt) {
        const key = hs.map(h => h.p.x.toFixed(5) + h.p.y.toFixed(5)).join(); if (key !== s.key) { s.key = key; start(); }
        if (s.run && !s.gone) flow(dt * s.T0 / SECONDS);
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        row('Area inside the curve', fmt(s.area, 3), 138, css(C.yellow)); row('Length of the curve', fmt(s.len, 3), 184, css(C.yellow)); row('Roundness (a circle is 1)', fmt(s.round, 3), 230); row('Time so far', fmt(s.gone ? s.tEnd : s.t, 3), 276); row('Starting area ÷ 2π', fmt(s.T0, 3), 322, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Every point moves toward the inside of its own bend,', 'at a speed equal to the curvature there. Sharp bends', 'flatten first, and length² ÷ (4π area) falls toward 1.', 'For a loop that does not cross itself the area falls', 'at the steady rate 2π, so it vanishes at the time', 'area ÷ 2π: the pink lid. Height in the stack is time.'].forEach((t, i) => x.fillText(t, 44, 376 + 37 * i));
        x.fillStyle = '#e8eaee'; x.fillText(s.gone ? 'Gone at time ' + fmt(s.tEnd, 3) + ', as the starting area foretold.' : s.run ? 'Flowing.' : s.t > 0 ? 'Paused.' : 'The blue curve is the start. Press Flow.', 44, 606);
      },
      reset() { load(0); s.run = false; k.dirty(); },
      test(T) {
        const o = {}, shoelace = d => { let A = 0; for (let i = 0; i < N; i++) A += (d.arr[i * 3] * d.arr[i * 3 + 4] - d.arr[i * 3 + 3] * d.arr[i * 3 + 1]) / 2; return A; }; T.step();
        // the starting area again, as 128 thin triangles from the centre (half the product of two radii and the sine of the angle between them), and the vanishing time it predicts
        const q = outline(SHAPES[0].r), rad = i => Math.hypot(q.x[i % N], q.y[i % N]); let A = 0; for (let i = 0; i < N; i++) A += 0.5 * rad(i) * rad(i + 1) * Math.sin(TWO / N);
        o.starting_area = T.near(s.A0, A, 1e-9) && T.near(s.T0, A / TWO, 1e-9) && T.near(shoelace(now), s.A0, 1e-5) && !s.run && A > 4;
        T.press(0); T.step(3); o.flow_button = s.run && T.near(s.t, 4 * s.T0 / (60 * SECONDS), 1e-9) && s.area < s.A0; T.press(0); const t1 = s.t; T.step(2); o.pause_holds = !s.run && s.t === t1;
        // the rest of the flow is run here in sixteen stretches without drawing each frame
        let law = true, shorter = true, len = s.len, round0 = s.round, err = 0; for (let i = 0; i < 16; i++) { flow(s.T0 / 20); err = Math.max(err, Math.abs(s.area - (s.A0 - TWO * s.t))); if (!T.near(shoelace(now), s.area, 1e-5)) law = false; if (s.len > len) shorter = false; len = s.len; }
        o.area_falls_at_two_pi = law && err < 5e-3 && s.t > 0.8 * s.T0 && T.near(s.area, s.A0 - TWO * s.t, 5e-3) && s.area < 0.2 * s.A0; o.length_only_falls = shorter; o.rounds_out = round0 > 1.3 && s.round < 1.01 && T.near(s.round, s.len * s.len / (4 * Math.PI * s.area), 1e-12);
        for (let i = 0; i < 200 && !s.gone; i++) flow(s.T0 / 20); T.step();
        o.vanishes_on_time = s.gone && !s.run && T.near(s.tEnd, s.A0 / TWO, 2e-3) && T.near(s.tEnd, A / TWO, 2e-3) && s.rings === RINGS;
        o.curve_on_chart = hist.length === NCH + 1 && hist.every((v, i) => Math.abs(v - s.A0 * (1 - i / NCH)) < 0.03 * s.A0);
        // a circle of radius r shrinks as r² = r0² − 2t
        T.press(1); T.press(1); T.step(); const A1 = s.A0; for (let i = 0; i < 12; i++) flow(0.03); let rmin = 9, rmax = 0; for (let i = 0; i < N; i++) { const r = Math.hypot(P.x[i], P.y[i]); rmin = Math.min(rmin, r); rmax = Math.max(rmax, r); }
        o.circle_shrinks_by_formula = s.shape === 2 && T.near(A1, N / 2 * Math.sin(TWO / N) * 1.96, 1e-9) && s.t > 0.3 && T.near(rmin, Math.sqrt(1.96 - 2 * s.t), 1e-3) && T.near(rmax, rmin, 1e-9);
        T.dragTo(hs[0], new V3(0.2, 1, 1)); T.step(); o.ball_stays_on_rail = T.near(hs[0].p.x, RMIN, 1e-9) && T.near(hs[0].p.y, 0, 1e-9) && hs[0].p.z === 0 && s.t === 0 && !s.run && s.A0 < A1 && T.near(s.T0, s.A0 / TWO, 1e-12) && T.near(shoelace(first), s.A0, 1e-5);
        // the solver on its own: one small step of a 16-sided ring moves each corner inward by dt / r
        const ring = outline([1, 1, 1, 1], 16), d = flowStep(ring, 1e-4); o.one_step_of_a_ring = T.near(d, 1e-4, 1e-12) && T.near(Math.hypot(ring.x[3], ring.y[3]), 1 - 1e-4 * (Math.PI / 8) / Math.sin(Math.PI / 8), 1e-9);
        return o;
      },
    };
  },
};
