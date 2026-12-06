// Gram-Schmidt: three vectors become an orthonormal frame one step at a time. Keep the first; take from the second
// its shadow on the first; take from the third its shadows on both; then scale each to length one.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, COL = [C.green, C.red, C.blue], START = [[1.5, 0.3, 0.3], [0.9, 0.2, 1.3], [0.7, -1.3, 0.6]], TINY = 0.05;
const STAGE = ['Three vectors, at any angles', 'Step 1: keep the first vector', 'Step 2: strip the second', 'Step 3: strip the third', 'Step 4: scale to length one'];
const NEXT = ['Keep first', 'Strip second', 'Strip third', 'Unit lengths', 'Start again'];
// The orthogonal vectors u1, u2, u3, not yet scaled: each is its own a with its shadows on the earlier ones taken away.
export function gramSchmidt(a) { const u = []; for (const v of a) { const w = v.clone(); for (const p of u) if (p.lengthSq() > 1e-12) w.addScaledVector(p, -v.dot(p) / p.lengthSq()); u.push(w); } return u; }
export default {
  id: 'gram-schmidt', group: 'Linear algebra', title: 'Gram-Schmidt', blurb: 'Straighten three vectors into a square frame.',
  create(k) {
    k.refGrid(2);
    const hs = START.map((p, n) => k.handle(new V3(...p), COL[n], { radius: 0.13, constrain: v => v.clampLength(0.3, 2) }));
    const ghosts = COL.map(c => k.arrow(c, { shaft: 0.018, head: 0.16, headR: 0.06, opacity: 0.35 })), arrows = COL.map(c => k.arrow(c, { shaft: 0.04 }));
    const shadow = k.dyn(6, C.pink, 1), circ = []; for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24, b = a + Math.PI / 24, c0 = Math.cos(a), s0 = Math.sin(a), c1 = Math.cos(b), s1 = Math.sin(b); circ.push(c0, s0, 0, c1, s1, 0, c0, 0, s0, c1, 0, s1, 0, c0, s0, 0, c1, s1); }
    const ball = k.add(k.segs(circ, 0xffffff, 0.25)), O = new V3(), mid = new V3(), cur = [new V3(), new V3(), new V3()];
    const s = { stage: 0, tau: 1, dots: [0, 0, 0], len: [0, 0, 0], lost: -1 };
    return {
      hint: 'Press the button to take one step. Grab a ball at any time and the frame follows.',
      buttons: [{ label: () => NEXT[s.stage], act: () => { s.stage = (s.stage + 1) % 5; s.tau = 0; } }],
      s, hs, cur,
      update(dt) {
        s.tau = Math.min(1, s.tau + dt / 1.1); const e = s.tau * s.tau * (3 - 2 * s.tau), a = hs.map(h => h.p), u = gramSchmidt(a);
        s.lost = u.findIndex(p => p.length() < TINY);      // a vector with nothing left after stripping: the three were dependent
        // each solid arrow is at a, then at u once its step has been taken, then at u scaled to length one
        u.forEach((p, i) => { const done = s.stage > i + 1 || (i === 0 && s.stage >= 1), now = s.stage === i + 1 && i > 0; cur[i].copy(done ? p : a[i]); if (now) cur[i].lerpVectors(a[i], p, e);
          if (s.stage === 4 && s.lost < 0) cur[i].copy(p).multiplyScalar(1 + (1 / p.length() - 1) * e); });
        cur.forEach((p, i) => { arrows[i].set(O, p); ghosts[i].set(O, a[i]); });
        s.dots = [cur[0].dot(cur[1]), cur[0].dot(cur[2]), cur[1].dot(cur[2])]; s.len = cur.map(p => p.length());
        // pink: what has been taken away. The second loses its shadow on the first; the third loses two shadows in turn.
        let n = 0; if (s.stage >= 2) { shadow.put(n++, a[1]); shadow.put(n++, u[1]); }
        if (s.stage >= 3) { mid.copy(a[2]).addScaledVector(u[0], -a[2].dot(u[0]) / u[0].lengthSq()); shadow.put(n++, a[2]); shadow.put(n++, mid); shadow.put(n++, mid); shadow.put(n++, u[2]); }
        shadow.flush(n); ball.visible = s.stage === 4 && s.lost < 0; k.dirty();
      },
      draw(x) {
        x.font = '36px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText(STAGE[s.stage], 44, 136);
        x.font = '34px ' + SERIF; x.fillStyle = '#9aa3b2'; x.fillText('Lengths', 44, 200); COL.forEach((c, i) => { x.fillStyle = css(c); x.fillText(fmt(s.len[i]), 330 + 140 * i, 200); });
        const row = (label, v, y) => { x.fillStyle = '#e8eaee'; x.fillText(label, 44, y); x.fillStyle = Math.abs(v) < 0.005 ? css(C.yellow) : '#e8eaee'; x.fillText(fmt(v) + (Math.abs(v) < 0.005 ? '   a right angle' : ''), 330, y); };
        row('green · red', s.dots[0], 254); row('green · blue', s.dots[1], 302); row('red · blue', s.dots[2], 350);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const lost = s.lost >= 0 && s.stage > s.lost, msg = lost ? ['Stripping leaves nothing of the ' + ['first', 'second', 'third'][s.lost] + ' vector: it was', 'already a combination of the ones before it. Three', 'dependent vectors cannot make a frame. Move a ball.']
          : [['The thin arrows are yours to move. A dot product of', 'zero means a right angle; none of these is zero yet.'],
            ['The first vector is kept as it is. The frame will be', 'built around its direction.'],
            ['The pink line is the part of the second vector that', 'lies along the first. Taking it away leaves the part', 'that stands square to the first.'],
            ['The third vector loses its shadow on the first and', 'then its shadow on the second. What is left stands', 'square to both.'],
            ['Each arrow is divided by its own length. The three', 'now have length one and meet at right angles: an', 'orthonormal frame, spanning what your vectors span.']][s.stage];
        msg.forEach((l, i) => x.fillText(l, 44, 430 + 38 * i));
      },
      reset() { s.stage = 0; s.tau = 1; hs.forEach((h, i) => h.p.set(...START[i])); k.dirty(); },
      test(T) {
        const o = {}, a = hs.map(h => h.p), det = () => a[0].dot(new V3().crossVectors(a[1], a[2])), zero = v => Math.abs(v) < 1e-9;
        T.step(); o.starts_untouched = s.stage === 0 && cur.every((p, i) => p.distanceTo(a[i]) < 1e-12) && s.dots.every(v => Math.abs(v) > 0.1);
        T.press(0); T.step(80); T.press(0); T.step(80); const n = new V3().crossVectors(a[0], a[1]), u2 = new V3().crossVectors(n, a[0]).divideScalar(a[0].lengthSq());   // (a1 × a2) × a1 / |a1|² is a2 without its shadow on a1
        o.second_stripped = s.stage === 2 && cur[0].distanceTo(a[0]) < 1e-12 && cur[1].distanceTo(u2) < 1e-9 && zero(s.dots[0]) && !zero(s.dots[1]);
        T.press(0); T.step(80); const u3 = n.clone().multiplyScalar(a[2].dot(n) / n.lengthSq());   // the part of a3 along the normal of the plane of a1 and a2
        o.third_stripped = s.stage === 3 && cur[2].distanceTo(u3) < 1e-9 && s.dots.every(zero);
        o.volume_kept = T.near(s.len[0] * s.len[1] * s.len[2], Math.abs(det()), 1e-9);
        T.press(0); T.step(80); o.orthonormal = s.stage === 4 && s.len.every(l => T.near(l, 1, 1e-9)) && s.dots.every(zero) && ball.visible;
        o.right_handed_like_the_input = cur[2].distanceTo(new V3().crossVectors(cur[0], cur[1]).multiplyScalar(Math.sign(det()))) < 1e-9;
        T.dragTo(hs[2], new V3(-0.8, 0.6, -1.1)); T.dragTo(hs[0], new V3(0.2, -1.4, 0.7)); T.step(); o.follows_the_hands = s.len.every(l => T.near(l, 1, 1e-9)) && s.dots.every(zero) && T.near(cur[0].dot(a[0]), a[0].length(), 1e-9) && zero(cur[1].dot(n.crossVectors(a[0], a[1])));
        T.dragTo(hs[1], a[0].clone().multiplyScalar(0.7)); T.step(); o.dependent_has_no_frame = s.lost === 1 && !ball.visible;
        T.press(0); o.starts_again = s.stage === 0; T.dragTo(hs[0], new V3(9, 0, 0), false); o.kept_in_reach = T.near(a[0].length(), 2, 1e-9); T.release();
        return o;
      },
    };
  },
};
