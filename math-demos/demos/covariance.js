// Covariance: a two-dimensional bell curve. The white ball sets its centre; the yellow ball sets its long axis
// (direction and spread) and the green ball its short axis. The covariance matrix and the correlation follow.
import { THREE, C, css, fmt, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, HZ = 2.4;
export function cov(a1, s1, s2) { const c = Math.cos(a1), s = Math.sin(a1); return [[s1 * s1 * c * c + s2 * s2 * s * s, (s1 * s1 - s2 * s2) * c * s], [(s1 * s1 - s2 * s2) * c * s, s1 * s1 * s * s + s2 * s2 * c * c]]; }
export default {
  id: 'covariance', group: 'ML: data and probability', title: 'Covariance and the bell', blurb: 'Stretch and turn a two-dimensional bell curve.',
  create(k) {
    k.refGrid(2);
    const s = { a: Math.PI / 4, s1: 1.0, s2: 0.45, S: null, rho: 0 }, flat = v => { clampBox(v, 1.95); v.z = 0; return v; };
    const hm = k.handle(new V3(0, 0, 0), C.white, { radius: 0.12, constrain: flat });
    const h1 = k.handle(new V3(Math.cos(s.a), Math.sin(s.a), 0), C.yellow, { radius: 0.12, constrain: v => { flat(v); const d = v.clone().sub(hm.p); if (d.length() < 0.15) d.setLength(0.15); if (d.length() > 1.6) d.setLength(1.6); return v.copy(hm.p).add(d); } });
    const h2 = k.handle(new V3(-Math.sin(s.a) * s.s2, Math.cos(s.a) * s.s2, 0), C.green, { radius: 0.11, constrain: v => { flat(v); const u = new V3(-Math.sin(s.a), Math.cos(s.a), 0), t = Math.max(0.12, Math.min(1.6, v.clone().sub(hm.p).dot(u))); return v.copy(hm.p).addScaledVector(u, t); } });
    const surf = k.liveSurface({ n: 44, opacity: 0.8 }), lo = new THREE.Color(0x173a5e), mid = new THREE.Color(0x3aa7c4), hi = new THREE.Color(0xf0e6a0), ell = k.dyn(2 * 2 * 64, C.white, 0.8), axes = k.dyn(4, 0xffffff, 0.6);
    const key = { a: '' }, last = new V3();
    return {
      hint: 'Move the yellow ball to turn and stretch the bell, the green ball for its width, the white ball to move it.',
      buttons: [{ label: () => 'Make it round', act: () => { const r = h1.p.clone().sub(hm.p).length(); h2.p.copy(hm.p).add(new V3(-Math.sin(s.a), Math.cos(s.a), 0).multiplyScalar(r)); } }],
      s, hm, h1, h2,
      update() {
        const shift = hm.p.clone().sub(last); if (shift.lengthSq() > 0) { h1.p.add(shift); h2.p.add(shift); last.copy(hm.p); }   // the axes ride with the centre
        if (!h1.held) h1.constrain(h1.p); const d = h1.p.clone().sub(hm.p); s.a = Math.atan2(d.y, d.x); s.s1 = d.length();
        if (!h2.held) { const t = Math.max(0.12, Math.min(1.6, h2.p.clone().sub(hm.p).dot(new V3(-Math.sin(s.a), Math.cos(s.a), 0)))); h2.p.copy(hm.p).add(new V3(-Math.sin(s.a), Math.cos(s.a), 0).multiplyScalar(t)); }
        s.s2 = h2.p.clone().sub(hm.p).length(); s.S = cov(s.a, s.s1, s.s2); s.rho = s.S[0][1] / Math.sqrt(s.S[0][0] * s.S[1][1]); s.peak = 1 / (2 * Math.PI * s.s1 * s.s2);
        const K = [hm.p.x, hm.p.y, s.a, s.s1, s.s2].map(v => v.toFixed(4)).join();
        if (K !== key.a) {
          key.a = K; const [[a, b], [, c]] = s.S, det = a * c - b * b, ia = c / det, ib = -b / det, ic = a / det;
          surf.set((x, y) => { const dx = x - hm.p.x, dy = y - hm.p.y; return Math.min(HZ, 2.0 * Math.exp(-0.5 * (ia * dx * dx + 2 * ib * dx * dy + ic * dy * dy)) / (2 * Math.PI * Math.sqrt(det))); }, (x, y, z, col) => { const t = z / HZ; if (t < 0.25) col.lerpColors(lo, mid, t / 0.25); else col.lerpColors(mid, hi, Math.min(1, (t - 0.25) / 0.75)); });
          const ca = Math.cos(s.a), sa = Math.sin(s.a); let m = 0;
          for (const r of [1, 2]) for (let i = 0; i < 64; i++) for (const t of [i, i + 1]) { const th = t / 64 * Math.PI * 2, ex = r * s.s1 * Math.cos(th), ey = r * s.s2 * Math.sin(th); ell.put(m++, new V3(hm.p.x + ex * ca - ey * sa, hm.p.y + ex * sa + ey * ca, 0.01)); }
          ell.flush(m); axes.put(0, hm.p); axes.put(1, h1.p); axes.put(2, hm.p); axes.put(3, h2.p); axes.flush(4);
        }
        k.dirty();
      },
      draw(x) {
        const S = s.S; if (!S) return; x.font = '36px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Covariance matrix', 44, 136);
        x.font = '40px ' + SERIF; x.fillText('[ ' + fmt(S[0][0], 3) + '   ' + fmt(S[0][1], 3) + ' ]', 70, 196); x.fillText('[ ' + fmt(S[1][0], 3) + '   ' + fmt(S[1][1], 3) + ' ]', 70, 248);
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 460, y); };
        row('Correlation', fmt(s.rho, 3), 320); row('Spreads along the axes', fmt(s.s1) + ', ' + fmt(s.s2), 372, css(C.yellow)); row('Determinant', fmt(S[0][0] * S[1][1] - S[0][1] ** 2, 3), 424);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The axes are the eigenvectors of the matrix, and the', 'spreads squared are its eigenvalues. Turning a long', 'bell to 45 degrees makes x and y correlated.'].forEach((l, i) => x.fillText(l, 44, 490 + 38 * i));
      },
      reset() { s.a = Math.PI / 4; hm.p.set(0, 0, 0); last.set(0, 0, 0); h1.p.set(Math.cos(s.a), Math.sin(s.a), 0); h2.p.set(-Math.sin(s.a) * 0.45, Math.cos(s.a) * 0.45, 0); key.a = ''; k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.at_45 = T.near(s.S[0][0], 0.6013, 1e-3) && T.near(s.S[0][1], 0.3988, 1e-3) && T.near(s.rho, 0.3988 / 0.6013, 1e-3);
        T.press(0); T.step(); o.round_no_correlation = T.near(s.rho, 0, 1e-6) && T.near(s.S[0][0], s.S[1][1], 1e-6);
        T.dragTo(h1, new V3(1.2, 0, 0)); T.step(); o.aligned = T.near(s.S[0][1], 0, 1e-9) && T.near(s.S[0][0], 1.44, 1e-6);
        T.dragTo(hm, new V3(0.5, 0.5, 0)); T.step(); o.centre_carries = T.near(s.s1, 1.2, 1e-6) && T.near(h1.p.x, 1.7, 1e-6) && T.near(s.S[0][1], 0, 1e-9);
        return o;
      },
    };
  },
};
