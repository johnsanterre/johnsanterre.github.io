// Groupoid cardinality: counting things together with their symmetries. The colourings of a necklace of n beads are
// the objects, and a turn of the necklace that takes one colouring to another is an arrow. A connected piece is one
// necklace in all its positions, and it counts for one over the number of turns that leave the necklace unchanged.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NS = [2, 3, 4, 5, 6], MAXO = 14, R = 0.26, WALL = 0.9, BEADS = [0x3d6fd9, 0xff5fa2];
// A colouring is a whole number whose binary digits are the beads; turn moves every bead one place round.
export const turn = (c, n) => ((c << 1) | (c >> (n - 1))) & ((1 << n) - 1);
// The necklaces of n beads in two colours: the smallest colouring of each, the colourings in its piece, and how many of the n turns fix it.
export function necklaces(n) { const out = [], seen = new Set(); for (let c = 0; c < 1 << n; c++) { if (seen.has(c)) continue; const piece = []; let fix = 0, d = c; for (let i = 0; i < n; i++) { if (!piece.includes(d)) piece.push(d); seen.add(d); d = turn(d, n); if (d === c) fix++; } out.push({ rep: c, piece, fix }); } return out; }
const gcd = (a, b) => (b ? gcd(b, a % b) : a), frac = (a, b) => { const g = gcd(a, b); return b === g ? String(a / g) : a / g + '/' + b / g; };
const slot = (j, out) => out.set((j % 5 - 2) * 0.82, WALL, 1.72 - 0.74 * Math.floor(j / 5)), spot = (i, m, out) => out.set((i - (m - 1) / 2) * 0.7, -0.7, -0.7);
export default {
  id: 'groupoid-cardinality', group: 'Groupoids', title: 'Groupoid cardinality', blurb: 'A necklace with s symmetries counts for 1/s.',
  create(k) {
    const s = { n: 4, list: [], sel: 3, card: 0, drawn: 0 }, v = new V3(), w = new V3(), m4 = new THREE.Matrix4(), col = new THREE.Color(); let seen = '';
    const beads = k.add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.062, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), (MAXO + 6) * 6)); beads.frustumCulled = false;
    const tag = () => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const tex = new THREE.CanvasTexture(c), sp = k.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }))); sp.scale.set(0.44, 0.22, 1);
      return { sp, write(t, colour) { const x = c.getContext('2d'); x.clearRect(0, 0, 128, 64); x.fillStyle = colour; x.font = '46px ' + SERIF; x.textAlign = 'center'; x.fillText(t, 64, 48); tex.needsUpdate = true; } }; };
    const tags = []; for (let j = 0; j < MAXO; j++) tags.push(tag());                         // the weight written inside each necklace on the wall
    const rail = k.rail(new V3(-1.2, -2, -1.75), new V3(1.2, -2, -1.75)), stop = h => Math.round(rail.t(h.p) * (NS.length - 1));
    const hs = k.handle(slot(3, new V3()).setY(WALL - 0.3), C.yellow, { radius: 0.2, constrain: p => { p.x = Math.max(-2, Math.min(2, p.x)); p.z = Math.max(-0.1, Math.min(2, p.z)); p.y = WALL - 0.3; return p; }, onRelease: h => slot(s.sel, h.p).setY(WALL - 0.3) });
    const hn = k.handle(rail.at(0.5), C.green, { constrain: rail.constrain, onRelease: h => h.p.copy(rail.at(stop(h) / (NS.length - 1))) });
    NS.forEach((n, i) => { k.label(String(n), '#9aa3b2', { size: 0.5, upright: true }).position.copy(rail.at(i / (NS.length - 1))).add(new V3(0, 0, -0.28)); }); k.label('beads', css(C.green), { size: 0.6, wide: 2, upright: true }).position.set(1.95, -2, -1.75);
    const link = k.dyn(2, C.yellow, 0.6), LEN = NS.map(n => necklaces(n).length), strings = k.dyn((MAXO + 6) * 48, 0xffffff, 0.3);   // the thread of each necklace
    let count = 0, ns = 0; const ring = (centre, c, n) => { for (let i = 0; i < 24; i++) for (const e of [i, i + 1]) strings.put(ns++, w.set(centre.x + R * Math.cos(e * Math.PI / 12), centre.y, centre.z + R * Math.sin(e * Math.PI / 12))); for (let i = 0; i < n; i++) { const a = Math.PI / 2 - 2 * Math.PI * i / n; m4.makeTranslation(centre.x + R * Math.cos(a), centre.y, centre.z + R * Math.sin(a)); beads.setMatrixAt(count, m4); beads.setColorAt(count++, col.setHex(BEADS[(c >> i) & 1])); } };
    function build() { s.list = necklaces(s.n); s.sel = Math.min(s.sel, s.list.length - 1); s.card = s.list.reduce((t, o) => t + 1 / o.fix, 0); count = ns = 0;
      tags.forEach((t, j) => { const o = s.list[j]; t.sp.visible = !!o; if (!o) return; ring(slot(j, v), o.rep, s.n); t.sp.position.copy(v); t.write(o.fix === 1 ? '1' : '1/' + o.fix, j === s.sel ? css(C.yellow) : '#e8eaee'); });
      const piece = s.list[s.sel].piece; piece.forEach((c, i) => ring(spot(i, piece.length, v), c, s.n)); s.drawn = count; strings.flush(ns); m4.makeScale(0, 0, 0); for (let i = count; i < beads.count; i++) beads.setMatrixAt(i, m4);
      beads.instanceMatrix.needsUpdate = true; beads.instanceColor.needsUpdate = true; k.dirty(); }
    return {
      hint: 'Put the yellow ball on a necklace on the wall to see all its positions. Slide the green ball to change n.',
      buttons: [],
      s, hs, hn, rail, slot,
      update() {
        s.n = NS[stop(hn)]; const len = LEN[stop(hn)]; let b = 0; for (let j = 1; j < len; j++) if (Math.hypot(slot(j, v).x - hs.p.x, v.z - hs.p.z) < Math.hypot(slot(b, v).x - hs.p.x, v.z - hs.p.z)) b = j; s.sel = b;
        if (seen !== s.n + ',' + s.sel) { seen = s.n + ',' + s.sel; build(); }
        link.put(0, slot(s.sel, v)); link.put(1, spot((s.list[s.sel].piece.length - 1) / 2, s.list[s.sel].piece.length, v).setZ(-0.4)); link.flush();
      },
      draw(x) {
        const o = s.list[s.sel], row = (label, text, y, col2 = '#e8eaee', px = 36, X = 580) => { x.font = px + 'px ' + SERIF; x.fillStyle = col2; x.fillText(label, 44, y); x.fillText(text, X, y); };
        row('Colourings of ' + s.n + ' beads', String(2 ** s.n), 148); row('Necklaces (connected pieces)', String(s.list.length), 196);
        row('Sum of the weights', frac(2 ** s.n, s.n) + (2 ** s.n % s.n ? '  ≈ ' + fmt(s.card) : ''), 254, css(C.green), 40, 440);
        row('Turns that fix the chosen necklace', String(o.fix), 318, css(C.yellow), 32); row('Colourings in its piece', String(o.piece.length), 364, css(C.yellow), 32); row('Its weight', frac(1, o.fix), 410, css(C.yellow), 32);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['An arrow is a turn, from a colouring to what it becomes.', 'A piece whose necklace is fixed by s of the ' + s.n + ' turns', 'holds ' + s.n + '/s colourings and counts for 1/s. So the total', 'is colourings ÷ turns = ' + 2 ** s.n + '/' + s.n + ', which is not the', 'number of necklaces unless every weight is 1.'].forEach((l, i) => x.fillText(l, 44, 464 + 37 * i));
      },
      reset() { hn.p.copy(rail.at(0.5)); slot(3, hs.p).setY(WALL - 0.3); k.dirty(); },
      test(T) {
        const o = {}, phi = d => { let c = 0; for (let i = 1; i <= d; i++) if (gcd(i, d) === 1) c++; return c; }, setN = i => { T.dragTo(hn, rail.at(i / 4).add(new V3(0.05, 0.4, 0.3))); T.step(); }, pick = rep => { const j = s.list.findIndex(q => q.rep === rep); T.dragTo(hs, slot(j, new V3()).add(new V3(0.1, 0.5, -0.1))); T.step(); return j; };
        // an independent count: the beads as a string of letters, turned by cutting and rejoining the string
        const fixes = (c, n) => { const str = c.toString(2).padStart(n, '0'); let f = 0; for (let i = 1; i <= n; i++) if (str.slice(i % n) + str.slice(0, i % n) === str) f++; return f; };
        let weights = true, burnside = true; const counts = [];
        for (const n of NS) { const L = necklaces(n); let total = 0, objects = 0, by = 0; for (const q of L) { total += 1 / q.fix; objects += q.piece.length; if (q.fix !== fixes(q.rep, n) || q.piece.length * q.fix !== n || q.piece.some(c => fixes(c, n) !== q.fix)) weights = false; }
          for (let d = 1; d <= n; d++) if (n % d === 0) by += phi(d) * 2 ** (n / d); counts.push(L.length); if (objects !== 2 ** n || !T.near(total, 2 ** n / n, 1e-12) || L.length !== by / n) burnside = false; }
        o.weights_match_a_direct_count = weights; o.total_is_colourings_over_turns = burnside && counts.join() === '3,4,6,8,14';
        T.step(); o.four_beads = s.n === 4 && s.list.length === 6 && T.near(s.card, 4) && s.list[s.sel].rep === 5 && s.list[s.sel].fix === 2 && s.list[s.sel].piece.length === 2 && s.drawn === (6 + 2) * 4;
        setN(4); const j = pick(21); o.six_beads = s.n === 6 && s.list.length === 14 && T.near(s.card, 32 / 3) && s.sel === j && s.list[j].fix === 3 && s.list[j].piece.join() === '21,42' && hs.p.distanceTo(slot(j, new V3()).setY(WALL - 0.3)) < 1e-9 && s.drawn === 16 * 6;
        pick(9); o.three_positions = s.list[s.sel].fix === 2 && s.list[s.sel].piece.length === 3 && fixes(9, 6) === 2; pick(0); o.one_colour_has_every_symmetry = s.list[s.sel].fix === 6 && s.list[s.sel].piece.length === 1;
        setN(3); o.five_beads_prime = s.n === 5 && s.list.length === 8 && T.near(s.card, 6.4) && s.list.filter(q => q.fix === 1).length === 6 && hn.p.distanceTo(rail.at(0.75)) < 1e-9;
        setN(0); o.two_beads = s.n === 2 && s.list.length === 3 && T.near(s.card, 2) && s.list.map(q => q.fix).join() === '2,1,2';
        return o;
      },
    };
  },
};
