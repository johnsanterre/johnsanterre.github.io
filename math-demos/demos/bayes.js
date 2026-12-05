// Bayes classifier: each class is a bell-shaped density on the floor. A point is called red where red's density
// times red's prior is larger. With unequal spreads the boundary between the classes is a curve.
import { THREE, C, css, fmt, clampBox, contour, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, SR = 0.55, SB = 0.95, PRIORS = [0.5, 0.8, 0.2], HZ = 2.2;
export const dens = (x, y, m, sd) => Math.exp(-((x - m.x) ** 2 + (y - m.y) ** 2) / (2 * sd * sd)) / (2 * Math.PI * sd * sd);
export function posterior(x, y, mr, mb, pr) { const a = pr * dens(x, y, mr, SR), b = (1 - pr) * dens(x, y, mb, SB); return a + b > 0 ? a / (a + b) : 0.5; }
export default {
  id: 'bayes', group: 'ML: data and probability', title: 'Bayes classifier', blurb: 'Two bell-shaped classes and where they tie.',
  create(k) {
    k.refGrid(2);
    const s = { pi: 0, post: 0.5, dr: 0, db: 0 }, flat = v => { clampBox(v, 1.9); v.z = 0; return v; };
    const q = k.handle(new V3(0.3, 0.9, 0), C.yellow, { radius: 0.12, constrain: flat });
    const mr = k.handle(new V3(-0.8, -0.3, 0), C.red, { radius: 0.13, constrain: flat }), mb = k.handle(new V3(0.8, 0.3, 0), C.blue, { radius: 0.13, constrain: flat });
    const red = k.liveSurface({ n: 40, opacity: 0.5 }), blue = k.liveSurface({ n: 40, opacity: 0.5 }), cr = new THREE.Color(C.red), cb = new THREE.Color(C.blue);
    const edge = k.dyn(4000, C.yellow, 0.95), stem = k.dyn(2, 0xffffff, 0.8), key = { a: '', };
    return {
      hint: 'Move the red or blue ball to move a class. Move the yellow ball to ask about a point.',
      buttons: [{ label: () => 'Red prior ' + PRIORS[(s.pi + 1) % PRIORS.length], act: () => { s.pi = (s.pi + 1) % PRIORS.length; } }],
      s, q, mr, mb,
      update() {
        const pr = PRIORS[s.pi], K = [mr.p.x, mr.p.y, mb.p.x, mb.p.y, pr].map(v => v.toFixed(3)).join();
        if (K !== key.a) {
          key.a = K; const sc = HZ * 2 * Math.PI * SR * SR;   // red's peak at prior 1 would reach HZ
          red.set((x, y) => sc * pr * dens(x, y, mr.p, SR), (x, y, z, c) => c.copy(cr).multiplyScalar(0.55 + 0.45 * Math.min(1, z / HZ)));
          blue.set((x, y) => sc * (1 - pr) * dens(x, y, mb.p, SB), (x, y, z, c) => c.copy(cb).multiplyScalar(0.55 + 0.45 * Math.min(1, z / HZ)));
          const seg = contour((x, y) => Math.log(pr * dens(x, y, mr.p, SR) + 1e-300) - Math.log((1 - pr) * dens(x, y, mb.p, SB) + 1e-300), 2, 70);
          for (let i = 0; i < seg.length / 2 && i < 4000; i++) edge.put(i, new V3(seg[2 * i], seg[2 * i + 1], 0.012)); edge.flush(Math.min(4000, seg.length / 2));
        }
        s.post = posterior(q.p.x, q.p.y, mr.p, mb.p, pr); s.dr = dens(q.p.x, q.p.y, mr.p, SR); s.db = dens(q.p.x, q.p.y, mb.p, SB);
        stem.put(0, q.p); stem.put(1, new V3(q.p.x, q.p.y, 2.4)); stem.flush(2); k.dirty();
      },
      draw(x) {
        const pr = PRIORS[s.pi], row = (label, text, y, col) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 520, y); };
        row('Red density at the point', fmt(s.dr, 3), 140, css(C.red)); row('Blue density at the point', fmt(s.db, 3), 192, css(C.blue)); row('Prior for red', String(pr), 244, '#e8eaee');
        x.font = '48px ' + SERIF; x.fillStyle = s.post > 0.5 ? css(C.red) : css(C.blue); x.fillText('P(red | point) = ' + fmt(s.post, 3), 44, 324);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Bayes’ rule: red’s density times its prior, divided by', 'the sum of that for both classes. Blue is spread wider,', 'so far from both centres blue always wins, and the', 'tie line closes round red as a curve.'].forEach((l, i) => x.fillText(l, 44, 400 + 38 * i));
      },
      reset() { s.pi = 0; q.p.set(0.3, 0.9, 0); mr.p.set(-0.8, -0.3, 0); mb.p.set(0.8, 0.3, 0); key.a = ''; k.dirty(); },
      test(T) {
        const o = {}; T.dragTo(q, mr.p.clone()); T.step(); o.at_red_centre = s.post > 0.9 && T.near(s.dr, 1 / (2 * Math.PI * SR * SR));
        T.dragTo(q, new V3(-1.9, 1.9, 0)); T.step(); o.far_is_blue = s.post < 0.1;
        const p = posterior(0, 0, { x: -1, y: 0 }, { x: 1, y: 0 }, 0.5), a = Math.exp(-1 / (2 * SR * SR)) / (SR * SR), b = Math.exp(-1 / (2 * SB * SB)) / (SB * SB); o.formula = T.near(p, a / (a + b), 1e-9);
        T.press(0); T.step(); o.prior_raises = PRIORS[s.pi] === 0.8 && posterior(q.p.x, q.p.y, mr.p, mb.p, 0.8) > posterior(q.p.x, q.p.y, mr.p, mb.p, 0.5) && T.near(s.post, posterior(q.p.x, q.p.y, mr.p, mb.p, 0.8));
        o.curve_drawn = edge.obj.geometry.drawRange.count > 20;
        return o;
      },
    };
  },
};
