// Poisson process: events arrive at random at a steady rate. Time runs along each row, row after row. A block stands
// on each window, as tall as its count: the counts follow the Poisson rule, and the waits between events are exponential.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, ROWS = 8, TL = 4, TT = ROWS * TL, NE = 280, KMAX = 20, LMIN = 1.5, LMAX = 6, WMIN = 0.25, WMAX = 2, SEED = 20, NS = 40, DS = 0.05, WY = 1.95;
// The Poisson rule: the chance of exactly k events in a window where mu are expected.
export const poisson = (k, mu) => { let p = Math.exp(-mu); for (let i = 1; i <= k; i++) p *= mu / i; return p; };
export default {
  id: 'poisson-process', group: 'Probability', title: 'Poisson process', blurb: 'Random arrivals, counted in windows of time.',
  create(k) {
    k.refGrid(2);
    const s = { lam: 0, w: 0, events: 0, windows: 0, mean: 0, vari: 0, wait: 0, seed: SEED, share: new Float64Array(KMAX + 1) }, Y = r => -1.5 + 0.42 * r, XK = j => -1.9 + 0.19 * j;
    const rw = k.rail(new V3(-2 + WMIN, -2, 0), new V3(-2 + WMAX, -2, 0)), rl = k.rail(new V3(0.5, -2, 0), new V3(1.9, -2, 0));
    const hw = k.handle(new V3(-1, -2, 0), C.teal, { radius: 0.12, constrain: rw.constrain }), hl = k.handle(rl.at(1 / 3), C.yellow, { radius: 0.12, constrain: rl.constrain });
    const lab = (t, c, wide, x, y, z) => { const l = k.label(t, c, { size: 0.55, wide, px: 60, upright: true }); l.position.set(x, y, z); return l; }, lw = lab('window', css(C.teal), 2, 0, 0, 0), ll = lab('rate', css(C.yellow), 1.5, 0, 0, 0);
    for (let j = 0; j <= KMAX; j += 5) lab(String(j), '#9aa3b2', 1, XK(j), WY, -0.16); lab('events in one window', '#9aa3b2', 4, 0, WY, 2.12);
    const rows = []; for (let r = 0; r < ROWS; r++) rows.push(-2, Y(r), 0, 2, Y(r), 0); k.add(k.segs(rows, 0x9aa3b2, 0.45));
    const inst = (g, m, n) => { const o = k.add(new THREE.InstancedMesh(g, m, n)); o.frustumCulled = false; return o; }, box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5);
    const dots = inst(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), NE), blocks = inst(box, new THREE.MeshLambertMaterial({ color: C.blue, emissive: C.blue, emissiveIntensity: 0.2, transparent: true, opacity: 0.5, depthWrite: false }), ROWS * 16);
    const bars = inst(box, new THREE.MeshLambertMaterial({ color: C.blue, emissive: C.blue, emissiveIntensity: 0.3 }), KMAX + 1), marks = k.dyn(2 * KMAX + 2, C.pink), ticks = k.dyn(2 * ROWS * 17 + 2, C.teal, 0.7);
    const E = new Float64Array(NE), cnt = new Int32Array(ROWS * 16), obs = new Float64Array(NS + 1), rule = new Float64Array(NS + 1), Mx = new THREE.Matrix4(), v = new V3(); let built = '', seeded = null;
    function build() {
      if (seeded !== s.seed) { seeded = s.seed; const g = rng(s.seed); for (let i = 0; i < NE; i++) E[i] = -Math.log(1 - g()); }   // waits of an event stream of rate 1
      const lam = s.lam, w = s.w, nw = Math.floor(TL / w + 1e-9), mu = lam * w, hh = 1.1 / Math.max(4, mu + 3 * Math.sqrt(mu)); let t = 0, n = 0, c = 0; cnt.fill(0);
      for (let i = 0; i < NE; i++) { if (t + E[i] / lam >= TT) break; t += E[i] / lam; n++; const r = Math.floor(t / TL), x = t - r * TL, j = Math.floor(x / w); if (j < nw) cnt[r * 16 + j]++; dots.setMatrixAt(i, Mx.makeTranslation(-2 + x, Y(r), 0.03)); }
      dots.count = n; dots.instanceMatrix.needsUpdate = true; s.events = n; s.wait = n ? t / n : 0; s.windows = ROWS * nw;
      for (let a = 0; a <= NS; a++) { let m = 0; for (let i = 0; i < n; i++) if (E[i] / lam > a * DS) m++; obs[a] = n ? m / n : 0; rule[a] = Math.exp(-lam * a * DS); }
      let sum = 0, sq = 0, top = 0, rest = 1; s.share.fill(0);
      for (let r = 0; r < ROWS; r++) for (let j = 0; j <= nw; j++) {
        ticks.put(c++, v.set(-2 + j * w, Y(r) - 0.17, 0.005)); ticks.put(c++, v.set(-2 + j * w, Y(r) + 0.17, 0.005)); if (j === nw) break;
        const m = cnt[r * 16 + j]; sum += m; sq += m * m; s.share[Math.min(m, KMAX)] += 1 / s.windows; blocks.setMatrixAt(r * nw + j, Mx.makeScale(0.94 * w, 0.3, Math.max(1e-3, m * hh)).setPosition(-2 + (j + 0.5) * w, Y(r), 0));
      }
      ticks.put(c++, v.set(-2 + w, -2, 0.005)); ticks.put(c++, v.set(-2 + w, Y(0) - 0.17, 0.005)); ticks.flush(c); blocks.count = s.windows; blocks.instanceMatrix.needsUpdate = true; s.mean = sum / s.windows; s.vari = sq / s.windows - s.mean ** 2;
      // the back wall: the share of windows with each count, and the Poisson rule in pink; the last bar holds 20 or more
      for (let j = 0; j <= KMAX; j++) top = Math.max(top, poisson(j, mu));
      for (let j = 0; j <= KMAX; j++) { const p = j < KMAX ? poisson(j, mu) : rest, z = 1.5 * p / top; rest -= p; bars.setMatrixAt(j, Mx.makeScale(0.15, 0.06, Math.max(1e-3, Math.min(1.95, 1.5 * s.share[j] / top))).setPosition(XK(j), WY, 0)); marks.put(2 * j, v.set(XK(j) - 0.09, WY - 0.05, z)); marks.put(2 * j + 1, v.set(XK(j) + 0.09, WY - 0.05, z)); }
      bars.instanceMatrix.needsUpdate = true; marks.flush(); k.dirty();
    }
    return {
      hint: 'Slide the teal ball to set the length of a window, and the yellow ball to set the rate of events.',
      buttons: [{ label: () => 'New events', act: () => { s.seed++; } }],
      s, hw, hl,
      chart: () => ({ title: 'Share of waits longer than t', xlabel: 'Wait t between one event and the next', ylabel: 'Share of waits', ymin: 0, ymax: 1, yn: 4, xmax: NS, xticks: [0, 0.5, 1, 1.5, 2].map(t => ({ i: t / DS, label: String(t) })),
        series: [{ name: 'Seen on the floor', color: css(C.blue), ys: obs }, { name: 'Exponential rule', color: css(C.pink), ys: rule }] }),
      update() {
        const w = Math.round((hw.p.x + 2) * 20) / 20, lam = Math.round((LMIN + (LMAX - LMIN) * rl.t(hl.p)) * 10) / 10, key = w + '|' + lam + '|' + s.seed;
        lw.position.set(hw.p.x, -2, 0.34); ll.position.set(hl.p.x, -2, 0.34); if (key !== built) { built = key; s.w = w; s.lam = lam; build(); }
      },
      draw(x) {
        const mu = s.lam * s.w, row = (label, a, y, col = '#e8eaee', b) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(a, 520, y); if (b) { x.fillStyle = css(C.pink); x.fillText(b, 640, y); } };
        row('Rate: events per unit of time', fmt(s.lam, 1), 140, css(C.yellow)); row('Length of a window', fmt(s.w), 190, css(C.teal));
        x.font = '26px ' + SANS; x.fillStyle = css(C.blue); x.fillText('seen', 520, 234); x.fillStyle = css(C.pink); x.fillText('rule', 640, 234);
        row('Events in a window, average', fmt(s.mean), 276, css(C.blue), fmt(mu)); row('Events in a window, variance', fmt(s.vari), 324, css(C.blue), fmt(mu)); row('Wait between events, average', fmt(s.wait, 3), 372, css(C.blue), fmt(1 / s.lam, 3));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Time runs along each row, row after row. Each block is', 'as tall as the number of events in its window, and the', 'back wall counts the ' + s.windows + ' windows by height. The pink', 'marks are the Poisson rule, whose average and variance', 'are both rate × length. The chart shows the waits,', 'which follow the exponential rule.'].forEach((t, i) => x.fillText(t, 44, 428 + 37 * i));
      },
      reset() { s.seed = SEED; hw.p.set(-1, -2, 0); hl.p.copy(rl.at(1 / 3)); k.dirty(); },
      test(T) {
        const o = {};
        // the Poisson rule as the limit of many small chances: 200000 trials, each with chance mu / 200000
        const lim = (kk, mu, n = 200000) => { let p = (1 - mu / n) ** n; for (let i = 1; i <= kk; i++) p *= (n - i + 1) / i * (mu / n) / (1 - mu / n); return p; };
        o.poisson_rule = [0.5, 3, 12].every(mu => { let tot = 0, m1 = 0, m2 = 0; for (let j = 0; j < 80; j++) { const p = poisson(j, mu); tot += p; m1 += j * p; m2 += j * j * p; if (j < 25 && Math.abs(p - lim(j, mu)) > 1e-4) return false; } return T.near(tot, 1, 1e-9) && T.near(m1, mu, 1e-9) && T.near(m2 - m1 * m1, mu, 1e-8); });
        // the stream of events again from the seed, and its windows counted the slow way
        const stream = (seed, lam) => { const g = rng(seed), t = []; let a = 0; for (let i = 0; i < NE; i++) { a += -Math.log(1 - g()) / lam; if (a >= TT) break; t.push(a); } return t; };
        const counts = (t, w) => { const nw = Math.floor(TL / w + 1e-9), c = []; for (let r = 0; r < ROWS; r++) for (let j = 0; j < nw; j++) c.push(t.filter(x => x >= r * TL + j * w && x < r * TL + (j + 1) * w).length); return c; };
        const agree = (seed, lam, w) => { const t = stream(seed, lam), c = counts(t, w), m = c.reduce((a, b) => a + b, 0) / c.length; return s.events === t.length && dots.count === t.length && s.windows === c.length && T.near(s.mean, m, 1e-9) && T.near(s.vari, c.reduce((a, b) => a + (b - m) ** 2, 0) / c.length, 1e-9) && T.near(s.wait, t[t.length - 1] / t.length, 1e-9) && [0, 3, 6].every(kk => T.near(s.share[kk], c.filter(x => x === kk).length / c.length, 1e-9)); };
        T.step(); o.start = s.lam === 3 && s.w === 1 && s.windows === 32 && agree(SEED, 3, 1);
        o.counts_and_waits_follow_rules = Math.abs(s.mean - 3) < 4 * Math.sqrt(3 / 32) && Math.abs(s.wait - 1 / 3) < 4 / (3 * Math.sqrt(s.events)) && Math.abs(obs[10] - Math.exp(-1.5)) < 4 * Math.sqrt(Math.exp(-1.5) * (1 - Math.exp(-1.5)) / s.events) && T.near(rule[10], Math.exp(-1.5), 1e-12);
        const slow = stream(SEED, 3); T.dragTo(hl, new V3(9, 0, 1)); T.step(); const fast = stream(SEED, LMAX);
        o.faster_rate = s.lam === LMAX && T.near(hl.p.z, 0) && agree(SEED, LMAX, 1) && fast.length > 1.5 * slow.length && slow.every((t, i) => T.near(t * 3, fast[i] * LMAX, 1e-9)) && Math.abs(s.mean - LMAX) < 4 * Math.sqrt(LMAX / 32);
        T.dragTo(hw, new V3(-9, 0, 0)); T.step(); o.short_windows = s.w === WMIN && s.windows === 128 && T.near(hw.p.y, -2) && agree(SEED, LMAX, WMIN) && Math.abs(s.mean - 1.5) < 4 * Math.sqrt(1.5 / 128);
        T.dragTo(hw, new V3(9, 0, 0)); T.step(); o.long_windows = s.w === WMAX && s.windows === 16 && agree(SEED, LMAX, WMAX) && Math.abs(s.mean - 12) < 4 * Math.sqrt(12 / 16);
        T.dragTo(hw, new V3(-1.2, -2, 0)); T.step(); o.five_windows_a_row = s.w === 0.8 && s.windows === 40 && agree(SEED, LMAX, 0.8);
        T.press(0); o.new_events = s.seed === SEED + 1 && agree(SEED + 1, LMAX, 0.8);
        return o;
      },
    };
  },
};
