// Loops on a figure eight: every loop is a word in a and b (once round each circle) and their inverses, and two
// loops can be bent into each other only when the words agree after cancelling neighbours such as a a⁻¹. The tree
// on the right has one corner for each cancelled word, so a b and b a visibly end at different corners.
import { THREE, C, css, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, RC = 0.5, J = new V3(-1.45, 0, 0.1), CEN = [new V3(J.x, 0, J.z + RC), new V3(J.x, 0, J.z - RC)], ROOT = new V3(0.6, 0, 0.1), EDGE = 0.68, RATIO = 0.48, DEPTH = 4;
// Letters are numbers: 1 is a, -1 is its inverse, 2 is b, -2 is its inverse. Cancelling removes a letter next to its own inverse.
export const reduce = w => { const out = []; for (const l of w) { if (out.length && out[out.length - 1] === -l) out.pop(); else out.push(l); } return out; };
export const text = w => (w.length ? w.map(l => 'ab'[Math.abs(l) - 1] + (l < 0 ? '⁻¹' : '')).join(' ') : 'nothing');
// The corner of the tree for a cancelled word: a steps right, b steps up, and each step is shorter than the one before.
export function corner(w, out) { let L = EDGE; out.copy(ROOT); for (const l of w) { if (Math.abs(l) === 1) out.x += Math.sign(l) * L; else out.z += Math.sign(l) * L; L *= RATIO; } return out; }
// The point at angle th of circle c; th runs from 0 to 2 pi in the direction that counts as the letter itself.
const pt = (c, th, out) => out.set(CEN[c].x + (c ? 1 : -1) * RC * Math.sin(th), 0, CEN[c].z + (c ? 1 : -1) * RC * Math.cos(th));
export default {
  id: 'figure-eight', group: 'Topology', title: 'Loops on a figure eight', blurb: 'Loops are words, and a b is not b a.',
  create(k) {
    const s = { word: [], raw: [], pin: [1, 2], c: 0, th: 0, entry: 0, same: false, key: '' }, v = new V3(), u = new V3();
    for (const c of [0, 1]) { const p = []; for (let i = 0; i < 64; i++) for (const j of [i, i + 1]) { pt(c, TWO * j / 64, v); p.push(v.x, v.y, v.z); } k.add(k.segs(p, c ? C.green : C.blue));
      const ar = k.arrow(c ? C.green : C.blue, { shaft: 0.03, head: 0.2, headR: 0.08 }); ar.set(pt(c, Math.PI - 0.25, new V3()), pt(c, Math.PI + 0.25, new V3()));
      k.label('ab'[c], css(c ? C.green : C.blue), { size: 0.8 }).position.set(J.x, 0, J.z + (c ? -0.5 : 0.5)); }
    const tree = [[], []]; (function grow(w, d) { if (d === DEPTH) return; for (const l of [1, -1, 2, -2]) { if (w.length && w[w.length - 1] === -l) continue; const a = corner(w, new V3()), b = corner(w.concat(l), new V3()); tree[Math.abs(l) - 1].push(a.x, a.y, a.z, b.x, b.y, b.z); grow(w.concat(l), d + 1); } })([], 0);
    k.add(k.segs(tree[0], C.blue, 0.75)); k.add(k.segs(tree[1], C.green, 0.75)); k.ball(C.grey, 0.05).position.copy(ROOT);
    for (const w of [[1], [2], [1, 2], [2, 1]]) { corner(w, v); k.label(text(w).replace(' ', ''), '#e8eaee', { size: 0.5, wide: 2 }).position.set(v.x + 0.16, -0.05, v.z + 0.14); }
    const append = l => { s.raw.push(l); if (s.word.length && s.word[s.word.length - 1] === -l) s.word.pop(); else s.word.push(l); };
    // Leaving a circle through the end opposite to the one entered by completes a letter; leaving the way it came writes nothing.
    const leave = end => { if (end !== s.entry) append((end ? 1 : -1) * (s.c + 1)); };
    const on = w => {
      const cand = [0, 1].map(c => { const sg = c ? 1 : -1; let th = Math.atan2(sg * (w.x - CEN[c].x), sg * (w.z - CEN[c].z)); if (th < 0) th += TWO; return { th, d: Math.abs(Math.hypot(w.x - CEN[c].x, w.z - CEN[c].z) - RC) }; });
      const other = 1 - s.c, nearJ = s.th < 0.7 || s.th > TWO - 0.7;
      if (nearJ && cand[other].d < cand[s.c].d - 1e-9) { leave(s.th < Math.PI ? 0 : 1); s.c = other; s.th = cand[other].th; s.entry = s.th < Math.PI ? 0 : 1; }
      else { const d = cand[s.c].th - s.th; if (d > Math.PI) { leave(0); s.entry = 1; } else if (d < -Math.PI) { leave(1); s.entry = 0; } s.th = cand[s.c].th; }
      return pt(s.c, s.th, w);
    };
    const h = k.handle(J.clone(), C.yellow, { radius: 0.11, constrain: on }), mark = k.ball(C.yellow, 0.07), pin = k.ball(C.white, 0.055), path = k.dyn(64, C.yellow, 1, true);
    const clear = () => { s.word = []; s.raw = []; s.c = 0; s.th = 0; s.entry = 0; h.p.copy(J); };
    return {
      hint: 'Carry the yellow ball round the blue circle, then the green one. The small yellow ball walks the tree.',
      buttons: [{ label: () => 'Back to start', act: clear }, { label: () => 'Pin this word', act: () => { s.pin = s.word.slice(); } }],
      s, h, mark, pin,
      update() {
        // The ball part of the way round a circle is part of the way along one edge of the tree.
        const l = (s.entry ? -1 : 1) * (s.c + 1), f = s.entry ? 1 - s.th / TWO : s.th / TWO; corner(s.word, v); corner(reduce(s.word.concat(l)), u); mark.position.lerpVectors(v, u, f);
        const n = Math.min(s.word.length, 62); for (let i = 0; i <= n; i++) path.put(i, corner(s.word.slice(0, s.word.length - n + i), v)); path.put(n + 1, mark.position); path.flush(n + 2);
        corner(s.pin, pin.position); pin.position.y = -0.03; s.same = s.word.join() === s.pin.join();
        const key = s.word.join() + '|' + s.raw.length + '|' + s.pin.join(); if (key !== s.key) { s.key = key; k.dirty(); }
      },
      draw(x) {
        const tail = w => (w.length > 9 ? '… ' : '') + text(w.slice(-9)), row = (label, t, y, col) => { x.font = '30px ' + SANS; x.fillStyle = col; x.fillText(label, 44, y); x.font = '40px ' + SERIF; x.fillText(t, 44, y + 48); };
        row('Circuits made, in order', tail(s.raw), 126, '#9aa3b2'); row('What is left after cancelling', tail(s.word), 226, css(C.yellow)); x.font = '34px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Pinned word:  ' + tail(s.pin), 44, 334);
        x.font = '30px ' + SANS; x.fillStyle = s.same ? css(C.green) : css(C.pink); x.fillText(s.same ? 'Your word is the pinned word: the same loop.' : 'Your word is not the pinned word: a different loop.', 44, 384);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Once round the blue circle writes a, once round the', 'green circle writes b, and backwards writes an inverse.', 'A letter cancels only against its own inverse next to it,', 'so a b and b a are different loops. The tree has one', 'corner for every word, and the white ball is the pin.'].forEach((t, i) => x.fillText(t, 44, 436 + 37 * i));
      },
      reset() { clear(); s.pin = [1, 2]; k.dirty(); },
      test(T) {
        const o = {}, round = (c, dir) => { for (let i = 1; i <= 8; i++) { T.dragTo(h, pt(c, ((dir > 0 ? i : -i) * TWO / 8 + (i === 8 ? dir * 0.15 : 0) + 2 * TWO) % TWO, new V3()), false); T.step(); } T.release(); };
        // A second opinion on cancelling: a and b as whole-number matrices that are known to obey no relation (Sanov).
        const M = { 1: [1, 2, 0, 1], '-1': [1, -2, 0, 1], 2: [1, 0, 2, 1], '-2': [1, 0, -2, 1] }, mul = (p, q) => [p[0] * q[0] + p[1] * q[2], p[0] * q[1] + p[1] * q[3], p[2] * q[0] + p[3] * q[2], p[2] * q[1] + p[3] * q[3]], mat = w => w.reduce((m, l) => mul(m, M[l]), [1, 0, 0, 1]).join();
        const r = rng(3); let agree = true; for (let n = 0; n < 200; n++) { const w = []; for (let i = 0; i < 12; i++) w.push([1, -1, 2, -2][Math.floor(r() * 4)]); const c = reduce(w); if (mat(c) !== mat(w) || c.some((l, i) => i && l === -c[i - 1])) agree = false; }
        const words = [[]]; for (let i = 0; i < words.length; i++) if (words[i].length < DEPTH) for (const l of [1, -1, 2, -2]) if (words[i][words[i].length - 1] !== -l) words.push(words[i].concat(l));
        const mats = new Set(words.map(mat)), cs = words.map(w => corner(w, new V3())); let gap = 9; for (let i = 0; i < cs.length; i++) for (let j = 0; j < i; j++) gap = Math.min(gap, cs[i].distanceTo(cs[j]));
        o.cancelling_agrees_with_matrices = agree; o.cancelled_words_are_all_different = words.length === 161 && mats.size === 161; o.tree_corners_all_apart = gap > 0.03; o.ab_is_not_ba = mat([1, 2]) !== mat([2, 1]) && mat([1, -1, 2]) === mat([2]);
        T.step(); round(0, 1); round(1, 1); T.step(); o.a_then_b_reaches_the_pin = s.word.join() === '1,2' && s.same && mark.position.distanceTo(corner([1, 2], new V3())) < 0.03;
        T.press(0); o.back_to_start = s.word.length === 0 && h.p.distanceTo(J) < 1e-9; round(1, 1); round(0, 1); T.step(); o.b_then_a_ends_elsewhere = s.word.join() === '2,1' && !s.same && mark.position.distanceTo(pin.position) > 0.3;
        round(0, -1); T.step(); o.inverse_cancels_its_neighbour = s.word.join() === '2' && s.raw.join() === '2,1,-1';
        for (const th of [0.6, 1.6, 3.1, 1.6, 0.6, 0.1]) { T.dragTo(h, pt(1, th, new V3()), false); T.step(); } T.release(); o.half_way_and_back_writes_nothing = s.word.join() === '2' && s.raw.length === 3;
        T.dragTo(h, new V3(-0.3, 1, -1.6)); T.step(); o.kept_on_the_figure = h.p.y === 0 && Math.min(Math.abs(Math.hypot(h.p.x - CEN[0].x, h.p.z - CEN[0].z) - RC), Math.abs(Math.hypot(h.p.x - CEN[1].x, h.p.z - CEN[1].z) - RC)) < 1e-9;
        T.press(1); o.pin_button = s.pin.join() === s.word.join() && s.same;
        return o;
      },
    };
  },
};
