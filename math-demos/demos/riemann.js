// Volume under a surface: n by n boxes stand under the surface, and their total volume closes on the integral.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, A = 1.5, NMAX = 16, N0 = 3, EXACT = 11.025;
export const f = (x, y) => 1.6 - 0.25 * (x * x + y * y);
export default {
  id: 'riemann', group: 'Calculus', title: 'Volume under a surface', blurb: 'More boxes, and their volume closes on the integral.',
  create(k) {
    k.refGrid(2); k.surface(f, { half: A, n: 30, every: 5, opacity: 0.32 });
    const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5);
    const boxes = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: C.blue, emissive: C.blue, emissiveIntensity: 0.12 }), NMAX * NMAX); boxes.frustumCulled = false; k.add(boxes);
    const rail = k.rail(new V3(-A, -2.4, 0), new V3(A, -2.4, 0)), tOf = n => (n - 1) / (NMAX - 1);
    const hn = k.handle(rail.at(tOf(N0)), C.white, { constrain: rail.constrain }), ln = k.label('n', '#ffffff', { size: 0.8 });
    const s = { n: 0, low: false, sum: 0, built: '' }, M = new THREE.Matrix4();
    function build() {
      const n = s.n, h = 2 * A / n; let i = 0; s.sum = 0;
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
        const x = -A + (a + 0.5) * h, y = -A + (b + 0.5) * h;
        const z = s.low ? Math.min(f(x - h / 2, y - h / 2), f(x + h / 2, y - h / 2), f(x - h / 2, y + h / 2), f(x + h / 2, y + h / 2)) : f(x, y);
        s.sum += z * h * h; M.makeScale(h * 0.94, h * 0.94, Math.max(z, 1e-4)).setPosition(x, y, 0); boxes.setMatrixAt(i++, M);
      }
      boxes.count = i; boxes.instanceMatrix.needsUpdate = true; k.dirty();
    }
    return {
      hint: 'Slide the white ball along its rail to change the number of boxes.',
      buttons: [{ label: () => s.low ? 'Use middle' : 'Use lowest', act: () => { s.low = !s.low; } }],
      s,
      update() {
        s.n = 1 + Math.round(rail.t(hn.p) * (NMAX - 1)); const key = s.n + '|' + s.low; if (key !== s.built) { s.built = key; build(); }
        ln.position.set(hn.p.x, hn.p.y, hn.p.z + 0.42);
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '40px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 430, y); };
        x.font = '32px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('z = 1.6 − 0.25 (x² + y²), over a 3 by 3 square', 44, 138);
        row('Boxes', s.n + ' × ' + s.n + ' = ' + s.n * s.n, 216); row('Volume of the boxes', fmt(s.sum, 3), 276, css(C.blue));
        row('Exact volume', EXACT.toFixed(3), 336, css(C.yellow)); row('Difference', fmt(s.sum - EXACT, 3), 396, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText(s.low ? 'Each box is as tall as the lowest point above it,' : 'Each box is as tall as the surface above its middle,', 44, 470);
        x.fillText(s.low ? 'so the boxes always hold less than the true volume.' : 'so part of each box pokes through the surface.', 44, 508);
        x.fillText('Twice as many boxes each way cuts the difference', 44, 556); x.fillText(s.low ? 'to about half.' : 'to a quarter.', 44, 594);
      },
      reset() { s.low = false; hn.p.copy(rail.at(tOf(N0))); k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.three = s.n === 3 && boxes.count === 9 && T.near(s.sum, 11.4);
        T.dragTo(hn, new V3(-5, -2.4, 0)); T.step(); o.one_box = s.n === 1 && boxes.count === 1 && T.near(s.sum, 14.4) && T.near(hn.p.x, -A);
        T.dragTo(hn, new V3(5, -2, 1)); T.step(); o.sixteen = s.n === 16 && boxes.count === 256 && T.near(s.sum, EXACT + 3.375 / 256) && T.near(hn.p.z, 0);
        T.press(0); o.lowest_is_under = s.low && s.sum < EXACT; T.dragTo(hn, new V3(-5, -2.4, 0)); T.step(); o.lowest_one_box = T.near(s.sum, 0.475 * 9);
        return o;
      },
    };
  },
};
