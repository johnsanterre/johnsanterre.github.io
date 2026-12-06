// Collatz paths: halve an even number, triple an odd one and add 1, and repeat. The path is drawn as a mountain range,
// one step to the right each time, at the height of the number (every line up is four times as high). Every start
// ever tried comes down to 1, and nobody has proved that every start must.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NMAX = 120, N0 = 27, X0 = -1.7, X1 = 1.95, Z0 = -1.4, Z1 = 1.9, LEVELS = 14;
// The path from n down to 1 (the first 1 ends it).
export function collatz(n) { const out = [n]; while (n !== 1 && out.length < 1000) { n = n % 2 ? 3 * n + 1 : n / 2; out.push(n); } return out; }
const PATHS = [[1]]; for (let n = 1; n <= NMAX; n++) PATHS[n] = collatz(n);
const STEPS = PATHS.map((p, n) => (n ? p.length - 1 : 0)), LONGEST = Math.max(...STEPS), SPAN = 20 * Math.ceil(LONGEST / 20);
export default {
  id: 'collatz', group: 'Number theory', title: 'Collatz paths', blurb: 'Halve the evens, triple the odds and add one.',
  create(k) {
    const s = { n: 0, path: [1], steps: 0, peak: 1, up: 0, down: 0 }, v = new V3(), at = (i, val, out = v) => out.set(X0 + (X1 - X0) * i / SPAN, 0, Z0 + (Z1 - Z0) * Math.log2(val) / LEVELS), frame = [];
    for (let e = 0; e <= LEVELS; e += 2) { frame.push(X0, 0, at(0, 2 ** e).z, X1, 0, v.z); k.label(String(2 ** e), '#9aa3b2', { size: 0.4, upright: true, wide: 2 }).position.set(X0 - 0.3, 0, v.z); }
    for (let i = 0; i <= SPAN; i += 20) { frame.push(at(i, 1).x, 0, Z0, v.x, 0, Z0 - 0.06); k.label(String(i), '#9aa3b2', { size: 0.4, upright: true }).position.set(v.x, 0, Z0 - 0.2); }
    k.add(k.segs(frame, 0x9aa3b2, 0.3)); k.label('steps', '#9aa3b2', { size: 0.4, upright: true, wide: 2 }).position.set(X1 - 0.05, 0, Z0 - 0.42);
    const rail = k.rail(new V3(-1.7, -0.5, -2), new V3(1.7, -0.5, -2)), tOf = n => (n - 1) / (NMAX - 1), h = k.handle(rail.at(tOf(N0)), C.yellow, { constrain: rail.constrain, onRelease: hh => hh.p.copy(rail.at(tOf(s.n))) });
    const line = k.dyn(LONGEST + 1, C.yellow, 1, true), first = k.ball(C.yellow, 0.06), top = k.ball(C.pink, 0.07), last = k.ball(C.green, 0.07);
    function build() {
      const p = s.path = PATHS[s.n]; s.steps = p.length - 1; s.peak = Math.max(...p); s.up = p.filter(x => x % 2 && x > 1).length; s.down = s.steps - s.up;
      p.forEach((x, i) => line.put(i, at(i, x))); line.flush(p.length); at(0, p[0], first.position); at(p.indexOf(s.peak), s.peak, top.position); at(s.steps, 1, last.position); first.position.y = top.position.y = last.position.y = -0.01; k.dirty();
    }
    return {
      hint: 'Slide the yellow ball to choose the start, from 1 to ' + NMAX + '. Each line up the wall is four times higher.',
      buttons: [],
      s, h, line, top,
      chart: () => ({ title: 'Steps to reach 1, for every start', xlabel: 'Starting number', ylabel: 'Steps', xmax: NMAX, ymax: SPAN, series: [{ name: 'Steps to reach 1', color: css(C.green), ys: STEPS, mark: s.n }] }),
      update() { const n = 1 + Math.round(rail.t(h.p) * (NMAX - 1)); if (n !== s.n) { s.n = n; build(); } },
      draw(x) {
        const row = (label, text, y, c = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = c; x.fillText(label, 44, y); x.fillText(text, 460, y); }, pow = (s.n & (s.n - 1)) === 0;
        row('Starting number', String(s.n), 150, css(C.yellow)); row('Steps to reach 1', String(s.steps), 204, css(C.green)); row('Highest number', String(s.peak), 258, css(C.pink));
        row('Times it tripled', String(s.up), 312); row('Times it halved', String(s.down), 366);
        x.font = '30px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText(s.path.slice(0, 9).join(', ') + (s.path.length > 9 ? ', …' : ''), 44, 426);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        [s.n === 1 ? 'From 1 the rule goes round for ever: 1, 4, 2, 1.' : pow ? s.n + ' is a power of 2, so it only halves on its way down.' : 'Halve an even number; triple an odd one and add 1.',
          'Every start ever tried comes down to 1, and computers', 'have checked far beyond a billion billion. Nobody has', 'proved that every start must.'].forEach((l, i) => x.fillText(l, 44, 486 + 38 * i));
      },
      reset() { h.p.copy(rail.at(tOf(N0))); k.dirty(); },
      test(T) {
        const o = {}, memo = new Map([[1, 0]]), count = n => { if (!memo.has(n)) memo.set(n, 1 + count(n % 2 ? 3 * n + 1 : n / 2)); return memo.get(n); }, rule = p => p.every((x, i) => i === p.length - 1 ? x === 1 : x !== 1 && p[i + 1] === (x % 2 ? 3 * x + 1 : x / 2));
        T.step(); o.twenty_seven = s.n === 27 && s.steps === 111 && s.peak === 9232 && s.path[0] === 27 && s.path[1] === 82 && rule(s.path) && s.up + s.down === 111 && s.up === 41;
        let all = true; for (let n = 1; n <= NMAX; n++) if (STEPS[n] !== count(n) || !rule(PATHS[n])) all = false; o.every_start_reaches_one = all && STEPS.length === NMAX + 1 && LONGEST === count(97) && LONGEST <= SPAN;
        o.height_is_the_number = T.near(top.position.z, Z0 + (Z1 - Z0) * Math.log2(9232) / LEVELS) && T.near(line.arr[2], Z0 + (Z1 - Z0) * Math.log2(27) / LEVELS) && T.near(line.arr[3 * 111 + 2], Z0) && T.near(top.position.x, X0 + (X1 - X0) * s.path.indexOf(9232) / SPAN) && 9232 < 2 ** LEVELS;
        o.halves_after_every_tripling = s.path.every((x, i) => !(x % 2 && x > 1) || s.path[i + 1] % 2 === 0) && s.down >= s.up;
        T.dragTo(h, rail.at(tOf(64)).add(new V3(0.005, 0.4, 0.3))); T.step(); o.power_of_two_only_falls = s.n === 64 && s.steps === 6 && s.peak === 64 && s.up === 0 && T.near(h.p.distanceTo(rail.at(tOf(64))), 0);
        T.dragTo(h, rail.at(tOf(28))); T.step(); o.neighbour_is_tame = s.n === 28 && s.steps === count(28) && s.steps < 20 && s.peak === 52;
        T.dragTo(h, new V3(-9, 0, 0)); T.step(); o.one_is_the_end = s.n === 1 && s.steps === 0 && s.path.length === 1 && T.near(h.p.x, -1.7);
        T.dragTo(h, new V3(9, 9, 9)); T.step(); o.kept_on_rail = s.n === NMAX && T.near(h.p.y, -0.5) && T.near(h.p.z, -2) && s.steps === count(120);
        return o;
      },
    };
  },
};
