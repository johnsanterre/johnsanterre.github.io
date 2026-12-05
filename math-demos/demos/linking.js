// Linking number: how many times one closed loop passes through another. It is computed here by Gauss's double
// integral over the two loops, which lands on a whole number whenever the loops do not touch.
import { THREE, C, css, fmt, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NA = 90, TWO = 2 * Math.PI, C0 = [1, 0, 0];
export default {
  id: 'linking', group: 'Topology', title: 'Linking number', blurb: 'Two loops, and the number of times one threads the other.',
  create(k) {
    k.refGrid(2);
    const s = { raw: 0, lk: 0, gap: 0, twice: false, flip: false, built: '' };
    const h = k.handle(new V3(...C0), C.pink, { constrain: v => clampBox(v, 2) });
    const A = []; for (let i = 0; i < NA; i++) A.push(new V3(Math.cos(TWO * i / NA), Math.sin(TWO * i / NA), 0));
    const la = k.dyn(NA + 1, C.blue, 1, true); A.forEach((p, i) => la.put(i, p)); la.put(NA, A[0]); la.flush();
    const lb = k.dyn(2 * NA + 1, C.pink, 1, true), ta = k.arrow(C.blue, { shaft: 0.04, head: 0.26, headR: 0.1 }), tb = k.arrow(C.pink, { shaft: 0.04, head: 0.26, headR: 0.1 });
    ta.set(new V3(1, -0.2, 0), new V3(1, 0.2, 0)); let B = [];
    function loopB() {
      const n = s.twice ? 2 * NA : NA, turns = s.twice ? 2 : 1, c = h.p; B = [];
      for (let i = 0; i < n; i++) { const t = (s.flip ? 1 : -1) * TWO * turns * i / n, rho = s.twice ? 1 + 0.22 * Math.cos(t / 2) : 1; B.push(new V3(c.x + rho * Math.cos(t), c.y + (s.twice ? 0.18 * Math.sin(t / 2) : 0), c.z + rho * Math.sin(t))); }
    }
    // Gauss's integral, with each loop as short straight pieces: the sum of (r . (da x db)) / |r|^3 over all pairs, over 4 pi.
    function gauss() {
      let sum = 0, gap = 9; const da = new V3(), db = new V3(), r = new V3(), ma = new V3(), mb = new V3(), cr = new V3();
      for (let i = 0; i < A.length; i++) { const a0 = A[i], a1 = A[(i + 1) % A.length]; da.subVectors(a1, a0); ma.addVectors(a0, a1).multiplyScalar(0.5);
        for (let j = 0; j < B.length; j++) { const b0 = B[j], b1 = B[(j + 1) % B.length]; db.subVectors(b1, b0); mb.addVectors(b0, b1).multiplyScalar(0.5); r.subVectors(ma, mb); const d = r.length(); gap = Math.min(gap, d); sum += r.dot(cr.crossVectors(da, db)) / (d * d * d); } }
      s.raw = sum / (4 * Math.PI); s.gap = gap; s.lk = Math.round(s.raw);
    }
    return {
      hint: 'Grab the pink ball and move the pink loop. Pass it through the blue loop and the number changes by one.',
      buttons: [{ label: () => s.twice ? 'Wind once' : 'Wind twice', act: () => { s.twice = !s.twice; } }, { label: () => 'Reverse pink', act: () => { s.flip = !s.flip; } }],
      s, h,
      update() {
        const key = [h.p.x, h.p.y, h.p.z, s.twice, s.flip].join('|'); if (key === s.built) return; s.built = key;
        loopB(); B.forEach((p, i) => lb.put(i, p)); lb.put(B.length, B[0]); lb.flush(B.length + 1); tb.set(B[0].clone().addScaledVector(B[1].clone().sub(B[0]).normalize(), -0.2), B[0].clone().addScaledVector(B[1].clone().sub(B[0]).normalize(), 0.2)); gauss(); k.dirty();
      },
      draw(x) {
        const close = s.gap < 0.08;
        x.font = '58px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText(close ? 'The loops touch' : 'Linking number = ' + (s.lk < 0 ? '−' : '') + Math.abs(s.lk), 44, 170);
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 560, y); };
        row('Value of Gauss’s integral', fmt(s.raw, 3), 250); row('Smallest gap between loops', fmt(s.gap), 304, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText(close ? 'Where the loops cross, the integral jumps from one' : s.lk === 0 ? 'The loops can be pulled apart without cutting.' : 'The loops cannot be pulled apart without cutting.', 44, 384);
        x.fillText(close ? 'whole number to the next.' : 'Moving or bending a loop leaves the number alone.', 44, 422);
        x.fillText('The integral adds up, over every pair of points, how', 44, 474); x.fillText('one loop turns as seen from the other. The arrows', 44, 512); x.fillText('give each loop a direction; reversing one flips the sign.', 44, 550);
      },
      reset() { s.twice = false; s.flip = false; h.p.set(...C0); k.dirty(); },
      test(T) {
        const o = {}; T.step(); const first = s.lk; o.linked = first === 1 && Math.abs(Math.abs(s.raw) - 1) < 0.01;
        T.dragTo(h, new V3(1.2, 0.3, 0.2)); T.step(); o.moved_same_number = s.lk === first;
        T.press(1); o.reversed = s.lk === -first; T.press(1);
        T.press(0); o.twice = s.twice && s.lk === 2 * first && Math.abs(Math.abs(s.raw) - 2) < 0.02; T.press(0);
        T.dragTo(h, new V3(2, 2, 0)); T.step(); o.apart = s.lk === 0 && Math.abs(s.raw) < 0.01 && T.near(h.p.x, 2);
        T.dragTo(h, new V3(0, 0, 1.5)); T.step(); o.above = s.lk === 0;
        return o;
      },
    };
  },
};
