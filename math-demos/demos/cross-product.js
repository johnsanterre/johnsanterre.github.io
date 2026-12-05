// Cross product: two vectors, the parallelogram they span, and the arrow whose length is that area.
import { THREE, C, css, fmt, vecText, softSnap, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, A0 = [2, 0, 0], B0 = [0.5, 1.5, 0];
export default {
  id: 'cross-product', group: 'Linear algebra', title: 'Cross product', blurb: 'Two vectors and the area they span.',
  create(k) {
    k.refGrid(2); k.add(k.segs([0, 0, -2, 0, 0, 2], 0x9aa3b2, 0.22));
    const con = v => softSnap(v.clampLength(0, 2));
    const ha = k.handle(new V3(...A0), C.blue, { constrain: con }), hb = k.handle(new V3(...B0), C.green, { constrain: con });
    const aa = k.arrow(C.blue), ab = k.arrow(C.green), ac = k.arrow(C.red, { shaft: 0.045, headR: 0.12 });
    const la = k.label('a', css(C.blue)), lb = k.label('b', css(C.green)), lc = k.label('a × b', css(C.red));
    const pos = new Float32Array(18), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const face = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: C.yellow, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })); face.frustumCulled = false;
    const epos = new Float32Array(12), egeo = new THREE.BufferGeometry(); egeo.setAttribute('position', new THREE.BufferAttribute(epos, 3));
    const edge = new THREE.LineSegments(egeo, new THREE.LineBasicMaterial({ color: C.yellow, transparent: true, opacity: 0.9 })); edge.frustumCulled = false; k.add(face); k.add(edge);
    const O = new V3(), cr = new V3(), s = new V3(), d = new V3(); let anim = null;
    const tip = (lab, v, off) => { d.copy(v); const L = d.length(); if (L > 1e-5) d.divideScalar(L); else d.set(0, 0, 1); lab.position.copy(v).addScaledVector(d, off); };
    return {
      hint: 'Grab the blue or the green ball. The red arrow is a × b: it stands square to both, and its length is the yellow area.',
      buttons: [{ label: () => 'Swap a and b', act: () => { anim = { a0: ha.p.clone(), b0: hb.p.clone(), t: 0 }; } }],
      get cross() { return cr; },
      update(dt) {
        if (ha.held || hb.held) anim = null;
        if (anim) { anim.t += dt; const u = Math.min(1, anim.t / 1.2), e = u * u * (3 - 2 * u); ha.p.lerpVectors(anim.a0, anim.b0, e); hb.p.lerpVectors(anim.b0, anim.a0, e); if (u >= 1) anim = null; k.dirty(); }
        const a = ha.p, b = hb.p; cr.crossVectors(a, b); s.copy(a).add(b);
        aa.set(O, a); ab.set(O, b); ac.set(O, cr); tip(la, a, 0.34); tip(lb, b, 0.34); tip(lc, cr, 0.4);
        pos.set([0, 0, 0, a.x, a.y, a.z, s.x, s.y, s.z, 0, 0, 0, s.x, s.y, s.z, b.x, b.y, b.z]); geo.attributes.position.needsUpdate = true;
        epos.set([a.x, a.y, a.z, s.x, s.y, s.z, b.x, b.y, b.z, s.x, s.y, s.z]); egeo.attributes.position.needsUpdate = true;
      },
      draw(x, W) {
        const a = ha.p, b = hb.p, area = cr.length(), la_ = a.length(), lb_ = b.length();
        const ang = la_ > 1e-6 && lb_ > 1e-6 ? Math.acos(Math.max(-1, Math.min(1, a.dot(b) / (la_ * lb_)))) * 180 / Math.PI : 0;
        const row = (label, text, col, y) => { x.font = 'italic 44px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.font = '44px ' + SERIF; x.fillText('= ' + text, 190, y); };
        row('a', vecText(a), css(C.blue), 150); row('b', vecText(b), css(C.green), 220); row('a × b', vecText(cr), css(C.red), 290);
        x.fillStyle = css(C.yellow); x.font = '50px ' + SERIF; x.fillText('area = ' + fmt(area), 44, 390);
        x.fillStyle = '#e8eaee'; x.font = '34px ' + SANS; x.fillText('Angle between a and b: ' + Math.round(ang) + '°', 44, 456);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText(area < 0.02 ? 'The vectors lie on one line, so they span no area.' : 'The red arrow’s length equals the yellow area.', 44, 530);
        x.fillText(area < 0.02 ? 'The cross product is the zero vector.' : 'Swapping a and b turns the red arrow the other way.', 44, 568);
      },
      reset() { anim = null; ha.p.set(...A0); hb.p.set(...B0); k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.start = T.near(cr.z, 3) && T.near(cr.x, 0);
        o.drag = T.dragTo(ha, new V3(1, 0, 0)) && T.dragTo(hb, new V3(0, 1, 0)); T.step(); o.unit = T.near(cr.z, 1) && T.near(cr.length(), 1);
        T.press(0); T.step(90); o.swap = T.near(cr.z, -1) && T.near(ha.p.y, 1);
        T.dragTo(hb, new V3(0, 1.5, 0)); T.step(); o.parallel = T.near(cr.length(), 0);
        T.dragTo(ha, new V3(5, 0, 0)); o.clamped = T.near(ha.p.length(), 2);
        return o;
      },
    };
  },
};
