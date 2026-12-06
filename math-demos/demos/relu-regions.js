// A ReLU network with two inputs and one layer of hidden units draws a sheet made of flat pieces. Each unit is
// zero on one side of a straight line and a ramp on the other, so the sheet bends only along that line: one
// crease per unit. The viewer moves the creases, sets how sharply each one folds, and adds units.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, MAXU = 6, COL = [C.yellow, C.pink, C.green, C.blue, C.red, C.teal], cl = (v, a, b) => Math.max(a, Math.min(b, v));
const START = [[1.0, 0.3, 0.8], [-0.6, 0.9, -0.7], [-0.3, -1.1, 0.6], [1.2, -1.0, -0.5], [-1.3, -0.2, 0.5], [0.5, 1.4, 0.6]];
// A unit from its ball p: the crease is the line through (p.x, p.y) square to the direction from the centre, the
// unit is zero on the centre's side and rises with slope 1 beyond it, and the ball's height is its output weight.
export const unit = p => { const d = Math.hypot(p.x, p.y) || 1e-9; return { nx: p.x / d, ny: p.y / d, d, v: p.z }; };
export const pre = (u, x, y) => u.nx * x + u.ny * y - u.d;
export const net = (us, x, y) => { let a = 0; for (const u of us) a += u.v * Math.max(0, pre(u, x, y)); return a; };
// The number of pieces the creases cut the square into: one, plus one for each line, plus one for each crossing
// inside the square (a crossing shared by m lines counts m − 1). Lines that coincide count once.
export function pieces(us, h = 2) {
  const ls = us.filter((u, i) => !us.slice(0, i).some(w => Math.abs(w.nx - u.nx) + Math.abs(w.ny - u.ny) + Math.abs(w.d - u.d) < 1e-7)), pts = []; let count = 1 + ls.length;
  for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) {
    const a = ls[i], b = ls[j], det = a.nx * b.ny - a.ny * b.nx; if (Math.abs(det) < 1e-9) continue;
    const x = (a.d * b.ny - b.d * a.ny) / det, y = (a.nx * b.d - b.nx * a.d) / det;
    if (Math.abs(x) < h && Math.abs(y) < h && !pts.some(p => Math.hypot(p[0] - x, p[1] - y) < 1e-7)) pts.push([x, y]);
  }
  for (const p of pts) count += ls.filter(u => Math.abs(pre(u, p[0], p[1])) < 1e-7).length - 1; return count;
}
// The pieces themselves: the square cut by each crease in turn, as convex polygons (lists of [x, y] corners).
const side = (P, u, sg) => { const Q = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], fa = sg * pre(u, a[0], a[1]), fb = sg * pre(u, b[0], b[1]); if (fa >= 0) Q.push(a); if (fa * fb < 0) { const t = fa / (fa - fb); Q.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); } }); return Q; };
const area = P => Math.abs(P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0)) / 2;
export function cut(us, h = 2) { let ps = [[[-h, -h], [h, -h], [h, h], [-h, h]]]; for (const u of us) ps = ps.flatMap(P => [side(P, u, 1), side(P, u, -1)]).filter(Q => Q.length > 2 && area(Q) > 1e-9); return ps; }
// The same count the slow way: the number of different on/off patterns met on a fine grid of the square.
export function piecesBySampling(us, n = 240, h = 2) { const seen = new Set(); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -h + 2 * h * (i + 0.5) / n, y = -h + 2 * h * (j + 0.5) / n; let b = 0; us.forEach((u, q) => { if (pre(u, x, y) > 0) b |= 1 << q; }); seen.add(b); } return seen.size; }
export default {
  id: 'relu-regions', group: 'ML: neural networks', title: 'ReLU folds space', blurb: 'Each ReLU unit adds one crease to a flat sheet.',
  create(k) {
    k.refGrid(2);
    const s = { n: 2, pieces: 0, scale: 0.6 }, box = v => { v.x = cl(v.x, -1.9, 1.9); v.y = cl(v.y, -1.9, 1.9); v.z = cl(v.z, -1, 1); return v; };
    const hs = START.map((p, i) => k.handle(new V3(...p), COL[i], { radius: 0.13, constrain: box }));
    const MAXV = 900, pos = new Float32Array(MAXV * 3), nor = new Float32Array(MAXV * 3), colr = new Float32Array(MAXV * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(colr, 3));
    const sheet = k.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }))); sheet.frustumCulled = false;
    const lines = COL.map(c => k.dyn(16, c, 1)), stems = k.dyn(2 * MAXU, 0xffffff, 0.45), cols = COL.map(c => new THREE.Color(c)), base = new THREE.Color(0x2a3644), mix = new THREE.Color(), v = new V3(), nv = new V3();
    const show = () => hs.forEach((h, i) => { if (i < s.n) { if (!h.mesh.visible) h.p.set(...START[i]); h.mesh.visible = true; } else { h.p.set(0, 0, 1e4); h.mesh.visible = false; } });
    const units = () => hs.slice(0, s.n).map(h => unit(h.p)); show();
    return {
      hint: 'Move a ball across the floor to move its crease. Lift or lower it to fold the sheet up or down.',
      buttons: [{ label: () => s.n < MAXU ? 'Add a unit' : 'Six is the most', act: () => { s.n = Math.min(MAXU, s.n + 1); show(); } }, { label: () => s.n > 1 ? 'Remove a unit' : 'One is left', act: () => { s.n = Math.max(1, s.n - 1); show(); } }],
      s, hs, units,
      update() {
        const us = units(); let m = 1e-9; for (let j = 0; j <= 16; j++) for (let i = 0; i <= 16; i++) m = Math.max(m, Math.abs(net(us, -2 + i / 4, -2 + j / 4)));
        const S = s.scale = Math.min(0.6, 1.8 / m); s.pieces = pieces(us);
        const used = lines.map(() => 0); let q3 = 0;
        for (const P of cut(us)) {                         // one flat piece: its colour mixes the colours of the units that are on
          const cx = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length; let n = 0, gx = 0, gy = 0; mix.setRGB(0, 0, 0);
          us.forEach((u, q) => { if (pre(u, cx, cy) <= 0) return; mix.add(cols[q]); n++; gx += u.v * u.nx; gy += u.v * u.ny;
            P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if (Math.abs(pre(u, a[0], a[1])) < 1e-7 && Math.abs(pre(u, b[0], b[1])) < 1e-7 && used[q] < 16) { lines[q].put(used[q]++, v.set(a[0], a[1], S * net(us, a[0], a[1]) + 0.012)); lines[q].put(used[q]++, v.set(b[0], b[1], S * net(us, b[0], b[1]) + 0.012)); } }); });
          if (n) mix.multiplyScalar(1 / n).lerp(base, 0.28); else mix.copy(base); nv.set(-S * gx, -S * gy, 1).normalize();
          for (let i = 1; i < P.length - 1 && q3 < MAXV - 3; i++) for (const p of [P[0], P[i], P[i + 1]]) { pos[q3 * 3] = p[0]; pos[q3 * 3 + 1] = p[1]; pos[q3 * 3 + 2] = S * net(us, p[0], p[1]); nor[q3 * 3] = nv.x; nor[q3 * 3 + 1] = nv.y; nor[q3 * 3 + 2] = nv.z; colr[q3 * 3] = mix.r; colr[q3 * 3 + 1] = mix.g; colr[q3 * 3 + 2] = mix.b; q3++; }
        }
        geo.setDrawRange(0, q3); for (const a of ['position', 'normal', 'color']) geo.attributes[a].needsUpdate = true; lines.forEach((ln, q) => ln.flush(used[q]));
        us.forEach((u, q) => { stems.put(2 * q, hs[q].p); stems.put(2 * q + 1, v.set(hs[q].p.x, hs[q].p.y, S * net(us, hs[q].p.x, hs[q].p.y))); }); stems.flush(2 * s.n); k.dirty();
      },
      draw(x) {
        const us = units(), n = s.n, most = 1 + n + n * (n - 1) / 2, row = (label, val, y, c = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = c; x.fillText(label, 44, y); x.fillText(val, 560, y); };
        row('Hidden units (creases)', String(n), 150); row('Flat pieces of the sheet', String(s.pieces), 204, css(C.green)); row('Most that ' + n + (n > 1 ? ' creases' : ' crease') + ' can cut', String(most), 258);
        x.font = '30px ' + SERIF; us.forEach((u, q) => { x.fillStyle = css(COL[q]); x.fillText('fold ' + (u.v > 0 ? '+' : '') + fmt(u.v), 44 + 232 * (q % 3), 318 + 42 * Math.floor(q / 3)); });
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['A unit is zero on the near side of its line and a', 'ramp on the far side, so the sheet bends only there,', 'by the amount shown as its fold. Between the lines', 'every piece is flat. n lines cut the plane into at', 'most 1 + n + n(n − 1)/2 pieces: every pair must cross.'].forEach((l, i) => x.fillText(l, 44, 424 + 38 * i));
      },
      reset() { s.n = 2; hs.forEach((h, i) => { h.mesh.visible = false; h.p.set(...START[i]); }); show(); k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.two_creases_four_pieces = s.n === 2 && s.pieces === 4 && piecesBySampling(units()) === 4 && cut(units()).length === 4;
        let same = true; for (let n = 3; n <= MAXU; n++) { T.press(0); if (s.n !== n || s.pieces !== piecesBySampling(units()) || s.pieces !== cut(units()).length) same = false; } o.count_matches_sampling = same && s.pieces <= 22;
        const us = units(), r = (i, m) => ((i * 7919 + m * 104729) % 1000) / 250 - 2, pat = (x, y) => us.map(u => pre(u, x, y) > 0).join();
        let flat = true, pairs = 0; for (let i = 0; i < 400; i++) { const a = [r(i, 1), r(i, 2)], b = [a[0] + 0.3 * Math.cos(i), a[1] + 0.3 * Math.sin(i)]; if (pat(...a) !== pat(...b)) continue; pairs++; if (Math.abs(net(us, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2) - (net(us, ...a) + net(us, ...b)) / 2) > 1e-12) flat = false; } o.flat_inside_a_piece = flat && pairs > 100;
        const e = 1e-4; o.fold_is_the_weight = us.every((u, q) => { const p = hs[q].p, f = t => net(us, p.x + t * u.nx, p.y + t * u.ny); return T.near((f(e) - 2 * f(0) + f(-e)) / e, u.v, 1e-6); });
        let top = 0; for (let j = 0; j <= 80; j++) for (let i = 0; i <= 80; i++) top = Math.max(top, Math.abs(s.scale * net(us, -2 + i / 20, -2 + j / 20))); o.centre_is_zero_and_sheet_fits = net(us, 0, 0) === 0 && s.scale <= 0.6 && top <= 2;
        for (let n = MAXU; n > 2; n--) T.press(1); T.dragTo(hs[0], new V3(1, 0, 0.5)); T.dragTo(hs[1], new V3(-1, 0, 0.5)); o.parallel_creases_three_pieces = s.n === 2 && s.pieces === 3 && piecesBySampling(units()) === 3;
        T.press(0); T.dragTo(hs[1], new V3(0, 1, 0.5)); T.dragTo(hs[2], new V3(1, 1, -0.5)); o.three_through_one_point = s.n === 3 && s.pieces === 6 && piecesBySampling(units()) === 6 && cut(units()).length === 6;
        T.dragTo(hs[2], new V3(0.5, 0.5, -0.5)); o.three_in_general_position = s.pieces === 7 && piecesBySampling(units()) === 7;
        T.dragTo(hs[0], new V3(9, -9, 9)); o.kept_in_box = T.near(hs[0].p.x, 1.9) && T.near(hs[0].p.y, -1.9) && T.near(hs[0].p.z, 1);
        T.press(1); T.press(1); T.press(1); o.one_unit_two_pieces = s.n === 1 && s.pieces === 2 && !hs[1].mesh.visible;
        return o;
      },
    };
  },
};
