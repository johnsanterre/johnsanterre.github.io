// A monoid is a category with one object. Its elements are the arrows from that object back to itself, drawn as loops,
// and multiplying is following one loop and then another. Two monoids: the turns of a hexagon, where six clicks make a
// full turn and drop out, and the words in two letters, where nothing ever drops out. A bead is one click or one letter.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, O = new V3(0, 0, 0.8), BEAD = { r: C.green, a: C.white, b: C.red }, Y0 = -1.5;
export const MON = [
  { name: 'The turns of a hexagon', short: 'Hexagon', els: ['', 'r', 'rr', 'rrr', 'rrrr', 'rrrrr'], nf: w => 'r'.repeat(w.length % 6), say: w => w.length + (w.length === 1 ? ' click' : ' clicks') + '  (' + 60 * w.length + '°)', f0: 2, g0: 5 },
  { name: 'The words in the letters a and b', short: 'Two letters', els: ['', 'a', 'b', 'aa', 'ab', 'ba', 'bb'], nf: w => w, say: w => w || 'the empty word', f0: 4, g0: 5 },
];
// g after f: f is followed first, so its letters are met first. nf writes the result in the monoid's standard form.
export const compose = (m, g, f) => MON[m].nf(f + g);
// A loop from the object back to itself, as a petal: t runs from 0 to 1 along it.
const petal = (dir, len) => (t, out) => { const a = dir + 1.2 * (t - 0.5), r = len * Math.sin(Math.PI * t); return out.set(O.x + r * Math.cos(a), 0, O.z + r * Math.sin(a)); };
export default {
  id: 'monoid-as-category', group: 'Category theory', title: 'A monoid is a category', blurb: 'One object, and every element is a loop on it.',
  create(k) {
    const s = { m: 0, f: 'rr', g: 'rrrrr', gf: 'r', fg: 'r' }, v = new V3(), w = new V3(); k.ball(C.white, 0.1).position.copy(O); k.label('the one object', '#9aa3b2', { size: 0.5, wide: 3, px: 64, upright: true }).position.set(0, 0, O.z - 0.34);
    const loop = (dir, len, col, name) => {
      const at = petal(dir, len), pts = []; for (let i = 0; i < 48; i++) { at(i / 48, v); at((i + 1) / 48, w); pts.push(v.x, v.y, v.z, w.x, w.y, w.z); } k.add(k.segs(pts, col));
      k.arrow(col, { shaft: 0.02, head: 0.2, headR: 0.08 }).set(at(0.86, v), at(0.94, w)); k.label(name, css(col), { size: 0.8, wide: 2 }).position.copy(at(0.5, v)).add(w.set(0.34 * Math.cos(dir), 0, 0.26 * Math.sin(dir) + 0.02));
      const beads = Array.from({ length: 5 }, () => k.ball(C.white, 0.075));
      return { beads, show(word) { beads.forEach((b, i) => { b.visible = i < word.length; if (b.visible) { at((i + 1) / (word.length + 1), b.position); b.material.color.setHex(BEAD[word[i]]); } }); } };
    };
    const lf = loop(Math.PI * 13 / 12, 1.35, C.blue, 'f'), lg = loop(-Math.PI / 12, 1.35, C.pink, 'g'), lc = loop(Math.PI / 2, 1.15, C.yellow, 'g ∘ f');
    const rf = k.rail(new V3(-1.9, Y0, 0), new V3(-0.3, Y0, 0)), rg = k.rail(new V3(0.3, Y0, 0), new V3(1.9, Y0, 0)), n = () => MON[s.m].els.length - 1;
    const snap = r => h => h.p.copy(r.at(Math.round(r.t(h.p) * n()) / n()));
    const hf = k.handle(rf.at(0.4), C.blue, { radius: 0.11, constrain: rf.constrain, onRelease: snap(rf) }), hg = k.handle(rg.at(1), C.pink, { radius: 0.11, constrain: rg.constrain, onRelease: snap(rg) });
    const nf = k.label('f', css(C.blue), { size: 0.7 }), ng = k.label('g', css(C.pink), { size: 0.7 }), ticks = Array.from({ length: 14 }, () => k.ball(C.grey, 0.03));
    const load = m => { s.m = m; hf.p.copy(rf.at(MON[m].f0 / n())); hg.p.copy(rg.at(MON[m].g0 / n())); ticks.forEach((t, i) => { const r = i < 7 ? rf : rg, j = i % 7; t.visible = j <= n(); if (t.visible) t.position.copy(r.at(j / n())); }); k.dirty(); };
    load(0);
    return {
      hint: 'Slide the blue ball to choose f and the pink ball to choose g. Read the beads round the yellow loop.',
      buttons: [{ label: () => MON[1 - s.m].short, act: () => load(1 - s.m) }],
      s, hf, hg, rf, rg, lc, lf,
      update() {
        const E = MON[s.m].els, f = E[Math.round(rf.t(hf.p) * n())], g = E[Math.round(rg.t(hg.p) * n())]; if (f !== s.f || g !== s.g) k.dirty();
        s.f = f; s.g = g; s.gf = compose(s.m, g, f); s.fg = compose(s.m, f, g); lf.show(f); lg.show(g); lc.show(s.gf);
        nf.position.set(hf.p.x, Y0, 0.36); ng.position.set(hg.p.x, Y0, 0.36);
      },
      draw(x) {
        const M = MON[s.m], row = (label, word, y, col) => { x.font = 'italic 40px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.font = (s.m && word ? 'italic ' : '') + '40px ' + SERIF; x.fillText('=  ' + M.say(word), 190, y); };
        x.font = '30px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText(M.name, 44, 146);
        row('f', s.f, 204, css(C.blue)); row('g', s.g, 258, css(C.pink)); row('g ∘ f', s.gf, 326, css(C.yellow)); row('f ∘ g', s.fg, 380, '#9aa3b2');
        const all = s.f.length + s.g.length; x.font = '30px ' + SANS; x.fillStyle = s.m && s.gf !== s.fg ? css(C.yellow) : '#e8eaee';
        x.fillText(s.m ? (s.gf === s.fg ? 'For this pair the order does not matter.' : 'The order matters: g ∘ f and f ∘ g are different words.') : all + ' clicks in all' + (all >= 6 ? ', and six of them are a full turn.' : ', fewer than a full turn.'), 44, 438);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Every element is an arrow from the one object back to', 'itself. To compose, go round f and then round g: the', 'beads of f, then the beads of g. The loop with no', s.m ? 'beads is the identity. No bead is ever lost here.' : 'beads is the identity. Six beads drop out together.'].forEach((l, i) => x.fillText(l, 44, 496 + 38 * i));
      },
      reset() { load(0); },
      test(T) {
        const o = {}, W = MON[1].els, H = MON[0].els, ang = u => u.length * Math.PI / 3, shown = l => l.beads.filter(b => b.visible).length;
        const mul = (p, q) => [p[0] * q[0] + p[1] * q[2], p[0] * q[1] + p[1] * q[3], p[2] * q[0] + p[3] * q[2], p[2] * q[1] + p[3] * q[3]], LET = { a: [1, 1, 0, 1], b: [1, 0, 1, 1] }, mat = u => [...u].reduce((p, c) => mul(p, LET[c]), [1, 0, 0, 1]).join();
        T.step(); o.hexagon_start = s.m === 0 && s.f === 'rr' && s.g === 'rrrrr' && s.gf === 'r' && s.fg === 'r' && shown(lc) === 1 && shown(lf) === 2;
        // composing turns against adding their angles, and the order never matters
        o.turns_add_as_angles = H.every(f => H.every(g => { const c = compose(0, g, f); return T.near(Math.cos(ang(f) + ang(g)), Math.cos(ang(c)), 1e-9) && T.near(Math.sin(ang(f) + ang(g)), Math.sin(ang(c)), 1e-9) && c === compose(0, f, g); }));
        o.associative_with_identity = [0, 1].every(m => MON[m].els.every(f => compose(m, '', f) === f && compose(m, f, '') === f && MON[m].els.every(g => MON[m].els.every(h => compose(m, h, compose(m, g, f)) === compose(m, compose(m, h, g), f)))));
        o.every_turn_can_be_undone = H.every(f => H.filter(g => compose(0, g, f) === '').length === 1); o.no_word_can_be_undone = W.every(f => W.every(g => (compose(1, g, f) === '') === (f === '' && g === '')));
        // the words as 2 by 2 whole-number matrices: composing is multiplying, and the 31 words of up to four letters give 31 matrices
        const upTo4 = ['']; for (let i = 0; i < upTo4.length; i++) if (upTo4[i].length < 4) upTo4.push(upTo4[i] + 'a', upTo4[i] + 'b');
        o.words_are_free = upTo4.length === 31 && new Set(upTo4.map(mat)).size === 31 && W.every(f => W.every(g => mat(compose(1, g, f)) === mul(mat(f).split(',').map(Number), mat(g).split(',').map(Number)).join()));
        let differ = 0; for (const f of W) for (const g of W) if (mat(f + g) !== mat(g + f)) differ++; o.order_matters_for_26_pairs = differ === 26 && W.every(f => W.every(g => (compose(1, g, f) !== compose(1, f, g)) === (mat(f + g) !== mat(g + f))));
        T.press(0); T.step(); o.words = s.m === 1 && s.f === 'ab' && s.g === 'ba' && s.gf === 'abba' && s.fg === 'baab' && shown(lc) === 4 && lc.beads.map(b => b.material.color.getHex()).slice(0, 4).join() === [C.white, C.red, C.red, C.white].join();
        T.dragTo(hf, new V3(-9, 0, 1)); T.dragTo(hg, rg.at(0.52)); T.step(); o.identity_arrow = s.f === '' && s.g === 'aa' && s.gf === 'aa' && s.fg === 'aa' && shown(lf) === 0 && T.near(hf.p.x, -1.9) && T.near(hg.p.x, 1.1);
        T.press(0); T.dragTo(hf, rf.at(0.6)); T.dragTo(hg, rg.at(0.62)); T.step(); o.half_turn_twice = s.m === 0 && s.f === 'rrr' && s.g === 'rrr' && s.gf === '' && shown(lc) === 0;
        return o;
      },
    };
  },
};
