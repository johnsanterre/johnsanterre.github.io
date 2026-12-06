// Birthday problem: people are placed one at a time on random days of a ring, and people on the same day stack outward.
// With 365 days the chance that some two share a day passes one half at only 23 people, because pairs multiply fast.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NMAX = 60, DMIN = 5, DMAX = 365, ROOMS = 400, RR = 1, CZ = 0.15, ZB = -1.9, SEED = 2;
// The chance that at least two of n people share a day, when each of D days is equally likely for each person.
export const pShare = (n, D) => { let none = 1; for (let i = 0; i < n; i++) none *= Math.max(0, 1 - i / D); return 1 - none; };
// The smallest number of people for which that chance reaches one half.
export const halfPoint = D => { let n = 0; while (pShare(n, D) < 0.5) n++; return n; };
export default {
  id: 'birthday-problem', group: 'Probability', title: 'Birthday problem', blurb: 'How few people it takes for two to share a day.',
  create(k) {
    const s = { n: -1, D: 0, P: 0, half: 0, first: 0, shared: false, pink: 0, sim: 0, seed: SEED }, tOfD = D => Math.log(D / DMIN) / Math.log(DMAX / DMIN);
    const rn = k.rail(new V3(-1.9, -1.2, ZB), new V3(-0.2, -1.2, ZB)), rd = k.rail(new V3(0.2, -1.2, ZB), new V3(1.9, -1.2, ZB));
    const hn = k.handle(rn.at(23 / NMAX), C.yellow, { constrain: rn.constrain }), hd = k.handle(rd.at(1), C.teal, { constrain: rd.constrain });
    const ln = k.label('people', css(C.yellow), { size: 0.6, wide: 2, px: 60, upright: true }), ld = k.label('days', css(C.teal), { size: 0.6, wide: 1.5, px: 60, upright: true });
    const ticks = k.dyn(2 * DMAX, 0x9aa3b2, 0.8), people = k.add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), NMAX)); people.frustumCulled = false;
    const circle = []; for (let i = 0; i < 96; i++) for (const j of [i, i + 1]) circle.push(RR * Math.cos(Math.PI * j / 48), 0, CZ + RR * Math.sin(Math.PI * j / 48)); k.add(k.segs(circle, 0x9aa3b2, 0.5));
    const U = new Float64Array(ROOMS * NMAX), sim = new Float64Array(NMAX + 1), exact = new Float64Array(NMAX + 1), seen = new Int32Array(DMAX), on = new Int32Array(DMAX), lvl = new Int32Array(NMAX);
    const COL = [C.blue, C.pink].map(c => new THREE.Color(c)), Mx = new THREE.Matrix4(), v = new V3(); let built = '', stamp = 0;
    const day = (r, i) => Math.floor(U[r * NMAX + i] * s.D), spot = (d, rad) => v.set(rad * Math.sin(2 * Math.PI * d / s.D), 0, CZ + rad * Math.cos(2 * Math.PI * d / s.D));   // day 0 at the top, then clockwise
    function build() {                                   // everything that depends on the number of days: the ring, the exact curve and 400 random rings
      if (!built.endsWith('|' + s.seed)) { const g = rng(s.seed); for (let i = 0; i < U.length; i++) U[i] = g(); }
      built = s.D + '|' + s.seed; s.n = -1; s.half = halfPoint(s.D); sim.fill(0);
      for (let d = 0; d < s.D; d++) { ticks.put(2 * d, spot(d, RR - 0.09)); ticks.put(2 * d + 1, spot(d, RR)); } ticks.flush(2 * s.D);
      for (let n = 0; n <= NMAX; n++) exact[n] = pShare(n, s.D);
      // the person whose arrival first makes a shared day, in each ring; ring 0 is the one on the floor
      for (let r = 0; r < ROOMS; r++) { stamp++; for (let i = 0; i < NMAX; i++) { const d = day(r, i); if (seen[d] === stamp) { sim[i + 1]++; if (r === 0) s.first = i + 1; break; } seen[d] = stamp; if (r === 0) s.first = 0; } }
      for (let n = 1; n <= NMAX; n++) sim[n] = sim[n - 1] + sim[n] / ROOMS;
    }
    return {
      hint: 'Slide the yellow ball to add or remove people, and the teal ball to change the number of days in the ring.',
      buttons: [{ label: () => 'New people', act: () => { s.seed++; } }],
      s, hn, hd,
      chart: () => ({ title: 'Chance that two share a day', xlabel: 'People', ylabel: 'Chance', ymin: 0, ymax: 1, yn: 4, xmax: NMAX,
        series: [{ name: ROOMS + ' random rings', color: css(C.blue), ys: sim, faint: true }, { name: 'Exact', color: css(C.pink), ys: exact, mark: Math.max(0, s.n) }], lines: [{ y: 0.5, color: '#9aa3b2', name: 'One half' }] }),
      update() {
        const n = Math.round(rn.t(hn.p) * NMAX), D = Math.round(DMIN * (DMAX / DMIN) ** rd.t(hd.p)); ln.position.set(hn.p.x, -1.2, ZB + 0.36); ld.position.set(hd.p.x, -1.2, ZB + 0.36);
        if (built !== D + '|' + s.seed) { s.D = D; build(); } if (n === s.n) return; s.n = n; s.P = exact[n]; s.sim = sim[n]; s.shared = s.first > 0 && s.first <= n;
        on.fill(0); let tall = 1; for (let i = 0; i < n; i++) { lvl[i] = on[day(0, i)]++; tall = Math.max(tall, lvl[i]); } s.pink = 0; const gap = Math.min(0.1, 0.85 / tall);   // a tall stack is packed closer, to stay in reach
        for (let i = 0; i < n; i++) { const d = day(0, i), two = on[d] > 1; if (two) s.pink++; spot(d + 0.5, RR + 0.06 + gap * lvl[i]); people.setMatrixAt(i, Mx.makeTranslation(v.x, v.y, v.z)); people.setColorAt(i, COL[two ? 1 : 0]); }
        people.count = n; people.instanceMatrix.needsUpdate = true; if (people.instanceColor) people.instanceColor.needsUpdate = true; k.dirty();
      },
      draw(x) {
        const n = Math.max(0, s.n), row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        row('Days in the ring', String(s.D), 138, css(C.teal)); row('People placed', String(n), 186, css(C.yellow)); row('Pairs of people', String(n * (n - 1) / 2), 234);
        row('Chance two share a day', fmt(s.P, 3), 282, css(C.pink)); row('It passes one half at', s.half + ' people', 330, css(C.pink));
        row('In this ring', s.shared ? s.pink + ' people share' : 'nobody shares', 378, css(C.blue)); row('Random rings with a match', Math.round(s.sim * ROOMS) + ' of ' + ROOMS, 426, css(C.blue));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (n > s.D ? ['There are more people than days, so two of them', 'must share a day: the chance is exactly 1.']
          : ['Each new person must miss every day already taken, so', 'the chance of no match shrinks fast. It is the pairs', 'that matter: ' + s.half + ' people already make ' + s.half * (s.half - 1) / 2 + ' pairs, each', 'with 1 chance in ' + s.D + ' of sharing.']).forEach((t, i) => x.fillText(t, 44, 488 + 38 * i));
      },
      reset() { s.seed = SEED; hn.p.copy(rn.at(23 / NMAX)); hd.p.copy(rd.at(1)); k.dirty(); },
      test(T) {
        const o = {}, shared = d => new Set(d).size < d.length;
        T.step(); o.twenty_three = s.D === 365 && s.n === 23 && T.near(s.P, 0.507297, 1e-6) && pShare(22, 365) < 0.5 && s.half === 23;
        // every way to give n people a day, counted out one by one
        const brute = (n, D) => { let hit = 0, tot = 0; const d = [], go = i => { if (i === n) { tot++; if (shared(d)) hit++; return; } for (let a = 0; a < D; a++) { d[i] = a; go(i + 1); } }; go(0); return hit / tot; };
        o.counted_out = T.near(brute(3, 5), pShare(3, 5), 1e-12) && T.near(brute(4, 7), pShare(4, 7), 1e-12) && T.near(brute(5, 6), pShare(5, 6), 1e-12);
        o.half_points = [5, 12, 30, 100, 365].every(D => { const h = halfPoint(D); return pShare(h, D) >= 0.5 && pShare(h - 1, D) < 0.5 && Math.abs(h - (0.5 + Math.sqrt(0.25 + 2 * D * Math.log(2)))) < 1; });
        // the rings again, straight from the seed: ring 0 is the one on the floor
        const rings = (seed, D) => { const g = rng(seed), out = []; for (let r = 0; r < ROOMS; r++) { const d = []; for (let i = 0; i < NMAX; i++) d.push(Math.floor(g() * D)); out.push(d); } return out; };
        const check = (seed, D, n) => { const rs = rings(seed, D), d = rs[0].slice(0, n), hit = rs.filter(r => shared(r.slice(0, n))).length; return s.shared === shared(d) && s.pink === d.filter(a => d.filter(b => b === a).length > 1).length && T.near(s.sim, hit / ROOMS, 1e-12) && people.count === n; };
        o.rings_counted = check(SEED, 365, 23) && Math.abs(s.sim - s.P) < 0.1;
        T.dragTo(hn, new V3(9, 0, 1)); T.step(); o.sixty_people = s.n === 60 && T.near(s.P, 1 - Math.exp([...Array(60).keys()].reduce((a, i) => a + Math.log(1 - i / 365), 0)), 1e-12) && s.P > 0.99 && T.near(hn.p.y, -1.2) && T.near(hn.p.z, ZB) && check(SEED, 365, 60);
        T.dragTo(hd, new V3(-9, 0, 0)); T.step(); o.more_people_than_days = s.D === DMIN && s.P === 1 && pShare(DMIN + 1, DMIN) === 1 && s.shared && check(SEED, DMIN, 60);
        T.dragTo(hn, rn.at(0)); T.step(); o.nobody = s.n === 0 && s.P === 0 && !s.shared && people.count === 0;
        T.dragTo(hd, rd.at(tOfD(12))); T.dragTo(hn, rn.at(5 / NMAX)); T.step(); o.twelve_months = s.D === 12 && s.n === 5 && s.half === 5 && T.near(s.P, 1 - 11 * 10 * 9 * 8 / 12 ** 4, 1e-12) && check(SEED, 12, 5);
        T.press(0); o.new_people = s.seed === SEED + 1 && check(SEED + 1, 12, 5);
        return o;
      },
    };
  },
};
