// Nearest neighbours: a question ball takes the colour most common among its k nearest labelled points.
import { THREE, C, css, fmt, rng, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, KS = [1, 3, 5, 7], N = 26;
function points() {
  const r = rng(91), out = [], g = () => (r() + r() + r() - 1.5) * 1.1;
  for (let i = 0; i < N; i++) { const red = i % 2 === 0, c = red ? [0.7, 0.5, 0.3] : [-0.7, -0.4, -0.2]; out.push({ red, p: clampBox(new V3(c[0] + g(), c[1] + g(), c[2] + g()), 1.9) }); }
  return out;
}
export function vote(pts, q, k) {
  const near = pts.map((p, i) => ({ i, d: p.p.distanceTo(q) })).sort((a, b) => a.d - b.d).slice(0, k);
  const red = near.filter(n => pts[n.i].red).length; return { near, red, blue: k - red, isRed: red > k - red };
}
export default {
  id: 'knn', group: 'ML: models', title: 'Nearest neighbours', blurb: 'A new point takes the colour of its neighbours.',
  create(k) {
    k.refGrid(2);
    const pts = points(), s = { ki: 1, v: null };
    pts.forEach(pt => { k.ball(pt.red ? C.red : C.blue, 0.07).position.copy(pt.p); });
    const q = k.handle(new V3(0, 0, 0.2), C.yellow, { radius: 0.13, constrain: v => clampBox(v, 2) });
    const core = k.ball(C.yellow, 0.07), lines = k.dyn(2 * 7, 0xffffff, 0.8);
    const reach = k.add(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, depthWrite: false })));
    return {
      hint: 'Move the yellow ball through the cloud. Lines join it to its k nearest points.',
      buttons: [{ label: () => 'k = ' + KS[(s.ki + 1) % KS.length], act: () => { s.ki = (s.ki + 1) % KS.length; } }],
      s, q, pts,
      update() {
        const kk = KS[s.ki]; s.v = vote(pts, q.p, kk); core.position.copy(q.p); core.material.color.setHex(s.v.isRed ? C.red : C.blue);
        s.v.near.forEach((n, j) => { lines.put(2 * j, q.p); lines.put(2 * j + 1, pts[n.i].p); }); lines.flush(2 * kk);
        reach.position.copy(q.p); reach.scale.setScalar(Math.max(0.01, s.v.near[kk - 1].d)); k.dirty();
      },
      draw(x) {
        const kk = KS[s.ki], v = s.v; if (!v) return;
        x.font = '42px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('k = ' + kk + ' nearest points', 44, 140);
        x.fillStyle = css(C.red); x.fillText('Red votes   ' + v.red, 44, 210); x.fillStyle = css(C.blue); x.fillText('Blue votes  ' + v.blue, 44, 268);
        x.font = '50px ' + SERIF; x.fillStyle = css(v.isRed ? C.red : C.blue); x.fillText('Answer: ' + (v.isRed ? 'red' : 'blue'), 44, 350);
        x.font = '32px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Distance to the farthest neighbour  ' + fmt(v.near[kk - 1].d), 44, 420);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText('With k = 1 the answer flips at every stray point.', 44, 490); x.fillText('A larger k smooths the boundary between colours.', 44, 528);
      },
      reset() { s.ki = 1; q.p.set(0, 0, 0.2); k.dirty(); },
      test(T) {
        const o = {}; T.dragTo(q, pts[0].p.clone().add(new V3(0.001, 0, 0))); s.ki = 0; T.step(); o.k1_takes_nearest = s.v.near[0].i === 0 && s.v.isRed === pts[0].red;
        s.ki = 3; T.step(); o.k7_counts = s.v.red + s.v.blue === 7 && s.v.near.length === 7 && s.v.near.every((n, j) => j === 0 || n.d >= s.v.near[j - 1].d);
        T.dragTo(q, new V3(1.6, 1.4, 1.1)); T.step(); o.red_corner = s.v.isRed; T.dragTo(q, new V3(-1.6, -1.4, -1.1)); T.step(); o.blue_corner = !s.v.isRed;
        T.press(0); o.next_k = KS[s.ki] === 1;
        return o;
      },
    };
  },
};
