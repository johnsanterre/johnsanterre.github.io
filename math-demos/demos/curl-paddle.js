// Curl: a small paddle wheel in a field with two whirls. The wheel turns at half the curl measured along its
// axle, so the axle direction that spins it fastest is the direction of the curl vector.
import { THREE, C, css, fmt, vecText, clampBox, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, W = 0.9, AX = 0.75, START = [-0.6, -0.3, 0.3], AXIS0 = new V3(0.5, -0.6, 0.62).normalize();
// Two whirls: each turns about its own axis w through its centre c, and fades with distance from the centre.
export const WHIRLS = [{ c: new V3(-0.9, 0, 0.2), w: new V3(0, 0, 1.6) }, { c: new V3(0.9, 0, -0.2), w: new V3(0, 1.6, 0) }];
const d = new V3(), t = new V3();
export function field(p, o) { o.set(0, 0, 0); for (const v of WHIRLS) { d.copy(p).sub(v.c); o.addScaledVector(t.crossVectors(v.w, d), Math.exp(-d.lengthSq() / W)); } return o; }
// The curl of that field, differentiated by hand.
export function curl(p, o) { o.set(0, 0, 0); for (const v of WHIRLS) { d.copy(p).sub(v.c); const s = d.lengthSq(), g = Math.exp(-s / W); o.addScaledVector(v.w, g * (2 - 2 * s / W)).addScaledVector(d, 2 * g * d.dot(v.w) / W); } return o; }
function darts(k, n, color) {
  const m = k.add(new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 1, 8).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color }), n)); m.frustumCulled = false;
  const M = new THREE.Matrix4(), qu = new THREE.Quaternion(), sc = new V3(), u = new V3(), UP = new V3(0, 1, 0);
  return { put(i, p, v, len) { const L = v.length(), w = Math.min(1, len / 0.25); if (L > 1e-9) qu.setFromUnitVectors(UP, u.copy(v).divideScalar(L)); else len = 0;
    M.compose(u.multiplyScalar(-len / 2).add(p), qu, sc.set(w, len, w)); m.setMatrixAt(i, M); }, flush() { m.instanceMatrix.needsUpdate = true; } };
}
export default {
  id: 'curl-paddle', group: 'Vector calculus', title: 'Curl', blurb: 'A paddle wheel spins fastest along the curl.',
  create(k) {
    k.refGrid(2);
    const s = { spin: 0, along: 0, len: 0, angle: 0, phase: 0 }, axis = AXIS0.clone(), v = new V3(), cv = new V3(), tip = new V3(), G = [], UP = new V3(0, 1, 0), qa = new THREE.Quaternion(), qs = new THREE.Quaternion();
    for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) for (let l = -2; l <= 2; l++) G.push(new V3(0.6 * i, 0.6 * j, 0.6 * l));
    const fd = darts(k, G.length, C.blue); G.forEach((p, i) => { field(p, v); fd.put(i, p, v, v.length() < 0.1 ? 0 : Math.min(0.5, 0.75 * v.length())); }); fd.flush();
    // the wheel: an axle along its own y axis and four blades, one of them yellow so the turning shows
    const wheel = k.add(new THREE.Group()), lam = c => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide });
    wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2 * AX, 10), lam(C.white)));
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.02).translate(0.22, 0, 0), lam(i ? C.grey : C.yellow)); b.rotation.y = i * Math.PI / 2; wheel.add(b); }
    const hub = k.handle(new V3(...START), C.yellow, { radius: 0.11, constrain: p => clampBox(p, 1.7) });
    const end = k.handle(hub.p.clone().addScaledVector(axis, AX), C.blue, { radius: 0.1, constrain: p => { p.sub(hub.p); if (p.lengthSq() < 1e-8) p.copy(axis); return p.setLength(AX).add(hub.p); } });
    const arrow = k.arrow(C.pink, { shaft: 0.03, head: 0.2, headR: 0.08 });
    return {
      hint: 'Carry the wheel with the yellow ball. Swing the blue ball to point its axle another way.',
      buttons: [{ label: () => 'Axle along curl', act: () => { if (curl(hub.p, cv).length() > 1e-6) axis.copy(cv).normalize(); end.p.copy(hub.p).addScaledVector(axis, AX); } }],
      s, hub, end, axis,
      update(dt) {
        if (end.held) axis.copy(end.p).sub(hub.p).normalize(); end.p.copy(hub.p).addScaledVector(axis, AX);
        curl(hub.p, cv); s.len = cv.length(); s.along = cv.dot(axis); s.spin = s.along / 2; s.angle = s.len > 1e-9 ? Math.acos(Math.max(-1, Math.min(1, s.along / s.len))) * 180 / Math.PI : 90;
        s.phase += s.spin * dt; wheel.position.copy(hub.p); wheel.quaternion.copy(qa.setFromUnitVectors(UP, axis)).multiply(qs.setFromAxisAngle(UP, s.phase));
        arrow.visible = s.len > 0.03; arrow.set(hub.p, tip.copy(hub.p).addScaledVector(cv, 0.4)); k.dirty();
      },
      draw(x) {
        curl(hub.p, cv);
        const row = (label, text, y, col = '#e8eaee', X = 500) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, X, y); };
        row('Curl here', vecText(cv), 150, css(C.pink), 250); row('Length of the curl', fmt(s.len), 204, css(C.pink)); row('Angle from axle to curl', Math.round(s.angle) + '°', 258, css(C.blue));
        row('Curl along the axle', fmt(s.along), 312, css(C.blue)); row('Spin of the wheel', fmt(s.spin) + ' rad/s', 366, css(C.yellow));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const msg = s.len < 0.06 ? ['The field hardly turns here: the curl is close to', 'zero, and the wheel barely moves on any axle.']
          : s.angle < 6 ? ['The axle points along the curl. No other direction', 'spins the wheel faster at this place.']
          : s.angle > 174 ? ['The axle points against the curl: the same speed,', 'but the wheel turns the other way.']
          : Math.abs(s.angle - 90) < 4 ? ['The axle is close to square with the curl. The pushes', 'on the blades nearly cancel: the wheel hardly turns.']
          : ['The wheel turns at half the curl measured along', 'its axle. Swing the blue ball to find the fastest way.'];
        msg.concat(['The pink arrow is the curl. It points along the axle', 'of fastest spin, and its length is twice that spin.', 'Away from the middle of a whirl it points backwards.']).forEach((l, i) => x.fillText(l, 44, 432 + 38 * i + (i > 1 ? 14 : 0)));
      },
      reset() { hub.p.set(...START); axis.copy(AXIS0); end.p.copy(hub.p).addScaledVector(axis, AX); s.phase = 0; k.dirty(); },
      test(T) {
        const o = {}, r = rng(11), P = () => new V3(3 * r() - 1.5, 3 * r() - 1.5, 3 * r() - 1.5), e = 1e-4;
        const part = (p, i, j) => { const a = p.clone(), b = p.clone(); a.setComponent(j, a.getComponent(j) + e); b.setComponent(j, b.getComponent(j) - e); return (field(a, new V3()).getComponent(i) - field(b, new V3()).getComponent(i)) / (2 * e); };
        const slopes = p => new V3(part(p, 2, 1) - part(p, 1, 2), part(p, 0, 2) - part(p, 2, 0), part(p, 1, 0) - part(p, 0, 1));
        o.curl_matches_slopes = Array.from({ length: 12 }, P).every(p => curl(p, new V3()).distanceTo(slopes(p)) < 1e-6);
        // a wheel's turning rate measured directly: the field's average push round a small circle about the axle, over its radius
        const rim = (p, n, rad = 0.01) => { const a = new V3().crossVectors(n, Math.abs(n.z) < 0.9 ? new V3(0, 0, 1) : new V3(1, 0, 0)).normalize(), b = new V3().crossVectors(n, a); let sum = 0;
          for (let i = 0; i < 64; i++) { const th = 2 * Math.PI * i / 64, c = Math.cos(th), sn = Math.sin(th); sum += field(p.clone().addScaledVector(a, rad * c).addScaledVector(b, rad * sn), new V3()).dot(a.clone().multiplyScalar(-sn).addScaledVector(b, c)); } return sum / 64 / rad; };
        o.spin_is_the_push_round_the_rim = T.near(s.spin, rim(hub.p, axis), 1e-3) && Math.abs(s.spin) > 0.1;
        T.dragTo(hub, new V3(0.5, 0.6, -0.4)); T.step(); o.axle_rides_with_wheel = T.near(end.p.distanceTo(hub.p), AX, 1e-9) && T.near(s.spin, rim(hub.p, axis), 1e-3);
        T.press(0); const top = s.spin; o.along_curl_is_fastest = T.near(top, s.len / 2, 1e-9) && s.angle < 1e-3 && Array.from({ length: 40 }, () => P().normalize()).every(n => rim(hub.p, n) <= top + 1e-4);
        T.dragTo(end, hub.p.clone().addScaledVector(axis, -3)); T.step(); o.against_curl_reverses = T.near(s.spin, -top, 1e-9) && T.near(end.p.distanceTo(hub.p), AX, 1e-9);
        const side = new V3().crossVectors(axis, new V3(0, 0, 1)).normalize(); T.dragTo(end, hub.p.clone().addScaledVector(side, 0.3)); T.step(); o.square_to_curl_stands_still = T.near(s.spin, 0, 1e-9) && T.near(s.angle, 90, 1e-6);
        // outside the core of the flat whirl the fluid still goes round anticlockwise, yet a wheel there turns clockwise
        const out = WHIRLS[0].c.clone().add(new V3(0, 1.2, 0)); T.dragTo(hub, out); T.dragTo(end, out.clone().add(new V3(0, 0, 5))); T.step();
        o.backwards_outside_the_core = s.spin < -0.1 && field(out, new V3()).x < -0.1 && T.near(s.spin, rim(out, new V3(0, 0, 1)), 1e-3);
        const ph = s.phase; T.step(30); o.wheel_turns_at_its_spin = T.near(s.phase - ph, s.spin * 0.5, 1e-9);
        return o;
      },
    };
  },
};
