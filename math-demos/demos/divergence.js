// Divergence: a small box in a field with a source and a sink. The flow out through its six faces minus the
// flow in, divided by the box's volume, closes on the divergence at the box's centre as the box shrinks.
import { THREE, C, css, fmt, erf, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, SIG = 0.45, SIDES = [0.8, 0.4, 0.2], G2 = 0.5 / Math.sqrt(3);
export const SRC = [{ q: 4, c: new V3(-1, 0, 0) }, { q: -4, c: new V3(1, 0, 0) }];
// A source makes fluid at the total rate q, spread over a round cloud of width SIG; dens is the rate per volume.
const dens = r2 => Math.exp(-r2 / (2 * SIG * SIG)) / ((2 * Math.PI) ** 1.5 * SIG ** 3);
// The part of a cloud's output made within distance r of its centre, divided by 4 pi r cubed.
function pull(r) { const t = r / SIG, t2 = t * t;
  return t < 0.5 ? dens(0) * (1 / 3 - t2 / 10 + t2 * t2 / 56 - t2 ** 3 / 432 + t2 ** 4 / 4224) : (erf(t / Math.SQRT2) - Math.sqrt(2 / Math.PI) * t * Math.exp(-t2 / 2)) / (4 * Math.PI * r ** 3); }
const d = new V3(), fp = new V3(), fv = new V3();
export function field(p, o) { o.set(0, 0, 0); for (const s of SRC) { d.copy(p).sub(s.c); o.addScaledVector(d, s.q * pull(d.length())); } return o; }
export const div = p => SRC.reduce((a, s) => a + s.q * dens(p.distanceToSquared(s.c)), 0);
// The flow of F out through each face of the box from lo to hi, in the order -x, +x, -y, +y, -z, +z (n by n cells, four Gauss points each).
export function faces(F, lo, hi, out, n = 4) {
  for (let a = 0; a < 3; a++) for (let side = 0; side < 2; side++) {
    const b = (a + 1) % 3, c = (a + 2) % 3, lb = lo.getComponent(b), lc = lo.getComponent(c), db = (hi.getComponent(b) - lb) / n, dc = (hi.getComponent(c) - lc) / n; let sum = 0;
    fp.setComponent(a, (side ? hi : lo).getComponent(a));
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let g = 0; g < 4; g++) {
      fp.setComponent(b, lb + (i + 0.5 + (g & 1 ? G2 : -G2)) * db); fp.setComponent(c, lc + (j + 0.5 + (g & 2 ? G2 : -G2)) * dc); sum += F(fp, fv).getComponent(a);
    }
    out[2 * a + side] = (side ? 1 : -1) * sum * db * dc / 4;
  }
  return out;
}
function darts(k, n, color) {
  const m = k.add(new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 1, 8).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color }), n)); m.frustumCulled = false;
  const M = new THREE.Matrix4(), qu = new THREE.Quaternion(), sc = new V3(), u = new V3(), UP = new V3(0, 1, 0);
  return { put(i, p, v, len) { const L = v.length(), w = Math.min(1, len / 0.25); if (L > 1e-9) qu.setFromUnitVectors(UP, u.copy(v).divideScalar(L)); else len = 0;
    M.compose(u.multiplyScalar(-len / 2).add(p), qu, sc.set(w, len, w)); m.setMatrixAt(i, M); }, flush() { m.instanceMatrix.needsUpdate = true; } };
}
export default {
  id: 'divergence', group: 'Vector calculus', title: 'Divergence', blurb: 'Net flow out of a small box, per volume.',
  create(k) {
    k.refGrid(2);
    const s = { size: 1, flux: [0, 0, 0, 0, 0, 0], out: 0, in: 0, net: 0, perVol: 0, div: 0 }, v = new V3(), lo = new V3(), hi = new V3(), a = new V3(), b = new V3(), G = [];
    for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) for (const z of [-1.2, 0, 1.2]) G.push(new V3(0.6 * i, 0.6 * j, z));
    const fd = darts(k, G.length, C.blue); G.forEach((p, i) => { field(p, v); fd.put(i, p, v, Math.min(0.5, 1.5 * v.length())); }); fd.flush();
    SRC.forEach(src => { const col = src.q > 0 ? C.green : C.red, cloud = k.add(new THREE.Mesh(new THREE.SphereGeometry(1.5 * SIG, 24, 16), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, depthWrite: false })));
      cloud.position.copy(src.c); k.label(src.q > 0 ? 'source' : 'sink', css(col), { size: 0.75, wide: 2, upright: true, px: 60 }).position.set(src.c.x, 0, 0.95); });
    const box = k.handle(new V3(-0.45, -0.2, 0.25), C.yellow, { radius: 0.1, constrain: p => clampBox(p, 2 - SIDES[s.size] / 2) });
    const wire = k.dyn(24, C.yellow), arrows = [0, 1, 2, 3, 4, 5].map(() => k.arrow(C.green, { shaft: 0.028, head: 0.14, headR: 0.065 }));
    const fill = k.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: C.grey, transparent: true, opacity: 0.2, depthWrite: false })));
    return {
      hint: 'Grab the yellow ball and carry the box through the field: into the source, into the sink, and between them.',
      buttons: [{ label: () => 'Box side ' + SIDES[(s.size + 1) % SIDES.length], act: () => { s.size = (s.size + 1) % SIDES.length; } }],
      s, box,
      update() {
        const h = SIDES[s.size] / 2, c = clampBox(box.p, 2 - h); lo.set(c.x - h, c.y - h, c.z - h); hi.set(c.x + h, c.y + h, c.z + h); faces(field, lo, hi, s.flux);
        s.out = 0; s.in = 0; for (const f of s.flux) { if (f > 0) s.out += f; else s.in -= f; } s.net = s.out - s.in; s.perVol = s.net / (8 * h * h * h); s.div = div(c);
        let n = 0; for (let e = 0; e < 12; e++) { const ax = e >> 2, i = (ax + 1) % 3, j = (ax + 2) % 3; a.copy(lo); b.copy(lo); if (e & 1) { a.setComponent(i, hi.getComponent(i)); b.setComponent(i, hi.getComponent(i)); } if (e & 2) { a.setComponent(j, hi.getComponent(j)); b.setComponent(j, hi.getComponent(j)); } b.setComponent(ax, hi.getComponent(ax)); wire.put(n++, a); wire.put(n++, b); }
        wire.flush(); fill.position.copy(c); fill.scale.setScalar(2 * h); fill.material.color.setHex(Math.abs(s.perVol) < 0.05 ? C.grey : s.perVol > 0 ? C.green : C.red);
        // one arrow on each face: green and pointing out where the flow leaves, red and pointing in where it enters
        s.flux.forEach((f, n) => { const ar = arrows[n], ax = n >> 1, sg = n & 1 ? 1 : -1, len = Math.min(0.9, 0.06 + 1.6 * Math.abs(f) / (4 * h * h)), col = f > 0 ? C.green : C.red;
          a.copy(c); a.setComponent(ax, c.getComponent(ax) + sg * h); b.copy(a); b.setComponent(ax, a.getComponent(ax) + sg * len);
          ar.mat.color.setHex(col); ar.mat.emissive.setHex(col); ar.visible = Math.abs(f) / (4 * h * h) > 0.004; if (f > 0) ar.set(a, b); else ar.set(b, a); });
        k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 560, y); };
        row('Flow out through the faces', fmt(s.out, 3), 150, css(C.green)); row('Flow in through the faces', fmt(s.in, 3), 204, css(C.red)); row('Net flow out', fmt(s.net, 3), 258);
        row('Net flow out ÷ volume', fmt(s.perVol), 312, css(C.yellow)); row('Divergence at the centre', fmt(s.div), 366);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const msg = s.perVol > 0.05 ? ['More flows out of the box than in: fluid is being', 'made inside it. That is positive divergence.']
          : s.perVol < -0.05 ? ['More flows in than out: fluid is being swallowed', 'inside the box. That is negative divergence.']
          : ['What flows in flows out again. The arrows can be', 'long here, yet the divergence is zero: nothing is', 'made or lost inside the box.'];
        msg.concat(['Divergence is the net flow out per volume for a box', 'shrunk to a point. Press the button to shrink the box.']).forEach((l, i) => x.fillText(l, 44, 432 + 38 * i + (i >= msg.length ? 14 : 0)));
      },
      reset() { s.size = 1; box.p.set(-0.45, -0.2, 0.25); k.dirty(); },
      test(T) {
        const o = {}, E = (a, b) => erf(a / (SIG * Math.SQRT2)) - erf(b / (SIG * Math.SQRT2));
        // the same number without any surface: the cloud's rate added up over the inside of the box, in closed form
        const made = (c, h) => SRC.reduce((sum, r) => sum + r.q / 8 * E(c.x + h - r.c.x, c.x - h - r.c.x) * E(c.y + h - r.c.y, c.y - h - r.c.y) * E(c.z + h - r.c.z, c.z - h - r.c.z), 0);
        const fdDiv = p => { const e = 1e-4, f = (i, sg) => { const u = p.clone(); u.setComponent(i, u.getComponent(i) + sg * e); return field(u, new V3()).getComponent(i); }; return [0, 1, 2].reduce((t, i) => t + (f(i, 1) - f(i, -1)) / (2 * e), 0); };
        o.net_is_out_minus_in = T.near(s.net, s.flux.reduce((t, f) => t + f, 0), 1e-12) && s.out > 0 && s.in > 0;
        o.net_flow_equals_fluid_made = T.near(s.net, made(box.p, SIDES[s.size] / 2), 1e-4) && Math.abs(s.net) > 0.01;
        o.formula_matches_slopes = [new V3(-0.8, 0.2, 0.1), new V3(0.3, -0.5, 0.4), new V3(1.1, 0.1, -0.2), new V3(-1, 0, 0.05)].every(p => Math.abs(div(p) - fdDiv(p)) < 1e-4);
        T.dragTo(box, SRC[0].c); const err = []; for (let i = 0; i < 3; i++) { T.step(); err[s.size] = Math.abs(s.perVol - s.div); T.press(0); }
        o.shrinking_closes_on_divergence = s.size === 1 && err[0] > err[1] && err[1] > err[2] && err[2] < 0.03 * s.div && s.div > 2;
        const src = s.perVol; T.dragTo(box, SRC[1].c); T.step(); o.sink_is_the_mirror = T.near(s.perVol, -src, 1e-9) && s.div < -2 && s.in > s.out;
        T.dragTo(box, new V3(0, 0, 0)); T.step(); o.between_in_equals_out = Math.abs(s.net) < 1e-9 && s.out > 0.05 && T.near(s.div, 0, 1e-12);
        T.dragTo(box, new V3(0, 1.5, 1.2)); T.step(); o.arrows_without_divergence = Math.abs(s.div) < 1e-3 && Math.abs(s.perVol) < 1e-3 && field(box.p, new V3()).length() > 0.02;
        T.dragTo(box, new V3(9, 9, -9)); T.step(); o.kept_in_box = T.near(box.p.x, 1.8) && T.near(box.p.z, -1.8);
        return o;
      },
    };
  },
};
