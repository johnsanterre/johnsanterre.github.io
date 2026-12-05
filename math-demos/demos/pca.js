// Principal components: the three directions of a cloud's spread, longest first, found again whenever a point moves.
import { THREE, C, css, fmt, rng, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 12, COL = [C.yellow, C.green, C.red];
const SHAPES = [{ name: 'Cigar', sd: [1.1, 0.28, 0.16] }, { name: 'Pancake', sd: [0.95, 0.8, 0.1] }, { name: 'Ball', sd: [0.6, 0.6, 0.6] }];
function cloud(n) {
  const r = rng(7 + n), g = () => (r() + r() + r() + r() - 2) * 1.73, sd = SHAPES[n].sd, e = new THREE.Euler(0.5, 0.4, 0.7), out = [];
  for (let i = 0; i < N; i++) out.push(clampBox(new V3(g() * sd[0], g() * sd[1], g() * sd[2]).applyEuler(e), 2)); return out;
}
// Eigenvalues (largest first) and unit eigenvectors of a symmetric 3 by 3 matrix, by Jacobi rotations.
export function eig3(m) {
  const a = m.map(r => r.slice()), v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let sweep = 0; sweep < 40; sweep++) {
    if (a[0][1] ** 2 + a[0][2] ** 2 + a[1][2] ** 2 < 1e-22) break;
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(a[p][q]) < 1e-18) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let i = 0; i < 3; i++) { const x = a[i][p], y = a[i][q]; a[i][p] = c * x - s * y; a[i][q] = s * x + c * y; }
      for (let i = 0; i < 3; i++) { const x = a[p][i], y = a[q][i]; a[p][i] = c * x - s * y; a[q][i] = s * x + c * y; }
      for (let i = 0; i < 3; i++) { const x = v[i][p], y = v[i][q]; v[i][p] = c * x - s * y; v[i][q] = s * x + c * y; }
    }
  }
  return [0, 1, 2].map(i => ({ val: Math.max(0, a[i][i]), vec: new V3(v[0][i], v[1][i], v[2][i]) })).sort((x, y) => y.val - x.val);
}
export default {
  id: 'pca', group: 'ML: data and probability', title: 'Principal components', blurb: 'The directions in which a cloud spreads most.',
  create(k) {
    k.refGrid(2);
    const s = { shape: 0, share: [0, 0, 0], val: [0, 0, 0], vec: [new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1)] };
    const hs = cloud(0).map(p => k.handle(p, C.blue, { radius: 0.09, solid: true, constrain: v => clampBox(v, 2) }));
    const arrows = COL.map(c => k.arrow(c, { shaft: 0.03, head: 0.2, headR: 0.08 })), back = COL.map(c => k.dyn(2, c, 0.6)), drops = k.dyn(2 * N, 0xffffff, 0.35);
    const mean = new V3(), d = new V3(), tip = new V3();
    return {
      hint: 'Grab any blue ball and move it. The yellow arrow follows the cloud’s longest direction.',
      buttons: [{ label: () => SHAPES[(s.shape + 1) % SHAPES.length].name, act: () => { s.shape = (s.shape + 1) % SHAPES.length; cloud(s.shape).forEach((p, i) => hs[i].p.copy(p)); } }],
      s, hs,
      update() {
        mean.set(0, 0, 0); hs.forEach(h => mean.addScaledVector(h.p, 1 / N)); const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
        hs.forEach(h => { const e = d.copy(h.p).sub(mean).toArray(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m[i][j] += e[i] * e[j] / N; });
        const E = eig3(m), total = E[0].val + E[1].val + E[2].val;
        E.forEach((e, i) => {
          if (e.vec.dot(s.vec[i]) < 0) e.vec.negate(); s.vec[i].copy(e.vec); s.val[i] = e.val; s.share[i] = total > 1e-12 ? e.val / total : 0;
          const len = 2 * Math.sqrt(e.val); arrows[i].set(mean, tip.copy(mean).addScaledVector(e.vec, len)); back[i].put(0, mean); back[i].put(1, tip.copy(mean).addScaledVector(e.vec, -len)); back[i].flush();
        });
        hs.forEach((h, i) => { drops.put(2 * i, h.p); drops.put(2 * i + 1, tip.copy(mean).addScaledVector(s.vec[0], d.copy(h.p).sub(mean).dot(s.vec[0]))); }); drops.flush();
      },
      draw(x) {
        x.font = '30px ' + SANS; x.fillStyle = '#c3c9d3'; x.fillText('Share of the cloud’s spread along each direction', 44, 140);
        ['First', 'Second', 'Third'].forEach((name, i) => {
          const y = 200 + i * 86; x.font = '38px ' + SERIF; x.fillStyle = css(COL[i]); x.fillText(name, 44, y + 30); x.fillText(Math.round(s.share[i] * 100) + '%', 640, y + 30);
          x.fillStyle = '#2a2f38'; x.fillRect(200, y, 410, 38); x.fillStyle = css(COL[i]); x.fillRect(200, y, 410 * s.share[i], 38);
        });
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText('The faint lines drop each point onto the first direction.', 44, 494);
        x.fillText('Keeping only that one number per point keeps ' + Math.round(s.share[0] * 100) + '%', 44, 542); x.fillText('of the spread, and two numbers keep ' + Math.round((s.share[0] + s.share[1]) * 100) + '%.', 44, 580);
      },
      reset() { s.shape = 0; cloud(0).forEach((p, i) => hs[i].p.copy(p)); k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.cigar = s.share[0] > 0.8 && T.near(s.share[0] + s.share[1] + s.share[2], 1) && T.near(s.vec[0].length(), 1);
        const E = eig3([[2, 1, 0], [1, 2, 0], [0, 0, 5]]); o.eigen = T.near(E[0].val, 5) && T.near(E[1].val, 3) && T.near(E[2].val, 1) && T.near(Math.abs(E[1].vec.x), Math.SQRT1_2) && T.near(Math.abs(E[0].vec.z), 1);
        hs.forEach((h, i) => T.dragTo(h, new V3(-1.65 + 0.3 * i, 0, 0))); T.step(); o.on_a_line = T.near(s.share[0], 1) && T.near(Math.abs(s.vec[0].x), 1) && T.near(s.val[0], 0.09 * (N * N - 1) / 12);
        hs.forEach((h, i) => T.dragTo(h, new V3((i % 4) - 1.5, Math.floor(i / 4) - 1, 0.5))); T.step(); o.in_a_plane = T.near(s.share[2], 0) && T.near(Math.abs(s.vec[2].z), 1) && s.share[0] > s.share[1] && s.share[1] > 0.2;
        T.press(0); o.next_shape = s.shape === 1 && s.share[2] < 0.05;
        return o;
      },
    };
  },
};
