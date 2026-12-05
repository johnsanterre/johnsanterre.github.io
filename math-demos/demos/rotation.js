// Rotation about an axis: the viewer aims the axis and slides the angle; the frame turns and the matrix follows.
import { THREE, C, css, fmt, vecText, drawMatrix, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, COL = [C.green, C.red, C.blue], AX0 = [0, 0, 2], T0 = 0.25;
export default {
  id: 'rotation', group: 'Linear algebra', title: 'Rotation about an axis', blurb: 'Aim an axis, slide an angle, read the matrix.',
  create(k) {
    k.refGrid(2);
    const ghost = k.add(k.segs([0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1], 0xffffff, 0.3));
    const hAxis = k.handle(new V3(...AX0), C.yellow, { constrain: v => { if (v.lengthSq() < 1e-6) v.set(0, 0, 1); return v.setLength(2); } });
    const rail = k.rail(new V3(-2, -2.7, 0), new V3(2, -2.7, 0)), hAng = k.handle(rail.at(T0), C.white, { constrain: rail.constrain });
    const axisLine = k.dyn(2, C.yellow, 0.9), arrows = COL.map(c => k.arrow(c)), labels = ['ı', 'ȷ', 'k'].map((t, n) => k.label(t, css(COL[n]), { hat: true }));
    const geo = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5), box = new THREE.Group(); box.matrixAutoUpdate = false; k.add(box);
    const cube = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: C.yellow, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })); cube.frustumCulled = false;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: C.yellow })); edges.frustumCulled = false; box.add(cube, edges);
    const lt = k.label('θ', '#ffffff', { size: 0.8 });
    const M = new THREE.Matrix4(), u = new V3(), O = new V3(), cols = [new V3(), new V3(), new V3()], s = { deg: 0, spin: false };
    return {
      hint: 'Grab the yellow ball to aim the axis. Slide the white ball along its rail to set the angle.',
      buttons: [{ label: () => s.spin ? 'Stop' : 'Spin', act: () => { s.spin = !s.spin; } }],
      s, cols,
      update(dt) {
        if (s.spin && !hAng.held) hAng.p.copy(rail.at((rail.t(hAng.p) + dt / 8) % 1));
        s.deg = rail.t(hAng.p) * 360; u.copy(hAxis.p).normalize(); M.makeRotationAxis(u, s.deg * Math.PI / 180);
        M.extractBasis(cols[0], cols[1], cols[2]); box.matrix.copy(M); box.matrixWorldNeedsUpdate = true;
        cols.forEach((c, n) => { arrows[n].set(O, c); labels[n].position.copy(c).multiplyScalar(1.34); });
        axisLine.put(0, u.clone().multiplyScalar(-2.4)); axisLine.put(1, u.clone().multiplyScalar(2.4)); axisLine.flush();
        lt.position.copy(hAng.p).add(O.set(0, 0, 0.4)); O.set(0, 0, 0); if (s.spin || hAng.held || hAxis.held) k.dirty();
      },
      draw(x) {
        x.font = '38px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('axis = ' + vecText(u), 44, 140);
        x.fillStyle = '#e8eaee'; x.fillText('θ = ' + Math.round(s.deg) + '°', 44, 196);
        x.font = 'italic 44px ' + SERIF; x.fillText('R =', 44, 330); drawMatrix(x, cols, COL.map(css), 150, 232, 42);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3'; x.fillText('Each column is where one basis vector lands.', 44, 500);
        x.fillText('Points on the yellow axis do not move.', 44, 538); x.fillText('The cube keeps its size and shape: det R = 1.', 44, 576);
      },
      reset() { s.spin = false; hAxis.p.set(...AX0); hAng.p.copy(rail.at(T0)); k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.quarter = T.near(s.deg, 90) && T.near(cols[0].y, 1) && T.near(cols[1].x, -1) && T.near(cols[2].z, 1);
        T.dragTo(hAng, new V3(2, -2.7, 0)); T.step(); o.full_turn = T.near(s.deg, 360) && T.near(cols[0].x, 1) && T.near(cols[1].y, 1);
        T.dragTo(hAxis, new V3(3, 0, 0)); T.dragTo(hAng, new V3(0, -2.7, 0.5)); T.step();
        o.half_about_x = T.near(hAxis.p.length(), 2) && T.near(s.deg, 180) && T.near(cols[1].y, -1) && T.near(cols[2].z, -1) && T.near(cols[0].x, 1);
        const det = cols[0].dot(new V3().crossVectors(cols[1], cols[2])); o.det_one = T.near(det, 1);
        T.press(0); const before = s.deg; T.step(30); o.spins = s.spin && s.deg !== before;
        return o;
      },
    };
  },
};
