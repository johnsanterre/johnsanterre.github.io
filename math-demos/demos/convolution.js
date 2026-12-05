// Convolution: a three-by-three filter slides over a small image. Each output pixel is the sum of the nine input
// pixels under the window, each multiplied by its filter weight. Heights are pixel values: input on the left,
// output on the right, the nine filter weights on the posts in front.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, G = 14, PX = 0.13, XL = -2.3, XR = 0.5, Y0 = -0.4, HZ = 0.55, KX = -0.4, KY = -2.3, KS = 0.32;
export const PRESETS = [
  { name: 'Blur', k: [1, 2, 1, 2, 4, 2, 1, 2, 1].map(v => v / 16) },
  { name: 'Edges', k: [-1, -1, -1, -1, 8, -1, -1, -1, -1] },
  { name: 'Sharpen', k: [0, -1, 0, -1, 5, -1, 0, -1, 0] },
  { name: 'Vertical edges', k: [-1, 0, 1, -2, 0, 2, -1, 0, 1] },
  { name: 'Identity', k: [0, 0, 0, 0, 1, 0, 0, 0, 0] },
];
export const IMG = (() => { const out = []; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const sq = i >= 2 && i <= 6 && j >= 3 && j <= 10 ? 1 : 0, ci = (i - 9.5) ** 2 + (j - 6) ** 2 <= 7 ? 1.4 : 0; out.push(Math.max(sq, ci)); } return out; })();
const at = (img, i, j) => i < 0 || j < 0 || i >= G || j >= G ? 0 : img[j * G + i];
export function conv(img, ker) { const out = []; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { let v = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) v += ker[(b + 1) * 3 + (a + 1)] * at(img, i + a, j + b); out.push(v); } return out; }
export default {
  id: 'convolution', group: 'ML: neural networks', title: 'Convolution filter', blurb: 'A small filter slides over an image.',
  create(k) {
    const s = { pi: 0, ker: PRESETS[0].k.slice(), out: [], i: 4, j: 6 };
    const cellPos = (x0, i, j) => new V3(x0 + i * PX + PX / 2, Y0 + j * PX + PX / 2, 0);
    const win = k.handle(cellPos(XL, s.i, s.j), C.yellow, { radius: 0.11, constrain: v => { s.i = Math.max(0, Math.min(G - 1, Math.round((v.x - XL - PX / 2) / PX))); s.j = Math.max(0, Math.min(G - 1, Math.round((v.y - Y0 - PX / 2) / PX))); return v.copy(cellPos(XL, s.i, s.j)).setZ(0.25); } });
    win.p.z = 0.25;
    const kh = s.ker.map((w, n) => { const a = n % 3, b = Math.floor(n / 3), x = KX + (a - 1) * KS, y = KY + (b - 1) * KS; k.add(k.segs([x, y, -1.2, x, y, 1.6], 0xffffff, 0.3)); return k.handle(new V3(x, y, w * HZ), C.pink, { radius: 0.08, constrain: v => { v.x = x; v.y = y; v.z = Math.max(-1.1, Math.min(1.5, v.z)); return v; } }); });
    const box = new THREE.BoxGeometry(PX * 0.92, PX * 0.92, 1).translate(0, 0, 0.5), mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    const inp = new THREE.InstancedMesh(box, mat, G * G), outp = new THREE.InstancedMesh(box, mat.clone(), G * G); k.add(inp); k.add(outp);
    const M = new THREE.Matrix4(), col = new THREE.Color(), pos = new THREE.Color(0xf0e6a0), neg = new THREE.Color(C.blue), zero = new THREE.Color(0x2a2f38);
    const paint = (mesh, x0, vals) => { vals.forEach((v, n) => { const i = n % G, j = Math.floor(n / G), h = Math.max(-2, Math.min(2.4, v)) * HZ; M.makeScale(1, 1, Math.abs(h) < 1e-3 ? 0.004 : h); M.setPosition(x0 + i * PX + PX / 2, Y0 + j * PX + PX / 2, 0); mesh.setMatrixAt(n, M); col.lerpColors(zero, v >= 0 ? pos : neg, Math.min(1, Math.abs(v))); mesh.setColorAt(n, col); }); mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; };
    paint(inp, XL, IMG);
    const frame = k.dyn(16, C.yellow, 1), link = k.dyn(2, C.yellow, 0.7); const key = { a: '' };
    return {
      hint: 'Slide the yellow ball over the left image. Raise or lower the pink balls to change the filter.',
      buttons: [{ label: () => PRESETS[(s.pi + 1) % PRESETS.length].name, act: () => { s.pi = (s.pi + 1) % PRESETS.length; PRESETS[s.pi].k.forEach((w, n) => { kh[n].p.z = w * HZ; }); } }],
      s, win, kh,
      update() {
        s.ker = kh.map(h => h.p.z / HZ); const K = s.ker.map(v => v.toFixed(4)).join();
        if (K !== key.a) { key.a = K; s.out = conv(IMG, s.ker); paint(outp, XR, s.out); }
        const c0 = cellPos(XL, s.i - 1.5, s.j - 1.5), c1 = cellPos(XL, s.i + 1.5, s.j + 1.5), z = 1.5 * HZ + 0.05, r = [[c0.x, c0.y], [c1.x, c0.y], [c1.x, c1.y], [c0.x, c1.y]];
        r.forEach((p, n) => { const q = r[(n + 1) % 4]; frame.put(2 * n, new V3(p[0] - PX / 2, p[1] - PX / 2, z)); frame.put(2 * n + 1, new V3(q[0] - PX / 2, q[1] - PX / 2, z)); });
        const o0 = cellPos(XR, s.i - 0.5, s.j - 0.5), o1 = cellPos(XR, s.i + 0.5, s.j + 0.5), ro = [[o0.x, o0.y], [o1.x, o0.y], [o1.x, o1.y], [o0.x, o1.y]];
        ro.forEach((p, n) => { const q = ro[(n + 1) % 4]; frame.put(8 + 2 * n, new V3(p[0] - PX / 2, p[1] - PX / 2, z)); frame.put(8 + 2 * n + 1, new V3(q[0] - PX / 2, q[1] - PX / 2, z)); }); frame.flush(16);
        link.put(0, cellPos(XL, s.i, s.j).setZ(z)); link.put(1, cellPos(XR, s.i, s.j).setZ(z)); link.flush(2); k.dirty();
      },
      draw(x) {
        x.font = '34px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Filter weights', 44, 136); x.fillText('Pixels in the window', 400, 136);
        for (let n = 0; n < 9; n++) { const a = n % 3, b = 2 - Math.floor(n / 3), m = (2 - b) * 3 + a; x.fillStyle = css(C.pink); x.fillText(fmt(s.ker[m]), 44 + a * 110, 196 + b * 48); x.fillStyle = '#e8eaee'; x.fillText(fmt(at(IMG, s.i + a - 1, s.j + 1 - b)), 400 + a * 110, 196 + b * 48); }
        x.font = '42px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('Output pixel = ' + fmt(s.out[s.j * G + s.i] ?? 0), 44, 380);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Each output pixel multiplies the nine pixels in the', 'window by the nine weights and adds them up.', 'Weights that sum to one keep flat areas the same;', 'weights that sum to zero leave only the edges.', 'A network’s first layer learns weights like these.'].forEach((l, i) => x.fillText(l, 44, 440 + 36 * i));
      },
      reset() { s.pi = 0; PRESETS[0].k.forEach((w, n) => { kh[n].p.z = w * HZ; }); win.constrain(win.p.copy(cellPos(XL, 4, 6))); k.dirty(); },
      test(T) {
        const o = {}, id = conv(IMG, PRESETS[4].k); o.identity = id.every((v, n) => v === IMG[n]);
        const bl = conv(IMG, PRESETS[0].k), ed = conv(IMG, PRESETS[1].k); o.blur_keeps_flat = T.near(bl[6 * G + 4], 1) && T.near(ed[6 * G + 4], 0) && Math.abs(ed[3 * G + 2]) > 0.5;
        T.press(0); T.step(); o.edges_preset = PRESETS[s.pi].name === 'Edges' && T.near(s.out[6 * G + 4], 0, 1e-9);
        T.dragTo(win, cellPos(XL, 2, 3)); T.step(); o.window_snaps = s.i === 2 && s.j === 3 && T.near(s.out[3 * G + 2], ed[3 * G + 2], 1e-9);
        T.dragTo(kh[4], new V3(0, 0, 9 * HZ)); T.step(); o.weight_clamped = T.near(s.ker[4], 1.5 / HZ);
        return o;
      },
    };
  },
};
