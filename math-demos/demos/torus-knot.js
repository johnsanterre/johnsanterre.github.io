// Loops on a torus: a curve that goes p times round the long way and q times round the short way.
// Every closed loop on a torus is one of these up to bending, so the pair (p, q) names it.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 1.3, r = 0.55, MAX = 5, NP = 900, TWO = 2 * Math.PI, P0 = 2, Q0 = 3;
export const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export function describe(p, q) {
  const g = gcd(p, q);
  if (!p && !q) return ['A single point.', 'It goes nowhere, so it can shrink away.'];
  if (!q) return [p === 1 ? 'Once round the long way.' : p + ' times round the long way.', 'It can never shrink away: the hole stops it.'];
  if (!p) return [q === 1 ? 'Once round the short way.' : q + ' times round the short way.', 'It can never shrink away: the tube stops it.'];
  if (g > 1) return ['The (' + p / g + ', ' + q / g + ') curve traced ' + g + ' times.', 'It closes up before it has used all its turns.'];
  if (p === 1 || q === 1) return ['One closed curve, and not a knot.', 'Off the torus it can be pulled into a plain circle.'];
  const name = p * q === 6 ? 'a trefoil knot' : p * q === 10 ? 'a cinquefoil knot' : 'the (' + p + ', ' + q + ') torus knot';
  return ['One closed curve: ' + name + '.', 'It crosses itself at least ' + Math.min(p * (q - 1), q * (p - 1)) + ' times in any drawing.'];
}
export default {
  id: 'torus-knot', group: 'Topology', title: 'Loops on a torus', blurb: 'Wind a curve p times one way and q times the other.',
  create(k) {
    const torus = new THREE.Mesh(new THREE.TorusGeometry(R, r, 20, 72), new THREE.MeshLambertMaterial({ color: C.blue, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide })); k.add(torus);
    const rp = k.rail(new V3(-2, -2.5, -0.9), new V3(-0.2, -2.5, -0.9)), rq = k.rail(new V3(0.2, -2.5, -0.9), new V3(2, -2.5, -0.9));
    const hp = k.handle(rp.at(P0 / MAX), C.pink, { constrain: rp.constrain }), hq = k.handle(rq.at(Q0 / MAX), C.green, { constrain: rq.constrain });
    const lp = k.label('p', css(C.pink), { size: 0.8 }), lq = k.label('q', css(C.green), { size: 0.8 });
    const curve = k.dyn(NP + 1, C.yellow, 1, true), runner = k.ball(C.white, 0.09), s = { p: 0, q: 0, g: 0, run: false, t: 0, built: '' }, v = new V3();
    const at = (t, out) => { const a = s.p * t, b = s.q * t, d = R + r * 1.04 * Math.cos(b); return out.set(d * Math.cos(a), d * Math.sin(a), r * 1.04 * Math.sin(b)); };
    return {
      hint: 'Slide the pink ball to set p, the turns round the long way, and the green ball to set q, the turns round the short way.',
      buttons: [{ label: () => s.run ? 'Stop' : 'Run along it', act: () => { s.run = !s.run; } }],
      s, at,
      update(dt) {
        s.p = Math.round(rp.t(hp.p) * MAX); s.q = Math.round(rq.t(hq.p) * MAX); s.g = gcd(s.p, s.q);
        if (s.built !== s.p + '|' + s.q) { s.built = s.p + '|' + s.q; for (let i = 0; i <= NP; i++) curve.put(i, at(i / NP * TWO, v)); curve.flush(); k.dirty(); }
        if (s.run) s.t = (s.t + dt * 0.5) % TWO; at(s.t, runner.position);
        lp.position.set(hp.p.x, hp.p.y, -0.48); lq.position.set(hq.p.x, hq.p.y, -0.48);
      },
      draw(x) {
        x.font = '60px ' + SERIF; x.fillStyle = css(C.pink); x.fillText('p = ' + s.p, 44, 170); x.fillStyle = css(C.green); x.fillText('q = ' + s.q, 300, 170);
        const d = describe(s.p, s.q); x.font = '38px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText(d[0], 44, 262);
        x.font = '30px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText(d[1], 44, 312);
        x.font = '34px ' + SERIF; x.fillText('Largest number dividing both p and q: ' + s.g, 44, 392);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText('Two loops on a torus can be bent into each other', 44, 470); x.fillText('only when they have the same p and the same q.', 44, 508);
        x.fillText('The curve is one unbroken strand exactly when p', 44, 560); x.fillText('and q share no factor.', 44, 598);
      },
      reset() { s.run = false; s.t = 0; hp.p.copy(rp.at(P0 / MAX)); hq.p.copy(rq.at(Q0 / MAX)); k.dirty(); },
      test(T) {
        const o = {}, set = (p, q) => { T.dragTo(hp, rp.at(p / MAX)); T.dragTo(hq, rq.at(q / MAX)); T.step(); }, a = new V3(), b = new V3();
        T.step(); o.trefoil = s.p === 2 && s.q === 3 && s.g === 1 && describe(2, 3)[0].includes('trefoil') && describe(2, 3)[1].includes('at least 3');
        o.closes = at(0, a).distanceTo(at(TWO, b)) < 1e-9 && at(1, a).distanceTo(at(1 + TWO / 2, b)) > 0.1;
        set(2, 4); o.shared_factor = s.g === 2 && describe(2, 4)[0] === 'The (1, 2) curve traced 2 times.' && at(1, a).distanceTo(at(1 + TWO / 2, b)) < 1e-9;
        set(2, 5); o.cinquefoil = describe(s.p, s.q)[0].includes('cinquefoil') && describe(2, 5)[1].includes('at least 5');
        set(1, 4); o.not_a_knot = describe(s.p, s.q)[0].includes('not a knot'); set(0, 0); o.point = s.p === 0 && s.q === 0 && s.g === 0 && at(0, a).distanceTo(at(2, b)) < 1e-9;
        set(3, 0); o.long_way = describe(s.p, s.q)[0] === '3 times round the long way.'; T.dragTo(hp, new V3(9, 0, 3)); T.step(); o.rail_end = s.p === MAX && T.near(hp.p.z, -0.9);
        T.press(0); const t0 = s.t; T.step(10); o.runs = s.run && s.t > t0;
        return o;
      },
    };
  },
};
