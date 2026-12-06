// Orbits and stabilizers: the 24 turns of a cube act on a mark on its surface. The pink balls are every place the
// mark can be carried to (its orbit). The turns that leave the mark where it is form its stabilizer. However the
// mark is placed, the number of places times the number of turns that keep it is 24.
import { THREE, C, css, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, HALF = 0.95, SNAP = 0.16, EPS = 1e-6, START = [-0.3, -HALF, 0.45];
const NAME = ['an ordinary point', 'the middle of a face', 'the middle of an edge', 'a corner'], WHY = ['Only leaving the cube alone keeps an ordinary point.', ' turns about the line through this face keep it.', ' turns keep it: none, and a half turn about its line.', ' turns about the line through this corner keep it.'];
// The 24 turns as whole-number matrices: coordinate i of the result is sign[i] times coordinate perm[i], and
// the determinant (the parity of perm times the three signs) must be +1 for a turn rather than a mirror image.
export const ALL = []; [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]].forEach((perm, n) => { for (let sg = 0; sg < 8; sg++) { const sign = [0, 1, 2].map(i => sg >> i & 1 ? -1 : 1); if (sign[0] * sign[1] * sign[2] * (n < 3 ? 1 : -1) === 1) ALL.push({ perm, sign }); } });
const part = (v, i) => i === 0 ? v.x : i === 1 ? v.y : v.z;
export const apply = (g, v, out = new V3()) => out.set(g.sign[0] * part(v, g.perm[0]), g.sign[1] * part(v, g.perm[1]), g.sign[2] * part(v, g.perm[2]));
// The orbit is counted by the different places reached; the stabilizer by the turns that send p to itself.
export function orbitSize(p) { const seen = []; for (const g of ALL) { const q = apply(g, p); if (!seen.some(r => r.distanceTo(q) < EPS)) seen.push(q); } return seen.length; }
export const stabSize = p => ALL.filter(g => apply(g, p).distanceTo(p) < EPS).length;
// The 26 special places: the middles of the 6 faces and 12 edges, and the 8 corners.
const SPECIAL = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) SPECIAL.push(new V3(x, y, z).multiplyScalar(HALF));
export function onCube(v) { const m = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)); if (m < 1e-6) v.set(0, 0, HALF); else v.multiplyScalar(HALF / m); for (const sp of SPECIAL) if (v.distanceTo(sp) < SNAP) v.copy(sp); return v; }
const kindOf = p => { const sp = SPECIAL.find(q => q.distanceTo(p) < EPS); return sp ? Math.round((Math.abs(sp.x) + Math.abs(sp.y) + Math.abs(sp.z)) / HALF) : 0; };
export default {
  id: 'orbit-stabilizer', group: 'Groups and symmetry', title: 'Orbits and stabilizers', blurb: 'Places reached times turns that keep it is 24.',
  create(k) {
    const s = { kind: 0, orbit: 24, stab: 1, tau: 1, turns: 0 }, geo = new THREE.BoxGeometry(2 * HALF, 2 * HALF, 2 * HALF), from = new Q(), to = new Q(), q = new Q(), v = new V3();
    const cube = k.add(new THREE.Mesh(geo, [C.red, C.teal, C.green, C.grey, C.blue, C.white].map(c => new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: 0.42, depthWrite: false }))));
    cube.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xffffff })));
    const dots = ALL.map(() => k.ball(C.pink, 0.065)), axis = k.dyn(2, C.yellow, 0.9);
    const h = k.handle(new V3(...START), C.yellow, { radius: 0.13, constrain: onCube });
    // The button makes the next turn that keeps the mark: a turn about the line through it, by one part of a full turn.
    function turn() { if (s.stab < 2) return; from.copy(to); to.premultiply(q.setFromAxisAngle(v.copy(h.p).normalize(), 2 * Math.PI / s.stab)).normalize(); s.tau = 0; s.turns++; }
    return {
      hint: 'Slide the yellow mark over the cube. It snaps to the middle of a face, the middle of an edge and a corner.',
      buttons: [{ label: () => s.stab > 1 ? 'Turn, keep mark' : 'No turn keeps it', act: turn }],
      s, h, cube, dots,
      update(dt) {
        ALL.forEach((g, i) => apply(g, h.p, dots[i].position)); let orbit = 0, stab = 0; const kind = kindOf(h.p);
        dots.forEach((d, i) => { if (d.position.distanceTo(h.p) < EPS) stab++; if (!dots.some((e, j) => j < i && e.position.distanceTo(d.position) < EPS)) orbit++; });   // count the pink balls that differ, and those on the mark
        if (kind !== s.kind || orbit !== s.orbit || stab !== s.stab) { s.kind = kind; s.orbit = orbit; s.stab = stab; k.dirty(); }
        if (s.tau < 1) { s.tau = Math.min(1, s.tau + dt / 0.7); k.dirty(); } cube.quaternion.slerpQuaternions(from, to, s.tau * s.tau * (3 - 2 * s.tau));
        axis.put(0, v.copy(h.p).setLength(-2.1)); axis.put(1, v.copy(h.p).setLength(2.1)); axis.flush(stab > 1 ? 2 : 0);
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 470, y); };
        x.font = '36px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('The mark is ' + NAME[s.kind] + '.', 44, 150);
        row('Places it can reach', String(s.orbit), 212, css(C.pink)); row('Turns that keep it there', String(s.stab), 266);
        x.font = '46px ' + SERIF; x.fillStyle = s.orbit * s.stab === ALL.length ? css(C.green) : css(C.red); x.fillText(s.orbit + ' × ' + s.stab + ' = ' + s.orbit * s.stab, 44, 340);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The pink balls are every place the ' + ALL.length + ' turns of the cube', 'can carry the yellow mark. Two turns carry it to the', 'same place exactly when they differ by a turn that', 'keeps it, so the ' + ALL.length + ' turns share out evenly over the', 'places.'].forEach((l, i) => x.fillText(l, 44, 408 + 38 * i));
        x.fillStyle = css(C.yellow); x.fillText((s.kind ? s.stab : '') + WHY[s.kind], 44, 606);
      },
      reset() { h.p.set(...START); from.identity(); to.identity(); s.tau = 1; s.turns = 0; k.dirty(); },
      test(T) {
        const o = {}; T.step(); const at = (x, y, z) => { T.dragTo(h, new V3(x, y, z)); T.step(); return [s.kind, s.orbit, s.stab].join() + (s.orbit === orbitSize(h.p) && s.stab === stabSize(h.p) ? '' : ' mismatch'); }, key = p => p.toArray().map(c => c.toFixed(6)).join();
        o.ordinary_point_24_by_1 = s.kind === 0 && s.orbit === 24 && s.stab === 1 && new Set(dots.map(d => key(d.position))).size === 24;
        // An independent list of the turns: every product of quarter turns about x and about y, as quaternions.
        const gens = [new Q().setFromAxisAngle(new V3(1, 0, 0), Math.PI / 2), new Q().setFromAxisAngle(new V3(0, 1, 0), Math.PI / 2)], w = new V3(0.1, 0.2, 0.3), img = qq => key(w.clone().applyQuaternion(qq)), list = [new Q()], seen = new Set([img(list[0])]);
        for (let i = 0; i < list.length; i++) for (const g of gens) { const qq = g.clone().multiply(list[i]); if (!seen.has(img(qq))) { seen.add(img(qq)); list.push(qq); } }
        o.same_24_turns_as_quaternions = list.length === 24 && ALL.length === 24 && ALL.every(g => seen.has(key(apply(g, w)))) && new Set(ALL.map(g => key(apply(g, w)))).size === 24;
        o.face_6_by_4 = at(0.2, -3, 0.1) === '1,6,4' && h.p.distanceTo(new V3(0, -HALF, 0)) < 1e-12; o.edge_12_by_2 = at(3, 0.1, 3.2) === '2,12,2'; o.corner_8_by_3 = at(-2, 2.1, 1.9) === '3,8,3' && T.near(h.p.length(), HALF * Math.sqrt(3));
        const r = rng(12); let all24 = true; for (let i = 0; i < 200; i++) { const p = onCube(new V3(r() - 0.5, r() - 0.5, r() - 0.5)); if (orbitSize(p) * stabSize(p) !== 24 || Math.abs(Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) - HALF) > 1e-9) all24 = false; }
        o.product_24_at_200_random_places = all24;
        // The turns that keep a face middle are closed under doing one after another: they form a group of their own.
        const p = new V3(0, 0, HALF), stab = ALL.filter(g => apply(g, p).distanceTo(p) < EPS); o.keeping_turns_form_a_group = stab.length === 4 && stab.every(a => stab.every(b => apply(a, apply(b, p)).distanceTo(p) < EPS && stab.some(c => apply(c, w).distanceTo(apply(a, apply(b, w))) < EPS)));
        at(0.1, 0.2, 5); const mark = h.p.clone(); T.press(0); T.step(60); o.turn_keeps_the_mark = s.turns === 1 && s.tau === 1 && h.p.distanceTo(mark) < 1e-12 && mark.clone().applyQuaternion(cube.quaternion).distanceTo(mark) < 1e-9 && T.near(cube.quaternion.angleTo(new Q()), Math.PI / 2, 1e-6);
        T.press(0); T.press(0); T.press(0); T.step(60); o.four_turns_come_home = T.near(Math.abs(cube.quaternion.w), 1, 1e-9);
        at(2, 1, 5); T.press(0); T.step(5); o.ordinary_point_no_turn = s.kind === 0 && s.stab === 1 && s.turns === 4 && s.orbit === 24;
        return o;
      },
    };
  },
};
