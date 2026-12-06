// A shuffle of six objects, drawn as one arrow out of every place. Following the arrows always leads back, so
// the shuffle falls apart into cycles, each lifted to a level of its own. Applying it again and again brings
// every object home together for the first time after the least common multiple of the cycle lengths.
import { THREE, C, css, rng, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 6, RAD = 1.45, COL = [C.blue, C.pink, C.green, C.red, C.teal, C.white], START = [2, 5, 4, 3, 0, 1], IDS = [0, 1, 2, 3, 4, 5];
export const gcd = (a, b) => b ? gcd(b, a % b) : a, lcm = (a, b) => a / gcd(a, b) * b;
// The cycles of a shuffle: start at the lowest place not yet used and follow the arrows until they come back.
export function cyclesOf(sg) { const seen = [], out = []; for (let i = 0; i < sg.length; i++) if (!seen[i]) { const c = []; for (let j = i; !seen[j]; j = sg[j]) { seen[j] = true; c.push(j); } out.push(c); } return out; }
export const orderOf = sg => cyclesOf(sg).reduce((m, c) => lcm(m, c.length), 1);
export function shuffle(seed) { const r = rng(seed), a = IDS.slice(); for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// Point the arrow that leaves place i at place j. The arrow that used to arrive at j takes over i's old target,
// so every place still has exactly one arrow in and one arrow out.
export function retarget(sg, i, j) { const out = sg.slice(); out[sg.indexOf(j)] = sg[i]; out[i] = j; return out; }
export default {
  id: 'permutation-cycles', group: 'Groups and symmetry', title: 'Permutations as cycles', blurb: 'A shuffle splits into cycles; count the steps home.',
  create(k) {
    k.refGrid(2);
    const s = { sigma: START, cycles: [], cyc: [], order: 1, n: 0, tau: 1, seed: 0, at: IDS.slice(), prev: IDS.slice() };
    const F = IDS.map(i => new V3(RAD * Math.cos(i * Math.PI / 3), RAD * Math.sin(i * Math.PI / 3), 0)), L = F.map(p => p.clone().setZ(0.3));
    F.forEach((p, i) => k.label(String(i + 1), '#9aa3b2', { size: 0.6, upright: true }).position.copy(p).multiplyScalar(1.3).setZ(0.08));
    const posts = k.dyn(2 * N, C.grey, 0.5), arrows = IDS.map(() => k.arrow(COL[0], { shaft: 0.025, head: 0.2, headR: 0.07 }));
    const loops = IDS.map(() => k.add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 8, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: COL[0] }))));
    const objs = IDS.map(j => ({ ball: k.ball(0xffffff, 0.09), label: k.label('ABCDEF'[j], '#ffffff', { size: 0.6, upright: true }) }));
    function load(sg) { s.sigma = sg; s.cycles = cyclesOf(sg); s.cycles.forEach((c, n) => c.forEach(i => { s.cyc[i] = n; arrows[i].mat.color.setHex(COL[n]); arrows[i].mat.emissive.setHex(COL[n]); loops[i].material.color.setHex(COL[n]); }));
      s.order = orderOf(sg); s.n = 0; s.tau = 1; s.at = IDS.slice(); s.prev = IDS.slice(); k.dirty(); }
    const drop = (i, p) => { const j = IDS.find(q => Math.hypot(p.x - F[q].x, p.y - F[q].y) < 0.5); if (j !== undefined && j !== s.sigma[i]) load(retarget(s.sigma, i, j)); };
    const hs = IDS.map(i => k.handle(new V3(), C.yellow, { radius: 0.1, constrain: v => clampBox(v, 2.2), onRelease: hh => drop(i, hh.p) }));
    const a = new V3(), b = new V3(), d = new V3(), side = new V3(); load(START);
    return {
      hint: 'Press Apply once to send each object along its arrow. Drag a yellow ball to another place to rewire.',
      buttons: [{ label: () => 'Apply once', act: () => { s.prev = s.at.slice(); s.at = s.at.map(p => s.sigma[p]); s.n++; s.tau = 0; } }, { label: () => 'Shuffle', act: () => { s.seed++; load(shuffle(s.seed)); } }],
      s, hs, L, objs,
      update(dt) {
        if (s.tau < 1) { s.tau = Math.min(1, s.tau + dt / 0.6); k.dirty(); }
        IDS.forEach(i => { L[i].z += (0.3 + 0.34 * s.cyc[i] - L[i].z) * (1 - Math.exp(-10 * dt)); posts.put(2 * i, F[i]); posts.put(2 * i + 1, L[i]); }); posts.flush();
        IDS.forEach(i => {
          const j = s.sigma[i], h = hs[i], ar = arrows[i]; ar.visible = h.held || j !== i; loops[i].visible = !ar.visible;
          if (h.held) return ar.set(L[i], h.p);
          if (j === i) { loops[i].position.copy(L[i]).z += 0.2; h.p.copy(L[i]).z += 0.4; return ar.set(L[i], L[i]); }      // an arrow from a place to itself is a loop
          d.copy(L[j]).sub(L[i]).normalize(); side.set(-d.y, d.x, 0).setLength(0.07);
          a.copy(L[i]).addScaledVector(d, 0.15).add(side); b.copy(L[j]).addScaledVector(d, -0.15).add(side); ar.set(a, b); h.p.lerpVectors(a, b, 0.6);
        });
        const e = s.tau * s.tau * (3 - 2 * s.tau); objs.forEach((o, j) => { o.ball.position.lerpVectors(L[s.prev[j]], L[s.at[j]], e); o.label.position.copy(o.ball.position).add(a.set(0, 0, 0.26)); });
      },
      draw(x) {
        x.font = '38px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Shuffle', 44, 150); let X = 220;
        s.cycles.forEach((c, n) => { const t = '(' + c.map(i => i + 1).join(' ') + ')'; x.fillStyle = css(COL[n]); x.fillText(t, X, 150); X += x.measureText(t).width + 8; });
        const row = (label, text, y, col = '#e8eaee') => { x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 330, y); }, lens = s.cycles.map(c => c.length), home = s.at.filter((p, j) => p === j).length;
        row('Cycle lengths', lens.join(', '), 208); row('Order', 'lcm = ' + s.order, 266, css(C.yellow)); row('Applied', s.n + (s.n === 1 ? ' time' : ' times') + ', ' + home + ' of ' + N + ' home', 324);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Follow the arrows from any place and you return to', 'it, so the shuffle splits into cycles, one on each level.', 'A cycle of length n is home after n, 2n, 3n, ... steps.',
          'All are home together first at the least common', 'multiple of the lengths ' + lens.join(', ') + ', which is ' + s.order + '.'].forEach((l, i) => x.fillText(l, 44, 392 + 38 * i));
        if (s.n > 0 && home === N) { x.fillStyle = css(C.green); x.fillText('Every object is home again after ' + s.n + (s.n === 1 ? ' step.' : ' steps.'), 44, 602); }
      },
      reset() { s.seed = 0; load(START); IDS.forEach(i => { L[i].z = 0.3 + 0.34 * s.cyc[i]; }); },
      test(T) {
        const o = {}; T.step(); const same = (p, q) => p.join() === q.join(), brute = sg => { let p = sg.slice(), n = 1; while (!same(p, IDS)) { p = p.map(i => sg[i]); n++; } return n; };
        o.starts_3_2_1 = same(s.cycles.map(c => c.length), [3, 2, 1]) && s.order === 6 && brute(s.sigma) === 6;
        // All 720 shuffles of six: the least common multiple of the cycle lengths against counting steps until home.
        const perms = []; (function rec(p, rest) { if (!rest.length) return perms.push(p); rest.forEach((r, i) => rec(p.concat(r), rest.filter((_, j) => j !== i))); })([], IDS);
        o.lcm_is_the_order_for_all_720 = perms.length === 720 && perms.every(p => orderOf(p) === brute(p) && same(cyclesOf(p).flat().sort(), IDS)) && Math.max(...perms.map(orderOf)) === 6;
        let early = false; for (let n = 1; n <= 6; n++) { T.press(0); if (n < 6 && same(s.at, IDS)) early = true; } T.step(40);
        o.home_after_six_not_before = !early && same(s.at, IDS) && s.n === 6 && objs.every((ob, j) => ob.ball.position.distanceTo(L[j]) < 1e-6);
        T.press(0); T.step(40); o.objects_ride_the_arrows = objs.every((ob, j) => ob.ball.position.distanceTo(L[START[j]]) < 1e-6);
        o.levels_are_cycles = IDS.every(i => IDS.every(j => (Math.abs(L[i].z - L[j].z) < 1e-3) === (s.cyc[i] === s.cyc[j])));
        T.dragTo(hs[3], F[1].clone().setZ(0.5)); T.step(60); o.rewired_still_a_shuffle = same(s.sigma, [2, 5, 4, 1, 0, 3]) && same(s.sigma.slice().sort(), IDS) && same(s.cycles.map(c => c.length), [3, 3]) && s.order === 3 && brute(s.sigma) === 3 && s.n === 0;
        const before = s.sigma.slice(); T.dragTo(hs[0], new V3(0, 0, 1)); T.step(); o.dropped_nowhere_changes_nothing = same(s.sigma, before);
        T.press(1); T.step(60); o.shuffle_button = same(s.sigma, shuffle(1)) && same(s.sigma.slice().sort(), IDS) && s.order === brute(s.sigma) && same(shuffle(1), shuffle(1)) && s.n === 0;
        for (let n = 0; n < s.order; n++) T.press(0); o.shuffled_home_after_order = same(s.at, IDS) && s.n === s.order;
        return o;
      },
    };
  },
};
