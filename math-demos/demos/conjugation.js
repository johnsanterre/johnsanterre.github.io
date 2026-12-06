// Conjugation: g h g⁻¹ is the turn h as it looks after the whole cube has been moved by g. Its line is the line
// of h carried along by g, and its angle is the same, so a turn about a face line can only become another turn
// about a face line, and likewise for edge lines and corner lines.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, RAD = Math.PI / 180, R = 1.75, HALF = 0.62, O = new V3(), H0 = new V3(1, -1, 1), G0 = new V3(0, 0, 1);
// The 26 directions from the centre of the cube: a face middle (one coordinate not zero), an edge middle (two) or
// a corner (three). Each stands for one turn, counter-clockwise as seen from that direction.
export const DIRS = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) DIRS.push(new V3(x, y, z));
const LINE = ['', 'face line', 'edge line', 'corner line'], TURN = [0, 90, 180, 120];
export const kindOf = d => Math.abs(d.x) + Math.abs(d.y) + Math.abs(d.z);
export const nearestDir = v => DIRS.reduce((b, d) => v.angleTo(d) < v.angleTo(b) - 1e-9 ? d : b);
export const turnOf = d => new Q().setFromAxisAngle(d.clone().normalize(), TURN[kindOf(d)] * RAD);
export const conj = (g, h) => g.clone().multiply(h).multiply(g.clone().invert());            // g h g⁻¹: undo g, do h, do g
// A turn read back from its quaternion: the angle, the direction of its line, and the kind of line.
export function read(q) { const axis = new V3(q.x, q.y, q.z).multiplyScalar(q.w < 0 ? -1 : 1), deg = Math.round(2 * Math.acos(Math.min(1, Math.abs(q.w))) / RAD); if (axis.lengthSq() > 1e-12) axis.normalize(); return { deg, axis, kind: [axis.x, axis.y, axis.z].filter(c => Math.abs(c) > 1e-6).length }; }
const same = (a, b) => Math.abs(a.dot(b)) > 1 - 1e-9, say = r => (r.deg === 90 ? 'quarter turn, ' : r.deg === 120 ? 'third of a turn, ' : 'half turn, ') + LINE[r.kind];
export default {
  id: 'conjugation', group: 'Groups and symmetry', title: 'Conjugation', blurb: 'The same turn seen from a moved point of view.',
  create(k) {
    const s = { h: null, g: null, tau: 1, qh: new Q(), qg: new Q(), qr: new Q(), res: null, target: new V3(), rel: '', size: 0 }, geo = new THREE.BoxGeometry(2 * HALF, 2 * HALF, 2 * HALF), v = new V3(), q = new Q(), sweepTip = new V3();
    k.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: C.grey, transparent: true, opacity: 0.4, depthWrite: false }))); k.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xffffff })));
    DIRS.forEach(d => k.ball(C.grey, 0.04).position.copy(d).setLength(R));
    const onSphere = w => { if (w.lengthSq() < 1e-6) w.set(0, 0, 1); return w.setLength(R); };
    const hH = k.handle(H0.clone().setLength(R), C.blue, { radius: 0.13, constrain: onSphere, onRelease: hh => { hh.p.copy(s.h).setLength(R); s.tau = 0; } });
    const hG = k.handle(G0.clone().setLength(R), C.pink, { radius: 0.13, constrain: onSphere, onRelease: hh => { hh.p.copy(s.g).setLength(R); s.tau = 0; } });
    const opt = { shaft: 0.03, head: 0.22, headR: 0.08 }, aH = k.arrow(C.blue, opt), aG = k.arrow(C.pink, opt), aR = k.arrow(C.green, opt), aS = k.arrow(C.blue, { ...opt, opacity: 0.45 }), arc = k.dyn(33, C.pink, 0.9, true);
    const tags = [k.label('h', css(C.blue), { size: 0.7 }), k.label('g', css(C.pink), { size: 0.7 }), k.label('g h g⁻¹', css(C.green), { size: 0.7, wide: 2 })];
    function choose(dh, dg) {
      s.h = dh; s.g = dg; s.qh.copy(turnOf(dh)); s.qg.copy(turnOf(dg)); s.qr.copy(conj(s.qg, s.qh)); s.res = read(s.qr); s.target.copy(dh).normalize().applyQuaternion(s.qg);
      s.rel = same(s.qr, s.qh) ? 'same' : same(s.qr, s.qh.clone().invert()) ? 'back' : 'other';
      // every turn that h can become: g h g⁻¹ for each of the turns g
      const seen = []; for (const d of DIRS) { const c = conj(turnOf(d), s.qh); if (!seen.some(e => same(e, c))) seen.push(c); } s.size = seen.length; k.dirty();
    }
    choose(H0, G0);
    return {
      hint: 'Blue ball: the turn h. Pink ball: the turn g. Each turns counter-clockwise as seen from its arrow tip.',
      buttons: [{ label: () => 'Play', act: () => { s.tau = 0; } }],
      s, hH, hG, sweepTip,
      update(dt) {
        const dh = nearestDir(hH.p), dg = nearestDir(hG.p); if (dh !== s.h || dg !== s.g) { choose(dh, dg); s.tau = 1; }
        if (s.tau < 1) s.tau = Math.min(1, s.tau + dt / 1.3);
        aH.set(O, v.copy(s.h).setLength(R - 0.16)); tags[0].position.copy(s.h).setLength(R + 0.3); aG.set(O, v.copy(s.g).setLength(R - 0.16)); tags[1].position.copy(s.g).setLength(R + 0.3);
        aR.set(O, v.copy(s.target).setLength(R - 0.16)); tags[2].position.copy(s.target).setLength(R + 0.34).z -= 0.16;
        // g carries the line of h round its own line: the pink arc, and the pale blue arrow that rides along it
        const ax = v.copy(s.g).normalize(), ang = TURN[kindOf(s.g)] * RAD, e = s.tau * s.tau * (3 - 2 * s.tau);
        for (let i = 0; i <= 32; i++) { q.setFromAxisAngle(ax, ang * i / 32); arc.put(i, sweepTip.copy(s.h).setLength(R).applyQuaternion(q)); } arc.flush();
        q.setFromAxisAngle(ax, ang * e); sweepTip.copy(s.h).setLength(R - 0.16).applyQuaternion(q); aS.visible = s.tau < 1; aS.set(O, sweepTip);
      },
      draw(x) {
        const row = (label, text, y, col) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 210, y); };
        row('h', say(read(s.qh)), 150, css(C.blue)); row('g', say(read(s.qg)), 204, css(C.pink)); row('g h g⁻¹', say(s.res), 258, css(C.green));
        x.font = '30px ' + SANS; x.fillStyle = css(C.yellow);
        x.fillText(s.rel === 'same' ? 'Here g h g⁻¹ is h itself: g and h commute.' : s.rel === 'back' ? 'g turns the line of h end over end: h backwards.' : 'Same angle, same kind of line, a different line.', 44, 318);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['g h g⁻¹ means: undo g, do h, then do g again. It is the', 'turn h as it looks once the whole cube has been', 'moved by g. Its line is the line of h carried along by g', '(the pink arc), and its angle is the angle of h.',
          'So h can only become one of the ' + s.size + ' turns of its', 'own kind: ' + say(read(s.qh)) + '.'].forEach((l, i) => x.fillText(l, 44, 384 + 38 * i));
      },
      reset() { hH.p.copy(H0).setLength(R); hG.p.copy(G0).setLength(R); choose(H0, G0); s.tau = 1; },
      test(T) {
        const o = {}; T.step();
        // Independent: 3 by 3 matrices from the axis-and-angle formula, multiplied out as G H Gᵀ.
        const rod = (a, deg) => { const u = a.clone().normalize(), c = Math.cos(deg * RAD), sn = Math.sin(deg * RAD), t = 1 - c, { x, y, z } = u; return [[t * x * x + c, t * x * y - sn * z, t * x * z + sn * y], [t * x * y + sn * z, t * y * y + c, t * y * z - sn * x], [t * x * z - sn * y, t * y * z + sn * x, t * z * z + c]]; };
        const mm = (A, B) => A.map((r, i) => r.map((_, j) => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j])), tr = A => A[0].map((_, j) => A.map(r => r[j])), eq = (A, B) => A.every((r, i) => r.every((c, j) => Math.abs(c - B[i][j]) < 1e-9));
        const mv = (A, d) => new V3(A[0][0] * d.x + A[0][1] * d.y + A[0][2] * d.z, A[1][0] * d.x + A[1][1] * d.y + A[1][2] * d.z, A[2][0] * d.x + A[2][1] * d.y + A[2][2] * d.z), ofQ = qq => { const e = new THREE.Matrix4().makeRotationFromQuaternion(qq).elements; return [[e[0], e[4], e[8]], [e[1], e[5], e[9]], [e[2], e[6], e[10]]]; };
        o.starts_corner_by_face = s.res.deg === 120 && s.res.kind === 3 && s.target.distanceTo(new V3(1, 1, 1).normalize()) < 1e-9 && s.rel === 'other' && s.size === 8;
        let carried = true, kept = true; for (const dg of DIRS) for (const dh of DIRS) { const G = rod(dg, TURN[kindOf(dg)]), H = rod(dh, TURN[kindOf(dh)]), M = mm(mm(G, H), tr(G)), c = conj(turnOf(dg), turnOf(dh)), r = read(c);
          if (!eq(ofQ(c), M) || !eq(M, rod(mv(G, dh), TURN[kindOf(dh)]))) carried = false; if (r.kind !== kindOf(dh) || r.deg !== TURN[kindOf(dh)] || Math.abs(M[0][0] + M[1][1] + M[2][2] - H[0][0] - H[1][1] - H[2][2]) > 1e-9) kept = false; }
        o.line_is_carried_by_g_for_all_676 = carried; o.kind_and_angle_never_change = kept;
        const size = d => { const seen = []; for (const g of DIRS) { const M = mm(mm(rod(g, TURN[kindOf(g)]), rod(d, TURN[kindOf(d)])), tr(rod(g, TURN[kindOf(g)]))); if (!seen.some(e => eq(e, M))) seen.push(M); } return seen.length; };
        o.class_sizes_6_6_8 = size(new V3(0, 0, 1)) === 6 && size(new V3(1, 1, 0)) === 6 && size(new V3(1, 1, 1)) === 8;
        T.dragTo(hH, new V3(5, 0.2, 0.1), false); o.ball_on_sphere = T.near(hH.p.length(), R) && s.h.x === 1 && kindOf(s.h) === 1; T.release(); o.snaps = hH.p.distanceTo(new V3(R, 0, 0)) < 1e-9 && s.tau === 0;
        T.step(); o.quarter_x_seen_from_quarter_z = eq(ofQ(s.qr), rod(new V3(0, 1, 0), 90)) && s.target.distanceTo(new V3(0, 1, 0)) < 1e-9 && s.rel === 'other' && s.size === 6;
        T.dragTo(hG, new V3(0, 3, 3)); T.step(); o.end_over_end_gives_h_backwards = kindOf(s.g) === 2 && s.rel === 'back' && s.target.distanceTo(new V3(-1, 0, 0)) < 1e-9 && eq(ofQ(s.qr), rod(new V3(-1, 0, 0), 90)) && s.res.kind === 1 && s.res.deg === 90;
        T.press(0); T.step(20); const midway = sweepTip.clone().normalize(); T.step(100); o.play_carries_h_onto_the_result = s.tau === 1 && sweepTip.clone().normalize().distanceTo(s.target) < 1e-9 && midway.angleTo(new V3(1, 0, 0)) > 0.05 && midway.angleTo(s.target) > 0.05 && T.near(midway.y + midway.z, 0, 1e-9);
        T.dragTo(hG, new V3(5, 0.1, -0.2)); T.step(); o.g_equals_h_commute = s.rel === 'same' && s.g === s.h && s.target.distanceTo(new V3(1, 0, 0)) < 1e-9;
        return o;
      },
    };
  },
};
