// Vertex groups. The loops at one object of a groupoid form a group. A path p from x to y carries each loop γ at x
// to the loop p γ p⁻¹ at y, and that rule is an isomorphism between the two groups which depends on the path.
// Here x and y each own three beads, and an arrow is a matching of beads, so each vertex group has six loops.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, BEAD = [0xff9f43, 0xffffff, 0xb38cff], NP = 6;
export const PERM = [[0, 1, 2], [1, 0, 2], [0, 2, 1], [2, 1, 0], [1, 2, 0], [2, 0, 1]], NAME = ['e', '(1 2)', '(2 3)', '(1 3)', '(1 2 3)', '(1 3 2)'];
const find = p => PERM.findIndex(q => q.join() === p.join());
export const mul = (g, f) => find(PERM[f].map(i => PERM[g][i]));          // f first, then g
export const inv = g => find(PERM[g].map((_, i) => PERM[g].indexOf(i)));
export const conj = (p, g) => mul(p, mul(g, inv(p)));                     // back along p, round g, forward along p
// The four posts: y and x on the left, x and y on the right. Post n holds bead i at COL[n](i).
const BASE = [[-1.7, -1.0, 0.25], [-0.95, 0.9, 1.05], [0.95, 0.9, 1.05], [1.7, -1.0, 0.25]], at = (n, i) => new V3(BASE[n][0], BASE[n][1], BASE[n][2] + 0.42 * i);
export default {
  id: 'vertex-groups', group: 'Groupoids', title: 'Vertex groups', blurb: 'A path carries the loops at x to the loops at y.',
  create(k) {
    const s = { g: 1, p: 4, c: 0, reach: 0, isos: 0, route: [] }, v = new V3(), w = new V3(), d = new V3(); let seen = '';
    const posts = []; BASE.forEach((b, n) => { posts.push(b[0], b[1], b[2] - 0.2, b[0], b[1], b[2] + 1.04); for (let i = 0; i < 3; i++) k.ball(BEAD[i], 0.075).position.copy(at(n, i)); k.label(n % 3 ? 'x' : 'y', '#e8eaee', { size: 0.8 }).position.set(b[0], b[1], b[2] + 1.3); });
    k.add(k.segs(posts, 0x9aa3b2, 0.5));
    const strands = col => [0, 1, 2].map(() => k.arrow(col, { shaft: 0.02, head: 0.18, headR: 0.06 })), sp = [strands(C.grey), strands(C.grey)], sg = strands(C.blue), sc = strands(C.pink);
    const lay = (ars, a, b, perm) => ars.forEach((ar, i) => { const A = at(a, i), B = at(b, perm[i]); d.copy(B).sub(A).normalize(); ar.set(v.copy(A).addScaledVector(d, 0.09), w.copy(B).addScaledVector(d, -0.09)); });
    const halo = [0, 1, 2, 3].map(() => { const m = k.ball(C.yellow, 0.14); m.material.transparent = true; m.material.opacity = 0.5; m.material.depthWrite = false; return m; });
    k.label('γ', css(C.blue), { size: 0.8 }).position.set(0, 0.9, 2.25); k.label('p γ p⁻¹', css(C.pink), { size: 0.8, wide: 2 }).position.set(0, -1.0, 0); k.label('p', '#9aa3b2', { size: 0.8 }).position.set(-1.2, 0, 1.95); k.label('p', '#9aa3b2', { size: 0.8 }).position.set(1.2, 0, 1.95);
    const rg = k.rail(new V3(-2.1, -2.1, -0.5), new V3(-0.3, -2.1, -0.5)), rp = k.rail(new V3(0.3, -2.1, -0.5), new V3(2.1, -2.1, -0.5)), stop = (r, h) => Math.round(r.t(h.p) * (NP - 1));
    const hg = k.handle(rg.at(s.g / (NP - 1)), C.blue, { constrain: rg.constrain, onRelease: h => h.p.copy(rg.at(stop(rg, h) / (NP - 1))) }), hp = k.handle(rp.at(s.p / (NP - 1)), C.white, { constrain: rp.constrain, onRelease: h => h.p.copy(rp.at(stop(rp, h) / (NP - 1))) });
    for (const r of [rg, rp]) NAME.forEach((t, i) => { k.label(t, '#9aa3b2', { size: 0.42, wide: 2, px: 64, upright: true }).position.copy(r.at(i / (NP - 1))).add(new V3(0, 0, i % 2 ? -0.44 : -0.24)); });
    const lg = k.label('γ', css(C.blue), { size: 0.8 }), lp = k.label('p', '#e8eaee', { size: 0.8 });
    return {
      hint: 'Slide the blue ball to choose the loop γ at x, and the white ball to choose the path p from x to y.',
      buttons: [],
      s, hg, hp, rg, rp, halo,
      update() {
        s.g = stop(rg, hg); s.p = stop(rp, hp); lg.position.set(hg.p.x, hg.p.y, hg.p.z + 0.4); lp.position.set(hp.p.x, hp.p.y, hp.p.z + 0.4);
        if (seen === s.g + ',' + s.p) return; seen = s.g + ',' + s.p; s.c = conj(s.p, s.g);
        s.reach = new Set(PERM.map((_, p) => conj(p, s.g))).size; s.isos = new Set(PERM.map((_, p) => PERM.map((_, g) => conj(p, g)).join())).size;
        lay(sp[0], 1, 0, PERM[s.p]); lay(sg, 1, 2, PERM[s.g]); lay(sp[1], 2, 3, PERM[s.p]); lay(sc, 0, 3, PERM[s.c]);
        // one bead followed from y: back along p, round γ, forward along p. It arrives where the pink arrow from the same bead ends.
        const b1 = PERM[inv(s.p)][0], b2 = PERM[s.g][b1], b3 = PERM[s.p][b2]; s.route = [0, b1, b2, b3]; s.route.forEach((b, n) => halo[n].position.copy(at(n, b))); k.dirty();
      },
      draw(x) {
        const row = (t, note, y, col, px = 40) => { x.font = px + 'px ' + SERIF; x.fillStyle = col; x.fillText(t, 44, y); x.font = '30px ' + SANS; x.fillText(note, 440, y - 3); };
        row('γ  =  ' + NAME[s.g], 'a loop at x', 150, css(C.blue)); row('p  =  ' + NAME[s.p], 'a path from x to y', 204, '#e8eaee'); row('p γ p⁻¹  =  ' + NAME[s.c], 'a loop at y', 272, css(C.pink), 46);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Beads count 1, 2, 3 from the bottom. From y, go back', 'along p, round γ, forward along p: the yellow bead', 'lands where its pink arrow lands. This rule keeps', 'products, so it is an isomorphism of the two groups.'].forEach((l, i) => x.fillText(l, 44, 334 + 37 * i));
        x.fillStyle = '#e8eaee'; x.fillText('The six paths carry this γ to ' + s.reach + (s.reach === 1 ? ' loop at y.' : ' different loops at y.'), 44, 500);
        x.fillStyle = css(C.yellow); x.fillText('The six paths give ' + s.isos + ' different isomorphisms. The two', 44, 552); x.fillText('groups are isomorphic, but not in one preferred way.', 44, 589);
      },
      reset() { hg.p.copy(rg.at(1 / (NP - 1))); hp.p.copy(rp.at(4 / (NP - 1))); k.dirty(); },
      test(T) {
        const o = {}, put = (h, r, i) => { T.dragTo(h, r.at(i / (NP - 1)).add(new V3(0.05, 0.3, 0.2))); T.step(); }, all = [0, 1, 2, 3, 4, 5];
        // an independent model: each matching as a 3 by 3 matrix of 0s and 1s, with matrix products in place of the rule above
        const M = g => [0, 1, 2].map(i => [0, 1, 2].map(j => (PERM[g][j] === i ? 1 : 0))), mm = (a, b) => a.map(r => [0, 1, 2].map(j => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j])), tr = a => a[0].map((_, j) => a.map(r => r[j]));
        T.step(); o.start = s.g === 1 && s.p === 4 && NAME[s.c] === '(2 3)' && s.reach === 3 && s.isos === 6;
        o.matches_matrices = all.every(p => all.every(g => M(conj(p, g)).join() === mm(mm(M(p), M(g)), tr(M(p))).join() && M(mul(p, g)).join() === mm(M(p), M(g)).join()));
        o.keeps_products = all.every(p => new Set(all.map(g => conj(p, g))).size === 6 && conj(p, 0) === 0 && all.every(g => all.every(h => conj(p, mul(g, h)) === mul(conj(p, g), conj(p, h)))));
        // two paths give the same isomorphism exactly when they differ by a loop that commutes with every loop; here only the identity does
        const centre = all.filter(z => all.every(g => mul(z, g) === mul(g, z))), sameIso = (p, q) => all.every(g => conj(p, g) === conj(q, g));
        o.depends_on_the_path = centre.join() === '0' && s.isos === 6 / centre.length && all.every(p => all.every(q => sameIso(p, q) === centre.includes(mul(inv(q), p))));
        // a loop's partners are the loops that fix the same number of beads: 1 identity, 3 swaps, 2 turns
        const fixed = g => PERM[g].filter((b, i) => b === i).length, partners = g => all.filter(h => fixed(h) === fixed(g)).length;
        o.square_commutes = all.every(p => all.every(g => mul(p, g) === mul(conj(p, g), p))) && s.route.join() === '0,2,2,0' && halo[3].position.distanceTo(at(3, PERM[s.c][0])) < 1e-9;
        put(hg, rg, 4); const turn = s.g === 4 && s.reach === partners(4) && s.reach === 2; put(hp, rp, 3); o.a_turn_is_carried_to_its_reverse = turn && s.p === 3 && NAME[s.c] === '(1 3 2)' && hp.p.distanceTo(rp.at(3 / 5)) < 1e-9 && s.route[3] === PERM[s.c][0];
        put(hg, rg, 0); o.identity_goes_to_identity = s.c === 0 && s.reach === 1 && partners(0) === 1; put(hg, rg, 2); o.a_swap_has_three_partners = s.reach === 3 && partners(2) === 3 && s.c === conj(3, 2);
        return o;
      },
    };
  },
};
