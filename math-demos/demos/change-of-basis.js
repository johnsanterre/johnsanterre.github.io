// Change of basis: one fixed vector and a basis the viewer moves. The vector stays where it is, but the three numbers
// that describe it change, because they count steps along the new basis vectors. The skewed grid is the new basis's grid.
import { THREE, C, css, fmt, latticePoints, axesPoints, softSnap, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, COL = [C.green, C.red, C.blue], NAME = ['b₁', 'b₂', 'b₃'], VEC = [1.5, 1, 1], R2 = Math.SQRT1_2;
const BASES = [{ name: 'The standard basis', m: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }, { name: 'A stretched basis', m: [[2, 0, 0], [0, 0.5, 0], [0, 0, 1]] },
  { name: 'A skewed basis', m: [[1, 0, 0], [1, 1, 0], [0, 0.5, 1]] }, { name: 'A turned basis', m: [[R2, R2, 0], [-R2, R2, 0], [0, 0, 1]] }];
export const det3 = (a, b, c) => a.x * (b.y * c.z - c.y * b.z) - b.x * (a.y * c.z - c.y * a.z) + c.x * (a.y * b.z - b.y * a.z);
// The coordinates of v in the basis b1, b2, b3, by Cramer's rule; null when the three vectors do not form a basis.
export function coords(b1, b2, b3, v) { const D = det3(b1, b2, b3); return Math.abs(D) < 1e-3 ? null : [det3(v, b2, b3) / D, det3(b1, v, b3) / D, det3(b1, b2, v) / D]; }
export default {
  id: 'change-of-basis', group: 'Linear algebra', title: 'Change of basis', blurb: 'The vector stays put; its coordinates change.',
  create(k) {
    k.refGrid(2);
    const xf = new THREE.Group(); xf.matrixAutoUpdate = false; k.add(xf); xf.add(k.segs(latticePoints(1), C.grid, 0.3), k.segs(axesPoints(1), 0xffffff, 0.45));
    const hs = BASES[0].m.map((c, n) => k.handle(new V3(...c), COL[n], { constrain: v => softSnap(v.clampLength(0.3, 2.2)) }));
    const arrows = COL.map(c => k.arrow(c)), labels = NAME.map((t, n) => k.label(t, css(COL[n]), { size: 0.85 }));
    const V = new V3(...VEC), O = new V3(), av = k.arrow(C.yellow, { shaft: 0.045, headR: 0.12 }), lv = k.label('v', css(C.yellow)), tipBall = k.ball(C.yellow, 0.07);
    const steps = COL.map(c => k.arrow(c, { shaft: 0.016, head: 0.14, headR: 0.05, opacity: 0.95 })), P = [0, 1, 2, 3].map(() => new V3()), d = new V3();
    av.set(O, V); lv.position.copy(V).addScaledVector(d.copy(V).normalize(), 0.36); tipBall.position.copy(V);
    const s = { c: VEC.slice(), name: BASES[0].name, ex: 0 }; let anim = null;
    const goTo = i => { s.ex = (i + BASES.length) % BASES.length; anim = { from: hs.map(h => h.p.clone()), to: BASES[s.ex].m.map(c => new V3(...c)), t: 0 }; s.name = BASES[s.ex].name; };
    return {
      hint: 'Grab a ball to move a basis vector. The thin arrows walk from the origin to the tip of v along the new basis.',
      buttons: [{ label: () => 'Next basis', act: () => goTo(s.ex + 1) }],
      s, hs, P, goTo,
      update(dt) {
        if (hs.some(h => h.held)) { anim = null; s.name = 'Your own basis'; }
        if (anim) { anim.t += dt; const u = Math.min(1, anim.t / 1.4), e = u * u * (3 - 2 * u); hs.forEach((h, n) => h.p.lerpVectors(anim.from[n], anim.to[n], e)); if (u >= 1) anim = null; }
        const [a, b, c] = hs.map(h => h.p); xf.matrix.set(a.x, b.x, c.x, 0, a.y, b.y, c.y, 0, a.z, b.z, c.z, 0, 0, 0, 0, 1); xf.matrixWorldNeedsUpdate = true;
        s.c = coords(a, b, c, V);
        // the walk: c1 steps along b1, then c2 along b2, then c3 along b3
        P[0].set(0, 0, 0); hs.forEach((h, n) => { P[n + 1].copy(P[n]); if (s.c) P[n + 1].addScaledVector(h.p, s.c[n]); steps[n].visible = !!s.c; steps[n].set(P[n], P[n + 1]); });
        hs.forEach((h, n) => { arrows[n].set(O, h.p); d.copy(h.p).normalize(); labels[n].position.copy(h.p).addScaledVector(d, 0.36); });
        k.dirty();
      },
      draw(x) {
        x.fillStyle = '#9aa3b2'; x.font = '30px ' + SANS; x.fillText(s.name, 44, 122);
        x.font = '34px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText('v in the standard basis', 44, 184);
        x.font = '44px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('(' + VEC.map(t => fmt(t)).join(', ') + ')', 44, 240);
        x.font = '34px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText('v in the basis b₁, b₂, b₃', 44, 312);
        x.font = '44px ' + SERIF; let X = 44; const put = (t, col) => { x.fillStyle = col; x.fillText(t, X, 368); X += x.measureText(t).width; };
        if (s.c) { put('(', '#e8eaee'); s.c.forEach((t, n) => { put(fmt(t), css(COL[n])); put(n < 2 ? ', ' : ')', '#e8eaee'); }); } else put('not defined', css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const msg = s.c ? ['The yellow arrow has not moved. The new numbers say', 'how many steps of each basis vector reach its tip:', 'v = ' + s.c.map((t, n) => (n ? (t < 0 ? '− ' : '+ ') : (t < 0 ? '−' : '')) + fmt(Math.abs(t)) + ' ' + NAME[n]).join(' ') + '.', 'A longer basis vector needs fewer steps, so its', 'coordinate gets smaller.']
          : ['The three vectors lie in one plane, so they are not', 'a basis. Their steps cannot leave that plane, and', 'v cannot be reached.'];
        msg.forEach((l, i) => x.fillText(l, 44, 436 + 38 * i));
      },
      reset() { anim = null; s.ex = 0; s.name = BASES[0].name; hs.forEach((h, n) => h.p.set(...BASES[0].m[n])); k.dirty(); },
      test(T) {
        const o = {}, [a, b, c] = hs.map(h => h.p), rebuilt = () => new V3().addScaledVector(a, s.c[0]).addScaledVector(b, s.c[1]).addScaledVector(c, s.c[2]).distanceTo(V) < 1e-9;
        const is = (c1, c2, c3) => T.near(s.c[0], c1, 1e-6) && T.near(s.c[1], c2, 1e-6) && T.near(s.c[2], c3, 1e-6);
        T.step(); o.standard_basis_gives_v = is(...VEC) && rebuilt();
        T.dragTo(hs[0], new V3(2, 0, 0)); T.step(); o.longer_vector_smaller_number = is(0.75, 1, 1) && s.name === 'Your own basis';
        T.dragTo(hs[0], new V3(1.2, 0.3, -0.4)); T.dragTo(hs[1], new V3(-0.7, 1.1, 0.2)); T.dragTo(hs[2], new V3(0.3, -0.2, 1.3)); T.step(); o.steps_rebuild_v = rebuilt() && P[3].distanceTo(V) < 1e-9 && !is(...VEC);
        // an independent solve: the coordinates are B⁻¹ v, with the inverse taken by three.js
        const inv = new THREE.Matrix3().set(a.x, b.x, c.x, a.y, b.y, c.y, a.z, b.z, c.z).invert(), w = V.clone().applyMatrix3(inv); o.matches_inverse_matrix = is(w.x, w.y, w.z);
        T.press(0); T.step(100); o.stretched = s.ex === 1 && is(0.75, 2, 1); T.press(0); T.step(100); o.skewed = s.ex === 2 && is(1, 0.5, 1) && rebuilt();
        T.press(0); T.step(100); o.turned_keeps_length = is(2.5 * R2, -0.5 * R2, 1) && T.near(Math.hypot(...s.c), V.length(), 1e-9);
        T.dragTo(hs[2], new V3(1, -1, 0)); T.step(); o.flat_is_no_basis = s.c === null && Math.abs(det3(a, b, c)) < 1e-9;
        o.v_never_moved = V.distanceTo(new V3(...VEC)) === 0 && tipBall.position.distanceTo(V) === 0;
        return o;
      },
    };
  },
};
