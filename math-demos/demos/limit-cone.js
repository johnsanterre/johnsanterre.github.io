// Cones and limits in a small order: eight whole numbers, with an arrow from x to y when x divides y. A cone over a
// and b is a number with arrows to both. The limit is the cone that every cone reaches, by an arrow that is unique
// because an order has at most one arrow between two things. Without 6 in the order, 12 and 18 have cones but no limit.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, ALL = [1, 2, 3, 5, 6, 12, 15, 18, 180];
const POS = { 1: [0, 0, 0.1], 2: [-1.25, -0.5, 0.7], 3: [0, 0.5, 0.7], 5: [1.35, -0.3, 0.7], 6: [-0.62, 0, 1.08], 12: [-1.45, 0.4, 1.5], 18: [-0.1, -0.7, 1.5], 15: [1.15, 0.5, 1.5], 180: [0, 0, 2.0] };
export const elements = six => ALL.filter(n => six || n !== 6);
export const cones = (els, a, b) => els.filter(c => a % c === 0 && b % c === 0);
// The limit of a and b: the cone that every cone divides. An order allows at most one, and it may allow none.
export const limit = (els, a, b) => { const cs = cones(els, a, b), top = cs.filter(l => cs.every(c => l % c === 0)); return top.length ? top[0] : null; };
// The cones that no other cone sits above: when there is no limit there are several of these.
export const highest = (els, a, b) => { const cs = cones(els, a, b); return cs.filter(c => !cs.some(d => d !== c && d % c === 0)); };
export default {
  id: 'limit-cone', group: 'Category theory', title: 'Cones and limits', blurb: 'One cone that every other cone reaches.',
  create(k) {
    const s = { six: false, done: null, a: 12, b: 15, c: 1, cones: [], L: null, high: [], isCone: true }, P = {}, v = new V3(), node = {}, thin = { shaft: 0.028, head: 0.2, headR: 0.08 };
    for (const n of ALL) { P[n] = new V3(...POS[n]); node[n] = { ball: k.ball(C.grey, 0.06), name: k.label(String(n), '#e8eaee', { size: 0.6, upright: true }), ring: k.ball(C.white, 0.13) }; node[n].ball.position.copy(P[n]); node[n].name.position.copy(P[n]).add(v.set(0.3, 0, 0.2)); node[n].ring.position.copy(P[n]); Object.assign(node[n].ring.material, { transparent: true, opacity: 0.35, depthWrite: false }); }
    const els = () => elements(s.six), nearest = p => els().reduce((best, n) => (P[n].distanceTo(p) < P[best].distanceTo(p) ? n : best)), free = p => { p.x = Math.max(-2, Math.min(2, p.x)); p.y = Math.max(-2, Math.min(2, p.y)); p.z = Math.max(-0.2, Math.min(2.2, p.z)); return p; }, snap = h => h.p.copy(P[nearest(h.p)]);
    const hc = k.handle(P[1], C.yellow, { radius: 0.15, constrain: free, onRelease: snap }), ha = k.handle(P[12], C.blue, { radius: 0.17, constrain: free, onRelease: snap }), hb = k.handle(P[15], C.green, { radius: 0.17, constrain: free, onRelease: snap });
    const edges = k.dyn(40, 0x9aa3b2, 0.5), legs = [k.arrow(C.yellow, thin), k.arrow(C.yellow, thin)], lim = [k.arrow(C.pink, thin), k.arrow(C.pink, thin)], med = k.arrow(C.white, { shaft: 0.04, head: 0.22, headR: 0.1 }), halo = k.ball(C.pink, 0.2), gone = k.dyn(4, C.red, 0.9);
    Object.assign(halo.material, { transparent: true, opacity: 0.45, depthWrite: false });
    // the lines of the picture: x is joined to y when x divides y and nothing in the order sits strictly between them
    function build() { const E = els(); let n = 0; for (const x of E) for (const y of E) if (x !== y && y % x === 0 && !E.some(z => z !== x && z !== y && z % x === 0 && y % z === 0)) { edges.put(n++, P[x]); edges.put(n++, P[y]); } edges.flush(n);
      node[6].ball.visible = node[6].name.visible = s.six; for (const h of [hc, ha, hb]) if (!s.six && h.p.distanceTo(P[6]) < 0.01) h.p.copy(P[3]); k.dirty(); }
    build();
    return {
      hint: 'Set the blue and green balls on two numbers, and the yellow ball on the top of a cone over them.',
      buttons: [{ label: () => (s.six ? 'Take 6 out' : 'Put 6 in'), act: () => { s.six = !s.six; build(); } }],
      s, ha, hb, hc, P,
      update() {
        const a = nearest(ha.p), b = nearest(hb.p), c = nearest(hc.p); if (a === s.a && b === s.b && c === s.c && s.done === s.six) return;
        const E = els(); s.a = a; s.b = b; s.c = c; s.done = s.six; s.cones = cones(E, a, b); s.L = limit(E, a, b); s.high = highest(E, a, b); s.isCone = a % c === 0 && b % c === 0; k.dirty();
        for (const n of ALL) { node[n].ring.visible = s.cones.includes(n) && (s.six || n !== 6); node[n].ring.material.color.setHex(s.L === null && s.high.includes(n) ? C.red : C.white); }
        // the viewer's cone: a yellow leg where c divides, a red line where it does not
        let m = 0; [a, b].forEach((t, i) => { const ok = t % c === 0; legs[i].visible = ok; legs[i].set(P[c], P[t]); if (!ok) { gone.put(m++, P[c]); gone.put(m++, P[t]); } }); gone.flush(m);
        halo.visible = s.L !== null; lim[0].visible = lim[1].visible = s.L !== null && s.L !== c; const L = s.L === null ? c : s.L; halo.position.copy(P[L]); lim[0].set(P[L], P[a]); lim[1].set(P[L], P[b]);
        med.visible = s.isCone && s.L !== null && s.L !== c; med.set(P[c], P[L]);
      },
      draw(x) {
        const row = (l, r, y, col) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(l, 44, y); x.fillText(r, 470, y); }, bad = s.a % s.c ? s.a : s.b;
        row('a', String(s.a), 150, css(C.blue)); row('b', String(s.b), 200, css(C.green)); row('Top of your cone', String(s.c), 250, css(C.yellow)); row('Tops of all cones', s.cones.join(', '), 312, '#e8eaee'); row('The limit of a and b', s.L === null ? 'none' : String(s.L), 362, css(C.pink));
        x.font = '30px ' + SANS; x.fillStyle = !s.isCone ? css(C.red) : s.L === null ? css(C.yellow) : css(C.green);
        x.fillText(!s.isCone ? s.c + ' does not divide ' + bad + ': not the top of a cone.' : s.L === null ? 'Your cone has no universal cone to reach.' : s.c === s.L ? 'Your cone is the universal one.' : 'Your cone reaches the limit by the one arrow ' + s.c + ' → ' + s.L + '.', 44, 420);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.L === null ? ['The cones ' + s.high.join(' and ') + ' are both as high as cones go, and', 'neither divides the other. No cone is reached by every', 'cone, so a and b have no limit in this order.', 'Put 6 in, and they do.']
          : ['An arrow x → y means x divides y. A cone over a and b', 'is a number with an arrow to each. The limit is the', 'cone that every cone has an arrow to, and in an order', 'such an arrow is the only one: the white arrow.']).forEach((l, i) => x.fillText(l, 44, 478 + 38 * i));
      },
      reset() { s.six = false; hc.p.copy(P[1]); ha.p.copy(P[12]); hb.p.copy(P[15]); build(); },
      test(T) {
        const o = {}, put = (h, n) => { T.dragTo(h, P[n].clone().add(new V3(0.1, -0.08, 0.06))); T.step(); }, gcd = (a, b) => (b ? gcd(b, a % b) : a);
        // the universal property tried directly: l is a cone, and every cone has exactly one arrow to l (arrows counted as divisibility pairs)
        const universal = (E, a, b) => E.filter(l => a % l === 0 && b % l === 0 && E.every(c => !(a % c === 0 && b % c === 0) || E.filter(t => t === l && t % c === 0).length === 1));
        const agree = six => { const E = elements(six); return E.every(a => E.every(b => { const u = universal(E, a, b), l = limit(E, a, b); return u.length <= 1 && (u.length ? u[0] === l : l === null) && (l === null || E.includes(gcd(a, b)) === (l === gcd(a, b))); })); };
        o.limit_is_the_universal_cone = agree(false) && agree(true);
        const none = six => { const E = elements(six), out = []; for (const a of E) for (const b of E) if (a < b && limit(E, a, b) === null) out.push(a + '&' + b); return out.join(); };
        o.only_12_and_18_lack_a_limit = none(false) === '12&18' && none(true) === '' && elements(true).every(a => elements(true).every(b => limit(elements(true), a, b) === gcd(a, b)));
        T.step(); o.start = s.a === 12 && s.b === 15 && s.c === 1 && s.L === 3 && s.cones.join() === '1,3' && s.isCone && med.visible && halo.position.distanceTo(P[3]) < 1e-9;
        put(hc, 2); o.not_a_cone = s.c === 2 && !s.isCone && !med.visible && legs[0].visible && !legs[1].visible && hc.p.distanceTo(P[2]) < 1e-9;
        put(hb, 18); o.cones_without_a_limit = s.b === 18 && s.L === null && s.cones.join() === '1,2,3' && s.high.join() === '2,3' && s.isCone && !med.visible && !halo.visible;
        T.press(0); T.step(); o.six_is_the_limit = s.six && s.L === 6 && s.cones.join() === '1,2,3,6' && med.visible && T.near(med.head.position.distanceTo(P[6]), 0.22, 0.01);
        put(hc, 6); o.your_cone_is_the_limit = s.c === 6 && s.isCone && !med.visible && halo.visible; T.press(0); T.step(); o.taking_6_out_moves_the_ball = !s.six && s.c === 3 && s.L === null && hc.p.distanceTo(P[3]) < 1e-9;
        put(ha, 180); put(hb, 180); o.same_object_twice = s.a === 180 && s.b === 180 && s.L === 180 && s.cones.length === 8 && s.isCone && med.visible;
        T.dragTo(hc, new V3(9, 9, 9)); T.step(); o.kept_in_the_box = s.c === 15 && hc.p.distanceTo(P[15]) < 1e-9;
        return o;
      },
    };
  },
};
