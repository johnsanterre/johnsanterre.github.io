// Equivalent, not isomorphic. A groupoid G with five objects in two connected pieces, and its skeleton: one object
// for each piece, with the same loops. The functor R that squeezes each piece to its one object matches the arrows
// between any two objects one to one, so the two are equivalent as categories, yet 5 objects cannot pair off with 2.
import { THREE, C, css, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, PIECE = [0, 0, 0, 1, 1], ORDER = [2, 1], HUE = [C.yellow, C.green];   // the piece of each object of G; the number of loops at an object of each piece
const POS = [[-1.8, 0.5, 1.0], [-0.5, -0.5, 0.95], [-1.15, 0.5, 1.9], [0.75, 0, 1.2], [1.8, 0, 1.65]].map(p => new V3(...p)), LOW = [new V3(-1.15, 0, -0.9), new V3(1.25, 0, -0.9)];
// An arrow is [from, to, g]. In G it joins two objects of one piece; in the skeleton it is a loop at the piece's one object.
export const arrowsG = () => { const out = []; PIECE.forEach((p, x) => PIECE.forEach((q, y) => { if (p === q) for (let g = 0; g < ORDER[p]; g++) out.push([x, y, g]); })); return out; };
export const arrowsS = () => { const out = []; ORDER.forEach((m, o) => { for (let g = 0; g < m; g++) out.push([o, o, g]); }); return out; };
// h after f, or null when f does not end where h starts.
export const afterG = (h, f) => (f[1] === h[0] ? [f[0], h[1], (f[2] + h[2]) % ORDER[PIECE[f[0]]]] : null), afterS = (h, f) => (f[1] === h[0] ? [f[0], h[1], (f[2] + h[2]) % ORDER[f[0]]] : null);
// A choice of one object in each piece, and of an arrow t(x) from every object x to the chosen one (twist is its third entry).
export const CHOICE = [{ rep: [0, 3], twist: [0, 1, 0, 0, 0] }, { rep: [1, 4], twist: [0, 0, 1, 0, 0] }, { rep: [2, 3], twist: [0, 0, 0, 0, 0] }];
export const t = (c, x) => [x, c.rep[PIECE[x]], c.twist[x]];
export const R = (c, f) => [PIECE[f[0]], PIECE[f[1]], (c.twist[f[0]] + f[2] + c.twist[f[1]]) % ORDER[PIECE[f[0]]]];   // t(y) after f after the inverse of t(x)
export const I = (c, f) => [c.rep[f[0]], c.rep[f[1]], f[2]];
// The cardinality of a groupoid as [top, bottom] of a fraction: each piece counts one over the number of loops at one of its objects.
export function cardinality(arrows) { const pieces = {}, loops = {}; for (const f of arrows) { pieces[f[0]] = Math.min(pieces[f[0]] ?? f[0], f[1]); if (f[0] === f[1]) loops[f[0]] = (loops[f[0]] || 0) + 1; }
  let top = 0, bot = 1; for (const x in pieces) if (pieces[x] === +x) { top = top * loops[x] + bot; bot *= loops[x]; } const g = (a, b) => (b ? g(b, a % b) : a), d = g(top, bot); return [top / d, bot / d, Object.keys(pieces).filter(x => pieces[x] === +x).length]; }
export default {
  id: 'skeleton', group: 'Groupoids', title: 'Equivalent, not isomorphic', blurb: 'Five objects squeezed to two, with nothing lost.',
  create(k) {
    const s = { x: 0, y: 1, pick: 0, homG: [], homS: [] }, G = arrowsG(), S = arrowsS(), v = new V3(), w = new V3(), d = new V3(); let seen = '';
    const dot = (p, r) => k.ball(C.white, r).position.copy(p), ring = (p, r) => { const m = k.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.016, 6, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: C.grey }))); m.position.set(p.x, p.y, p.z + r); return m; };
    // every arrow of both groupoids, faintly: a small ring for an identity, a large ring for the other loop, a line for an arrow and its inverse
    const lines = []; POS.forEach((p, x) => { dot(p, 0.08); POS.forEach((q, y) => { if (x < y && PIECE[x] === PIECE[y]) for (let g = 0; g < ORDER[PIECE[x]]; g++) { const o = ORDER[PIECE[x]] > 1 ? (g ? -0.09 : 0.09) : 0; d.copy(q).sub(p).normalize(); lines.push(p.x - d.z * o, p.y, p.z + d.x * o, q.x - d.z * o, q.y, q.z + d.x * o); } }); });
    k.add(k.segs(lines, 0x9aa3b2, 0.55)); LOW.forEach(p => dot(p, 0.1));
    const ringsG = POS.map((p, x) => [ring(p, 0.15), ORDER[PIECE[x]] > 1 ? ring(p, 0.27) : null]), ringsS = LOW.map((p, o) => [ring(p, 0.19), ORDER[o] > 1 ? ring(p, 0.34) : null]);
    const down = k.dyn(2 * POS.length, C.teal, 0.55), up = k.dyn(2 * LOW.length, 0xffffff, 0.95), ars = HUE.map(c => k.arrow(c, { shaft: 0.03, head: 0.24, headR: 0.085 }));
    k.label('G', '#e8eaee', { size: 1 }).position.set(-2.1, 0, 2.1); k.label('skeleton', '#e8eaee', { size: 0.8, wide: 2 }).position.set(0.05, 0, -1.2); k.label('R', css(C.teal), { size: 0.8 }).position.set(-1.75, 0, 0.1); k.label('I', '#e8eaee', { size: 0.8 }).position.set(1.62, 0, -0.35);
    const nearest = p => POS.reduce((b, q, i) => (q.distanceTo(p) < POS[b].distanceTo(p) ? i : b), 0), OFF = [new V3(-0.13, -0.3, 0), new V3(0.13, -0.3, 0)];
    const hx = k.handle(new V3(), C.blue, { radius: 0.14, constrain: p => clampBox(p, 2.1), onRelease: h => h.p.copy(POS[nearest(h.p)]).add(OFF[0]) }), hy = k.handle(new V3(), C.pink, { radius: 0.14, constrain: p => clampBox(p, 2.1), onRelease: h => h.p.copy(POS[nearest(h.p)]).add(OFF[1]) });
    const lx = k.label('x', css(C.blue), { size: 0.7 }), ly = k.label('y', css(C.pink), { size: 0.7 }), load = () => { hx.p.copy(POS[0]).add(OFF[0]); hy.p.copy(POS[1]).add(OFF[1]); s.pick = 0; k.dirty(); };
    load();
    return {
      hint: 'Put the blue ball and the pink ball on objects of G. Their arrows light up above, and R of them below.',
      buttons: [{ label: () => 'Other way back', act: () => { s.pick = (s.pick + 1) % CHOICE.length; } }],
      s, hx, hy, POS, ars,
      update() {
        s.x = nearest(hx.p); s.y = nearest(hy.p); lx.position.copy(hx.p).add(v.set(-0.22, 0, 0.2)); ly.position.copy(hy.p).add(v.set(0.22, 0, 0.2));
        if (seen === [s.x, s.y, s.pick].join()) return; seen = [s.x, s.y, s.pick].join(); const c = CHOICE[s.pick];
        s.homG = G.filter(f => f[0] === s.x && f[1] === s.y); s.homS = S.filter(f => f[0] === PIECE[s.x] && f[1] === PIECE[s.y]);
        ringsG.concat(ringsS).flat().forEach(m => m && m.material.color.setHex(0x59616f)); ars.forEach(a => { a.visible = false; a.set(POS[0], POS[0]); });
        for (const f of s.homG) { const img = R(c, f); ringsS[img[0]][img[2]].material.color.setHex(HUE[f[2]]);        // each arrow from x to y, and its image below in the same colour
          if (s.x === s.y) ringsG[s.x][f[2]].material.color.setHex(HUE[f[2]]); else { const o = s.homG.length > 1 ? (f[2] ? -0.09 : 0.09) * (s.x < s.y ? 1 : -1) : 0, a = ars[f[2]]; d.copy(POS[s.y]).sub(POS[s.x]).normalize(); a.visible = true; a.set(v.copy(POS[s.x]).addScaledVector(d, 0.14).add(w.set(-d.z * o, -0.02, d.x * o)), w.add(POS[s.y]).addScaledVector(d, -0.14)); } }
        POS.forEach((p, x) => { down.put(2 * x, p); down.put(2 * x + 1, LOW[PIECE[x]]); }); down.flush(); c.rep.forEach((x, o) => { up.put(2 * o, v.copy(LOW[o]).setY(-0.03)); up.put(2 * o + 1, w.copy(POS[x]).setY(POS[x].y - 0.03)); }); up.flush(); k.dirty();
      },
      draw(x) {
        const cg = cardinality(G), cs = cardinality(S), fr = c => (c[1] === 1 ? String(c[0]) : c[0] + '/' + c[1]), row = (label, a, b, y) => { x.font = '36px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(label, 44, y); x.fillText(a, 430, y); x.fillText(b, 590, y); };
        x.font = '28px ' + SANS; x.fillStyle = '#9aa3b2'; x.fillText('G', 430, 136); x.fillText('skeleton', 590, 136);
        row('Objects', String(POS.length), String(LOW.length), 182); row('Arrows', String(G.length), String(S.length), 228); row('Connected pieces', String(cg[2]), String(cs[2]), 274); row('Cardinality', fr(cg), fr(cs), 320);
        x.font = '34px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('Arrows from x to y in G', 44, 380); x.fillText(String(s.homG.length), 590, 380); x.fillText('Arrows from R(x) to R(y) below', 44, 426); x.fillText(String(s.homS.length), 590, 426);
        x.font = '27px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.homG.length ? ['R (teal) sends each object to the one object of its', 'piece, and matches the arrows from x to y one to one', 'with the arrows from R(x) to R(y): the same colours.']
          : ['x and y lie in different pieces, so no arrow joins', 'them, and none joins R(x) to R(y). R (teal) matches', 'the arrows between any two objects one to one.']).concat(['With a way back I (white), which the button changes,', 'that makes an equivalence of categories. It is not an', 'isomorphism: that would pair ' + POS.length + ' objects off with ' + LOW.length + '.']).forEach((l, i) => x.fillText(l, 44, 468 + 30 * i));
      },
      reset: load,
      test(T) {
        const o = {}, put = (h, i) => { T.dragTo(h, POS[i].clone().add(new V3(0.1, -0.2, 0.1))); T.step(); }, eq = (a, b) => !!a && !!b && a.join() === b.join(), has = (list, f) => list.some(a => eq(a, f));
        // the laws of a groupoid, tried on every arrow, pair and triple
        const groupoid = (A, after) => A.every(f => { const id0 = [f[0], f[0], 0], id1 = [f[1], f[1], 0], back = A.find(b => eq(after(b, f), id0));
          return has(A, id0) && has(A, id1) && eq(after(f, id0), f) && eq(after(id1, f), f) && back && eq(after(f, back), id1) && A.every(h => { const hf = after(h, f); return (hf !== null) === (f[1] === h[0]) && (!hf || (has(A, hf) && A.every(m => !after(m, h) || eq(after(m, hf), after(after(m, h), f))))); }); });
        T.step(); o.both_are_groupoids = groupoid(G, afterG) && groupoid(S, afterS) && G.length === 22 && S.length === 3;
        // R for every choice: it keeps identities and composites, it is one to one and onto between any two objects, and it reaches every object below
        let functor = true, fullFaithful = true, onto = true, inverse = true;
        for (const c of CHOICE) { for (const f of G) { if (f[0] === f[1] && f[2] === 0 && R(c, f)[2] !== 0) functor = false; for (const h of G) { const hf = afterG(h, f); if (hf && !eq(R(c, hf), afterS(R(c, h), R(c, f)))) functor = false; }
            // the white lines: t(y) after f equals I(R(f)) after t(x), which makes I after R naturally isomorphic to the identity of G
            if (!eq(afterG(t(c, f[1]), f), afterG(I(c, R(c, f)), t(c, f[0])))) inverse = false; }
          for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) { const from = G.filter(f => f[0] === x && f[1] === y), to = S.filter(f => f[0] === PIECE[x] && f[1] === PIECE[y]), img = new Set(from.map(f => R(c, f).join())); if (img.size !== from.length || from.length !== to.length || !to.every(f => img.has(f.join()))) fullFaithful = false; }
          if (![0, 1].every(q => G.some(f => R(c, f)[0] === q)) || !S.every(f => eq(R(c, I(c, f)), f))) onto = false; }
        o.R_is_a_functor = functor; o.one_to_one_on_arrows_between_objects = fullFaithful; o.reaches_every_object_and_has_an_inverse_up_to_isomorphism = onto && inverse;
        // counted directly: an object's piece is everything it has an arrow to, and it weighs one over its number of loops
        const direct = A => { const obs = [...new Set(A.map(f => f[0]))]; return obs.reduce((sum, x) => sum + 1 / (A.filter(f => f[0] === x).length), 0); }, cg = cardinality(G), cs = cardinality(S);
        o.same_cardinality_different_object_count = T.near(direct(G), 1.5, 1e-12) && T.near(direct(S), 1.5, 1e-12) && cg.join() === '3,2,2' && cs.join() === '3,2,2' && POS.length !== LOW.length;
        o.start = s.x === 0 && s.y === 1 && s.homG.length === 2 && s.homS.length === 2 && ars[0].visible && ars[1].visible;
        put(hy, 3); o.different_pieces_no_arrows = s.y === 3 && s.homG.length === 0 && s.homS.length === 0 && !ars[0].visible && hy.p.distanceTo(POS[3].clone().add(OFF[1])) < 1e-9;
        put(hx, 4); o.one_arrow_in_the_plain_piece = s.homG.length === 1 && s.homS.length === 1 && ars[0].visible && !ars[1].visible; put(hx, 3); o.loops_at_one_object = s.x === 3 && s.homG.length === 1 && eq(s.homG[0], [3, 3, 0]);
        put(hx, 0); put(hy, 1); const before = R(CHOICE[s.pick], s.homG[0]).join(); T.press(0); T.step(); o.the_match_depends_on_the_choice = s.pick === 1 && before === '0,0,1' && R(CHOICE[1], s.homG[0]).join() === '0,0,0' && s.homS.length === 2;
        return o;
      },
    };
  },
};
