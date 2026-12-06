// The free groupoid on a small graph. An arrow is a path along the edges, forwards or backwards, with every
// step that is followed at once by its own reverse cancelled. Two paths compose only when the first ends where
// the second starts, and every path has an inverse. The viewer picks two paths and the panel composes them.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, VERT = { A: new V3(-1.5, 0.6, 0.1), B: new V3(0, 0.6, 1.8), C: new V3(1.5, 0.6, 0.1) };
export const EDGE = [null, { name: 'a', s: 'A', t: 'B', at: [-1.0, 1.1] }, { name: 'b', s: 'B', t: 'C', at: [1.0, 1.1] }, { name: 'c', s: 'A', t: 'C', at: [0, -0.2] }];
// A letter is +n for edge n forwards and -n for edge n backwards; a path is its start, its end and its letters in order of travel.
const from = l => (l > 0 ? EDGE[l].s : EDGE[-l].t), to = l => from(-l);
export const path = (w, at) => ({ s: w.length ? from(w[0]) : at, t: w.length ? to(w[w.length - 1]) : at, w });
// p first, then q. Null when p does not end where q starts; otherwise the letters joined, with each step and its reverse cancelled.
export function chain(p, q) { if (p.t !== q.s) return null; const w = p.w.slice(); for (const l of q.w) { if (w.length && w[w.length - 1] === -l) w.pop(); else w.push(l); } return { s: p.s, t: q.t, w }; }
export const inverse = p => ({ s: p.t, t: p.s, w: p.w.map(l => -l).reverse() });
export const word = p => (p.w.length ? p.w.map(l => EDGE[Math.abs(l)].name + (l < 0 ? '⁻¹' : '')).join(' ') : 'stay at ' + p.s);
export const PICK = [path([-1]), path([-2]), path([-3]), path([1]), path([2]), path([3]), path([1, 2]), path([], 'B')], NP = PICK.length;
const TICK = ['a⁻¹', 'b⁻¹', 'c⁻¹', 'a', 'b', 'c', 'a b', 'stay'];
export default {
  id: 'path-groupoid', group: 'Groupoids', title: 'Composing paths', blurb: 'Paths compose only when one ends where the next starts.',
  create(k) {
    const s = { p: 3, q: 4, comp: null, pairs: 0 }, v1 = new V3(), v2 = new V3(), d = new V3(); let seen = '';
    for (const p of PICK) for (const q of PICK) if (chain(p, q)) s.pairs++;
    // an arrow from a to b, shortened at both ends, set to one side of its edge (side) and towards the viewer (depth)
    const span = (ar, on, a, b, side = 0, depth = 0, rev = false) => { d.copy(b).sub(a); const L = d.length() || 1; d.divideScalar(L); const m = rev ? -side : side; ar.visible = on;
      ar.set(v1.copy(a).addScaledVector(d, 0.22).add(v2.set(-d.z * m, -depth, d.x * m + depth * 0.2)), v2.add(b).addScaledVector(d, -0.22)); };
    for (const n in VERT) { k.ball(C.white, 0.09).position.copy(VERT[n]); k.label(n, '#e8eaee', { size: 0.8, upright: true }).position.copy(VERT[n]).add(new V3(n === 'A' ? -0.32 : n === 'C' ? 0.32 : 0, 0, n === 'B' ? 0.32 : 0)); }
    EDGE.slice(1).forEach(e => { span(k.arrow(C.grey, { shaft: 0.018, head: 0.2, headR: 0.07, opacity: 0.75 }), true, VERT[e.s], VERT[e.t]); k.label(e.name, '#9aa3b2', { size: 0.7 }).position.set(e.at[0], 0.6, e.at[1]); });
    // one layer of arrows for each of p, q and the composite, set in front of the grey graph
    const layer = (col, n, side, depth, shaft) => { const ars = [], dot = k.ball(col, 0.13); for (let i = 0; i < n; i++) ars.push(k.arrow(col, { shaft, head: 0.26, headR: shaft * 2.8 }));
      return p => { ars.forEach((ar, i) => { const l = p && p.w[i]; if (l) span(ar, true, VERT[from(l)], VERT[to(l)], side, depth, l < 0); else span(ar, false, VERT.A, VERT.B); }); dot.visible = !!p && !p.w.length; if (p) dot.position.copy(VERT[p.s]).add(v1.set(side * 1.6, -depth - 0.15, 0)); }; };
    const showP = layer(C.blue, 2, 0.17, 0, 0.03), showQ = layer(C.pink, 2, -0.17, 0, 0.03), showC = layer(C.yellow, 4, 0, 0.55, 0.045);
    const rp = k.rail(new V3(-2.1, -2, -0.6), new V3(-0.3, -2, -0.6)), rq = k.rail(new V3(0.3, -2, -0.6), new V3(2.1, -2, -0.6)), stop = (r, h) => Math.round(r.t(h.p) * (NP - 1));
    const hp = k.handle(rp.at(s.p / (NP - 1)), C.blue, { constrain: rp.constrain, onRelease: h => h.p.copy(rp.at(stop(rp, h) / (NP - 1))) }), hq = k.handle(rq.at(s.q / (NP - 1)), C.pink, { constrain: rq.constrain, onRelease: h => h.p.copy(rq.at(stop(rq, h) / (NP - 1))) });
    for (const r of [rp, rq]) TICK.forEach((t, i) => { k.label(t, '#9aa3b2', { size: 0.42, px: 72 }).position.copy(r.at(i / (NP - 1))).add(new V3(0, 0, i % 2 ? -0.42 : -0.24)); });
    k.add(k.segs([rp, rq].flatMap(r => TICK.flatMap((_, i) => { const a = r.at(i / (NP - 1)); return [a.x, a.y, a.z, a.x, a.y, a.z - 0.12]; })), 0xffffff, 0.5));
    const lp = k.label('p', css(C.blue), { size: 0.8 }), lq = k.label('q', css(C.pink), { size: 0.8 });
    return {
      hint: 'Slide the blue ball to choose the path p and the pink ball to choose q. The yellow path is p then q.',
      buttons: [],
      s, hp, hq, rp, rq,
      update() {
        s.p = stop(rp, hp); s.q = stop(rq, hq); lp.position.set(hp.p.x, hp.p.y, hp.p.z + 0.4); lq.position.set(hq.p.x, hq.p.y, hq.p.z + 0.4);
        if (seen === s.p + ',' + s.q) return; seen = s.p + ',' + s.q; s.comp = chain(PICK[s.p], PICK[s.q]); showP(PICK[s.p]); showQ(PICK[s.q]); showC(s.comp); k.dirty();
      },
      draw(x) {
        const P = PICK[s.p], Qq = PICK[s.q], c = s.comp, iv = inverse(P), ends = p => '  :  ' + p.s + ' → ' + p.t, row = (t, y, col, px = 40) => { x.font = px + 'px ' + SERIF; x.fillStyle = col; x.fillText(t, 44, y); };
        row('p  =  ' + word(P) + ends(P), 150, css(C.blue)); row('q  =  ' + word(Qq) + ends(Qq), 204, css(C.pink));
        row(c ? 'p then q  =  ' + word(c) + ends(c) : 'p then q is not defined', 282, css(c ? C.yellow : C.red), 44);
        x.font = '30px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText('p ends at ' + P.t + (c ? ', and ' : ', but ') + 'q starts at ' + Qq.s + '.', 44, 332);
        row('p⁻¹  =  ' + word(iv) + ends(iv), 396, '#9aa3b2', 36);
        const loop = c && c.s === c.t, lines = !c ? ['Two arrows compose only when the first ends where', 'the second starts. In a group every pair composes;', 'in a groupoid only the matching pairs do.']
          : loop && !c.w.length && P.w.length ? ['Nothing is left: each step met its own reverse, so', 'q is the inverse of p. The composite is the identity', 'at ' + c.s + ', the path that stays there.']
          : loop && c.w.length > 1 ? ['A loop at ' + c.s + ': it starts and ends there. Nothing', 'cancels, because it goes once round the triangle,', 'so it is not the identity at ' + c.s + '.']
          : ['A step and its own reverse, one straight after the', 'other, cancel. What is left is the composite: an', 'arrow from the start of p to the end of q.'];
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3'; lines.forEach((l, i) => x.fillText(l, 44, 456 + 38 * i));
        x.fillStyle = '#e8eaee'; x.fillText('Of the ' + NP * NP + ' ordered pairs on the rails, ' + s.pairs + ' compose.', 44, 598);
      },
      reset() { hp.p.copy(rp.at(3 / (NP - 1))); hq.p.copy(rq.at(4 / (NP - 1))); k.dirty(); },
      test(T) {
        const o = {}, put = (h, r, i) => { T.dragTo(h, r.at(i / (NP - 1)).add(new V3(0.04, 0.3, 0.2))); T.step(); }, same = (p, q) => p.s === q.s && p.t === q.t && p.w.join() === q.w.join();
        T.step(); o.a_then_b = s.p === 3 && s.q === 4 && word(s.comp) === 'a b' && s.comp.s === 'A' && s.comp.t === 'C';
        // every reduced path of up to three steps, built without chain(): each next letter must start where the last ended and must not undo it
        let all = ['A', 'B', 'C'].map(n => path([], n)); for (let grow = all, n = 0; n < 3; n++) { const next = []; for (const p of grow) for (const l of [1, 2, 3, -1, -2, -3]) if (from(l) === p.t && l !== -p.w[p.w.length - 1]) next.push({ s: p.s, t: to(l), w: p.w.concat(l) }); all = all.concat(next); grow = next; }
        // an independent model: the edges as whole-number matrices that generate a free group, so a path is a matrix product
        const mm = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3]], mi = m => [m[3], -m[1], -m[2], m[0]], A = [1, 2, 0, 1], B = [1, 0, 2, 1], B2 = mm(B, B);
        const GEN = [null, A, mm(mm(B, A), mi(B)), mm(mm(B2, A), mi(B2))], mat = p => p.w.reduce((m, l) => mm(m, l > 0 ? GEN[l] : mi(GEN[-l])), [1, 0, 0, 1]);
        let defined = true, product = true, units = true, inverses = true, assoc = true, faithful = true;
        for (const p of all) { const e0 = path([], p.s), e1 = path([], p.t); if (!same(chain(e0, p), p) || !same(chain(p, e1), p)) units = false; if (!same(chain(p, inverse(p)), e0) || !same(chain(inverse(p), p), e1)) inverses = false;
          for (const q of all) { const c = chain(p, q); if ((c !== null) !== (p.t === q.s)) defined = false; if (c && mat(c).join() !== mm(mat(p), mat(q)).join()) product = false; if (p !== q && p.s === q.s && p.t === q.t && mat(p).join() === mat(q).join()) faithful = false;
            if (c && p.w.length < 3 && q.w.length < 3) for (const r of all) if (r.s === q.t && r.w.length < 3 && !same(chain(c, r), chain(p, chain(q, r)))) assoc = false; } }
        o.composes_exactly_when_ends_meet = defined && all.length === 21; o.matches_the_matrix_product = product && faithful; o.identities_and_inverses = units && inverses; o.associative = assoc;
        const ends = n => PICK.filter(p => p.t === n).length * PICK.filter(p => p.s === n).length; o.pair_count = s.pairs === ends('A') + ends('B') + ends('C') && s.pairs === 21;
        put(hq, rq, 5); o.not_defined = s.q === 5 && s.comp === null && hq.p.distanceTo(rq.at(5 / 7)) < 1e-9;
        put(hq, rq, 0); o.inverse_cancels = s.comp && s.comp.w.length === 0 && s.comp.s === 'A' && s.comp.t === 'A';
        put(hp, rp, 6); put(hq, rq, 2); o.loop_round_the_triangle = word(s.comp) === 'a b c⁻¹' && s.comp.s === 'A' && s.comp.t === 'A' && mat(s.comp).join() !== '1,0,0,1';
        return o;
      },
    };
  },
};
