// Confidence intervals: 100 samples from one population, and each gives a stick: its mean plus and minus t* standard
// errors. The green sheet is the true mean, which no sample sees. At the 95% level about 95 sticks in 100 cross the
// sheet, and the ones that miss are red. The level is a promise about the method, not about any one stick.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, K = 100, NS = [8, 20, 60], Z0 = 1.05, SZ = 0.55, SEED0 = 4;
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
// Student's t: the chance of falling below t with df degrees of freedom. With t = √df tan a the density becomes cos(a)^(df − 1).
export function tcdf(t, df) { const simp = b => { let q = 0; const n = 200, h = b / n; for (let i = 0; i <= n; i++) q += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * Math.cos(i * h) ** (df - 1); return q * h / 3; }; return 0.5 + simp(Math.atan(t / Math.sqrt(df))) / (2 * simp(Math.PI / 2)); }
// The multiplier t*: the middle `level` of the t curve lies between −t* and t*. Found by halving.
export function tcrit(level, df) { let lo = 0, hi = 80; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (2 * tcdf(m, df) - 1 < level) lo = m; else hi = m; } return (lo + hi) / 2; }
// Samples of size n from a bell-shaped population with mean 0 and spread 1: each sample's mean and its standard error s / √n.
export function batch(seed, n, count = K) { const r = rng(seed), out = [], x = new Array(n); for (let j = 0; j < count; j++) { let a = 0, b = 0; for (let i = 0; i < n; i++) { x[i] = gauss(r); a += x[i] / n; } for (const v of x) b += (v - a) ** 2; out.push({ mean: a, se: Math.sqrt(b / (n - 1) / n) }); } return out; }
export default {
  id: 'confidence-interval', group: 'Statistics', title: 'Confidence intervals', blurb: 'About 95 intervals in 100 catch the true mean.',
  create(k) {
    k.refGrid(2);
    const s = { level: 95, ni: 1, seed: SEED0, n: 20, tc: 0, cover: 0, half: 0, allCover: 0, all: 0, key: '', setup: '', data: [] };
    const rail = k.rail(new V3(-1.6, -2.4, 0), new V3(1.6, -2.4, 0)), tOf = L => (L - 50) / 49;
    const hl = k.handle(rail.at(tOf(95)), C.yellow, { constrain: rail.constrain }), ll = k.label('level', css(C.yellow), { size: 0.8, wide: 1.6, px: 64 });
    k.quad(C.green, 0.16).set(new V3(-2, -2, Z0), new V3(2, -2, Z0), new V3(2, 2, Z0), new V3(-2, 2, Z0));
    k.label('true mean', css(C.green), { size: 0.8, wide: 2.4, px: 64, upright: true }).position.set(-1.7, -2, Z0 + 0.24);
    const sticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.036, 0.036, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), K), dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.036, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), K);
    sticks.frustumCulled = dots.frustumCulled = false; k.add(sticks); k.add(dots);
    const Mx = new THREE.Matrix4(), col = new THREE.Color(), clip = z => Math.max(0.02, Math.min(2.2, z));
    // ten rows of ten sticks; each row is shifted a little sideways, so no stick hides behind another from the front
    function build() {
      s.cover = 0; s.half = 0;
      s.data.forEach((d, j) => {
        const hw = s.tc * d.se, hit = Math.abs(d.mean) <= hw, y = -1.62 + 0.36 * Math.floor(j / 10), x = -1.78 + 0.36 * (j % 10) + 0.1 * (y + 1.62), lo = clip(Z0 + SZ * (d.mean - hw)), hi = clip(Z0 + SZ * (d.mean + hw));
        if (hit) s.cover++; s.half += hw / K;
        Mx.makeScale(1, 1, Math.max(hi - lo, 1e-3)).setPosition(x, y, (lo + hi) / 2); sticks.setMatrixAt(j, Mx); sticks.setColorAt(j, col.setHex(hit ? C.blue : C.red));
        Mx.makeTranslation(x, y, clip(Z0 + SZ * d.mean)); dots.setMatrixAt(j, Mx);
      });
      sticks.instanceMatrix.needsUpdate = dots.instanceMatrix.needsUpdate = sticks.instanceColor.needsUpdate = true; k.dirty();
    }
    return {
      hint: 'Slide the yellow ball to set the confidence level. Red sticks are intervals that miss the true mean.',
      buttons: [{ label: () => 'New samples', act: () => { s.seed++; } }, { label: () => 'Sample size ' + NS[s.ni], act: () => { s.ni = (s.ni + 1) % NS.length; } }],
      s, hl, rail,
      update() {
        s.level = 50 + Math.round(49 * rail.t(hl.p)); s.n = NS[s.ni]; const setup = s.level + '|' + s.n, key = setup + '|' + s.seed;
        if (key !== s.key) {
          s.key = key; s.data = batch(s.seed, s.n); s.tc = tcrit(s.level / 100, s.n - 1); build();
          if (setup !== s.setup) { s.setup = setup; s.allCover = 0; s.all = 0; } s.allCover += s.cover; s.all += K;   // the running count starts again when the method changes
        }
        ll.position.set(hl.p.x, hl.p.y, 0.42);
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee', vx = 480) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, vx, y); };
        row('Confidence level', s.level + '%', 136, css(C.yellow)); row('Multiplier t*', fmt(s.tc, 3), 186); row('Sticks that cross the sheet', s.cover + ' of ' + K, 236, css(C.blue));
        row('Sticks that miss', String(K - s.cover), 286, css(C.red)); row('All batches so far', s.allCover + ' of ' + s.all + ' = ' + (100 * s.allCover / Math.max(1, s.all)).toFixed(1) + '%', 336, '#e8eaee', 350);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Each stick is one sample of ' + s.n + ': its mean (the white', 'dot) plus and minus t* standard errors. A sample', 'never sees the green sheet, yet about ' + s.level + ' sticks in', '100 cross it. A higher level needs longer sticks; a', 'bigger sample gives shorter ones at the same level.', 'Any one stick either crosses or misses.'].forEach((l, i) => x.fillText(l, 44, 396 + 38 * i));
      },
      reset() { s.seed = SEED0; s.ni = 1; s.key = s.setup = ''; hl.p.copy(rail.at(tOf(95))); k.dirty(); },
      test(T) {
        const o = {}, count = (seed, n, level) => { const tc = tcrit(level, n - 1); return batch(seed, n).filter(d => d.mean - tc * d.se <= 0 && 0 <= d.mean + tc * d.se).length; };
        // the multiplier against exact values (1 and 2 degrees of freedom have closed forms) and against the printed t table
        o.t_closed_forms = T.near(tcrit(0.5, 1), 1, 1e-6) && T.near(tcrit(0.9, 2), 0.9 * Math.SQRT2 / Math.sqrt(1 - 0.81), 1e-6) && T.near(tcdf(1.3, 1), 0.5 + Math.atan(1.3) / Math.PI, 1e-9);
        o.t_table = T.near(tcrit(0.95, 7), 2.3646, 2e-4) && T.near(tcrit(0.95, 19), 2.0930, 2e-4) && T.near(tcrit(0.95, 59), 2.0010, 2e-4) && T.near(tcrit(0.99, 7), 3.4995, 2e-4);
        T.step(); o.starts_at_95 = s.level === 95 && s.n === 20 && T.near(s.tc, 2.0930, 2e-4) && s.cover === count(SEED0, 20, 0.95) && s.cover >= 88 && s.all === K && s.allCover === s.cover;
        let tot = 0; for (let seed = 1; seed <= 300; seed++) tot += count(seed, 8, 0.95); o.long_run_is_95_in_100 = T.near(tot / 30000, 0.95, 0.006);
        tot = 0; for (let seed = 1; seed <= 200; seed++) tot += count(seed, 20, 0.8); o.long_run_at_80 = T.near(tot / 20000, 0.8, 0.012);
        const at95 = s.cover, half95 = s.half; T.dragTo(hl, new V3(5, -2, 1)); T.step(); const at99 = s.cover, half99 = s.half;
        T.dragTo(hl, new V3(-5, -2.4, 0)); T.step(); o.level_sets_the_count = s.level === 50 && at99 >= at95 && at95 > s.cover && s.cover === count(SEED0, 20, 0.5) && s.cover > 35 && s.cover < 65 && half99 > half95 && half95 > s.half && T.near(hl.p.y, -2.4) && T.near(hl.p.z, 0);
        T.dragTo(hl, rail.at(tOf(95))); T.step(); T.press(0); T.press(0); o.batches_add_up = s.seed === SEED0 + 2 && s.all === 3 * K && s.allCover === count(SEED0, 20, 0.95) + count(SEED0 + 1, 20, 0.95) + count(SEED0 + 2, 20, 0.95);
        T.press(1); o.bigger_sample_shorter_sticks = s.n === 60 && T.near(s.tc, 2.0010, 2e-4) && s.half < half95 && s.all === K && s.cover === count(SEED0 + 2, 60, 0.95);
        return o;
      },
    };
  },
};
