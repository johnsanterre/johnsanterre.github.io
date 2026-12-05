// A functor keeps composition. The six symmetries of a triangle are six abstract arrows on one object, with a
// rule for composing them. The functor turns each arrow into a rotation of space, and composing two arrows
// first and then turning gives the same rotation as turning twice.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, RAD = 1.0, CORNER = [0, 1, 2].map(i => new V3(RAD * Math.sin(2 * Math.PI * i / 3), -RAD * Math.cos(2 * Math.PI * i / 3), 0));
const Z = new V3(0, 0, 1), turn = (axis, a) => new Q().setFromAxisAngle(axis.clone().normalize(), a);
const EL = [
  { name: 'e', words: 'leave it', q: new Q() }, { name: 'r', words: 'turn 120°', q: turn(Z, 2 * Math.PI / 3) }, { name: 'r²', words: 'turn 240°', q: turn(Z, 4 * Math.PI / 3) },
  { name: 'a', words: 'flip about red', q: turn(CORNER[0], Math.PI) }, { name: 'b', words: 'flip about green', q: turn(CORNER[1], Math.PI) }, { name: 'c', words: 'flip about blue', q: turn(CORNER[2], Math.PI) },
];
// Each arrow as a reshuffle of the three corners, read off its rotation: corner i goes to place perm[i].
for (const e of EL) e.perm = CORNER.map(c => { const p = c.clone().applyQuaternion(e.q); return CORNER.findIndex(d => d.distanceTo(p) < 1e-6); });
// The composite g after f, found from the reshuffles alone, with no rotation involved.
export const compose = (g, f) => { const perm = EL[f].perm.map(i => EL[g].perm[i]); return EL.findIndex(e => e.perm.every((v, i) => v === perm[i])); };
const N = EL.length;
export default {
  id: 'functor', group: 'Category theory', title: 'A functor keeps composition', blurb: 'Six abstract arrows become six rotations of a triangle.',
  create(k) {
    k.refGrid(2);
    const s = { f: 1, g: 3, gf: 0, fg: 0, err: 0, tau: 2, play: false };
    function tri(x, ghost) {
      const grp = new THREE.Group(), geo = new THREE.CylinderGeometry(RAD, RAD, 0.1, 3).rotateX(Math.PI / 2), mat = c => new THREE.MeshLambertMaterial({ color: c, transparent: ghost, opacity: ghost ? 0.25 : 1 });
      grp.add(new THREE.Mesh(geo, [mat(C.grey), mat(C.yellow), mat(C.teal)])); [C.red, C.green, C.blue].forEach((c, i) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: c, transparent: ghost, opacity: ghost ? 0.35 : 1 })); b.position.copy(CORNER[i]); grp.add(b); });
      grp.position.set(x, 0.2, ghost ? 0.03 : 0.75); k.add(grp); return grp;   // the faint copy on the floor is the starting position
    }
    const two = tri(-1.35, false), one = tri(1.35, false); tri(-1.35, true); tri(1.35, true);
    const rf = k.rail(new V3(-2.1, -2.5, 0), new V3(-0.3, -2.5, 0)), rg = k.rail(new V3(0.3, -2.5, 0), new V3(2.1, -2.5, 0));
    const hf = k.handle(rf.at(s.f / (N - 1)), C.blue, { constrain: rf.constrain }), hg = k.handle(rg.at(s.g / (N - 1)), C.pink, { constrain: rg.constrain });
    const lf = k.label('f', css(C.blue), { size: 0.8 }), lg = k.label('g', css(C.pink), { size: 0.8 }), I = new Q(), q = new Q(), w = new Q();
    k.label('f, then g', '#e8eaee', { size: 0.8, wide: 3, px: 64 }).position.set(-1.35, 0.2, 1.95); k.label('g ∘ f in one turn', '#e8eaee', { size: 0.8, wide: 3, px: 64 }).position.set(1.35, 0.2, 1.95);
    return {
      hint: 'Slide the blue ball to choose f and the pink ball to choose g. Each rail holds the six arrows e, r, r², a, b, c.',
      buttons: [{ label: () => s.play ? 'Playing' : 'Play', act: () => { s.play = true; s.tau = 0; } }],
      s,
      update(dt) {
        const f = Math.round(rf.t(hf.p) * (N - 1)), g = Math.round(rg.t(hg.p) * (N - 1)); if (f !== s.f || g !== s.g) { s.f = f; s.g = g; s.tau = 2; s.play = false; k.dirty(); }
        s.gf = compose(s.g, s.f); s.fg = compose(s.f, s.g);
        // The functor law, checked on the rotations themselves: turning by f and then by g against turning once by the composite.
        q.copy(EL[s.g].q).multiply(EL[s.f].q); s.err = 1 - Math.abs(q.dot(EL[s.gf].q));
        if (s.play) { s.tau = Math.min(2, s.tau + dt / 1.1); if (s.tau >= 2) { s.play = false; k.dirty(); } }
        if (s.tau <= 1) two.quaternion.copy(I).slerp(EL[s.f].q, s.tau); else two.quaternion.copy(w.copy(I).slerp(EL[s.g].q, s.tau - 1)).multiply(EL[s.f].q);
        one.quaternion.copy(I).slerp(EL[s.gf].q, s.tau / 2);
        lf.position.set(hf.p.x, hf.p.y, 0.42); lg.position.set(hg.p.x, hg.p.y, 0.42);
      },
      draw(x) {
        const row = (label, e, y, col) => { x.font = 'italic 42px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.font = '42px ' + SERIF; x.fillText('= ' + EL[e].name, 190, y); x.font = '30px ' + SANS; x.fillText(EL[e].words, 330, y - 3); };
        row('f', s.f, 152, css(C.blue)); row('g', s.g, 210, css(C.pink)); row('g ∘ f', s.gf, 290, css(C.yellow)); row('f ∘ g', s.fg, 348, '#9aa3b2');
        x.font = '30px ' + SANS; x.fillStyle = s.gf === s.fg ? '#c3c9d3' : css(C.yellow); x.fillText(s.gf === s.fg ? 'For this pair the order does not matter.' : 'The order matters: g ∘ f and f ∘ g are different arrows.', 44, 410);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText('g ∘ f is worked out from the corner colours alone.', 44, 470); x.fillText('The left triangle turns by f and then by g. The right', 44, 518); x.fillText('one makes the single turn the functor gives to g ∘ f.', 44, 556);
        x.fillStyle = s.err < 1e-9 ? css(C.green) : css(C.red); x.fillText(s.err < 1e-9 ? 'They finish in the same position: F(g)F(f) = F(g ∘ f).' : 'They differ by ' + fmt(s.err, 4), 44, 606);
      },
      reset() { s.play = false; s.tau = 2; hf.p.copy(rf.at(1 / (N - 1))); hg.p.copy(rg.at(3 / (N - 1))); k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.r_then_a = s.f === 1 && s.g === 3 && s.gf !== s.fg && s.gf >= 3 && s.err < 1e-12 && two.quaternion.angleTo(one.quaternion) < 1e-6;
        let law = true, closed = true, order = 0; for (let f = 0; f < N; f++) for (let g = 0; g < N; g++) { const c = compose(g, f); if (c < 0) closed = false; else if (1 - Math.abs(new Q().copy(EL[g].q).multiply(EL[f].q).dot(EL[c].q)) > 1e-12) law = false; if (compose(g, f) !== compose(f, g)) order++; }
        o.law_for_all_36 = law && closed; o.eighteen_pairs_depend_on_order = order === 18; o.r_three_times = compose(1, compose(1, 1)) === 0 && compose(3, 3) === 0;
        T.dragTo(hf, rf.at(1)); T.dragTo(hg, rg.at(0)); T.step(); o.rail_ends = s.f === 5 && s.g === 0 && s.gf === 5 && s.fg === 5;
        T.press(0); o.play_starts = s.play && s.tau < 0.1; T.step(60); o.half_way = s.tau > 0.5 && s.tau < 1.5; T.step(120); o.play_ends_together = !s.play && s.tau === 2 && two.quaternion.angleTo(one.quaternion) < 1e-6;
        return o;
      },
    };
  },
};
