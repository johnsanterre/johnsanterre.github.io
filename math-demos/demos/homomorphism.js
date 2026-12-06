// A map that keeps the rule: the whole numbers sit on a helix above a clock of n hours, and each number drops
// straight down to its hour. Adding two numbers and then dropping gives the same hour as dropping both and
// adding on the clock. The numbers above hour 0 are the kernel: everything the map sends to 0.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, RH = 1.25, RA = 1.0, Z0 = 0.35, ZS = 1.5, MAX = 24, HALF = 12, NS = [6, 7, 8, 3, 4, 5], LBL = [0, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24];
export const drop = (m, n) => ((m % n) + n) % n;
// The number t on the helix over a clock of n hours (fractions too, while a ball is carried): one turn for every n.
export const spot = (t, n, out = new V3()) => out.set(RH * Math.cos(TWO * t / n - Math.PI / 2), RH * Math.sin(TWO * t / n - Math.PI / 2), Z0 + ZS * t / MAX);
// The point of the helix between 0 and 12 nearest a place in space: the angle picks the hour, the height picks the turn.
export function nearestT(v, n) { const frac = ((Math.atan2(v.y, v.x) + Math.PI / 2) / TWO % 1 + 1) % 1; let j = Math.round((v.z - Z0) * MAX / ZS / n - frac); while (n * (frac + j) > HALF) j--; while (n * (frac + j) < 0) j++; return n * (frac + j); }
export default {
  id: 'homomorphism', group: 'Groups and symmetry', title: 'A map that keeps addition', blurb: 'Whole numbers on a helix drop onto a clock.',
  create(k) {
    k.refGrid(2);
    const s = { ni: 0, n: NS[0], a: 7, b: 9 }, v = new V3(), ring = [];
    for (let i = 0; i < 64; i++) ring.push(RH * Math.cos(i * TWO / 64), RH * Math.sin(i * TWO / 64), 0, RH * Math.cos((i + 1) * TWO / 64), RH * Math.sin((i + 1) * TWO / 64), 0);
    k.add(k.segs(ring, 0xffffff, 0.45)); k.add(k.segs([0, -RH, 0, 0, -RH, Z0 + ZS + 0.15], C.teal, 0.9));       // the clock, and the line above hour 0
    const helix = k.dyn(MAX * 10 + 1, 0xffffff, 0.5, true), ticks = k.dyn(16, 0xffffff, 0.8), dots = [], kern = new Map(LBL.map(m => [m, k.label(String(m), css(C.teal), { size: 0.5, upright: true })]));
    for (let m = 0; m <= MAX; m++) dots.push(k.ball(C.grey, 0.045));
    const hours = [0, 1, 2, 3, 4, 5, 6, 7].map(i => k.label(String(i), '#c3c9d3', { size: 0.6, upright: true }));
    const hb = k.handle(spot(9, s.n), C.pink, { radius: 0.11, constrain: w => spot(nearestT(w, s.n), s.n, w), onRelease: h => spot(Math.round(nearestT(h.p, s.n)), s.n, h.p) });
    const ha = k.handle(spot(7, s.n), C.blue, { radius: 0.11, constrain: w => spot(nearestT(w, s.n), s.n, w), onRelease: h => spot(Math.round(nearestT(h.p, s.n)), s.n, h.p) });
    const sum = k.ball(C.green, 0.1), shade = [C.blue, C.pink, C.green].map(c => k.ball(c, 0.07)), drops = k.dyn(6, 0xffffff, 0.55), arcA = k.dyn(33, C.blue, 1, true), arcB = k.dyn(33, C.pink, 1, true);
    const tags = [k.label('a', css(C.blue), { size: 0.7 }), k.label('b', css(C.pink), { size: 0.7 }), k.label('a + b', css(C.green), { size: 0.7, wide: 2 })];
    function layout(ni) {
      s.ni = ni; const n = s.n = NS[ni]; for (let i = 0; i <= MAX * 10; i++) helix.put(i, spot(i / 10, n, v)); helix.flush();
      dots.forEach((d, m) => { spot(m, n, d.position); const ker = drop(m, n) === 0; d.material.color.setHex(ker ? C.teal : C.grey); d.scale.setScalar(ker ? 1.8 : 1); const lb = kern.get(m); if (lb) { lb.visible = ker; lb.position.copy(d.position).add(v.set(-0.3, -0.1, 0.02)); } });
      hours.forEach((lb, i) => { lb.visible = i < n; spot(i, n, lb.position).multiplyScalar(1.3).setZ(0.1); spot(i, n, v); ticks.put(2 * i, v.clone().multiplyScalar(0.9).setZ(0)); ticks.put(2 * i + 1, v.clone().multiplyScalar(1.1).setZ(0)); }); ticks.flush(2 * n);
      spot(s.a, n, ha.p); spot(s.b, n, hb.p); k.dirty();
    }
    layout(0);
    return {
      hint: 'Slide the blue ball and the pink ball along the helix. The green ball is their sum. Compare the shadows.',
      buttons: [{ label: () => 'Clock of ' + NS[(s.ni + 1) % NS.length], act: () => layout((s.ni + 1) % NS.length) }],
      s, ha, hb, sum, shade, arcB,
      update() {
        const n = s.n, a = Math.round(nearestT(ha.p, n)), b = Math.round(nearestT(hb.p, n)); if (a !== s.a || b !== s.b) { s.a = a; s.b = b; k.dirty(); }
        spot(a + b, n, sum.position);
        [ha.p, hb.p, sum.position].forEach((p, i) => { shade[i].position.set(p.x, p.y, 0); drops.put(2 * i, p); drops.put(2 * i + 1, shade[i].position); tags[i].position.copy(p).add(v.set(0, 0, 0.26)); }); drops.flush();
        // on the clock: go round by the hour of a from 0, then on by the hour of b
        const A = drop(a, n), B = drop(b, n), at = (h, z) => v.set(RA * Math.cos(TWO * h / n - Math.PI / 2), RA * Math.sin(TWO * h / n - Math.PI / 2), z);
        for (let i = 0; i <= 32; i++) { arcA.put(i, at(A * i / 32, 0.02)); arcB.put(i, at(A + B * i / 32, 0.05)); } arcA.flush(A ? 33 : 0); arcB.flush(B ? 33 : 0);
      },
      draw(x) {
        const n = s.n, A = drop(s.a, n), B = drop(s.b, n), S = drop(s.a + s.b, n), ker = []; for (let m = 0; m <= MAX; m += n) ker.push(m);
        const row = (text, hour, y, col) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(text, 44, y); x.fillText('drops to ' + hour, 330, y); };
        row('a = ' + s.a, A, 150, css(C.blue)); row('b = ' + s.b, B, 204, css(C.pink)); row('a + b = ' + (s.a + s.b), S, 258, css(C.green));
        x.fillStyle = '#e8eaee'; x.fillText('On the clock of ' + n + ':   ' + A + ' + ' + B + ' = ' + (A + B) % n, 44, 324);
        x.font = '28px ' + SANS; x.fillStyle = (A + B) % n === S ? css(C.green) : css(C.red); x.fillText((A + B) % n === S ? 'Add then drop, or drop then add: both give ' + S + '.' : 'The two routes disagree.', 44, 376);
        x.fillStyle = '#c3c9d3'; ['Dropping straight down sends each whole number to', 'its hour. The map keeps addition: the blue arc and', 'then the pink arc end under the green ball.'].forEach((l, i) => x.fillText(l, 44, 432 + 38 * i));
        x.fillStyle = css(C.teal); x.fillText('Above hour 0: ' + ker.slice(0, 5).join(', ') + ', and so on, both ways.', 44, 560); x.fillText('They are the kernel: all that the map sends to 0.', 44, 598);
      },
      reset() { s.a = 7; s.b = 9; layout(0); },
      test(T) {
        const o = {}; T.step(); const flat = p => [p.x, p.y], rot = (p, ang) => [p[0] * Math.cos(ang) - p[1] * Math.sin(ang), p[0] * Math.sin(ang) + p[1] * Math.cos(ang)], close = (p, q, eps = 1e-9) => Math.hypot(p[0] - q[0], p[1] - q[1]) < eps;
        const end = () => [arcB.arr[96] * RH / RA, arcB.arr[97] * RH / RA], F32 = 1e-5;   // the arc is stored in single precision
        o.starts_7_plus_9 = s.n === 6 && s.a === 7 && s.b === 9 && sum.position.distanceTo(spot(16, 6)) < 1e-12 && close(end(), flat(shade[2].position), F32) && close(flat(shade[2].position), flat(spot(4, 6)));
        // Independent: the clock adds by turning. Turn hour 0 by a's angle and then by b's angle, and compare with the shadow of a + b.
        let keeps = true, kernel = true; for (const n of NS) { for (let a = 0; a <= HALF; a++) for (let b = 0; b <= HALF; b++) if (!close(rot(rot(flat(spot(0, n)), TWO * drop(a, n) / n), TWO * drop(b, n) / n), flat(spot(a + b, n)))) keeps = false;
          for (let m = -2 * n; m <= MAX; m++) if (close(flat(spot(m, n)), flat(spot(0, n))) !== (m / n === Math.round(m / n))) kernel = false; }
        o.dropping_keeps_addition = keeps; o.kernel_is_the_multiples_of_n = kernel;
        T.dragTo(ha, new V3(0.9, 0.9, 0.2), false); const t = nearestT(ha.p, 6); o.ball_stays_on_helix = T.near(Math.hypot(ha.p.x, ha.p.y), RH) && ha.p.distanceTo(spot(t, 6)) < 1e-9 && t >= 0 && t <= HALF && T.near(ha.p.z, Z0 + ZS * t / MAX); T.release(); T.step();
        o.release_lands_on_a_whole_number = s.a === Math.round(t) && ha.p.distanceTo(spot(s.a, 6)) < 1e-9 && s.a === 2;
        T.dragTo(hb, spot(12, 6)); T.dragTo(ha, spot(12, 6).setZ(1.3)); T.step(); o.kernel_plus_kernel = s.a === 12 && s.b === 12 && sum.position.distanceTo(spot(24, 6)) < 1e-9 && close(flat(sum.position), flat(spot(0, 6))) && T.near(sum.position.z, Z0 + ZS);
        let ok = true; for (let i = 0; i < NS.length; i++) { T.press(0); T.dragTo(hb, spot(11, s.n)); T.dragTo(ha, spot(5, s.n)); T.step(); const n = s.n;
          if (s.a !== 5 || s.b !== 11 || !close(end(), flat(shade[2].position), F32) || !close(flat(shade[2].position), rot(flat(spot(0, n)), TWO * ((5 % n) + (11 % n)) / n)) || sum.position.distanceTo(spot(16, n)) > 1e-9) ok = false; }
        o.every_clock_keeps_the_rule = ok && s.n === 6;
        return o;
      },
    };
  },
};
