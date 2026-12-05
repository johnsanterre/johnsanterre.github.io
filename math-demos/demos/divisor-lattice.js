// Products and coproducts in the simplest kind of category: the divisors of a number, with an arrow from x to y
// when x divides y. There the product of a and b is their greatest common divisor and the coproduct is their
// least common multiple.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, DIR = [new V3(1.2, 0.3, 0.72), new V3(-1.2, 0.3, 0.72), new V3(0, -1.1, 0.72)], PRIMES = [2, 3, 5];
const NUMS = [{ n: 30, e: [1, 1, 1], sc: 1, a: 6, b: 10 }, { n: 60, e: [2, 1, 1], sc: 0.8, a: 12, b: 10 }, { n: 36, e: [2, 2, 0], sc: 0.85, a: 4, b: 6 }];
export const gcd = (a, b) => (b ? gcd(b, a % b) : a);
function lattice(L) {
  const nodes = [], mid = new V3(); DIR.forEach((d, i) => mid.addScaledVector(d, L.e[i] * L.sc / 2));
  for (let i = 0; i <= L.e[0]; i++) for (let j = 0; j <= L.e[1]; j++) for (let m = 0; m <= L.e[2]; m++) nodes.push({ v: 2 ** i * 3 ** j * 5 ** m, p: new V3().addScaledVector(DIR[0], i * L.sc).addScaledVector(DIR[1], j * L.sc).addScaledVector(DIR[2], m * L.sc).sub(mid) });
  return nodes;
}
export default {
  id: 'divisor-lattice', group: 'Category theory', title: 'Products in a lattice', blurb: 'Among divisors the product is the gcd and the coproduct is the lcm.',
  create(k) {
    const s = { num: 0, a: 0, b: 0, gcd: 0, lcm: 0, common: [] };
    const sets = NUMS.map(L => {
      const nodes = lattice(L), grp = new THREE.Group(), seg = []; k.add(grp);
      for (const x of nodes) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: C.grey })); b.position.copy(x.p); grp.add(b); const l = k.label(String(x.v), '#e8eaee', { size: 0.62 }); l.position.copy(x.p).add(new V3(0.26, 0, 0.14)); grp.add(l);
        for (const pr of PRIMES) { const y = nodes.find(t => t.v === x.v * pr); if (y) seg.push(x.p.x, x.p.y, x.p.z, y.p.x, y.p.y, y.p.z); } }
      grp.add(k.segs(seg, 0x9aa3b2, 0.5)); return { ...L, nodes, grp };
    });
    const cur = () => sets[s.num], node = v => cur().nodes.find(x => x.v === v), nearest = p => cur().nodes.reduce((best, x) => (x.p.distanceTo(p) < best.p.distanceTo(p) ? x : best));
    const free = v => { v.x = Math.max(-2.6, Math.min(2.6, v.x)); v.y = Math.max(-2.6, Math.min(2.6, v.y)); v.z = Math.max(-2.2, Math.min(2.2, v.z)); return v; }, snap = h => h.p.copy(nearest(h.p).p);
    const ha = k.handle(new V3(), C.blue, { radius: 0.16, constrain: free, onRelease: snap }), hb = k.handle(new V3(), C.green, { radius: 0.16, constrain: free, onRelease: snap });
    const halo = c => { const m = k.ball(c, 0.22); m.material.transparent = true; m.material.opacity = 0.45; m.material.depthWrite = false; return m; }, bg = halo(C.yellow), bl = halo(C.pink);
    const ar = [C.yellow, C.yellow, C.pink, C.pink].map(c => k.arrow(c, { shaft: 0.03, head: 0.2, headR: 0.085 })), cone = k.dyn(24, 0xffffff, 0.7);
    const load = n => { s.num = n; sets.forEach((L, i) => { L.grp.visible = i === n; }); ha.p.copy(node(cur().a).p); hb.p.copy(node(cur().b).p); k.dirty(); };
    load(0);
    return {
      hint: 'Grab the blue ball or the green ball and set it on any number. A line going up joins a number to one it divides.',
      buttons: [{ label: () => 'Divisors of ' + NUMS[(s.num + 1) % NUMS.length].n, act: () => load((s.num + 1) % NUMS.length) }],
      s, ha, hb, node,
      update() {
        const a = nearest(ha.p), b = nearest(hb.p); if (a.v !== s.a || b.v !== s.b) k.dirty(); s.a = a.v; s.b = b.v; s.gcd = gcd(a.v, b.v); s.lcm = a.v * b.v / s.gcd;
        const G = node(s.gcd), Lc = node(s.lcm); bg.position.copy(G.p); bl.position.copy(Lc.p);
        [[G, a], [G, b], [a, Lc], [b, Lc]].forEach(([from, to], i) => { ar[i].visible = from !== to; ar[i].set(from.p, to.p); });
        s.common = cur().nodes.filter(x => a.v % x.v === 0 && b.v % x.v === 0).map(x => x.v).sort((p, q) => p - q); let m = 0;
        for (const v of s.common) if (v !== s.gcd) { cone.put(m++, node(v).p); cone.put(m++, G.p); } cone.flush(m);
      },
      draw(x) {
        const row = (label, text, y, col) => { x.font = '40px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 470, y); };
        row('a', String(s.a), 150, css(C.blue)); row('b', String(s.b), 204, css(C.green));
        row('Product: gcd(a, b)', String(s.gcd), 282, css(C.yellow)); row('Coproduct: lcm(a, b)', String(s.lcm), 336, css(C.pink));
        x.font = '30px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText('Numbers that divide both: ' + s.common.join(', '), 44, 402);
        x.font = '26px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText('An arrow from x to y means x divides y. The product must', 44, 454); x.fillText('have an arrow to a and to b, and every other number with', 44, 488); x.fillText('those two arrows must have exactly one arrow to it: the', 44, 522); x.fillText('white lines. That is the gcd.', 44, 556);
        x.font = '30px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('gcd × lcm = ' + s.gcd * s.lcm + ' = a × b', 44, 602);
      },
      reset() { load(0); },
      test(T) {
        const o = {}, put = (h, v) => { T.dragTo(h, node(v).p.clone().add(new V3(0.12, -0.1, 0.08))); T.step(); };
        T.step(); o.six_and_ten = s.a === 6 && s.b === 10 && s.gcd === 2 && s.lcm === 30 && s.common.join() === '1,2' && bg.position.distanceTo(node(2).p) < 1e-9;
        put(hb, 15); o.snaps_to_the_number = s.b === 15 && hb.p.distanceTo(node(15).p) < 1e-9 && s.gcd === 3 && s.lcm === 30;
        put(ha, 1); o.one_divides_all = s.gcd === 1 && s.lcm === 15 && !ar[0].visible && ar[1].visible; put(ha, 30); o.top = s.gcd === 15 && s.lcm === 30 && s.common.join() === '1,3,5,15';
        T.press(0); T.step(); o.sixty = s.num === 1 && cur().nodes.length === 12 && s.a === 12 && s.b === 10 && s.gcd === 2 && s.lcm === 60;
        T.press(0); T.step(); o.thirty_six = cur().nodes.length === 9 && s.a === 4 && s.b === 6 && s.gcd === 2 && s.lcm === 12 && s.gcd * s.lcm === s.a * s.b;
        o.lattice_30_is_a_cube = sets[0].nodes.length === 8 && T.near(sets[0].nodes.find(x => x.v === 30).p.z, -sets[0].nodes.find(x => x.v === 1).p.z);
        return o;
      },
    };
  },
};
