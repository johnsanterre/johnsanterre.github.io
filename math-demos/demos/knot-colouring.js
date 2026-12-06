// Colouring a knot: the drawing of a knot falls into arcs, each running from one under-pass to the next. Colour the
// arcs with three colours so that at every crossing the three arcs that meet are all alike or all different. The
// trefoil can be coloured this way with more than one colour and the plain loop cannot, so they are different knots.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, M = 480, SC = 0.52, DEPTH = 0.3, GAP = 0.075, INK = [C.blue, C.yellow, C.pink], INKNAME = ['blue', 'yellow', 'pink'];
// The drawing of a closed curve t -> [x, y, height]: where its shadow crosses itself, which strand is on top, the
// arcs between under-passes, and for each crossing its over arc and the two arcs that end under it.
export function diagram(curve) {
  const P = [], X = []; for (let i = 0; i < M; i++) P.push(curve(TWO * i / M));
  for (let i = 0; i < M; i++) for (let j = i + 2; j < M; j++) {
    if (i === 0 && j === M - 1) continue; const a = P[i], b = P[i + 1], c = P[j], d = P[(j + 1) % M], rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx; if (Math.abs(den) < 1e-12) continue;
    const u = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, w = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den; if (u < 0 || u >= 1 || w < 0 || w >= 1) continue;
    const ti = (i + u) / M * TWO, tj = (j + w) / M * TWO, top = a[2] + u * (b[2] - a[2]) > c[2] + w * (d[2] - c[2]); X.push({ x: a[0] + u * rx, y: a[1] + u * ry, tOver: top ? ti : tj, tUnder: top ? tj : ti });
  }
  const cuts = X.map(c => c.tUnder).sort((p, q) => p - q), n = cuts.length, arcOf = t => { let k = n - 1; for (let i = 0; i < n; i++) if (t >= cuts[i]) k = i; return k; };
  for (const c of X) { c.out = cuts.indexOf(c.tUnder); c.in = (c.out + n - 1) % n; c.over = arcOf(c.tOver); }
  return { n, cuts, crossings: X };
}
// The rule at one crossing. With the colours numbered 0, 1, 2 it says that the three numbers add up to a multiple of 3.
export const obeys = (c, col) => (col[c.over] + col[c.in] + col[c.out]) % 3 === 0;
// Every way of colouring the arcs is tried: how many obey the rule everywhere, and how many of those use more than one colour.
export function colourings(d) {
  let all = 0, proper = 0; for (let m = 0; m < 3 ** d.n; m++) { const col = []; for (let i = 0, v = m; i < d.n; i++, v = Math.floor(v / 3)) col.push(v % 3); if (d.crossings.every(c => obeys(c, col))) { all++; if (new Set(col).size > 1) proper++; } }
  return { all, proper };
}
const trefoil = t => [Math.sin(t) + 2 * Math.sin(2 * t), Math.cos(t) - 2 * Math.cos(2 * t), -Math.sin(3 * t)], X0 = diagram(trefoil).crossings[0], near = (t, u) => Math.abs(((t - u + Math.PI) % TWO + TWO) % TWO - Math.PI);
export const KNOTS = [
  { name: 'Trefoil knot', short: 'Trefoil knot', last: n => 'The plain loop has none; the trefoil has ' + n + ', so it is knotted.', start: [0, 1, 1], curve: trefoil },
  // the same shadow with the heights swapped at one crossing, which lets the string fall open into a plain loop
  { name: 'Plain loop in disguise', short: 'Disguised loop', last: () => 'One crossing of the trefoil is switched, and none is left.', start: [0, 1, 2], curve: t => { const p = trefoil(t), w = Math.exp(-((near(t, X0.tOver) / 0.22) ** 2)) + Math.exp(-((near(t, X0.tUnder) / 0.22) ** 2)); p[2] *= 1 - 2 * Math.min(1, w); return p; } },
  { name: 'Figure-eight knot', short: 'Figure eight', last: () => 'A true knot with none: the test proves, never disproves.', start: [0, 1, 2, 0], curve: t => [(2 + Math.cos(2 * t)) * Math.cos(3 * t), (2 + Math.cos(2 * t)) * Math.sin(3 * t), Math.sin(4 * t)] },
];
export default {
  id: 'knot-colouring', group: 'Topology', title: 'Colouring a knot', blurb: 'Three colours tell a trefoil from a plain loop.',
  create(k) {
    const s = { knot: 0, col: [], ok: 0, used: 0, proper: false, exist: 0, all: 0, built: -1 }, home = [0, 1, 2, 3].map(() => new V3()); let d = null, zc = 0;
    const at = (t, out) => { const p = KNOTS[s.knot].curve(t); return out.set(SC * p[0], -DEPTH * p[2], SC * p[1] - zc); };      // the viewer looks along y, so the higher strand is the nearer one
    const tubes = [0, 1, 2, 3].map(() => k.add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ color: C.blue }))));
    const halos = [0, 1, 2, 3].map(() => k.add(new THREE.Mesh(new THREE.CircleGeometry(0.24, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: C.green, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }))));
    const hs = [0, 1, 2, 3].map(i => k.handle(new V3(0, 0, 1e4), C.white, { radius: 0.14, onRelease: () => { if (i < d.n) { s.col[i] = (s.col[i] + 1) % 3; k.dirty(); } } }));
    function load(n) {
      s.knot = n; s.built = n; zc = 0; d = diagram(KNOTS[n].curve); s.col = KNOTS[n].start.slice(); const c = colourings(d); s.exist = c.proper; s.all = c.all;
      let lo = 9, hi = -9; for (let i = 0; i < M; i++) { const y = KNOTS[n].curve(TWO * i / M)[1]; lo = Math.min(lo, y); hi = Math.max(hi, y); } zc = SC * (lo + hi) / 2 - 0.1;
      tubes.forEach((m, i) => { m.visible = i < d.n; if (i >= d.n) return; const t0 = d.cuts[i] + GAP, t1 = (i + 1 < d.n ? d.cuts[i + 1] : d.cuts[0] + TWO) - GAP, pts = []; for (let j = 0; j <= 60; j++) pts.push(at(t0 + (t1 - t0) * j / 60, new V3()));
        m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.05, 8, false); at((t0 + t1) / 2, home[i]); });
      halos.forEach((m, i) => { m.visible = i < d.n; if (i < d.n) m.position.set(SC * d.crossings[i].x, 0.45, SC * d.crossings[i].y - zc); }); k.dirty();
    }
    load(0);
    return {
      hint: 'Take hold of the ball on an arc and let go to change its colour. Green discs are crossings that obey the rule.',
      buttons: [{ label: () => KNOTS[(s.knot + 1) % KNOTS.length].short, act: () => load((s.knot + 1) % KNOTS.length) }],
      s, hs, get d() { return d; },
      update() {
        if (s.built !== s.knot) load(s.knot);
        hs.forEach((h, i) => { h.mesh.visible = i < d.n; if (i >= d.n) h.p.set(0, 0, 1e4); else { if (!h.held) h.p.copy(home[i]); h.mat.color.setHex(INK[s.col[i]]); tubes[i].material.color.setHex(INK[s.col[i]]); } });
        s.ok = 0; d.crossings.forEach((c, i) => { const good = obeys(c, s.col); if (good) s.ok++; halos[i].material.color.setHex(good ? C.green : C.red); });
        s.used = new Set(s.col).size; s.proper = s.ok === d.n && s.used > 1;
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 540, y); };
        x.font = '34px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText(KNOTS[s.knot].name + ': ' + d.n + ' arcs, ' + d.n + ' crossings', 44, 140);
        row('Crossings that obey the rule', s.ok + ' of ' + d.n, 204, css(s.ok === d.n ? C.green : C.red)); row('Colours in use', String(s.used), 256); row('Good colourings that exist', s.exist + ' of ' + 3 ** d.n, 308);
        x.font = '32px ' + SANS; x.fillStyle = s.proper ? css(C.green) : '#e8eaee'; x.fillText(s.proper ? 'Every crossing obeys: a good colouring.' : s.used === 1 ? 'One colour always obeys, and tells nothing.' : 'A red crossing breaks the rule.', 44, 372);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Rule: the three arcs that meet at a crossing are all one', 'colour or all different. A good colouring obeys it and', 'uses more than one colour. Moving the string about', 'never changes how many good colourings there are.', KNOTS[s.knot].last(s.exist)].forEach((l, i) => x.fillText(l, 44, 430 + 38 * i));
      },
      reset() { load(0); },
      test(T) {
        const o = {}, tap = i => { T.dragTo(hs[i], hs[i].p.clone().add(new V3(0.1, -0.2, 0.1))); T.step(); }, set = col => col.forEach((c, i) => { while (s.col[i] !== c) tap(i); });
        // second opinion: the knot's determinant, from the table "twice the over arc minus the two under arcs" with one row and column struck out
        const det = dg => { const n = dg.n - 1, A = []; for (let i = 0; i < n; i++) { A.push(new Array(n).fill(0)); const c = dg.crossings[i]; for (const [a, v] of [[c.over, 2], [c.in, -1], [c.out, -1]]) if (a < n) A[i][a] += v; }
          let dt = 1; for (let c = 0; c < n; c++) { let p = c; for (let r = c; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; if (Math.abs(A[p][c]) < 1e-9) return 0; if (p !== c) { [A[p], A[c]] = [A[c], A[p]]; dt = -dt; } dt *= A[c][c]; for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; for (let q = c; q < n; q++) A[r][q] -= f * A[c][q]; } }
          return Math.round(Math.abs(dt)); };
        const D = KNOTS.map(kn => diagram(kn.curve)), dets = D.map(det), counts = D.map(colourings);
        o.arcs_and_crossings = D.map(e => e.n).join() === '3,3,4' && D.every(e => e.crossings.length === e.n); o.determinants_3_1_5 = dets.join() === '3,1,5';
        o.count_matches_determinant = counts.every((c, i) => c.all === (dets[i] % 3 ? 3 : 9) && c.proper === c.all - 3) && counts[0].proper === 6;
        o.trefoil_crossings_meet_all_three_arcs = D[0].crossings.every(c => new Set([c.over, c.in, c.out]).size === 3); const e8 = D[2].crossings.flatMap(c => [[c.tOver, 1], [c.tUnder, 0]]).sort((p, q) => p[0] - q[0]);
        o.figure_eight_alternates = e8.every((e, i) => e[1] !== e8[(i + 1) % e8.length][1]);
        T.step(); o.start_is_broken = s.knot === 0 && s.ok < 3 && !s.proper && s.exist === 6; tap(2); o.one_tap_colours_it = s.col.join() === '0,1,2' && s.ok === 3 && s.proper && hs[2].p.distanceTo(home[2]) < 1e-9;
        set([1, 1, 1]); o.one_colour_is_not_good = s.ok === 3 && s.used === 1 && !s.proper;
        T.press(0); let any = false; for (let m = 0; m < 27; m++) { set([m % 3, Math.floor(m / 3) % 3, Math.floor(m / 9)]); if (s.proper) any = true; } o.plain_loop_has_none = s.knot === 1 && !any && s.exist === 0;
        T.press(0); o.figure_eight_has_none = s.knot === 2 && d.n === 4 && s.exist === 0 && s.all === 3 && hs[3].mesh.visible;
        return o;
      },
    };
  },
};
