// Julia sets. Each step replaces z by z² + c. The filled Julia set of c is every starting point whose orbit stays
// bounded; it stands on the wall for the c the viewer chooses, with the orbit of one starting point drawn over it.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NORB = 40, LIMIT = 200, CMAX = 2, YO = -0.03;
const PRESETS = [{ name: 'Rabbit', c: [-0.123, 0.745] }, { name: 'Basilica', c: [-1, 0] }, { name: 'Dendrite', c: [0, 1] }, { name: 'Dust', c: [0.4, 0.3] }, { name: 'Round disc', c: [0, 0] }], Z0 = [0.5, 0.25];
export const step = (z, c) => [z[0] * z[0] - z[1] * z[1] + c[0], 2 * z[0] * z[1] + c[1]];
// The number of steps before the orbit of z leaves the disc of radius 2, or -1 if it has not left after max steps.
// For |c| <= 2 a point outside that disc can never come back, so leaving it is the same as escaping to infinity.
export function escape(z, c, max = LIMIT) { for (let n = 0; n <= max; n++) { if (z[0] * z[0] + z[1] * z[1] > 4) return n; z = step(z, c); } return -1; }
const VERT = 'varying vec2 vz; void main() { vz = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FRAG = `uniform vec2 c; varying vec2 vz;
void main() { vec2 z = vz; float n = 0.0;
  for (int i = 0; i < 60; i++) { if (dot(z, z) > 4.0) break; z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c; n += 1.0; }
  if (dot(z, z) <= 4.0) gl_FragColor = vec4(0.16, 0.67, 0.79, 0.95);
  else { float t = sqrt(n / 60.0); gl_FragColor = vec4(mix(vec3(0.03, 0.05, 0.09), vec3(0.42, 0.36, 0.62), t), 0.88); } }`;
const cx = (a, b) => fmt(a) + (b < 0 ? ' − ' : ' + ') + fmt(Math.abs(b)) + 'i';
export default {
  id: 'julia-set', group: 'Complex numbers', title: 'Julia sets', blurb: 'Choose c and see which orbits of z² + c stay bounded.',
  create(k) {
    const uni = { c: { value: new THREE.Vector2() } };
    const wall = k.add(new THREE.Mesh(new THREE.PlaneGeometry(4, 4).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide }))); wall.frustumCulled = false;
    k.add(k.segs([-2, 0, 0, 2, 0, 0, 0, 0, -2, 0, 0, 2, -2, 0, -2, 2, 0, -2, 2, 0, -2, 2, 0, 2, 2, 0, 2, -2, 0, 2, -2, 0, 2, -2, 0, -2], 0xffffff, 0.3));
    const s = { preset: 0, c: [0, 0], z: [0, 0], esc: 0, whole: true, orbit: [] };
    const inDisc = v => { v.y = 0; const r = Math.hypot(v.x, v.z); if (r > CMAX) { v.x *= CMAX / r; v.z *= CMAX / r; } return v; }, inBox = v => { v.y = 0; v.x = Math.max(-2, Math.min(2, v.x)); v.z = Math.max(-2, Math.min(2, v.z)); return v; };
    const hc = k.handle(new V3(PRESETS[0].c[0], 0, PRESETS[0].c[1]), C.yellow, { radius: 0.12, constrain: inDisc }), hz = k.handle(new V3(Z0[0], 0, Z0[1]), C.pink, { radius: 0.11, constrain: inBox });
    const path = k.dyn(NORB + 1, C.pink, 1, true), dots = k.add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: C.pink }), NORB + 1)), m4 = new THREE.Matrix4(); dots.frustumCulled = false;
    const lc = k.label('c', css(C.yellow), { size: 0.7 }), lz = k.label('z', css(C.pink), { size: 0.7 }), v = new V3();
    return {
      hint: 'Grab the yellow ball to choose c: the set changes at once. Grab the pink ball to start the orbit elsewhere.',
      buttons: [{ label: () => PRESETS[(s.preset + 1) % PRESETS.length].name, act: () => { s.preset = (s.preset + 1) % PRESETS.length; const c = PRESETS[s.preset].c; hc.p.set(c[0], 0, c[1]); } }],
      s, hc, hz,
      update() {
        s.c = [hc.p.x, hc.p.z]; s.z = [hz.p.x, hz.p.z]; uni.c.value.set(s.c[0], s.c[1]); s.esc = escape(s.z, s.c); s.whole = escape([0, 0], s.c, 2 * LIMIT) < 0;
        // the orbit, drawn until it leaves the frame; its last leg is cut off at the frame's edge
        let z = s.z, n = 0; s.orbit = [z]; path.put(n++, v.set(z[0], YO, z[1]));
        while (n <= NORB) { const q = step(z, s.c); s.orbit.push(q); const big = Math.max(Math.abs(q[0]), Math.abs(q[1])); if (big > 2) { const t = (2 - Math.max(Math.abs(z[0]), Math.abs(z[1]))) / (big - Math.max(Math.abs(z[0]), Math.abs(z[1]))); path.put(n++, v.set(z[0] + t * (q[0] - z[0]), YO, z[1] + t * (q[1] - z[1]))); break; } z = q; path.put(n++, v.set(z[0], YO, z[1])); }
        path.flush(n); for (let i = 0; i < n; i++) dots.setMatrixAt(i, m4.makeTranslation(path.arr[3 * i], YO, path.arr[3 * i + 2])); dots.count = n; dots.instanceMatrix.needsUpdate = true;
        lc.position.set(hc.p.x + 0.22, YO, hc.p.z + 0.2); lz.position.set(hz.p.x + 0.22, YO, hz.p.z + 0.2); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 300, y); };
        row('c', cx(s.c[0], s.c[1]), 150, css(C.yellow)); row('Start z', cx(s.z[0], s.z[1]), 202, css(C.pink));
        row('Its orbit', s.esc < 0 ? 'stays within 2 for ' + LIMIT + ' steps' : s.esc === 0 ? 'starts outside the disc' : 'escapes after ' + s.esc + (s.esc === 1 ? ' step' : ' steps'), 254, css(C.pink));
        row('The set is', s.whole ? 'in one piece' : 'dust: no two points joined', 306, css(C.teal));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Each step replaces z by z² + c. The bright region is', 'every start whose orbit never leaves the disc of radius', '2 (tested for 60 steps); a start outside it runs away.', 'The pink path is the orbit of the pink ball.',
          s.whole ? 'The orbit of 0 stays within 2 here (' + 2 * LIMIT + ' steps tested),' : 'The orbit of 0 runs away here, and that is exactly', s.whole ? 'which is exactly when the set is in one piece.' : 'when the set falls apart into dust.'].forEach((l, i) => x.fillText(l, 44, 372 + 37 * i));
      },
      reset() { s.preset = 0; hc.p.set(PRESETS[0].c[0], 0, PRESETS[0].c[1]); hz.p.set(Z0[0], 0, Z0[1]); k.dirty(); },
      test(T) {
        const o = {}, near2 = (a, b, e = 1e-9) => T.near(a[0], b[0], e) && T.near(a[1], b[1], e); T.step();
        // a fixed point of z² + c from the quadratic formula, with the square root of 1 - 4c taken by the half-angle rule
        const d = [1 - 4 * s.c[0], -4 * s.c[1]], m = Math.hypot(...d), rt = [Math.sqrt((m + d[0]) / 2), Math.sign(d[1]) * Math.sqrt((m - d[0]) / 2)], fix = [(1 - rt[0]) / 2, -rt[1] / 2];
        T.dragTo(hz, new V3(fix[0], 0.5, fix[1])); T.step(); o.fixed_point_stays = near2(s.orbit[1], fix, 1e-9) && T.near(hz.p.y, 0) && s.preset === 0 && T.near(uni.c.value.x, PRESETS[0].c[0], 1e-6);
        o.rabbit_in_one_piece = s.whole && escape([0, 0], [0.26, 0]) > 0 && escape([0, 0], [0.24, 0], 5000) < 0;
        T.dragTo(hc, new V3(0, 0, 0)); T.dragTo(hz, new V3(0.9, 0, 0.3)); T.step();
        const r0 = Math.hypot(0.9, 0.3), a0 = Math.atan2(0.3, 0.9); o.c_zero_is_the_unit_disc = [1, 2, 3, 4].every(n => near2(s.orbit[n], [r0 ** (2 ** n) * Math.cos(2 ** n * a0), r0 ** (2 ** n) * Math.sin(2 ** n * a0)], 1e-9)) && s.esc < 0 && escape([0.6, 0.79], [0, 0]) < 0 && escape([0.6, 0.81], [0, 0]) > 0;
        T.dragTo(hc, new V3(-2, 0, 0)); T.dragTo(hz, new V3(2 * Math.cos(0.7), 0, 0)); T.step();   // for c = -2 the orbit of 2 cos t is 2 cos 2t, 2 cos 4t, ...
        o.c_minus_two_is_a_segment = [1, 2, 3, 4, 5].every(n => near2(s.orbit[n], [2 * Math.cos(2 ** n * 0.7), 0], 1e-6)) && escape([2 * Math.cos(0.7), 0], [-2, 0]) < 0 && escape([0, 0], [-2, 0], 2 * LIMIT) < 0 && escape([0.5, 0.05], [-2, 0]) > 0 && escape([2.01, 0], [-2, 0]) === 0;
        T.dragTo(hc, new V3(1, 0, 0)); T.dragTo(hz, new V3(0, 0, 0)); T.step(); o.c_one_is_dust = !s.whole && s.esc === 3 && near2(s.orbit[3], [5, 0]) && s.orbit.length === 4;
        let sym = true; for (const q of [[0.3, 0.4], [-1.1, 0.2], [0.05, -0.9], [1.3, 1.1]]) for (const c of [[-0.123, 0.745], [0.4, 0.3], [-1, 0]]) if (escape(q, c) !== escape([-q[0], -q[1]], c)) sym = false; o.symmetric_about_zero = sym;
        T.dragTo(hc, new V3(3, 1, 3)); T.dragTo(hz, new V3(-5, 0, 9)); T.step(); o.kept_on_the_wall = T.near(Math.hypot(...s.c), CMAX, 1e-9) && T.near(hc.p.y, 0) && T.near(hz.p.x, -2) && T.near(hz.p.z, 2);
        T.press(0); o.next_preset = s.preset === 1 && near2(s.c, [-1, 0]) && s.whole;
        return o;
      },
    };
  },
};
