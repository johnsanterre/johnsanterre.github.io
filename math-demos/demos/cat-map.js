// The cat map. Each step sends the pixel at (x, y) to (2x + y, x + y): the square picture is stretched into a slanted
// strip, and the parts that stick out are cut off and slid back into the square. A few steps smear the picture over the
// whole square. On a grid of N by N pixels the rule only shuffles finitely many pixels, so after a known number of
// steps every pixel is home again.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, SIZES = [48, 55, 34], NMAX = 55, S = 1.25, OX = -1.9, OZ = -1.25, RX = 1.8, RZ = -1.75, RATE = 1.5;
// The matrix [[2, 1], [1, 1]] raised to the power n, every entry reduced mod N. A negative n uses the inverse matrix.
export function power(n, N) { let m = [1, 0, 0, 1]; const b = n >= 0 ? [2, 1, 1, 1] : [1, N - 1, N - 1, 2]; for (let i = 0; i < Math.abs(n); i++) m = [(m[0] * b[0] + m[1] * b[2]) % N, (m[0] * b[1] + m[1] * b[3]) % N, (m[2] * b[0] + m[3] * b[2]) % N, (m[2] * b[1] + m[3] * b[3]) % N]; return m; }
// The number of steps after which every pixel of an N by N grid is home: the first power that is the identity mod N.
export function period(N) { for (let n = 1; n <= 3 * N; n++) if (power(n, N).join() === '1,0,0,1') return n; return 0; }
// The picture: a cat's face on a two-tone ground. u and v run from 0 to 1.
export function picture(u, v) {
  const d = (a, b) => Math.hypot(u - a, v - b), x = Math.abs(u - 0.5), ear = v > 0.6 && v < 0.88 && x > 0.08 + (v - 0.6) * 0.5 && x < 0.3 - (v - 0.6) * 0.25;
  if (d(0.39, 0.5) < 0.05 || d(0.61, 0.5) < 0.05) return 0x10202e; if (d(0.5, 0.37) < 0.04) return C.pink; if (d(0.5, 0.42) < 0.3 || ear) return C.yellow; return u + v < 1 ? 0x1d4a6e : 0x2f7d9c;
}
export default {
  id: 'cat-map', group: 'Dynamics', title: 'Mixing: the cat map', blurb: 'Stretch, cut and stack a picture until it returns.',
  create(k) {
    const frame = [], sq = (a, b) => frame.push(OX + S * a, 0, OZ + S * b, OX + S * (a + 1), 0, OZ + S * b, OX + S * a, 0, OZ + S * b, OX + S * a, 0, OZ + S * (b + 1));
    for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) sq(a, b); frame.push(OX, 0, OZ + 2 * S, OX + 3 * S, 0, OZ + 2 * S, OX + 3 * S, 0, OZ, OX + 3 * S, 0, OZ + 2 * S); k.add(k.segs(frame, 0x9aa3b2, 0.3));
    k.add(k.segs([OX, 0, OZ, OX + S, 0, OZ, OX + S, 0, OZ, OX + S, 0, OZ + S, OX + S, 0, OZ + S, OX, 0, OZ + S, OX, 0, OZ + S, OX, 0, OZ], 0xffffff, 0.9));
    const mesh = k.add(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NMAX * NMAX)); mesh.frustumCulled = false;
    const M = mesh.instanceMatrix.array, bi = new Int16Array(NMAX * NMAX), bj = new Int16Array(NMAX * NMAX), col = new THREE.Color(), s = { N: 0, P: 0, n: 0, nb: NaN, shown: NaN, target: null, home: 0, size: 0 };
    const rs = k.rail(new V3(-RX, 0, RZ), new V3(RX, 0, RZ)), tOf = n => (n + 1) / (s.P + 2), clampN = n => Math.max(-1, Math.min(s.P + 1, n));
    const h = k.handle(new V3(0, 0, RZ), C.yellow, { radius: 0.13, constrain: rs.constrain, onRelease: () => { s.target = clampN(Math.round(s.n)); } });
    const m0 = k.ball(C.white, 0.04), mP = k.ball(C.green, 0.05), l0 = k.label('start', '#e8eaee', { size: 0.42, wide: 2, upright: true }), lP = k.label('home again', css(C.green), { size: 0.42, wide: 3, upright: true });
    function load(i) { const N = SIZES[i], c = S / N * 0.97; s.size = i; s.N = N; s.P = period(N); s.n = 0; s.nb = NaN; s.target = null; mesh.count = N * N; M.fill(0);
      for (let m = 0; m < N * N; m++) { mesh.setColorAt(m, col.setHex(picture((m % N + 0.5) / N, (Math.floor(m / N) + 0.5) / N))); M[m * 16] = c; M[m * 16 + 5] = 1; M[m * 16 + 10] = c; M[m * 16 + 15] = 1; }
      mesh.instanceColor.needsUpdate = true; m0.position.set(-RX + 2 * RX * tOf(0), 0, RZ); mP.position.set(-RX + 2 * RX * tOf(s.P), 0, RZ); l0.position.set(m0.position.x, 0, RZ - 0.2); lP.position.set(mP.position.x, 0, RZ - 0.2); k.dirty(); }
    // where every pixel is after nb whole steps, and how many are back where they began
    function setBase(nb) { const N = s.N, [a, b, c, d] = power(nb, N); s.home = 0; for (let j = 0, m = 0; j < N; j++) for (let i = 0; i < N; i++, m++) { bi[m] = (a * i + b * j) % N; bj[m] = (c * i + d * j) % N; if (bi[m] === i && bj[m] === j) s.home++; } }
    // part f of the next step: first the stretch into the slanted strip, then the pieces outside the square slide back
    function place(f) { const N = s.N; for (let m = 0; m < N * N; m++) { const i = bi[m], j = bj[m], mx = 2 * i + j, my = i + j, g = 2 * f - 1;
      const qx = f <= 0.5 ? i + 2 * f * (mx - i) : mx - g * N * Math.floor(mx / N), qy = f <= 0.5 ? j + 2 * f * (my - j) : my - g * N * Math.floor(my / N); M[m * 16 + 12] = OX + S * (qx + 0.5) / N; M[m * 16 + 14] = OZ + S * (qy + 0.5) / N; }
      mesh.instanceMatrix.needsUpdate = true; }
    load(0);
    return {
      hint: 'Press Step, or slide the yellow ball through the steps. Left of the start the rule runs backwards.',
      buttons: [{ label: () => 'Step', act: () => { if (s.target !== null) s.n = s.target; const b = Math.floor(s.n + 1e-9); if (b >= s.P + 1) { s.n = 0; s.target = null; } else s.target = b + 1; } }, { label: () => 'Grid ' + SIZES[(s.size + 1) % SIZES.length], act: () => load((s.size + 1) % SIZES.length) }],
      s, h, M, bi, bj,
      update(dt) {
        if (h.held) { s.n = -1 + (s.P + 2) * rs.t(h.p); s.target = null; }
        else { if (s.target !== null) { const d = s.target - s.n, m = RATE * dt; s.n = Math.abs(d) <= m ? s.target : s.n + Math.sign(d) * m; if (s.n === s.target) s.target = null; } h.p.set(-RX + 2 * RX * tOf(s.n), 0, RZ); }
        const nb = Math.min(s.P + 1, Math.floor(s.n + 1e-9)); if (nb !== s.nb) { s.nb = nb; setBase(nb); s.shown = NaN; }
        if (s.n !== s.shown) { s.shown = s.n; place(Math.max(0, s.n - nb)); k.dirty(); }
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 470, y); }, whole = Math.abs(s.n - s.nb) < 1e-9, all = s.N * s.N;
        row('Grid', s.N + ' × ' + s.N + ' pixels', 150); row('Steps applied', whole ? String(s.nb) : fmt(s.n, 1), 204, css(C.yellow)); row('Pixels back at their start', whole ? s.home + ' of ' + all : 'between steps', 258); row('All are home again after', s.P + ' steps', 312, css(C.green));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.n < -1e-9 ? ['Left of the start the rule runs backwards. It can', 'always be undone, because no two pixels ever land on', 'the same place: the rule only shuffles the pixels.']
          : whole && s.home === all && s.nb > 0 ? ['Every pixel is home again. A grid of ' + s.N + ' by ' + s.N + ' has only', all + ' pixels to shuffle, and a shuffle repeated often', 'enough must return. This grid takes ' + s.P + ' steps; another', 'grid can take a very different number.']
          : s.n < 1 - 1e-9 ? ['Each step sends the pixel at (x, y) to (2x + y, x + y).', 'The square is stretched into a slanted strip, and', 'the parts that stick out of the white square are cut', 'off and slid back in. Slide slowly to watch one step.']
          : ['A few steps smear the picture over the whole square:', 'pixels that began side by side are pulled apart, and', 'the stretched pieces are stacked on one another. That', 'is mixing. Keep stepping to ' + s.P + ' all the same.']).forEach((l, i) => x.fillText(l, 44, 394 + 38 * i));
      },
      reset() { load(0); },
      test(T) {
        const o = {}, fibPeriod = N => { let a = 0, b = 1; for (let i = 1; i <= 8 * N; i++) { [a, b] = [b, (a + b) % N]; if (i % 2 === 0 && a === 0 && b === 1) return i / 2; } return 0; };
        const N = 48, at = (i, j) => j * s.N + i, xOf = q => OX + S * (q + 0.5) / s.N, zOf = q => OZ + S * (q + 0.5) / s.N, distinct = () => new Set(Array.from({ length: s.N * s.N }, (_, m) => bi[m] * s.N + bj[m])).size;
        o.period_from_fibonacci = SIZES.every(n => period(n) === fibPeriod(n)) && s.N === N && s.P === 12 && s.home === N * N;
        T.press(0); T.step(42); const m = at(47, 47); o.one_step_is_the_rule = s.n === 1 && bi[at(1, 0)] === 2 && bj[at(1, 0)] === 1 && bi[m] === (2 * 47 + 47) % N && bj[m] === (47 + 47) % N && T.near(M[m * 16 + 12], xOf(45), 1e-5) && T.near(M[m * 16 + 14], zOf(46), 1e-5);
        o.no_two_pixels_collide = distinct() === N * N; for (let i = 1; i < s.P - 1; i++) T.press(0); T.step(42);
        o.scrambled_before_the_end = s.n === s.P - 1 && s.home < N * N / 4 && distinct() === N * N; T.press(0); T.step(42);
        o.home_after_the_period = s.n === s.P && s.home === N * N && T.near(M[m * 16 + 12], xOf(47), 1e-5) && T.near(M[m * 16 + 14], zOf(47), 1e-5);
        T.press(0); T.step(42); const past = s.n; T.press(0); o.step_wraps_to_start = past === s.P + 1 && s.n === 0 && s.home === N * N;
        T.dragTo(h, rs.at((0.5 + 1) / (s.P + 2)), false); o.half_step_is_the_stretched_strip = T.near(s.n, 0.5, 1e-9) && T.near(M[m * 16 + 12], xOf(3 * 47), 1e-5) && T.near(M[m * 16 + 14], zOf(2 * 47), 1e-5) && T.near(h.p.z, RZ);
        T.dragTo(h, rs.at((0.7 + 1) / (s.P + 2))); T.step(30); o.release_snaps_to_a_step = s.n === 1;
        T.dragTo(h, new V3(-9, 0, 0)); T.step(2); o.backwards_undoes = s.n === -1 && bi[at(2, 1)] === 1 && bj[at(2, 1)] === 0 && distinct() === N * N; T.press(0); T.step(42); o.forward_again_is_home = s.n === 0 && s.home === N * N;
        T.press(1); o.other_grid_other_period = s.N === 55 && s.P === 10 && fibPeriod(55) === 10; for (let i = 0; i < 10; i++) T.press(0); T.step(42); o.other_grid_returns = s.n === 10 && s.home === 55 * 55;
        return o;
      },
    };
  },
};
