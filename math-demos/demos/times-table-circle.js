// Multiplication on a clock: n points round a circle, and each point i joined to the point k × i, counted on round
// the circle past n. The chords all touch one curve with k − 1 cusps: the cardioid for k = 2, the nephroid for k = 3.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NMIN = 10, NMAX = 200, N0 = 100, KMIN = 2, KMAX = 30, R = 1.6, CZ = 0.35, TWO = 2 * Math.PI, M = 600;
// Where point i goes, and the place a fraction u of the way round the unit circle (starting at the bottom) as [x, z].
export const image = (i, k, n) => (k * i) % n;
export const rim = u => [Math.sin(TWO * u), -Math.cos(TWO * u)];
// The curve the chords touch: on the chord from rim(u) to rim(k u), k parts from the far end and 1 from the near end.
export const envelope = (u, k) => { const a = rim(u), b = rim(k * u); return [(k * a[0] + b[0]) / (k + 1), (k * a[1] + b[1]) / (k + 1)]; };
const NAME = k => (k === 2 ? 'the cardioid' : k === 3 ? 'the nephroid' : 'an epicycloid with ' + (k - 1) + ' cusps');
export default {
  id: 'times-table-circle', group: 'Number theory', title: 'Multiplication on a clock', blurb: 'Join each point to its multiple; a curve appears.',
  create(k) {
    const s = { n: 0, k: 0, show: true, traced: true }, ring = []; for (let i = 0; i < 160; i++) { const a = rim(i / 160), b = rim((i + 1) / 160); ring.push(R * a[0], 0, CZ + R * a[1], R * b[0], 0, CZ + R * b[1]); }
    k.add(k.segs(ring, 0x9aa3b2, 0.6));
    const rn = k.rail(new V3(-1.7, -0.4, -1.5), new V3(1.7, -0.4, -1.5)), rk = k.rail(new V3(-1.7, -0.4, -1.95), new V3(1.7, -0.4, -1.95)), tn = n => (n - NMIN) / (NMAX - NMIN), tk = q => (q - KMIN) / (KMAX - KMIN);
    const hn = k.handle(rn.at(tn(N0)), C.green, { radius: 0.13, constrain: rn.constrain }), hk = k.handle(rk.at(0), C.pink, { radius: 0.13, constrain: rk.constrain, onRelease: h => h.p.copy(rk.at(tk(s.k))) });
    k.label('n', css(C.green), { size: 0.7 }).position.set(-2.0, -0.4, -1.5); k.label('k', css(C.pink), { size: 0.7 }).position.set(-2.0, -0.4, -1.95);
    const chords = k.dyn(2 * NMAX, C.blue, 0.7), curve = k.dyn(M + 1, C.yellow, 1, true), v = new V3(), P = u => { const a = rim(u); return v.set(R * a[0], 0, CZ + R * a[1]); };
    const dots = k.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(NMAX * 3), 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 0.009 }))); dots.frustumCulled = false;
    function build() {
      const { n, k: q } = s, pos = dots.geometry.attributes.position;
      for (let i = 0; i < n; i++) { chords.put(2 * i, P(i / n)); pos.setXYZ(i, v.x, -0.01, v.z); chords.put(2 * i + 1, P(image(i, q, n) / n)); }
      chords.flush(2 * n); pos.needsUpdate = true; dots.geometry.setDrawRange(0, n);
      for (let j = 0; j <= M; j++) { const e = envelope(j / M, q); curve.put(j, v.set(R * e[0], -0.02, CZ + R * e[1])); } curve.flush(M + 1);
      s.traced = n >= 6 * (q - 1); k.dirty();
    }
    return {
      hint: 'Slide the green ball to set the number of points n and the pink ball to set the multiplier k.',
      buttons: [{ label: () => s.show ? 'Hide curve' : 'Show curve', act: () => { s.show = !s.show; } }],
      s, hn, hk, chords, curve,
      update() {
        const n = NMIN + Math.round(rn.t(hn.p) * (NMAX - NMIN)), q = KMIN + Math.round(rk.t(hk.p) * (KMAX - KMIN)); if (n !== s.n || q !== s.k) { s.n = n; s.k = q; build(); }
        curve.obj.visible = s.show && s.traced;
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        const i = Math.floor(0.7 * s.n), to = image(i, s.k, s.n), r = s.k % s.n;
        row('Points on the circle, n', String(s.n), 150, css(C.green)); row('Multiplier, k', String(s.k), 204, css(C.pink)); row('Cusps of the curve, k − 1', String(s.k - 1), 258, css(C.yellow));
        x.font = '32px ' + SERIF; x.fillStyle = css(C.blue); x.fillText('Example: ' + i + ' × ' + s.k + ' = ' + i * s.k + (i * s.k >= s.n ? ', which is point ' + to : ''), 44, 322);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (r === 0 ? ['k is a multiple of n, so every product lands on', 'point 0 and all the chords meet there.']
          : r === 1 ? ['k is one more than a multiple of n, so every point', 'is joined to itself and no chord is drawn.']
          : r === s.n - 1 ? ['k is one less than a multiple of n, so point i is', 'joined to point n − i, its mirror image: the chords', 'are parallel.']
          : !s.traced ? ['With only ' + s.n + ' points the chords are too few to', 'trace a curve with ' + (s.k - 1) + ' cusps. Raise n or lower k.']
          : ['Counting goes on round the circle past n, so the', 'product is taken modulo n. Every chord touches one', 'curve, drawn in yellow: ' + NAME(s.k) + '.', 'It is the path of a point on a small circle that', 'rolls round a fixed circle ' + (s.k === 2 ? 'of the same size.' : s.k - 1 + ' times its size.')]).forEach((l, j) => x.fillText(l, 44, 392 + 38 * j));
      },
      reset() { s.show = true; hn.p.copy(rn.at(tn(N0))); hk.p.copy(rk.at(0)); k.dirty(); },
      test(T) {
        const o = {}, g = (a, b) => (b ? g(b, a % b) : a), at = u => [R * Math.sin(TWO * u), CZ - R * Math.cos(TWO * u)], cross = (a, b) => a[0] * b[1] - a[1] * b[0], sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
        const end = j => [chords.arr[3 * j], chords.arr[3 * j + 2]], same = (p, q2) => Math.hypot(p[0] - q2[0], p[1] - q2[1]) < 1e-5;
        T.step(); o.starts_as_times_two = s.n === N0 && s.k === 2 && same(end(140), at(0.7)) && same(end(141), at(0.4)) && curve.obj.visible;
        let fixed = true, images = true;
        for (let q = KMIN; q <= KMAX; q++) for (let n = NMIN; n <= NMAX; n += 7) { let f = 0; const seen = new Set(); for (let i = 0; i < n; i++) { if (image(i, q, n) === i) f++; seen.add(image(i, q, n)); } if (f !== g(q - 1, n)) fixed = false; if (seen.size !== n / g(q, n)) images = false; }
        o.fixed_points_are_gcd = fixed; o.images_are_n_over_gcd = images;
        let touch = true, cusps = true;
        for (let q = 2; q <= 9; q++) {
          for (let j = 1; j < 50; j++) { const u = j / 50.3, a = rim(u), b = rim(q * u), d = sub(b, a), e = envelope(u, q), de = sub(envelope(u + 1e-5, q), envelope(u - 1e-5, q)); if (Math.abs(cross(d, sub(e, a))) > 1e-9 || Math.abs(cross(d, de)) > 1e-9) touch = false; }
          let dips = 0, low = 9; const rad = j => Math.hypot(...envelope(j / 3600, q)); for (let j = 0; j < 3600; j++) { const c = rad(j); low = Math.min(low, c); if (c < rad(j - 1) && c <= rad(j + 1)) dips++; }
          if (dips !== q - 1 || Math.abs(low - (q - 1) / (q + 1)) > 1e-4) cusps = false;
        }
        o.chords_touch_the_curve = touch; o.curve_has_k_minus_1_cusps = cusps;
        T.dragTo(hk, rk.at(tk(3)).add(new V3(0.02, 0.3, 0.3))); T.step(); o.times_three = s.k === 3 && same(end(141), at(0.1)) && T.near(hk.p.distanceTo(rk.at(tk(3))), 0);
        let near = 9; for (let j = 0; j <= M; j++) near = Math.min(near, Math.hypot(curve.arr[3 * j], curve.arr[3 * j + 2] - CZ)); o.drawn_curve_is_the_nephroid = T.near(near, R * 2 / 4, 1e-3);
        T.dragTo(hn, rn.at(0)); T.dragTo(hk, rk.at(tk(9))); T.step(); o.mirror_case = s.n === 10 && s.k === 9 && [1, 2, 3].every(i => image(i, 9, 10) === 10 - i) && !curve.obj.visible && !s.traced;
        T.dragTo(hn, new V3(9, 9, 9)); T.step(); o.kept_on_rail = s.n === NMAX && T.near(hn.p.y, -0.4) && T.near(hn.p.z, -1.5) && s.traced && curve.obj.visible;
        T.press(0); o.hide_button = !s.show && !curve.obj.visible; T.press(0); o.show_button = s.show && curve.obj.visible;
        return o;
      },
    };
  },
};
