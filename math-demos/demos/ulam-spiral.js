// The prime spiral: the whole numbers wound outward in a square spiral, with the primes lit. They crowd along
// diagonals, because the numbers on a diagonal follow a quadratic formula and some formulas are rich in primes.
// The viewer chooses the number at the centre: from 41 one whole diagonal is n² + n + 41, which is prime 40 times running.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, M = 29, HALF = (M - 1) / 2, CELLS = M * M, U = 0.12, CZ = 0.2, SMIN = 1, SMAX = 81, S0 = 41, STARTS = [1, 17, 41];
// The cells of a square spiral in the order they are visited: [0, 0], one step right, then turning left for ever.
export function spiral(count) {
  const out = []; let x = 0, y = 0, dx = 1, dy = 0, run = 1, left = 1, turns = 0;
  for (let i = 0; i < count; i++) { out.push([x, y]); x += dx; y += dy; if (--left === 0) { [dx, dy] = [-dy, dx]; if (++turns % 2 === 0) run++; left = run; } }
  return out;
}
const LIMIT = SMAX + CELLS, PRIME = new Uint8Array(LIMIT + 1).fill(1); PRIME[0] = PRIME[1] = 0;
for (let p = 2; p * p <= LIMIT; p++) if (PRIME[p]) for (let m = p * p; m <= LIMIT; m += p) PRIME[m] = 0;
export const isPrime = n => PRIME[n] === 1;
// The numbers on the diagonal through the centre, read outward to alternate sides: n² + n + start for n = 0, 1, 2, ...
export const diagonal = start => Array.from({ length: M }, (_, n) => n * n + n + start);
export default {
  id: 'ulam-spiral', group: 'Number theory', title: 'Prime spiral', blurb: 'Wind the numbers in a spiral and light the primes.',
  create(k) {
    const s = { start: 0, primes: 0, diag: 0, run: 0, pre: 0 }, cells = spiral(CELLS);
    const tiles = k.add(new THREE.InstancedMesh(new THREE.PlaneGeometry(U * 0.86, U * 0.86), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CELLS)); tiles.frustumCulled = false;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), Math.PI / 2), one = new V3(1, 1, 1), v = new V3(), col = new THREE.Color();
    cells.forEach(([x, y], i) => tiles.setMatrixAt(i, m.compose(v.set(x * U, 0, CZ + y * U), q, one)));
    const rail = k.rail(new V3(-1.7, -0.4, -1.9), new V3(1.7, -0.4, -1.9)), tOf = n => (n - SMIN) / (SMAX - SMIN);
    const h = k.handle(rail.at(tOf(S0)), C.yellow, { constrain: rail.constrain, onRelease: hh => hh.p.copy(rail.at(tOf(s.start))) });
    k.label(String(SMIN), '#9aa3b2', { size: 0.5, upright: true }).position.set(-1.95, -0.4, -1.9); k.label(String(SMAX), '#9aa3b2', { size: 0.5, upright: true }).position.set(1.98, -0.4, -1.9);
    function build() {
      s.primes = 0; cells.forEach(([x, y], i) => { const p = isPrime(s.start + i), d = x === y; if (p) s.primes++; tiles.setColorAt(i, col.setHex(d ? (p ? C.pink : 0x5a2740) : p ? C.yellow : 0x1a212c)); });
      tiles.instanceColor.needsUpdate = true; const line = diagonal(s.start).map(isPrime); s.diag = line.filter(p => p).length; s.run = 0; let r = 0; for (const p of line) { r = p ? r + 1 : 0; s.run = Math.max(s.run, r); } k.dirty();
    }
    return {
      hint: 'Slide the yellow ball to change the number at the centre of the spiral. The pink line is one diagonal.',
      buttons: [{ label: () => 'Start at ' + STARTS[s.pre], act: () => { h.p.copy(rail.at(tOf(STARTS[s.pre]))); s.pre = (s.pre + 1) % STARTS.length; } }],
      s, h, tiles, cells,
      update() { const n = SMIN + Math.round(rail.t(h.p) * (SMAX - SMIN)); if (n !== s.start) { s.start = n; build(); } },
      draw(x) {
        const row = (label, text, y, c = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = c; x.fillText(label, 44, y); x.fillText(text, 560, y); };
        row('Number at the centre', String(s.start), 150); row('Primes in the spiral of ' + CELLS, String(s.primes), 204, css(C.yellow));
        row('Primes on the pink diagonal', s.diag + ' of ' + M, 258, css(C.pink)); row('Longest run of primes on it', String(s.run), 312, css(C.pink));
        x.font = '32px ' + SERIF; x.fillText('Pink diagonal: n² + n + ' + s.start + ', for n = 0 to ' + (M - 1), 44, 376);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.diag === M ? ['Every number on the pink diagonal is prime. The', 'formula n² + n + 41 gives a prime for every n from', '0 to 39. It first fails at n = 40, which gives 41 × 41.']
          : s.start % 2 === 0 ? ['n² + n is always even, so with an even number at', 'the centre the pink diagonal holds only even', 'numbers, and none past 2 is prime.']
          : ['Along a diagonal the numbers follow a quadratic', 'formula. Some formulas meet primes far more often', 'than others, and their diagonals stand out as the', 'yellow streaks. Try 17 and 41 at the centre.']).forEach((l, i) => x.fillText(l, 44, 446 + 38 * i));
      },
      reset() { s.pre = 0; h.p.copy(rail.at(tOf(S0))); k.dirty(); },
      test(T) {
        const o = {}, isP = n => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }, at = new Map(cells.map((c, i) => [c.join(), i]));
        const hue = i => { tiles.getColorAt(i, col); return col.getHex(); };
        o.spiral_fills_the_square = at.size === CELLS && cells.every(([x, y]) => Math.abs(x) <= HALF && Math.abs(y) <= HALF) && cells.every((c, i) => i === 0 ? c.join() === '0,0' : Math.abs(c[0] - cells[i - 1][0]) + Math.abs(c[1] - cells[i - 1][1]) === 1) && cells[1].join() === '1,0' && cells[2].join() === '1,1';
        let quad = true; for (let t = -HALF; t <= HALF; t++) { const n = t > 0 ? 2 * t - 1 : -2 * t; if (at.get(t + ',' + t) !== n * n + n) quad = false; } o.diagonal_is_the_quadratic = quad;
        let table = true; for (let n = 0; n <= LIMIT; n++) if (isPrime(n) !== isP(n)) table = false; o.prime_table_is_right = table;
        T.step(); o.euler_41 = s.start === 41 && s.diag === M && s.run === M && diagonal(41).every(isP) && [0, 5, 28].every(n => n * n + n + 41 === diagonal(41)[n]) && 40 * 40 + 40 + 41 === 41 * 41;
        o.lit_cells_are_the_primes = cells.every(([x, y], i) => (hue(i) === C.yellow || hue(i) === C.pink) === isP(41 + i)) && cells.every(([x, y], i) => (hue(i) === C.pink || hue(i) === 0x5a2740) === (x === y));
        let count = 0; for (let n = 1; n <= CELLS; n++) if (isP(n)) count++;
        T.press(0); T.step(); o.classic_from_one = s.start === 1 && s.primes === count && s.pre === 1;
        let best = 0, r = 0; for (let n = 0; n < M; n++) { r = isP(n * n + n + 17) ? r + 1 : 0; best = Math.max(best, r); }
        T.press(0); T.step(); o.seventeen = s.start === 17 && s.run === best && best === 16 && s.diag >= 16 && s.diag < M;
        T.dragTo(h, rail.at(tOf(30)).add(new V3(0.01, 0.4, 0.2))); T.step(); o.even_start = s.start === 30 && s.diag === 0 && T.near(h.p.distanceTo(rail.at(tOf(30))), 0);
        T.dragTo(h, new V3(-9, 0, 0)); T.step(); o.kept_on_rail = s.start === SMIN && T.near(h.p.x, -1.7) && T.near(h.p.z, -1.9);
        return o;
      },
    };
  },
};
