// Solid of revolution: a profile curve spun about the upright axis makes a vase. A stack of thin discs, each of
// volume pi r^2 times its thickness, adds up to the vase's volume, and thinner discs close on the exact value.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, HT = 2, NMAX = 24, N0 = 6, R0 = [0.9, 0.5, 1.1], RMIN = 0.2, RMAX = 1.4, TICKS = [1, 6, 12, 18, 24].map(n => ({ i: n - 1, label: String(n) }));
// the profile: the parabola through the three radii p at heights 0, 1 and 2
export const radius = (p, z) => { const u = z - 1; return p[1] + (p[2] - p[0]) / 2 * u + (p[0] + p[2] - 2 * p[1]) / 2 * u * u; };
// pi times the integral of r^2 over the height, worked out term by term from the parabola's coefficients
export const exactVolume = p => { const c0 = p[1], c1 = (p[2] - p[0]) / 2, c2 = (p[0] + p[2] - 2 * p[1]) / 2; return Math.PI * (2 * c0 * c0 + 2 / 3 * (c1 * c1 + 2 * c0 * c2) + 2 / 5 * c2 * c2); };
// n discs of equal thickness, each as wide as the profile at its middle height
export function discVolume(p, n) { const h = HT / n; let s = 0; for (let i = 0; i < n; i++) s += Math.PI * radius(p, (i + 0.5) * h) ** 2 * h; return s; }
export default {
  id: 'solid-of-revolution', group: 'Calculus', title: 'Solid of revolution', blurb: 'Spin a profile into a vase and fill it with discs.',
  create(k) {
    k.refGrid(2); k.add(k.segs([0, 0, 0, 0, 0, 2.2], 0xffffff, 0.9));
    const discs = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 40).rotateX(Math.PI / 2).translate(0, 0, 0.5), new THREE.MeshLambertMaterial({ color: C.blue, emissive: C.blue, emissiveIntensity: 0.12 }), NMAX); discs.frustumCulled = false; k.add(discs);
    const ghost = k.param(16, 40, C.white, { opacity: 0.13, wire: 0.22, everyU: 4, everyV: 5 }), profile = k.param(40, 1, C.yellow, { opacity: 1, wire: 0 }); profile.mesh.material.emissive.setHex(C.yellow); profile.mesh.material.emissiveIntensity = 0.7;
    const hp = []; for (const i of [1, 0, 2]) hp[i] = k.handle(new V3(R0[i], 0, i), C.yellow, { radius: 0.11, constrain: v => { v.x = Math.max(RMIN, Math.min(RMAX, v.x)); v.y = 0; v.z = i; return v; } });
    const rail = k.rail(new V3(-1.4, -1.9, 0), new V3(1.4, -1.9, 0)), tOf = n => (n - 1) / (NMAX - 1), hn = k.handle(rail.at(tOf(N0)), C.white, { radius: 0.12, constrain: rail.constrain }), ln = k.label('n', '#ffffff', { size: 0.8 });
    const s = { p: R0.slice(), n: N0, sum: 0, exact: 0, errs: [], straight: false }, M = new THREE.Matrix4(); let built = '';
    function build() {
      const p = s.p, n = s.n, h = HT / n; s.sum = discVolume(p, n); s.exact = exactVolume(p); s.straight = Math.abs(p[0] - p[1]) < 0.01 && Math.abs(p[2] - p[1]) < 0.01;
      for (let i = 0; i < n; i++) { const r = Math.abs(radius(p, (i + 0.5) * h)); M.makeScale(r, r, h * 0.94).setPosition(0, 0, i * h + h * 0.03); discs.setMatrixAt(i, M); }
      discs.count = n; discs.instanceMatrix.needsUpdate = true; for (let i = 0; i < NMAX; i++) s.errs[i] = Math.abs(discVolume(p, i + 1) - s.exact);
      ghost.set((u, v, out) => { const z = HT * u, r = radius(p, z); return out.set(r * Math.cos(2 * Math.PI * v), r * Math.sin(2 * Math.PI * v), z); });
      profile.set((u, v, out) => out.set(radius(p, HT * u) + (v - 0.5) * 0.05, 0, HT * u)); k.dirty();
    }
    return {
      hint: 'Pull a yellow ball in or out to bend the profile. Slide the white ball to change the number of discs.',
      buttons: [],
      s, hp, hn, rail, discs,
      chart: () => ({ title: 'How far off the discs are', xlabel: 'Number of discs', ylabel: 'Difference in volume (log scale)', log: true, floor: 1e-4, xmax: NMAX - 1, xticks: TICKS,
        series: [{ name: 'Discs against the exact volume', color: css(C.pink), ys: s.errs, dots: true, mark: s.n - 1 }] }),
      update() {
        hp.forEach((h, i) => { s.p[i] = h.p.x; }); s.n = 1 + Math.round(rail.t(hn.p) * (NMAX - 1)); const key = s.p.join() + '|' + s.n; if (key !== built) { built = key; build(); }
        ln.position.set(hn.p.x, hn.p.y, 0.4);
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '40px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 430, y); };
        row('Discs', String(s.n), 160); row('Volume of the discs', fmt(s.sum, 3), 220, css(C.blue)); row('Exact volume', fmt(s.exact, 3), 280, css(C.yellow)); row('Difference', fmt(s.sum - s.exact, 4), 340, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.straight ? ['The profile is straight up, so the solid is a cylinder', 'and the discs fill it exactly, however few there are.']
          : ['Each disc is a flat cylinder: π × radius² × thickness,', 'as wide as the yellow profile at its middle height.', 'The exact volume is the limit as the discs get thin:', 'π times the integral of radius² over the height.', 'Twice as many discs: about a quarter of the difference.']).forEach((l, i) => x.fillText(l, 44, 420 + 38 * i));
      },
      reset() { hp.forEach((h, i) => h.p.set(R0[i], 0, i)); hn.p.copy(rail.at(tOf(N0))); k.dirty(); },
      test(T) {
        const o = {}, lag = (p, z) => p[0] * (z - 1) * (z - 2) / 2 - p[1] * z * (z - 2) + p[2] * z * (z - 1) / 2;          // the same parabola, written from its three points
        const simpson = p => { const n = 2000, h = HT / n; let t = lag(p, 0) ** 2 + lag(p, HT) ** 2; for (let i = 1; i < n; i++) t += lag(p, i * h) ** 2 * (i % 2 ? 4 : 2); return Math.PI * t * h / 3; };
        const set = r => { hp.forEach((h, i) => T.dragTo(h, new V3(r[i], 0.5, i + 0.3))); T.step(); };
        T.step(); let sum = 0; for (let i = 0; i < N0; i++) sum += Math.PI * lag(R0, (i + 0.5) / 3) ** 2 / 3;
        o.start = s.n === N0 && discs.count === N0 && T.near(s.sum, sum, 1e-9) && T.near(s.exact, simpson(R0), 1e-9);
        o.quarter_when_doubled = T.near((discVolume(R0, 8) - s.exact) / (discVolume(R0, 16) - s.exact), 4, 0.05) && s.errs[23] < s.errs[5];
        set([1, 1, 1]); o.cylinder_is_exact = s.straight && T.near(s.exact, 2 * Math.PI, 1e-9) && T.near(s.sum, 2 * Math.PI, 1e-9) && T.near(hp[1].p.y, 0) && T.near(hp[2].p.z, 2);
        set([0.4, 0.8, 1.2]); o.cone_frustum = T.near(s.exact, Math.PI * 2 / 3 * (0.16 + 0.48 + 1.44), 1e-9) && s.sum < s.exact;
        set([1.3, 0.3, 0.6]); T.dragTo(hn, new V3(9, -1, 1)); T.step(); o.most_discs = s.n === NMAX && discs.count === NMAX && T.near(s.exact, simpson([1.3, 0.3, 0.6]), 1e-9) && Math.abs(s.sum - s.exact) < 0.01;
        T.dragTo(hn, new V3(-9, -1.9, 0)); T.step(); o.one_disc = s.n === 1 && discs.count === 1 && T.near(s.sum, Math.PI * 0.09 * 2, 1e-9);
        T.dragTo(hp[0], new V3(9, 1, 1)); T.dragTo(hp[2], new V3(-9, 1, 1)); T.step(); o.radius_limits = T.near(hp[0].p.x, RMAX) && T.near(hp[2].p.x, RMIN) && T.near(hp[0].p.z, 0);
        return o;
      },
    };
  },
};
