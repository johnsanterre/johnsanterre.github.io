// Fundamental theorem of calculus: the area under a curve from a start to a movable end, drawn as a second curve.
// The slope of the area curve at the end equals the height of the first curve there.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, LIM = 1.9, A0 = -1.5, X0 = 0.5, M = 160, NS = 96, H = 1e-3, UP = new V3(0, 1, 0);
export const f = x => 0.25 + 0.7 * Math.cos(1.4 * x);
// the signed area from a to b by Simpson's rule, which never uses an antiderivative
export function area(a, b, n = 64) { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; }
export default {
  id: 'fundamental-theorem', group: 'Calculus', title: 'Fundamental theorem', blurb: 'The slope of the area so far is the height of the curve.',
  create(k) {
    const grid = []; for (let a = -2; a <= 2; a++) grid.push(-2, 0, a, 2, 0, a, a, 0, -2, a, 0, 2);
    k.add(k.segs(grid, 0x9aa3b2, 0.2)); k.add(k.segs([-2, 0, 0, 2, 0, 0, 0, 0, -2, 0, 0, 2], 0xffffff, 0.7));
    const pts = []; for (let i = 0; i <= 80; i++) { const x = -2 + 4 * i / 80; pts.push(new V3(x, 0, f(x))); }
    k.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.022, 6), new THREE.MeshBasicMaterial({ color: C.blue })));
    const rod = (color, r) => { const m = k.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color }))), d = new V3();
      m.set = (a, b) => { d.copy(b).sub(a); const L = d.length(); m.visible = L > 1e-6; if (m.visible) { m.position.copy(a); m.quaternion.setFromUnitVectors(UP, d.divideScalar(L)); m.scale.set(1, L, 1); } }; return m; };
    // the shaded area: a strip of columns from the start to the end, green where it adds and red where it takes away
    const spos = new Float32Array((NS + 1) * 6), scol = new Float32Array((NS + 1) * 6), sidx = [], sg = new THREE.BufferGeometry(), GRN = new THREE.Color(C.green), RED = new THREE.Color(C.red);
    for (let i = 0; i < NS; i++) sidx.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2);
    sg.setAttribute('position', new THREE.BufferAttribute(spos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(scol, 3)); sg.setIndex(sidx);
    const shade = k.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }))); shade.frustumCulled = false;
    const axis = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = 0; v.z = 0; return v; };
    const he = k.handle(new V3(X0, 0, 0), C.yellow, { radius: 0.13, constrain: axis }), hs = k.handle(new V3(A0, 0, 0), C.white, { radius: 0.11, constrain: axis });
    const curve = k.param(M, 1, C.yellow, { opacity: 1, wire: 0 }); curve.mesh.material.emissive.setHex(C.yellow); curve.mesh.material.emissiveIntensity = 0.7;
    const height = rod(C.blue, 0.03), rise = rod(C.blue, 0.03), tan = rod(C.pink, 0.016), run = k.dyn(2, 0xffffff, 0.9), mark = k.dyn(2, 0xffffff, 0.9), dot = k.ball(C.yellow, 0.06), one = k.label('1', '#e8eaee', { size: 0.55, upright: true });
    const s = { a: A0, x: X0, area: 0, slope: 0, fx: 0 }, vals = new Float64Array(M + 1), p = new V3(), q = new V3(); let built = NaN;
    return {
      hint: 'Slide the yellow ball to move the end. The white ball moves the start, which only shifts the area curve.',
      buttons: [],
      s, he, hs, vals,
      update() {
        axis(he.p); axis(hs.p); const a = s.a = hs.p.x, xe = s.x = he.p.x; s.area = area(a, xe); s.fx = f(xe); s.slope = area(xe - H, xe + H, 2) / (2 * H);   // area gained per unit the end moves
        if (a !== built) { built = a; vals[0] = area(a, -2); for (let i = 1; i <= M; i++) vals[i] = vals[i - 1] + area(-2 + 4 * (i - 1) / M, -2 + 4 * i / M, 2);
          curve.set((u, v, out) => { const x = -2 + 4 * u, m = f(x), w = (v - 0.5) * 0.04 / Math.hypot(1, m); return out.set(x - w * m, -0.012, vals[Math.round(u * M)] + w); }); }
        for (let i = 0; i <= NS; i++) { const t = a + (xe - a) * i / NS, z = f(t), c = z * (xe - a) >= 0 ? GRN : RED, n = i * 6;
          spos[n] = spos[n + 3] = t; spos[n + 1] = spos[n + 4] = 0.01; spos[n + 2] = 0; spos[n + 5] = z; scol[n] = scol[n + 3] = c.r; scol[n + 1] = scol[n + 4] = c.g; scol[n + 2] = scol[n + 5] = c.b; }
        sg.attributes.position.needsUpdate = true; sg.attributes.color.needsUpdate = true;
        // the slope triangle on the area curve: one unit along, and up by the height of the blue curve
        const A = s.area, left = xe > 0.9, bx = left ? xe - 1 : xe, rx = left ? xe - 1 : xe + 1, r0 = left ? A - s.fx : A, side = (s.fx >= 0 ? 1 : -1) * (left ? 1 : -1);
        dot.position.set(xe, -0.02, A); height.set(p.set(xe, -0.02, 0), q.set(xe, -0.02, s.fx)); rise.set(p.set(rx, -0.03, r0), q.set(rx, -0.03, r0 + s.fx));
        run.put(0, p.set(bx, -0.03, A)); run.put(1, q.set(bx + 1, -0.03, A)); run.flush(); one.position.set(bx + 0.5, -0.03, A + 0.2 * side);
        tan.set(p.set(xe - (left ? 1 : 0.4), -0.03, A - (left ? 1 : 0.4) * s.fx), q.set(xe + (left ? 0.4 : 1), -0.03, A + (left ? 0.4 : 1) * s.fx));
        mark.put(0, p.set(a, 0, -0.25)); mark.put(1, q.set(a, 0, Math.max(0.25, f(a)))); mark.flush(); k.dirty();
      },
      draw(x) {
        x.font = '32px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Start a = ' + fmt(s.a) + ',  end x = ' + fmt(s.x), 44, 138);
        const row = (label, text, y, col) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 540, y); };
        row('Area from start to end', fmt(s.area, 3), 204, css(C.yellow)); row('Slope of the yellow curve', fmt(s.slope, 3), 260, css(C.pink)); row('Height of the blue curve', fmt(s.fx, 3), 316, css(C.blue));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const top = s.x < s.a ? ['The end is left of the start, so the area is counted', 'backwards and its sign is turned round.'] : ['The yellow curve is the area so far. Green area adds', 'to it and red area, under the axis, takes away.'];
        const why = Math.abs(s.fx) < 0.03 ? ['Here the blue curve crosses the axis, so the area', 'stops changing: the yellow curve is level, at a peak', 'or a dip.']
          : ['Move the end a little and the area changes by a thin', 'strip as tall as the blue curve. So the slope of the', 'area curve is the height of the blue curve.'];
        top.concat(why).forEach((l, i) => x.fillText(l, 44, 396 + 38 * i + (i > 1 ? 14 : 0)));
      },
      reset() { he.p.set(X0, 0, 0); hs.p.set(A0, 0, 0); k.dirty(); },
      test(T) {
        const o = {}, G = x => 0.25 * x + 0.5 * Math.sin(1.4 * x), g = x => 0.25 + 0.7 * Math.cos(1.4 * x), xr = Math.acos(-0.25 / 0.7) / 1.4;   // G is an antiderivative of the curve
        T.step(); o.area_is_antiderivative_difference = T.near(s.area, G(X0) - G(A0), 1e-5); o.slope_is_height = T.near(s.slope, g(X0), 1e-5) && T.near(dot.position.z, s.area, 1e-12);
        T.dragTo(he, new V3(1.2, 1, 1)); T.step(); o.end_moves_on_axis = T.near(he.p.y, 0) && T.near(he.p.z, 0) && T.near(s.area, G(1.2) - G(A0), 1e-5) && T.near(s.slope, g(1.2), 1e-5);
        o.area_curve = Array.from(vals).every((v, i) => T.near(v, G(-2 + 4 * i / M) - G(A0), 1e-5));
        T.dragTo(he, new V3(xr, 0, 0)); T.step(); o.level_where_curve_crosses = T.near(s.slope, 0, 1e-5) && Math.abs(s.fx) < 1e-9 && s.area > area(A0, xr - 0.2) && s.area > area(A0, xr + 0.2);
        const a1 = s.area, sl = s.slope, v0 = vals[40], v1 = vals[120]; T.dragTo(hs, new V3(-0.5, 2, 0)); T.step(); const shift = s.area - a1;
        o.start_only_shifts = T.near(s.slope, sl, 1e-12) && T.near(vals[40] - v0, shift, 1e-6) && T.near(vals[120] - v1, shift, 1e-6) && T.near(shift, G(A0) - G(-0.5), 1e-5);
        T.dragTo(he, hs.p.clone()); T.step(); o.zero_at_start = T.near(s.area, 0, 1e-9) && T.near(s.slope, g(-0.5), 1e-5);
        T.dragTo(he, new V3(-9, 0, 0)); T.step(); o.backwards = T.near(he.p.x, -LIM) && T.near(s.area, G(-LIM) - G(-0.5), 1e-5) && s.area < 0 && T.near(s.slope, g(-LIM), 1e-5);
        return o;
      },
    };
  },
};
