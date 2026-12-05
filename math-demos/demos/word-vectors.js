// Word vector arithmetic: words as points, placed so that one direction means royal, one means female and one
// means young. "king − man + woman" lands nearest "queen". These ten positions are made up to show the idea;
// real embeddings learn hundreds of directions from text.
import { THREE, C, css, fmt, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3;
export const WORDS = { man: [-1.1, -0.2, -0.5], woman: [1.1, -0.2, -0.5], king: [-1.1, 0.2, 1.2], queen: [1.1, 0.2, 1.2], boy: [-0.9, -1.6, -0.9], girl: [0.9, -1.6, -0.9], prince: [-0.9, -1.0, 0.9], princess: [0.9, -1.0, 0.9], uncle: [-1.2, 1.4, -0.3], aunt: [1.2, 1.4, -0.3] };
const NAMES = Object.keys(WORDS), PRESETS = [['king', 'man', 'woman'], ['prince', 'boy', 'girl'], ['aunt', 'woman', 'man'], ['queen', 'king', 'prince']];
export function nearest(v, skip = []) { let best = null, bd = Infinity; for (const w of NAMES) { if (skip.includes(w)) continue; const d = v.distanceTo(new V3(...WORDS[w])); if (d < bd) { bd = d; best = w; } } return { word: best, d: bd }; }
export default {
  id: 'word-vectors', group: 'ML: data and probability', title: 'Word vector arithmetic', blurb: 'king − man + woman lands next to queen.',
  create(k) {
    k.refGrid(2);
    const s = { pi: 0, a: '', b: '', c: '', res: new V3(), near: null };
    for (const w of NAMES) { k.ball(0x9aa3b2, 0.06).position.set(...WORDS[w]); const l = k.label(w, '#c3c9d3', { size: 0.55, wide: 2, px: 60, upright: true }); l.position.set(WORDS[w][0], WORDS[w][1], WORDS[w][2] + 0.22); }
    const COLS = [C.yellow, C.blue, C.green], fit = v => clampBox(v, 2);
    const hs = PRESETS[0].map((w, i) => k.handle(new V3(...WORDS[w]), COLS[i], { radius: 0.13, constrain: fit, onRelease: h => { const n = nearest(h.p); h.p.set(...WORDS[n.word]); } }));
    const off1 = k.arrow(C.pink, { shaft: 0.025, head: 0.18, headR: 0.07 }), off2 = k.arrow(C.pink, { shaft: 0.025, head: 0.18, headR: 0.07, opacity: 0.6 }), res = k.ball(C.pink, 0.11), ring = k.dyn(2, C.pink, 0.6);
    return {
      hint: 'Drop the yellow, blue or green ball on a word; it snaps there. Pink is yellow − blue + green.',
      buttons: [{ label: () => PRESETS[(s.pi + 1) % PRESETS.length].join(' · '), act: () => { s.pi = (s.pi + 1) % PRESETS.length; PRESETS[s.pi].forEach((w, i) => hs[i].p.set(...WORDS[w])); } }],
      s, hs,
      update() {
        [s.a, s.b, s.c] = hs.map(h => nearest(h.p).word); s.res.copy(hs[0].p).sub(hs[1].p).add(hs[2].p); res.position.copy(s.res);
        s.near = nearest(s.res, [s.a, s.b, s.c]); off1.set(hs[1].p, hs[0].p); off2.set(hs[2].p, s.res); ring.put(0, s.res); ring.put(1, new V3(...WORDS[s.near.word])); ring.flush(2); k.dirty();
      },
      draw(x) {
        x.font = '40px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText(s.a, 44, 150); x.fillStyle = '#e8eaee'; x.fillText('−', 230, 150); x.fillStyle = css(C.blue); x.fillText(s.b, 270, 150); x.fillStyle = '#e8eaee'; x.fillText('+', 450, 150); x.fillStyle = css(C.green); x.fillText(s.c, 490, 150);
        x.font = '52px ' + SERIF; x.fillStyle = css(C.pink); x.fillText('≈ ' + (s.near ? s.near.word : ''), 44, 240);
        x.font = '32px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Miss distance  ' + fmt(s.near ? s.near.d : 0), 44, 300);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The pink arrows are the same step taken twice: from', 'blue to yellow, then from green to the answer. In this', 'made-up space the step from man to king means royal.', 'Real models learn such directions from how words', 'are used, in hundreds of dimensions.'].forEach((l, i) => x.fillText(l, 44, 380 + 38 * i));
      },
      reset() { s.pi = 0; PRESETS[0].forEach((w, i) => hs[i].p.set(...WORDS[w])); k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.king_queen = s.near.word === 'queen' && s.near.d < 1e-9;
        T.press(0); T.step(); o.prince_princess = s.near.word === 'princess';
        T.dragTo(hs[2], new V3(...WORDS.uncle).add(new V3(0.1, 0.05, 0))); T.step(); o.snaps = hs[2].p.distanceTo(new V3(...WORDS.uncle)) < 1e-9 && s.c === 'uncle';
        return o;
      },
    };
  },
};
