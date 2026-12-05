// Separating plane: two groups of points and a plane the viewer aims. The plane calls one side red and the other blue.
import { THREE, C, css, fmt, vecText, rng, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 8, L = 1.2, SETS = [{ name: 'Apart', gap: 1.0, spread: 0.6 }, { name: 'Close', gap: 0.6, spread: 0.5 }, { name: 'Mixed', gap: 0.3, spread: 0.75 }];
function points(n) { const r = rng(40 + n), g = SETS[n], out = []; for (let i = 0; i < 2 * N; i++) { const side = i < N ? -1 : 1; out.push({ red: side > 0, p: new V3(side * g.gap + (r() * 2 - 1) * g.spread, (r() * 2 - 1) * 1.5 + side * 0.2, (r() * 2 - 1) * 1.3) }); } return out; }
export default {
  id: 'classifier', group: 'ML: models', title: 'Separating plane', blurb: 'Aim a plane so red and blue fall on opposite sides.',
  create(k) {
    k.refGrid(2);
    const s = { set: 0, correct: 0, margin: 0, wrongRed: 0, wrongBlue: 0 }, n = new V3(0, 0, 1); let pts = points(0);
    const geo = new THREE.SphereGeometry(0.085, 16, 12), dots = pts.map(pt => k.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: pt.red ? C.red : C.blue }))));
    const hc = k.handle(new V3(0, 0, 0), C.white, { constrain: v => clampBox(v, 2) });
    const hn = k.handle(new V3(0, 0, L), C.yellow, { constrain: v => { v.sub(hc.p); if (v.lengthSq() < 1e-6) v.copy(n); return v.setLength(L).add(hc.p); } });
    const sheet = k.quad(C.white, 0.14), arrow = k.arrow(C.yellow), wrong = k.dyn(4 * N, 0xffffff, 0.9), u = new V3(), w = new V3(), q = [new V3(), new V3(), new V3(), new V3()], foot = new V3(), H = 2.3;
    const place = () => dots.forEach((d, i) => { d.position.copy(pts[i].p); d.material.color.setHex(pts[i].red ? C.red : C.blue); });
    place();
    return {
      hint: 'Grab the white ball to move the plane and the yellow ball to tilt it. The yellow arrow points to the side called red.',
      buttons: [{ label: () => SETS[(s.set + 1) % SETS.length].name + ' points', act: () => { s.set = (s.set + 1) % SETS.length; pts = points(s.set); place(); } }],
      s, n, hc, hn,
      update() {
        if (hn.held) n.copy(hn.p).sub(hc.p).normalize(); else hn.p.copy(hc.p).addScaledVector(n, L);
        u.set(0, 0, 1); if (Math.abs(n.z) > 0.9) u.set(1, 0, 0); u.cross(n).normalize(); w.crossVectors(n, u);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => q[i].copy(hc.p).addScaledVector(u, a * H).addScaledVector(w, b * H)); sheet.set(q[0], q[1], q[2], q[3]); arrow.set(hc.p, hn.p);
        s.correct = 0; s.wrongRed = 0; s.wrongBlue = 0; s.margin = Infinity; let m = 0;
        pts.forEach((pt, i) => {
          const d = foot.copy(pt.p).sub(hc.p).dot(n), ok = (d > 0) === pt.red; dots[i].scale.setScalar(ok ? 1 : 1.5); s.margin = Math.min(s.margin, Math.abs(d));
          if (ok) { s.correct++; return; } if (pt.red) s.wrongRed++; else s.wrongBlue++;
          wrong.put(m++, pt.p); wrong.put(m++, foot.copy(pt.p).addScaledVector(n, -d));
        });
        wrong.flush(m);
      },
      draw(x) {
        const off = n.dot(hc.p), all = s.correct === 2 * N;
        x.font = '36px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('normal = ' + vecText(n), 44, 140); x.fillStyle = '#e8eaee'; x.fillText('offset = ' + fmt(off), 44, 190);
        x.font = '58px ' + SERIF; x.fillStyle = all ? css(C.green) : '#e8eaee'; x.fillText(s.correct + ' of ' + 2 * N + ' on the right side', 44, 290);
        const row = (label, text, y, col) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 520, y); };
        row('Red on the blue side', String(s.wrongRed), 366, css(C.red)); row('Blue on the red side', String(s.wrongBlue), 420, css(C.blue));
        row(all ? 'Gap to the nearest point' : 'Nearest point to the plane', fmt(s.margin), 474, '#e8eaee');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText(all ? 'Every point is on its own side. Tilt and slide the plane' : 'A white line marks each point on the wrong side.', 44, 548);
        x.fillText(all ? 'to widen the gap: the widest gap is the safest plane.' : s.set === 2 ? 'No flat plane separates these two groups completely.' : 'One plane puts every point on its own side.', 44, 586);
      },
      reset() { s.set = 0; pts = points(0); place(); hc.p.set(0, 0, 0); n.set(0, 0, 1); hn.p.set(0, 0, L); k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.level_plane_fails = s.correct < 2 * N && s.wrongRed + s.wrongBlue === 2 * N - s.correct;
        T.dragTo(hn, new V3(3, 0, 0)); T.step(); const gap = Math.min(...pts.map(pt => Math.abs(pt.p.x)));
        o.upright_separates = T.near(n.x, 1) && T.near(hn.p.x, L) && s.correct === 2 * N && T.near(s.margin, gap);
        T.dragTo(hn, new V3(-3, 0, 0)); T.step(); o.flipped = s.correct === 0 && s.wrongRed === N && s.wrongBlue === N;
        T.dragTo(hc, new V3(5, 0, 0)); T.step(2); o.tip_follows = T.near(hc.p.x, 2) && T.near(hn.p.x, 2 - L) && s.correct === N;
        T.press(0); o.next_set = s.set === 1 && dots[0].position.distanceTo(pts[0].p) < 1e-9;
        return o;
      },
    };
  },
};
