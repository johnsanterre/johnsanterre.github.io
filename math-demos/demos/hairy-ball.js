// The hairy ball theorem: arrows lying flat on a sphere, a swirl about one axis plus a combing toward a point.
// However the two are aimed, some point is left with no arrow, and the indices of all such points add up to 2.
// On a torus the same sum is 0, and a combing with no bald point exists.
import { THREE, C, css, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, RS = 1.35, RT = 1.2, rt = 0.5, RR = 1.95, MAG = 0.7, KAP = 0.5, NA = 240, A0 = [0.35, -0.75, 0.56], B0 = [-0.7, -0.6, 0.39];
// The arrow at the point p of the unit sphere: a swirl about a, a combing along b, and (kap) two ridges and two
// troughs round the equator. Every term is at right angles to p, so the arrow lies flat on the sphere.
export function comb(p, a, b, kap, out) {
  const bp = b.x * p.x + b.y * p.y + b.z * p.z, q = p.x * p.x - p.y * p.y;
  return out.set(a.y * p.z - a.z * p.y + b.x - bp * p.x + 2 * kap * (p.x - q * p.x), a.z * p.x - a.x * p.z + b.y - bp * p.y + 2 * kap * (-p.y - q * p.y), a.x * p.y - a.y * p.x + b.z - bp * p.z - 2 * kap * q * p.z);
}
// A combing of the torus that is never zero: al turns it from the long way round to the short way round.
export function torusComb(th, ph, al, out) { const c = Math.cos(al), s = Math.sin(al); return out.set(-c * Math.sin(th) - s * Math.sin(ph) * Math.cos(th), c * Math.cos(th) - s * Math.sin(ph) * Math.sin(th), s * Math.cos(ph)); }
const frame = (p, e1, e2) => { if (Math.abs(p.z) < 0.9) e1.set(0, 0, 1); else e1.set(1, 0, 0); e1.cross(p).normalize(); e2.crossVectors(p, e1); };
// The bald points of a field of arrows on the sphere, each with its index: the number of turns the arrows make on
// a small circle round it. Newton's method runs from many starting points; if the indices do not add up to 2 a bald
// point was missed, and it runs again from ten times as many.
export function zeros(field) {
  const e1 = new V3(), e2 = new V3(), q = new V3(), w = new V3(), p = new V3(), found = [];
  const F = (s, t) => { q.copy(p).addScaledVector(e1, s).addScaledVector(e2, t).normalize(); field(q, w); return [w.dot(e1), w.dot(e2)]; };
  const hunt = n => { for (let i = 0; i < n; i++) {
    const z = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - z * z); p.set(r * Math.cos(2.399963 * i), r * Math.sin(2.399963 * i), z); let ok = false;
    for (let it = 0; it < 60; it++) {
      frame(p, e1, e2); const f = F(0, 0), h = 1e-6; if (Math.hypot(f[0], f[1]) < 1e-9) { ok = true; break; }
      const fs = F(h, 0), ft = F(0, h), a11 = (fs[0] - f[0]) / h, a21 = (fs[1] - f[1]) / h, a12 = (ft[0] - f[0]) / h, a22 = (ft[1] - f[1]) / h, det = a11 * a22 - a12 * a21; if (Math.abs(det) < 1e-14) break;
      let ds = -(a22 * f[0] - a12 * f[1]) / det, dt = -(a11 * f[1] - a21 * f[0]) / det; const L = Math.hypot(ds, dt); if (L > 0.3) { ds *= 0.3 / L; dt *= 0.3 / L; } p.addScaledVector(e1, ds).addScaledVector(e2, dt).normalize();
    }
    if (ok && !found.some(o => o.p.distanceTo(p) < 2e-3)) found.push({ p: p.clone(), index: 0 });
  } };
  const index = z => {
    let rad = 0.15, tot = 0, px = 0, py = 0; for (const o of found) if (o !== z) rad = Math.min(rad, 0.4 * o.p.distanceTo(z.p)); p.copy(z.p); frame(p, e1, e2);
    for (let i = 0; i <= 96; i++) { const f = F(rad * Math.cos(TWO * i / 96), rad * Math.sin(TWO * i / 96)); if (i) tot += Math.atan2(px * f[1] - py * f[0], px * f[0] + py * f[1]); px = f[0]; py = f[1]; }
    return Math.round(tot / TWO);
  };
  for (const n of [60, 600]) { hunt(n); let sum = 0; for (const z of found) sum += z.index = index(z); if (sum === 2) break; }
  return found;
}
export default {
  id: 'hairy-ball', group: 'Topology', title: 'Hairy ball theorem', blurb: 'Comb a sphere flat: a bald point always remains.',
  create(k) {
    const s = { ripple: false, torus: false, al: 0.6, zs: [], sum: 0, shortest: 0, key: '' }, A = new V3(...A0).normalize(), B = new V3(...B0).normalize(), a = new V3(), b = new V3(), p = new V3(), v = new V3(), n = new V3(), t = new V3(), u = new V3();
    const mat = new THREE.MeshLambertMaterial({ color: 0x1d3b53 }), ball = k.add(new THREE.Mesh(new THREE.SphereGeometry(RS * 0.985, 48, 32), mat)), ring = k.add(new THREE.Mesh(new THREE.TorusGeometry(RT, rt * 0.97, 24, 72), mat));
    const hair = k.dyn(6 * NA, 0xffffff, 0.9), marks = [0, 1, 2, 3, 4, 5, 6, 7].map(() => k.ball(C.green, 0.09));
    const onto = (D, R) => w => { if (w.lengthSq() < 1e-9) w.set(0, 0, 1); D.copy(w).normalize(); return w.copy(D).multiplyScalar(R); };
    const onA = onto(A, RS), ha = k.handle(A.clone().multiplyScalar(RS), C.yellow, { radius: 0.12, solid: true, constrain: w => { if (!s.torus) return onA(w); s.al = Math.atan2(w.y, w.x); return w.set(RR * Math.cos(s.al), RR * Math.sin(s.al), 0); } });
    const hb = k.handle(B.clone().multiplyScalar(RS), C.pink, { radius: 0.12, solid: true, constrain: onto(B, RS) }), la = k.label('swirl', css(C.yellow), { size: 0.6, wide: 2 }), lb = k.label('comb', css(C.pink), { size: 0.6, wide: 2 });
    // one hair: a shaft from P along d, with two barbs; nothing is drawn where the arrow has no length
    const put = (i, P, d, nrm) => { t.copy(P).add(d); u.crossVectors(nrm, d).multiplyScalar(0.22); hair.put(6 * i, P); hair.put(6 * i + 1, t); hair.put(6 * i + 2, t); hair.put(6 * i + 3, v.copy(t).addScaledVector(d, -0.35).add(u)); hair.put(6 * i + 4, t); hair.put(6 * i + 5, v.copy(t).addScaledVector(d, -0.35).sub(u)); };
    return {
      hint: 'Move the yellow ball, the axis of the swirl, and the pink ball, the point the hair is combed toward.',
      buttons: [{ label: () => s.ripple ? 'Ripples off' : 'Ripples on', act: () => { s.ripple = !s.ripple; s.torus = false; } }, { label: () => s.torus ? 'Sphere' : 'Torus', act: () => { s.torus = !s.torus; } }],
      s, ha, hb, A, B,
      update() {
        ball.visible = la.visible = lb.visible = hb.mesh.visible = !s.torus; ring.visible = s.torus;
        if (!ha.held) { if (s.torus) ha.p.set(RR * Math.cos(s.al), RR * Math.sin(s.al), 0); else ha.p.copy(A).multiplyScalar(RS); } if (!hb.held) { if (s.torus) hb.p.set(0, 0, 1e4); else hb.p.copy(B).multiplyScalar(RS); }
        la.position.copy(A).multiplyScalar(RS + 0.32); lb.position.copy(B).multiplyScalar(RS + 0.32);
        const key = [A.x, A.y, A.z, B.x, B.y, B.z, s.ripple, s.torus, s.al].join(); if (key === s.key) return; s.key = key; s.shortest = Infinity;
        if (s.torus) {
          for (let i = 0; i < NA; i++) { const th = TWO * (i % 24) / 24, ph = TWO * Math.floor(i / 24) / 10; n.set(Math.cos(ph) * Math.cos(th), Math.cos(ph) * Math.sin(th), Math.sin(ph)); p.set((RT + rt * Math.cos(ph)) * Math.cos(th), (RT + rt * Math.cos(ph)) * Math.sin(th), rt * Math.sin(ph));
            torusComb(th, ph, s.al, v); s.shortest = Math.min(s.shortest, v.length()); put(i, p, v.multiplyScalar(0.2), n); }
          s.zs = [];
        } else {
          a.copy(A).multiplyScalar(MAG); b.copy(B).multiplyScalar(MAG); const kap = s.ripple ? KAP : 0; s.zs = zeros((q, out) => comb(q, a, b, kap, out));
          for (let i = 0; i < NA; i++) { const z = 1 - 2 * (i + 0.5) / NA, r = Math.sqrt(1 - z * z); n.set(r * Math.cos(2.399963 * i), r * Math.sin(2.399963 * i), z); comb(n, a, b, kap, v); const L = v.length(); s.shortest = Math.min(s.shortest, L);
            put(i, p.copy(n).multiplyScalar(RS), v.multiplyScalar(L > 1e-9 ? 0.24 * Math.tanh(L / 0.6) / L : 0), n); }
        }
        hair.flush(); s.sum = s.zs.reduce((m, z) => m + z.index, 0);
        marks.forEach((m, i) => { const z = s.zs[i]; m.visible = !!z; if (z) { m.position.copy(z.p).multiplyScalar(RS); m.material.color.setHex(z.index === 1 ? C.green : z.index === -1 ? C.red : C.white); } }); k.dirty();
      },
      draw(x) {
        const sign = i => (i < 0 ? '−' : i > 0 ? '+' : '') + Math.abs(i), row = (label, text, y, col) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 400, y); };
        row('Bald points', String(s.zs.length), 150, '#e8eaee'); row('Their indices', s.zs.length ? s.zs.map(z => sign(z.index)).join('  ') : 'none', 204, '#e8eaee');
        x.font = '54px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('Sum of the indices = ' + sign(s.sum).replace('+', ''), 44, 290);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.torus ? ['On a torus the indices must add up to 0, and they can', 'do it with no bald point at all: every arrow here has', 'the same length. The yellow ball turns the combing', 'from the long way round to the short way round.']
          : ['A bald point is a point with no arrow. Its index is the', 'number of turns the arrows make on a small circle', 'round it: +1 at a swirl, a source or a sink (green), −1', 'at a saddle (red), and 2 where two have merged (white).', 'On a sphere the indices always add up to 2, so no', 'combing can be free of bald points.']).forEach((l, i) => x.fillText(l, 44, 366 + 38 * i));
      },
      reset() { s.ripple = false; s.torus = false; s.al = 0.6; A.set(...A0).normalize(); B.set(...B0).normalize(); ha.p.copy(A).multiplyScalar(RS); hb.p.copy(B).multiplyScalar(RS); k.dirty(); },
      test(T) {
        const o = {}, aim = (h, x, y, z) => { T.dragTo(h, new V3(x, y, z)); T.step(); }, r = rng(5), rv = () => new V3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), e1 = new V3(), e2 = new V3(), q = new V3(), w = new V3();
        const has = (zs, x, y, z, idx) => zs.some(e => e.p.distanceTo(q.set(x, y, z)) < 1e-4 && e.index === idx), spin = new V3(0.6, 0, 0.8);
        T.step(); o.start = s.zs.length === 2 && s.sum === 2 && s.zs.every(z => comb(z.p, a, b, 0, w).length() < 1e-8 && T.near(z.p.length(), 1, 1e-9));
        const zr = zeros((pt, out) => out.crossVectors(spin, pt)), zg = zeros((pt, out) => out.copy(spin).addScaledVector(pt, -spin.dot(pt))), z6 = zeros((pt, out) => comb(pt, new V3(), new V3(), 1, out));
        o.pure_swirl_two_poles = zr.length === 2 && has(zr, 0.6, 0, 0.8, 1) && has(zr, -0.6, 0, -0.8, 1); o.pure_combing_source_and_sink = zg.length === 2 && has(zg, 0.6, 0, 0.8, 1) && has(zg, -0.6, 0, -0.8, 1);
        o.ripples_alone_six_points = z6.length === 6 && has(z6, 1, 0, 0, 1) && has(z6, -1, 0, 0, 1) && has(z6, 0, 1, 0, 1) && has(z6, 0, -1, 0, 1) && has(z6, 0, 0, 1, -1) && has(z6, 0, 0, -1, -1);
        // second opinion on each index: the sign of the determinant of how the arrow changes round the bald point
        let two = true, signs = true, flat = true, many = 0; for (let m = 0; m < 40; m++) {
          const a2 = rv().multiplyScalar(MAG), b2 = rv().multiplyScalar(MAG), kap = m % 2 ? KAP : 0, f = (pt, out) => comb(pt, a2, b2, kap, out), zs = zeros(f); if (zs.reduce((t2, z) => t2 + z.index, 0) !== 2) two = false; if (zs.length > 2) many++;
          const pt = rv(); if (Math.abs(f(pt, w).dot(pt)) > 1e-12) flat = false;
          for (const z of zs) { frame(z.p, e1, e2); const h = 1e-5, at = (c, d) => { f(q.copy(z.p).addScaledVector(e1, c).addScaledVector(e2, d).normalize(), w); return [w.dot(e1), w.dot(e2)]; }, f1 = at(h, 0), f0 = at(-h, 0), g1 = at(0, h), g0 = at(0, -h), det = (f1[0] - f0[0]) * (g1[1] - g0[1]) - (g1[0] - g0[0]) * (f1[1] - f0[1]); if (Math.sign(det) !== z.index) signs = false; }
        }
        o.indices_always_add_to_two = two && many >= 5; o.index_matches_determinant = signs; o.arrows_lie_flat = flat;
        aim(ha, 3, 0, 0); aim(hb, 0, 3, 0); o.merged_into_one_of_index_two = s.zs.length === 1 && s.zs[0].index === 2 && s.zs[0].p.distanceTo(q.set(0, 0, 1)) < 1e-3 && s.sum === 2 && T.near(ha.p.length(), RS);
        T.press(0); o.ripples_button = s.ripple && s.sum === 2 && s.zs.length >= 2;
        T.press(1); let tan = 0; for (const [th, ph] of [[0.3, 1], [2, 4], [5, 2.5]]) { torusComb(th, ph, s.al, w); tan = Math.max(tan, Math.abs(w.dot(q.set(Math.cos(ph) * Math.cos(th), Math.cos(ph) * Math.sin(th), Math.sin(ph)))), Math.abs(w.length() - 1)); }
        o.torus_combed_clean = s.torus && s.zs.length === 0 && s.sum === 0 && T.near(s.shortest, 1, 1e-9) && tan < 1e-12; aim(ha, 0, 5, 1); o.torus_ball_turns_the_combing = T.near(s.al, Math.PI / 2) && T.near(ha.p.y, RR) && T.near(s.shortest, 1, 1e-9);
        return o;
      },
    };
  },
};
