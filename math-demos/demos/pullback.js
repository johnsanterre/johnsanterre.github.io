// The pullback of two maps f: A -> C and g: B -> C between small sets. C is drawn as three heights, so f and g are the
// heights of the balls on the posts of A and B. A pair (a, b) is in the pullback when the two heights agree, and it is
// drawn at that height over its place in the grid A x B. A test point with a route into A and a route into B goes to
// exactly one point of the pullback when its two routes to C agree, and to none when they do not.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, AX = [-0.8, 0, 0.8, 1.6], BY = [-1.2, -0.4, 0.4], LZ = [0.5, 1.05, 1.6], WALL = 1.4, SIDE = -1.7, LC = [C.red, C.green, C.blue], LN = ['low', 'middle', 'high'], AN = ['1', '2', '3', '4'], BN = ['p', 'q', 'r'], F0 = [0, 1, 1, 2], G0 = [1, 2, 0];
export const pullback = (f, g) => { const P = []; f.forEach((c, a) => g.forEach((d, b) => { if (c === d) P.push([a, b]); })); return P; };
// The size of the pullback counted a second way, one height at a time: [elements of A at that height, elements of B at it].
export const fibres = (f, g) => [0, 1, 2].map(c => [f.filter(t => t === c).length, g.filter(t => t === c).length]);
const idx = (xs, t) => xs.reduce((best, x, i) => (Math.abs(x - t) < Math.abs(xs[best] - t) ? i : best), 0);
export default {
  id: 'pullback', group: 'Category theory', title: 'Pullback of two maps', blurb: 'The pairs on which two maps into one set agree.',
  create(k) {
    const s = { f: F0.slice(), g: G0.slice(), t: [1, 0], ok: true, P: pullback(F0, G0) }, v = new V3(), grid = [];
    AX.forEach((x, a) => { grid.push(x, BY[0], 0, x, WALL, 0, x, WALL, 0, x, WALL, LZ[0]); k.label(AN[a], '#e8eaee', { size: 0.6, upright: true }).position.set(x, WALL, LZ[2] + 0.32); BY.forEach(y => k.ball(C.grey, 0.04).position.set(x, y, 0)); });
    BY.forEach((y, b) => { grid.push(AX[3], y, 0, SIDE, y, 0, SIDE, y, 0, SIDE, y, LZ[0]); k.label(BN[b], '#e8eaee', { size: 0.6 }).position.set(SIDE, y, LZ[2] + 0.32); });
    k.add(k.segs(grid, 0x9aa3b2, 0.35));
    LZ.forEach((z, c) => { k.add(k.segs([SIDE, WALL, z, AX[3] + 0.2, WALL, z, SIDE, WALL, z, SIDE, BY[0] - 0.2, z], LC[c], 0.4)); k.ball(LC[c], 0.07).position.set(SIDE, WALL, z); });
    k.label('A', '#e8eaee', { size: 0.9 }).position.set(0.4, WALL, LZ[2] + 0.68); k.label('B', '#e8eaee', { size: 0.9 }).position.set(SIDE, BY[1], LZ[2] + 0.68); k.label('C', '#e8eaee', { size: 0.9 }).position.set(SIDE, WALL, LZ[2] + 0.36);
    const onFloor = p => { p.x = Math.max(AX[0], Math.min(AX[3], p.x)); p.y = Math.max(BY[0], Math.min(BY[2], p.y)); p.z = 0; return p; };
    const ht = k.handle(new V3(AX[1], BY[0], 0), C.yellow, { radius: 0.13, constrain: onFloor, onRelease: h => h.p.set(AX[idx(AX, h.p.x)], BY[idx(BY, h.p.y)], 0) });
    const post = (x, y, lvl) => { const r = k.rail(new V3(x, y, LZ[0]), new V3(x, y, LZ[2])), h = k.handle(r.at(lvl / 2), C.white, { radius: 0.12, constrain: r.constrain, onRelease: q => q.p.copy(r.at(Math.round(r.t(q.p) * 2) / 2)) }); return { r, h, core: k.ball(LC[lvl], 0.07) }; };
    const pa = AX.map((x, a) => post(x, WALL, F0[a])), pb = BY.map((y, b) => post(SIDE, y, G0[b]));
    const dots = Array.from({ length: 12 }, () => k.ball(C.white, 0.09)), legs = k.dyn(72, 0xffffff, 0.4), tl = k.dyn(4, C.yellow, 0.7), gap = k.dyn(2, C.red, 1), ta = k.ball(C.yellow, 0.06), tb = k.ball(C.yellow, 0.06), med = k.arrow(C.yellow, { shaft: 0.025, head: 0.2, headR: 0.08 });
    return {
      hint: 'Slide the white balls up and down to change f and g. Set the yellow test point on any pair.',
      buttons: [],
      s, ht, pa, pb,
      update() {
        let ch = false; const read = (posts, arr) => posts.forEach((p, i) => { const c = Math.round(p.r.t(p.h.p) * 2); if (c !== arr[i]) ch = true; arr[i] = c; p.core.position.copy(p.h.p); p.core.material.color.setHex(LC[c]); });
        read(pa, s.f); read(pb, s.g); const a = idx(AX, ht.p.x), b = idx(BY, ht.p.y); if (a !== s.t[0] || b !== s.t[1]) ch = true; s.t[0] = a; s.t[1] = b; s.ok = s.f[a] === s.g[b]; if (ch) { s.P = pullback(s.f, s.g); k.dirty(); }
        let m = 0; dots.forEach((d, i) => { const p = s.P[i]; d.visible = !!p; if (!p) return; d.position.set(AX[p[0]], BY[p[1]], LZ[s.f[p[0]]]); d.material.color.setHex(LC[s.f[p[0]]]);
          legs.put(m++, d.position); legs.put(m++, pa[p[0]].h.p); legs.put(m++, d.position); legs.put(m++, pb[p[1]].h.p); legs.put(m++, d.position); legs.put(m++, v.set(d.position.x, d.position.y, 0)); }); legs.flush(m);
        // the test point: its route into A, its route into B, and the two heights those reach in C
        tl.put(0, ht.p); tl.put(1, v.set(AX[a], WALL, 0)); tl.put(2, ht.p); tl.put(3, v.set(SIDE, BY[b], 0)); tl.flush();
        ta.position.set(AX[a], BY[b], LZ[s.f[a]]); tb.position.set(AX[a], BY[b], LZ[s.g[b]]); ta.visible = tb.visible = !s.ok; gap.put(0, ta.position); gap.put(1, tb.position); gap.flush(s.ok ? 0 : 2); med.visible = s.ok; med.set(ht.p, ta.position);
      },
      draw(x) {
        const [a, b] = s.t, fb = fibres(s.f, s.g), row = (l, r, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(l, 44, y); x.fillText(r, 640, y); };
        row('Pairs in A × B', String(AX.length * BY.length), 150); row('Pairs that agree: the pullback', String(s.P.length), 204);
        let X = 44; const seg = (t, col) => { x.fillStyle = col; x.fillText(t, X, 258); X += x.measureText(t).width; };
        x.font = '34px ' + SERIF; seg('Height by height:  ', '#e8eaee'); fb.forEach((p, c) => { seg(p[0] + ' × ' + p[1], css(LC[c])); seg(c < 2 ? '  +  ' : '  =  ' + fb.reduce((t, q) => t + q[0] * q[1], 0), '#e8eaee'); });
        x.fillStyle = css(C.yellow); x.fillText('Test point:  to ' + AN[a] + ' in A,  to ' + BN[b] + ' in B', 44, 326);
        x.font = '30px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText('f(' + AN[a] + ') is ' + LN[s.f[a]] + '  and  g(' + BN[b] + ') is ' + LN[s.g[b]] + '.', 44, 374);
        x.fillStyle = s.ok ? css(C.green) : css(C.red); x.fillText(s.ok ? 'Its routes to C agree: it goes to the pair (' + AN[a] + ', ' + BN[b] + ').' : 'Its routes to C disagree: it has nowhere to go.', 44, 418);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['C is the three heights. A pair (a, b) rises into the', 'pullback when f(a) and g(b) are the same height. A test', 'point whose routes agree has exactly one place to go', 'there: the pair of its two targets.'].forEach((l, i) => x.fillText(l, 44, 478 + 38 * i));
      },
      reset() { pa.forEach((p, a) => p.h.p.copy(p.r.at(F0[a] / 2))); pb.forEach((p, b) => p.h.p.copy(p.r.at(G0[b] / 2))); ht.p.set(AX[1], BY[0], 0); k.dirty(); },
      test(T) {
        const o = {}, setF = (a, c) => T.dragTo(pa[a].h, new V3(AX[a] + 0.2, 0, LZ[c] + 0.1)), setG = (b, c) => T.dragTo(pb[b].h, new V3(0, BY[b], LZ[c] - 0.1));
        // every square from a two-point test set: the maps into the pullback that fit it, counted by trying them all
        const universal = (f, g) => { const P = pullback(f, g); let ok = P.every(p => f[p[0]] === g[p[1]]);
          for (let u = 0; u < 16; u++) for (let w = 0; w < 9; w++) { const U = [u % 4, u >> 2], W = [w % 3, Math.floor(w / 3)], commutes = f[U[0]] === g[W[0]] && f[U[1]] === g[W[1]]; let n = 0;
            for (const m0 of P) for (const m1 of P) if (m0[0] === U[0] && m1[0] === U[1] && m0[1] === W[0] && m1[1] === W[1]) n++; if (n !== (commutes ? 1 : 0)) ok = false; } return ok; };
        const size = () => { let n = 0; for (const c of s.f) for (const d of s.g) if (c === d) n++; return n; }, sum = () => fibres(s.f, s.g).reduce((t, q) => t + q[0] * q[1], 0);
        T.step(); o.start = s.P.length === 4 && size() === 4 && sum() === 4 && s.ok && s.t.join() === '1,0' && med.visible && T.near(ta.position.z, LZ[1]);
        o.one_map_for_each_square = universal(F0, G0) && universal([0, 0, 1, 2], [2, 2, 1]) && universal([1, 1, 1, 1], [1, 1, 1]) && universal([0, 0, 2, 2], [1, 1, 1]);
        setF(0, 2); T.step(); o.rewired = s.f.join() === '2,1,1,2' && T.near(pa[0].h.p.z, LZ[2]) && T.near(pa[0].h.p.x, AX[0]) && s.P.length === size() && size() === 4 && sum() === 4 && universal(s.f, s.g);
        T.dragTo(ht, new V3(AX[3] + 0.3, BY[2] - 0.2, 1)); T.step(); o.routes_disagree = s.t.join() === '3,2' && !s.ok && !med.visible && ht.p.distanceTo(new V3(AX[3], BY[2], 0)) < 1e-9 && T.near(ta.position.z, LZ[2]) && T.near(tb.position.z, LZ[0]);
        [0, 1, 2, 3].forEach(a => setF(a, 1)); [0, 1, 2].forEach(b => setG(b, 1)); T.step(); o.one_height_gives_the_whole_product = s.P.length === 12 && sum() === 12 && s.ok;
        [0, 1, 2, 3].forEach(a => setF(a, 0)); T.step(); o.no_shared_height_gives_the_empty_set = s.P.length === 0 && size() === 0 && !s.ok && dots.every(d => !d.visible) && universal(s.f, s.g);
        setG(1, 0); T.dragTo(ht, new V3(AX[2], BY[1], 0)); T.step(); o.one_column = s.P.length === 4 && s.P.every(p => p[1] === 1) && s.ok && med.visible;
        return o;
      },
    };
  },
};
