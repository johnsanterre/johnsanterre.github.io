// Cosets: a subgroup H of the eight symmetries of a square, and its shifted copies g H. Each copy sits on a shelf
// of its own. The copies never share a member and all have the size of H, so the size of H divides eight.
import { THREE, C, css, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 8, COL = [C.pink, C.blue, C.green, C.red], NONE = [], REST = new V3(-0.2, -0.25, 0.2);
export const NAMES = ['e', 'r', 'r²', 'r³', 'f', 'rf', 'r²f', 'r³f'];
// Symmetry i = k + 4s is "flip s times, then make k quarter turns". The product g h means h first and then g,
// and the rule f r = r⁻¹ f is all that is needed to work it out.
export const mul = (g, h) => { const a = g % 4, s = g >> 2, b = h % 4, t = h >> 2; return (a + (s ? 4 - b : b)) % 4 + 4 * (s ^ t); };
export const SUBS = [[0, 4], [0, 2], [0, 1, 2, 3], [0, 2, 4, 6], [0, 1, 2, 3, 4, 5, 6, 7]];
export const coset = (g, H) => H.map(h => mul(g, h));
// The shelves: the copies g H, listed in the order in which their first members appear.
export const cosets = H => { const out = [], seen = new Set(); for (let g = 0; g < N; g++) if (!seen.has(g)) { const c = coset(g, H); c.forEach(i => seen.add(i)); out.push(c); } return out; };
// The 2 by 2 matrix of symmetry i, as [m00, m01, m10, m11]: a quarter turn k times after the flip x to -x.
const MAT = i => { const c = [1, 0, -1, 0][i % 4], sn = [0, 1, 0, -1][i % 4], f = i >> 2 ? -1 : 1; return [c * f, -sn, sn * f, c]; };
const setText = c => c.length === N ? 'all eight symmetries' : '{' + c.map(i => NAMES[i]).join(', ') + '}';
export default {
  id: 'cosets', group: 'Groups and symmetry', title: 'Cosets', blurb: 'Shifted copies of a subgroup fill the group evenly.',
  create(k) {
    k.refGrid(2);
    const s = { sub: 0, g: 6, H: SUBS[0], parts: [], level: [], coset: [] }, v = new V3(), a = new V3(), b = new V3();
    const plateGeo = new THREE.PlaneGeometry(0.44, 0.44).rotateX(Math.PI / 2), bar = (w, h, x, z) => new THREE.BoxGeometry(w, 0.02, h).translate(x, -0.02, z);
    const glyph = [bar(0.06, 0.3, -0.075, 0), bar(0.17, 0.06, 0.04, 0.12), bar(0.11, 0.06, 0.01, 0)], white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    // one tile for each symmetry: the letter F after that symmetry has moved it. Turns stand in front, flips behind.
    const toks = NAMES.map((name, i) => {
      const grp = new THREE.Group(), pic = new THREE.Group(), m = MAT(i), plate = new THREE.Mesh(plateGeo, new THREE.MeshBasicMaterial({ color: COL[0], transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
      glyph.forEach(g => pic.add(new THREE.Mesh(g, white))); pic.matrixAutoUpdate = false; pic.matrix.set(m[0], 0, m[1], 0, 0, 1, 0, 0, m[2], 0, m[3], 0, 0, 0, 0, 1);
      grp.add(plate, pic); grp.position.set(-1.75 + (i % 4) + (i >> 2) / 2, i < 4 ? -0.45 : 0.45, 0.45); k.add(grp); return { grp, plate, pic, label: k.label(name, '#e8eaee', { size: 0.6, wide: 2 }) };
    });
    const pos = i => toks[i].grp.position, zOf = lv => 0.45 + lv * Math.min(0.9, 1.35 / Math.max(1, s.parts.length - 1));
    const nearest = p => { let best = 0; toks.forEach((t, i) => { if (p.distanceTo(pos(i)) < p.distanceTo(pos(best))) best = i; }); return best; };
    const h = k.handle(new V3(), C.yellow, { radius: 0.12, constrain: w => clampBox(w, 2.2) });
    const arrows = NAMES.map(() => k.arrow(C.yellow, { shaft: 0.02, head: 0.16, headR: 0.055 })), lines = COL.map(c => k.dyn(16, c, 0.9));
    function load(n) { s.sub = n; s.H = SUBS[n]; s.coset = coset(s.g, s.H); s.parts = cosets(s.H).map(c => c.sort((p, q) => p - q)); s.parts.forEach((c, lv) => c.forEach(i => { s.level[i] = lv; toks[i].plate.material.color.setHex(COL[lv]); })); k.dirty(); }
    load(0);
    return {
      hint: 'Hold the yellow ball by any tile to shift the subgroup by that symmetry. The button changes the subgroup.',
      buttons: [{ label: () => 'Next subgroup', act: () => load((s.sub + 1) % SUBS.length) }],
      s, h, toks, arrows,
      update(dt) {
        toks.forEach((t, i) => { t.grp.position.z += (zOf(s.level[i]) - t.grp.position.z) * (1 - Math.exp(-10 * dt)); t.label.position.copy(t.grp.position).add(v.set(0, -0.06, -0.33)); });
        if (h.held) { const g = nearest(v.copy(h.p).sub(REST)); if (g !== s.g) { s.g = g; s.coset = coset(g, s.H); k.dirty(); } } else h.p.copy(pos(s.g)).add(REST);
        // a yellow arrow carries each member h of H to g h
        arrows.forEach((ar, n) => { ar.visible = n < s.H.length; if (!ar.visible) return ar.set(a, a); a.copy(pos(s.H[n])); b.copy(pos(s.coset[n])); const L = a.distanceTo(b); if (L < 0.6) return ar.set(a, a);
          v.copy(b).sub(a).divideScalar(L); a.addScaledVector(v, 0.24).y -= 0.1; b.addScaledVector(v, -0.24).y -= 0.1; ar.set(a, b); });
        lines.forEach((ln, lv) => { const c = s.parts[lv] || NONE; for (let j = 0; j + 1 < c.length; j++) { ln.put(2 * j, pos(c[j])); ln.put(2 * j + 1, pos(c[j + 1])); } ln.flush(Math.max(0, 2 * (c.length - 1))); });
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 270, y); }, n = s.parts.length, m = s.H.length;
        row('Subgroup H', setText(s.H), 150, css(COL[0])); row('Shift by g', NAMES[s.g], 204, css(C.yellow)); row('Copy g H', setText(s.coset), 258, css(COL[s.level[s.g]]));
        row('Shelves', n + ' × ' + m + ' = ' + n * m, 322);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Each shelf holds one copy of H. The yellow arrows', 'carry each member of H to g times that member:', 'one to one, so every copy has ' + m + (m === 1 ? ' member.' : ' members.'),
          'Two copies never share a member, so the ' + n + (n === 1 ? ' shelf' : ' shelves'), 'of ' + m + ' fill the group exactly: ' + m + ' divides ' + N + '.'].forEach((l, i) => x.fillText(l, 44, 390 + 38 * i));
        x.fillStyle = css(C.yellow); x.fillText(s.H.includes(s.g) ? 'This g is in H, so the shift only reorders H itself.' : 'This g is outside H, so the copy lands on another shelf.', 44, 602);
      },
      reset() { s.g = 6; load(0); toks.forEach((t, i) => { t.grp.position.z = zOf(s.level[i]); }); h.p.copy(pos(6)).add(REST); },
      test(T) {
        const o = {}; T.step(60); const key = c => c.slice().sort((p, q) => p - q).join(), all = [0, 1, 2, 3, 4, 5, 6, 7];
        // An independent group: 2 by 2 matrices multiplied out, with no use of the rule in mul.
        const mm = (A, B) => [A[0] * B[0] + A[1] * B[2], A[0] * B[1] + A[1] * B[3], A[2] * B[0] + A[3] * B[2], A[2] * B[1] + A[3] * B[3]], Rm = [0, -1, 1, 0], Fm = [-1, 0, 0, 1];
        const Mx = all.map(i => { let m = i >> 2 ? Fm : [1, 0, 0, 1]; for (let j = 0; j < i % 4; j++) m = mm(Rm, m); return m; }), idx = m => Mx.findIndex(q => q.join() === m.join());
        o.product_rule_matches_matrices = new Set(Mx.map(m => m.join())).size === N && all.every(g => all.every(hh => idx(mm(Mx[g], Mx[hh])) === mul(g, hh)));
        o.tiles_show_the_matrices = toks.every((t, i) => { const e = t.pic.matrix.elements; return [e[0], e[8], e[2], e[10]].join() === Mx[i].join(); });
        o.subgroups_are_closed = SUBS.every(H => H.includes(0) && H.every(p => H.every(q => H.includes(mul(p, q)))));
        o.copies_equal_or_apart = SUBS.every(H => { const cs = all.map(g => H.map(hh => idx(mm(Mx[g], Mx[hh])))), keys = new Set(cs.map(key));
          return cs.every(c => new Set(c).size === H.length) && cs.every(c => cs.every(d => key(c) === key(d) || !c.some(i => d.includes(i)))) && keys.size * H.length === N && cosets(H).length === keys.size && cosets(H).every(c => keys.has(key(c))); });
        o.starts_with_e_f = s.g === 6 && key(s.coset) === '2,6' && s.parts.length === 4 && h.p.distanceTo(pos(6).clone().add(REST)) < 1e-9;
        const shelves = () => all.every(i => all.every(j => (Math.abs(pos(i).z - pos(j).z) < 1e-3) === (s.level[i] === s.level[j])));
        o.one_shelf_per_copy = shelves() && new Set(all.map(i => pos(i).z.toFixed(2))).size === 4;
        T.dragTo(h, pos(1).clone().add(REST)); T.step(); o.shift_by_r = s.g === 1 && key(s.coset) === '1,5' && arrows[0].head.position.distanceTo(pos(1)) < 0.5 && arrows[1].head.position.distanceTo(pos(5)) < 0.5 && !arrows[2].head.visible;
        T.dragTo(h, pos(4).clone().add(REST)); T.step(); o.shift_inside_H = s.g === 4 && key(s.coset) === key(s.H) && T.near(pos(4).z, pos(0).z);
        let ok = true; const sizes = []; for (let n = 0; n < SUBS.length; n++) { T.press(0); T.step(60); sizes.push(s.H.length); if (s.parts.length * s.H.length !== N || !shelves() || key(s.coset) !== key(s.H.map(hh => idx(mm(Mx[s.g], Mx[hh]))))) ok = false; }
        o.every_subgroup_divides_eight = ok && sizes.join() === '2,4,4,8,2' && s.sub === 0;
        return o;
      },
    };
  },
};
