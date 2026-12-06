// Random forest: many shallow trees, each grown on its own resample of the same eighty points, vote on every spot
// of the floor. The sheet's height is the share of trees voting red: one tree gives cliffs that jump with the
// resample, and the vote of many gives a smooth slope that hardly moves.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 80, NT = 99, DEPTH = 3, G = 40, HZ = 1.1, NF = 400, FLIP = 0.1, SEED = 3;
export const truth = (x, y) => x + y + 0.5 * Math.sin(2.5 * x) > 0;
export function sample(n, seed) { const r = rng(seed), out = []; for (let i = 0; i < n; i++) { const x = (r() * 2 - 1) * 1.8, y = (r() * 2 - 1) * 1.8, flip = r() < FLIP; out.push({ x, y, red: truth(x, y) !== flip }); } return out; }
// A tree grown on the listed rows (a resample repeats some rows). Each split draws one of the two features at random
// and cuts it where the two sides are purest (lowest Gini impurity); a leaf answers with its majority.
export function grow(pts, idx, depth, r) {
  const n = idx.length, nr = idx.filter(i => pts[i].red).length, leaf = { red: 2 * nr >= n };
  if (depth === 0 || nr === 0 || nr === n) return leaf;
  const ax = r() < 0.5 ? 'x' : 'y', srt = idx.slice().sort((a, b) => pts[a][ax] - pts[b][ax]); let best = null, lr = 0;
  for (let j = 1; j < n; j++) {
    lr += pts[srt[j - 1]].red ? 1 : 0; const a = pts[srt[j - 1]][ax], b = pts[srt[j]][ax]; if (a === b) continue;
    const g = 2 * lr * (j - lr) / j + 2 * (nr - lr) * (n - j - nr + lr) / (n - j); if (!best || g < best.g - 1e-12) best = { g, j, t: (a + b) / 2 };
  }
  return best ? { ax, t: best.t, lo: grow(pts, srt.slice(0, best.j), depth - 1, r), hi: grow(pts, srt.slice(best.j), depth - 1, r) } : leaf;
}
export const predict = (tree, x, y) => { while (tree.ax) tree = (tree.ax === 'x' ? x : y) < tree.t ? tree.lo : tree.hi; return tree.red; };
export function forest(pts, seed, count = NT) { const r = rng(seed), out = []; for (let t = 0; t < count; t++) { const idx = pts.map(() => Math.floor(r() * pts.length)); out.push({ idx, root: grow(pts, idx, DEPTH, r) }); } return out; }
export default {
  id: 'random-forest', group: 'ML: models', title: 'Random forest', blurb: 'Many rough trees vote, and the vote is smooth.',
  create(k) {
    k.refGrid(2);
    const pts = sample(N, 7), fresh = sample(NF, 8), s = { seed: SEED, T: 1, red: 0, err: [], one: 0, best: fresh.filter(p => truth(p.x, p.y) !== p.red).length / NF, moved: 0, built: '' };
    let trees, cum = null, prev = null;
    // red votes at every corner of the floor grid after 0, 1, 2, ... trees
    const tally = tr => { const c = [new Uint8Array((G + 1) * (G + 1))]; tr.forEach((t, n) => { const a = new Uint8Array(c[n]); for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) if (predict(t.root, -2 + 4 * i / G, -2 + 4 * j / G)) a[j * (G + 1) + i]++; c.push(a); }); return c; };
    function build() {
      trees = forest(pts, s.seed); prev = cum || tally(forest(pts, s.seed - 1)); cum = tally(trees); s.built = '';
      const votes = new Array(NF).fill(0); s.err = []; let single = 0;   // the share of fresh points the vote gets wrong after 1, 3, 5, ... trees
      trees.forEach((t, n) => { fresh.forEach((p, i) => { const r = predict(t.root, p.x, p.y); if (r) votes[i]++; if (r !== p.red) single++; }); if (n % 2 === 0) s.err.push(fresh.filter((p, i) => (2 * votes[i] > n + 1) !== p.red).length / NF); });
      s.one = single / (NF * NT);
    }
    const mat = new THREE.Matrix4(), col = new THREE.Color(), dots = k.add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), N)); dots.frustumCulled = false;
    pts.forEach((p, i) => { dots.setMatrixAt(i, mat.makeTranslation(p.x, p.y, 0.03)); dots.setColorAt(i, col.set(p.red ? C.red : C.blue)); });
    const q = k.handle(new V3(0.3, -0.2, 0), C.yellow, { radius: 0.12, constrain: v => { v.x = Math.max(-1.95, Math.min(1.95, v.x)); v.y = Math.max(-1.95, Math.min(1.95, v.y)); v.z = 0; return v; } });
    const rail = k.rail(new V3(-1.6, -2.4, 0), new V3(1.6, -2.4, 0)), hn = k.handle(rail.at(0), C.white, { radius: 0.12, constrain: rail.constrain });
    k.label('trees', '#e8eaee', { size: 0.6, wide: 1.4, px: 56, upright: true }).position.set(0, -2.4, -0.3);
    const sheet = k.liveSurface({ n: G, opacity: 0.5 }), lo = new THREE.Color(C.blue), hi = new THREE.Color(C.red), stem = k.dyn(2, C.yellow, 1), tip = k.ball(C.yellow, 0.06), a = new V3();
    build();
    return {
      hint: 'Slide the white ball to add trees. Move the yellow ball to ask about a spot. Press the button to resample.',
      buttons: [{ label: () => 'New resamples', act: () => { s.seed++; build(); } }],
      s, q, hn, rail, pts, fresh, get trees() { return trees; },
      chart: () => ({ title: 'Wrong on fresh points', xlabel: 'Trees voting', ylabel: 'Share of 400 fresh points wrong', xmax: (NT - 1) / 2, ymax: 0.5, yn: 5, xticks: [1, 25, 49, 75, 99].map(t => ({ i: (t - 1) / 2, label: String(t) })),
        series: [{ name: 'The vote', color: css(C.yellow), ys: s.err, mark: (s.T - 1) / 2 }], lines: [{ y: s.one, color: '#9aa3b2', name: 'One tree, on average' }, { y: s.best, color: css(C.green), name: 'Flipped labels: the best possible' }] }),
      update() {
        s.T = 1 + 2 * Math.round((NT - 1) / 2 * rail.t(hn.p)); const T = s.T, key = s.seed + ':' + T;
        if (key !== s.built) {
          s.built = key; const c = cum[T], p = prev[T]; let m = 0; for (let i = 0; i < c.length; i++) if ((2 * c[i] > T) !== (2 * p[i] > T)) m++; s.moved = m / c.length;
          sheet.set((x, y) => HZ * c[Math.round((y + 2) * G / 4) * (G + 1) + Math.round((x + 2) * G / 4)] / T, (x, y, z, cl) => cl.lerpColors(lo, hi, z / HZ));
        }
        s.red = 0; for (let t = 0; t < T; t++) if (predict(trees[t].root, q.p.x, q.p.y)) s.red++;
        stem.put(0, q.p); stem.put(1, a.set(q.p.x, q.p.y, HZ * s.red / T)); stem.flush(2); tip.position.copy(a); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee', X = 500) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, X, y); }, T = s.T, red = 2 * s.red > T;
        row('Trees voting', String(T), 138); x.font = '36px ' + SERIF; x.fillStyle = css(C.red); x.fillText('Red ' + s.red, 44, 190); x.fillStyle = css(C.blue); x.fillText('Blue ' + (T - s.red), 220, 190); x.fillStyle = css(red ? C.red : C.blue); x.fillText('Answer: ' + (red ? 'red' : 'blue'), 420, 190);
        row('Wrong on fresh points', fmt(100 * s.err[(T - 1) / 2], 1) + '%', 250, css(C.yellow)); row('One tree alone, on average', fmt(100 * s.one, 1) + '%', 300, '#9aa3b2'); row('Floor changed by a new resample', fmt(100 * s.moved, 0) + '%', 350, '#e8eaee', 600);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (T < 9 ? ['Each tree sees a resample of the 80 points (some', 'twice, about a third not at all) and is only three', 'cuts deep. Its answer has hard edges, and another', 'resample moves them. Add trees and watch the cliffs', 'turn into a slope.']
          : ['The height of the sheet is the share of trees voting', 'red. Each tree is rough in its own way: its own', 'resample, and a feature drawn at random at each cut.', 'So their mistakes partly cancel: the vote beats the', 'average tree and hardly moves under a new resample.']).forEach((l, i) => x.fillText(l, 44, 416 + 38 * i));
      },
      reset() { q.p.set(0.3, -0.2, 0); hn.p.copy(rail.at(0)); if (s.seed !== SEED) { s.seed = SEED; cum = null; build(); } k.dirty(); },
      test(T) {
        const o = {}, count = (n, x, y) => trees.slice(0, n).filter(t => predict(t.root, x, y)).length, gini = rows => { const n = rows.length, r = rows.filter(i => pts[i].red).length; return n ? 2 * r * (n - r) / n : 0; };
        o.starts_with_one_tree = s.T === 1 && (s.red === 0 || s.red === 1); const moved1 = s.moved;
        // every leaf answers with the majority of the resampled rows that reach it, and no tree is deeper than three cuts
        const leaves = t => t.ax ? leaves(t.lo).concat(leaves(t.hi)) : [t], route = (t, p) => { while (t.ax) t = p[t.ax] < t.t ? t.lo : t.hi; return t; };
        o.leaves_take_majority = trees.every(t => { const ls = leaves(t.root); if (ls.length > 2 ** DEPTH) return false; const tl = new Map(ls.map(l => [l, [0, 0]])); t.idx.forEach(i => { tl.get(route(t.root, pts[i]))[pts[i].red ? 0 : 1]++; }); return ls.every(l => { const [r, b] = tl.get(l); return r + b > 0 && l.red === (r >= b); }); });
        // the first cut of the first tree is the purest cut on its feature, found here by trying every row's value
        const t0 = trees[0], ax = t0.root.ax, score = c => gini(t0.idx.filter(i => pts[i][ax] < c)) + gini(t0.idx.filter(i => pts[i][ax] >= c)); o.first_cut_is_purest = !!ax && t0.idx.every(i => score(t0.root.t) <= score(pts[i][ax]) + 1e-9);
        const uniq = trees.reduce((a, t) => a + new Set(t.idx).size / N, 0) / NT; o.resample_leaves_out_a_third = trees.every(t => t.idx.length === N && t.idx.every(i => i >= 0 && i < N)) && Math.abs(uniq - (1 - (1 - 1 / N) ** N)) < 0.02;
        T.dragTo(hn, rail.at(1)); T.dragTo(q, new V3(0.9, 0.7, 1)); T.step(); o.votes_recounted = s.T === NT && q.p.z === 0 && s.red === count(NT, 0.9, 0.7) && 2 * s.red > NT && truth(0.9, 0.7);
        const errAt = n => fresh.filter(p => (2 * count(n, p.x, p.y) > n) !== p.red).length / NF, single = trees.reduce((a, t) => a + fresh.filter(p => predict(t.root, p.x, p.y) !== p.red).length, 0) / (NF * NT);
        o.chart_recounted = T.near(s.err[49], errAt(99), 1e-12) && T.near(s.err[3], errAt(7), 1e-12) && T.near(s.one, single, 1e-12) && s.err.length === 50;
        o.vote_beats_one_tree = s.err[49] < s.one - 0.03 && s.err[49] >= s.best - 0.03; o.vote_is_steadier = s.moved < moved1 / 2;
        const old = trees[0].idx.join(); T.press(0); o.new_resamples = s.seed === SEED + 1 && trees[0].idx.join() !== old && s.T === NT;
        T.dragTo(hn, new V3(-9, -2.4, 0)); T.step(); o.rail_low_end = s.T === 1;
        return o;
      },
    };
  },
};
