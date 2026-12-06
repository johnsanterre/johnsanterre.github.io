// Two base points. A circle is covered by two arcs, U and V, whose overlap is in two separate pieces, with a base
// point a in one piece and b in the other. Inside U every path from a to b bends into one path u, and inside V into
// one path v. Glued along the overlap, u and v generate freely, and the loops at a are the powers of v then u backwards.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, RAD = 1.35, GAP = 0.1, TWO = 2 * Math.PI, MAXT = 3, NP = 240, DEPTH = -0.14, OVER = 20 * Math.PI / 180;
export const wrap = a => a - TWO * Math.round(a / TWO);
// Letters: 1 is u (a to b through U), 2 is v (a to b through V), and a minus sign is the same path backwards.
// The path that starts at a and turns through phi, cut at the base points it has passed: anticlockwise it reads v, u⁻¹, v, u⁻¹, ...
export const wordOf = phi => { const m = Math.trunc(phi / Math.PI + Math.sign(phi) * 1e-9); return Array.from({ length: Math.abs(m) }, (_, j) => (phi > 0 ? (j % 2 ? -1 : 2) : (j % 2 ? -2 : 1))); };
export const reduce = w => { const out = []; for (const l of w) { if (out.length && out[out.length - 1] === -l) out.pop(); else out.push(l); } return out; };
const at = (phi, out, r = RAD, y = DEPTH) => out.set(r * Math.sin(phi), y, -r * Math.cos(phi)), LETTER = l => (Math.abs(l) === 1 ? 'u' : 'v') + (l < 0 ? '⁻¹' : '');
export default {
  id: 'van-kampen', group: 'Groupoids', title: 'Two base points', blurb: 'Two arcs with no loops glue to a circle with loops.',
  create(k) {
    const s = { phi: 0, word: [], at: 'a', n: 0, loop: true, go: 0 }, v = new V3(); let raw = 0;
    const arc = (r, from, col) => k.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 8, 72, Math.PI + 2 * OVER).rotateZ(from).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: 0.75 })));
    arc(RAD + GAP, Math.PI / 2 - OVER, C.blue); arc(RAD - GAP, -Math.PI / 2 - OVER, C.pink);          // U is the left arc, V the right one; a is at the foot
    k.label('U', css(C.blue), { size: 0.9, upright: true }).position.set(-RAD - 0.5, 0, 0.1); k.label('V', css(C.pink), { size: 0.9, upright: true }).position.set(RAD + 0.35, 0, 0.1);
    [['a', -1], ['b', 1]].forEach(([n, sz]) => { k.ball(C.white, 0.09).position.set(0, 0, sz * RAD); k.label(n, '#e8eaee', { size: 0.9 }).position.set(0.32, 0, sz * (RAD + 0.32)); });
    [[C.blue, 'u', -0.6], [C.pink, 'v', 0.6]].forEach(([col, n, x]) => { k.arrow(col, { shaft: 0.025, head: 0.22, headR: 0.08, opacity: 0.8 }).set(new V3(x, 0, -0.6), new V3(x, 0, 0.6)); k.label(n, css(col), { size: 0.75 }).position.set(x * 0.45, 0, 0.1); });
    // the ball remembers how far round it has been carried from a, and stops three turns out either way
    const onCircle = p => { raw += wrap(Math.atan2(p.x, -p.z) - raw); s.phi = Math.max(-MAXT * TWO, Math.min(MAXT * TWO, raw)); return at(s.phi, p); };
    const hb = k.handle(at(0, new V3()), C.yellow, { radius: 0.15, constrain: onCircle, onRelease: () => { const near = Math.PI * Math.round(s.phi / Math.PI); if (Math.abs(s.phi - near) < 0.16) s.phi = near; } });
    const trail = k.dyn(NP + 1, C.yellow, 1, true);
    return {
      hint: 'Carry the yellow ball round the circle from a. At a or b, the piece just travelled joins the word.',
      buttons: [{ label: () => 'Once round', act: () => { s.go = Math.max(0, Math.min(TWO, MAXT * TWO - s.phi)); } }, { label: () => 'Start again', act: () => { s.phi = 0; s.go = 0; } }],
      s, hb, at,
      update(dt) {
        if (hb.held) s.go = 0; else { const step = Math.min(s.go, dt * TWO / 1.2); s.phi += step; s.go -= step; raw = s.phi; at(s.phi, hb.p); }
        s.word = wordOf(s.phi); const half = s.phi / Math.PI, onBase = Math.abs(half - Math.round(half)) < 1e-9; s.at = !onBase ? '' : Math.round(half) % 2 ? 'b' : 'a'; s.loop = s.at === 'a'; s.n = Math.round(s.phi / TWO);
        for (let i = 0; i <= NP; i++) { const th = s.phi * i / NP; trail.put(i, at(th, v, RAD, DEPTH - 0.12 * Math.abs(s.phi - th) / TWO)); } trail.flush(); k.dirty();
      },
      draw(x) {
        let X = 44; x.font = '44px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Path  =', X, 156); X += 170;
        if (!s.word.length) x.fillText('stay at a', X, 156); for (const l of s.word) { x.fillStyle = css(Math.abs(l) === 1 ? C.blue : C.pink); x.fillText(LETTER(l), X, 156); X += x.measureText(LETTER(l)).width + 16; }
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 440, y); }, turns = s.phi / TWO, k2 = Math.abs(s.n);
        row('The path ends at', s.at ? s.at + (s.loop ? '  (a loop at a)' : '') : 'neither a nor b yet', 216); row('Turns round the circle', Math.abs(turns - Math.round(turns)) < 1e-9 ? fmt(turns, 0) : fmt(turns), 264, css(C.yellow));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Inside U every path from a to b bends into the one', 'path u, and inside V into v: neither arc has a loop of', 'its own. A path on the circle is cut at a and b into', 'such pieces, so it is a word in u and v, and only a', 'step followed at once by its own reverse cancels.'].forEach((l, i) => x.fillText(l, 44, 326 + 37 * i));
        x.fillStyle = s.loop && s.n ? css(C.green) : '#e8eaee';
        (s.loop && s.n ? ['A loop at a: ' + (s.n > 0 ? 'v then u backwards' : 'u then v backwards') + ', ' + k2 + (k2 === 1 ? ' time.' : ' times.'), 'Every loop at a is such a power, one for each whole', 'number: the gluing made loops that neither arc had.']
          : ['One base point would not do for this: the overlap of', 'U and V is in two pieces, and it takes a base point', 'in each piece to glue the arcs. Here they are a and b.']).forEach((l, i) => x.fillText(l, 44, 524 + 37 * i));
      },
      reset() { s.phi = 0; s.go = 0; raw = 0; at(0, hb.p); k.dirty(); },
      test(T) {
        const o = {}, carry = list => { for (const q of list) T.dragTo(hb, at(q * Math.PI / 4, new V3()).add(new V3(0, 0.5, 0))); T.step(); }, name = w => w.map(LETTER).join(' ');
        // an independent walk: follow a route in small steps, and every time a base point is passed write down which arc was just crossed and which way
        const P = Math.PI, walk = route => { const w = []; let th = 0, last = 0; for (const goal of route) { const steps = Math.ceil(Math.abs(goal - th) / 0.01), d = (goal - th) / steps;
          for (let i = 1; i <= steps; i++) { const next = i === steps ? goal : th + d, b = d > 0 ? Math.floor(next / P + 1e-9) : Math.ceil(next / P - 1e-9), passed = d > 0 ? th / P < b - 1e-9 : th / P > b + 1e-9;
            if (passed && b !== last) w.push((-Math.sin((b + last) * P / 2) > 0 ? 1 : 2) * (last % 2 === 0 ? 1 : -1)); if (passed) last = b; th = next; } } return reduce(w); };
        const routes = [[P], [2 * P], [-P], [-2 * P], [3 * P], [1.5 * P, 0.4 * P, 2 * P], [P, 0, -P, 0, 2 * P, P, 3 * P], [-3 * P, P, -2 * P], [2.6 * P, -0.3 * P]];
        o.pulled_tight_is_free_cancelling = routes.every(r => { const end = r[r.length - 1], w = walk(r); return w.join() === wordOf(end).join(); }) && name(wordOf(2 * P)) === 'v u⁻¹' && name(wordOf(-2 * P)) === 'u v⁻¹';
        // u and v as whole-number matrices that generate a free group: a loop that winds n times is the nth power of v u⁻¹, and different n give different matrices
        const mm = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3]], mi = m => [m[3], -m[1], -m[2], m[0]], GEN = [null, [1, 2, 0, 1], [1, 0, 2, 1]], mat = w => w.reduce((m, l) => mm(m, l > 0 ? GEN[l] : mi(GEN[-l])), [1, 0, 0, 1]);
        const loopM = mm(GEN[2], mi(GEN[1])), pow = n => { let m = [1, 0, 0, 1]; for (let i = 0; i < Math.abs(n); i++) m = mm(m, n > 0 ? loopM : mi(loopM)); return m; }, ns = [-3, -2, -1, 0, 1, 2, 3];
        o.loops_are_powers = ns.every(n => mat(wordOf(n * TWO)).join() === pow(n).join()) && new Set(ns.map(n => pow(n).join())).size === 7;
        // every word with no cancelling left that starts and ends at a, up to six letters: there must be exactly one for each n from −3 to 3
        let grow = [[]], loops = [[]]; for (let len = 1; len <= 6; len++) { const next = []; for (const w of grow) for (const l of (w.length % 2 ? [-1, -2] : [1, 2])) if (!w.length || w[w.length - 1] !== -l) next.push(w.concat(l)); grow = next; if (len % 2 === 0) loops = loops.concat(next); }
        o.only_the_powers_are_loops = loops.length === 7 && loops.every(w => ns.some(n => wordOf(n * TWO).join() === w.join())) && new Set(loops.map(w => mat(w).join())).size === 7;
        T.step(); o.starts_at_a = s.phi === 0 && s.at === 'a' && s.word.length === 0 && s.n === 0;
        carry([1, 2, 3, 4]); const half = s.at === 'b' && name(s.word) === 'v' && !s.loop && T.near(hb.p.z, RAD) && T.near(hb.p.y, DEPTH); carry([5, 6, 7, 8]); o.once_round_is_v_then_u_backwards = half && s.loop && s.n === 1 && name(s.word) === 'v u⁻¹' && s.phi === TWO;
        carry([7, 6]); o.between_base_points = s.at === '' && name(s.word) === 'v' && T.near(s.phi, 1.5 * P); carry([5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6, -7, -8]); o.the_other_way = s.loop && s.n === -1 && name(s.word) === 'u v⁻¹';
        T.press(1); T.press(0); T.step(30); const part = s.phi > 0.5 && s.phi < TWO - 0.5 && s.at !== 'a'; T.step(50); const once = part && s.n === 1 && s.loop && s.go === 0; carry([9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28]);
        o.stops_three_turns_out = once && T.near(s.phi, MAXT * TWO) && s.word.length === 6 && T.near(Math.hypot(hb.p.x, hb.p.z), RAD);
        return o;
      },
    };
  },
};
