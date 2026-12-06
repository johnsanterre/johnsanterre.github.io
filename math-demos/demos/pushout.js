// The pushout: two shapes X and Y glued along a shared piece S, a single edge that the viewer slides along each of
// them. A map out of the glued shape is the same thing as a map out of X and a map out of Y that agree on S. Here
// the two maps are heights, so the glued shape gets one height at every point exactly when the heights agree on S.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, HX = [0, 1, 2, 1, 0], HY = [2, 1, 0, 1], NX = HX.length, NY = HY.length, DX = 0.62, Z0 = 0.1, DZ = 0.42, YP = -0.5, DS = 0.42, DH = 0.33, YB = 1, ZB = 1.2, XC = -1, YC = 1.15, ZR = ZB - 0.3;
// The glued set: the points of X (numbered 0 to nx - 1) and of Y (after them), with i(s) and j(s) merged for each s of S.
export function pushout(nx, ny, i, j) {
  const cls = Array.from({ length: nx + ny }, (_, n) => n), find = n => (cls[n] === n ? n : (cls[n] = find(cls[n])));
  i.forEach((xi, t) => { cls[find(nx + j[t])] = find(xi); }); const names = [...new Set(cls.map((_, n) => find(n)))];
  return { of: cls.map((_, n) => names.indexOf(find(n))), n: names.length };
}
// The one map out of the glued set that restricts to h on X and to k on Y, or null when h and k disagree on S.
export function mediator(h, k, po) { const m = new Array(po.n).fill(null); let ok = true; h.concat(k).forEach((val, n) => { const c = po.of[n]; if (m[c] !== null && m[c] !== val) ok = false; m[c] = val; }); return ok ? m : null; }
export default {
  id: 'pushout', group: 'Category theory', title: 'Pushout of two shapes', blurb: 'Glue two shapes along a shared piece.',
  create(k) {
    const s = { p: 2, q: 0, po: null, map: null, clash: 0 }, v = new V3(), w = new V3();
    const px = (m, out) => out.set(XC + (m - 2) * DS, YB, ZB + DH * HX[m]), py = (m, out) => out.set(YC + (m - 1.5) * DS, YB, ZB + DH * HY[m]), gx = (m, out) => out.set((m - 2) * DX, YP, Z0 + DZ * HX[m]);
    // where the point m of Y sits in the glued picture: on X along the shared edge, and branching toward the viewer beyond it
    const glued = (m, out) => { const e = m <= s.q ? s.p : s.p + 1, d = m < s.q ? s.q - m : m > s.q + 1 ? m - s.q - 1 : 0; return out.set((e - 2) * DX + (m < s.q ? -0.32 : 0.32) * d, YP - 0.45 * d, Z0 + DZ * HY[m]); };
    const line = (n, f) => { const a = []; for (let m = 0; m < n; m++) { f(m, v); a.push(v.x, v.y, v.z); if (m > 0 && m < n - 1) a.push(v.x, v.y, v.z); } return a; };
    k.add(k.segs(line(NX, px), C.blue)); k.add(k.segs(line(NX, gx), C.blue)); k.add(k.segs(line(NY, py), C.green));
    for (let m = 0; m < NX; m++) { k.ball(C.blue, 0.06).position.copy(px(m, v)); k.ball(C.blue, 0.07).position.copy(gx(m, v)); } for (let m = 0; m < NY; m++) k.ball(C.green, 0.06).position.copy(py(m, v));
    const lev = []; [0, 1, 2].forEach(c => { lev.push(-1.6, YP, Z0 + DZ * c, 1.6, YP, Z0 + DZ * c); k.label(String(c), '#9aa3b2', { size: 0.5, upright: true }).position.set(-1.8, YP, Z0 + DZ * c); }); k.add(k.segs(lev, 0x9aa3b2, 0.25));
    k.label('X', css(C.blue), { size: 0.9 }).position.set(XC, YB, ZB + 2 * DH + 0.3); k.label('Y', css(C.green), { size: 0.9 }).position.set(YC, YB, ZB + 2 * DH + 0.3); k.label('X and Y glued', '#e8eaee', { size: 0.6, wide: 3, upright: true }).position.set(-1.5, YP, Z0 - 0.35); k.label('height', '#9aa3b2', { size: 0.5, wide: 2, upright: true }).position.set(-1.8, YP, Z0 + DZ * 2 + 0.3);
    const rp = k.rail(new V3(XC - 1.5 * DS, YB, ZR), new V3(XC + 1.5 * DS, YB, ZR)), rq = k.rail(new V3(YC - DS, YB, ZR), new V3(YC + DS, YB, ZR));
    const hp = k.handle(rp.at(2 / 3), C.yellow, { radius: 0.11, constrain: rp.constrain, onRelease: h => h.p.copy(rp.at(Math.round(rp.t(h.p) * 3) / 3)) }), hq = k.handle(rq.at(0), C.yellow, { radius: 0.11, constrain: rq.constrain, onRelease: h => h.p.copy(rq.at(Math.round(rq.t(h.p) * 2) / 2)) });
    const sh = k.dyn(12, C.yellow, 1), gy = k.dyn(6, C.green, 1), bad = k.dyn(4, C.red, 1), yb = Array.from({ length: NY }, () => k.ball(C.green, 0.07)), merged = [k.ball(C.yellow, 0.1), k.ball(C.yellow, 0.1)], marks = Array.from({ length: 4 }, () => k.ball(C.yellow, 0.075));
    return {
      hint: 'Slide the two yellow balls. Each one moves the shared edge along its shape, and the glued shape follows.',
      buttons: [],
      s, hp, hq, rp, rq,
      update() {
        const p = Math.round(rp.t(hp.p) * 3), q = Math.round(rq.t(hq.p) * 2); if (p !== s.p || q !== s.q || !s.po) { s.p = p; s.q = q; s.po = pushout(NX, NY, [p, p + 1], [q, q + 1]); s.map = mediator(HX, HY, s.po); s.clash = [0, 1].filter(e => HX[p + e] !== HY[q + e]).length; k.dirty(); }
        // the shared edge marked on X and on Y, each joined to its handle
        [0, 1].forEach(e => { px(p + e, marks[e].position); py(q + e, marks[2 + e].position); sh.put(4 + 2 * e, hp.p); sh.put(5 + 2 * e, marks[e].position); sh.put(8 + 2 * e, hq.p); sh.put(9 + 2 * e, marks[2 + e].position); });
        sh.put(0, marks[0].position); sh.put(1, marks[1].position); sh.put(2, marks[2].position); sh.put(3, marks[3].position); sh.flush();
        let n = 0, b = 0; for (let m = 0; m < NY; m++) { glued(m, yb[m].position); if (m > 0) { gy.put(n++, glued(m - 1, v)); gy.put(n++, yb[m].position); } } gy.flush(n);
        [0, 1].forEach(e => { const same = HX[p + e] === HY[q + e]; gx(p + e, merged[e].position); merged[e].visible = same; yb[q + e].visible = !same; if (!same) { bad.put(b++, merged[e].position); bad.put(b++, yb[q + e].position); } }); bad.flush(b);
        yb.forEach((m, i) => { if (i < q || i > q + 1) m.visible = true; });
      },
      draw(x) {
        const hs = (H, a) => H[a] + ', ' + H[a + 1], ok = !!s.map; let X = 44; const seg = (t, col, y) => { x.fillStyle = col; x.fillText(t, X, y); X += x.measureText(t).width; };
        x.font = '38px ' + SERIF; seg('Points:  ', '#e8eaee', 150); seg(String(NX), css(C.blue), 150); seg('  +  ', '#e8eaee', 150); seg(String(NY), css(C.green), 150); seg('  −  ', '#e8eaee', 150); seg(String(NX + NY - s.po.n), css(C.yellow), 150); seg('  =  ' + s.po.n + ' when glued', '#e8eaee', 150);
        x.font = '30px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText('Heights on the shared edge:', 44, 214);
        x.font = '38px ' + SERIF; x.fillStyle = css(C.blue); x.fillText('as part of X:   ' + hs(HX, s.p), 44, 268); x.fillStyle = css(C.green); x.fillText('as part of Y:   ' + hs(HY, s.q), 44, 322);
        x.font = '30px ' + SANS; x.fillStyle = ok ? css(C.green) : css(C.red); x.fillText(ok ? 'They agree: one height rule fits the glued shape.' : 'They disagree at ' + s.clash + (s.clash === 1 ? ' point' : ' points') + ': no height rule fits.', 44, 384);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (ok ? ['Gluing merges each point of the shared edge on X with', 'its partner on Y. Every glued point comes from X or', 'from Y, so its height is forced, and where both reach', 'it they give the same height: exactly one map out.']
          : ['A point of the shared edge would need two heights at', 'once: the red line. A map out of the glued shape is a', 'map out of X and a map out of Y that agree on the', 'shared piece, and these two do not agree.']).forEach((l, i) => x.fillText(l, 44, 444 + 38 * i));
      },
      reset() { hp.p.copy(rp.at(2 / 3)); hq.p.copy(rq.at(0)); k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.start_agrees = s.p === 2 && s.q === 0 && s.po.n === 7 && s.clash === 0 && s.map !== null && merged[0].visible && merged[1].visible && T.near(merged[0].position.z, Z0 + 2 * DZ);
        // the glued set built again by brute force: merge classes until nothing changes, for all twelve placements
        const classes = (p, q) => { let c = Array.from({ length: NX + NY }, (_, n) => [n]); [[p, NX + q], [p + 1, NX + q + 1]].forEach(([a, b]) => { const A = c.find(t => t.includes(a)), B = c.find(t => t.includes(b)); if (A !== B) c = c.filter(t => t !== A && t !== B).concat([A.concat(B)]); }); return c; };
        let seven = true, fit = []; for (let p = 0; p < 4; p++) for (let q = 0; q < 3; q++) { const po = pushout(NX, NY, [p, p + 1], [q, q + 1]), c = classes(p, q); if (po.n !== 7 || c.length !== 7 || !c.every(t => t.every(a => po.of[a] === po.of[t[0]]))) seven = false; const m = mediator(HX, HY, po); if (m) fit.push(p + '' + q); if (!!m !== (HX[p] === HY[q] && HX[p + 1] === HY[q + 1])) seven = false; }
        o.always_seven_points = seven; o.three_placements_agree = fit.join() === '02,20,31';
        // every pair of maps into a two-point set, for two placements: the maps out of the glued set that restrict to both, counted by trying all 128
        const universal = (p, q) => { const po = pushout(NX, NY, [p, p + 1], [q, q + 1]); for (let a = 0; a < 32; a++) for (let b = 0; b < 16; b++) { const h = HX.map((_, n) => (a >> n) & 1), g = HY.map((_, n) => (b >> n) & 1), want = h[p] === g[q] && h[p + 1] === g[q + 1] ? 1 : 0; let n = 0;
          for (let c = 0; c < 128; c++) if (h.every((t, m) => ((c >> po.of[m]) & 1) === t) && g.every((t, m) => ((c >> po.of[NX + m]) & 1) === t)) n++; const md = mediator(h, g, po); if (n !== want || !!md !== !!want) return false; } return true; };
        o.exactly_one_map_out = universal(2, 0) && universal(1, 2);
        o.the_map_restricts_to_both = HX.every((t, m) => s.map[s.po.of[m]] === t) && HY.every((t, m) => s.map[s.po.of[NX + m]] === t);
        T.dragTo(hq, rq.at(0.55)); T.step(); o.slid_and_torn = s.q === 1 && T.near(hq.p.x, YC) && s.map === null && s.clash === 2 && !merged[0].visible && yb[1].visible && s.po.n === 7;
        T.dragTo(hp, new V3(9, 0, 3)); T.step(); o.mended_at_the_end = s.p === 3 && T.near(hp.p.x, XC + 1.5 * DS) && T.near(hp.p.z, ZR) && s.map !== null && s.clash === 0 && T.near(yb[0].position.y, YP - 0.45) && T.near(yb[3].position.y, YP - 0.45);
        T.dragTo(hp, rp.at(0)); T.dragTo(hq, rq.at(1)); T.step(); o.other_end = s.p === 0 && s.q === 2 && s.map !== null && T.near(yb[0].position.y, YP - 0.9) && T.near(yb[0].position.x, -2 * DX - 0.64);
        return o;
      },
    };
  },
};
