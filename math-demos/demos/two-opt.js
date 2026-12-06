// Travelling salesman by 2-opt: a round trip through ten points on a wall. One swap takes two edges out of the tour
// and joins the same four points the other way round. Two edges that cross can always be swapped for a shorter
// pair, so the swaps undo every crossing, and they stop at a tour no single swap improves.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 10, LIM = 1.8, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const tourLength = (pts, tour) => tour.reduce((s, a, i) => s + d(pts[a], pts[tour[(i + 1) % tour.length]]), 0);
// The best single swap: take out the edges that leave places i and j of the tour, and join their four ends the
// other way, which turns the stretch of the tour between them back to front. gain is the length it saves.
export function bestSwap(pts, tour) {
  const n = tour.length; let best = null;
  for (let i = 0; i < n - 2; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; const a = pts[tour[i]], b = pts[tour[i + 1]], c = pts[tour[j]], e = pts[tour[(j + 1) % n]], gain = d(a, b) + d(c, e) - d(a, c) - d(b, e); if (gain > 1e-9 && (!best || gain > best.gain)) best = { i, j, gain }; }
  return best;
}
export const applySwap = (tour, i, j) => tour.slice(0, i + 1).concat(tour.slice(i + 1, j + 1).reverse(), tour.slice(j + 1));
const turn = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
export const cross = (a, b, c, e) => turn(a, b, c) * turn(a, b, e) < 0 && turn(c, e, a) * turn(c, e, b) < 0;
export function crossings(pts, tour) { const n = tour.length; let m = 0; for (let i = 0; i < n - 2; i++) for (let j = i + 2; j < n; j++) if (!(i === 0 && j === n - 1) && cross(pts[tour[i]], pts[tour[i + 1]], pts[tour[j]], pts[tour[(j + 1) % n]])) m++; return m; }
// The shortest tour of all, by trying every order and giving up on a partial trip once it is already too long.
export function shortest(pts, bound = Infinity) {
  const n = pts.length, used = new Array(n).fill(false); let best = bound + 1e-9; used[0] = true;
  (function go(at, count, len) { if (len >= best) return; if (count === n) { best = Math.min(best, len + d(pts[at], pts[0])); return; } for (let i = 1; i < n; i++) if (!used[i]) { used[i] = true; go(i, count + 1, len + d(pts[at], pts[i])); used[i] = false; } })(0, 1, 0);
  return best;
}
function scatter(seed) { const r = rng(seed), out = []; while (out.length < N) { const p = [(r() * 2 - 1) * 1.7, (r() * 2 - 1) * 1.7]; if (out.every(q => d(p, q) > 0.55)) out.push(p); } return out; }
export default {
  id: 'two-opt', group: 'Optimization', title: 'Travelling salesman', blurb: 'Uncross a round trip two edges at a time.',
  create(k) {
    k.add(k.segs([-2, 0, -2, 2, 0, -2, 2, 0, -2, 2, 0, 2, 2, 0, 2, -2, 0, 2, -2, 0, 2, -2, 0, -2], 0x9aa3b2, 0.4));
    const s = { swaps: 0, shuffles: 0, len: 0, cross: 0, next: null, settled: false, opt: 0, known: false }, hist = [], HOME = scatter(12); let tour = HOME.map((_, i) => i), key = '';
    const onWall = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.z = Math.max(-LIM, Math.min(LIM, v.z)); v.y = 0; return v; };
    const hs = HOME.map(p => k.handle(new V3(p[0], 0, p[1]), C.blue, { radius: 0.1, solid: true, constrain: onWall })), P = () => hs.map(h => [h.p.x, h.p.z]);
    // edges are thin rods, so they can be seen from across a room
    const UP = new V3(0, 1, 0), dir = new V3(), rod = (color, r) => { const m = k.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8), new THREE.MeshBasicMaterial({ color }))); m.put = (a, b, y) => { dir.set(b[0] - a[0], 0, b[1] - a[1]); const L = dir.length(); m.visible = L > 1e-6; if (!m.visible) return; m.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2); m.quaternion.setFromUnitVectors(UP, dir.divideScalar(L)); m.scale.set(1, L, 1); }; return m; };
    const edges = HOME.map(() => rod(C.yellow, 0.018)), outs = [rod(C.red, 0.03), rod(C.red, 0.03)], ins = [rod(C.green, 0.022), rod(C.green, 0.022)];
    const swap = () => { const b = bestSwap(P(), tour); if (!b) return; tour = applySwap(tour, b.i, b.j); s.swaps++; hist[s.swaps] = tourLength(P(), tour); };
    return {
      hint: 'Press Swap to make the best swap (red out, green in). Grab any blue point and move it.',
      buttons: [{ label: () => s.settled ? 'Settled' : 'Swap', act: swap }, { label: () => 'Shuffle', act: () => { const r = rng(100 + ++s.shuffles); for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [tour[i], tour[j]] = [tour[j], tour[i]]; } s.swaps = 0; } }],
      s, hs, hist, get tour() { return tour; },
      chart: () => ({ title: 'Tour length after each swap', xlabel: 'Swap', ylabel: 'Length of the tour', ymin: 0, ymaxMin: 20, xmax: Math.max(8, hist.length - 1),
        series: [{ name: 'This tour', color: css(C.yellow), ys: hist, dots: true }], lines: s.known ? [{ y: s.opt, color: css(C.green), name: 'Shortest tour of all' }] : [] }),
      update() {
        const held = hs.some(h => h.held), pts = P(), K = pts.join(); if (held) s.swaps = 0;
        s.len = tourLength(pts, tour); s.next = bestSwap(pts, tour); s.settled = !s.next; s.cross = crossings(pts, tour); if (s.swaps < hist.length - 1) hist.length = 0; hist[s.swaps] = s.len;
        s.known = !held; if (!held && K !== key) { key = K; s.opt = shortest(pts, s.len); }   // the full search waits until the point is let go
        tour.forEach((a, i) => edges[i].put(pts[a], pts[tour[(i + 1) % N]], 0));
        const b = s.next, e = b && [tour[b.i], tour[b.i + 1], tour[b.j], tour[(b.j + 1) % N]].map(i => pts[i]);
        outs[0].visible = outs[1].visible = ins[0].visible = ins[1].visible = !!b; if (b) { outs[0].put(e[0], e[1], -0.01); outs[1].put(e[2], e[3], -0.01); ins[0].put(e[0], e[2], -0.03); ins[1].put(e[1], e[3], -0.03); }
        k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 490, y); }, over = s.known ? (s.len / s.opt - 1) * 100 : 0;
        row('Tour length', fmt(s.len), 150, css(C.yellow)); row('Shortest tour of all', s.known ? fmt(s.opt) : 'let go to see', 204, css(C.green)); row('Swaps made', String(s.swaps), 258); row('Pairs of edges that cross', String(s.cross), 312, css(C.red)); row('The next swap saves', s.next ? fmt(s.next.gain) : 'nothing', 366);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const t = !s.settled ? ['The best swap takes out the two red edges and puts', 'in the two green ones, joining the same four points', 'the other way round. Two edges that cross can always', 'be swapped for a shorter pair, so crossings get undone.']
          : s.known && over < 0.01 ? ['No swap of two edges makes this tour shorter, so', 'it has no crossings. Here it is also the shortest', 'tour of all. Shuffle, or move a point, and try again.']
          : ['No swap of two edges makes this tour shorter, so', 'it has no crossings. But it is ' + (s.known ? fmt(over, 1) + '% longer than' : 'not always') + ' the', 'shortest tour: swapping two edges at a time can', 'stop early. Shuffle to start from another tour.'];
        t.forEach((l, i) => x.fillText(l, 44, 436 + 38 * i));
      },
      reset() { HOME.forEach((p, i) => hs[i].p.set(p[0], 0, p[1])); tour = HOME.map((_, i) => i); s.swaps = 0; s.shuffles = 0; hist.length = 0; k.dirty(); },
      test(T) {
        const o = {}, rnd = rng(8); T.step();
        let L = 0; for (let i = 0; i < N; i++) L += hs[tour[i]].p.distanceTo(hs[tour[(i + 1) % N]].p); o.length = T.near(s.len, L, 1e-9) && s.cross > 0 && !s.settled && hist.length === 1;
        let falls = true, prev = s.len, guard = 0; while (!s.settled && guard++ < 60) { const gain = s.next.gain; T.press(0); T.step(); if (!(s.len < prev) || !T.near(prev - s.len, gain, 1e-9)) falls = false; prev = s.len; }
        o.every_swap_shortens = falls && s.settled && s.swaps > 1 && s.swaps < 60; o.curve_falls = hist.length === s.swaps + 1 && hist.every((v, i) => i === 0 || v < hist[i - 1]) && T.near(hist[s.swaps], s.len, 1e-12); o.settled_has_no_crossings = s.cross === 0;
        // turning any stretch of the settled tour back to front, measured in full, never makes it shorter
        const pts = P(); let none = true; for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const u = tour.slice(0, i).concat(tour.slice(i, j + 1).reverse(), tour.slice(j + 1)); if (tourLength(pts, u) < s.len - 1e-9) none = false; } o.no_swap_helps = none;
        // the shortest tour of all, found again by measuring every one of the 9! orders
        let brute = Infinity; const order = [0], used = [true]; (function go(len) { if (order.length === N) { brute = Math.min(brute, len + d(pts[order[N - 1]], pts[0])); return; } for (let i = 1; i < N; i++) if (!used[i]) { used[i] = true; order.push(i); go(len + d(pts[order[order.length - 2]], pts[i])); order.pop(); used[i] = false; } })(0);
        o.shortest_of_all = s.known && T.near(s.opt, brute, 1e-9) && s.len >= brute - 1e-9;
        // points on a circle: the only tour without crossings is the one that goes round, so 2-opt must find it
        const ring = Array.from({ length: 9 }, (_, i) => [Math.cos(i * 2 * Math.PI / 9), Math.sin(i * 2 * Math.PI / 9)]); let tr = [0, 4, 8, 3, 7, 2, 6, 1, 5], b; while ((b = bestSwap(ring, tr))) tr = applySwap(tr, b.i, b.j);
        o.circle_is_solved = T.near(tourLength(ring, tr), 18 * Math.sin(Math.PI / 9), 1e-9) && crossings(ring, tr) === 0 && T.near(shortest(ring), 18 * Math.sin(Math.PI / 9), 1e-9);
        const sq = [[0, 0], [1, 1], [1, 0], [0, 1]], bs = bestSwap(sq, [0, 1, 2, 3]); o.crossed_square = crossings(sq, [0, 1, 2, 3]) === 1 && T.near(bs.gain, 2 * Math.SQRT2 - 2, 1e-12) && T.near(tourLength(sq, applySwap([0, 1, 2, 3], bs.i, bs.j)), 4, 1e-12);
        let always = true, seen = 0; for (let i = 0; i < 600; i++) { const [a, c, e, g] = [0, 1, 2, 3].map(() => [rnd(), rnd()]); if (!cross(a, c, e, g)) continue; seen++; if (!(d(a, c) + d(e, g) > d(a, e) + d(c, g)) || !(d(a, c) + d(e, g) > d(a, g) + d(c, e))) always = false; } o.crossing_edges_are_never_shortest = always && seen > 50;
        T.press(1); T.step(); o.shuffle = s.swaps === 0 && s.shuffles === 1 && tour.slice().sort((p, q) => p - q).every((v, i) => v === i) && hist.length === 1 && T.near(hist[0], s.len, 1e-12);
        T.dragTo(hs[0], new V3(9, 0.7, -9), false); o.on_the_wall = hs[0].p.x === LIM && hs[0].p.y === 0 && hs[0].p.z === -LIM && !s.known; T.release(); T.step(); o.known_after_release = s.known && s.opt <= s.len + 1e-9;
        return o;
      },
    };
  },
};
