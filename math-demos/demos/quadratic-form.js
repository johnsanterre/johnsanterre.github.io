// Quadratic forms: the surface z = a x² + 2b xy + c y² is a bowl, a dome, a saddle or a trough. The viewer sets the
// three numbers of the symmetric matrix. The signs of its two eigenvalues decide the shape, and its eigenvectors
// are the principal axes: the directions in which the surface bends most and least. The sheet is drawn one unit
// above the floor, round a white ball, so that the parts that curve downward stay in view.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, RMAX = 1.8, ZMAX = 0.95, Z0 = 1, NU = 64, NV = 14, K = 24, TOL = 0.02, TWO = 2 * Math.PI;
const SHAPES = [[0.8, 0.3, 0.4], [0.5, 0.75, -0.25], [0.5, 0.5, 0.5], [-0.75, 0.25, -0.5]];
export const form = (a, b, c, x, y) => a * x * x + 2 * b * x * y + c * y * y;
// The eigenvalues of [[a, b], [b, c]], larger first, and the angle of the eigenvector of the larger one.
export function eigen(a, b, c) { const m = (a + c) / 2, r = Math.hypot((a - c) / 2, b); return { l1: m + r, l2: m - r, th: r < 1e-12 ? 0 : 0.5 * Math.atan2(2 * b, a - c) }; }
export const kind = (l1, l2) => l2 > TOL ? 'bowl' : l1 < -TOL ? 'dome' : l1 > TOL && l2 < -TOL ? 'saddle' : l1 > TOL ? 'trough' : l2 < -TOL ? 'ridge' : 'flat';
const toT = v => (v + 1) / 2, toV = t => { const v = 2 * t - 1, r = Math.round(v * 4) / 4; return Math.abs(v - r) < 0.035 ? r : v; };   // a rail reads −1 to 1 and settles on quarters
export default {
  id: 'quadratic-form', group: 'Linear algebra', title: 'Quadratic forms', blurb: 'Bowl, saddle or trough: the eigenvalues decide.',
  create(k) {
    k.refGrid(2); k.ball(0xffffff, 0.05).position.set(0, 0, Z0); k.add(k.segs([0, 0, 0, 0, 0, Z0], 0xffffff, 0.5));
    const rails = [-1.5, 0, 1.5].map(cx => k.rail(new V3(cx - 0.6, -2.45, 0), new V3(cx + 0.6, -2.45, 0)));
    const hs = rails.map((rl, i) => k.handle(rl.at(toT(SHAPES[0][i])), C.yellow, { radius: 0.13, constrain: v => v.copy(rl.at(toT(toV(rl.t(v))))) }));
    const tags = ['a', 'b', 'c'].map(t => k.label(t, css(C.yellow), { size: 0.7 }));
    const nV = (NU + 1) * (NV + 1), pos = new Float32Array(nV * 3), col = new Float32Array(nV * 3), idx = [];
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const p = j * (NU + 1) + i; idx.push(p, p + 1, p + NU + 2, p, p + NU + 2, p + NU + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
    const surf = k.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.88 }))); surf.frustumCulled = false;
    const wire = k.dyn(2 * (NU / 4) * NV + 2 * NU, 0xffffff, 0.3), axes = [k.dyn(2 * K + 1, C.green, 1, true), k.dyn(2 * K + 1, C.pink, 1, true)], floor = [k.dyn(2, C.green, 0.6), k.dyn(2, C.pink, 0.6)];
    const lab = [k.label('λ₁', css(C.green), { size: 0.7, upright: true }), k.label('λ₂', css(C.pink), { size: 0.7, upright: true })];
    const lo = new THREE.Color(0x2a5fb0), mid = new THREE.Color(0x3aa7c4), hi = new THREE.Color(0xf0e6a0), cc = new THREE.Color(), v = new V3();
    const s = { a: 0, b: 0, c: 0, l1: 0, l2: 0, th: 0, kind: '', shape: 0 }; let drawn = '';
    // how far the sheet runs in the direction with curvature lam: to the edge of the disc, or to the height limit
    const reach = lam => Math.min(RMAX, Math.sqrt(ZMAX / Math.max(Math.abs(lam), 1e-9)));
    const load = n => { s.shape = n; hs.forEach((h, i) => h.p.copy(rails[i].at(toT(SHAPES[n][i])))); };
    return {
      hint: 'Slide the three yellow balls to set a, b and c. The green and pink curves are the principal axes.',
      buttons: [{ label: () => 'Next shape', act: () => load((s.shape + 1) % SHAPES.length) }],
      s, hs, rails, pos,
      update() {
        [s.a, s.b, s.c] = hs.map((h, i) => toV(rails[i].t(h.p))); Object.assign(s, eigen(s.a, s.b, s.c)); s.kind = kind(s.l1, s.l2);
        hs.forEach((h, i) => tags[i].position.set(h.p.x, h.p.y, 0.4));
        const key = s.a + '|' + s.b + '|' + s.c; if (key === drawn) return; drawn = key;
        let w = 0; for (let i = 0, n = 0; i <= NU; i++) {
          const th = TWO * i / NU, cx = Math.cos(th), cy = Math.sin(th), lam = form(s.a, s.b, s.c, cx, cy), R = reach(lam);
          for (let j = 0; j <= NV; j++) { const r = R * j / NV, z = lam * r * r, p = (j * (NU + 1) + i) * 3, t = z / ZMAX; pos[p] = r * cx; pos[p + 1] = r * cy; pos[p + 2] = Z0 + z;
            if (t < 0) cc.lerpColors(mid, lo, -t); else cc.lerpColors(mid, hi, t); col[p] = cc.r; col[p + 1] = cc.g; col[p + 2] = cc.b; }
        }
        const at = (i, j) => v.fromArray(pos, (j * (NU + 1) + i) * 3).setZ(v.z + 0.006);
        for (let i = 0; i < NU; i++) { if (i % 4 === 0) for (let j = 0; j < NV; j++) { wire.put(w++, at(i, j)); wire.put(w++, at(i, j + 1)); } wire.put(w++, at(i, NV)); wire.put(w++, at(i + 1, NV)); }
        wire.flush(w); geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
        [[s.l1, s.th], [s.l2, s.th + Math.PI / 2]].forEach(([lam, th], n) => { const R = reach(lam), cx = Math.cos(th), cy = Math.sin(th);
          for (let i = 0; i <= 2 * K; i++) { const r = R * (i - K) / K; axes[n].put(i, v.set(r * cx, r * cy, Z0 + lam * r * r + 0.015)); } axes[n].flush();
          floor[n].put(0, v.set(-R * cx, -R * cy, 0)); floor[n].put(1, v.set(R * cx, R * cy, 0)); floor[n].flush(); lab[n].position.set(R * cx * 1.08, R * cy * 1.08, Z0 + lam * R * R + 0.22); });
        k.dirty();
      },
      draw(x) {
        x.font = '50px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText({ bowl: 'A bowl', dome: 'A dome', saddle: 'A saddle', trough: 'A trough', ridge: 'A ridge', flat: 'A flat sheet' }[s.kind], 44, 160);
        x.font = '36px ' + SERIF; x.fillStyle = css(C.yellow); x.textAlign = 'right'; [[s.a, s.b], [s.b, s.c]].forEach((r, i) => r.forEach((t, j) => x.fillText(fmt(t), 570 + 130 * j, 136 + 46 * i))); x.textAlign = 'left';
        x.strokeStyle = '#e8eaee'; x.lineWidth = 3; x.beginPath(); x.moveTo(478, 100); x.lineTo(466, 100); x.lineTo(466, 196); x.lineTo(478, 196); x.moveTo(702, 100); x.lineTo(714, 100); x.lineTo(714, 196); x.lineTo(702, 196); x.stroke();
        x.font = '30px ' + SANS; x.fillStyle = '#9aa3b2'; x.fillText('z = ' + fmt(s.a) + ' x² ' + (s.b < 0 ? '− ' : '+ ') + fmt(Math.abs(2 * s.b)) + ' xy ' + (s.c < 0 ? '− ' : '+ ') + fmt(Math.abs(s.c)) + ' y²', 44, 222);
        const bend = l => l > TOL ? 'curves upward' : l < -TOL ? 'curves downward' : 'stays level';
        const row = (label, l, y, colr) => { x.font = '40px ' + SERIF; x.fillStyle = colr; x.fillText(label + ' = ' + fmt(l), 44, y); x.font = '30px ' + SANS; x.fillText(bend(l), 330, y - 3); };
        row('λ₁', s.l1, 290, css(C.green)); row('λ₂', s.l2, 344, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const why = { bowl: ['Both eigenvalues are positive, so the surface rises', 'in every direction from the white ball at its centre.'], dome: ['Both eigenvalues are negative, so the surface falls', 'in every direction from the white ball at its centre.'],
          saddle: ['The eigenvalues have opposite signs: up along the', 'green axis, down along the pink one. The centre is', 'neither a lowest nor a highest point.'], trough: ['One eigenvalue is zero. Along the pink axis the', 'surface stays level, like the bottom of a gutter.'],
          ridge: ['One eigenvalue is zero. Along the green axis the', 'surface stays level, like the top of a roof.'], flat: ['Both eigenvalues are zero. The form is zero', 'everywhere.'] }[s.kind];
        why.concat(['The two curves run along the eigenvectors. Along', 'them the height above the white ball is λ times the', 'distance squared.']).forEach((l, i) => x.fillText(l, 44, 412 + 38 * i));
      },
      reset() { load(0); k.dirty(); },
      test(T) {
        const o = {}, set = (i, val) => T.dragTo(hs[i], rails[i].at(toT(val))), Q = (x, y) => form(s.a, s.b, s.c, x, y);
        const eig = () => { const c = Math.cos(s.th), n = Math.sin(s.th); return T.near(s.a * c + s.b * n, s.l1 * c, 1e-9) && T.near(s.b * c + s.c * n, s.l1 * n, 1e-9) && T.near(-s.a * n + s.b * c, -s.l2 * n, 1e-9) && T.near(-s.b * n + s.c * c, s.l2 * c, 1e-9); };
        // the shape named by brute force: the signs of the form all the way round the unit circle
        const brute = () => { let lo = 9, hi = -9; for (let i = 0; i < 3600; i++) { const q = Q(Math.cos(i * Math.PI / 1800), Math.sin(i * Math.PI / 1800)); lo = Math.min(lo, q); hi = Math.max(hi, q); } return { lo, hi, kind: kind(hi, lo) }; };
        T.step(); o.start_values = T.near(s.a, 0.8, 1e-9) && T.near(s.b, 0.3, 1e-9) && T.near(s.c, 0.4, 1e-9) && T.near(s.l1 + s.l2, s.a + s.c, 1e-12) && T.near(s.l1 * s.l2, s.a * s.c - s.b * s.b, 1e-12);
        o.eigenvectors = eig() && T.near(Q(Math.cos(s.th), Math.sin(s.th)), s.l1, 1e-12) && T.near(Q(-Math.sin(s.th), Math.cos(s.th)), s.l2, 1e-12);
        const b0 = brute(); o.extremes_are_the_eigenvalues = T.near(b0.hi, s.l1, 1e-5) && T.near(b0.lo, s.l2, 1e-5) && s.kind === 'bowl' && b0.kind === 'bowl';
        let on = true; for (let p = 0; p < pos.length; p += 3) if (Math.abs(pos[p + 2] - Z0 - Q(pos[p], pos[p + 1])) > 1e-5 || Math.abs(pos[p + 2] - Z0) > ZMAX + 1e-5 || Math.hypot(pos[p], pos[p + 1]) > RMAX + 1e-5) on = false; o.sheet_is_the_graph = on;
        T.press(0); T.step(); o.saddle = s.kind === 'saddle' && brute().kind === 'saddle' && s.l1 > 0 && s.l2 < 0 && eig(); T.press(0); T.step(); o.trough = s.kind === 'trough' && Math.abs(s.l2) < 1e-12 && T.near(s.l1, 1, 1e-12) && Math.abs(brute().lo) < 1e-6 && eig();
        T.press(0); T.step(); o.dome = s.kind === 'dome' && brute().kind === 'dome' && eig();
        set(0, 0.62); set(1, -0.41); set(2, -0.9); T.step(); o.sliders_set_the_matrix = T.near(s.a, 0.62, 1e-9) && T.near(s.b, -0.41, 1e-9) && T.near(s.c, -0.9, 1e-9) && eig() && T.near(s.l1 * s.l2, s.a * s.c - s.b * s.b, 1e-12);
        set(1, 0.02); set(2, -0.03); set(0, 0.52); T.step(); o.settles_on_round_values = s.b === 0 && s.c === 0 && s.a === 0.5 && s.kind === 'trough' && T.near(hs[0].p.y, -2.45, 1e-9);
        set(0, 0.01); T.step(); o.all_zero_is_flat = s.kind === 'flat' && s.l1 === 0 && s.l2 === 0;
        return o;
      },
    };
  },
};
