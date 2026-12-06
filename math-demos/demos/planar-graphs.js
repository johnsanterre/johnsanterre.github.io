// Three houses, three wells: every house needs a line to every well. On a flat sheet two of the nine lines always
// cross, however the six nodes are placed. Roll the sheet into a torus, where a line may leave by one side and come
// back by the opposite side, and the crossings can all be removed.
import { THREE, C, css, rng, wrapText, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, RB = 1.2, RT = 0.6, TWO = 2 * Math.PI, SEG = 16, RIM = 0.47, frac = v => v - Math.floor(v);
// On the flat sheet a node stays inside a circle, so that three nodes can never be pushed into one straight edge.
const inRim = (u, w) => { const a = u - 0.5, b = w - 0.5, r = Math.hypot(a, b), c = r > RIM ? RIM / r : 1; return [0.5 + a * c, 0.5 + b * c]; };
// Nodes 0 to 2 are houses and 3 to 5 are wells. A node's place is [u, w] in the unit square.
export const LINES = []; for (let h = 0; h < 3; h++) for (let w = 3; w < 6; w++) LINES.push([h, w]);
export const ROWS = [[0.2, 0.78], [0.5, 0.78], [0.8, 0.78], [0.2, 0.22], [0.5, 0.22], [0.8, 0.22]];
// The best drawings: one crossing on the flat sheet; none on the torus, where the nodes sit on a slanted lattice (a honeycomb of three six-sided faces).
export const BEST = { flat: [[0.1, 0.5], [0.9, 0.5], [0.4, 0.4], [0.5, 0.6], [0.5, 0.1], [0.3, 0.85]], torus: [0, 2, 4, 1, 3, 5].map(i => [frac(0.05 + i / 6 + (i % 2) * 0.1), frac(0.1 + i / 3 + (i % 2) * 0.1)]) };
// A line from a to b: straight on the flat sheet; on the torus it takes the short way round in each direction.
export const run = (a, b, torus) => torus ? [b[0] - a[0] - Math.round(b[0] - a[0]), b[1] - a[1] - Math.round(b[1] - a[1])] : [b[0] - a[0], b[1] - a[1]];
// Where the piece from (ax, ay) along (dx, dy) meets the piece from (bx, by) along (ex, ey): how far along the first, or -1.
const onPiece = (px, py, ax, ay, dx, dy) => { const L = dx * dx + dy * dy, t = L > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0; return Math.hypot(px - ax - t * dx, py - ay - t * dy) < 1e-9 ? t : -1; };
function meet(ax, ay, dx, dy, bx, by, ex, ey) {
  const den = dx * ey - dy * ex, qx = bx - ax, qy = by - ay;
  if (Math.abs(den) > 1e-12) { const s = (qx * ey - qy * ex) / den, t = (qx * dy - qy * dx) / den; return s >= -1e-9 && s <= 1 + 1e-9 && t >= -1e-9 && t <= 1 + 1e-9 ? s : -1; }
  // parallel pieces, or a piece that is a single point: they meet only where an end of one lies on the other
  const s0 = onPiece(bx, by, ax, ay, dx, dy), s1 = onPiece(bx + ex, by + ey, ax, ay, dx, dy); if (s0 >= 0) return s0; if (s1 >= 0) return s1;
  return onPiece(ax, ay, bx, by, ex, ey) >= 0 ? 0 : onPiece(ax + dx, ay + dy, bx, by, ex, ey) >= 0 ? 1 : -1;
}
// Every place where two lines that share no node meet, as [u, w]. Touching counts, so no drawing can cheat.
export function crossings(P, torus) {
  const out = [], shifts = torus ? [-1, 0, 1] : [0];
  for (let p = 0; p < 9; p++) for (let q = p + 1; q < 9; q++) {
    const [a, b] = LINES[p], [c, d] = LINES[q]; if (a === c || b === d) continue; const d1 = run(P[a], P[b], torus), d2 = run(P[c], P[d], torus);
    for (const i of shifts) for (const j of shifts) { const s = meet(P[a][0], P[a][1], d1[0], d1[1], P[c][0] + i, P[c][1] + j, d2[0], d2[1]); if (s >= 0) out.push([P[a][0] + s * d1[0], P[a][1] + s * d1[1]]); }
  }
  return out;
}
export default {
  id: 'planar-graphs', group: 'Graphs and counting', title: 'Three houses, three wells', blurb: 'Nine lines that must cross, until the sheet is a torus.',
  create(k) {
    const s = { torus: false, tau: 0, n: 0, best: 99 }, P = ROWS.map(p => p.slice()), f = new V3(), g = new V3(); let drawn = -1;
    // a point of the sheet: flat at tau = 0, rolled into the torus at tau = 1
    const pos = (u, w, out, tau = s.tau) => { const a = TWO * u, b = TWO * w, r = RB + RT * Math.cos(b); f.set(-1.8 + 3.6 * frac(u), 0, -1.8 + 3.6 * frac(w)); return out.set(r * Math.cos(a), -RT * Math.sin(b), r * Math.sin(a)).lerp(f, 1 - tau); };
    const read = v => s.torus ? [frac(Math.atan2(v.z, v.x) / TWO), frac(Math.atan2(-v.y, Math.hypot(v.x, v.z) - RB) / TWO)] : inRim((v.x + 1.8) / 3.6, (v.z + 1.8) / 3.6);
    const hs = P.map((p, i) => k.handle(pos(p[0], p[1], new V3()), i < 3 ? C.pink : C.blue, { radius: 0.14, solid: true, constrain: v => { const q = read(v); P[i][0] = q[0]; P[i][1] = q[1]; return pos(q[0], q[1], v, s.torus ? 1 : 0); } }));
    const sheet = k.param(48, 24, C.teal, { opacity: 0.2, everyU: 4, everyV: 4, wire: 0.2 }), lines = k.dyn(9 * SEG * 2, C.white), dots = []; for (let i = 0; i < 18; i++) dots.push(k.ball(C.red, 0.075));
    const rim = []; for (let i = 0; i < 64; i++) rim.push(3.6 * RIM * Math.cos(TWO * i / 64), 0, 3.6 * RIM * Math.sin(TWO * i / 64), 3.6 * RIM * Math.cos(TWO * (i + 1) / 64), 0, 3.6 * RIM * Math.sin(TWO * (i + 1) / 64));
    const ring = k.add(k.segs(rim, 0xffffff, 0.3));
    const load = set => { set.forEach((p, i) => { P[i][0] = p[0]; P[i][1] = p[1]; }); s.best = 99; k.dirty(); };
    return {
      hint: 'Grab a pink house or a blue well and slide it over the sheet. Red balls mark the crossings.',
      buttons: [{ label: () => s.torus ? 'Flat sheet' : 'Make a torus', act: () => { s.torus = !s.torus; s.best = 99; if (!s.torus) P.forEach(p => { [p[0], p[1]] = inRim(p[0], p[1]); }); } }, { label: () => 'Untangle', act: () => load(s.torus ? BEST.torus : BEST.flat) }],
      s, hs, P,
      update(dt) {
        s.tau = s.torus ? Math.min(1, s.tau + dt / 0.5) : Math.max(0, s.tau - dt / 0.5);
        if (s.tau !== drawn) { drawn = s.tau; sheet.set((u, w, out) => pos(u * 0.999999, w * 0.999999, out)); ring.visible = s.tau === 0; }
        const X = crossings(P, s.torus); s.n = X.length; s.best = Math.min(s.best, s.n); let n = 0;
        for (const [a, b] of LINES) { const d = run(P[a], P[b], s.torus); for (let i = 0; i < SEG; i++) {
          const u0 = P[a][0] + d[0] * i / SEG, w0 = P[a][1] + d[1] * i / SEG, u1 = P[a][0] + d[0] * (i + 1) / SEG, w1 = P[a][1] + d[1] * (i + 1) / SEG;
          if (s.tau < 1 && (Math.floor(u0) !== Math.floor(u1) || Math.floor(w0) !== Math.floor(w1))) continue;      // while flat, a line that goes round is cut at the edge
          lines.put(n++, pos(u0, w0, g)); lines.put(n++, pos(u1, w1, g)); } }
        lines.flush(n); dots.forEach((d, i) => { d.visible = i < X.length; if (d.visible) pos(X[i][0], X[i][1], d.position); });
        hs.forEach((h, i) => { if (!h.held) pos(P[i][0], P[i][1], h.p); }); k.dirty();
      },
      draw(x) {
        x.font = '58px ' + SERIF; x.fillStyle = css(s.n ? C.red : C.green); x.fillText('Crossings: ' + s.n, 44, 170);
        const row = (label, text, y) => { x.font = '38px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(label, 44, y); x.fillText(text, 440, y); };
        row('Fewest so far', String(s.best), 240); row('The sheet is', s.torus ? 'a torus' : 'flat', 294);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        wrapText(x, !s.torus ? 'Each pink house needs a line to all three blue wells. Move the nodes anywhere: when a node passes over a line, the count changes by two or not at all. It began odd, so it stays odd and can never reach zero. One crossing is the best a flat sheet allows.'
          : s.n ? 'The sheet is rolled up and its opposite sides are glued, so a line may leave by one side and come back by the other. Each line takes the short way round. That extra room is enough to remove every crossing.'
          : 'No crossings. On a torus all three houses reach all three wells, because a line can go round the tube or through the hole where a flat sheet has only an edge.', 44, 366, 690, 38);
      },
      reset() { s.torus = false; s.tau = 0; load(ROWS); },
      test(T) {
        const o = {}, r = rng(7), side = (ox, oy, dx, dy, px, py) => Math.sign(dx * (py - oy) - dy * (px - ox));
        // a second count, by which side of each line the other line's ends lie on, over a wider set of copies of the square
        const count2 = (Q, torus) => { let n = 0; const sh = torus ? [-2, -1, 0, 1, 2] : [0]; for (let p = 0; p < 9; p++) for (let q = p + 1; q < 9; q++) { const [a, b] = LINES[p], [c, d] = LINES[q]; if (a === c || b === d) continue; const d1 = run(Q[a], Q[b], torus), d2 = run(Q[c], Q[d], torus);
          for (const i of sh) for (const j of sh) { const bx = Q[c][0] + i, by = Q[c][1] + j; if (side(Q[a][0], Q[a][1], d1[0], d1[1], bx, by) * side(Q[a][0], Q[a][1], d1[0], d1[1], bx + d2[0], by + d2[1]) < 0 && side(bx, by, d2[0], d2[1], Q[a][0], Q[a][1]) * side(bx, by, d2[0], d2[1], Q[a][0] + d1[0], Q[a][1] + d1[1]) < 0) n++; } } return n; };
        const rand = () => LINES.slice(0, 6).map(() => [r(), r()]);
        T.step(); o.two_rows_cross_nine_times = s.n === 9 && count2(P, false) === 9 && dots.filter(d => d.visible).length === 9;
        let agree = true, odd = true, least = 99, zeroOnTorus = 0; for (let i = 0; i < 1500; i++) { const Q = rand(), a = crossings(Q, false).length, b = crossings(Q, true).length; if (a !== count2(Q, false) || b !== count2(Q, true)) agree = false; if (a % 2 === 0) odd = false; least = Math.min(least, a); if (b === 0) zeroOnTorus++; }
        o.counts_agree_with_a_second_method = agree; o.flat_count_is_always_odd = odd && least === 1; o.torus_count_can_be_zero = zeroOnTorus > 0;
        const pile = LINES.slice(0, 6).map(() => [0.3, 0.3]), onLine = [[0.2, 0.2], [0.8, 0.5], [0.3, 0.8], [0.8, 0.8], [0.5, 0.5], [0.2, 0.6]];
        o.touching_counts_as_crossing = crossings(pile, false).length === 18 && crossings(onLine, false).length > count2(onLine, false) && crossings(BEST.flat.map((p, i) => i === 2 ? BEST.flat[3] : p), false).length >= 1;
        o.euler_rule = LINES.length > 2 * 6 - 4 && LINES.length <= 2 * 6;      // no triangles: a flat drawing has at most 2V - 4 lines, a torus drawing at most 2V
        T.press(1); o.best_flat_drawing_has_one = s.n === 1 && count2(P, false) === 1 && s.best === 1;
        T.dragTo(hs[0], new V3(-1.0, 0.7, 1.1)); T.dragTo(hs[1], new V3(5, 0, 5)); T.step(); o.node_stays_on_the_sheet = T.near(hs[0].p.y, 0) && T.near(P[0][0], 0.8 / 3.6) && T.near(Math.hypot(P[1][0] - 0.5, P[1][1] - 0.5), RIM) && s.n === count2(P, false) && s.n % 2 === 1;
        T.press(0); T.step(14); o.rolling_up = s.torus && s.tau > 0.3 && s.tau < 0.8; T.step(17);
        o.nodes_ride_on_the_torus = s.tau === 1 && hs.every(h => T.near(Math.hypot(Math.hypot(h.p.x, h.p.z) - RB, h.p.y), RT, 1e-6)) && s.n === count2(P, true);
        T.press(1); o.torus_drawing_has_none = s.n === 0 && count2(P, true) === 0 && dots.every(d => !d.visible) && crossings(P, false).length > 0;
        T.dragTo(hs[4], new V3(0.3, -2, 1.6)); T.step(); o.node_stays_on_the_torus = T.near(Math.hypot(Math.hypot(hs[4].p.x, hs[4].p.z) - RB, hs[4].p.y), RT, 1e-6) && s.n === count2(P, true);
        T.press(0); T.step(); o.flat_again = !s.torus && s.tau < 1 && P.every(p => Math.hypot(p[0] - 0.5, p[1] - 0.5) <= RIM + 1e-9) && s.n === count2(P, false) && s.n % 2 === 1;
        return o;
      },
    };
  },
};
