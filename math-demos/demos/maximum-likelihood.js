// Maximum likelihood: eight data points (white, on the back wall) and a bell curve the viewer shapes by carrying a ball
// over a hill. Left and right is the bell's mean, front to back is its spread, and the hill's height is how likely the
// data are under that bell. The top of the hill is the data's own mean and standard deviation (dividing by n).
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 8, R = 0.1, HILL = 1.1, LIM = 1.95, WY = 2, WZ = 1.25, WS = 0.7, NC = 96, START = [-1.3, -1.2], SG0 = 0.75, SGK = 0.225;
export const sigmaOf = y => SG0 + SGK * y;              // the depth axis: spread 0.3 at the front edge, 1.2 at the back
// Eight draws from a bell curve, rescaled so that the sample's own mean (within 0.5 of zero) and spread (0.42 to 0.75) put the top of the hill on the floor.
export function data(seed) { const r = rng(seed), g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), m = r() - 0.5, sd = 0.42 + 0.33 * r(), z = Array.from({ length: N }, g), c = mle(z); return z.map(u => Math.max(-1.9, Math.min(1.9, m + sd * (u - c.mu) / c.sg))); }
export const pdf = (x, mu, sg) => Math.exp(-((x - mu) ** 2) / (2 * sg * sg)) / (sg * Math.sqrt(2 * Math.PI));
// The log of the likelihood: the log of the product of the bell's heights at the data points.
export const logL = (X, mu, sg) => { let t = 0; for (const x of X) t += -0.5 * Math.log(2 * Math.PI * sg * sg) - (x - mu) ** 2 / (2 * sg * sg); return t; };
export function mle(X) { let m = 0, q = 0; for (const x of X) m += x / X.length; for (const x of X) q += (x - m) ** 2 / X.length; return { mu: m, sg: Math.sqrt(q) }; }
export default {
  id: 'maximum-likelihood', group: 'Statistics', title: 'Maximum likelihood', blurb: 'Climb the hill to the best-fitting bell.',
  create(k) {
    k.refGrid(2);
    const s = { seed: 2, mu: 0, sg: 1, ll: 0, best: null, top: 0, atTop: false, built: 0 }; let X = data(s.seed);
    // the hill: the likelihood per data point (its nth root) as a share of the best possible
    const height = (x, y) => HILL * Math.exp((logL(X, x, sigmaOf(y)) - s.top) / N), onHill = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = height(v.x, v.y) + R; return v; };
    const hill = k.liveSurface({ n: 40, opacity: 0.88 }), lo = new THREE.Color(0x173a5e), mid = new THREE.Color(0x3aa7c4), hi = new THREE.Color(0xf0e6a0);
    const ball = k.handle(new V3(START[0], START[1], 0), C.yellow, { radius: R, solid: true, constrain: onHill });
    const bell = k.dyn(NC + 1, C.yellow, 1, true), sticks = k.dyn(2 * N, C.pink, 1), flag = k.dyn(2, C.green, 1), dots = Array.from({ length: N }, () => k.ball(C.white, 0.055)), v = new V3();
    k.add(k.segs([-2, WY, WZ, 2, WY, WZ], 0x9aa3b2, 0.8)); k.label('mean', '#9aa3b2', { size: 0.8, wide: 1.4, px: 64, upright: true }).position.set(1.5, -2.25, 0.1); k.label('spread', '#9aa3b2', { size: 0.8, wide: 1.6, px: 64, upright: true }).position.set(-2.3, 0.9, 0.15);
    function load() {
      X = data(s.seed); s.best = mle(X); s.top = logL(X, s.best.mu, s.best.sg); s.built = s.seed;
      hill.set(height, (x, y, z, c) => { const t = z / HILL; if (t < 0.45) c.lerpColors(lo, mid, t / 0.45); else c.lerpColors(mid, hi, (t - 0.45) / 0.55); });
      X.forEach((x, i) => dots[i].position.set(x, WY, WZ)); const by = (s.best.sg - SG0) / SGK; flag.put(0, v.set(s.best.mu, by, HILL)); flag.put(1, v.set(s.best.mu, by, HILL + 0.45)); flag.flush(); onHill(ball.p);
    }
    load();
    return {
      hint: 'Carry the yellow ball over the hill: sideways moves the bell, front to back changes its width.',
      buttons: [{ label: () => 'Go to the top', act: () => { ball.p.set(s.best.mu, (s.best.sg - SG0) / SGK, 0); onHill(ball.p); } }, { label: () => 'New data', act: () => { s.seed++; } }],
      s, ball, get X() { return X; },
      update() {
        if (s.built !== s.seed) load();
        s.mu = ball.p.x; s.sg = sigmaOf(ball.p.y); s.ll = logL(X, s.mu, s.sg); s.atTop = s.top - s.ll < 0.02;
        for (let i = 0; i <= NC; i++) { const x = -2 + 4 * i / NC; bell.put(i, v.set(x, WY, WZ + WS * pdf(x, s.mu, s.sg))); } bell.flush();
        X.forEach((x, i) => { sticks.put(2 * i, v.set(x, WY, WZ)); sticks.put(2 * i + 1, v.set(x, WY, WZ + WS * pdf(x, s.mu, s.sg))); }); sticks.flush(); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        row('Your bell: mean, spread', fmt(s.mu) + ', ' + fmt(s.sg), 136, css(C.yellow)); row('The data: mean, spread', fmt(s.best.mu) + ', ' + fmt(s.best.sg), 186);
        row('Log-likelihood of your bell', fmt(s.ll), 236, css(C.pink)); row('The best any bell can do', fmt(s.top), 286, css(C.green)); row('Short of the best by', fmt(s.top - s.ll), 336);
        x.font = '28px ' + SANS; x.fillStyle = s.atTop ? css(C.green) : '#c3c9d3';
        (s.atTop ? ['You are at the top. No other bell makes these data', 'more likely, and this one has the data’s own mean', 'and the data’s own spread (dividing by n, not by', 'n − 1): the maximum likelihood estimate.']
          : ['The pink sticks are the heights of your bell above', 'the eight data points. The likelihood is their', 'product, and its log is the sum of their logs.', 'The hill shows it for every mean and spread; the', 'green flag marks the top. A bell that is too', 'narrow or too wide loses as surely as one off centre.']).forEach((l, i) => x.fillText(l, 44, 396 + 38 * i));
      },
      reset() { s.seed = 2; load(); onHill(ball.p.set(START[0], START[1], 0)); k.dirty(); },
      test(T) {
        const o = {}, byHand = (mu, sg) => Math.log(X.reduce((p, x) => p * Math.exp(-((x - mu) ** 2) / (2 * sg * sg)) / Math.sqrt(2 * Math.PI * sg * sg), 1));
        T.step(); o.log_of_the_product = T.near(s.mu, START[0]) && T.near(s.sg, SG0 + SGK * START[1]) && T.near(s.ll, byHand(s.mu, s.sg), 1e-9) && s.ll < s.top && !s.atTop && T.near(ball.p.z, height(ball.p.x, ball.p.y) + R, 1e-9);
        // the top, three ways: the data's own mean and spread, the closed form −n/2 (ln(2π s²) + 1), and a search of the whole floor
        let m = 0; for (const x of X) m += x; m /= N; let q = 0; for (const x of X) q += (x - m) * (x - m); const sn = Math.sqrt(q / N);
        let gb = -Infinity, gx = 0, gy = 0; for (let i = 0; i <= 400; i++) for (let j = 0; j <= 400; j++) { const x = -2 + i / 100, y = -2 + j / 100, l = logL(X, x, sigmaOf(y)); if (l > gb) { gb = l; gx = x; gy = y; } }
        o.top_is_the_datas_mean_and_spread = T.near(s.best.mu, m, 1e-12) && T.near(s.best.sg, sn, 1e-12) && T.near(s.top, -N / 2 * (Math.log(2 * Math.PI * sn * sn) + 1), 1e-9) && Math.abs(gx - m) <= 0.0051 && Math.abs(sigmaOf(gy) - sn) <= SGK * 0.0101 && gb <= s.top + 1e-12;
        o.divide_by_n_not_n_minus_1 = logL(X, m, sn) > logL(X, m, Math.sqrt(q / (N - 1))) && [[0.01, 0], [-0.01, 0], [0, 0.01], [0, -0.01]].every(([a, b]) => logL(X, m + a, sn + b) < s.top);
        T.press(0); o.button_goes_to_the_top = s.atTop && T.near(s.mu, m, 1e-9) && T.near(s.sg, sn, 1e-9) && T.near(s.ll, s.top, 1e-9) && T.near(ball.p.z, HILL + R, 1e-9);
        T.dragTo(ball, new V3(9, -9, 3)); T.step(); o.ball_stays_on_the_hill = T.near(ball.p.x, LIM) && T.near(ball.p.y, -LIM) && T.near(ball.p.z, height(LIM, -LIM) + R, 1e-9) && T.near(s.sg, SG0 - SGK * LIM) && s.ll < s.top;
        const old = s.top; T.press(1); const b2 = mle(data(3)); o.new_data_new_hill = s.seed === 3 && s.top !== old && T.near(s.best.mu, b2.mu, 1e-12) && T.near(s.top, -N / 2 * (Math.log(2 * Math.PI * b2.sg * b2.sg) + 1), 1e-9) && T.near(ball.p.z, height(ball.p.x, ball.p.y) + R, 1e-9);
        return o;
      },
    };
  },
};
