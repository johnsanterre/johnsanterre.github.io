// The Mobius strip: an arrow standing on the strip is carried once round and comes back pointing the other way,
// so the strip has one side. The number of half twists decides the number of sides and of edges.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 1.4, W = 0.45, TH0 = 0.5, TWO = 2 * Math.PI;
export default {
  id: 'mobius', group: 'Topology', title: 'Möbius strip', blurb: 'Carry an arrow once round and it comes back upside down.',
  create(k) {
    const s = { n: 1, th: TH0, laps: 0, same: 1, built: -1 };
    const P = (th, w, out) => { const c = Math.cos(s.n * th / 2), sn = Math.sin(s.n * th / 2); return out.set((R + w * c) * Math.cos(th), (R + w * c) * Math.sin(th), w * sn); };
    // The direction standing straight out of the strip at its middle line, followed without a jump as th grows.
    const N = (th, out) => { const c = Math.cos(s.n * th / 2), sn = Math.sin(s.n * th / 2); return out.set(-sn * Math.cos(th), -sn * Math.sin(th), c); };
    const strip = k.param(120, 6, C.blue, { opacity: 0.75, everyU: 6, everyV: 3 }), e1 = k.dyn(241, C.pink, 1, true), e2 = k.dyn(241, C.teal, 1, true);
    const h = k.handle(P(TH0, 0, new V3()), C.yellow, { radius: 0.12, constrain: v => { let t = Math.atan2(v.y, v.x); t += TWO * Math.round((s.th - t) / TWO); s.th = Math.max(0, Math.min(2 * TWO, t)); return P(s.th, 0, v); } });
    const now = k.arrow(C.yellow, { shaft: 0.035, head: 0.22, headR: 0.09 }), first = k.arrow(C.white, { shaft: 0.018, head: 0.16, headR: 0.06 });
    const a = new V3(), b = new V3(), c = new V3();
    return {
      hint: 'Grab the yellow ball and carry it round the strip. The white arrow marks how the yellow arrow stood on its first visit.',
      buttons: [{ label: () => 'Half twists: ' + s.n, act: () => { s.n = (s.n + 1) % 4; s.th = TH0; P(TH0, 0, h.p); } }],
      s, h,
      update() {
        if (s.built !== s.n) {
          s.built = s.n; strip.set((u, v, out) => P(u * TWO, (v * 2 - 1) * W, out));
          for (let i = 0; i <= 240; i++) { e1.put(i, P(i / 240 * TWO, W, a)); e2.put(i, P(i / 240 * TWO, -W, a)); } e1.flush(); e2.flush(); e2.obj.material.color.setHex(s.n % 2 ? C.pink : C.teal);
        }
        if (!h.held) P(s.th, 0, h.p);
        s.laps = Math.floor(s.th / TWO + 1e-9); const base = s.th - s.laps * TWO; P(s.th, 0, a);
        N(s.th, b); N(base, c); s.same = Math.round(b.dot(c)); now.set(a, b.multiplyScalar(0.75).add(a)); first.set(a, c.multiplyScalar(0.5).add(a));
      },
      draw(x) {
        const odd = s.n % 2 === 1, row = (label, text, y, col = '#e8eaee') => { x.font = '40px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 420, y); };
        row('Half twists', String(s.n), 150); row('Times round', fmt1(s.th / TWO), 208, css(C.yellow)); row('Sides', odd ? '1' : '2', 266, css(C.blue)); row('Edges', odd ? '1' : '2', 324, css(C.pink));
        x.font = '34px ' + SANS; x.fillStyle = s.same < 0 ? css(C.pink) : '#e8eaee';
        x.fillText(s.laps === 0 ? 'The arrow has not been all the way round yet.' : s.same < 0 ? 'Back at the same place, pointing the opposite way.' : 'Back at the same place, pointing the same way.', 44, 404);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText(odd ? 'With an odd number of half twists the arrow returns' : 'With an even number of half twists the arrow returns', 44, 470);
        x.fillText(odd ? 'flipped, so what looked like two sides is one side.' : 'unchanged, so the strip keeps two separate sides.', 44, 508);
        x.fillText(odd ? 'The pink edge is one closed curve, twice as long.' : 'The pink and green edges are two separate curves.', 44, 556);
      },
      reset() { s.n = 1; s.th = TH0; P(TH0, 0, h.p); k.dirty(); },
      test(T) {
        const o = {}, to = th => { T.dragTo(h, new V3(R * Math.cos(th), R * Math.sin(th), 0)); T.step(); };
        T.step(); o.start = s.n === 1 && s.laps === 0 && s.same === 1;
        for (const th of [2, 3.5, 5, 6.5]) to(th); o.once_round_flipped = T.near(s.th, 6.5) && s.laps === 1 && s.same === -1;
        for (const th of [8, 9.5, 11, 12.2, 0]) to(th); o.twice_round_restored = T.near(s.th, 2 * TWO) && s.laps === 2 && s.same === 1;
        to(1); o.stops_at_two_laps = T.near(s.th, 2 * TWO);
        T.press(0); o.two_twists = s.n === 2 && T.near(s.th, TH0); for (const th of [2, 3.5, 5, 6.5]) to(th); o.two_twists_unchanged = s.laps === 1 && s.same === 1;
        T.press(0); for (const th of [2, 3.5, 5, 6.5]) to(th); o.three_twists_flipped = s.n === 3 && s.same === -1;
        const p = new V3(), q = new V3(); P(0, W, p); P(TWO, -W, q); o.edge_joins_other_edge = p.distanceTo(q) < 1e-9;
        return o;
      },
    };
    function fmt1(v) { return v.toFixed(2); }
  },
};
