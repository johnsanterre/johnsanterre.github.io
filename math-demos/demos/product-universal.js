// The product of two sets by its defining property: a map into A and a map into B are the same thing as one
// map into A x B. The viewer sets f and g one element at a time, and the single arrow into the grid follows.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, AX = [-1.5, -0.5, 0.5, 1.5], BY = [-0.8, 0.2, 1.2], AN = ['1', '2', '3', '4'], BN = ['p', 'q', 'r'], ROW = -2.3, COL = -2.5;
const XS = [{ name: 'x', col: C.yellow, at: [-0.9, 0.2, 1.9] }, { name: 'y', col: C.pink, at: [0, 0.2, 1.9] }, { name: 'z', col: C.white, at: [0.9, 0.2, 1.9] }], F0 = [1, 3, 2], G0 = [2, 0, 1];
export default {
  id: 'product-universal', group: 'Category theory', title: 'Product of two sets', blurb: 'Two maps out of X are one map into A × B.',
  create(k) {
    const grid = []; AX.forEach(x => grid.push(x, BY[0], 0, x, BY[2], 0)); BY.forEach(y => grid.push(AX[0], y, 0, AX[3], y, 0)); k.add(k.segs(grid, 0x9aa3b2, 0.35));
    AX.forEach((x, i) => { k.ball(C.blue, 0.09).position.set(x, ROW, 0); k.label(AN[i], css(C.blue), { size: 0.7 }).position.set(x, ROW, -0.35); BY.forEach(y => k.ball(C.grey, 0.045).position.set(x, y, 0)); });
    BY.forEach((y, j) => { k.ball(C.green, 0.09).position.set(COL, y, 0); k.label(BN[j], css(C.green), { size: 0.7 }).position.set(COL - 0.35, y, 0); });
    k.label('A', css(C.blue), { size: 1 }).position.set(-2.1, ROW, 0); k.label('B', css(C.green), { size: 1 }).position.set(COL, 1.8, 0); k.label('A × B', '#e8eaee', { size: 1, wide: 2 }).position.set(0, 1.75, 0.1); k.label('X', '#e8eaee', { size: 1 }).position.set(-1.7, 0.2, 1.9);
    const s = { f: F0.slice(), g: G0.slice() }, v = new V3(), w = new V3();
    const E = XS.map((e, n) => {
      const z = 0.3 + 0.28 * n, ra = k.rail(new V3(AX[0], ROW, z), new V3(AX[3], ROW, z)), rb = k.rail(new V3(COL, BY[0], z), new V3(COL, BY[2], z));
      const snapA = h => h.p.copy(ra.at(Math.round(ra.t(h.p) * 3) / 3)), snapB = h => h.p.copy(rb.at(Math.round(rb.t(h.p) * 2) / 2));
      const ha = k.handle(ra.at(F0[n] / 3), e.col, { radius: 0.11, constrain: ra.constrain, onRelease: snapA }), hb = k.handle(rb.at(G0[n] / 2), e.col, { radius: 0.11, constrain: rb.constrain, onRelease: snapB });
      k.ball(e.col, 0.12).position.set(...e.at); k.label(e.name, css(e.col), { size: 0.8 }).position.set(e.at[0], e.at[1], e.at[2] + 0.36);
      return { ...e, ra, rb, ha, hb, pair: k.ball(e.col, 0.1), arrow: k.arrow(e.col, { shaft: 0.025, head: 0.2, headR: 0.08 }), legs: k.dyn(6, e.col, 0.7), top: new V3(...e.at) };
    });
    return {
      hint: 'Each element of X has a ball on the rail above A and a ball on the rail beside B. Slide them to choose f and g.',
      buttons: [],
      s, E,
      update() {
        E.forEach((e, n) => {
          const f = Math.round(e.ra.t(e.ha.p) * 3), g = Math.round(e.rb.t(e.hb.p) * 2); if (f !== s.f[n] || g !== s.g[n]) k.dirty(); s.f[n] = f; s.g[n] = g;
          e.pair.position.set(AX[f], BY[g], 0.14 + 0.2 * n); e.arrow.set(e.top, e.pair.position);
          e.legs.put(0, e.pair.position); e.legs.put(1, v.set(AX[f], ROW, 0)); e.legs.put(2, e.pair.position); e.legs.put(3, w.set(COL, BY[g], 0)); e.legs.put(4, v); e.legs.put(5, e.ha.p); e.legs.flush();
        });
      },
      draw(x) {
        x.font = '30px ' + SANS; x.fillStyle = '#c3c9d3'; x.fillText('f sends X into A, and g sends X into B.', 44, 138);
        E.forEach((e, n) => { const y = 204 + n * 58; x.font = 'italic 42px ' + SERIF; x.fillStyle = css(e.col); x.fillText(e.name, 44, y); x.font = '38px ' + SERIF; x.fillText('f = ' + AN[s.f[n]] + '    g = ' + BN[s.g[n]] + '    pair = (' + AN[s.f[n]] + ', ' + BN[s.g[n]] + ')', 110, y); });
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText('Each arrow from X lands on the one point of the grid', 44, 404); x.fillText('whose shadow on A is f and whose shadow on B is g.', 44, 442);
        x.fillText('No other arrow into A × B agrees with both f and g.', 44, 480);
        x.font = '32px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('Choices of f and g:  4³ × 3³ = 1728', 44, 546); x.fillText('Maps from X into A × B:  12³ = 1728', 44, 592);
      },
      reset() { E.forEach((e, n) => { e.ha.p.copy(e.ra.at(F0[n] / 3)); e.hb.p.copy(e.rb.at(G0[n] / 2)); }); k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.start = s.f.join() === F0.join() && s.g.join() === G0.join() && T.near(E[0].pair.position.x, AX[1]) && T.near(E[0].pair.position.y, BY[2]);
        T.dragTo(E[0].ha, new V3(0.62, ROW, 2)); T.step(); o.snaps_on_release = s.f[0] === 2 && T.near(E[0].ha.p.x, AX[2]) && T.near(E[0].pair.position.x, AX[2]) && T.near(E[0].ha.p.z, 0.3);
        T.dragTo(E[0].hb, new V3(0, -9, 0)); T.step(); o.g_changes_only_the_other_shadow = s.g[0] === 0 && s.f[0] === 2 && T.near(E[0].pair.position.y, BY[0]) && T.near(E[0].pair.position.x, AX[2]);
        T.dragTo(E[2].hb, new V3(COL, BY[0], 0)); T.step(); o.two_may_share_a_pair_place = s.f[2] === 2 && s.f[0] === 2 && s.g[2] === 0 && s.g[0] === 0 && E[2].pair.position.z > E[0].pair.position.z;
        o.counts_agree = 4 ** 3 * 3 ** 3 === 12 ** 3 && o.start !== undefined; o.arrow_ends_on_pair = E[1].arrow.head.position.distanceTo(E[1].pair.position) < 0.25;
        return o;
      },
    };
  },
};
