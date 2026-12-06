// A natural transformation. Two functors draw the same diagram A -> B -> C twice: F with six-point rings (the whole
// numbers mod 6) and G with three-point rings (mod 3). A family of maps alpha joins the two pictures, and it is natural
// when every square commutes. The viewer walks one element both ways round a square and can change alpha at B.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, mod = (a, n) => ((a % n) + n) % n, SIX = [0, 1, 2, 3, 4, 5], RF = 0.42, RG = 0.3, CX = [-1.4, 0, 1.4], YF = 0.4, ZF = 1.45, YG = -0.4, ZG = 0.15;
// F sends f to "add 1" and g to "double" on the six-point ring; G sends them to the same rules on the three-point ring.
export const Ff = x => mod(x + 1, 6), Fg = x => mod(2 * x, 6), Gf = y => mod(y + 1, 3), Gg = y => mod(2 * y, 3);
// The component of alpha at A and at C is the remainder mod 3. At B the viewer chooses among these four maps.
export const ALPHAS = [{ name: 'x mod 3', m: x => mod(x, 3) }, { name: '−x mod 3', m: x => mod(-x, 3) }, { name: 'x + 1 mod 3', m: x => mod(x + 1, 3) }, { name: '0', m: () => 0 }];
const SQ = [{ name: 'f', src: 0, dst: 1, top: [Ff], bot: [Gf] }, { name: 'g', src: 1, dst: 2, top: [Fg], bot: [Gg] }, { name: 'g ∘ f', src: 0, dst: 2, top: [Ff, Fg], bot: [Gf, Gg] }];
const comp = (i, b) => (i === 1 ? ALPHAS[b].m : ALPHAS[0].m);
// Both routes round square q from the element x: across the F picture and then down, or down and then across the G picture.
export function walk(q, x, b) { const S = SQ[q], top = [x], bot = [comp(S.src, b)(x)]; S.top.forEach((m, n) => { top.push(m(top[n])); bot.push(S.bot[n](bot[n])); }); return { top, bot, over: comp(S.dst, b)(top[top.length - 1]), under: bot[bot.length - 1] }; }
// On how many of the six starting elements each of the three squares commutes.
export const agree = b => SQ.map((S, q) => SIX.filter(x => { const w = walk(q, x, b); return w.over === w.under; }).length);
const pF = (i, j, out) => out.set(CX[i] + RF * Math.cos(Math.PI / 2 + j * Math.PI / 3), YF, ZF + RF * Math.sin(Math.PI / 2 + j * Math.PI / 3));
const pG = (i, j, out) => out.set(CX[i] + RG * Math.cos(Math.PI / 2 + j * 2 * Math.PI / 3), YG, ZG + RG * Math.sin(Math.PI / 2 + j * 2 * Math.PI / 3));
export default {
  id: 'natural-transformation', group: 'Category theory', title: 'Natural transformation', blurb: 'Two pictures of one diagram, joined square by square.',
  create(k) {
    const s = { x: 1, b: 0, q: 0, w: walk(0, 1, 0), n: agree(0) }, v = new V3(), u = new V3(), circ = [];
    const ring = (cx, y, z, r) => { for (let t = 0; t < 36; t++) { const a = t * Math.PI / 18, b = a + Math.PI / 18; circ.push(cx + r * Math.cos(a), y, z + r * Math.sin(a), cx + r * Math.cos(b), y, z + r * Math.sin(b)); } };
    // one picture of each numeral, shared by every ring that shows it
    const dig = SIX.map(j => k.label(String(j), '#e8eaee', { size: 0.42, upright: true })), used = [], num = (j, p) => { const l = used[j] ? k.add(dig[j].clone()) : dig[j]; used[j] = 1; l.position.copy(p); };
    const thin = { shaft: 0.018, head: 0.15, headR: 0.055 }, link = (a, b, col) => { const ar = k.arrow(col, thin); ar.set(a, b); return ar; }, al = k.label('α', '#e8eaee', { size: 0.6 }); let aB;
    CX.forEach((cx, i) => {
      ring(cx, YF, ZF, RF); ring(cx, YG, ZG, RG);
      SIX.forEach(j => { k.ball(j ? C.grey : C.white, 0.045).position.copy(pF(i, j, v)); num(j, v.set(v.x + (cx - v.x) * 0.36, YF, v.z + (ZF - v.z) * 0.36)); });
      [0, 1, 2].forEach(j => { k.ball(j ? C.grey : C.white, 0.045).position.copy(pG(i, j, v)); num(j, v.set(v.x - (cx - v.x) * 0.5, YG, v.z - (ZG - v.z) * 0.5)); });
      k.label('ABC'[i], '#e8eaee', { size: 0.8 }).position.set(cx, YF, ZF + RF + 0.3);
      const a = link(new V3(cx, YF - 0.1, ZF - RF - 0.1), new V3(cx, YG + 0.1, ZG + RG + 0.22), i === 1 ? C.white : C.grey); if (i === 1) aB = a;
      (i ? k.add(al.clone()) : al).position.set(cx + 0.2, 0, (ZF - RF + ZG + RG) / 2 + 0.05);
      if (i < 2) { link(new V3(cx + RF + 0.08, YF, ZF), new V3(CX[i + 1] - RF - 0.08, YF, ZF), C.grey); link(new V3(cx + RG + 0.14, YG, ZG), new V3(CX[i + 1] - RG - 0.14, YG, ZG), C.grey);
        k.label('F ' + 'fg'[i], '#9aa3b2', { size: 0.5 }).position.set(cx + 0.7, YF, ZF + 0.2); k.label('G ' + 'fg'[i], '#9aa3b2', { size: 0.5 }).position.set(cx + 0.7, YG, ZG + 0.2); }
    });
    k.add(k.segs(circ, 0x9aa3b2, 0.5)); k.label('F', '#e8eaee', { size: 0.9 }).position.set(-2.15, YF, ZF); k.label('G', '#e8eaee', { size: 0.9 }).position.set(-2.05, YG, ZG);
    const onRing = p => { const cx = CX[SQ[s.q].src], a = Math.atan2(p.z - ZF, p.x - cx); return p.set(cx + RF * Math.cos(a), YF, ZF + RF * Math.sin(a)); };
    const elem = p => mod(Math.round((Math.atan2(p.z - ZF, p.x - CX[SQ[s.q].src]) - Math.PI / 2) / (Math.PI / 3)), 6);
    const hx = k.handle(pF(0, 1, new V3()), C.yellow, { radius: 0.1, constrain: onRing, onRelease: h => pF(SQ[s.q].src, elem(h.p), h.p) });
    const rb = k.rail(new V3(-1.5, -1.3, -0.6), new V3(1.5, -1.3, -0.6)), hb = k.handle(rb.at(0), C.white, { radius: 0.11, constrain: rb.constrain, onRelease: h => h.p.copy(rb.at(Math.round(rb.t(h.p) * 3) / 3)) });
    ALPHAS.forEach((a, i) => { k.label(a.name, '#e8eaee', { size: 0.56, wide: 3, px: 70, upright: true }).position.copy(rb.at(i / 3)).add(v.set(0, 0, -0.34)); k.ball(C.grey, 0.03).position.copy(rb.at(i / 3)); });
    k.label('α at B sends x to', '#9aa3b2', { size: 0.56, wide: 4, px: 70, upright: true }).position.set(0, -1.3, -0.22);
    const pink = k.dyn(4, C.pink, 0.9, true), blue = k.dyn(4, C.blue, 0.9, true), pm = [k.ball(C.pink, 0.07), k.ball(C.pink, 0.07)], bm = [k.ball(C.blue, 0.07), k.ball(C.blue, 0.07)], pe = k.ball(C.pink, 0.1), be = k.ball(C.blue, 0.065);
    const setSq = q => { s.q = q; pF(SQ[q].src, s.x, hx.p); k.dirty(); };
    return {
      hint: 'Grab the yellow ball to choose a starting element. Slide the white ball to change α at B.',
      buttons: [{ label: () => 'Square of ' + SQ[(s.q + 1) % 3].name, act: () => setSq((s.q + 1) % 3) }],
      s, hx, hb, rb,
      update() {
        const S = SQ[s.q], x0 = elem(hx.p), b = Math.round(rb.t(hb.p) * 3); if (x0 !== s.x || b !== s.b) k.dirty(); s.x = x0; s.b = b; s.n = agree(b);
        const w = s.w = walk(s.q, x0, b), L = w.top.length; aB.mat.color.setHex(b ? C.red : C.white); aB.mat.emissive.setHex(b ? C.red : C.white);
        pink.put(0, hx.p); blue.put(0, hx.p);
        for (let n = 1; n < 3; n++) { pm[n - 1].visible = n < L; if (n < L) { pink.put(n, pF(S.src + n, w.top[n], pm[n - 1].position)); } bm[n - 1].visible = n < L; if (n < L) blue.put(n, pG(S.src + n - 1, w.bot[n - 1], bm[n - 1].position)); }
        pink.put(L, pG(S.dst, w.over, pe.position)); blue.put(L, pG(S.dst, w.under, u)); be.position.copy(u).add(v.set(0, -0.14, 0)); pink.flush(L + 1); blue.flush(L + 1);
      },
      draw(x) {
        const ok = s.n.every(c => c === 6), w = s.w, here = w.over === w.under;
        x.font = '46px ' + SERIF; x.fillStyle = ok ? css(C.green) : css(C.red); x.fillText(ok ? 'α is natural' : 'α is not natural', 44, 156);
        x.font = '30px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText('The square of ' + SQ[s.q].name + ', starting from ' + s.x + ':', 44, 214);
        const row = (label, text, y, col) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 390, y); };
        row('Across, then down', w.top.join(' → ') + ' → ' + w.over, 268, css(C.pink)); row('Down, then across', s.x + ' → ' + w.bot.join(' → '), 320, css(C.blue));
        x.font = '28px ' + SANS; x.fillStyle = here ? css(C.green) : css(C.red); x.fillText(here ? 'Both routes end on ' + w.over + '.' : 'The routes end on ' + w.over + ' and ' + w.under + '.', 44, 366);
        x.fillStyle = '#e8eaee'; x.fillText('Starting elements on which each square commutes:', 44, 422);
        x.font = '34px ' + SERIF; SQ.forEach((S, q) => { x.fillStyle = s.n[q] === 6 ? css(C.green) : css(C.red); x.fillText(S.name + ':  ' + s.n[q] + ' of 6', 44 + 230 * q, 468); });
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (ok ? ['F draws the diagram with rings of six and G with rings', 'of three. α takes the remainder mod 3, and the two', 'routes round every square agree for every start.']
          : ['The squares of f and g pass through B, so the new α', 'at B breaks them. The square of g ∘ f never meets B', 'and still commutes. Natural means every square.']).forEach((l, i) => x.fillText(l, 44, 524 + 38 * i));
      },
      reset() { s.x = 1; hb.p.copy(rb.at(0)); setSq(0); },
      test(T) {
        const o = {}, m3 = a => ((a % 3) + 3) % 3; T.step(); o.starts_natural = s.b === 0 && s.x === 1 && s.n.join() === '6,6,6' && s.w.over === 2 && s.w.under === 2 && pe.position.distanceTo(pG(1, 2, new V3())) < 1e-9;
        // every map from the six-point ring to the three-point ring, tried as alpha at B: the two squares through B each allow exactly one
        let fOnly = 0, gOnly = 0, same = true; for (let c = 0; c < 729; c++) { const a = SIX.map(i => Math.floor(c / 3 ** i) % 3), fOK = SIX.every(x => a[(x + 1) % 6] === (x % 3 + 1) % 3), gOK = SIX.every(x => ((2 * x) % 6) % 3 === (2 * a[x]) % 3); fOnly += fOK; gOnly += gOK; if (fOK || gOK) same = same && a.every((y, i) => y === i % 3); }
        o.one_natural_map_of_729 = fOnly === 1 && gOnly === 1 && same;
        const count = m => [SIX.filter(x => m(x + 1) === m3(x + 1)).length, SIX.filter(x => m3(2 * x) === m3(2 * m(x))).length, SIX.filter(x => m3(2 * (x + 1)) === m3(2 * (x % 3 + 1))).length];
        const direct = [x => m3(x), x => m3(-x), x => m3(x + 1), () => 0]; o.counts_match_direct_sums = direct.every((m, b) => agree(b).join() === count(m).join()) && count(direct[1]).join() === '2,2,6';
        T.dragTo(hb, rb.at(0.36)); T.step(); o.broken_at_B = s.b === 1 && T.near(hb.p.x, -0.5) && s.n.join() === '2,2,6' && s.w.over === m3(-2) && s.w.under === 2;
        o.outer_square_never_breaks = ALPHAS.every((a, b) => agree(b)[2] === 6 && (b === 0) === (agree(b)[0] === 6));
        T.dragTo(hx, new V3(-1.4, 1, 9)); T.step(); o.stays_on_ring_and_snaps = s.x === 0 && hx.p.distanceTo(pF(0, 0, new V3())) < 1e-9;
        T.press(0); T.step(); o.square_of_g = s.q === 1 && Math.abs(hx.p.x) < RF + 1e-9 && s.w.top.join() === '0,0' && s.w.over === 0 && s.w.bot.join() === '0,0';
        T.dragTo(hx, pF(1, 4, new V3())); T.step(); o.g_from_4 = s.x === 4 && s.w.top[1] === 2 && s.w.over === 2 && s.w.bot.join() === '2,1' && s.w.over !== s.w.under;
        T.press(0); T.step(); o.composite_square = s.q === 2 && s.w.top.join() === [4, 5, 4].join() && s.w.over === 1 && s.w.under === 1 && s.w.bot.join() === '1,2,1' && Math.abs(hx.p.x - CX[0]) < RF + 1e-9;
        return o;
      },
    };
  },
};
