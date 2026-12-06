// Conditional probability: a unit square cut into the event B (the strip on the left) and the event A (the part under
// the pink cut). The chance of A given B is the share of B's strip that A covers; a straight cut means independence.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, S = 3.4, O = -1.7, ND = 500, SNAP = 0.07, SEED = 4, START = [0.5, 0.7, 0.3];
// A point (u, v) of the unit square is in B when it lies left of B's cut, and in A when it lies under A's cut on its side.
export const inB = (u, pB) => u < pB;
export const inA = (u, v, pB, aB, aN) => v < (u < pB ? aB : aN);
export default {
  id: 'conditional-probability', group: 'Probability', title: 'Conditional probability', blurb: 'A given B is the share of B’s strip that A covers.',
  create(k) {
    const P = (u, v, y = 0) => new V3(O + S * u, y, O + S * v), s = { pB: 0.5, aB: 0, aN: 0, pAB: 0, pA: 0, indep: false, nB: 0, nAB: 0 };
    k.add(k.segs([0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1, 0, 0].flatMap((u, i, a) => i % 2 ? [] : [O + S * u, 0, O + S * a[i + 1]]), 0xffffff, 0.7));
    const clamp = (t, a, b) => Math.max(a, Math.min(b, t)), uOf = v => (v.x - O) / S, vOf = v => (v.z - O) / S;
    const hb = k.handle(P(START[0], 0), C.blue, { constrain: v => v.set(clamp(v.x, O + 0.1 * S, O + 0.9 * S), 0, O) });
    // a pink ball rides up and down the middle of its strip, and clicks level with the other one when it comes close
    const side = (mid, other) => v => { let z = clamp(v.z, O, O + S); if (Math.abs(z - other().p.z) < SNAP) z = other().p.z; return v.set(O + S * mid(), 0, z); };
    const ha = k.handle(P(START[0] / 2, START[1]), C.pink, { radius: 0.13, constrain: side(() => s.pB / 2, () => hn) }), hn = k.handle(P((1 + START[0]) / 2, START[2]), C.pink, { radius: 0.13, constrain: side(() => (1 + s.pB) / 2, () => ha) });
    const qB = k.quad(C.blue, 0.22), qAB = k.quad(C.pink, 0.42), qAN = k.quad(C.pink, 0.42), cut = k.dyn(6, C.pink), cutB = k.dyn(2, C.blue);
    const lab = (t, c, wide = 1) => k.label(t, c, { size: 0.75, wide, upright: true }), lB = lab('B', css(C.blue)), lN = lab('not B', '#9aa3b2', 2), lA = lab('A', '#ffd9e8'), lA2 = lab('A', '#ffd9e8');
    const dots = k.add(new THREE.InstancedMesh(new THREE.CircleGeometry(0.03, 10).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), ND)); dots.frustumCulled = false;
    const D = new Float64Array(2 * ND), g = rng(SEED), Mx = new THREE.Matrix4(), COL = [0x59616f, C.blue, 0xb04a78, 0xffffff].map(c => new THREE.Color(c));   // neither, B only, A only, both
    for (let i = 0; i < ND; i++) { D[2 * i] = g(); D[2 * i + 1] = g(); dots.setMatrixAt(i, Mx.makeTranslation(O + S * D[2 * i], -0.03, O + S * D[2 * i + 1])); }
    return {
      hint: 'Slide the blue ball to move B’s cut. Lift or lower each pink ball to set how much of its strip A covers.',
      buttons: [{ label: () => s.indep ? 'Stepped cut' : 'Straight cut', act: () => { if (s.indep) { ha.p.z = O + S * START[1]; hn.p.z = O + S * START[2]; } else hn.p.z = ha.p.z; } }],
      s, hb, ha, hn,
      update() {
        s.pB = uOf(hb.p); ha.p.x = O + S * s.pB / 2; hn.p.x = O + S * (1 + s.pB) / 2; s.aB = vOf(ha.p); s.aN = vOf(hn.p);
        s.pAB = s.pB * s.aB; s.pA = s.pAB + (1 - s.pB) * s.aN; s.indep = ha.p.z === hn.p.z;
        qB.set(P(0, 0), P(s.pB, 0), P(s.pB, 1), P(0, 1)); qAB.set(P(0, 0, -0.01), P(s.pB, 0, -0.01), P(s.pB, s.aB, -0.01), P(0, s.aB, -0.01)); qAN.set(P(s.pB, 0, -0.01), P(1, 0, -0.01), P(1, s.aN, -0.01), P(s.pB, s.aN, -0.01));
        [P(0, s.aB, -0.02), P(s.pB, s.aB, -0.02), P(s.pB, s.aB, -0.02), P(s.pB, s.aN, -0.02), P(s.pB, s.aN, -0.02), P(1, s.aN, -0.02)].forEach((p, i) => cut.put(i, p)); cut.flush();
        cutB.put(0, P(s.pB, 0, -0.02)); cutB.put(1, P(s.pB, 1, -0.02)); cutB.flush();
        lB.position.copy(P(s.pB / 2, 1)).z += 0.22; lN.position.copy(P((1 + s.pB) / 2, 1)).z += 0.22;
        lA.position.copy(P(0.15 * s.pB, s.aB / 2, -0.05)); lA.visible = s.aB > 0.12; lA2.position.copy(P(1 - 0.15 * (1 - s.pB), s.aN / 2, -0.05)); lA2.visible = s.aN > 0.12;
        s.nB = s.nAB = 0; for (let i = 0; i < ND; i++) { const b = inB(D[2 * i], s.pB), a = inA(D[2 * i], D[2 * i + 1], s.pB, s.aB, s.aN); if (b) { s.nB++; if (a) s.nAB++; } dots.setColorAt(i, COL[(a ? 2 : 0) + (b ? 1 : 0)]); }
        dots.instanceColor.needsUpdate = true; k.dirty();
      },
      draw(x) {
        const row = (label, note, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); const w = x.measureText(label).width; x.textAlign = 'right'; x.fillText(text, 724, y); x.textAlign = 'left'; x.font = '26px ' + SANS; x.fillStyle = '#9aa3b2'; x.fillText(note, 62 + w, y - 2); };
        row('P(B)', 'the width of the blue strip', fmt(s.pB), 140, css(C.blue)); row('P(A and B)', 'the pink inside the strip', fmt(s.pAB, 3), 192);
        row('P(A given B)', 'the pink share of the strip', fmt(s.aB, 3), 244, css(C.pink)); row('P(A given not B)', 'the share outside it', fmt(s.aN, 3), 296, css(C.pink));
        row('P(A)', 'all the pink', fmt(s.pA, 3), 348); row('White dots', s.nAB + ' of the ' + s.nB + ' dots in B', s.nB ? fmt(s.nAB / s.nB, 3) : '', 400);
        x.font = '28px ' + SANS; x.fillStyle = s.indep ? css(C.green) : '#c3c9d3';
        (s.indep ? ['The pink cut is straight: A covers the same share of', 'every strip. Learning that B happened leaves the chance', 'of A where it was, and P(A and B) = P(A) × P(B).', 'That is what it means for A and B to be independent.']
          : ['A given B is the share of B’s strip that A covers:', 'P(A and B) ÷ P(B). Here the pink cut is a step, so', 'learning that B happened ' + (s.aB > s.aN ? 'raises' : 'lowers') + ' the chance of A', 'from ' + fmt(s.pA) + ' to ' + fmt(s.aB) + '. Level the pink balls to end that.']).forEach((t, i) => x.fillText(t, 44, 450 + 38 * i));
        x.fillStyle = '#c3c9d3'; x.fillText('The ' + ND + ' random dots give the same share by counting.', 44, 602);
      },
      reset() { hb.p.copy(P(START[0], 0)); ha.p.copy(P(START[0] / 2, START[1])); hn.p.copy(P((1 + START[0]) / 2, START[2])); k.dirty(); },
      test(T) {
        // areas found by adding up the height of the pink region over 4000 thin columns of the square
        const o = {}, G = 4000, area = f => { let t = 0; for (let i = 0; i < G; i++) { const u = (i + 0.5) / G; t += f(u) * (inB(u, s.pB) ? s.aB : s.aN); } return t / G; };
        T.step(); o.start = T.near(s.pB, 0.5, 1e-9) && T.near(s.aB, 0.7, 1e-9) && T.near(s.aN, 0.3, 1e-9) && !s.indep;
        o.share_of_the_strip = T.near(area(u => inB(u, s.pB)) / s.pB, s.aB, 1e-3) && T.near(area(u => inB(u, s.pB)), s.pAB, 1e-3) && T.near(area(() => 1), s.pA, 1e-3) && T.near(s.pA, 0.5, 1e-9);
        const e = qAB.edge.arr; o.drawn_rectangle = T.near((e[3] - e[0]) * (e[11] - e[5]) / S / S, s.pAB, 1e-5);
        const g2 = rng(SEED); let nB = 0, nAB = 0; for (let i = 0; i < ND; i++) { const u = g2(), v = g2(); if (u < 0.5) { nB++; if (v < 0.7) nAB++; } }
        o.dots_counted = nB === s.nB && nAB === s.nAB && Math.abs(nAB / nB - 0.7) < 4 * Math.sqrt(0.21 / nB);
        T.dragTo(hb, P(0.8, 0.3)); T.step(); o.wider_strip_same_share = T.near(s.pB, 0.8, 1e-9) && T.near(s.aB, 0.7, 1e-9) && T.near(hb.p.z, O) && T.near(s.pA, 0.8 * 0.7 + 0.2 * 0.3, 1e-9) && T.near(ha.p.x, O + S * 0.4, 1e-9) && T.near(area(() => 1), s.pA, 1e-3);
        T.dragTo(hn, P(0.3, 0.71)); T.step(); o.snaps_straight = s.indep && s.aN === s.aB && T.near(hn.p.x, O + S * 0.9, 1e-9) && T.near(s.pAB, s.pA * s.pB, 1e-12) && T.near(s.pA, s.aB, 1e-12);
        T.press(0); T.step(); o.tilt_button = !s.indep && T.near(s.aN, 0.3, 1e-9) && Math.abs(s.pAB - s.pA * s.pB) > 0.05; T.press(0); T.step(); o.straighten_button = s.indep && T.near(s.pA, s.aB, 1e-12);
        T.dragTo(ha, P(0.2, 1.4, 1)); T.step(); o.cut_stays_in_square = T.near(s.aB, 1, 1e-9) && !s.indep && T.near(ha.p.y, 0) && T.near(s.pAB, s.pB, 1e-9);
        T.dragTo(hb, P(-3, 0.5)); T.step(); o.strip_never_empty = T.near(s.pB, 0.1, 1e-9) && T.near(area(u => inB(u, s.pB)) / s.pB, s.aB, 2e-3);
        return o;
      },
    };
  },
};
