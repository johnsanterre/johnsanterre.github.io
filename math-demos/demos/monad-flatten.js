// Flattening lists of lists. A list of lists of lists has two levels of inner brackets, and one step of flattening can
// remove either level: join the teal lists inside each pink list, or join the pink lists themselves. A second step ends
// at the same flat list both ways. That commuting square is the associativity law of the list monad.
import { THREE, C, css, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 7, ITEMS = [1, 2, 3, 4, 5, 6, 7], MID0 = 3, IN0 = [2, 5];
const ROWS = { top: { c: [0, 0.6, 1.55], sp: 0.36 }, left: { c: [-1.05, 0, 0.5], sp: 0.22 }, right: { c: [1.05, 0, 0.5], sp: 0.22 }, flat: { c: [0, -0.6, -0.35], sp: 0.22 } };
export const join = l => l.reduce((out, e) => out.concat(e), []);   // flatten one level: the multiplication of the list monad
export const mapJoin = l => l.map(join);                              // flatten one level inside each member of the list
// The list of lists of lists that the dividers describe: the pink cut makes two lists, and the teal cuts split each of them.
export function nest(mid, inner) { const cut = (a, b) => { const out = []; let from = a; for (let g = a + 1; g <= b; g++) if (g === b || inner.includes(g)) { out.push(ITEMS.slice(from, g)); from = g; } return out; }; return [cut(0, mid), cut(mid, N)]; }
export default {
  id: 'monad-flatten', group: 'Category theory', title: 'Flattening nested lists', blurb: 'Two ways to flatten a list of lists of lists.',
  create(k) {
    const s = { mid: 0, inner: [0, 0], nested: null, A: null, B: null, flatA: null, flatB: null, same: false }, v = new V3(), w = new V3();
    const X = (r, i) => r.c[0] + (i - 3) * r.sp, outer = [];
    // a bracket pair drawn as a box round the items i0 to i1 of a row; level 0 is the tightest
    const box = (put, r, i0, i1, lev) => { const a = X(r, i0) - r.sp * (0.3 + 0.1 * lev), b = X(r, i1) + r.sp * (0.3 + 0.1 * lev), h = r.sp * (0.42 + 0.14 * lev), y = r.c[1], z = r.c[2]; [[a, -h, b, -h], [b, -h, b, h], [b, h, a, h], [a, h, a, -h]].forEach(e => { put(v.set(e[0], y, z + e[1])); put(w.set(e[2], y, z + e[3])); }); };
    for (const key in ROWS) { const r = ROWS[key]; ITEMS.forEach((_, i) => k.ball(C.white, key === 'top' ? 0.07 : 0.05).position.set(X(r, i), r.c[1], r.c[2])); box(p => outer.push(p.x, p.y, p.z), r, 0, N - 1, 2); }
    k.add(k.segs(outer, 0x9aa3b2, 0.8));
    const T = ROWS.top, gx = g => T.c[0] + (g - 3.5) * T.sp, rin = k.rail(new V3(gx(1), T.c[1], T.c[2] - 0.45), new V3(gx(6), T.c[1], T.c[2] - 0.45)), rmid = k.rail(new V3(gx(1), T.c[1], T.c[2] + 0.45), new V3(gx(6), T.c[1], T.c[2] + 0.45));
    const gap = (r, h) => 1 + Math.round(r.t(h.p) * 5), snap = r => h => h.p.copy(r.at((gap(r, h) - 1) / 5)), mk = (r, g, col) => k.handle(r.at((g - 1) / 5), col, { radius: 0.11, constrain: r.constrain, onRelease: snap(r) });
    const h1 = mk(rin, IN0[0], C.teal), h2 = mk(rin, IN0[1], C.teal), hm = mk(rmid, MID0, C.pink), teal = k.dyn(64, C.teal, 1), pink = k.dyn(32, C.pink, 1), cuts = k.dyn(6, 0xffffff, 0.5);
    const link = (a, b, text, col, at) => { k.arrow(C.grey, { shaft: 0.02, head: 0.18, headR: 0.07 }).set(new V3(...a), new V3(...b)); k.label(text, css(col), { size: 0.6, wide: 3, px: 62, upright: true }).position.set(...at); };
    link([-0.5, 0.4, 1.0], [-0.95, 0.1, 0.78], 'join the teal lists', C.teal, [-1.45, 0.25, 1.02]); link([0.5, 0.4, 1.0], [0.95, 0.1, 0.78], 'join the pink lists', C.pink, [1.45, 0.25, 1.02]); link([-0.95, -0.1, 0.22], [-0.5, -0.45, -0.08], 'then the pink', C.pink, [-1.3, -0.3, -0.05]); link([0.95, -0.1, 0.22], [0.5, -0.45, -0.08], 'then the teal', C.teal, [1.3, -0.3, -0.05]);
    // boxes round the members of a list of lists, drawn into one of the changing line sets
    const boxes = (d, n, r, lists, lev) => { let i = 0; for (const l of lists) { if (l.length) box(p => d.put(n++, p), r, i, i + l.length - 1, lev); i += l.length; } return n; };
    return {
      hint: 'Slide the two teal balls and the pink ball to move the brackets. The four rows follow.',
      buttons: [],
      s, h1, h2, hm, rin, rmid,
      update() {
        const mid = gap(rmid, hm), a = gap(rin, h1), b = gap(rin, h2);
        if (mid !== s.mid || a !== s.inner[0] || b !== s.inner[1]) { s.mid = mid; s.inner = [a, b]; s.nested = nest(mid, s.inner); s.A = mapJoin(s.nested); s.B = join(s.nested); s.flatA = join(s.A); s.flatB = join(s.B); s.same = s.flatA.join() === s.flatB.join(); k.dirty(); }
        let n = boxes(teal, 0, T, s.B, 0); n = boxes(teal, n, ROWS.right, s.B, 0); teal.flush(n); n = boxes(pink, 0, T, s.A, 1); n = boxes(pink, n, ROWS.left, s.A, 1); pink.flush(n);
        [h1, h2, hm].forEach((h, i) => { cuts.put(2 * i, h.p); cuts.put(2 * i + 1, v.set(h.p.x, T.c[1], T.c[2] + (i < 2 ? -0.16 : 0.2))); }); cuts.flush();
      },
      draw(x) {
        let X0 = 44; const put = (t, col, y) => { x.fillStyle = col; x.fillText(t, X0, y); X0 += x.measureText(t).width; };
        const show = (l, cols, y) => { X0 = 44; x.font = '34px ' + SERIF; const go = (e, d) => { if (!Array.isArray(e)) return put(String(e), '#e8eaee', y); put('[', cols[d], y); e.forEach((c, i) => { if (i) put(', ', '#7f8896', y); go(c, d + 1); }); put(']', cols[d], y); }; go(l, 0); };
        const head = (t, col, y) => { x.font = '26px ' + SANS; x.fillStyle = col; x.fillText(t, 44, y); }, W = '#e8eaee', P = css(C.pink), TL = css(C.teal);
        head('A list of two lists of lists:', '#9aa3b2', 142); show(s.nested, [W, P, TL], 182);
        head('Join the teal lists inside each pink list:', TL, 234); show(s.A, [W, P], 274); head('Or join the pink lists:', P, 326); show(s.B, [W, TL], 366);
        head('Then join once more, from either:', '#9aa3b2', 418); show(s.flatA, [css(C.green)], 458); x.font = '28px ' + SANS; put(s.same ? '    the same list both ways' : '    the two routes differ', s.same ? css(C.green) : css(C.red), 458);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['One step of flattening removes one level of brackets.', 'Which level goes first does not change where the two', 'steps end: the associativity law of the list monad.'].forEach((l, i) => x.fillText(l, 44, 520 + 38 * i));
      },
      reset() { h1.p.copy(rin.at((IN0[0] - 1) / 5)); h2.p.copy(rin.at((IN0[1] - 1) / 5)); hm.p.copy(rmid.at((MID0 - 1) / 5)); k.dirty(); },
      test(Tt) {
        const o = {}, J = JSON.stringify, r = rng(11), int = n => Math.floor(r() * n), list = (n, f) => Array.from({ length: int(n) }, f);
        Tt.step(); o.start = J(s.nested) === '[[[1,2],[3]],[[4,5],[6,7]]]' && J(s.A) === '[[1,2,3],[4,5,6,7]]' && J(s.B) === '[[1,2],[3],[4,5],[6,7]]' && J(s.flatA) === J(ITEMS) && s.same;
        // 300 random lists of lists of lists, empty lists included: both routes against the built-in deep flatten
        let law = true, unit = true, natural = true; for (let i = 0; i < 300; i++) { const x3 = list(4, () => list(4, () => list(4, () => int(9)))), x1 = list(6, () => int(9)), deep = J(x3.flat(2));
          if (J(join(mapJoin(x3))) !== deep || J(join(join(x3))) !== deep) law = false; if (J(join([x1])) !== J(x1) || J(join(x1.map(e => [e]))) !== J(x1)) unit = false; if (J(join(x3.map(l => l.map(e => e.length)))) !== J(join(x3).map(e => e.length))) natural = false; }
        o.associativity_on_300_random_lists = law; o.unit_laws = unit; o.join_is_natural = natural;
        Tt.dragTo(hm, new V3(9, 0, 9)); Tt.step(); o.pink_cut_moved = s.mid === 6 && J(s.nested) === '[[[1,2],[3,4,5],[6]],[[7]]]' && J(s.A) === '[[1,2,3,4,5,6],[7]]' && s.B.length === 4 && s.same && Tt.near(hm.p.z, T.c[2] + 0.45) && Tt.near(hm.p.x, gx(6));
        Tt.dragTo(hm, rmid.at(0.83)); Tt.step(); o.cuts_may_coincide = s.mid === 5 && J(s.nested) === '[[[1,2],[3,4,5]],[[6,7]]]' && J(s.B) === '[[1,2],[3,4,5],[6,7]]' && J(s.flatB) === J(ITEMS);
        Tt.dragTo(h1, rin.at(0.77)); Tt.step(); o.two_teal_cuts_together = s.inner.join() === '5,5' && J(s.nested) === '[[[1,2,3,4,5]],[[6,7]]]' && J(s.A) === J(s.B) && Tt.near(h1.p.x, gx(5));
        Tt.dragTo(h1, rin.at(0)); Tt.dragTo(h2, rin.at(0.2)); Tt.dragTo(hm, rmid.at(0.4)); Tt.step(); o.three_levels = J(s.nested) === '[[[1],[2],[3]],[[4,5,6,7]]]' && J(s.A) === '[[1,2,3],[4,5,6,7]]' && J(s.B) === '[[1],[2],[3],[4,5,6,7]]' && s.same && J(nest(s.mid, s.inner)) === J(s.nested);
        return o;
      },
    };
  },
};
