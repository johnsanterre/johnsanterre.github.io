// Divergence theorem: a box the viewer resizes in a field made by two sources and a sink. The flow out through
// the six faces, added up, equals the total strength of the sources inside the box, whatever its size and place.
import { THREE, C, css, fmt, erf, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, SIG = 0.25, LIM = 1.9, G2 = 0.5 / Math.sqrt(3), CELL = 0.25, START = [[-0.1, 0.4, 1.1], [-1.7, -1.2, -0.5]];
// Each source makes fluid at the total rate q (a sink has q below zero), spread over a round cloud of width SIG.
export const SRC = [{ q: 3, c: new V3(-0.9, -0.4, 0.3) }, { q: 2, c: new V3(0.8, 0.9, -0.5) }, { q: -2, c: new V3(0.9, -0.8, 0.6) }];
export const dens = r2 => Math.exp(-r2 / (2 * SIG * SIG)) / ((2 * Math.PI) ** 1.5 * SIG ** 3);
// The part of a cloud's output made within distance r of its centre, divided by 4 pi r cubed.
function pull(r) { const t = r / SIG, t2 = t * t;
  return t < 0.5 ? dens(0) * (1 / 3 - t2 / 10 + t2 * t2 / 56 - t2 ** 3 / 432 + t2 ** 4 / 4224) : (erf(t / Math.SQRT2) - Math.sqrt(2 / Math.PI) * t * Math.exp(-t2 / 2)) / (4 * Math.PI * r ** 3); }
const d = new V3(), fp = new V3(), fv = new V3();
export function field(p, o) { o.set(0, 0, 0); for (const s of SRC) { d.copy(p).sub(s.c); o.addScaledVector(d, s.q * pull(d.length())); } return o; }
// The flow of F out through each face of the box from lo to hi, in the order -x, +x, -y, +y, -z, +z: cells no wider than cell, four Gauss points in each.
export function faces(F, lo, hi, out, cell = CELL) {
  for (let a = 0; a < 3; a++) for (let side = 0; side < 2; side++) {
    const b = (a + 1) % 3, c = (a + 2) % 3, lb = lo.getComponent(b), lc = lo.getComponent(c), wb = hi.getComponent(b) - lb, wc = hi.getComponent(c) - lc, nb = Math.max(1, Math.ceil(wb / cell)), nc = Math.max(1, Math.ceil(wc / cell)); let sum = 0;
    fp.setComponent(a, (side ? hi : lo).getComponent(a));
    for (let i = 0; i < nb; i++) for (let j = 0; j < nc; j++) for (let g = 0; g < 4; g++) {
      fp.setComponent(b, lb + (i + 0.5 + (g & 1 ? G2 : -G2)) * wb / nb); fp.setComponent(c, lc + (j + 0.5 + (g & 2 ? G2 : -G2)) * wc / nc); sum += F(fp, fv).getComponent(a);
    }
    out[2 * a + side] = (side ? 1 : -1) * sum * wb * wc / (4 * nb * nc);
  }
  return out;
}
// The share of one cloud that lies inside the box, in closed form: a product of three error-function differences.
export const share = (src, lo, hi) => [0, 1, 2].reduce((m, i) => m * (erf((hi.getComponent(i) - src.c.getComponent(i)) / (SIG * Math.SQRT2)) - erf((lo.getComponent(i) - src.c.getComponent(i)) / (SIG * Math.SQRT2))) / 2, 1);
function darts(k, n, color) {
  const m = k.add(new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 1, 8).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color }), n)); m.frustumCulled = false;
  const M = new THREE.Matrix4(), qu = new THREE.Quaternion(), sc = new V3(), u = new V3(), UP = new V3(0, 1, 0);
  return { put(i, p, v, len) { const L = v.length(), w = Math.min(1, len / 0.25); if (L > 1e-9) qu.setFromUnitVectors(UP, u.copy(v).divideScalar(L)); else len = 0;
    M.compose(u.multiplyScalar(-len / 2).add(p), qu, sc.set(w, len, w)); m.setMatrixAt(i, M); }, flush() { m.instanceMatrix.needsUpdate = true; } };
}
export default {
  id: 'divergence-theorem', group: 'Vector calculus', title: 'Divergence theorem', blurb: 'Flow out of a box equals the sources inside.',
  create(k) {
    k.refGrid(2);
    const s = { flux: [0, 0, 0, 0, 0, 0], total: 0, inside: 0, shares: [0, 0, 0], key: '' }, v = new V3(), lo = new V3(), hi = new V3(), a = new V3(), b = new V3(), c = new V3(), G = [];
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let l = -2; l <= 2; l++) G.push(new V3(0.8 * i, 0.8 * j, 0.8 * l));
    const fd = darts(k, G.length, C.blue); G.forEach((p, i) => { field(p, v); fd.put(i, p, v, Math.min(0.45, 0.9 * v.length())); }); fd.flush();
    SRC.forEach(src => { const col = src.q > 0 ? C.green : C.red; for (const [r, op] of [[SIG, 0.5], [2 * SIG, 0.16]]) k.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false }))).position.copy(src.c);
      k.label((src.q > 0 ? '+' : '−') + Math.abs(src.q), css(col), { size: 0.75, upright: true }).position.copy(src.c).z += 0.72; });
    const hs = START.map(p => k.handle(new V3(...p), C.yellow, { radius: 0.11, constrain: q => clampBox(q, LIM) }));
    const wire = k.dyn(24, C.yellow), arrows = [0, 1, 2, 3, 4, 5].map(() => k.arrow(C.green, { shaft: 0.03, head: 0.16, headR: 0.075 }));
    const fill = k.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: C.yellow, transparent: true, opacity: 0.1, depthWrite: false })));
    function build() {
      lo.copy(hs[0].p).min(hs[1].p); hi.copy(hs[0].p).max(hs[1].p); faces(field, lo, hi, s.flux); s.total = s.flux.reduce((t, f) => t + f, 0);
      SRC.forEach((src, i) => { s.shares[i] = share(src, lo, hi); }); s.inside = SRC.reduce((t, src, i) => t + src.q * s.shares[i], 0);
      let n = 0; for (let e = 0; e < 12; e++) { const ax = e >> 2, i = (ax + 1) % 3, j = (ax + 2) % 3; a.copy(lo); if (e & 1) a.setComponent(i, hi.getComponent(i)); if (e & 2) a.setComponent(j, hi.getComponent(j)); b.copy(a).setComponent(ax, hi.getComponent(ax)); wire.put(n++, a); wire.put(n++, b); }
      wire.flush(); c.copy(lo).add(hi).multiplyScalar(0.5); fill.position.copy(c); fill.scale.copy(v.copy(hi).sub(lo).addScalar(1e-4));
      // one arrow on each face: green and pointing out where the flow leaves on balance, red and pointing in where it enters
      s.flux.forEach((f, n) => { const ar = arrows[n], ax = n >> 1, sg = n & 1 ? 1 : -1, len = Math.min(1, 0.08 + 0.45 * Math.abs(f)), col = f > 0 ? C.green : C.red;
        a.copy(c).setComponent(ax, (sg > 0 ? hi : lo).getComponent(ax)); b.copy(a).setComponent(ax, a.getComponent(ax) + sg * len);
        ar.mat.color.setHex(col); ar.mat.emissive.setHex(col); ar.visible = Math.abs(f) > 0.005; if (f > 0) ar.set(a, b); else ar.set(b, a); }); k.dirty();
    }
    return {
      hint: 'Grab either yellow ball: they are opposite corners of the box. Stretch it over a source, or off it.',
      buttons: [{ label: () => 'Whole room', act: () => { hs[0].p.set(LIM, LIM, LIM); hs[1].p.set(-LIM, -LIM, -LIM); } }],
      s, hs,
      update() { const key = hs[0].p.toArray().concat(hs[1].p.toArray()).join(); if (key !== s.key) { s.key = key; build(); } },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 580, y); };
        row('Flow out through the six faces', fmt(s.total), 150, css(C.yellow)); row('Sources inside the box', fmt(s.inside), 204);
        x.font = '30px ' + SANS; SRC.forEach((src, i) => { x.fillStyle = css(src.q > 0 ? C.green : C.red); x.fillText((src.q > 0 ? 'Source of strength ' : 'Sink of strength ') + Math.abs(src.q) + ':  ' + Math.round(100 * s.shares[i]) + '% inside the box', 44, 262 + 42 * i); });
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const none = s.shares.every(f => f < 0.005), msg = none ? ['No source is inside. Flow still crosses the box, but', 'what enters through one face leaves through another.'] : Math.abs(s.inside) < 0.02 ? ['The sources and sinks inside the box add up to', 'zero, so as much flows in as out.'] : ['Stretch the box and the two numbers move together.', 'A source outside the box adds nothing to the total.'];
        ['Each face has an arrow for the flow through it:', 'green on balance out, red on balance in. Added up,', 'they give the strength of the sources inside.'].concat(msg).forEach((l, i) => x.fillText(l, 44, 420 + 38 * i + (i > 2 ? 14 : 0)));
      },
      reset() { START.forEach((p, i) => hs[i].p.set(...p)); k.dirty(); },
      test(T) {
        const o = {}, e = 1e-4, box = (p, q) => { T.dragTo(hs[0], new V3(...p)); T.dragTo(hs[1], new V3(...q)); T.step(); }, lo = () => hs[0].p.clone().min(hs[1].p), hi = () => hs[0].p.clone().max(hs[1].p);
        const fdDiv = p => [0, 1, 2].reduce((t, i) => { const u = p.clone(), w = p.clone(); u.setComponent(i, p.getComponent(i) + e); w.setComponent(i, p.getComponent(i) - e); return t + (field(u, new V3()).getComponent(i) - field(w, new V3()).getComponent(i)) / (2 * e); }, 0);
        o.field_has_these_sources = [SRC[0].c, new V3(-0.8, -0.2, 0.4), new V3(0.9, -0.6, 0.5), new V3(0, 0, 0)].every(p => Math.abs(fdDiv(p) - SRC.reduce((t, r) => t + r.q * dens(p.distanceToSquared(r.c)), 0)) < 1e-3);
        // the sources inside by brute force: the rate per volume added up over 50 cubed small cells of the box
        const cells = () => { const a = lo(), w = hi().sub(a), n = 50; let sum = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let l = 0; l < n; l++) { const x = a.x + (i + 0.5) * w.x / n, y = a.y + (j + 0.5) * w.y / n, z = a.z + (l + 0.5) * w.z / n; for (const r of SRC) sum += r.q * dens((x - r.c.x) ** 2 + (y - r.c.y) ** 2 + (z - r.c.z) ** 2); } return sum * w.x * w.y * w.z / n ** 3; };
        o.flow_out_equals_sources_inside = T.near(s.total, s.inside, 1e-3) && s.inside > 2.9 && s.inside < 3 && T.near(s.inside, cells(), 1e-3);
        o.fine_faces_agree = T.near(s.total, faces(field, lo(), hi(), [], CELL / 4).reduce((t, f) => t + f, 0), 1e-4);
        box([-0.9, 0.6, 1.3], [0, -1.4, -0.7]); o.half_a_source = T.near(s.total, 1.5, 2e-3) && T.near(s.total, s.inside, 1e-3) && T.near(s.inside, cells(), 1e-3) && T.near(s.shares[0], 0.5, 1e-3);
        box([-0.6, 1.9, -0.9], [-1.9, 0.6, -1.9]); o.no_source_no_net_flow = Math.abs(s.total) < 1e-3 && Math.abs(s.inside) < 1e-3 && Math.max(...s.flux.map(Math.abs)) > 0.02;
        box([1.9, 1.9, 1.9], [0, -1.9, -1.9]); o.source_and_sink_cancel = Math.abs(s.total) < 2e-3 && T.near(s.total, s.inside, 1e-3) && s.shares[1] > 0.99 && s.shares[2] > 0.99 && s.shares[0] < 1e-3 && Math.max(...s.flux.map(Math.abs)) > 0.1;
        T.press(0); o.whole_room = T.near(s.total, 3, 2e-3) && T.near(s.inside, 3, 1e-3) && T.near(s.inside, cells(), 5e-3);
        box([0.5, 0.5, 0.5], [0.5, -1, -1]); o.flat_box_holds_nothing = Math.abs(s.total) < 1e-9 && s.inside === 0;
        box([9, 9, 9], [-9, 9, -9]); o.kept_in_box = T.near(hs[0].p.x, LIM) && T.near(hs[1].p.x, -LIM) && T.near(hs[1].p.y, LIM);
        return o;
      },
    };
  },
};
