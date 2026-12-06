// Continued fractions on a lattice. The number x is the slope of a line through the corner, and each whole-number
// point (q, p) is the fraction p/q. The convergents of x are the points that hug the line, below it and above it in
// turn, each closer than the last: the best fractions for x.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, Q = 24, U = 3.8 / Q, O = new V3(-1.9, 0, -1.85), MAXC = 8, ROWS = 6;
const NUMS = [{ name: 'Golden ratio', x: (1 + Math.sqrt(5)) / 2 }, { name: 'Root 2', x: Math.SQRT2 }, { name: 'e', x: Math.E }, { name: 'π', x: Math.PI }];
// The convergents of x > 0: each has the whole part a and the fraction p/q. The list has .exact set when x is a fraction and the expansion ends.
export function convergents(x, max = MAXC) {
  const out = []; let hp = 1, kp = 0, hpp = 0, kpp = 1, r = x; out.exact = false;
  for (let i = 0; i < max; i++) {
    const a = Math.floor(r + 1e-9), p = a * hp + hpp, q = a * kp + kpp; if (q > 1500) break; out.push({ a, p, q }); hpp = hp; kpp = kp; hp = p; kp = q;
    const f = r - a; if (f < 1e-7) { out.exact = true; break; } r = 1 / f;
  }
  return out;
}
const small = e => (e < 5e-9 ? 'under 0.00000001' : e.toFixed(e >= 1e-4 ? 6 : 8));
export default {
  id: 'continued-fraction', group: 'Number theory', title: 'Continued fractions', blurb: 'The fractions that hug a line of slope x.',
  create(k) {
    const s = { x: 0, cf: [], err: [], num: 0, shown: 0 }, v = new V3(), at = (q, p, out = new V3()) => out.set(O.x + q * U, 0, O.z + p * U);
    const grid = []; for (let q = 0; q <= Q; q++) for (let p = 0; p <= Q; p++) grid.push(O.x + q * U, 0.01, O.z + p * U);
    k.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(grid, 3)), new THREE.PointsMaterial({ color: 0x9aa3b2, size: 0.007 }))).frustumCulled = false;
    k.add(k.segs([O.x, 0, O.z, O.x + Q * U, 0, O.z, O.x, 0, O.z, O.x, 0, O.z + Q * U], 0x9aa3b2, 0.6));
    k.label('q', '#9aa3b2', { size: 0.6 }).position.set(O.x + Q * U + 0.18, 0, O.z); k.label('p', '#9aa3b2', { size: 0.6 }).position.set(O.x, 0, O.z + Q * U + 0.14);
    const keep = w => { w.x = Math.max(O.x + 3 * U, Math.min(O.x + Q * U, w.x)); w.z = Math.max(O.z + U, Math.min(O.z + Q * U, w.z)); w.y = 0; return w; };
    const onLine = x => { const q = Math.min(Q, Q / x); return at(q, x * q); }, h = k.handle(onLine(NUMS[0].x), C.yellow, { radius: 0.13, constrain: keep });
    const line = k.dyn(2, C.yellow, 1), gaps = k.dyn(2 * MAXC, 0xffffff, 0.8), balls = [], tags = []; for (let i = 0; i < MAXC; i++) { balls.push(k.ball(C.blue, 0.07)); tags.push(k.label('', '#e8eaee', { size: 0.5, upright: true, wide: 2 })); }
    const retext = (l, text, colour) => { const c = l.material.map.image, x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.fillStyle = colour; x.textAlign = 'center'; x.font = '80px ' + SERIF; x.fillText(text, c.width / 2, 100); l.material.map.needsUpdate = true; };
    function build() {
      const x = s.x, cf = s.cf = convergents(x), end = Math.min(Q, Q / x); s.err = cf.map(c => c.p / c.q - x); s.shown = 0;
      line.put(0, O); line.put(1, at(end, x * end, v)); line.flush();
      for (let i = MAXC - 1; i >= 0; i--) {
        const c = cf[i], on = !!c && c.q <= Q && c.p <= Q; balls[i].visible = on; tags[i].visible = false; gaps.put(2 * i, O); gaps.put(2 * i + 1, O); if (!on) continue; s.shown++;
        const low = s.err[i] < 0, colour = Math.abs(s.err[i]) < 1e-9 ? C.yellow : low ? C.blue : C.pink; at(c.q, c.p, balls[i].position); balls[i].material.color.setHex(colour); gaps.put(2 * i, balls[i].position); gaps.put(2 * i + 1, at(c.q, x * c.q, v));
        v.copy(balls[i].position); v.x += low ? 0.3 : -0.3; v.z += low ? -0.13 : 0.13; if (tags.every(g => !g.visible || g.position.distanceTo(v) > 0.42)) { tags[i].visible = true; tags[i].position.copy(v); retext(tags[i], c.p + '/' + c.q, css(colour)); }
      }
      gaps.flush(); k.dirty();
    }
    const load = n => { s.num = n; s.x = NUMS[n].x; h.p.copy(onLine(s.x)); build(); };
    load(0);
    return {
      hint: 'Grab the yellow ball and tilt the line: its slope is x. Each lattice point (q, p) is the fraction p/q.',
      buttons: [{ label: () => NUMS[(s.num + 1) % NUMS.length].name, act: () => load((s.num + 1) % NUMS.length) }],
      s, h, balls,
      chart: () => ({ title: 'How close each fraction lands', xlabel: 'Which fraction', ylabel: 'Distance from x', log: true, ymin: 1e-6, ymax: 1, xmax: MAXC - 1, xticks: Array.from({ length: MAXC }, (_, i) => ({ i, label: String(i + 1) })),
        series: [{ name: 'Distance of p/q from x (the foot: 0.000001 or less)', color: css(C.yellow), ys: s.err.map(Math.abs), dots: true }] }),
      update() { if (h.held) { const x = (h.p.z - O.z) / (h.p.x - O.x); if (x !== s.x) { s.x = x; build(); } } },
      draw(x) {
        const cf = s.cf, n = Math.min(4, cf.length), more = cf.length > n || !cf.exact; let nest = cf[n - 1].a + (more ? ' + …' : ''); for (let i = n - 2; i >= 0; i--) nest = cf[i].a + ' + 1/' + (i === n - 2 && !more ? nest : '(' + nest + ')');
        x.font = '38px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('x = ' + s.x.toFixed(6), 44, 150); x.font = '32px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('x = ' + nest, 44, 204);
        cf.slice(0, ROWS).forEach((c, i) => {
          const e = s.err[i], hit = Math.abs(e) < 1e-9, y = 262 + 40 * i; x.fillStyle = css(hit ? C.yellow : e < 0 ? C.blue : C.pink); x.font = '34px ' + SERIF; x.fillText(c.p + '/' + c.q, 44, y);
          x.font = '30px ' + SERIF; x.fillText('= ' + (c.p / c.q).toFixed(6), 210, y); x.fillText(hit ? 'exactly x' : (e < 0 ? 'below by ' : 'above by ') + small(Math.abs(e)), 420, y);
        });
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (cf.exact ? ['The line passes through the point (' + cf[cf.length - 1].q + ', ' + cf[cf.length - 1].p + '), so x is', 'exactly ' + cf[cf.length - 1].p + '/' + cf[cf.length - 1].q + ' and the fractions stop there.']
          : ['Cutting the nested fraction short gives these. They', 'land below and above x in turn, each closer, and no', 'fraction with a smaller denominator does better.']).forEach((l, i) => x.fillText(l, 44, 524 + 38 * i));
      },
      reset() { load(0); },
      test(T) {
        const o = {}, fr = c => c.p + '/' + c.q, pi = convergents(Math.PI), phi = convergents(NUMS[0].x), fib = [1, 1]; while (fib.length < 12) fib.push(fib[fib.length - 1] + fib[fib.length - 2]);
        T.step(); o.starts_at_golden_ratio = T.near(s.x, 1.6180339887, 1e-9) && s.cf.length === MAXC && s.cf.every((c, i) => c.a === 1 && c.p === fib[i + 1] && c.q === fib[i]) && s.shown === 7;
        o.pi_gives_22_over_7 = pi.map(fr).join() === '3/1,22/7,333/106,355/113' && pi.map(c => c.a).join() === '3,7,15,1' && !pi.exact;
        let turn = true, closer = true, unit = true, best = true;
        for (const { x } of NUMS) { const cf = convergents(x); cf.forEach((c, i) => {
          const e = c.p / c.q - x; if ((e < 0) !== (i % 2 === 0) || Math.abs(e) >= 1 / (c.q * c.q)) turn = false; if (!i) return; const d = cf[i - 1]; if (Math.abs(e) >= Math.abs(d.p / d.q - x)) closer = false; if (c.p * d.q - d.p * c.q !== (i % 2 ? 1 : -1)) unit = false;
          if (c.q <= 120) for (let b = 1; b <= c.q; b++) { const a = Math.round(x * b); if (a * c.q !== c.p * b && Math.abs(a / b - x) <= Math.abs(e)) best = false; } }); }
        o.alternate_sides = turn; o.each_one_closer = closer; o.neighbours_differ_by_one_over_qq = unit; o.no_smaller_denominator_does_better = best;
        const on = balls.filter(b => b.visible); o.balls_sit_on_lattice_points = on.length === 7 && on.every(b => { const q = (b.position.x - O.x) / U, p = (b.position.z - O.z) / U; return T.near(q, Math.round(q), 1e-6) && T.near(p, Math.round(p), 1e-6); }) && T.near(balls[6].position.x, O.x + 13 * U) && T.near(balls[6].position.z, O.z + 21 * U);
        T.dragTo(h, at(8, 12)); T.step(); o.a_fraction_stops = T.near(s.x, 1.5, 1e-12) && s.cf.map(fr).join() === '1/1,3/2' && s.cf.exact && Math.abs(s.err[1]) < 1e-12;
        T.dragTo(h, new V3(-9, 5, 9)); T.step(); o.kept_in_the_window = T.near(h.p.y, 0) && T.near(h.p.x, O.x + 3 * U) && T.near(h.p.z, O.z + Q * U) && T.near(s.x, 8, 1e-9) && s.cf.map(fr).join() === '8/1';
        T.press(0); T.press(0); T.press(0); T.step(); o.button_reaches_pi = s.num === 3 && s.x === Math.PI && s.cf.length === 4 && s.shown === 2 && T.near((h.p.z - O.z) / (h.p.x - O.x), Math.PI, 1e-9);
        return o;
      },
    };
  },
};
