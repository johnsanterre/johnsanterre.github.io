// Second derivative test: a surface with a level spot at its centre. Its three second derivatives make the
// Hessian matrix, and the signs of the Hessian's two eigenvalues say whether the spot is a minimum, a maximum
// or a saddle. The viewer sets the three second derivatives.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, RAD = 1.2, ZERO = 0.05, NAMES = ['fxx', 'fxy', 'fyy'], RY = [-1.45, -1.85, -2.25], CASES = [{ name: 'Minimum', v: [0.9, 0, 0.6] }, { name: 'Saddle', v: [0.9, 0.3, -0.7] }, { name: 'Maximum', v: [-0.7, 0.2, -0.9] }];
export const f = (a, b, c, x, y) => 0.5 * (a * x * x + 2 * b * x * y + c * y * y);
// the eigenvalues of [[a, b], [b, c]], larger first, and the angle of the first one's direction
export function eig(a, b, c) { const m = (a + c) / 2, d = Math.hypot((a - c) / 2, b); return { l1: m + d, l2: m - d, phi: 0.5 * Math.atan2(2 * b, a - c) }; }
// the test as it is taught: D = fxx fyy - fxy^2, then the sign of fxx
export const verdict = (a, b, c) => { const D = a * c - b * b; return D > 1e-9 ? (a > 0 ? 'minimum' : 'maximum') : D < -1e-9 ? 'saddle' : 'undecided'; };
export default {
  id: 'hessian-test', group: 'Calculus', title: 'Second derivative test', blurb: 'Bend a surface into a bowl, a dome or a saddle.',
  create(k) {
    k.refGrid(2); k.ball(C.white, 0.05);
    const s = { a: 0, b: 0, c: 0, D: 0, l1: 0, l2: 0, phi: 0, kind: '', i: 0 }, tOf = v => (v + 1) / 2; let built = '';
    const rails = RY.map(y => k.rail(new V3(-1.2, y, 0), new V3(1.2, y, 0))), hs = rails.map((r, i) => k.handle(r.at(tOf(CASES[0].v[i])), C.yellow, { radius: 0.11, constrain: r.constrain }));
    NAMES.forEach((t, i) => { k.label(t, '#e8eaee', { size: 0.5, wide: 2 }).position.set(i === 1 ? 1.62 : -1.62, RY[i], 0.05); });   // the middle name sits at the other end, clear of its neighbours
    const surf = k.param(14, 48, C.teal, { opacity: 0.78, everyU: 7, everyV: 6 }), lines = [0, 1].map(() => { const r = k.param(24, 1, C.green, { opacity: 1, wire: 0 }); r.mesh.material.emissiveIntensity = 0.7; return r; });
    const tint = l => l > 1e-9 ? C.green : l < -1e-9 ? C.red : C.white, val = i => { const v = 2 * rails[i].t(hs[i].p) - 1; return Math.abs(v) < ZERO ? 0 : v; };   // close to zero counts as zero, so the edge cases can be reached by hand
    const load = n => { s.i = n; hs.forEach((h, i) => h.p.copy(rails[i].at(tOf(CASES[n].v[i])))); k.dirty(); };
    return {
      hint: 'Slide the three yellow balls: the bending along x, the twist, and the bending along y.',
      buttons: [{ label: () => CASES[(s.i + 1) % CASES.length].name, act: () => load((s.i + 1) % CASES.length) }],
      s, hs, rails,
      update() {
        const a = s.a = val(0), b = s.b = val(1), c = s.c = val(2), key = a + '|' + b + '|' + c; if (key === built) return; built = key;
        s.D = a * c - b * b; Object.assign(s, eig(a, b, c)); s.kind = verdict(a, b, c);
        surf.set((u, v, out) => { const x = RAD * u * Math.cos(2 * Math.PI * v), y = RAD * u * Math.sin(2 * Math.PI * v); return out.set(x, y, f(a, b, c, x, y)); });
        lines.forEach((r, j) => { const l = j ? s.l2 : s.l1, ex = Math.cos(s.phi + j * Math.PI / 2), ey = Math.sin(s.phi + j * Math.PI / 2), col = tint(l); r.mesh.material.color.setHex(col); r.mesh.material.emissive.setHex(col);
          r.set((u, v, out) => { const t = RAD * (2 * u - 1), w = (v - 0.5) * 0.07; return out.set(t * ex - w * ey, t * ey + w * ex, 0.5 * l * t * t + 0.015); }); });
        k.dirty();
      },
      draw(x) {
        x.font = '34px ' + SERIF; x.fillStyle = '#e8eaee'; [s.a, s.b, s.c].forEach((v, i) => x.fillText(NAMES[i] + ' = ' + fmt(v), 44 + 232 * i, 140));
        x.font = '38px ' + SERIF; x.fillText('D = fxx · fyy − fxy²', 44, 200); x.fillText(fmt(s.D, 3), 500, 200); x.fillText('Eigenvalues', 44, 254);
        x.fillStyle = css(tint(s.l1)); x.fillText(fmt(s.l1), 400, 254); x.fillStyle = css(tint(s.l2)); x.fillText(fmt(s.l2), 540, 254);
        x.font = '600 50px ' + SANS; x.fillStyle = css(C.yellow); x.fillText({ minimum: 'A minimum', maximum: 'A maximum', saddle: 'A saddle', undecided: 'The test cannot decide' }[s.kind], 44, 330);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const why = { minimum: ['D is positive and fxx is positive, so both eigenvalues', 'are positive: the surface bends up in every direction', 'from the level spot at the centre.'],
          maximum: ['D is positive and fxx is negative, so both eigenvalues', 'are negative: the surface bends down in every', 'direction from the level spot at the centre.'],
          saddle: ['D is negative, so the eigenvalues have opposite signs.', 'The surface bends up along the green line and down', 'along the red one: neither a top nor a bottom.'],
          undecided: s.l1 === 0 && s.l2 === 0 ? ['Every second derivative is zero, so the surface is', 'flat. The second derivatives say nothing here.', ''] : ['D is zero, so one eigenvalue is zero and the surface', 'is level along the white line. For a general function', 'the answer would hang on higher derivatives.'] }[s.kind];
        why.concat(['The coloured lines run along the two eigenvectors,', 'the directions of the most and the least bending.', 'D is the product of the two eigenvalues.']).forEach((l, i) => x.fillText(l, 44, 388 + 38 * i + (i > 2 ? 12 : 0)));
      },
      reset() { load(0); },
      test(T) {
        const o = {}, set = (a, b, c) => { [a, b, c].forEach((v, i) => T.dragTo(hs[i], rails[i].at((v + 1) / 2))); T.step(); };
        // an independent reading: look at the heights on a ring round the centre
        const ring = (a, b, c) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < 720; i++) { const x = Math.cos(i * Math.PI / 360), y = Math.sin(i * Math.PI / 360), z = 0.5 * (a * x * x + 2 * b * x * y + c * y * y); lo = Math.min(lo, z); hi = Math.max(hi, z); }
          return lo > 1e-9 ? 'minimum' : hi < -1e-9 ? 'maximum' : lo < -1e-9 && hi > 1e-9 ? 'saddle' : 'undecided'; };
        T.step(); o.start_minimum = s.kind === 'minimum' && T.near(s.l1, 0.9, 1e-9) && T.near(s.l2, 0.6, 1e-9) && T.near(s.D, 0.54, 1e-9);
        set(0.6, 0.7, -0.4); const ex = Math.cos(s.phi), ey = Math.sin(s.phi);
        o.eigenvalues = T.near(s.l1 + s.l2, 0.2, 1e-9) && T.near(s.l1 * s.l2, s.D, 1e-9) && T.near(s.D, -0.73, 1e-9) && s.kind === 'saddle';
        o.eigenvectors = T.near(0.6 * ex + 0.7 * ey, s.l1 * ex, 1e-9) && T.near(0.7 * ex - 0.4 * ey, s.l1 * ey, 1e-9) && T.near(-0.6 * ey + 0.7 * ex, -s.l2 * ey, 1e-9) && T.near(-0.7 * ey - 0.4 * ex, s.l2 * ex, 1e-9);
        let agree = true; const vs = [-0.9, -0.5, 0, 0.4, 0.8]; for (const a of vs) for (const b of vs) for (const c of vs) if (verdict(a, b, c) !== ring(a, b, c)) agree = false; o.test_agrees_with_the_surface = agree;
        T.press(0); o.saddle = s.kind === 'saddle' && s.l1 > 0 && s.l2 < 0 && f(s.a, s.b, s.c, Math.cos(s.phi), Math.sin(s.phi)) > 0 && f(s.a, s.b, s.c, -Math.sin(s.phi), Math.cos(s.phi)) < 0 && ring(s.a, s.b, s.c) === 'saddle';
        T.press(0); o.maximum = s.kind === 'maximum' && s.l1 < 0 && ring(s.a, s.b, s.c) === 'maximum'; T.press(0); o.minimum_again = s.kind === 'minimum' && s.i === 0;
        set(0.03, 0.02, 0.5); o.zero_eigenvalue_undecided = s.a === 0 && s.b === 0 && s.kind === 'undecided' && s.l2 === 0 && T.near(s.l1, 0.5, 1e-9) && ring(0, 0, 0.5) === 'undecided';
        T.dragTo(hs[1], new V3(9, 1, 1)); T.step(); o.rail_end = T.near(s.b, 1, 1e-9) && T.near(hs[1].p.z, 0) && T.near(hs[1].p.y, RY[1]) && s.kind === 'saddle';
        return o;
      },
    };
  },
};
