// Order matters: two copies of a square make the same two moves in opposite orders. The left one turns and then
// flips; the right one flips and then turns. A flip reverses the sense of a turn, so the two end a turn of twice
// the angle apart, and they agree only for no turn or a half turn.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, RAD = Math.PI / 180, A = new V3(-1.05, 0, 1.05), B = new V3(1.05, 0, 1.05), RHO = 0.9, FRONT = new V3(0, -1, 0);
const CORNER = [C.red, C.green, C.white, C.teal], SPOT = [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]], LINES = ['level line', 'rising diagonal', 'upright line', 'falling diagonal'];
// A turn is counter-clockwise as the viewer sees it. A flip is a half turn in space about a line in the square.
export const turnQ = (deg, out = new Q()) => out.setFromAxisAngle(FRONT, deg * RAD);
export const flipQ = (deg, t = 1, out = new Q(), ax = new V3()) => out.setFromAxisAngle(ax.set(Math.cos(deg * RAD), 0, Math.sin(deg * RAD)), Math.PI * t);
// A finished position read back as one move: a flip about a line at some angle, or a turn by some angle.
export function nameOf(q) { const flip = q.x * q.x + q.z * q.z > 0.5, mod = (v, m) => ((Math.round(v) % m) + m) % m; return flip ? { flip, deg: mod(Math.atan2(q.z, q.x) / RAD, 180) } : { flip, deg: mod(2 * Math.atan2(-q.y, q.w) / RAD, 360) }; }
const say = n => n.flip ? 'one flip, ' + LINES[n.deg / 45] : n.deg ? 'one turn of ' + n.deg + '°' : 'no move at all';
export default {
  id: 'dihedral-order', group: 'Groups and symmetry', title: 'Order matters', blurb: 'Turn then flip, or flip then turn: compare.',
  create(k) {
    k.refGrid(2);
    const s = { turn: 90, line: 90, tau: 2, play: false, L: null, R: null, diff: 0 }, circ = [], sq = [], v = new V3(), q1 = new Q(), q2 = new Q(), q3 = new Q();
    for (const c of [A, B]) { for (let i = 0; i < 48; i++) { const a0 = i * Math.PI / 24, a1 = (i + 1) * Math.PI / 24; circ.push(c.x + RHO * Math.cos(a0), -0.14, c.z + RHO * Math.sin(a0), c.x + RHO * Math.cos(a1), -0.14, c.z + RHO * Math.sin(a1)); }
      SPOT.forEach((p, i) => { const n = SPOT[(i + 1) % 4]; sq.push(c.x + p[0], 0.06, c.z + p[1], c.x + n[0], 0.06, c.z + n[1]); }); }
    k.add(k.segs(circ, 0xffffff, 0.25)); k.add(k.segs(sq, 0xffffff, 0.5));
    const geo = new THREE.BoxGeometry(1, 0.05, 1), mats = [0x30353f, 0x30353f, 0x4c5462, 0xb9c0cc, 0x30353f, 0x30353f].map(c => new THREE.MeshLambertMaterial({ color: c }));
    const make = c => { const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mats)); g.balls = SPOT.map((p, i) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), new THREE.MeshBasicMaterial({ color: CORNER[i] })); b.position.set(p[0], 0, p[1]); g.add(b); return b; }); g.position.copy(c); return k.add(g); };
    const left = make(A), right = make(B), onRing = c => w => { w.sub(c).setY(0); if (w.lengthSq() < 1e-6) w.set(0, 0, 1); return w.setLength(RHO).add(c).setY(-0.14); };
    const linePos = (c, deg, out) => out.set(c.x + RHO * Math.cos(deg * RAD), -0.14, c.z + RHO * Math.sin(deg * RAD)), turnPos = (deg, out) => out.set(B.x - RHO * Math.sin(deg * RAD), -0.14, B.z + RHO * Math.cos(deg * RAD));
    const lineOf = p => Math.atan2(p.z - A.z, p.x - A.x) / RAD, turnOf = p => Math.atan2(B.x - p.x, p.z - B.z) / RAD, snap = (deg, m) => Math.round(deg / m) * m;
    const hLine = k.handle(linePos(A, 90, new V3()), C.pink, { radius: 0.13, constrain: onRing(A), onRelease: h => linePos(A, snap(lineOf(h.p), 45), h.p) });
    const hTurn = k.handle(turnPos(90, new V3()), C.blue, { radius: 0.13, constrain: onRing(B), onRelease: h => turnPos(snap(turnOf(h.p), 90), h.p) });
    const mirror = k.dyn(4, C.pink, 1), arc = k.dyn(33, C.blue, 1, true), lf = k.label('flip line', css(C.pink), { size: 0.6, wide: 2, upright: true }), lt = k.label('turn', css(C.blue), { size: 0.6, wide: 2, upright: true });
    k.label('turn, then flip', '#e8eaee', { size: 0.72, wide: 3, px: 64, upright: true }).position.set(A.x, -0.3, -0.12); k.label('flip, then turn', '#e8eaee', { size: 0.72, wide: 3, px: 64, upright: true }).position.set(B.x, -0.3, -0.12);
    return {
      hint: 'The pink ball chooses the flip line and the blue ball the turn. Press Play to watch both orders.',
      buttons: [{ label: () => s.play ? 'Playing' : 'Play', act: () => { s.play = true; s.tau = 0; } }],
      s, hLine, hTurn, left, right,
      update(dt) {
        const turn = ((snap(turnOf(hTurn.p), 90) % 360) + 360) % 360, line = ((snap(lineOf(hLine.p), 45) % 180) + 180) % 180;
        if (turn !== s.turn || line !== s.line) { s.turn = turn; s.line = line; s.tau = 2; s.play = false; }
        if (s.play) { s.tau = Math.min(2, s.tau + dt / 1.2); if (s.tau >= 2) s.play = false; }
        const t1 = Math.min(1, s.tau), t2 = Math.max(0, s.tau - 1);
        left.quaternion.copy(flipQ(line, t2, q1, v)).multiply(turnQ(turn * t1, q2));       // the turn first, then the flip
        right.quaternion.copy(turnQ(turn * t2, q1)).multiply(flipQ(line, t1, q2, v));      // the flip first, then the turn
        // the two finished positions, and the single turn that would carry the left one onto the right one
        flipQ(line, 1, q1, v); turnQ(turn, q2); q3.copy(q2).multiply(q1); q1.multiply(q2); s.L = nameOf(q1); s.R = nameOf(q3); s.diff = nameOf(q3.multiply(q1.invert())).deg;
        [A, B].forEach((c, n) => { mirror.put(2 * n, linePos(c, line, v)); mirror.put(2 * n + 1, linePos(c, line + 180, v)); }); mirror.flush();
        for (let i = 0; i <= 32; i++) arc.put(i, turnPos(turn * i / 32, v)); arc.flush(turn ? 33 : 0);
        lf.position.copy(hLine.p).add(v.set(0, -0.05, 0.3)); lt.position.copy(hTurn.p).add(v.set(0, -0.05, 0.3)); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 230, y); };
        row('Turn', s.turn + '° counter-clockwise', 150, css(C.blue)); row('Flip', 'about the ' + LINES[s.line / 45], 204, css(C.pink));
        x.font = '30px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText('Left, turn then flip:  ' + say(s.L), 44, 270); x.fillText('Right, flip then turn:  ' + say(s.R), 44, 314);
        x.font = '36px ' + SERIF; x.fillStyle = s.diff ? css(C.yellow) : css(C.green); x.fillText(s.diff ? 'They end a turn of ' + s.diff + '° apart.' : 'They end in the same position.', 44, 380);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.play ? ['Step ' + (s.tau < 1 ? 1 : 2) + ' of 2. The left square ' + (s.tau < 1 ? 'turns' : 'flips') + ' while the', 'right square ' + (s.tau < 1 ? 'flips' : 'turns') + '.'] :
          ['A flip reverses the sense of a turn, so the two orders', 'end twice the angle apart: 2 × ' + s.turn + '° = ' + 2 * s.turn + '°' + (2 * s.turn >= 360 ? ', which is ' + (2 * s.turn - 360) + '°.' : '.'),
            'They agree only when twice the angle is a full turn:', 'for no turn, or for a half turn.']).forEach((l, i) => x.fillText(l, 44, 446 + 38 * i));
      },
      reset() { s.play = false; s.tau = 2; linePos(A, 90, hLine.p); turnPos(90, hTurn.p); k.dirty(); },
      test(T) {
        const o = {}; T.step();
        // Independent: 2 by 2 matrices in the plane of the square, a turn R and a mirror S about a line.
        const Rm = d => [Math.cos(d * RAD), -Math.sin(d * RAD), Math.sin(d * RAD), Math.cos(d * RAD)], Sm = d => [Math.cos(2 * d * RAD), Math.sin(2 * d * RAD), Math.sin(2 * d * RAD), -Math.cos(2 * d * RAD)];
        const mm = (P, M) => [P[0] * M[0] + P[1] * M[2], P[0] * M[1] + P[1] * M[3], P[2] * M[0] + P[3] * M[2], P[2] * M[1] + P[3] * M[3]];
        const lands = (g, M) => g.balls.every((b, i) => { const p = v.copy(b.position).applyQuaternion(g.quaternion); return T.near(p.x, M[0] * SPOT[i][0] + M[1] * SPOT[i][1], 1e-6) && T.near(p.z, M[2] * SPOT[i][0] + M[3] * SPOT[i][1], 1e-6) && T.near(p.y, 0, 1e-6); });
        o.starts_apart = s.turn === 90 && s.line === 90 && s.L.flip && s.L.deg === 45 && s.R.flip && s.R.deg === 135 && s.diff === 180 && lands(left, mm(Sm(90), Rm(90))) && lands(right, mm(Rm(90), Sm(90)));
        let ok = true, same = 0; for (const turn of [0, 90, 180, 270]) for (const line of [0, 45, 90, 135]) {
          T.dragTo(hTurn, turnPos(turn, new V3())); T.dragTo(hLine, linePos(A, line + (turn === 180 ? 180 : 0), new V3())); T.step();
          const ML = mm(Sm(line), Rm(turn)), MR = mm(Rm(turn), Sm(line)), eq = ML.every((c, i) => Math.abs(c - MR[i]) < 1e-9); if (eq) same++;
          if (s.turn !== turn || s.line !== line || !lands(left, ML) || !lands(right, MR) || s.diff !== 2 * turn % 360 || eq !== (s.diff === 0) || !mm(Rm(s.diff), ML).every((c, i) => Math.abs(c - MR[i]) < 1e-9)) ok = false; }
        o.all_sixteen_match_matrices = ok; o.agree_only_for_no_turn_or_half_turn = same === 8;
        T.dragTo(hLine, new V3(A.x - 0.2, 1, A.z + 3), false); o.ball_stays_on_ring = T.near(hLine.p.distanceTo(A.clone().setY(-0.14)), RHO); T.release(); T.step(); o.snaps_to_a_line = s.line === 90 && hLine.p.distanceTo(linePos(A, 90, new V3())) < 1e-9;
        T.dragTo(hTurn, turnPos(90, new V3())); T.press(0); o.play_starts = s.play && s.tau < 0.1; T.step(40);
        o.half_way_left_only_turned = s.tau > 0.3 && s.tau < 1 && left.quaternion.angleTo(turnQ(90 * s.tau)) < 1e-6 && right.quaternion.angleTo(flipQ(90, s.tau)) < 1e-6;
        T.step(140); o.play_ends_apart = !s.play && s.tau === 2 && lands(left, mm(Sm(90), Rm(90))) && lands(right, mm(Rm(90), Sm(90))) && T.near(left.quaternion.angleTo(right.quaternion), Math.PI);
        return o;
      },
    };
  },
};
