// Eigenvectors: the viewer moves v, the demo draws Mv, and the directions that stay on their own line are kept.
import { THREE, C, css, fmt, vecText, drawMatrix, latticePoints, axesPoints, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R2 = Math.SQRT1_2, V0 = [1.4, 0.2, 0.7];
// Columns of each matrix, and its real eigen-directions with their eigenvalues.
const MS = [
  { name: 'Stretch along two diagonals', m: [[2, 1, 0], [1, 2, 0], [0, 0, 0.5]], eig: [[[R2, R2, 0], 3], [[R2, -R2, 0], 1], [[0, 0, 1], 0.5]] },
  { name: 'Shear', m: [[1, 0, 0], [1, 1, 0], [0, 0, 2]], eig: [[[1, 0, 0], 1], [[0, 0, 1], 2]] },
  { name: 'Quarter turn about the vertical axis', m: [[0, 1, 0], [-1, 0, 0], [0, 0, 1.5]], eig: [[[0, 0, 1], 1.5]] },
];
export default {
  id: 'eigenvectors', group: 'Linear algebra', title: 'Eigenvectors', blurb: 'Find the directions a matrix does not turn.',
  create(k) {
    k.refGrid(2);
    const xf = new THREE.Group(); xf.matrixAutoUpdate = false; k.add(xf); xf.add(k.segs(latticePoints(1), C.grid, 0.22), k.segs(axesPoints(1), 0xffffff, 0.3));
    let mi = 0, M = new THREE.Matrix3(), found = [], lines = [], state = { eigen: false, lambda: 0, angle: 0 };
    const span = k.add(k.segs([0, 0, -1, 0, 0, 1], 0xffffff, 0.4)), av = k.arrow(C.yellow), aw = k.arrow(C.pink, { shaft: 0.03 });
    const lv = k.label('v', css(C.yellow)), lw = k.label('Mv', css(C.pink));
    const w = new V3(), O = new V3(), d = new V3(), e = new V3();
    const snapDir = v => {                               // within 5 degrees of an eigen-direction, settle on it
      v.clampLength(0.5, 2); const L = v.length();
      for (const [dir] of MS[mi].eig) { e.set(...dir); const c = v.dot(e) / L; if (Math.abs(c) > Math.cos(5 * Math.PI / 180)) { v.copy(e).multiplyScalar(L * Math.sign(c)); return v; } }
      return v;
    };
    const hv = k.handle(new V3(...V0), C.yellow, { constrain: snapDir });
    function setMatrix(i) {
      mi = (i + MS.length) % MS.length; const c = MS[mi].m;
      M.set(c[0][0], c[1][0], c[2][0], c[0][1], c[1][1], c[2][1], c[0][2], c[1][2], c[2][2]);
      xf.matrix.set(c[0][0], c[1][0], c[2][0], 0, c[0][1], c[1][1], c[2][1], 0, c[0][2], c[1][2], c[2][2], 0, 0, 0, 0, 1); xf.matrixWorldNeedsUpdate = true;
      lines.forEach(l => { k.math.remove(l); l.geometry.dispose(); l.material.dispose(); });
      lines = MS[mi].eig.map(([dir]) => { const l = k.add(k.segs([-3 * dir[0], -3 * dir[1], -3 * dir[2], 3 * dir[0], 3 * dir[1], 3 * dir[2]], C.teal, 0.95)); l.visible = false; return l; });
      found = MS[mi].eig.map(() => false); k.dirty();
    }
    setMatrix(0);
    return {
      hint: 'Grab the yellow ball and move v. The pink arrow is Mv. Look for the directions where the two arrows share one line.',
      buttons: [{ label: () => 'Next matrix', act: () => setMatrix(mi + 1) }],
      state, found: () => found,
      update() {
        const v = hv.p; w.copy(v).applyMatrix3(M); const lw_ = w.length(), lv_ = v.length();
        const c = lw_ > 1e-6 ? Math.abs(v.dot(w)) / (lv_ * lw_) : 1; state.angle = Math.acos(Math.min(1, c)) * 180 / Math.PI;
        const was = state.eigen; state.eigen = state.angle < 1.5; state.lambda = v.dot(w) / (lv_ * lv_);
        MS[mi].eig.forEach(([dir], n) => { e.set(...dir); if (state.eigen && Math.abs(v.dot(e)) / lv_ > 0.9995 && !found[n]) { found[n] = true; lines[n].visible = true; k.dirty(); } });
        if (was !== state.eigen) k.dirty();
        av.set(O, v); aw.set(O, w); aw.mat.emissiveIntensity = state.eigen ? 0.9 : 0.35;
        d.copy(v).normalize(); lv.position.copy(v).addScaledVector(d, 0.34); if (lw_ > 1e-5) d.copy(w).divideScalar(lw_); lw.position.copy(w).addScaledVector(d, 0.42).add(e.set(0, 0, state.eigen ? 0.3 : 0));
        const p = span.geometry.attributes.position; d.copy(v).normalize().multiplyScalar(3.2); p.setXYZ(0, -d.x, -d.y, -d.z); p.setXYZ(1, d.x, d.y, d.z); p.needsUpdate = true;
      },
      draw(x, W) {
        x.fillStyle = '#9aa3b2'; x.font = '30px ' + SANS; x.fillText(MS[mi].name, 44, 116);
        x.fillStyle = '#e8eaee'; x.font = 'italic 44px ' + SERIF; x.fillText('M =', 44, 232);
        drawMatrix(x, MS[mi].m.map(c => new V3(...c)), ['#e8eaee', '#e8eaee', '#e8eaee'], 150, 140, 40);
        x.font = '38px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('v = ' + vecText(hv.p), 44, 400); x.fillStyle = css(C.pink); x.fillText('Mv = ' + vecText(w), 44, 452);
        x.font = '28px ' + SANS;
        if (state.eigen) { x.fillStyle = '#7fd6ea'; x.fillText('Eigenvector. M scales it by λ = ' + fmt(state.lambda) + ' and does not turn it.', 44, 512); }
        else { x.fillStyle = '#c3c9d3'; x.fillText('M turns this vector ' + Math.round(state.angle) + '° off its own line.', 44, 512); }
        const n = found.filter(Boolean).length; x.fillStyle = n === found.length ? css(C.yellow) : '#c3c9d3';
        x.fillText('Found ' + n + ' of ' + found.length + (found.length === 1 ? ' direction' : ' directions') + ' that stay on their line.', 44, 556);
      },
      reset() { hv.p.set(...V0); setMatrix(0); },
      test(T) {
        const o = {}; T.step(); o.start_not_eigen = !state.eigen && found.every(f => !f);
        T.dragTo(hv, new V3(1, 1, 0)); T.step(); o.eigen3 = state.eigen && T.near(state.lambda, 3) && found[0] && lines[0].visible;
        T.dragTo(hv, new V3(1.2, -1.13, 0.03)); T.step(); o.snapped = state.eigen && T.near(state.lambda, 1) && T.near(hv.p.z, 0) && found[1];
        T.dragTo(hv, new V3(1, 0.1, 0.9)); T.step(); o.off_line = !state.eigen && state.angle > 5;
        T.dragTo(hv, new V3(0, 0, -1.5)); T.step(); o.all_found = found.every(Boolean) && T.near(state.lambda, 0.5);
        T.dragTo(hv, new V3(1, 0.1, 0.9)); T.press(0); T.press(0); T.step(); o.turn_matrix = mi === 2 && found.length === 1 && !found[0];
        T.dragTo(hv, new V3(1.5, 0, 0)); T.step(); o.turn_90 = !state.eigen && T.near(state.angle, 90, 0.5);
        T.dragTo(hv, new V3(0, 0, 1.2)); T.step(); o.axis = state.eigen && T.near(state.lambda, 1.5) && found[0];
        return o;
      },
    };
  },
};
