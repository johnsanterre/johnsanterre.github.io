// Softmax and temperature: three scores become three probabilities. The probabilities are a point on the triangle
// where p1 + p2 + p3 = 1. Lowering the temperature pushes the point to the corner of the largest score; raising it
// pulls the point to the middle. The yellow curve is the point's path over every temperature.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TEMPS = [1, 0.5, 0.2, 2, 5], COL = [C.red, C.green, C.blue], RY = [-1.3, -1.75, -2.2], ZMAX = 3, S = 2.2, O = new V3(-0.6, 0.6, 0);
export function softmax(z, T) { const m = Math.max(...z), e = z.map(v => Math.exp((v - m) / T)), s = e.reduce((a, b) => a + b); return e.map(v => v / s); }
const onTri = p => new V3(O.x + S * p[0], O.y + S * p[1], O.z + S * p[2]);
export default {
  id: 'softmax', group: 'ML: neural networks', title: 'Softmax and temperature', blurb: 'Scores become probabilities on a triangle.',
  create(k) {
    const s = { ti: 0, z: [1.2, 0.4, -0.6], p: [0, 0, 0] };
    const rails = RY.map(y => k.rail(new V3(-2, y, 0), new V3(2, y, 0))), toZ = (r, v) => -ZMAX + 2 * ZMAX * r.t(v);
    const hs = rails.map((r, i) => k.handle(r.at((s.z[i] + ZMAX) / (2 * ZMAX)), COL[i], { radius: 0.12, constrain: r.constrain }));
    [0, 1, 2].forEach(i => { const l = k.label('z' + (i + 1), css(COL[i]), { size: 0.7 }); l.position.set(-2.45, RY[i], 0.05); });
    const axes = [];
    [0, 1, 2].forEach(i => { const e = [0, 0, 0]; e[i] = 1; const t = onTri(e); axes.push(O.x, O.y, O.z, t.x, t.y, t.z); const l = k.label('p' + (i + 1), css(COL[i]), { size: 0.7 }); l.position.copy(t).add(new V3(i === 0 ? 0.25 : 0, i === 1 ? 0.25 : 0, i === 2 ? 0.25 : 0)); });
    k.add(k.segs(axes, 0x9aa3b2, 0.6));
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([...onTri([1, 0, 0]).toArray(), ...onTri([0, 1, 0]).toArray(), ...onTri([0, 0, 1]).toArray()], 3)); tri.setAttribute('color', new THREE.Float32BufferAttribute([...new THREE.Color(C.red).toArray(), ...new THREE.Color(C.green).toArray(), ...new THREE.Color(C.blue).toArray()], 3));
    k.add(new THREE.Mesh(tri, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })));
    const dot = k.ball(C.yellow, 0.1), path = k.dyn(120, C.yellow, 0.7, true), drops = k.dyn(6, 0xffffff, 0.5);
    const bars = COL.map((c, i) => { const m = k.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 1).translate(0, 0, 0.5), new THREE.MeshLambertMaterial({ color: c }))); m.position.set(1.35 + 0.42 * i, -0.4, 0); return m; });
    return {
      hint: 'Slide the three coloured balls to set the scores. The yellow ball on the triangle is the probabilities.',
      buttons: [{ label: () => 'Temperature ' + TEMPS[(s.ti + 1) % TEMPS.length], act: () => { s.ti = (s.ti + 1) % TEMPS.length; } }],
      s, hs,
      update() {
        s.z = hs.map((h, i) => toZ(rails[i], h.p)); s.p = softmax(s.z, TEMPS[s.ti]); const pt = onTri(s.p); dot.position.copy(pt);
        for (let i = 0; i < 120; i++) { const T = Math.exp(-3.5 + 7 * i / 119); path.put(i, onTri(softmax(s.z, T))); } path.flush(120);
        [0, 1, 2].forEach(i => { const e = s.p.slice(); e[i] = 0; drops.put(2 * i, pt); drops.put(2 * i + 1, onTri(e)); bars[i].scale.set(1, 1, Math.max(0.001, 2 * s.p[i])); }); drops.flush(6);
        k.dirty();
      },
      draw(x) {
        x.font = '36px ' + SERIF; [0, 1, 2].forEach(i => { x.fillStyle = css(COL[i]); x.fillText('z' + (i + 1) + ' = ' + fmt(s.z[i]), 44, 140 + 52 * i); x.fillText('p' + (i + 1) + ' = ' + fmt(s.p[i], 3), 400, 140 + 52 * i); });
        x.fillStyle = '#e8eaee'; x.fillText('Temperature T = ' + TEMPS[s.ti], 44, 320);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['p = exp(z / T) divided by the sum of all three.', 'Adding one amount to every score changes nothing.', 'Low T is nearly a hard choice of the largest score;', 'high T spreads the probability evenly.', 'Language models sample their next word this way.'].forEach((l, i) => x.fillText(l, 44, 390 + 38 * i));
      },
      reset() { s.ti = 0; s.z = [1.2, 0.4, -0.6]; hs.forEach((h, i) => h.p.copy(rails[i].at((s.z[i] + ZMAX) / (2 * ZMAX)))); k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.sums_to_one = T.near(s.p[0] + s.p[1] + s.p[2], 1, 1e-12) && s.p[0] > s.p[1] && s.p[1] > s.p[2];
        hs.forEach((h, i) => T.dragTo(h, rails[i].at(0.5))); T.step(); o.equal_scores = s.p.every(p => T.near(p, 1 / 3));
        const a = softmax([1, 2, 3], 1), b = softmax([11, 12, 13], 1); o.shift_invariant = a.every((v, i) => T.near(v, b[i], 1e-12));
        o.cold_picks_max = softmax([0, 0.5, 1], 0.01)[2] > 0.999; o.hot_spreads = Math.max(...softmax([0, 0.5, 1], 100)) < 0.34;
        T.press(0); o.next_temp = TEMPS[s.ti] === 0.5;
        return o;
      },
    };
  },
};
