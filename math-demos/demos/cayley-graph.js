// Cayley graph of the six symmetries of a triangle. Each dot is one position of the triangle. A blue arrow turns
// it a third of a turn (r) and a red arrow flips it (f). Walking along arrows multiplies the moves, so a word in
// r and f is a walk, and two words that end on the same dot are the same symmetry.
import { THREE, C, css, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, RING = 1.15, ZT = 1.6, ZB = 0.5, TRI = 0.25, OUT = 1.45, CORNER = [C.pink, C.green, C.white];
export const NAMES = ['e', 'r', 'r²', 'f', 'rf', 'r²f'], GEN = [{ name: 'r', color: C.blue }, { name: 'f', color: C.red }, { name: 'r⁻¹', color: C.blue }];
const SAY = ['the starting position', 'a third of a turn', 'two thirds of a turn', 'a flip', 'a turn, then a flip', 'two turns, then a flip'];
// Dot i = k + 3s stands for "turn k times, then flip s times". One more move g (0 is r, 1 is f, 2 is r backwards)
// leads to another dot by the rule f r = r⁻¹ f, with no geometry involved.
export const step = (i, g) => { const k = i % 3, s = (i - k) / 3; return g === 1 ? k + 3 * (1 - s) : (k + (g === 0 ? 1 : 2) * (s ? 2 : 1)) % 3 + 3 * s; };
// The same moves as reshuffles of the triangle's three places (0 at the top, then counter-clockwise).
const MOVE = [p => (p + 1) % 3, p => (3 - p) % 3, p => (p + 2) % 3];
export const permOf = word => [0, 1, 2].map(p => word.reduce((q, g) => MOVE[g](q), p));
export const WORDS = [[], [0], [0, 0], [1], [0, 1], [0, 0, 1]], PERM = WORDS.map(permOf);
const ang = i => -5 * Math.PI / 6 + TWO * (i % 3) / 3, P = [0, 1, 2, 3, 4, 5].map(i => new V3(RING * Math.cos(ang(i)), RING * Math.sin(ang(i)), i < 3 ? ZT : ZB));
const mid = i => new V3(OUT * Math.cos(ang(i)), OUT * Math.sin(ang(i)), P[i].z), place = j => new V3(TRI * Math.cos(Math.PI / 2 + TWO * j / 3), 0, TRI * Math.sin(Math.PI / 2 + TWO * j / 3));
export default {
  id: 'cayley-graph', group: 'Groups and symmetry', title: 'Cayley graph', blurb: 'Walk a word in r and f and see where it ends.',
  create(k) {
    k.refGrid(2);
    const s = { at: 0, word: [], cand: -1 }, outline = [], t = new V3(), a = new V3(), b = new V3();
    const dots = P.map(p => { const d = k.ball(C.grey, 0.07); d.position.copy(p); return d; });
    // beside each dot, the triangle in that position: the three corner colours sit where that symmetry sends them
    const tris = P.map((p, i) => { const c = mid(i); [0, 1, 2].forEach(j => { const u = place(j).add(c), w = place((j + 1) % 3).add(c); outline.push(u.x, u.y, u.z, w.x, w.y, w.z); });
      k.label(NAMES[i], '#e8eaee', { size: 0.62, wide: 2 }).position.copy(c).add(t.set(0, 0, i < 3 ? 0.46 : -0.36));
      return CORNER.map((col, j) => { const m = k.ball(col, 0.07); m.position.copy(place(PERM[i][j])).add(c); return m; }); });
    k.add(k.segs(outline, 0x9aa3b2, 0.8));
    // one blue arrow and one red arrow leave every dot
    P.forEach((p, i) => [0, 1].forEach(g => { const q = P[step(i, g)], ar = k.arrow(GEN[g].color, { shaft: 0.022, head: 0.17, headR: 0.06 });
      t.copy(q).sub(p).normalize(); const side = g ? new V3(-Math.sin(ang(i)), Math.cos(ang(i)), 0).multiplyScalar(i < 3 ? 0.06 : -0.06) : new V3();
      ar.set(a.copy(p).addScaledVector(t, 0.15).add(side), b.copy(q).addScaledVector(t, -0.15).add(side)); }));
    const reach = v => { for (let g = 0; g < 3; g++) if (v.distanceTo(P[step(s.at, g)]) < 0.5) return g; return -1; };
    const walk = g => { s.word.push(g); if (s.word.length > 200) s.word = WORDS[s.at].concat([g]); s.at = step(s.at, g); k.dirty(); };
    const h = k.handle(P[0], C.yellow, { radius: 0.14, constrain: v => clampBox(v, 2.2), onRelease: hh => { const g = reach(hh.p); if (g >= 0) walk(g); } });
    return {
      hint: 'Carry the yellow ball along an arrow to the next dot and let go, or press a button to follow an arrow.',
      buttons: [{ label: () => 'Follow r', act: () => walk(0) }, { label: () => 'Follow f', act: () => walk(1) }],
      s, h, tris,
      update(dt) {
        const g = h.held ? reach(h.p) : -1, cand = g < 0 ? -1 : step(s.at, g); if (cand !== s.cand) { s.cand = cand; k.dirty(); }
        if (!h.held) h.p.lerp(P[s.at], 1 - Math.exp(-14 * dt));
        dots.forEach((d, i) => d.scale.setScalar(i === cand ? 2 : 1));
      },
      draw(x) {
        x.font = '40px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Word', 44, 150); let X = 200; const shown = s.word.slice(-9);
        if (!shown.length) { x.fillStyle = '#9aa3b2'; x.fillText('no letters yet', X, 150); } else if (s.word.length > 9) { x.fillStyle = '#9aa3b2'; x.fillText('…', X, 150); X += 44; }
        for (const g of shown) { x.fillStyle = css(GEN[g].color); x.fillText(GEN[g].name, X, 150); X += x.measureText(GEN[g].name).width + 12; }
        x.fillStyle = '#e8eaee'; x.fillText('Ends at', 44, 212); x.fillStyle = css(C.yellow); x.fillText(NAMES[s.at], 200, 212); x.font = '30px ' + SANS; x.fillText(SAY[s.at], 320, 209);
        x.fillStyle = '#9aa3b2'; x.fillText(s.cand >= 0 ? 'Let go here to add ' + GEN[[0, 1, 2].find(g => step(s.at, g) === s.cand)].name + ' and reach ' + NAMES[s.cand] + '.' : s.word.length + (s.word.length === 1 ? ' letter walked.' : ' letters walked.'), 44, 268);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Each dot is one position of the triangle. A blue arrow', 'turns it a third of a turn (r). A red arrow flips it (f).', 'Following arrows multiplies the moves, so a word of', 'any length ends on one of the six dots.'].forEach((l, i) => x.fillText(l, 44, 340 + 38 * i));
        if (s.at === 0 && s.word.length) { x.fillStyle = css(C.green); x.fillText('This word brings the triangle home: it equals e.', 44, 520); }
        else if (s.word.length > WORDS[s.at].length) { x.fillText('This word and the shorter word ' + NAMES[s.at] + ' end on the same', 44, 520); x.fillText('dot, so they are the same symmetry.', 44, 558); }
      },
      reset() { s.at = 0; s.word = []; s.cand = -1; h.p.copy(P[0]); k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.starts_at_e = s.at === 0 && s.word.length === 0 && h.p.distanceTo(P[0]) < 1e-6;
        // Every word of up to six letters: walking the arrows must agree with composing the reshuffles of the corners.
        let agree = true, n = 0; const go = w => w.reduce((i, g) => step(i, g), 0);
        for (let len = 0; len <= 6; len++) for (let c = 0; c < 3 ** len; c++) { const w = []; for (let j = 0, m = c; j < len; j++, m = Math.floor(m / 3)) w.push(m % 3); if (PERM[go(w)].join() !== permOf(w).join()) agree = false; n++; }
        o.arrows_multiply = agree && n === 1093 && new Set(PERM.map(p => p.join())).size === 6;
        o.relations = go([0, 0, 0]) === 0 && go([1, 1]) === 0 && go([0, 1, 0, 1]) === 0 && go([0, 2]) === 0 && go([0, 1]) !== go([1, 0]);
        // The little triangles, checked with 2 by 2 matrices: r turns the plane by 120 degrees, f sends x to -x.
        const c3 = Math.cos(TWO / 3), s3 = Math.sin(TWO / 3), M = [([x, z]) => [c3 * x - s3 * z, s3 * x + c3 * z], ([x, z]) => [-x, z]];
        o.pictures_match_matrices = tris.every((tri, i) => tri.every((m, j) => { const p0 = place(j), q = WORDS[i].reduce((v, g) => M[g](v), [p0.x, p0.z]), c = mid(i); return T.near(m.position.x - c.x, q[0], 1e-9) && T.near(m.position.z - c.z, q[1], 1e-9); }));
        T.press(0); T.press(1); o.buttons_walk = s.at === 4 && s.word.join() === '0,1'; T.step(40); o.ball_follows = h.p.distanceTo(P[4]) < 0.01;
        T.dragTo(h, P[3]); o.drag_adds_r = s.at === 3 && s.word.join() === '0,1,0' && permOf(s.word).join() === PERM[3].join();
        T.step(40); T.dragTo(h, P[1]); o.no_arrow_no_step = s.at === 3 && s.word.length === 3; T.step(40); o.ball_returns = h.p.distanceTo(P[3]) < 0.01;
        T.dragTo(h, P[4]); o.against_a_blue_arrow = s.at === 4 && s.word[3] === 2 && permOf(s.word).join() === PERM[4].join();
        T.step(40); T.dragTo(h, P[1]); T.step(40); T.dragTo(h, P[0]); o.home_again = s.at === 0 && s.word.length === 6 && permOf(s.word).join() === '0,1,2';
        return o;
      },
    };
  },
};
