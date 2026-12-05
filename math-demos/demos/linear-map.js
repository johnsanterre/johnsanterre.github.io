// Linear map by hand: the three basis vectors are the columns of a matrix, and the grid shows the map.
import { THREE, C, css, fmt, drawMatrix, latticePoints, axesPoints, softSnap, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, COL = [C.green, C.red, C.blue];
const EX = [
  { name: 'Identity', m: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }, { name: 'Shear', m: [[1, 0, 0], [1, 1, 0], [0, 0, 1]] },
  { name: 'Quarter turn', m: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]] }, { name: 'Stretch and squeeze', m: [[2, 0, 0], [0, 0.5, 0], [0, 0, 1.5]] },
  { name: 'Squashed flat', m: [[1, 0, 0], [0, 1, 0], [1, 1, 0]] }, { name: 'Mirror', m: [[-1, 0, 0], [0, 1, 0], [0, 0, 1]] },
];
export default {
  id: 'linear-map', group: 'Linear algebra', title: 'Linear map by hand', blurb: 'Move the basis vectors and space follows.',
  create(k) {
    k.refGrid(2);
    const xf = new THREE.Group(); xf.matrixAutoUpdate = false; k.add(xf);
    xf.add(k.segs(latticePoints(2), C.grid, 0.34), k.segs(axesPoints(2), 0xffffff, 0.85));
    const geo = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5);
    const cubeMat = new THREE.MeshBasicMaterial({ color: C.yellow, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
    const edgeMat = new THREE.LineBasicMaterial({ color: C.yellow, transparent: true, opacity: 0.95 });
    const cube = new THREE.Mesh(geo, cubeMat), edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat); cube.frustumCulled = edges.frustumCulled = false; xf.add(cube, edges);
    const arrows = COL.map(c => k.arrow(c)), labels = ['ı', 'ȷ', 'k'].map((t, n) => k.label(t, css(COL[n]), { hat: true }));
    const hs = EX[0].m.map((c, n) => k.handle(new V3(...c), COL[n], { constrain: v => softSnap(v.clampLength(0, 3.2)) }));
    const O = new V3(), d = new V3(), cols = () => hs.map(h => h.p), det = () => hs[0].p.dot(new V3().crossVectors(hs[1].p, hs[2].p));
    let ex = 0, name = EX[0].name, anim = null;
    const goTo = i => { ex = (i + EX.length) % EX.length; anim = { from: hs.map(h => h.p.clone()), to: EX[ex].m.map(c => new V3(...c)), t: 0 }; name = EX[ex].name; k.dirty(); };
    return {
      hint: 'Grab a ball to move a basis vector. Pinch empty space to move the model; two hands turn and resize it.',
      buttons: [{ label: () => 'Next example', act: () => goTo(ex + 1) }],
      update(dt) {
        if (hs.some(h => h.held)) { anim = null; name = 'Your own map'; }
        if (anim) { anim.t += dt; const u = Math.min(1, anim.t / 1.4), e = u * u * (3 - 2 * u); hs.forEach((h, n) => h.p.lerpVectors(anim.from[n], anim.to[n], e)); if (u >= 1) anim = null; k.dirty(); }
        const [a, b, c] = cols(); xf.matrix.set(a.x, b.x, c.x, 0, a.y, b.y, c.y, 0, a.z, b.z, c.z, 0, 0, 0, 0, 1); xf.matrixWorldNeedsUpdate = true;
        hs.forEach((h, n) => { arrows[n].set(O, h.p); d.copy(h.p); const L = d.length(); if (L > 1e-5) d.divideScalar(L); else d.set(0, 0, 1); labels[n].position.copy(h.p).addScaledVector(d, 0.36); });
        const neg = det() < -0.02; cubeMat.color.setHex(neg ? C.pink : C.yellow); edgeMat.color.setHex(neg ? C.pink : C.yellow);
      },
      draw(x, W) {
        const dv = det(), flat = Math.abs(dv) < 0.02, neg = dv < -0.02;
        x.fillStyle = '#9aa3b2'; x.font = '30px ' + SANS; x.fillText(name, 44, 116);
        drawMatrix(x, cols(), COL.map(css), 170, 150, 50);
        x.font = '54px ' + SERIF; x.fillStyle = neg ? css(C.pink) : css(C.yellow); x.fillText('det = ' + fmt(dv), 170, 470);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText(flat ? 'The cube has no volume. Space is squashed flat.' : neg ? 'Negative. Space is flipped, like a mirror image.' : 'The cube’s volume is multiplied by ' + fmt(Math.abs(dv)) + '.', 44, 540);
      },
      reset() { ex = 0; name = EX[0].name; anim = null; hs.forEach((h, n) => h.p.set(...EX[0].m[n])); k.dirty(); },
      test(T) {
        const o = {}; o.identity = T.near(det(), 1);
        o.drag = T.dragTo(hs[0], new V3(1, 0, 1)) && T.near(hs[0].p.z, 1) && name === 'Your own map' && T.near(det(), 1);
        this.reset(); T.press(0); T.step(100); o.shear = name === 'Shear' && T.near(hs[1].p.x, 1) && T.near(det(), 1);
        goTo(4); T.step(100); o.flat = T.near(det(), 0); goTo(5); T.step(100); o.mirror = T.near(det(), -1) && cubeMat.color.getHex() === C.pink;
        return o;
      },
    };
  },
};
