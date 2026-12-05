// The Lorenz system: two paths that start 0.01 apart follow the same rule and end up nowhere near each other.
import { THREE, C, css, fmt, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, SIG = 10, RHO = 28, BETA = 8 / 3, H = 0.005, SPEED = 1.2, NT = 3000, GAP = 0.01, START = [-8, 8, 27], K = 12, ZC = 25;
const rhs = (p, o) => { o[0] = SIG * (p[1] - p[0]); o[1] = p[0] * (RHO - p[2]) - p[1]; o[2] = p[0] * p[1] - BETA * p[2]; };
const k1 = [0, 0, 0], k2 = [0, 0, 0], k3 = [0, 0, 0], k4 = [0, 0, 0], tmp = [0, 0, 0];
export function rk4(p) {
  rhs(p, k1); for (let i = 0; i < 3; i++) tmp[i] = p[i] + H / 2 * k1[i]; rhs(tmp, k2); for (let i = 0; i < 3; i++) tmp[i] = p[i] + H / 2 * k2[i]; rhs(tmp, k3);
  for (let i = 0; i < 3; i++) tmp[i] = p[i] + H * k3[i]; rhs(tmp, k4); for (let i = 0; i < 3; i++) p[i] += H / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
}
export default {
  id: 'lorenz', group: 'Dynamics', title: 'Lorenz attractor', blurb: 'Two paths start 0.01 apart and end up far apart.',
  create(k) {
    const toM = (p, v) => v.set(p[0] / K, p[1] / K, (p[2] - ZC) / K), v = new V3();
    const s = { t: 0, sep: GAP, play: true, hist: [] }, A = [0, 0, 0], B = [0, 0, 0];
    const h0 = k.handle(toM(START, new V3()), C.yellow, { constrain: p => clampBox(p, 2), onRelease: () => restart() });
    const trail = c => { const d = k.dyn(NT, c, 0.9, true); d.n = 0; return d; }, ta = trail(C.blue), tb = trail(C.pink);
    const head = c => k.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: c }))), ha = head(C.blue), hb = head(C.pink);
    const push = (d, p) => { if (d.n === NT) { d.arr.copyWithin(0, 3); d.n--; } toM(p, v); d.put(d.n++, v); };
    let acc = 0, since = 0;
    function restart() { A[0] = h0.p.x * K; A[1] = h0.p.y * K; A[2] = h0.p.z * K + ZC; B[0] = A[0] + GAP; B[1] = A[1]; B[2] = A[2]; s.t = 0; s.sep = GAP; s.hist = []; ta.n = tb.n = 0; acc = 0; push(ta, A); push(tb, B); k.dirty(); }
    restart();
    return {
      hint: 'Grab the yellow ball, set it anywhere and let go. Both paths start again from there, 0.01 apart.',
      buttons: [{ label: () => 'Start again', act: () => restart() }, { label: () => s.play ? 'Pause' : 'Play', act: () => { s.play = !s.play; } }],
      s,
      update(dt) {
        if (h0.held) restart();
        else if (s.play) {
          acc += dt * SPEED; let n = 0;
          while (acc >= H && n++ < 16) { acc -= H; rk4(A); rk4(B); s.t += H; push(ta, A); push(tb, B); if (s.hist.length < 600 && s.t >= s.hist.length * 0.05) s.hist.push(Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2])); }
          if (acc > H) acc = 0; since += dt; if (since > 0.15) { since = 0; k.dirty(); }
        }
        s.sep = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); ta.flush(ta.n); tb.flush(tb.n); toM(A, ha.position); toM(B, hb.position);
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 470, y); };
        row('Time', fmt(s.t, 1), 150); row('Distance at the start', GAP.toFixed(2), 204); row('Distance now', fmt(s.sep, s.sep < 1 ? 3 : 1), 258, css(C.pink));
        // the distance between the paths against time, on a scale where each line is ten times the one below
        const X0 = 110, X1 = 724, Y0 = 536, Y1 = 336, lo = -3, hi = 2, yOf = d => Y0 + (Math.log10(Math.max(d, 1e-3)) - lo) / (hi - lo) * (Y1 - Y0);
        x.font = '22px ' + SANS; x.textAlign = 'right'; x.lineWidth = 1;
        for (let e = lo; e <= hi; e++) { const y = yOf(10 ** e); x.strokeStyle = '#2f3540'; x.beginPath(); x.moveTo(X0, y); x.lineTo(X1, y); x.stroke(); x.fillStyle = '#7f8896'; x.fillText(String(10 ** e >= 1 ? 10 ** e : (10 ** e).toFixed(-e)), X0 - 10, y + 7); }
        x.textAlign = 'left'; x.fillText('Distance between the paths as time runs to ' + Math.max(10, Math.ceil(s.t / 10) * 10), X0, Y1 - 14);
        const tmax = Math.max(10, Math.ceil(s.t / 10) * 10); x.strokeStyle = css(C.pink); x.lineWidth = 3; x.beginPath();
        s.hist.forEach((d, i) => { const px = X0 + (i * 0.05) / tmax * (X1 - X0), py = yOf(d); if (i) x.lineTo(px, py); else x.moveTo(px, py); }); x.stroke();
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText(s.sep < 0.5 ? 'The blue and pink paths still run together.' : s.sep < 5 ? 'The paths are pulling apart.' : 'The two paths now go their own ways.', 44, 580);
        x.fillText('The gap grows about tenfold every 2.5 units of time.', 44, 614);
      },
      reset() { s.play = true; toM(START, h0.p); restart(); },
      test(T) {
        const o = {}; T.step(); o.starts_together = s.sep < 0.02 && s.t > 0 && s.t < 0.1;
        T.step(1250); o.time_runs = T.near(s.t, 25, 0.5); o.apart = s.sep > 1; o.bounded = Math.abs(A[0]) < 25 && Math.abs(A[1]) < 32 && A[2] > 0 && A[2] < 55; o.trail_full = ta.n === NT; o.sep_at_25 = Number(s.sep.toFixed(3));
        T.press(1); const t0 = s.t; T.step(10); o.pauses = !s.play && s.t === t0; T.press(1);
        T.dragTo(h0, new V3(0.5, 0.5, 0.5)); o.restarts = s.t === 0 && T.near(A[0], 6) && T.near(A[2], 31) && T.near(B[0] - A[0], GAP) && ta.n === 1;
        T.step(5); o.runs_again = s.t > 0;
        return o;
      },
    };
  },
};
