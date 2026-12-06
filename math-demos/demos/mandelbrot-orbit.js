// The Mandelbrot set is every c for which the orbit of 0 under z² + c stays bounded. The viewer picks c on a picture of
// the set, and the orbit comes out of the wall one step at a time: a straight run in the main body, a zigzag between
// two values in the round disc, a braid of p strands where the cycle has p values, and a path that flies off outside the set.
// The picture's frame holds the bounded orbits: they stay within 2 of 0, and a scan found none over 1.2 from the real axis.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, SC = 0.95, RE0 = -2.1, RE1 = 2.1, IM1 = 1.5, MID = (RE0 + RE1) / 2, YW = 1, DY = 0.07, NORB = 40, LONG = 3000, TW = 560, TH = 400;
const BULBS = [{ c: [0, 0], p: 1 }, { c: [-1, 0], p: 2 }, { c: [-0.12256116687665, 0.74486176661974], p: 3 }, { c: [0.28227139076691, 0.53006061757853], p: 4 }, { c: [-0.50434017544624, 0.56276576145298], p: 5 }], FIRST = 2;
export const step = (z, c) => [z[0] * z[0] - z[1] * z[1] + c[0], 2 * z[0] * z[1] + c[1]];
// The first step at which the orbit of 0 is further than 2 from 0 (it then runs away for good), or -1 if none up to max.
export function escapes(c, max) { let x = 0, y = 0; for (let n = 1; n <= max; n++) { const t = x * x - y * y + c[0]; y = 2 * x * y + c[1]; x = t; if (x * x + y * y > 4) return n; } return -1; }
// What the orbit of 0 does in the long run: esc as above; otherwise the length p of the cycle it has settled into (0 if none is found) and a point of it.
export function classify(c) {
  const esc = escapes(c, LONG); if (esc > 0) return { esc, period: 0, last: null };
  let x = 0, y = 0; const next = () => { const t = x * x - y * y + c[0]; y = 2 * x * y + c[1]; x = t; }; for (let n = 0; n < LONG; n++) next(); const last = [x, y];
  for (let p = 1; p <= 64; p++) { next(); if (Math.hypot(x - last[0], y - last[1]) < 1e-7) return { esc: -1, period: p, last }; }
  return { esc: -1, period: 0, last };
}
// The picture's test: inside the heart or the round disc by their formulas, otherwise 100 steps without escaping.
export function inSet(c) { const x = c[0] - 0.25, q = x * x + c[1] * c[1]; return q * (q + x) <= c[1] * c[1] / 4 || (c[0] + 1) ** 2 + c[1] * c[1] <= 1 / 16 || escapes(c, 100) < 0; }
const cx = (a, b) => fmt(a) + (b < 0 ? ' − ' : ' + ') + fmt(Math.abs(b)) + 'i', at = (z, n, out) => out.set((z[0] - MID) * SC, YW - n * DY, z[1] * SC);
export default {
  id: 'mandelbrot-orbit', group: 'Complex numbers', title: 'Mandelbrot set', blurb: 'Pick c and watch the orbit of 0 settle or fly off.',
  create(k) {
    const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const g = cv.getContext('2d'), im = g.createImageData(TW, TH), d = im.data;
    for (let j = 0, n = 0; j < TH; j++) for (let i = 0; i < TW; i++, n += 4) {
      const c = [RE0 + (RE1 - RE0) * (i + 0.5) / TW, IM1 - 2 * IM1 * (j + 0.5) / TH], e = inSet(c) ? -1 : escapes(c, 100), t = Math.sqrt(Math.max(e, 0) / 100);
      d[n] = e < 0 ? 41 : 8 + 110 * t; d[n + 1] = e < 0 ? 171 : 12 + 90 * t; d[n + 2] = e < 0 ? 202 : 24 + 150 * t; d[n + 3] = 235;
    }
    g.putImageData(im, 0, 0); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    k.add(new THREE.Mesh(new THREE.PlaneGeometry((RE1 - RE0) * SC, 2 * IM1 * SC).rotateX(Math.PI / 2).translate(0, YW, 0), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })));
    const s = { preset: FIRST, c: [9, 9], esc: -1, period: 0, last: null, orbit: [], sizes: [] }, v = new V3();
    const onWall = w => { w.y = YW; w.x = Math.max((RE0 - MID) * SC, Math.min((RE1 - MID) * SC, w.x)); w.z = Math.max(-IM1 * SC, Math.min(IM1 * SC, w.z)); return w; };
    const hc = k.handle(at(BULBS[FIRST].c, 0, new V3()), C.yellow, { radius: 0.1, constrain: onWall });
    const path = k.dyn(NORB + 1, C.pink, 1, true), dots = k.add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: C.pink }), NORB + 1)), m4 = new THREE.Matrix4(); dots.frustumCulled = false;
    at([0, 0], 0, k.ball(C.white, 0.05).position); k.label('0', '#e8eaee', { size: 0.55, upright: true }).position.set(-MID * SC + 0.16, YW - 0.02, -0.18); const lc = k.label('c', css(C.yellow), { size: 0.7 });
    const inFrame = z => z[0] >= RE0 && z[0] <= RE1 && Math.abs(z[1]) <= IM1;
    return {
      hint: 'Grab the yellow ball and move c over the picture. Step to one side to see the orbit come out of the wall.',
      buttons: [{ label: () => 'Next bulb', act: () => { s.preset = (s.preset + 1) % BULBS.length; at(BULBS[s.preset].c, 0, hc.p); } }],
      s, hc,
      chart: () => ({ title: 'Size of z at each step', xlabel: 'Step', ylabel: 'Distance of z from 0', ymin: 0, ymax: 2.5, yn: 5, xmax: NORB, series: [{ name: 'Orbit of 0', color: css(C.pink), ys: s.sizes, dots: true }], lines: [{ y: 2, color: '#e8eaee', name: 'Past 2 there is no return' }] }),
      update() {
        const c = [hc.p.x / SC + MID, hc.p.z / SC]; lc.position.set(hc.p.x + 0.2, YW - 0.05, hc.p.z + 0.2); if (c[0] === s.c[0] && c[1] === s.c[1]) return;
        s.c = c; Object.assign(s, classify(c)); let z = [0, 0], n = 0; s.orbit = [z]; s.sizes = [0]; path.put(n++, at(z, 0, v));
        while (n <= NORB) {          // the orbit, a step nearer the viewer each time, until it leaves the picture
          const q = step(z, c); s.orbit.push(q); s.sizes.push(Math.hypot(q[0], q[1]));
          if (!inFrame(q)) { let a = 0, b = 1; for (let i = 0; i < 20; i++) { const t = (a + b) / 2; if (inFrame([z[0] + t * (q[0] - z[0]), z[1] + t * (q[1] - z[1])])) a = t; else b = t; } path.put(n, at([z[0] + a * (q[0] - z[0]), z[1] + a * (q[1] - z[1])], n - 1 + a, v)); n++; break; }
          z = q; path.put(n, at(z, n, v)); n++; if (s.sizes[s.sizes.length - 1] > 2) break;
        }
        path.flush(n); for (let i = 0; i < n; i++) dots.setMatrixAt(i, m4.makeTranslation(path.arr[3 * i], path.arr[3 * i + 1], path.arr[3 * i + 2])); dots.count = n; dots.instanceMatrix.needsUpdate = true; k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 270, y); };
        const p = s.period, out = s.esc > 0;
        row('c', cx(s.c[0], s.c[1]), 150, css(C.yellow)); row('Orbit of 0', out ? 'passes 2 at step ' + s.esc : p === 1 ? 'settles on one value' : p ? 'settles into a cycle of ' + p : 'bounded, no cycle found', 202, css(C.pink)); row('So c is', out ? 'outside the set' : p ? 'inside the set' : 'not out after ' + LONG + ' steps', 254, out ? '#e8eaee' : css(C.teal));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Start at 0 and keep replacing z by z² + c. The pink', 'path is that orbit, one step nearer to you each time.', 'The bright shape is the Mandelbrot set: every c whose', 'orbit stays bounded.'].forEach((l, i) => x.fillText(l, 44, 320 + 37 * i));
        x.fillStyle = css(C.yellow);
        (out ? ['Here the orbit gets further than 2 from 0, and from', 'there it can only run away.'] : p === 1 ? ['In the heart-shaped body the orbit homes in on a', 'single value, so its path runs straight toward you.']
          : p === 2 ? ['In the round disc the orbit ends up hopping between', 'two values: a zigzag between two rails.'] : p ? ['Here the orbit settles into a cycle of ' + p + ' values, a braid', 'of ' + p + ' strands. Each part of the set has its own number.']
            : ['Bounded for ' + LONG + ' steps with no short cycle found.', 'Close to the edge an orbit can take very long to settle.']).forEach((l, i) => x.fillText(l, 44, 492 + 37 * i));
      },
      reset() { s.preset = FIRST; at(BULBS[FIRST].c, 0, hc.p); k.dirty(); },
      test(T) {
        const o = {}, mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], go = (re, im) => { T.dragTo(hc, at([re, im], 0, new V3())); T.step(); }, mod = z => Math.hypot(z[0], z[1]); T.step();
        // the centre of the period-3 bulb is a root of c³ + 2c² + c + 1, which says the third step lands back on 0
        const c = s.c, c2 = mul(c, c), c3 = mul(c2, c); o.period_three_bulb = s.period === 3 && s.esc < 0 && mod([c3[0] + 2 * c2[0] + c[0] + 1, c3[1] + 2 * c2[1] + c[1]]) < 1e-9 && mod(s.orbit[3]) < 1e-9 && s.orbit.length === NORB + 1 && inSet(c);
        go(0, 0); o.c_zero_never_moves = s.period === 1 && s.orbit.every(z => mod(z) < 1e-12) && s.sizes.length === NORB + 1 && classify([0, 0]).last[0] === 0;
        go(-1, 0); o.c_minus_one_hops = s.period === 2 && [0, -1, 0, -1, 0].every((r, n) => T.near(s.orbit[n][0], r, 1e-9) && T.near(s.orbit[n][1], 0, 1e-9)) && inSet([-1, 0]) && classify([-1, 0]).period === 2;
        // inside the heart c = m/2 - m²/4 with |m| < 1, and the orbit must settle on m/2
        const m = [0.6 * Math.cos(1), 0.6 * Math.sin(1)], m2 = mul(m, m); go(m[0] / 2 - m2[0] / 4, m[1] / 2 - m2[1] / 4); o.heart_settles_on_half_m = s.period === 1 && T.near(s.last[0], m[0] / 2, 1e-6) && T.near(s.last[1], m[1] / 2, 1e-6);
        // inside the disc of radius 1/4 about -1, the two values of the cycle are the roots of z² + z + c + 1: they add up to -1 and multiply to c + 1
        go(-1 + 0.2 * Math.cos(2), 0.2 * Math.sin(2)); const a = s.last, b = a && step(a, s.c), ab = a && mul(a, b); o.disc_cycle_of_two = s.period === 2 && T.near(a[0] + b[0], -1, 1e-6) && T.near(a[1] + b[1], 0, 1e-6) && T.near(ab[0], s.c[0] + 1, 1e-6) && T.near(ab[1], s.c[1], 1e-6);
        go(-1.7549, 0); o.period_three_on_the_real_line = s.period === 3 && s.esc < 0 && inSet(s.c);
        go(0.5, 0); const lit = s.esc === 5 && s.sizes.length === 6 && [0, 0.5, 0.75, 1.0625, 1.62890625, 3.1533355712890625].every((r, i) => T.near(s.sizes[i], r, 1e-9)) && !inSet([0.5, 0]) && escapes([1, 0], 9) === 3; go(0.3, 0); const n = s.sizes.length;
        o.outside_runs_away = lit && s.esc === n - 1 && s.esc > 8 && s.period === 0 && s.sizes[n - 1] > 2 && s.sizes.slice(0, n - 1).every(v => v <= 2) && s.sizes.every((v, i) => i === 0 || v > s.sizes[i - 1]) && !inSet(s.c);
        T.dragTo(hc, new V3(9, -3, 9)); T.step(); o.kept_on_the_picture = T.near(hc.p.y, YW) && T.near(s.c[0], RE1, 1e-9) && T.near(s.c[1], IM1, 1e-9) && s.esc === 1;
        T.press(0); T.step(); o.next_bulb = s.preset === 3 && s.period === 4 && mod(s.orbit[4]) < 1e-9; T.press(0); T.step(); o.bulb_of_five = s.period === 5 && mod(s.orbit[5]) < 1e-9;
        return o;
      },
    };
  },
};
