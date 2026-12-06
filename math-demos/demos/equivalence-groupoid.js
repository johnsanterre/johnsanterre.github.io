// An equivalence relation seen as a groupoid. Eight dots stand in three strips, and two dots are related when they
// stand in the same strip. Related dots get exactly one arrow each way and unrelated dots get none; the identity,
// the inverse and the composite of arrows are then the three laws: reflexive, symmetric and transitive.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 8, CUT = 0.67, LOW = 0.15, KC = [C.blue, C.green, C.pink];
const START = [[-1.5, -0.6, 0.6], [-1.1, 0.7, 1.3], [-1.6, 0.9, 0.5], [-0.2, -0.5, 1.4], [0.3, 0.6, 0.6], [0.1, -1.0, 0.5], [1.3, 0.2, 1.3], [1.5, -0.7, 0.6]];
export const strip = x => (x < -CUT ? 0 : x < CUT ? 1 : 2);
// Every arrow of the groupoid: one ordered pair [i, j] for each two dots of the same class (i = j is the identity at i).
export const arrowsOf = cls => { const out = []; cls.forEach((a, i) => cls.forEach((b, j) => { if (a === b) out.push([i, j]); })); return out; };
export default {
  id: 'equivalence-groupoid', group: 'Groupoids', title: 'Equivalence as a groupoid', blurb: 'Dots in classes, with one arrow between related dots.',
  create(k) {
    const s = { cls: [], sizes: [0, 0, 0], classes: 0, arrows: 0, out: 0, sel: 0, list: [] }, v = new V3(), w = new V3(), d = new V3(); let seen = '';
    [[-2, -CUT], [-CUT, CUT], [CUT, 2]].forEach(([a, b], i) => k.quad(KC[i], 0.13).set(new V3(a, -2, 0), new V3(b, -2, 0), new V3(b, 2, 0), new V3(a, 2, 0)));
    for (const x of [-CUT, CUT]) k.quad(0xffffff, 0.05).set(new V3(x, -2, 0), new V3(x, 2, 0), new V3(x, 2, 2), new V3(x, -2, 2));
    const box = p => { p.x = Math.max(-2, Math.min(2, p.x)); p.y = Math.max(-2, Math.min(2, p.y)); p.z = Math.max(LOW, Math.min(2, p.z)); return p; };
    const hs = START.map(p => k.handle(new V3(...p), C.white, { radius: 0.13, constrain: box })), cores = hs.map(() => k.ball(C.white, 0.07));
    const rings = hs.map(() => k.add(new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.014, 6, 28), new THREE.MeshBasicMaterial({ color: 0xffffff }))));   // the identity arrow at each dot
    const links = k.dyn(N * (N - 1), 0xffffff, 0.45), out = hs.slice(1).map(() => k.arrow(C.yellow, { shaft: 0.022, head: 0.2, headR: 0.07 }));
    return {
      hint: 'Grab any dot and carry it into another strip. The yellow arrows leave the dot you held last.',
      buttons: [],
      s, hs,
      update() {
        hs.forEach((h, i) => { s.cls[i] = strip(h.p.x); if (h.held) s.sel = i; }); const key = s.cls.join('') + s.sel;
        if (key !== seen) { seen = key; s.list = arrowsOf(s.cls); s.arrows = s.list.length; s.sizes = [0, 1, 2].map(c => s.cls.filter(a => a === c).length); s.classes = s.sizes.filter(n => n).length; s.out = s.sizes[s.cls[s.sel]]; k.dirty(); }
        let n = 0, m = 0; const from = hs[s.sel].p;
        hs.forEach((h, i) => { const col = KC[s.cls[i]]; h.mat.color.setHex(col); cores[i].material.color.setHex(col); cores[i].position.copy(h.p); rings[i].position.copy(h.p); rings[i].material.color.setHex(i === s.sel ? C.yellow : 0xffffff);
          for (let j = i + 1; j < N; j++) if (s.cls[i] === s.cls[j]) { links.put(n++, h.p); links.put(n++, hs[j].p); }
          if (i !== s.sel) { const on = s.cls[i] === s.cls[s.sel], ar = out[m++]; ar.visible = on; d.copy(h.p).sub(from); const len = d.length() || 1; d.divideScalar(len); ar.set(v.copy(from).addScaledVector(d, Math.min(0.1, len / 3)), w.copy(h.p).addScaledVector(d, -Math.min(0.1, len / 3))); } });
        links.flush(n);
      },
      draw(x) {
        const row = (label, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); }, sum = (f, y) => { let X = 470, first = true; x.font = '38px ' + SERIF;
          s.sizes.forEach((n, c) => { if (!n) return; if (!first) { x.fillStyle = '#e8eaee'; x.fillText('+', X, y); X += 38; } first = false; x.fillStyle = css(KC[c]); x.fillText(String(f(n)), X, y); X += x.measureText(String(f(n))).width + 14; }); return X; };
        row('Dots (the objects)', 150); x.fillText(String(N), 470, 150); row('Classes', 204); sum(n => n, 204); row('Arrows', 258); const X = sum(n => n * n, 258); x.fillStyle = '#e8eaee'; x.fillText('= ' + s.arrows, X + 4, 258);
        row('Arrows out of the ringed dot', 312, css(C.yellow)); x.fillText(String(s.out), 560, 312);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Two dots are related when they stand in the same strip.', 'Related dots get exactly one arrow each way, and', 'unrelated dots get none. The three laws become:', 'reflexive, the identity arrow (the ring round a dot);', 'symmetric, the inverse; transitive, the composite.', 'A groupoid with at most one arrow from any object', 'to any other is exactly an equivalence relation.'].forEach((l, i) => x.fillText(l, 44, 372 + 37 * i));
      },
      reset() { START.forEach((p, i) => hs[i].p.set(...p)); s.sel = 0; k.dirty(); },
      test(T) {
        const o = {}, R = () => hs.map(a => hs.map(b => (a.p.x < -CUT) === (b.p.x < -CUT) && (a.p.x < CUT) === (b.p.x < CUT))), count = r => r.flat().filter(Boolean).length;
        // the three laws of an equivalence relation, tried on every dot, pair and triple
        const laws = r => { let ok = true; for (let i = 0; i < N; i++) { if (!r[i][i]) ok = false; for (let j = 0; j < N; j++) { if (r[i][j] !== r[j][i]) ok = false; for (let m = 0; m < N; m++) if (r[i][j] && r[j][m] && !r[i][m]) ok = false; } } return ok; };
        // the groupoid: one arrow at most for each ordered pair, there exactly when the dots are related, with identities, inverses and composites
        const groupoid = () => { const r = R(), has = (i, j) => s.list.filter(a => a[0] === i && a[1] === j).length; let ok = true;
          for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { if (has(i, j) !== (r[i][j] ? 1 : 0)) ok = false; if (has(i, j)) { if (!has(j, i) || !has(i, i) || !has(j, j)) ok = false; for (let m = 0; m < N; m++) if (has(j, m) && !has(i, m)) ok = false; } } return ok; };
        T.step(); o.three_classes = s.sizes.join() === '3,3,2' && s.classes === 3 && s.arrows === 22 && s.arrows === count(R()) && s.out === 3 && laws(R()) && groupoid();
        T.dragTo(hs[0], new V3(1.2, 0, 1)); T.step(); o.a_dot_changes_class = s.sizes.join() === '2,3,3' && s.arrows === count(R()) && s.arrows === 4 + 9 + 9 && s.sel === 0 && s.out === 3 && laws(R()) && groupoid();
        T.dragTo(hs[6], new V3(-1, 1, 1)); T.step(); o.arrows_follow_the_dot = s.sel === 6 && s.sizes.join() === '3,3,2' && s.out === 3 && out.filter(a => a.visible).length === 2 && groupoid();
        hs.forEach(h => T.dragTo(h, new V3(0, h.p.y, h.p.z))); T.step(); o.one_class_has_every_arrow = s.sizes.join() === '0,8,0' && s.classes === 1 && s.arrows === N * N && s.arrows === count(R()) && groupoid();
        T.dragTo(hs[3], new V3(-5, 9, -3)); T.step(); o.kept_in_the_box = hs[3].p.x === -2 && hs[3].p.y === 2 && hs[3].p.z === LOW && s.sizes.join() === '1,7,0' && s.arrows === 50 && s.out === 1 && groupoid();
        o.strip_edges = strip(-CUT) === 1 && strip(CUT) === 2 && strip(-CUT - 1e-9) === 0 && arrowsOf([0, 0, 1]).length === 5;
        return o;
      },
    };
  },
};
