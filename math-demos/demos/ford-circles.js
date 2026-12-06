// Ford circles: on every fraction p/q of the number line stands a circle of diameter 1/q². The circles of two
// fractions a/b and c/d touch exactly when b × c − a × d = 1, and the largest circle that fits in the gap between
// two touching circles stands on their mediant, (a + c)/(b + d).
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, S = 3.2, X0 = -1.6, Z0 = -1.2, RZ = -1.95, LEVELS = [1, 2, 3, 4, 6, 9], L0 = 1, QFAINT = 16, T0 = 0.3;
export const gcd = (a, b) => (b ? gcd(b, a % b) : a);
// The circle on p/q: its centre is above the fraction at the height of its radius, 1/(2q²).
export const ford = (p, q) => ({ x: p / q, y: 1 / (2 * q * q), r: 1 / (2 * q * q) });
// The space left between two circles: the distance between the centres less the two radii. Zero means they touch.
export const gap = (u, w) => Math.hypot(u.x - w.x, u.y - w.y) - u.r - w.r;
// The fractions either side of x among those with denominators up to N: a/b <= x < c/d, found by taking mediants.
export function neighbours(x, N) { let a = 0, b = 1, c = 1, d = 1; while (b + d <= N) { if (x * (b + d) < a + c) { c += a; d += b; } else { a += c; b += d; } } return { a, b, c, d }; }
// The outline of the circle on p/q as line segments in the picture; the circles on 0 and 1 keep only their inner half.
function outline(p, q, out) {
  const f = ford(p, q), n = Math.max(12, Math.min(96, Math.round(700 * f.r))), from = p === 0 ? -Math.PI / 2 : p === q ? Math.PI / 2 : 0, span = p === 0 || p === q ? Math.PI : 2 * Math.PI;
  for (let i = 0; i < n; i++) { const a = from + span * i / n, b = from + span * (i + 1) / n; out.push(X0 + S * (f.x + f.r * Math.cos(a)), 0, Z0 + S * (f.y + f.r * Math.sin(a)), X0 + S * (f.x + f.r * Math.cos(b)), 0, Z0 + S * (f.y + f.r * Math.sin(b))); }
}
const farey = N => { const out = []; for (let q = 1; q <= N; q++) for (let p = 0; p <= q; p++) if (gcd(p, q) === 1) out.push([p, q]); return out; };
export default {
  id: 'ford-circles', group: 'Number theory', title: 'Fractions and Ford circles', blurb: 'A circle on every fraction; neighbours touch.',
  create(k) {
    const s = { level: L0, N: 0, x: -1, a: 0, b: 1, c: 1, d: 1, gaps: [0, 0, 0] }, faint = []; farey(QFAINT).forEach(([p, q]) => outline(p, q, faint)); k.add(k.segs(faint, 0x9aa3b2, 0.3)); k.add(k.segs([X0, 0, Z0, X0 + S, 0, Z0], 0xffffff, 0.9));
    const most = []; farey(LEVELS[LEVELS.length - 1]).forEach(([p, q]) => outline(p, q, most));
    const bright = k.dyn(most.length / 3, 0xffffff, 0.9), rail = k.rail(new V3(X0, 0, RZ), new V3(X0 + S, 0, RZ)), h = k.handle(rail.at(T0), C.white, { radius: 0.13, constrain: rail.constrain }), pointer = k.dyn(2, 0xffffff, 0.7), foot = k.ball(C.white, 0.02);
    const geo = { full: new THREE.CircleGeometry(1, 64), right: new THREE.CircleGeometry(1, 32, -Math.PI / 2, Math.PI), left: new THREE.CircleGeometry(1, 32, Math.PI / 2, Math.PI) };
    const discs = [C.blue, C.green, C.yellow].map(c => { const m = k.add(new THREE.Mesh(geo.full, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }))); m.rotation.x = Math.PI / 2; return m; });
    const tags = [C.blue, C.green, C.yellow].map(() => k.label('', '#e8eaee', { size: 0.5, upright: true, wide: 2 }));
    const retext = (l, text, colour) => { const c = l.material.map.image, x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.fillStyle = colour; x.textAlign = 'center'; x.font = '80px ' + SERIF; x.fillText(text, c.width / 2, 100); l.material.map.needsUpdate = true; };
    const put = (i, p, q) => { const f = ford(p, q), m = discs[i]; m.geometry = p === 0 ? geo.right : p === q ? geo.left : geo.full; m.position.set(X0 + S * f.x, 0.01, Z0 + S * f.y); m.scale.setScalar(S * f.r); return f; };
    function build() {
      const { a, b, c, d } = neighbours(s.x, s.N); if (a === s.a && b === s.b && c === s.c && d === s.d) return; Object.assign(s, { a, b, c, d });
      const L = put(0, a, b), R = put(1, c, d), M = put(2, a + c, b + d); s.gaps = [gap(L, R), gap(L, M), gap(M, R)];
      const xm = X0 + S * M.x, xs = [Math.min(X0 + S * L.x, xm - 0.36), Math.max(X0 + S * R.x, xm + 0.36), xm], text = [a + '/' + b, c + '/' + d, a + c + '/' + (b + d)];
      tags.forEach((t, i) => { t.position.set(xs[i], 0, Z0 - (i === 2 ? 0.44 : 0.22)); retext(t, text[i], css([C.blue, C.green, C.yellow][i])); }); k.dirty();
    }
    return {
      hint: 'Slide the white ball to move along the number line. The button sets the largest denominator in bright.',
      buttons: [{ label: () => 'q up to ' + LEVELS[(s.level + 1) % LEVELS.length], act: () => { s.level = (s.level + 1) % LEVELS.length; } }],
      s, h, discs, rail,
      update() {
        const N = LEVELS[s.level], x = rail.t(h.p);
        if (N !== s.N) { s.N = N; s.b = 0; const seg = []; farey(N).forEach(([p, q]) => outline(p, q, seg)); bright.arr.set(seg); bright.flush(seg.length / 3); }
        if (x !== s.x || !s.b) { s.x = x; build(); }
        foot.position.set(h.p.x, 0, Z0 - 0.03); pointer.put(0, h.p); pointer.put(1, foot.position); pointer.flush();
      },
      draw(x) {
        const row = (label, text, y, c = '#e8eaee', X = 500) => { x.font = '38px ' + SERIF; x.fillStyle = c; x.fillText(label, 44, y); x.fillText(text, X, y); }, { a, b, c, d } = s;
        row('Denominators up to', String(s.N), 150); row('Left neighbour, a/b', a + '/' + b, 204, css(C.blue)); row('Right neighbour, c/d', c + '/' + d, 258, css(C.green));
        row('Mediant', '(' + a + ' + ' + c + ')/(' + b + ' + ' + d + ') = ' + (a + c) + '/' + (b + d), 312, css(C.yellow), 300); row('b × c − a × d', b + ' × ' + c + ' − ' + a + ' × ' + d + ' = ' + (b * c - a * d), 366, '#e8eaee', 300);
        row('Space between the circles', fmt(Math.max(...s.gaps.map(Math.abs)), 6), 420);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The circle on p/q has diameter 1/q². Two circles touch', 'exactly when b × c − a × d = 1. The largest circle that', 'fits between them stands on the mediant, which has', 'the smallest denominator of any fraction between.'].forEach((l, i) => x.fillText(l, 44, 484 + 38 * i));
      },
      reset() { s.level = L0; h.p.copy(rail.at(T0)); k.dirty(); },
      test(T) {
        const o = {}, r = rng(11), list = N => farey(N).sort((u, w) => u[0] / u[1] - w[0] / w[1]);
        T.step(); o.starts_between_nought_and_a_half = s.N === 2 && [s.a, s.b, s.c, s.d].join() === '0,1,1,2' && s.gaps.every(g => Math.abs(g) < 1e-12) && T.near(discs[2].position.x, X0 + S / 3) && T.near(discs[2].scale.x, S / 18) && discs[0].geometry === geo.right;
        let touch = true, apart = true, found = true, mediant = true;
        for (const N of LEVELS) {
          const F = list(N); F.forEach(([a, b], i) => F.forEach(([c, d], j) => { if (j <= i) return; const g = gap(ford(a, b), ford(c, d)), det = b * c - a * d; if (j === i + 1 && det !== 1) touch = false; if (det === 1 ? Math.abs(g) > 1e-12 : g < 1e-9) apart = false; }));
          for (let n = 0; n < 60; n++) { const x = r(), i = F.findIndex(([p, q], j) => j + 1 < F.length && p / q <= x && x < F[j + 1][0] / F[j + 1][1]), { a, b, c, d } = neighbours(x, N); if ([a, b, c, d].join() !== F[i].concat(F[i + 1]).join()) found = false;
            const m = (a + c) / (b + d); if (!(a / b < m && m < c / d) || b + d <= N || Math.abs(gap(ford(a, b), ford(a + c, b + d))) > 1e-12 || Math.abs(gap(ford(a + c, b + d), ford(c, d))) > 1e-12) mediant = false;
            for (let q = 1; q < b + d; q++) for (let p = 1; p < q; p++) if (a * q < p * b && p * d < c * q) mediant = false; }
        }
        o.neighbours_have_bc_minus_ad_1 = touch; o.touch_then_and_never_overlap = apart; o.finds_the_neighbours = found; o.mediant_fits_and_is_simplest = mediant;
        T.dragTo(h, rail.at(0.9).add(new V3(0, 0.5, 0.7))); T.step(); o.near_one = [s.a, s.b, s.c, s.d].join() === '1,2,1,1' && T.near(h.p.z, RZ) && T.near(h.p.y, 0) && T.near(foot.position.x, X0 + 0.9 * S) && T.near(foot.position.z, Z0 - 0.03) && discs[1].geometry === geo.left && T.near(discs[2].position.x, X0 + S * 2 / 3);
        T.press(0); T.step(); o.finer_level = s.N === 3 && [s.a, s.b, s.c, s.d].join() === '2,3,1,1' && T.near(discs[2].scale.x, S / 32) && T.near(discs[2].position.x, X0 + S * 3 / 4) && s.b * s.c - s.a * s.d === 1;
        T.dragTo(h, new V3(-9, 0, 0)); T.step(); o.kept_on_the_line = T.near(h.p.x, X0) && [s.a, s.b, s.c, s.d].join() === '0,1,1,3' && discs[0].geometry === geo.right && T.near(discs[2].scale.x, S / 32);
        return o;
      },
    };
  },
};
