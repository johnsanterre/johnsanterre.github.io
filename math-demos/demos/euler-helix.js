// Euler's formula: e^{i w t} drawn as a helix along the time axis. Its two shadows are the cosine and the sine.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, X0 = -2, X1 = 2, TMAX = 2 * Math.PI, WMIN = 0.5, WMAX = 4, FLOOR = -1.5, WALL = 1.8, NP = 360, T0 = 0.3, W0 = 1;
export default {
  id: 'euler-helix', group: 'Calculus', title: 'Euler’s formula', blurb: 'A helix whose two shadows are cosine and sine.',
  create(k) {
    const p = []; for (let a = -1; a <= 1; a++) p.push(X0, a, FLOOR, X1, a, FLOOR, X0, WALL, a, X1, WALL, a); for (let a = 0; a <= 4; a++) { const x = X0 + a; p.push(x, -1, FLOOR, x, 1, FLOOR, x, WALL, -1, x, WALL, 1); }
    k.add(k.segs(p, 0x9aa3b2, 0.25));
    const tRail = k.rail(new V3(X0, 0, 0), new V3(X1, 0, 0)), wRail = k.rail(new V3(X0, -2.5, FLOOR), new V3(X1, -2.5, FLOOR)), wT = w => (w - WMIN) / (WMAX - WMIN);
    const ht = k.handle(tRail.at(T0), C.yellow, { constrain: tRail.constrain }), hw = k.handle(wRail.at(wT(W0)), C.white, { constrain: wRail.constrain });
    const helix = k.dyn(NP + 1, C.blue, 1, true), cosL = k.dyn(NP + 1, C.green, 1, true), sinL = k.dyn(NP + 1, C.red, 1, true), ring = k.dyn(65, 0xffffff, 0.45, true), drops = k.dyn(4, 0xffffff, 0.6);
    const arm = k.arrow(C.yellow, { shaft: 0.03, head: 0.2, headR: 0.08 }), dot = (c) => k.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: c })));
    const dc = dot(C.green), ds = dot(C.red), lw = k.label('ω', '#ffffff', { size: 0.8 }), lt = k.label('t', css(C.yellow), { size: 0.8 });
    const s = { w: 0, t: 0, re: 0, im: 0, play: false, built: -1 }, v = new V3(), c = new V3(), tip = new V3();
    return {
      hint: 'Slide the yellow ball along the time axis. Slide the white ball to change the frequency ω.',
      buttons: [{ label: () => s.play ? 'Pause' : 'Play', act: () => { s.play = !s.play; } }],
      s,
      update(dt) {
        if (s.play && !ht.held) { ht.p.copy(tRail.at((tRail.t(ht.p) + dt / 6) % 1)); k.dirty(); }
        s.w = WMIN + wRail.t(hw.p) * (WMAX - WMIN); s.t = tRail.t(ht.p) * TMAX; s.re = Math.cos(s.w * s.t); s.im = Math.sin(s.w * s.t);
        if (s.built !== s.w) {
          s.built = s.w;
          for (let i = 0; i <= NP; i++) { const u = i / NP, x = X0 + (X1 - X0) * u, a = s.w * u * TMAX; helix.put(i, v.set(x, Math.cos(a), Math.sin(a))); cosL.put(i, v.set(x, Math.cos(a), FLOOR)); sinL.put(i, v.set(x, WALL, Math.sin(a))); }
          helix.flush(); cosL.flush(); sinL.flush();
        }
        const x = ht.p.x; c.set(x, 0, 0); tip.set(x, s.re, s.im); arm.set(c, tip); dc.position.set(x, s.re, FLOOR); ds.position.set(x, WALL, s.im);
        for (let i = 0; i <= 64; i++) { const a = i / 64 * 2 * Math.PI; ring.put(i, v.set(x, Math.cos(a), Math.sin(a))); } ring.flush();
        drops.put(0, tip); drops.put(1, dc.position); drops.put(2, tip); drops.put(3, ds.position); drops.flush();
        lw.position.copy(hw.p).add(v.set(0, 0, 0.42)); lt.position.set(x, 0, -0.42);
      },
      draw(x) {
        x.font = 'italic 46px ' + SERIF; x.fillStyle = css(C.blue); x.fillText('e', 44, 160); x.font = 'italic 30px ' + SERIF; x.fillText('iωt', 70, 134);
        x.font = '46px ' + SERIF; x.fillText('=', 140, 160); x.fillStyle = css(C.green); x.fillText('cos ωt', 190, 160); x.fillStyle = '#e8eaee'; x.fillText('+ i', 372, 160); x.fillStyle = css(C.red); x.fillText('sin ωt', 450, 160);
        const row = (label, text, y, col = '#e8eaee') => { x.font = '40px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 400, y); };
        row('Frequency ω', fmt(s.w), 250); row('Time t', fmt(s.t), 308, css(C.yellow)); row('Angle ωt', Math.round(s.w * s.t * 180 / Math.PI) + '°', 366);
        row('cos ωt', fmt(s.re), 424, css(C.green)); row('sin ωt', fmt(s.im), 482, css(C.red));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3'; x.fillText('The yellow arm turns at a steady rate as time runs.', 44, 548);
        x.fillText('Its floor shadow is the cosine; its wall shadow, the sine.', 44, 586);
      },
      reset() { s.play = false; ht.p.copy(tRail.at(T0)); hw.p.copy(wRail.at(wT(W0))); k.dirty(); },
      test(T) {
        const o = {}; T.dragTo(ht, new V3(-1, 0, 0)); T.step(); o.quarter_turn = T.near(s.w, 1) && T.near(s.t, Math.PI / 2) && T.near(s.re, 0) && T.near(s.im, 1);
        T.dragTo(hw, new V3(9, -2.5, FLOOR)); T.step(); o.four_times = T.near(s.w, 4) && T.near(s.re, 1) && T.near(s.im, 0);
        T.dragTo(ht, new V3(0, 1, 1)); T.step(); o.stays_on_axis = T.near(ht.p.y, 0) && T.near(ht.p.z, 0) && T.near(s.t, Math.PI);
        T.press(0); const t0 = s.t; T.step(20); o.plays = s.play && s.t > t0;
        return o;
      },
    };
  },
};
