// Winding number: how many times a closed loop goes round a pole. The loop is lifted onto a spiral ramp whose
// height is the angle round the pole, and the lift ends a whole number of floors above where it began.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 8, PER = 16, H = 0.7, TWO = 2 * Math.PI;
const LOOPS = [
  { name: 'Once round', at: i => [1.3 * Math.cos(TWO * i / N), 1.3 * Math.sin(TWO * i / N)] },
  { name: 'Twice round', at: i => [(0.9 + 0.1 * i) * Math.cos(Math.PI * i / 2 + 0.4), (0.9 + 0.1 * i) * Math.sin(Math.PI * i / 2 + 0.4)] },
  { name: 'Beside the pole', at: i => [1.25 + 0.7 * Math.cos(TWO * i / N), 0.7 * Math.sin(TWO * i / N)] },
];
export default {
  id: 'winding', group: 'Topology', title: 'Winding number', blurb: 'Count the times a loop goes round a pole.',
  create(k) {
    k.refGrid(2); k.add(k.segs([0, 0, -2, 0, 0, 2], 0xffffff, 0.9));
    const s = { loop: 0, w: 0, turn: 0, near: 9, defined: true };
    const flat = v => { v.x = Math.max(-2, Math.min(2, v.x)); v.y = Math.max(-2, Math.min(2, v.y)); v.z = 0; return v; };
    const hs = []; for (let i = 0; i < N; i++) hs.push(k.handle(new V3(), C.blue, { radius: 0.11, constrain: flat }));
    const load = n => { s.loop = n; hs.forEach((h, i) => { const [x, y] = LOOPS[n].at(i); h.p.set(x, y, 0); }); k.dirty(); };
    const M = N * PER + 1, loop = k.dyn(M, C.blue, 1, true), lift = k.dyn(M, C.yellow, 1, true), gap = k.dyn(2, C.pink, 1), ramp = k.param(120, 3, C.teal, { opacity: 0.16, everyU: 10, everyV: 3, wire: 0.18 });
    const start = k.ball(C.yellow, 0.07), end = k.ball(C.pink, 0.07), v = new V3(); let lo = 0, hi = 1; load(0);
    return {
      hint: 'Grab any blue ball and reshape the loop on the floor. The white line is the pole.',
      buttons: [{ label: () => LOOPS[(s.loop + 1) % LOOPS.length].name, act: () => load((s.loop + 1) % LOOPS.length) }, { label: () => 'Reverse', act: () => { const p = hs.map(h => h.p.clone()).reverse(); hs.forEach((h, i) => h.p.copy(p[i])); } }],
      s, hs,
      update() {
        let ang = Math.atan2(hs[0].p.y, hs[0].p.x), px = hs[0].p.x, py = hs[0].p.y; const a0 = ang; lo = hi = ang; s.near = Math.hypot(px, py);
        for (let i = 0; i < M; i++) {
          const e = Math.floor(i / PER) % N, t = (i % PER) / PER, a = hs[e].p, b = hs[(e + 1) % N].p, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
          ang += Math.atan2(px * y - py * x, px * x + py * y); px = x; py = y; lo = Math.min(lo, ang); hi = Math.max(hi, ang); s.near = Math.min(s.near, Math.hypot(x, y));
          loop.put(i, v.set(x, y, 0)); lift.put(i, v.set(x, y, ang / TWO * H)); if (i === 0) start.position.copy(v); if (i === M - 1) end.position.copy(v);
        }
        loop.flush(); lift.flush(); s.turn = ang - a0; s.w = Math.round(s.turn / TWO); s.defined = s.near > 0.06;
        gap.put(0, start.position); gap.put(1, end.position); gap.flush();
        ramp.set((u, w, out) => { const th = lo + (hi - lo) * u, r = 0.12 + 1.95 * w; return out.set(r * Math.cos(th), r * Math.sin(th), th / TWO * H); });
      },
      draw(x) {
        x.font = '58px ' + SERIF; x.fillStyle = css(C.pink); x.fillText(s.defined ? 'Winding number = ' + (s.w < 0 ? '−' : '') + Math.abs(s.w) : 'Not defined here', 44, 170);
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 540, y); };
        row('Total turn round the pole', Math.round(s.turn * 180 / Math.PI) + '°', 250); row('Closest approach to the pole', s.near.toFixed(2), 304, css(C.blue));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        if (!s.defined) { x.fillText('The loop touches the pole, and the count jumps there.', 44, 384); x.fillText('Move the loop off the pole to read a number again.', 44, 422); return; }
        x.fillText('The yellow curve is the same loop on a spiral ramp,', 44, 384); x.fillText('where height is the angle round the pole.', 44, 422);
        x.fillText('The loop closes on the floor, but its lift ends ' + Math.abs(s.w), 44, 474); x.fillText((Math.abs(s.w) === 1 ? 'floor' : 'floors') + ' from where it began: the pink line.', 44, 512);
        x.fillText('Reshaping cannot change the number unless the', 44, 564); x.fillText('loop is dragged across the pole.', 44, 602);
      },
      reset() { load(0); },
      test(T) {
        const o = {}; T.step(); o.once = s.w === 1 && T.near(s.turn, TWO) && T.near(end.position.z - start.position.z, H);
        T.dragTo(hs[2], new V3(0.4, 1.9, 1)); T.step(); o.reshaped_same_number = s.w === 1 && T.near(hs[2].p.z, 0);
        T.press(1); o.reversed = s.w === -1; T.press(0); o.twice = s.loop === 1 && s.w === 2 && T.near(end.position.z - start.position.z, 2 * H);
        T.press(0); o.beside = s.w === 0 && T.near(s.turn, 0) && T.near(end.position.z, start.position.z);
        T.press(0); T.dragTo(hs[0], new V3(-1.3, 0.54, 0)); T.step(); o.across_the_pole = s.loop === 0 && s.w === 0;
        T.dragTo(hs[0], new V3(-1.3 * Math.cos(Math.PI / 4), -1.3 * Math.sin(Math.PI / 4), 0)); T.step(); o.on_the_pole = !s.defined && s.near < 0.01;
        return o;
      },
    };
  },
};
