// Sums of two squares: the numbers a + bi with a and b whole (the Gaussian integers) as a lattice, with their primes lit.
// The circle of radius √p about 0 holds the points with a² + b² = p. A prime of the form 4k + 1 has points on its
// circle and splits as (a + bi)(a − bi); a prime of the form 4k + 3 has none and stays prime.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, L = 11, U = 3.3 / (2 * L), CZ = 0.2, TWO = 2 * Math.PI, P0 = 13, M = 128, DIM = 0x2a313c;
export const isPrime = n => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
const PRIMES = []; for (let n = 2; n < 100; n++) if (isPrime(n)) PRIMES.push(n);
// a + bi is a Gaussian prime when a² + b² is prime, or when it lies on an axis at a prime of the form 4k + 3.
export const isGaussPrime = (a, b) => { a = Math.abs(a); b = Math.abs(b); return a && b ? isPrime(a * a + b * b) : (a + b) % 4 === 3 && isPrime(a + b); };
// p as a sum of two squares a² + b² with a >= b >= 1, or null when there is no way.
export function twoSquares(p) { for (let b = 1; 2 * b * b <= p; b++) { const a = Math.round(Math.sqrt(p - b * b)); if (a * a + b * b === p) return [a, b]; } return null; }
export default {
  id: 'gaussian-primes', group: 'Number theory', title: 'Sums of two squares', blurb: 'Which primes split among the numbers a + bi.',
  create(k) {
    const s = { p: 0, rep: null, onCircle: 0, shown: 0 }, v = new V3(), at = (a, b, out = v) => out.set(a * U, 0, CZ + b * U), W = 2 * L + 1;
    const dots = k.add(new THREE.InstancedMesh(new THREE.CircleGeometry(U * 0.3, 12), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), W * W)); dots.frustumCulled = false;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), Math.PI / 2), one = new V3(1, 1, 1), col = new THREE.Color();
    for (let a = -L; a <= L; a++) for (let b = -L; b <= L; b++) { const i = (a + L) * W + b + L; dots.setMatrixAt(i, m.compose(at(a, b), q, one)); dots.setColorAt(i, col.setHex(isGaussPrime(a, b) ? C.blue : DIM)); }
    k.add(k.segs([-L * U, 0.01, CZ, L * U, 0.01, CZ, 0, 0.01, CZ - L * U, 0, 0.01, CZ + L * U], 0x9aa3b2, 0.5)); k.label('a', '#9aa3b2', { size: 0.6 }).position.set(L * U + 0.2, 0, CZ); k.label('b', '#9aa3b2', { size: 0.6 }).position.set(0, 0, CZ + L * U + 0.16);
    const rail = k.rail(new V3(-1.7, -0.4, -1.9), new V3(1.7, -0.4, -1.9)), tOf = p => PRIMES.indexOf(p) / (PRIMES.length - 1);
    const h = k.handle(rail.at(tOf(P0)), C.pink, { constrain: rail.constrain, onRelease: hh => hh.p.copy(rail.at(tOf(s.p))) });
    const circle = k.dyn(M + 1, C.pink, 1, true), marks = []; for (let i = 0; i < 8; i++) marks.push(k.ball(C.yellow, 0.07));
    function build() {
      const p = s.p, rad = Math.sqrt(p) * U; let n = 0; s.rep = twoSquares(p);
      for (let i = 0; i <= M; i++) circle.put(i, v.set(rad * Math.cos(TWO * i / M), -0.01, CZ + rad * Math.sin(TWO * i / M))); circle.flush();
      for (let a = -L; a <= L; a++) for (let b = -L; b <= L; b++) if (a * a + b * b === p) at(a, b, marks[n++].position); s.onCircle = n;
      if (!n && p <= L) for (const [a, b] of [[p, 0], [-p, 0], [0, p], [0, -p]]) at(a, b, marks[n++].position);   // p stays prime: mark it and its three turns
      s.shown = n; marks.forEach((b, i) => { b.visible = i < n; b.position.y = -0.02; }); k.dirty();
    }
    return {
      hint: 'Slide the pink ball to choose a prime p. Each point is a number a + bi; the blue points are the primes.',
      buttons: [],
      s, h, marks, circle,
      update() { const p = PRIMES[Math.round(rail.t(h.p) * (PRIMES.length - 1))]; if (p !== s.p) { s.p = p; build(); } },
      draw(x) {
        const row = (label, text, y, c = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = c; x.fillText(label, 44, y); x.fillText(text, 400, y); }, p = s.p, r = p % 4, [a, b] = s.rep || [0, 0], im = b === 1 ? 'i' : b + 'i', split = '(' + a + ' + ' + im + ')(' + a + ' − ' + im + ')';
        row('Prime, p', String(p), 150, css(C.pink)); row('On division by 4', p + ' = 4 × ' + (p - r) / 4 + ' + ' + r, 204);
        row('Sum of two squares', s.rep ? a + '² + ' + b + '²' : 'no way', 258, css(C.yellow)); row('As a product', s.rep ? split : 'stays prime', 312, css(C.yellow));
        row('Points on its circle', String(s.onCircle), 366, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (p === 2 ? ['2 = 1² + 1² = (1 + i)(1 − i). The two factors differ', 'only by a quarter turn about 0, which makes 2, the', 'one even prime, a case of its own.']
          : s.rep ? ['The pink circle holds the points with a² + b² = ' + p + '.', 'It passes through (' + a + ', ' + b + '), so ' + p + ' = ' + split + ':', 'among the numbers a + bi, ' + p + ' is no longer prime.', 'Its prime factors are the yellow points.', 'Every prime of the form 4k + 1 splits this way.']
          : ['A square leaves 0 or 1 on division by 4, so a² + b²', 'never leaves 3. The circle misses every point,', p + ' has no factors among the numbers a + bi, and', 'it stays prime' + (p <= L ? ': the yellow points on the axes.' : ', off the edge of this picture.'), 'Every prime of the form 4k + 3 behaves this way.']).forEach((l, i) => x.fillText(l, 44, 430 + 38 * i));
      },
      reset() { h.p.copy(rail.at(tOf(P0))); k.dirty(); },
      test(T) {
        const o = {}, hue = i => { dots.getColorAt(i, col); return col.getHex(); };
        // an independent test of primality among the numbers a + bi: look for a divisor c + di whose size lies strictly between 1 and the number's own
        const brute = (a, b) => { const n = a * a + b * b, R = Math.floor(Math.sqrt(n)); if (n <= 1) return false; for (let c = -R; c <= R; c++) for (let d = -R; d <= R; d++) { const w = c * c + d * d; if (w > 1 && w < n && (a * c + b * d) % w === 0 && (b * c - a * d) % w === 0) return false; } return true; };
        let table = true, lit = true; for (let a = -L; a <= L; a++) for (let b = -L; b <= L; b++) { const t = brute(a, b); if (isGaussPrime(a, b) !== t) table = false; if ((hue((a + L) * W + b + L) === C.blue) !== t) lit = false; }
        o.prime_rule_matches_search = table; o.lit_points_are_the_primes = lit;
        let fermat = true, counts = true; for (const p of PRIMES) { const rep = twoSquares(p); let n = 0; for (let a = -10; a <= 10; a++) for (let b = -10; b <= 10; b++) if (a * a + b * b === p) n++;
          if ((rep !== null) !== (p === 2 || p % 4 === 1) || (rep && rep[0] * rep[0] + rep[1] * rep[1] !== p)) fermat = false; if (n !== (p === 2 ? 4 : p % 4 === 1 ? 8 : 0)) counts = false; }
        o.splits_exactly_when_4k_plus_1 = fermat && PRIMES.length === 25; o.eight_points_or_none = counts;
        T.step(); o.thirteen_splits = s.p === 13 && s.rep.join() === '3,2' && s.onCircle === 8 && marks.filter(b => b.visible).length === 8 && !brute(13, 0) && brute(3, 2) && brute(3, -2);
        o.circle_radius_is_root_p = T.near(Math.hypot(circle.arr[0], circle.arr[2] - CZ), Math.sqrt(13) * U, 1e-6) && T.near(Math.hypot(marks[0].position.x, marks[0].position.z - CZ), Math.sqrt(13) * U, 1e-6);
        T.dragTo(h, rail.at(tOf(11)).add(new V3(0.02, 0.4, 0.3))); T.step(); o.eleven_stays_prime = s.p === 11 && s.rep === null && s.onCircle === 0 && s.shown === 4 && brute(11, 0) && T.near(marks[0].position.x, 11 * U) && T.near(h.p.distanceTo(rail.at(tOf(11))), 0);
        T.dragTo(h, rail.at(0)); T.step(); o.two_is_special = s.p === 2 && s.rep.join() === '1,1' && s.onCircle === 4 && !brute(2, 0) && brute(1, 1);
        T.dragTo(h, new V3(9, 9, 9)); T.step(); o.kept_on_rail = s.p === 97 && s.rep.join() === '9,4' && T.near(h.p.x, 1.7) && T.near(h.p.z, -1.9) && T.near(h.p.y, -0.4);
        return o;
      },
    };
  },
};
