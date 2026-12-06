// Random graphs: links are added one at a time between nodes chosen at random. While each node has fewer than one
// link on average, the pieces stay small. Past one link each, a giant piece appears quickly and swallows the rest.
// The viewer slides the number of links through that point; the chart shows the share of nodes in the largest piece.
import { THREE, C, css, fmt, rng, wrapText, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 240, MAXL = 360, RATE = 45;
// count links between different nodes, none repeated, in a random order fixed by the seed.
export function randomLinks(n, count, seed) { const r = rng(seed), seen = new Set(), out = []; while (out.length < count) { const a = Math.floor(r() * n), b = Math.floor(r() * n), key = Math.min(a, b) * n + Math.max(a, b); if (a === b || seen.has(key)) continue; seen.add(key); out.push([a, b]); } return out; }
// The pieces left after the first m links, found by merging: find(i) names node i's piece, big names the largest.
export function pieces(n, links, m) {
  const root = Array.from({ length: n }, (_, i) => i), size = new Array(n).fill(1), find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; }; let count = n, largest = 1, big = 0;
  for (let q = 0; q < m; q++) { let a = find(links[q][0]), b = find(links[q][1]); if (a === b) continue; if (size[a] < size[b]) [a, b] = [b, a]; root[b] = a; size[a] += size[b]; count--; if (size[a] > largest) { largest = size[a]; big = a; } }
  return { find, count, largest, big: find(big) };
}
// With very many nodes and c links at each on average, the giant piece holds the share S that solves S = 1 - exp(-c S); below c = 1 it is 0.
export function giantShare(c) { if (c <= 1) return 0; let S = 1; for (let i = 0; i < 2000; i++) S = 1 - Math.exp(-c * S); return S; }
const THEORY = Array.from({ length: MAXL + 1 }, (_, m) => giantShare(2 * m / N));
export default {
  id: 'random-graph', group: 'Graphs and counting', title: 'Random graphs', blurb: 'Add links at random and a giant piece appears.',
  create(k) {
    const s = { seed: 1, m: 72, grow: false, acc: 0, largest: 1, count: N, links: [], curve: [] }, r = rng(99), P = [];
    while (P.length < N) { const v = new V3(2 * r() - 1, 2 * r() - 1, 2 * r() - 1); if (v.lengthSq() <= 1) P.push(v.multiplyScalar(1.85)); }
    const rail = k.rail(new V3(-1.8, -1.6, -1.95), new V3(1.8, -1.6, -1.95)), h = k.handle(rail.at(s.m / MAXL), C.yellow, { constrain: rail.constrain });
    [0, 1, 2, 3].forEach(c => k.label(String(c), '#9aa3b2', { size: 0.5, upright: true }).position.copy(rail.at(c * N / 2 / MAXL)).add(new V3(0, 0, -0.26)));
    const dots = k.add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), N)), mat = new THREE.Matrix4(), col = new THREE.Color(); dots.frustumCulled = false;
    P.forEach((p, i) => { dots.setMatrixAt(i, mat.makeTranslation(p.x, p.y, p.z)); dots.setColorAt(i, col.setHex(C.grey)); });
    const big = k.dyn(2 * MAXL, C.yellow), rest = k.dyn(2 * MAXL, C.grey, 0.55); let shown = '';
    function load(seed) { s.seed = seed; s.links = randomLinks(N, MAXL, seed); s.curve = []; for (let m = 0; m <= MAXL; m++) s.curve.push(pieces(N, s.links, m).largest / N); }
    function rebuild() {
      const p = pieces(N, s.links, s.m), giant = i => p.largest > 1 && p.find(i) === p.big; s.largest = p.largest; s.count = p.count; let nb = 0, nr = 0;
      for (let q = 0; q < s.m; q++) { const [a, b] = s.links[q]; if (giant(a)) { big.put(nb++, P[a]); big.put(nb++, P[b]); } else { rest.put(nr++, P[a]); rest.put(nr++, P[b]); } }
      big.flush(nb); rest.flush(nr); for (let i = 0; i < N; i++) dots.setColorAt(i, col.setHex(giant(i) ? C.yellow : C.grey)); dots.instanceColor.needsUpdate = true; k.dirty();
    }
    load(1);
    return {
      hint: 'Slide the yellow ball along the rail to add or remove links. The numbers under the rail are links per node.',
      buttons: [{ label: () => 'New graph', act: () => load(s.seed + 1) }, { label: () => s.grow ? 'Pause' : 'Grow', act: () => { s.grow = !s.grow; if (s.grow && s.m >= MAXL) h.p.copy(rail.at(0)); } }],
      s, h, rail,
      chart: () => ({ title: 'Share of nodes in the largest piece', xlabel: 'Links at each node, on average', ylabel: 'Share of all nodes', ymin: 0, ymax: 1, xmax: MAXL, xticks: [0, 1, 2, 3].map(c => ({ i: c * N / 2, label: String(c) })),
        series: [{ name: 'With very many nodes', color: '#9aa3b2', ys: THEORY, faint: true }, { name: 'These ' + N + ' nodes', color: css(C.yellow), ys: s.curve, mark: s.m }] }),
      update(dt) {
        if (h.held) s.grow = false;
        if (s.grow) { s.acc += dt * RATE; const add = Math.floor(s.acc); s.acc -= add; s.m = Math.min(MAXL, Math.round(rail.t(h.p) * MAXL) + add); h.p.copy(rail.at(s.m / MAXL)); if (s.m >= MAXL) s.grow = false; }
        else s.m = Math.round(rail.t(h.p) * MAXL);
        const key = s.seed + ':' + s.m; if (key !== shown) { shown = key; rebuild(); }
      },
      draw(x) {
        const c = 2 * s.m / N, row = (label, text, y, colr = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = colr; x.fillText(label, 44, y); x.fillText(text, 470, y); };
        row('Nodes and links', N + ' and ' + s.m, 150); row('Links per node', fmt(c), 204); row('Largest piece', s.largest + ' nodes, ' + Math.round(100 * s.largest / N) + '%', 258, css(C.yellow)); row('Number of pieces', String(s.count), 312);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        wrapText(x, (c < 1 ? 'Each node has fewer than one link on average. A piece that is followed outwards tends to die out, so the pieces stay small.'
          : 'Each node has more than one link on average. A piece that is followed outwards tends to keep growing, so one giant piece (yellow) forms and swallows the others.')
          + ' A link has two ends, so links per node is twice the links divided by the nodes. With very many nodes the change at 1 is sharp; with ' + N + ' it is a little blurred.', 44, 376, 690, 38);
      },
      reset() { s.grow = false; s.acc = 0; h.p.copy(rail.at(72 / MAXL)); load(1); shown = ''; k.dirty(); },
      test(T) {
        const o = {};
        // the pieces found another way: walk outwards from each node along the first m links
        const walk = (links, m) => { const nb = Array.from({ length: N }, () => []), seen = new Array(N).fill(false); for (let q = 0; q < m; q++) { nb[links[q][0]].push(links[q][1]); nb[links[q][1]].push(links[q][0]); } let count = 0, largest = 0;
          for (let i = 0; i < N; i++) { if (seen[i]) continue; count++; let size = 0; const todo = [i]; seen[i] = true; while (todo.length) { const u = todo.pop(); size++; for (const v of nb[u]) if (!seen[v]) { seen[v] = true; todo.push(v); } } largest = Math.max(largest, size); } return { count, largest }; };
        const halve = c => { let lo = 1e-6, hi = 1; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (mid - 1 + Math.exp(-c * mid) < 0) lo = mid; else hi = mid; } return hi; };
        const share = (links, c) => walk(links, Math.round(c * N / 2)).largest / N, shape = links => share(links, 0.5) < 0.12 && Math.abs(share(links, 3) - halve(3)) < 0.08 && share(links, 1.6) - share(links, 0.8) > 0.3;
        T.step(); const w = walk(s.links, s.m); o.pieces_match_a_walk_outwards = s.m === 72 && s.largest === w.largest && s.count === w.count && [0, 60, 120, 200, 360].every(m => { const a = pieces(N, s.links, m), b = walk(s.links, m); return a.largest === b.largest && a.count === b.count; });
        o.links_are_fair = s.links.length === MAXL && s.links.every(([a, b]) => a !== b && a >= 0 && b < N) && new Set(s.links.map(([a, b]) => Math.min(a, b) + '-' + Math.max(a, b))).size === MAXL;
        o.limit_curve_solves_its_equation = giantShare(0.9) === 0 && giantShare(1) === 0 && [1.2, 1.6, 2, 3].every(c => T.near(giantShare(c), halve(c), 1e-6) && T.near(giantShare(c), 1 - Math.exp(-c * giantShare(c)), 1e-9));
        o.small_below_one_giant_above = shape(s.links) && s.largest / N < 0.12;
        o.largest_piece_never_shrinks = s.curve.length === MAXL + 1 && s.curve.every((v, m) => m === 0 || v >= s.curve[m - 1]) && s.curve[0] === 1 / N;
        T.dragTo(h, rail.at(1).add(new V3(0.4, 0.5, 0.5))); T.step(); o.rail_end_is_three_links_each = s.m === MAXL && h.p.distanceTo(rail.at(1)) < 1e-9 && s.largest === walk(s.links, MAXL).largest && T.near(s.curve[s.m], s.largest / N, 1e-12);
        const old = s.links; T.press(0); o.new_graph = s.seed === 2 && s.links.some((l, i) => l[0] !== old[i][0]) && shape(s.links) && s.largest === walk(s.links, MAXL).largest;
        T.dragTo(h, rail.at(0.1)); T.press(1); T.step(8); o.grow_adds_links = s.grow && s.m > 36 && s.m <= 36 + Math.ceil(10 * RATE / 60) && T.near(rail.t(h.p), s.m / MAXL, 1e-9); T.press(1); o.pause = !s.grow;
        return o;
      },
    };
  },
};
