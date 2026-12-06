// Persistence: a disc grows round every point of a cloud. Discs that touch join into one piece, and a ring of discs
// closes a loop that lasts until the discs fill it in. Each piece and each loop is a bar from the radius where it
// appears to the radius where it ends, and the long bars are the shape of the data.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, N = 18, RMAX = 0.8, R0 = 0.35, ZC = 1.0, BX = 1.8, BY = -1.0, NS = 80, SHAPES = ['One ring', 'Two rings', 'No ring'], pool = {};
export function cloud(shape, seed) {
  const r = rng(seed * 7 + shape), out = [], ring = (n, cx, R) => { for (let i = 0; i < n; i++) { const a = TWO * (i + 0.6 * (r() - 0.5)) / n, d = R * (1 + 0.16 * (r() - 0.5)); out.push([cx + d * Math.cos(a), ZC + d * Math.sin(a)]); } };
  if (shape === 0) { ring(13, -0.35, 0.7); for (let i = 0; i < 5; i++) out.push([1.25 + 0.3 * (r() - 0.5), ZC + 0.3 * (r() - 0.5)]); } else if (shape === 1) { ring(10, -0.8, 0.55); ring(8, 0.85, 0.45); }
  else for (let i = 0; i < N; i++) { const a = TWO * r(), d = 0.85 * Math.sqrt(r()); out.push([d * Math.cos(a), ZC + d * Math.sin(a)]); }
  return out;
}
// The bars of a cloud of points [x, y]. Two discs of radius r meet when r is half the distance between their centres,
// and three discs close over the gap between them when r is the radius of the smallest circle round the three centres.
// h0 lists the radius at which each piece is swallowed by another (one piece lasts for ever); h1 lists [start, end] for each loop.
export function persistence(pts) {
  const n = pts.length, ne = n * (n - 1) / 2, eid = (i, j) => i * n - i * (i + 1) / 2 + j - i - 1, d = (i, j) => Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
  if (!pool[n]) { const te = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let l = j + 1; l < n; l++) te.push(eid(i, j), eid(j, l), eid(i, l)); const nt = te.length / 3, W = Math.ceil(ne / 32);
    pool[n] = { te, nt, W, ev: new Float64Array(ne), eo: [...Array(ne).keys()], rank: new Int32Array(ne), tv: new Float64Array(nt), to: [...Array(nt).keys()], cols: new Uint32Array(nt * W), own: new Int32Array(ne), par: new Int32Array(n), ei: [], ej: [] }; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { pool[n].ei.push(i); pool[n].ej.push(j); } }
  const { te, nt, W, ev, eo, rank, tv, to, cols, own, par, ei, ej } = pool[n], h0 = [], h1 = [], find = a => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  for (let q = 0; q < ne; q++) ev[q] = d(ei[q], ej[q]) / 2; eo.sort((a, b) => ev[a] - ev[b]); eo.forEach((q, m) => { rank[q] = m; }); for (let i = 0; i < n; i++) par[i] = i;
  for (const q of eo) { const a = find(ei[q]), b = find(ej[q]); if (a !== b) { par[a] = b; h0.push(ev[q]); } }          // an edge between two pieces ends one of them; any other edge closes a loop
  for (let t = 0; t < nt; t++) { let a = 2 * ev[te[3 * t]], b = 2 * ev[te[3 * t + 1]], c = 2 * ev[te[3 * t + 2]]; if (b > a) [a, b] = [b, a]; if (c > a) [a, c] = [c, a];
    tv[t] = a * a >= b * b + c * c ? a / 2 : a * b * c / Math.sqrt((a + b + c) * (-a + b + c) * (a - b + c) * (a + b - c)); }
  to.sort((a, b) => tv[a] - tv[b]); cols.fill(0); own.fill(-1);
  // The standard reduction: each triangle's three edges, as marks in a row; a row whose newest edge is already taken has the taker's row added mod 2.
  for (const t of to) { const o = t * W; for (let m = 0; m < 3; m++) { const e = rank[te[3 * t + m]]; cols[o + (e >> 5)] ^= 1 << (e & 31); }
    for (;;) { let low = -1; for (let w = W - 1; w >= 0; w--) if (cols[o + w]) { low = w * 32 + 31 - Math.clz32(cols[o + w]); break; } if (low < 0) break;
      if (own[low] < 0) { own[low] = t; if (tv[t] - ev[eo[low]] > 1e-9) h1.push([ev[eo[low]], tv[t]]); break; } const p = own[low] * W; for (let w = 0; w < W; w++) cols[o + w] ^= cols[p + w]; } }
  return { h0, h1 };
}
// Pieces and loops of the union of discs of radius r.
export const betti = (per, r) => [1 + per.h0.filter(v => v > r).length, per.h1.filter(([b, e]) => b <= r && r < e).length];
export default {
  id: 'persistent-homology', group: 'Topology', title: 'Persistent homology', blurb: 'Grow discs round points and watch loops live and die.',
  create(k) {
    const s = { shape: 0, seed: 1, r: R0, b: [N, 0], best: null, key: '' }, v = new V3(), X = r => -BX + 2 * BX * r / RMAX; let per = { h0: [], h1: [] }, pts = [], ys0 = [], ys1 = [];
    const rail = k.rail(new V3(-BX, BY, -1.97), new V3(BX, BY, -1.97)), hr = k.handle(rail.at(R0 / RMAX), C.yellow, { radius: 0.12, constrain: rail.constrain });
    const hs = []; for (let i = 0; i < N; i++) hs.push(k.handle(new V3(), C.white, { radius: 0.065, solid: true, constrain: w => { w.x = Math.max(-1.9, Math.min(1.9, w.x)); w.y = 0; w.z = Math.max(0, Math.min(1.95, w.z)); return w; } }));
    const dmat = new THREE.MeshBasicMaterial({ color: C.blue, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }), dgeo = new THREE.CircleGeometry(1, 48).rotateX(Math.PI / 2), discs = hs.map(() => k.add(new THREE.Mesh(dgeo, dmat)));
    const links = k.dyn(N * (N - 1), 0xffffff, 0.5), bars0 = k.dyn(2 * N, C.blue, 1), bars1 = k.dyn(16, C.pink, 1), now = k.dyn(2, C.yellow, 1);
    k.label('pieces', css(C.blue), { size: 0.6, wide: 2, upright: true }).position.set(1.35, BY, -1.3); k.label('loops', css(C.pink), { size: 0.6, wide: 2, upright: true }).position.set(-1.4, BY, -0.72);
    k.label('radius 0', css(C.yellow), { size: 0.6, wide: 2.4, upright: true }).position.set(-2.25, BY, -1.97); k.label(fmt(RMAX, 1), css(C.yellow), { size: 0.6, wide: 1, upright: true }).position.set(2.05, BY, -1.97);
    const load = () => { cloud(s.shape, s.seed).forEach((p, i) => hs[i].p.set(p[0], 0, p[1])); k.dirty(); }; load();
    return {
      hint: 'Slide the yellow ball to grow the discs. Any white point can be moved, and the bars follow.',
      buttons: [{ label: () => 'New points', act: () => { s.seed++; load(); } }, { label: () => SHAPES[(s.shape + 1) % 3], act: () => { s.shape = (s.shape + 1) % 3; load(); } }],
      s, hr, hs, rail, get per() { return per; }, get pts() { return pts; },
      chart: () => ({ title: 'Pieces and loops at each radius', xlabel: 'Radius of the discs', ylabel: 'Count', ymin: 0, ymax: N, yn: 3, xmax: NS, xticks: [0, 1, 2, 3, 4].map(i => ({ i: i * NS / 4, label: fmt(i * RMAX / 4, 1) })),
        series: [{ name: 'Pieces', color: css(C.blue), ys: ys0, mark: Math.round(s.r / RMAX * NS) }, { name: 'Loops', color: css(C.pink), ys: ys1, mark: Math.round(s.r / RMAX * NS) }] }),
      update() {
        s.r = rail.t(hr.p) * RMAX; const key = hs.map(h => h.p.x + ',' + h.p.z).join();
        if (key !== s.key) {                                   // the points moved: new bars
          s.key = key; pts = hs.map(h => [h.p.x, h.p.z]); per = persistence(pts); per.h0.sort((a, b) => a - b); per.h1.sort((a, b) => b[1] - b[0] - a[1] + a[0]); s.best = per.h1[0] || null;
          per.h0.forEach((e, i) => { const z = -1.08 - 0.043 * i; bars0.put(2 * i, v.set(X(0), BY, z)); bars0.put(2 * i + 1, v.set(X(Math.min(e, RMAX)), BY, z)); }); bars0.put(2 * N - 2, v.set(X(0), BY, -1.08 - 0.043 * (N - 1))); bars0.put(2 * N - 1, v.set(X(RMAX), BY, -1.08 - 0.043 * (N - 1))); bars0.flush();
          const top = per.h1.slice(0, 8); top.forEach(([b, e], i) => { const z = -0.55 - 0.06 * i; bars1.put(2 * i, v.set(X(Math.min(b, RMAX)), BY, z)); bars1.put(2 * i + 1, v.set(X(Math.min(e, RMAX)), BY, z)); }); bars1.flush(2 * top.length);
          ys0 = []; ys1 = []; for (let i = 0; i <= NS; i++) { const b = betti(per, RMAX * i / NS); ys0.push(b[0]); ys1.push(b[1]); }
        }
        s.b = betti(per, s.r); let n = 0; discs.forEach((m, i) => { m.position.copy(hs[i].p); m.scale.set(Math.max(s.r, 1e-4), 1, Math.max(s.r, 1e-4)); for (let j = 0; j < i; j++) if (hs[i].p.distanceTo(hs[j].p) <= 2 * s.r) { links.put(n++, hs[i].p); links.put(n++, hs[j].p); } }); links.flush(n);
        now.put(0, v.set(X(s.r), BY, -0.45)); now.put(1, v.set(X(s.r), BY, -1.97)); now.flush(); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 430, y); };
        row('Radius of every disc', fmt(s.r), 150, css(C.yellow)); row('Pieces', String(s.b[0]), 204, css(C.blue)); row('Loops', String(s.b[1]), 258, css(C.pink)); row('Longest-lived loop', s.best ? fmt(s.best[0]) + ' to ' + fmt(s.best[1]) : 'none', 312, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Discs that touch join into one piece. A ring of discs', 'closes a loop, which ends when the discs fill it in.', 'Under the cloud, each bar runs from the radius where', 'a piece or a loop appears to the radius where it ends.', 'Long bars are the shape of the data, and short bars', 'are noise.'].forEach((l, i) => x.fillText(l, 44, 384 + 38 * i));
      },
      reset() { s.shape = 0; s.seed = 1; hr.p.copy(rail.at(R0 / RMAX)); load(); },
      test(T) {
        const o = {}, grow = r => { T.dragTo(hr, rail.at(r / RMAX)); T.step(); }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
        // second opinions: pieces by joining every pair of points closer than 2r; loops by flooding a fine grid from outside and counting the dry pockets left
        const pieces = (P, r) => { const p = P.map((e, i) => i), find = a => (p[a] === a ? a : p[a] = find(p[a])); P.forEach((a, i) => P.forEach((b, j) => { if (j < i && dist(a, b) <= 2 * r) p[find(i)] = find(j); })); return new Set(p.map((e, i) => find(i))).size; };
        const pockets = (P, r) => { const h = 0.008, x0 = -3, y0 = -1.2, nx = 750, ny = 560, g = new Uint8Array(nx * ny), st = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + h * i, y = y0 + h * j; if (P.some(q => (q[0] - x) ** 2 + (q[1] - y) ** 2 <= r * r)) g[j * nx + i] = 1; }
          const flood = c => { st.push(c); g[c] = 1; while (st.length) { const e = st.pop(), i = e % nx; for (const f of [i > 0 ? e - 1 : -1, i < nx - 1 ? e + 1 : -1, e - nx, e + nx]) if (f >= 0 && f < nx * ny && !g[f]) { g[f] = 1; st.push(f); } } }; flood(0); let n = 0; for (let c = 0; c < nx * ny; c++) if (!g[c]) { n++; flood(c); } return n; };
        T.step(); const ev = [0, ...per.h0, ...per.h1.flat(), RMAX].sort((a, b) => a - b), safe = []; for (let i = 1; i < ev.length; i++) if (ev[i] - ev[i - 1] > 0.04) safe.push((ev[i] + ev[i - 1]) / 2);
        let agree = safe.length >= 4, loopsSeen = 0; for (const r of safe) { const b = betti(per, r); loopsSeen = Math.max(loopsSeen, b[1]); if (b[0] !== pieces(pts, r) || b[1] !== pockets(pts, r)) agree = false; } o.pieces_and_loops_agree_with_a_flooded_grid = agree && loopsSeen >= 1;
        let tree = 0; { const inT = [true], best = pts.map(p => dist(p, pts[0])); for (let m = 1; m < N; m++) { let j = -1; for (let i = 0; i < N; i++) if (!inT[i] && (j < 0 || best[i] < best[j])) j = i; inT[j] = true; tree += best[j]; pts.forEach((p, i) => { best[i] = Math.min(best[i], dist(p, pts[j])); }); } }
        o.piece_bars_are_the_shortest_tree = per.h0.length === N - 1 && T.near(2 * per.h0.reduce((a, b) => a + b, 0), tree, 1e-9); o.one_ring_one_long_bar = s.best && s.best[1] - s.best[0] > 0.3 && (per.h1.length < 2 || per.h1[1][1] - per.h1[1][0] < 0.1);
        const sq = persistence([[0, 0], [1, 0], [1, 1], [0, 1]]), tri = persistence([[0, 0], [1, 0], [0.5, Math.sqrt(0.75)]]);
        o.square_and_triangle_by_hand = sq.h0.join() === '0.5,0.5,0.5' && sq.h1.length === 1 && T.near(sq.h1[0][0], 0.5, 1e-12) && T.near(sq.h1[0][1], Math.SQRT1_2, 1e-12) && tri.h1.length === 1 && T.near(tri.h1[0][1], 1 / Math.sqrt(3), 1e-12);
        grow(0); o.radius_nought = s.r === 0 && s.b.join() === N + ',0'; grow(0.5 * (s.best[0] + s.best[1])); o.loop_alive_in_mid_bar = s.b[1] >= 1 && T.near(s.r, 0.5 * (s.best[0] + s.best[1])); grow(9); o.all_one_piece_at_the_end = s.r === RMAX && s.b.join() === '1,0';
        const before = per.h0.slice(); T.dragTo(hs[0], new V3(1.9, 3, 0.05)); T.step(); o.moving_a_point_moves_the_bars = hs[0].p.y === 0 && T.near(hs[0].p.x, 1.9) && per.h0.join() !== before.join() && per.h0.some(e => T.near(e, Math.min(...pts.slice(1).map(p => dist(p, pts[0]))) / 2, 1e-9));
        T.press(1); o.two_rings_two_long_bars = s.shape === 1 && per.h1.length >= 2 && per.h1[1][1] - per.h1[1][0] > 0.15 && (per.h1.length < 3 || per.h1[2][1] - per.h1[2][0] < 0.1); T.press(1); o.no_ring_no_long_bar = s.shape === 2 && (!s.best || s.best[1] - s.best[0] < 0.25); T.press(0); o.new_points = s.seed === 2 && per.h0.length === N - 1;
        return o;
      },
    };
  },
};
