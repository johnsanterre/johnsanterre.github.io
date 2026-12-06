// Sieve of Eratosthenes: the numbers 1 to 120 in a grid. Each Step strikes out the multiples of the next prime, and
// after the rounds for 2, 3, 5 and 7 every number left standing is prime. The viewer sets the width of the grid,
// which lines the multiples up in columns or in diagonals.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 120, WMIN = 6, WMAX = 20, W0 = 10, PX = 1024, SIDE = 3.4, PCOL = { 2: C.blue, 3: C.green, 5: C.pink, 7: C.teal };
// The sieve after its first `steps` rounds: by[n] is the prime whose round struck n out (0 while n stands), and
// next is the prime of the coming round (0 when no round is left, because next × next would pass N).
export function sieve(N, steps) {
  const by = new Array(N + 1).fill(0); let p = 2;
  for (let s = 0; s < steps && p * p <= N; s++) { for (let m = 2 * p; m <= N; m += p) if (!by[m]) by[m] = p; do p++; while (by[p]); }
  return { by, next: p * p <= N ? p : 0 };
}
// Where the number n sits in a grid W wide: [column, row], counted from 0.
export const place = (n, W) => [(n - 1) % W, Math.floor((n - 1) / W)];
export default {
  id: 'sieve', group: 'Number theory', title: 'Sieve of Eratosthenes', blurb: 'Strike out multiples; the primes are left.',
  create(k) {
    const s = { W: W0, steps: 0, by: [], next: 2, struck: 0, standing: N - 1 }; let drawn = '';
    const cv = document.createElement('canvas'); cv.width = cv.height = PX; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const wall = k.add(new THREE.Mesh(new THREE.PlaneGeometry(SIDE, SIDE), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }))); wall.rotation.x = Math.PI / 2; wall.position.set(0, 0, 0.3);
    const rail = k.rail(new V3(-1.7, -0.3, -1.8), new V3(1.7, -0.3, -1.8)), tOf = W => (W - WMIN) / (WMAX - WMIN);
    const h = k.handle(rail.at(tOf(W0)), C.yellow, { constrain: rail.constrain, onRelease: hh => hh.p.copy(rail.at(tOf(s.W))) });
    k.label('narrow', '#9aa3b2', { size: 0.5, upright: true, wide: 2 }).position.set(-1.7, -0.3, -1.52); k.label('wide', '#9aa3b2', { size: 0.5, upright: true, wide: 2 }).position.set(1.7, -0.3, -1.52);
    function paint() {
      const W = s.W, rows = Math.ceil(N / W), c = Math.min(PX / W, PX / rows), x0 = (PX - c * W) / 2, y0 = (PX - c * rows) / 2;
      g.clearRect(0, 0, PX, PX); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 ' + Math.round(c * 0.44) + 'px ' + SANS; g.lineWidth = Math.max(2, c * 0.05);
      for (let n = 1; n <= N; n++) {
        const [i, j] = place(n, W), X = x0 + i * c, Y = y0 + j * c, p = s.by[n], sure = s.steps > 0 && n > 1 && !p && (!s.next || n < s.next * s.next);
        g.fillStyle = sure ? '#4a4210' : '#161a21'; g.fillRect(X + 2, Y + 2, c - 4, c - 4);
        g.globalAlpha = p || n === 1 ? 0.5 : 1; g.fillStyle = p ? css(PCOL[p]) : n === 1 ? '#596273' : sure ? css(C.yellow) : '#e8eaee'; g.fillText(String(n), X + c / 2, Y + c / 2 + 1);
        if (p) { g.strokeStyle = css(PCOL[p]); g.beginPath(); g.moveTo(X + c * 0.2, Y + c * 0.8); g.lineTo(X + c * 0.8, Y + c * 0.2); g.stroke(); } g.globalAlpha = 1;
      }
      tex.needsUpdate = true;
    }
    return {
      hint: 'Press Step to strike out the multiples of the next prime. Slide the yellow ball to change the width.',
      buttons: [{ label: () => s.next ? 'Step' : 'Start again', act: () => { s.steps = s.next ? s.steps + 1 : 0; } }],
      s, h, rail,
      update() {
        s.W = WMIN + Math.round(rail.t(h.p) * (WMAX - WMIN)); const key = s.W + ':' + s.steps; if (key === drawn) return; drawn = key;
        const r = sieve(N, s.steps); s.by = r.by; s.next = r.next; s.struck = r.by.filter(p => p).length; s.standing = N - 1 - s.struck; paint(); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 470, y); };
        row('Width of the grid', String(s.W), 150, css(C.yellow)); row('Next prime', s.next ? String(s.next) : 'none is needed', 204, s.next ? css(PCOL[s.next]) : '#e8eaee');
        row('Struck out', String(s.struck), 258); row('Left standing', s.standing + ' of ' + (N - 1), 312);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3'; const cols = [2, 3, 5, 7].filter(p => s.W % p === 0);
        const a = !s.next ? ['11 × 11 is more than ' + N + ', so every number that had a', 'factor has been struck by 2, 3, 5 or 7 already.', 'The ' + s.standing + ' numbers left standing are the primes.']
          : s.steps === 0 ? ['Each Step keeps the next prime and strikes out all', 'of its multiples. 1 is set aside: it is not a prime.']
          : ['A number below ' + s.next + ' × ' + s.next + ' = ' + s.next * s.next + ' that still stands has', 'no smaller factor left to find, so it is prime.', 'Those are shown in yellow.'];
        a.forEach((l, i) => x.fillText(l, 44, 388 + 38 * i));
        x.fillText(cols.length ? 'Width ' + s.W + ' is a multiple of ' + cols.join(' and ') + ', so those multiples' : 'Width ' + s.W + ' is a multiple of none of 2, 3, 5 and 7,', 44, 540);
        x.fillText(cols.length ? 'fill whole columns. The others run in diagonals.' : 'so every set of multiples runs in diagonals.', 44, 578);
      },
      reset() { s.steps = 0; h.p.copy(rail.at(tOf(W0))); drawn = ''; k.dirty(); },
      test(T) {
        const o = {}, isP = n => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }, least = n => { for (let d = 2; d <= n; d++) if (n % d === 0) return d; };
        const all = []; for (let n = 2; n <= N; n++) all.push(n);
        T.step(); o.starts_untouched = s.W === W0 && s.steps === 0 && s.struck === 0 && s.next === 2 && s.standing === N - 1;
        T.press(0); T.step(); o.round_of_two = s.next === 3 && s.struck === all.filter(n => n % 2 === 0 && n > 2).length && s.by[2] === 0 && s.by[118] === 2;
        T.press(0); T.press(0); T.press(0); T.step(); o.four_rounds_finish = s.steps === 4 && s.next === 0 && 11 * 11 > N && 7 * 7 <= N;
        o.left_are_the_primes = all.every(n => (s.by[n] === 0) === isP(n)) && s.standing === all.filter(isP).length;
        o.struck_by_least_factor = all.every(n => isP(n) || s.by[n] === least(n));
        T.press(0); T.step(); o.start_again = s.steps === 0 && s.struck === 0 && s.next === 2;
        T.dragTo(h, rail.at(tOf(6)).add(new V3(0.03, 0.5, 0.4))); T.step(); o.width_six = s.W === 6 && T.near(h.p.distanceTo(rail.at(0)), 0) && all.every(n => !isP(n) || n <= 3 || [0, 4].includes(place(n, 6)[0]));
        o.grid_holds_every_number = new Set(all.map(n => place(n, 6).join())).size === N - 1 && place(N, 6)[1] === N / 6 - 1 && place(7, 6).join() === '0,1';
        T.dragTo(h, new V3(9, 9, 9)); T.step(); o.kept_on_rail = s.W === WMAX && T.near(h.p.y, -0.3) && T.near(h.p.z, -1.8) && T.near(h.p.x, 1.7);
        return o;
      },
    };
  },
};
