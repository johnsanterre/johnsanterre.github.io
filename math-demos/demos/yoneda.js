// Known by its arrows. Eight small graphs, with the maps of points that keep the lines as arrows, form a small category.
// For two of its objects X and Y the table counts the arrows into each from every object. The two columns match exactly
// when X and Y are the same shape up to renaming the points: an object is pinned down by the arrows into it (Yoneda).
import { THREE, C, css, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, SC = 0.3, R = 0.8;
export const G = [
  { name: 'point', n: 1, e: [], at: [[0, 0, 0]] }, { name: 'edge', n: 2, e: [[0, 1]], at: [[-R, 0, 0], [R, 0, 0]] },
  { name: 'path of 3', n: 3, e: [[0, 1], [1, 2]], at: [[-0.9, 0, -0.5], [0, 0, 0.5], [0.9, 0, -0.5]] }, { name: 'triangle', n: 3, e: [[0, 1], [1, 2], [0, 2]], at: [[0, 0, 0.9], [-0.85, 0, -0.6], [0.85, 0, -0.6]] },
  { name: 'path of 4', n: 4, e: [[0, 1], [1, 2], [2, 3]], at: [[-1, 0, -0.5], [-0.33, 0, 0.5], [0.33, 0, -0.5], [1, 0, 0.5]] }, { name: 'star', n: 4, e: [[0, 1], [0, 2], [0, 3]], at: [[0, 0, 0], [0, 0, 0.95], [-0.85, 0, -0.55], [0.85, 0, -0.55]] },
  { name: 'square', n: 4, e: [[0, 1], [1, 2], [2, 3], [3, 0]], at: [[-R, 0, -R], [R, 0, -R], [R, 0, R], [-R, 0, R]] }, { name: 'twisted square', n: 4, e: [[0, 2], [2, 1], [1, 3], [3, 0]], at: [[-R, -R, -R], [R, R, -R], [R, -R, R], [-R, R, R]] },
];
const joined = (X, a, b) => X.e.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
// Every arrow from T to X: each way of sending the points of T to points of X so that joined points go to joined points.
export function homs(T, X) { const out = [], m = [], go = i => { if (i === T.n) { out.push(m.slice()); return; } for (let p = 0; p < X.n; p++) { m[i] = p; if (T.e.every(([a, b]) => Math.max(a, b) > i || joined(X, m[a], m[b]))) go(i + 1); } }; go(0); return out; }
export const HOM = G.map(T => G.map(X => homs(T, X).length));   // HOM[t][x] is the number of arrows from G[t] into G[x]
const CEN = G.map((_, i) => new V3((i % 4 - 1.5) * 1.05, i < 4 ? 0.4 : -0.4, i < 4 ? 1.55 : 0.45)), nearest = p => CEN.reduce((best, c, i) => (c.distanceTo(p) < CEN[best].distanceTo(p) ? i : best), 0);
export default {
  id: 'yoneda', group: 'Category theory', title: 'Known by its arrows', blurb: 'Count the arrows into two objects and compare.',
  create(k) {
    const s = { X: 4, Y: 5, diff: 0 }, seg = [], v = new V3();
    G.forEach((g, i) => { const c = CEN[i], at = n => [c.x + SC * g.at[n][0], c.y + SC * g.at[n][1], c.z + SC * g.at[n][2]];
      for (let n = 0; n < g.n; n++) k.ball(C.white, 0.045).position.set(...at(n)); for (const [a, b] of g.e) seg.push(...at(a), ...at(b));
      k.label(g.name, '#c3c9d3', { size: 0.5, wide: 3, px: 62, upright: true }).position.set(c.x, c.y, c.z - 0.52); });
    k.add(k.segs(seg, 0xffffff, 0.9));
    const snap = dy => h => h.p.copy(CEN[nearest(h.p)]).add(v.set(0, dy, 0)), free = p => clampBox(p, 2);
    const hx = k.handle(CEN[4].clone().add(new V3(0, 0.12, 0)), C.blue, { radius: 0.34, constrain: free, onRelease: snap(0.12) }), hy = k.handle(CEN[5].clone().add(new V3(0, -0.12, 0)), C.green, { radius: 0.34, constrain: free, onRelease: snap(-0.12) });
    const lx = k.label('X', css(C.blue), { size: 0.8 }), ly = k.label('Y', css(C.green), { size: 0.8 }), tell = G.map((_, i) => { const b = k.ball(C.yellow, 0.055); b.position.copy(CEN[i]).add(v.set(0, 0, 0.42)); return b; });
    return {
      hint: 'Set the blue bubble on one shape and the green bubble on another. The table counts the arrows into each.',
      buttons: [],
      s, hx, hy,
      update() {
        const X = nearest(hx.p), Y = nearest(hy.p); if (X !== s.X || Y !== s.Y) k.dirty(); s.X = X; s.Y = Y; s.diff = 0;
        tell.forEach((b, t) => { b.visible = HOM[t][X] !== HOM[t][Y]; if (b.visible) s.diff++; });   // a yellow dot marks each object whose arrows tell X from Y
        lx.position.copy(hx.p).add(v.set(-0.3, 0, 0.36)); ly.position.copy(hy.p).add(v.set(0.3, 0, 0.36));
      },
      draw(x) {
        x.font = '24px ' + SANS; x.fillStyle = '#9aa3b2'; x.fillText('Arrows from', 44, 146); x.fillStyle = css(C.blue); x.fillText('to X: ' + G[s.X].name, 262, 146); x.fillStyle = css(C.green); x.fillText('to Y: ' + G[s.Y].name, 502, 146);
        G.forEach((g, t) => { const a = HOM[t][s.X], b = HOM[t][s.Y], y = 186 + 34 * t, d = a !== b; x.font = '28px ' + SANS; x.fillStyle = d ? css(C.yellow) : '#9aa3b2'; x.fillText('the ' + g.name, 44, y);
          x.font = '30px ' + SERIF; x.fillStyle = d ? css(C.blue) : '#9aa3b2'; x.fillText(String(a), 330, y); x.fillStyle = d ? css(C.green) : '#9aa3b2'; x.fillText(String(b), 570, y); if (d) { x.fillStyle = css(C.yellow); x.fillText('≠', 450, y); } });
        x.font = '28px ' + SANS; x.fillStyle = s.diff ? css(C.yellow) : css(C.green);
        x.fillText(s.X === s.Y ? 'X and Y are the same object, so every count matches.' : s.diff ? s.diff + ' of 8 counts differ, so X and Y are different shapes.' : 'Every count matches: one shape, drawn in two ways.', 44, 476);
        x.font = '26px ' + SANS; x.fillStyle = '#c3c9d3';
        ['An arrow sends points to points and keeps the lines.', 'The columns match exactly when renaming the points', 'turns X into Y: an object is known by the arrows into it.'].forEach((l, i) => x.fillText(l, 44, 526 + 35 * i));
      },
      reset() { hx.p.copy(CEN[4]).add(v.set(0, 0.12, 0)); hy.p.copy(CEN[5]).add(v.set(0, -0.12, 0)); k.dirty(); },
      test(T) {
        const o = {}, I = [0, 1, 2, 3, 4, 5, 6, 7], col = x => I.map(t => HOM[t][x]).join(), put = (h, i) => { T.dragTo(h, CEN[i].clone().add(new V3(0.2, 0.1, -0.15))); T.step(); };
        // the counts again from the adjacency matrix: points, twice the lines, sums of powers of the degrees, closed walks, walks of three steps
        const A = X => I.slice(0, X.n).map(a => I.slice(0, X.n).map(b => (joined(X, a, b) ? 1 : 0))), mm = (P, Q) => P.map(r => Q[0].map((_, j) => r.reduce((t, e, i) => t + e * Q[i][j], 0))), tr = P => P.reduce((t, r, i) => t + r[i], 0), sum = P => P.reduce((t, r) => t + r.reduce((u, e) => u + e, 0), 0);
        o.counts_match_matrix_formulas = G.every((X, x) => { const a = A(X), a2 = mm(a, a), a3 = mm(a2, a), deg = a.map(r => r.reduce((t, e) => t + e, 0)), pw = n => deg.reduce((t, d) => t + d ** n, 0);
          return HOM[0][x] === X.n && HOM[1][x] === 2 * X.e.length && HOM[2][x] === pw(2) && HOM[3][x] === tr(a3) && HOM[4][x] === sum(a3) && HOM[5][x] === pw(3) && HOM[6][x] === tr(mm(a3, a)) && HOM[7][x] === HOM[6][x]; });
        // isomorphisms found directly: one-to-one maps of points that keep the lines and whose inverse keeps them too
        const isos = (X, Y) => (X.n !== Y.n ? [] : homs(X, Y).filter(h => new Set(h).size === X.n && Y.e.every(([a, b]) => joined(X, h.indexOf(a), h.indexOf(b)))));
        o.columns_match_only_for_isomorphic = I.every(x => I.every(y => (col(x) === col(y)) === (isos(G[x], G[y]).length > 0))) && isos(G[6], G[7]).length === 8 && isos(G[5], G[5]).length === 6 && isos(G[4], G[4]).length === 2 && isos(G[4], G[5]).length === 0;
        // Yoneda on this category: following an arrow h matches the arrows into X with the arrows into Y one for one, from every object, exactly when h is an isomorphism
        const matches = (h, x, y) => I.every(t => { const img = new Set(homs(G[t], G[x]).map(u => u.map(p => h[p]).join())); return img.size === HOM[t][x] && HOM[t][x] === HOM[t][y]; });
        o.matching_arrows_are_isomorphisms = I.every(x => I.every(y => homs(G[x], G[y]).every(h => matches(h, x, y) === isos(G[x], G[y]).some(i => i.join() === h.join()))));
        T.step(); o.path_and_star = s.X === 4 && s.Y === 5 && HOM[0][4] === HOM[0][5] && HOM[1][4] === HOM[1][5] && HOM[2][4] === 10 && HOM[2][5] === 12 && s.diff === 5 && !tell[0].visible && tell[2].visible;
        put(hx, 6); put(hy, 7); o.square_twice = s.X === 6 && s.Y === 7 && s.diff === 0 && col(6) === col(7) && hx.p.distanceTo(CEN[6]) < 0.13 && tell.every(b => !b.visible);
        put(hy, 6); o.same_object = s.X === 6 && s.Y === 6 && s.diff === 0 && hy.p.distanceTo(hx.p) > 0.2; put(hy, 3); o.triangle_differs_in_every_row = s.Y === 3 && s.diff === 8 && tell[3].visible && HOM[3][3] === 6 && HOM[3][6] === 0;
        T.dragTo(hx, new V3(-9, 9, 9)); T.step(); o.kept_in_the_box_and_snapped = s.X === 0 && hx.p.distanceTo(CEN[0]) < 0.13 && s.diff === 8;
        return o;
      },
    };
  },
};
