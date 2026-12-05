// Dot product: the shadow of a on the line of b, and the number a . b that measures it.
import { THREE, C, css, fmt, vecText, softSnap, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, A0 = [1, 1.5, 0.5], B0 = [2, 0, 0];
export default {
  id: 'dot-product', group: 'Linear algebra', title: 'Dot product', blurb: 'The shadow one vector casts on another.',
  create(k) {
    k.refGrid(2);
    const con = v => softSnap(v.clampLength(0.3, 2.2));
    const ha = k.handle(new V3(...A0), C.blue, { constrain: con }), hb = k.handle(new V3(...B0), C.green, { constrain: con });
    const aa = k.arrow(C.blue), ab = k.arrow(C.green), ap = k.arrow(C.yellow, { shaft: 0.05, headR: 0.11 });
    const la = k.label('a', css(C.blue)), lb = k.label('b', css(C.green));
    const line = k.dyn(2, 0xffffff, 0.3), drop = k.dyn(2, 0xffffff, 0.8);
    const O = new V3(), p = new V3(), d = new V3(), s = { dot: 0, shadow: 0, angle: 0 };
    return {
      hint: 'Grab the blue or the green ball. The yellow arrow is the shadow of a on the line of b.',
      buttons: [], s, proj: p,
      update() {
        const a = ha.p, b = hb.p, lb_ = b.length(); s.dot = a.dot(b); s.shadow = s.dot / lb_; p.copy(b).multiplyScalar(s.dot / (lb_ * lb_));
        s.angle = Math.acos(Math.max(-1, Math.min(1, s.dot / (a.length() * lb_)))) * 180 / Math.PI;
        aa.set(O, a); ab.set(O, b); ap.set(O, p);
        d.copy(b).normalize().multiplyScalar(3); line.put(0, d.clone().negate()); line.put(1, d); line.flush(); drop.put(0, a); drop.put(1, p); drop.flush();
        la.position.copy(a).addScaledVector(d.copy(a).normalize(), 0.34); lb.position.copy(b).addScaledVector(d.copy(b).normalize(), 0.34);
      },
      draw(x) {
        const row = (label, text, col, y) => { x.font = 'italic 44px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.font = '44px ' + SERIF; x.fillText('= ' + text, 150, y); };
        row('a', vecText(ha.p), css(C.blue), 150); row('b', vecText(hb.p), css(C.green), 220);
        x.fillStyle = css(C.yellow); x.font = '54px ' + SERIF; x.fillText('a · b = ' + fmt(s.dot), 44, 320);
        x.fillStyle = '#e8eaee'; x.font = '34px ' + SANS; x.fillText('Angle between them: ' + Math.round(s.angle) + '°', 44, 392); x.fillText('Length of the shadow: ' + fmt(Math.abs(s.shadow)), 44, 440);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText(Math.abs(s.dot) < 0.02 ? 'The vectors are at a right angle, so a casts no shadow on b.' : s.dot > 0 ? 'Positive: a points partly along b.' : 'Negative: a points partly against b.', 44, 520);
        x.fillText('The dot product is the length of the shadow', 44, 558); x.fillText('times the length of b.', 44, 596);
      },
      reset() { ha.p.set(...A0); hb.p.set(...B0); k.dirty(); },
      test(T) {
        const o = {}; T.dragTo(ha, new V3(1, 1, 0)); T.dragTo(hb, new V3(2, 0, 0)); T.step();
        o.dot = T.near(s.dot, 2) && T.near(p.x, 1) && T.near(p.y, 0) && T.near(s.angle, 45, 0.01);
        T.dragTo(ha, new V3(0, 1.5, 0)); T.step(); o.perpendicular = T.near(s.dot, 0) && p.length() < 1e-6;
        T.dragTo(ha, new V3(-1, 0, 1)); T.step(); o.negative = T.near(s.dot, -2) && T.near(p.x, -1) && T.near(s.shadow, -1);
        return o;
      },
    };
  },
};
