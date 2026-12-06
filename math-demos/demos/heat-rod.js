// Heat equation u_t = κ u_xx on a rod whose ends are held at temperature 0. The yellow balls set the starting
// temperatures along the front edge; depth is time, so the surface is the whole future. Sharp features vanish first.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 40, TM = 2, SWEEP = 10, SHOWN = [1, 2, 4], COL = [C.blue, C.green, C.pink], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const KAPPA = 0.12;
// How much of the wave with n humps, sin(nπx), is left at time t. Its bend is (nπ)² times its height, so it fades at that rate.
export const fade = (n, t) => Math.exp(-KAPPA * (n * Math.PI) ** 2 * t);
// The amounts b[1..N−1] of each wave in a profile given at the N + 1 grid points of the rod (both ends zero).
export function waves(u) { const b = [0]; for (let n = 1; n < N; n++) { let s = 0; for (let i = 1; i < N; i++) s += u[i] * Math.sin(n * Math.PI * i / N); b.push(2 * s / N); } return b; }
// The temperature at the place xi (0 to 1 along the rod) and time t: every wave keeps its shape and fades at its own rate.
export function temp(b, xi, t) { let s = 0; for (let n = 1; n < b.length; n++) s += b[n] * fade(n, t) * Math.sin(n * Math.PI * xi); return s; }
const PRESETS = [{ name: 'Rippled hump', h: i => 1.1 * Math.sin(Math.PI * i / 8) + 0.3 * Math.sin(Math.PI * i / 4) + 0.5 * Math.sin(Math.PI * i / 2) }, { name: 'One spike', h: i => i === 3 ? 1.6 : 0 }, { name: 'Hot and cold', h: i => 1.3 * Math.sin(Math.PI * i / 4) }];
const SIN = [], DEC = []; for (let n = 0; n < N; n++) { SIN.push(Float64Array.from({ length: N + 1 }, (_, i) => Math.sin(n * Math.PI * i / N))); DEC.push(Float64Array.from({ length: N + 1 }, (_, j) => fade(n, TM * j / N))); }
export default {
  id: 'heat-rod', group: 'Differential equations', title: 'Heat equation', blurb: 'Shape the heat on a rod and watch it even out.',
  create(k) {
    const s = { preset: 0, t: 0, b: [], u0: [], peak: 0, key: '' }, v = new V3(), U = new Float64Array((N + 1) * (N + 1)), line = new Float64Array(N + 1), grey = new THREE.Color(0x3a4150), hot = new THREE.Color(C.red), cold = new THREE.Color(C.blue);
    const hs = [1, 2, 3, 4, 5, 6, 7].map(i => { const home = -2 + 0.5 * i; return k.handle(new V3(home, -2, PRESETS[0].h(i)), C.yellow, { radius: 0.12, constrain: p => p.set(clamp(p.x, home - 0.2, home + 0.2), -2, clamp(p.z, -1.5, 1.8)) }); });
    const surf = k.liveSurface({ n: N, opacity: 0.9 }), front = k.dyn(9, C.yellow, 1, true), now = k.dyn(N + 1, 0xffffff, 1, true), series = SHOWN.map(() => new Array(N + 1).fill(0));
    k.add(k.segs([-2, -2, 0, -2, 2, 0, 2, -2, 0, 2, 2, 0, -2, -2, 0, 2, -2, 0], 0x9aa3b2, 0.6)); [-2, 2].forEach(x => k.ball(C.grey, 0.07).position.set(x, -2, 0));
    k.arrow(C.grey, { shaft: 0.02, head: 0.16, headR: 0.06 }).set(new V3(-2.1, -1.8, 0), new V3(-2.1, 1.8, 0)); k.label('time', '#9aa3b2', { size: 0.6, upright: true }).position.set(-2.1, 0, 0.25);
    const load = n => { s.preset = n; s.t = 0; hs.forEach((h, i) => h.p.set(-1.5 + 0.5 * i, -2, PRESETS[n].h(i + 1))); k.dirty(); };
    function plan() {                                   // the straight-line profile through the balls, its waves, and the surface of its whole future
      const px = [-2, ...hs.map(h => h.p.x), 2], pz = [0, ...hs.map(h => h.p.z), 0], u = new Array(N + 1).fill(0);
      for (let i = 1, j = 0; i < N; i++) { const x = -2 + 4 * i / N; while (px[j + 1] < x) j++; u[i] = pz[j] + (pz[j + 1] - pz[j]) * (x - px[j]) / (px[j + 1] - px[j]); }
      s.u0 = u; s.b = waves(u); U.fill(0); for (let n = 1; n < N; n++) for (let j = 0; j <= N; j++) { const f = s.b[n] * DEC[n][j]; if (Math.abs(f) < 1e-7) break; for (let i = 0; i <= N; i++) U[j * (N + 1) + i] += f * SIN[n][i]; }
      surf.set((x, y) => U[Math.round((y + 2) * N / 4) * (N + 1) + Math.round((x + 2) * N / 4)], (x, y, z, c) => c.lerpColors(grey, z > 0 ? hot : cold, Math.min(1, Math.abs(z) / 1.4)));
      px.forEach((x, i) => front.put(i, v.set(x, -2.01, pz[i]))); front.flush(); SHOWN.forEach((n, m) => { for (let j = 0; j <= N; j++) series[m][j] = Math.abs(s.b[n]) * DEC[n][j]; });
    }
    return {
      hint: 'Grab a yellow ball to reshape the starting temperature. Depth is time; the white line is now.',
      buttons: [{ label: () => PRESETS[(s.preset + 1) % 3].name, act: () => load((s.preset + 1) % 3) }, { label: () => 'Start again', act: () => { s.t = 0; } }],
      s, hs, series,
      chart: () => ({ title: 'Size of each wave in the profile', xlabel: 'Time', ylabel: 'Height of the wave', log: true, ymin: 1e-3, ymax: 10, xmax: N, xticks: [0, 0.5, 1, 1.5, 2].map(t => ({ i: t * N / TM, label: String(t) })),
        series: SHOWN.map((n, m) => ({ name: n + (n > 1 ? ' humps' : ' hump'), color: css(COL[m]), ys: series[m], mark: Math.round(Math.min(s.t, TM) * N / TM) })) }),
      update(dt) {
        const key = hs.map(h => h.p.x + ',' + h.p.z).join(); if (key !== s.key) { s.key = key; plan(); }
        s.t = hs.some(h => h.held) || s.t > TM * 1.12 ? 0 : s.t + dt * TM / SWEEP; const t = Math.min(s.t, TM), y = -2 + 4 * t / TM; line.fill(0); s.peak = 0;
        for (let n = 1; n < N; n++) { const f = s.b[n] * fade(n, t); if (Math.abs(f) > 1e-9) for (let i = 0; i <= N; i++) line[i] += f * SIN[n][i]; }
        for (let i = 0; i <= N; i++) { now.put(i, v.set(-2 + 4 * i / N, y, line[i] + 0.02)); s.peak = Math.max(s.peak, Math.abs(line[i])); } now.flush(); k.dirty();
      },
      draw(x) {
        const t = Math.min(s.t, TM), row = (label, text, y, col = '#e8eaee', X = 430) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, X, y); }, pct = f => (f >= 0.1 ? Math.round(100 * f) : f >= 1e-4 ? (100 * f).toFixed(2) : 'under 0.01') + '%';
        row('Time', fmt(t), 150); row('Largest temperature', fmt(s.peak), 202, css(C.red));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3'; x.fillText('How much of each wave in the profile is still left:', 44, 258);
        SHOWN.forEach((n, m) => row(n + (n > 1 ? ' humps' : ' hump'), pct(fade(n, t)), 304 + 46 * m, css(COL[m]), 300));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Temperature changes in proportion to the bend of the', 'profile. A wave with n humps bends n² times as much,', 'so it fades n² times as fast: ripples and corners go', 'first. Both ends of the rod are held at 0.'].forEach((l, i) => x.fillText(l, 44, 468 + 38 * i));
      },
      reset() { load(0); },
      test(T) {
        const o = {};       // an independent answer: the rod cut into N pieces, heat passed between neighbours in small time steps
        const march = (u, t) => { const h = 1 / N, n = Math.ceil(t / 2e-4), c = KAPPA * (t / n) / (h * h); u = u.slice(); for (let m = 0; m < n; m++) { const w = u.slice(); for (let i = 1; i < N; i++) u[i] = w[i] + c * (w[i + 1] - 2 * w[i] + w[i - 1]); } return u; };
        const b = s.b, at = (xi, t) => temp(b, xi, t), peak = t => Math.max(...s.u0.map((_, i) => Math.abs(at(i / N, t))));
        o.starts_as_the_balls_set_it = hs.every((h, i) => T.near(h.p.z, PRESETS[0].h(i + 1), 1e-12) && T.near(at((h.p.x + 2) / 4, 0), h.p.z, 1e-9)) && s.u0.every((u, i) => T.near(at(i / N, 0), u, 1e-9));
        o.matches_step_by_step_heat_flow = march(s.u0, 0.3).every((u, i) => Math.abs(u - at(i / N, 0.3)) < 1e-3) && peak(0.3) > 0.5;
        o.obeys_the_heat_equation = [[0.37, 0.3], [0.6, 0.1], [0.15, 0.8]].every(([xi, t]) => T.near((at(xi, t + 1e-4) - at(xi, t - 1e-4)) / 2e-4, KAPPA * (at(xi + 1e-3, t) - 2 * at(xi, t) + at(xi - 1e-3, t)) / 1e-6, 1e-4));
        o.ends_stay_at_zero = [0, 0.2, 1].every(t => T.near(at(0, t), 0, 1e-12) && T.near(at(1, t), 0, 1e-12));
        let falls = true; for (let t = 0; t < TM; t += 0.05) if (peak(t + 0.05) > peak(t) + 1e-12) falls = false; o.peak_never_rises = falls;
        const tiny = t => { let r = 0; for (let n = 4; n < N; n++) r += Math.abs(b[n]) * fade(n, t); return r; };
        o.ripple_goes_first = Math.abs(b[4]) > 0.3 && tiny(0.3) < 5e-3 && Math.abs(b[1]) * fade(1, 0.3) > 0.7 && T.near(fade(2, 0.3), fade(1, 0.3) ** 4, 1e-12) && T.near(series[2][10] / series[2][0], (series[0][10] / series[0][0]) ** 16, 1e-9);
        T.step(30); o.time_runs = T.near(s.t, 32 / 60 * TM / SWEEP, 1e-9) && T.near(s.peak, peak(s.t), 1e-9);
        T.dragTo(hs[3], new V3(0.9, 0, 1.2), false); o.ball_stays_in_its_slot = T.near(hs[3].p.x, 0.2) && hs[3].p.y === -2 && T.near(hs[3].p.z, 1.2) && s.t === 0 && T.near(temp(s.b, 0.55, 0), 1.2, 1e-9); T.release();
        T.press(0); const hat = n => 3.2 / N * Math.sin(n * Math.PI * 0.375) / 5 * (Math.sin(n * Math.PI / 16) / Math.sin(n * Math.PI / 80)) ** 2;      // the waves of a tent five grid steps wide, summed by hand
        o.one_spike = s.preset === 1 && T.near(temp(s.b, 0.375, 0), 1.6, 1e-9) && T.near(temp(s.b, 0.5, 0), 0, 1e-9) && [1, 2, 4].every(n => T.near(s.b[n], hat(n), 1e-9) && Math.abs(s.b[n]) > 0.2); T.step(10); T.press(1); o.start_again = T.near(s.t, TM / SWEEP / 60, 1e-9);
        return o;
      },
    };
  },
};
