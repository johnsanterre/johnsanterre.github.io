// Monic and epic maps of small sets. A map f: A -> B can be cancelled on the left (f∘g = f∘h forces g = h) exactly
// when it is one-to-one, and on the right (g∘f = h∘f forces g = h) exactly when it is onto. The viewer rewires f, and
// the demo looks for a pair g ≠ h that f cannot tell apart: two points into A at the top, two colourings of B below.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, SIZES = [[3, 3], [2, 3], [3, 2]], START = [[1, 1, 2], [0, 2], [0, 1, 1]], AN = ['1', '2', '3'], BN = ['p', 'q', 'r'], YA = 0.3, ZA = 1.55, YB = -0.3, ZB = 0.3, ZG = -0.4, ZH = -0.7, RISE = i => ZB + 0.26 + 0.24 * i, DARK = 0x3d4452;
const xs = n => (n === 3 ? [-1, 0, 1] : [-0.5, 0.5]), idx = (arr, t) => arr.reduce((best, x, i) => (Math.abs(x - t) < Math.abs(arr[best] - t) ? i : best), 0);
const fibres = (f, nb) => Array.from({ length: nb }, (_, b) => f.filter(t => t === b).length);
// Ordered pairs g ≠ h from a one-point set into A with f∘g = f∘h: two different points of A that f sends to one place.
export const leftBad = (f, nb) => fibres(f, nb).reduce((t, c) => t + c * (c - 1), 0);
// Ordered pairs g ≠ h from B into two colours with g∘f = h∘f: they agree on what f reaches and differ somewhere f misses.
export const rightBad = (f, nb) => { const m = fibres(f, nb).filter(c => c === 0).length; return 2 ** (nb - m) * (4 ** m - 2 ** m); };
export default {
  id: 'epi-mono', group: 'Category theory', title: 'Monic and epic', blurb: 'Which maps can be cancelled, and on which side.',
  create(k) {
    const s = { size: 0, na: 3, nb: 3, f: START[0].slice(), lb: 0, rb: 0, inj: false, sur: false, pair: null, missed: [] }, v = new V3(), w = new V3(), thin = { shaft: 0.022, head: 0.18, headR: 0.07 };
    const A = AN.map(n => ({ ball: k.ball(C.blue, 0.1), name: k.label(n, css(C.blue), { size: 0.6, upright: true }) })), B = BN.map(n => ({ ball: k.ball(C.green, 0.1), name: k.label(n, css(C.green), { size: 0.6 }), g: k.ball(DARK, 0.08), h: k.ball(DARK, 0.08) }));
    const hold = i => p => { const xb = xs(s.nb); p.x = Math.max(xb[0], Math.min(xb[s.nb - 1], p.x)); p.y = YB; p.z = RISE(i); return p; };
    const hs = AN.map((_, i) => k.handle(new V3(), C.yellow, { radius: 0.1, constrain: hold(i), onRelease: h => { const xb = xs(s.nb); h.p.x = xb[idx(xb, h.p.x)]; } })), arrows = AN.map(() => k.arrow(C.yellow, thin)), rails = k.dyn(6, 0xffffff, 0.45), feet = k.dyn(6, C.yellow, 0.6);
    const one = k.ball(C.white, 0.07), ag = k.arrow(C.teal, thin), ah = k.arrow(C.pink, thin); one.position.set(0, YA, 2); k.label('one point', '#9aa3b2', { size: 0.5, wide: 2, px: 64, upright: true }).position.set(0.62, YA, 2);
    k.label('g', css(C.teal), { size: 0.7 }).position.set(-1.5, YB, ZG); k.label('h', css(C.pink), { size: 0.7 }).position.set(-1.5, YB, ZH); k.label('A', css(C.blue), { size: 0.9 }).position.set(-1.75, YA, ZA); k.label('B', css(C.green), { size: 0.9 }).position.set(-1.75, YB, ZB);
    k.label('two colourings of B', '#9aa3b2', { size: 0.5, wide: 4, px: 64, upright: true }).position.set(0, YB, ZH - 0.32);
    function load(n) {
      s.size = n; [s.na, s.nb] = SIZES[n]; const xa = xs(s.na), xb = xs(s.nb);
      A.forEach((e, i) => { e.ball.visible = e.name.visible = arrows[i].visible = hs[i].mesh.visible = i < s.na; if (i < s.na) { e.ball.position.set(xa[i], YA, ZA); e.name.position.set(xa[i] - 0.25, YA, ZA + 0.08); hold(i)(hs[i].p.set(xb[START[n][i]], 0, 0)); } else { hs[i].p.set(0, 0, 1e4); arrows[i].set(hs[i].p, hs[i].p); } });
      B.forEach((e, b) => { e.ball.visible = e.name.visible = e.g.visible = e.h.visible = b < s.nb; if (b < s.nb) { e.ball.position.set(xb[b], YB, ZB); e.name.position.set(xb[b] - 0.25, YB, ZB - 0.05); e.g.position.set(xb[b], YB, ZG); e.h.position.set(xb[b], YB, ZH); } });
      for (let i = 0; i < 3; i++) { rails.put(2 * i, v.set(xb[0], YB, RISE(i))); rails.put(2 * i + 1, w.set(xb[s.nb - 1], YB, RISE(i))); } rails.flush(2 * s.na); k.dirty();
    }
    load(0);
    return {
      hint: 'Each yellow ball is the far end of one arrow of f. Slide it over the element of B it should point to.',
      buttons: [{ label: () => { const [a, b] = SIZES[(s.size + 1) % 3]; return 'Sets ' + a + ' → ' + b; }, act: () => load((s.size + 1) % 3) }],
      s, hs,
      update() {
        const xa = xs(s.na), xb = xs(s.nb), f = []; for (let i = 0; i < s.na; i++) { f.push(idx(xb, hs[i].p.x)); arrows[i].set(v.set(xa[i], YA, ZA - 0.12), hs[i].p); feet.put(2 * i, hs[i].p); feet.put(2 * i + 1, w.set(xb[f[i]], YB, ZB)); } feet.flush(2 * s.na);
        if (f.join() !== s.f.join() || f.length !== s.f.length) k.dirty(); s.f = f; s.lb = leftBad(f, s.nb); s.rb = rightBad(f, s.nb); s.inj = new Set(f).size === s.na; s.sur = new Set(f).size === s.nb;
        // top: the first two points of A that f sends to one place, as the maps g and h from a one-point set
        s.pair = null; for (let a = 0; a < s.na && !s.pair; a++) for (let b = a + 1; b < s.na; b++) if (f[a] === f[b]) { s.pair = [a, b]; break; }
        ag.visible = ah.visible = !!s.pair; if (s.pair) { ag.set(one.position, v.set(xa[s.pair[0]], YA, ZA + 0.14)); ah.set(one.position, v.set(xa[s.pair[1]], YA, ZA + 0.14)); } else { ag.set(one.position, one.position); ah.set(one.position, one.position); }
        // bottom: g colours all of B dark, and h differs from it exactly on the points that f misses
        s.missed = []; B.forEach((e, b) => { if (b >= s.nb) return; const miss = !f.includes(b); if (miss) s.missed.push(b); e.h.material.color.setHex(miss ? C.white : DARK); });
      },
      draw(x) {
        const yes = t => (t ? 'yes' : 'no'), col = t => (t ? css(C.green) : css(C.red)), row = (l, r, y) => { x.font = '28px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText(l, 44, y); x.font = '34px ' + SERIF; x.fillText(r, 590, y + 2); };
        x.font = '36px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('f :   ' + s.f.map((b, a) => AN[a] + ' → ' + BN[b]).join('     '), 44, 150);
        x.font = '36px ' + SERIF; x.fillStyle = col(s.inj); x.fillText('One-to-one:  ' + yes(s.inj), 44, 210); x.fillStyle = col(s.sur); x.fillText('Onto:  ' + yes(s.sur), 420, 210);
        row('Pairs g ≠ h with f ∘ g = f ∘ h  (top):', s.lb + ' of ' + s.na * (s.na - 1), 268); row('Pairs g ≠ h with g ∘ f = h ∘ f  (below):', s.rb + ' of ' + (4 ** s.nb - 2 ** s.nb), 312);
        x.font = '30px ' + SANS; x.fillStyle = s.inj || s.sur ? css(C.green) : css(C.red);
        x.fillText(s.inj && s.sur ? 'f cancels on both sides: it is monic and epic.' : s.inj ? 'f cancels on the left only: monic, not epic.' : s.sur ? 'f cancels on the right only: epic, not monic.' : 'f cancels on neither side.', 44, 372);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['At the top, g and h each pick a point of A. If f sends', 'two points to one place, it cannot tell g from h. Below,', 'g and h colour B. If f misses a point, they can differ', 'there and still agree after f.', s.na > s.nb ? 'Three points cannot go one-to-one into two.' : s.na < s.nb ? 'Two arrows cannot reach all three points.' : ''].forEach((l, i) => x.fillText(l, 44, 430 + 38 * i));
      },
      reset() { load(0); },
      test(T) {
        const o = {}, bruteL = (f, na) => { let n = 0; for (let a = 0; a < na; a++) for (let b = 0; b < na; b++) if (a !== b && f[a] === f[b]) n++; return n; };
        const bruteR = (f, nb, cols = 2) => { let n = 0; const maps = Array.from({ length: cols ** nb }, (_, c) => Array.from({ length: nb }, (_, b) => Math.floor(c / cols ** b) % cols)); for (const g of maps) for (const h of maps) if (g !== h && f.every(b => g[b] === h[b])) n++; return n; };
        const all = (na, nb) => Array.from({ length: nb ** na }, (_, c) => Array.from({ length: na }, (_, i) => Math.floor(c / nb ** i) % nb));
        // two-point test set: pairs of maps g ≠ h from {0, 1} into A with f∘g = f∘h, counted by trying them all
        const twoPoint = (f, na) => { let n = 0; for (let g = 0; g < na * na; g++) for (let h = 0; h < na * na; h++) if (g !== h && f[g % na] === f[h % na] && f[Math.floor(g / na)] === f[Math.floor(h / na)]) n++; return n; };
        T.step(); o.start = s.f.join() === '1,1,2' && s.lb === 2 && s.rb === 8 && bruteL(s.f, 3) === 2 && bruteR(s.f, 3) === 8 && !s.inj && !s.sur && s.pair.join() === '0,1' && s.missed.join() === '0' && ag.visible;
        o.counts_for_every_map = SIZES.every(([na, nb]) => all(na, nb).every(f => leftBad(f, nb) === bruteL(f, na) && rightBad(f, nb) === bruteR(f, nb)));
        o.left_law_is_one_to_one = SIZES.every(([na, nb]) => all(na, nb).every(f => (bruteL(f, na) === 0) === (new Set(f).size === na) && (twoPoint(f, na) === 0) === (bruteL(f, na) === 0)));
        o.right_law_is_onto = SIZES.every(([na, nb]) => all(na, nb).every(f => (bruteR(f, nb) === 0) === (new Set(f).size === nb) && (bruteR(f, nb, 3) === 0) === (bruteR(f, nb) === 0)));
        T.dragTo(hs[0], new V3(-9, 9, 9)); T.step(); o.rewired_to_a_bijection = s.f.join() === '0,1,2' && s.inj && s.sur && s.lb === 0 && s.rb === 0 && !ag.visible && s.missed.length === 0 && T.near(hs[0].p.x, -1) && T.near(hs[0].p.z, RISE(0)) && T.near(hs[0].p.y, YB);
        T.press(0); T.step(); o.two_into_three = s.na === 2 && s.nb === 3 && s.f.join() === '0,2' && s.inj && !s.sur && s.rb === 8 && !hs[2].mesh.visible && all(2, 3).every(f => rightBad(f, 3) > 0);
        T.dragTo(hs[1], new V3(-0.9, 0, 0)); T.step(); o.both_to_p = s.f.join() === '0,0' && s.lb === 2 && s.rb === 24 && bruteR(s.f, 3) === 24 && s.missed.join() === '1,2';
        T.press(0); T.step(); o.three_onto_two = s.na === 3 && s.nb === 2 && s.f.join() === '0,1,1' && !s.inj && s.sur && s.lb === 2 && s.rb === 0 && all(3, 2).every(f => leftBad(f, 2) > 0) && T.near(hs[2].p.x, 0.5);
        T.dragTo(hs[2], new V3(9, 0, 0)); T.step(); o.kept_between_the_ends = T.near(hs[2].p.x, 0.5) && s.f[2] === 1; T.press(0); T.step(); o.back_to_three_and_three = s.size === 0 && s.f.join() === '1,1,2';
        return o;
      },
    };
  },
};
