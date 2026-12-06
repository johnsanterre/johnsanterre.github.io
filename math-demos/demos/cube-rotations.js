// The 24 turns that put a cube back into its own place. Each one is a turn about a line through two opposite
// faces, two opposite edges or two opposite corners. The viewer aims the line, turns the cube about it and
// collects the turns: 9 about face lines, 6 about edge lines, 8 about corner lines, and leaving it alone.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, R = 1.8, HALF = 0.72, START = new V3(-1, -1, 0);
// The 26 directions from the centre of the cube. The number of coordinates that are not zero tells the kind:
// 1 is the middle of a face, 2 the middle of an edge, 3 a corner.
export const DIRS = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) DIRS.push(new V3(x, y, z));
export const KIND = [{ name: 'still' }, { name: 'two opposite faces', word: 'face', turn: 90, order: 4, axes: 3 }, { name: 'two opposite edges', word: 'edge', turn: 180, order: 2, axes: 6 }, { name: 'two opposite corners', word: 'corner', turn: 120, order: 3, axes: 4 }];
export const kindOf = d => Math.abs(d.x) + Math.abs(d.y) + Math.abs(d.z);
export const nearestDir = v => DIRS.reduce((b, d) => v.angleTo(d) < v.angleTo(b) - 1e-9 ? d : b);
export const turnOf = d => new Q().setFromAxisAngle(d.clone().normalize(), KIND[kindOf(d)].turn * Math.PI / 180);
// A position of the cube is named by where its x and y edges point.
export const keyOf = q => [new V3(1, 0, 0), new V3(0, 1, 0)].map(e => e.applyQuaternion(q).toArray().map(c => Math.round(c) + 0).join(',')).join('|');
// Every position that turns about the 26 directions can reach, found by trying each turn from each position.
export const ALL = (() => { const list = [new Q()], seen = new Set([keyOf(list[0])]); for (let i = 0; i < list.length; i++) for (const d of DIRS) { const q = turnOf(d).multiply(list[i]); if (!seen.has(keyOf(q))) { seen.add(keyOf(q)); list.push(q); } } return list; })();
// One position read as a single turn from the start: its angle, and the kind of line it turns about.
export function classify(q) { const deg = Math.round(2 * Math.acos(Math.min(1, Math.abs(q.w))) * 180 / Math.PI); return { deg, kind: deg ? [q.x, q.y, q.z].filter(c => Math.abs(c) > 1e-6).length : 0 }; }
const WORDS = c => c.kind === 0 ? 'as it started' : (c.deg === 90 ? 'quarter turn, ' : c.deg === 120 ? 'third of a turn, ' : 'half turn, ') + KIND[c.kind].word + ' line';
export default {
  id: 'cube-rotations', group: 'Groups and symmetry', title: 'Rotations of a cube', blurb: 'Collect the 24 turns that keep a cube in its place.',
  create(k) {
    const s = { dir: START, kind: 2, tau: 1, now: { deg: 0, kind: 0 }, found: new Set(), tally: [1, 0, 0, 0] };
    const geo = new THREE.BoxGeometry(2 * HALF, 2 * HALF, 2 * HALF), cube = k.add(new THREE.Mesh(geo, [C.red, C.teal, C.green, C.pink, C.blue, C.white].map(c => new THREE.MeshLambertMaterial({ color: c }))));
    cube.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x0c0e12 })));
    k.add(k.segs(Array.from(new THREE.EdgesGeometry(new THREE.BoxGeometry(2 * HALF + 0.02, 2 * HALF + 0.02, 2 * HALF + 0.02)).attributes.position.array), 0xffffff, 0.5));   // the place the cube must return to
    DIRS.forEach(d => k.ball(C.grey, kindOf(d) === 1 ? 0.06 : 0.04).position.copy(d).setLength(R));
    const onSphere = v => { if (v.lengthSq() < 1e-6) v.set(0, 0, 1); return v.setLength(R); };
    const h = k.handle(START.clone().setLength(R), C.yellow, { constrain: onSphere, onRelease: hh => hh.p.copy(s.dir).setLength(R) });
    const axis = k.dyn(2, C.yellow, 0.9), from = new Q(), to = new Q(), v = new V3();
    const note = () => { s.now = classify(to); if (!s.found.has(keyOf(to))) { s.found.add(keyOf(to)); s.tally[s.now.kind]++; } k.dirty(); };
    // One turn about the chosen line, counter-clockwise as seen from the yellow ball. The result is one of the 24.
    function turn() { from.copy(to); const q = turnOf(s.dir).multiply(to), key = keyOf(q); to.copy(ALL.find(a => keyOf(a) === key)); s.tau = 0; note(); }
    const clear = () => { from.identity(); to.identity(); s.tau = 1; s.found = new Set([keyOf(to)]); s.tally = [1, 0, 0, 0]; s.now = classify(to); k.dirty(); }; clear();
    return {
      hint: 'Carry the yellow ball to a face, an edge or a corner to aim the line, then press Turn.',
      buttons: [{ label: () => 'Turn', act: turn }],
      s, h, cube,
      update(dt) {
        const d = nearestDir(h.p); if (d !== s.dir) { s.dir = d; k.dirty(); } s.kind = kindOf(d);
        if (s.tau < 1) { s.tau = Math.min(1, s.tau + dt / 0.6); k.dirty(); }
        cube.quaternion.slerpQuaternions(from, to, s.tau * s.tau * (3 - 2 * s.tau));
        axis.put(0, v.copy(d).setLength(-2.15)); axis.put(1, v.copy(d).setLength(2.15)); axis.flush();
      },
      draw(x) {
        const K = KIND[s.kind], row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 250, y); };
        row('Line', 'through ' + K.name, 150, css(C.yellow)); row('One turn', K.turn + '°, home after ' + K.order, 204, css(C.yellow));
        row('Cube now', WORDS(s.now), 270); row('Found', s.found.size + ' of ' + ALL.length, 324, s.found.size === ALL.length ? css(C.green) : '#e8eaee');
        const n = KIND.map((kd, i) => i ? kd.axes * (kd.order - 1) : 1); x.font = '27px ' + SANS; x.fillStyle = '#9aa3b2';
        x.fillText([1, 2, 3].map(i => KIND[i].word + ' ' + s.tally[i] + ' of ' + n[i]).join(',  ') + ',  still ' + s.tally[0] + ' of ' + n[0], 44, 372);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        [KIND[1].axes + ' face lines with ' + (KIND[1].order - 1) + ' turns each, ' + KIND[2].axes + ' edge lines with ' + (KIND[2].order - 1) + ',',
          KIND[3].axes + ' corner lines with ' + (KIND[3].order - 1) + ' each, and leaving it alone:', n[1] + ' + ' + n[2] + ' + ' + n[3] + ' + ' + n[0] + ' = ' + (n[0] + n[1] + n[2] + n[3]) + '. One turn after another is always',
          'one of these ' + ALL.length + ' again, so together they form a group.'].forEach((l, i) => x.fillText(l, 44, 440 + 38 * i));
        if (s.found.size === ALL.length) { x.fillStyle = css(C.green); x.fillText('You have found every one of them.', 44, 602); }
      },
      reset() { h.p.copy(START).setLength(R); clear(); },
      test(T) {
        const o = {}; T.step(); o.starts_on_an_edge_line = s.kind === 2 && s.found.size === 1 && T.near(h.p.length(), R);
        // An independent list: the 3 by 3 matrices with one ±1 in each row and column and determinant +1.
        const mats = [], P = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
        for (const p of P) for (let sg = 0; sg < 8; sg++) { const m = [0, 1, 2].map(r => [0, 1, 2].map(c => p[r] === c ? (sg >> r & 1 ? -1 : 1) : 0));
          const det = m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]); if (det === 1) mats.push(m); }
        const mkey = m => [0, 1].map(c => [m[0][c], m[1][c], m[2][c]].join(',')).join('|'), keys = new Set(ALL.map(keyOf));
        o.twenty_four_matrices = mats.length === 24 && ALL.length === 24 && keys.size === 24 && mats.every(m => keys.has(mkey(m)));
        // The angle of each turn must agree with the trace of its matrix: trace = 1 + 2 cos(angle).
        o.angles_match_traces = mats.every(m => { const c = classify(ALL.find(a => keyOf(a) === mkey(m))); return T.near(1 + 2 * Math.cos(c.deg * Math.PI / 180), m[0][0] + m[1][1] + m[2][2], 1e-9); });
        const count = [0, 0, 0, 0]; ALL.forEach(a => count[classify(a).kind]++); o.sorted_1_9_6_8 = count.join() === '1,9,6,8' && ALL.filter(a => classify(a).deg === 90).length === 6;
        const home = keyOf(new Q()), runs = d => { T.dragTo(h, d.clone().multiplyScalar(3)); let n = 0; do { T.press(0); n++; } while (keyOf(to) !== home && n < 9); return n; };
        o.face_line_four = runs(new V3(0, 0, 1)) === 4 && s.kind === 1 && T.near(h.p.z, R) && s.tally[1] === 3;
        o.edge_line_two = runs(new V3(1, 0, 1)) === 2 && s.kind === 2; o.corner_line_three = runs(new V3(1, -1, 1)) === 3 && s.kind === 3 && s.tally[3] === 2;
        T.dragTo(h, new V3(0.3, 0.2, 9), false); o.ball_on_sphere = T.near(h.p.length(), R) && s.dir.z === 1 && s.kind === 1; T.release(); o.snaps_to_line = h.p.distanceTo(new V3(0, 0, R)) < 1e-9;
        DIRS.forEach(runs); o.all_found = s.found.size === 24 && s.tally.join() === '1,9,6,8';
        T.press(0); T.step(60); o.turn_ends_in_place = s.tau === 1 && keys.has(keyOf(cube.quaternion)) && cube.quaternion.angleTo(to) < 1e-9;
        return o;
      },
    };
  },
};
