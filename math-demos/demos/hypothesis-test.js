// Hypothesis test: the blue bell is where the test statistic falls when there is no effect, the green bell where it
// falls when the effect is real. Anything right of the yellow sheet is declared a discovery. Sliding the sheet trades
// false alarms (the red area) against power (the green area); only a larger effect or sample improves both.
import { THREE, C, css, fmt, Phi, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, U0 = -3, U1 = 7, SX = 0.4, SZ = 3.6, YN = -0.55, YA = 0.55, NC = 100, CMIN = -1, CMAX = 5, DMAX = 5, D0 = 2.5, Z05 = 1.6448536269514722, Z01 = 2.3263478740408408, GRID = 60;
export const pdf = u => Math.exp(-u * u / 2) / Math.sqrt(2 * Math.PI);
export const alpha = c => 1 - Phi(c);                    // false alarm rate: the no-effect bell right of the threshold
export const power = (c, d) => 1 - Phi(c - d);           // the real-effect bell, centred at d, right of the threshold
const X = u => (u - 2) * SX, PEAK = SZ * pdf(0);
export default {
  id: 'hypothesis-test', group: 'Statistics', title: 'Hypothesis test', blurb: 'Move the threshold: false alarms against power.',
  create(k) {
    k.refGrid(2);
    const s = { c: Z05, d: D0, alpha: 0, power: 0, key: '' }, tOf = c => (c - CMIN) / (CMAX - CMIN), v = new V3();
    const rail = k.rail(new V3(X(CMIN), -1.5, 0), new V3(X(CMAX), -1.5, 0)), hc = k.handle(rail.at(tOf(Z05)), C.yellow, { constrain: rail.constrain });
    const hd = k.handle(new V3(X(D0), YA, PEAK), C.green, { radius: 0.12, constrain: p => { p.x = Math.max(X(0), Math.min(X(DMAX), p.x)); p.y = YA; p.z = PEAK; return p; } });
    k.add(k.segs([X(U0), YN, 0, X(U1), YN, 0, X(U0), YA, 0, X(U1), YA, 0], 0x9aa3b2, 0.7));
    const nul = k.dyn(NC + 1, C.blue, 1, true), alt = k.dyn(NC + 1, C.green, 1, true), sheet = k.quad(C.yellow, 0.14);
    for (let i = 0; i <= NC; i++) { const u = U0 + (U1 - U0) * i / NC; nul.put(i, v.set(X(u), YN, SZ * pdf(u))); } nul.flush();
    // the part of a bell right of the threshold, as a filled sheet of NC thin strips
    function fill(color) {
      const pos = new Float32Array((NC + 1) * 6), idx = []; for (let i = 0; i < NC; i++) idx.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
      const m = k.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }))); m.frustumCulled = false;
      return (c, centre, y) => { for (let i = 0; i <= NC; i++) { const u = c + (U1 - c) * i / NC; pos.set([X(u), y, 0, X(u), y, SZ * pdf(u - centre)], i * 6); } g.attributes.position.needsUpdate = true; };
    }
    const fa = fill(C.red), pw = fill(C.green);
    k.label('no effect', css(C.blue), { size: 0.8, wide: 2.2, px: 64, upright: true }).position.set(X(-1.6), YN, PEAK + 0.1); const la = k.label('real effect', css(C.green), { size: 0.8, wide: 2.4, px: 64, upright: true });
    const cs = Array.from({ length: GRID + 1 }, (_, i) => CMIN + (CMAX - CMIN) * i / GRID);
    return {
      hint: 'Slide the yellow ball to move the threshold. Slide the green ball to change the size of the real effect.',
      buttons: [{ label: () => 'False alarms 5%', act: () => { hc.p.copy(rail.at(tOf(Z05))); } }, { label: () => 'False alarms 1%', act: () => { hc.p.copy(rail.at(tOf(Z01))); } }],
      s, hc, hd, rail,
      chart: () => ({ title: 'The two rates as the threshold moves', xlabel: 'Threshold (standard errors)', ylabel: 'Rate', ymin: 0, ymax: 1, yn: 4, xmax: GRID, xticks: [0, 10, 20, 30, 40, 50, 60].map(i => ({ i, label: String(Math.round(cs[i])).replace('-', '−') })),
        series: [{ name: 'False alarm rate', color: css(C.red), ys: cs.map(alpha), mark: Math.round(tOf(s.c) * GRID) }, { name: 'Power', color: css(C.green), ys: cs.map(c => power(c, s.d)), mark: Math.round(tOf(s.c) * GRID) }] }),
      update() {
        s.c = CMIN + (CMAX - CMIN) * rail.t(hc.p); s.d = (hd.p.x - X(0)) / SX; s.alpha = alpha(s.c); s.power = power(s.c, s.d);
        const key = hc.p.x.toFixed(5) + '|' + hd.p.x.toFixed(5); if (key === s.key) return; s.key = key;
        for (let i = 0; i <= NC; i++) { const u = U0 + (U1 - U0) * i / NC; alt.put(i, v.set(X(u), YA, SZ * pdf(u - s.d))); } alt.flush();
        fa(s.c, 0, YN); pw(s.c, s.d, YA); const xc = X(s.c); sheet.set(new V3(xc, -1.5, 0), new V3(xc, 1.0, 0), new V3(xc, 1.0, PEAK + 0.3), new V3(xc, -1.5, PEAK + 0.3));
        la.position.set(Math.min(1.5, hd.p.x + 0.2), YA, PEAK + 0.36); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 560, y); };
        row('Threshold (standard errors)', fmt(s.c), 136, css(C.yellow)); row('Size of the real effect', fmt(s.d), 186, css(C.green)); row('False alarm rate', fmt(s.alpha, 3), 236, css(C.red));
        row('Power: real effects caught', fmt(s.power, 3), 286, css(C.green)); row('Real effects missed', fmt(1 - s.power, 3), 336);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.d < 0.02 ? ['With no effect at all the two bells are the same,', 'so the power is only the false alarm rate: every', 'discovery is a false alarm.']
          : ['Right of the yellow sheet the test declares a', 'discovery. The red area is how often it does so with', 'no effect; the green area, how often with a real one.', 'Moving the sheet right removes false alarms and', 'power together. Only a larger effect or a larger', 'sample pulls the bells apart and helps both.']).forEach((l, i) => x.fillText(l, 44, 396 + 38 * i));
      },
      reset() { s.key = ''; hc.p.copy(rail.at(tOf(Z05))); hd.p.set(X(D0), YA, PEAK); k.dirty(); },
      test(T) {
        // the area of a bell centred at m right of c, by Simpson's rule on the density itself (no error function)
        const o = {}, area = (c, m) => { let q = 0; const n = 2000, h = (m + 12 - c) / n; for (let i = 0; i <= n; i++) q += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * pdf(c + i * h - m); return q * h / 3; };
        T.step(); o.starts_at_five_percent = T.near(s.alpha, 0.05, 1e-6) && T.near(s.alpha, area(s.c, 0), 1e-6) && T.near(s.d, D0, 1e-9) && T.near(s.power, area(s.c, s.d), 1e-6);
        const a0 = s.alpha, p0 = s.power; T.dragTo(hc, new V3(X(3), 0, 1)); T.step(); o.stricter_loses_both = T.near(s.c, 3, 1e-9) && s.alpha < a0 && s.power < p0 && T.near(s.alpha, area(3, 0), 1e-6) && T.near(hc.p.y, -1.5) && T.near(hc.p.z, 0);
        T.dragTo(hc, new V3(X(0.5), -1.5, 0)); T.step(); o.looser_gains_both = s.alpha > a0 && s.power > p0 && T.near(s.power, area(0.5, D0), 1e-6);
        T.dragTo(hc, new V3(X(D0), -1.5, 0)); T.step(); o.threshold_on_the_effect_is_half = T.near(s.power, 0.5, 1e-7);
        T.press(1); o.one_percent = T.near(s.alpha, 0.01, 1e-6) && T.near(area(Z01, 0), 0.01, 1e-6);
        T.dragTo(hd, new V3(X(4), 0.3, 0.2)); T.step(); const big = s.power; o.larger_effect_more_power = T.near(s.d, 4, 1e-9) && big > power(Z01, D0) && T.near(big, area(Z01, 4), 1e-6) && T.near(s.alpha, 0.01, 1e-6) && T.near(hd.p.y, YA) && T.near(hd.p.z, PEAK);
        T.dragTo(hd, new V3(-9, 0, 0)); T.step(); o.no_effect_power_is_alpha = T.near(s.d, 0, 1e-9) && T.near(s.power, s.alpha, 1e-12);
        T.press(0); o.five_percent_button = T.near(s.c, Z05, 1e-9) && T.near(s.alpha, 0.05, 1e-6);
        return o;
      },
    };
  },
};
