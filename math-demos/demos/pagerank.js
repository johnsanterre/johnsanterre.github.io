// PageRank: a crowd of surfers moves from page to page. Each surfer follows one of its page's links, chosen at
// random, and now and then jumps to any page instead. The share of the crowd on a page settles at that page's
// rank. Page A in the middle has a single link, the yellow one, and the viewer points it at another page.
import { THREE, C, css, rng, clampBox, wrapText, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NAMES = 'ABCDEF', D = 0.85, CROWD = 600, TICK = 0.5, TALL = 4, RING = 1.5, KEEP = 40;
export const LINKS = [[1], [2, 3], [0], [0, 4], [5, 0], [0, 3]];        // LINKS[i]: the pages that page i links to
// The rank: the shares that stay the same when every surfer takes one more step. Found by repeating the step.
export function pagerank(out, d = D) { const n = out.length; let r = new Array(n).fill(1 / n); for (let it = 0; it < 400; it++) { const q = new Array(n).fill((1 - d) / n); out.forEach((t, i) => t.forEach(j => { q[j] += d * r[i] / t.length; })); r = q; } return r; }
// One surfer's next page: a link of its page with chance d, otherwise any page at all. A jump is returned as n + page.
export const hop = (page, out, d, rand) => rand() < d ? out[page][Math.floor(rand() * out[page].length)] : out.length + Math.floor(rand() * out.length);
export default {
  id: 'pagerank', group: 'Graphs and counting', title: 'PageRank', blurb: 'A crowd follows links at random and settles.',
  create(k) {
    k.refGrid(2);
    const n = NAMES.length, P = [new V3()]; for (let i = 0; i < n - 1; i++) P.push(new V3(RING * Math.cos(Math.PI / 2 + i * 2 * Math.PI / 5), RING * Math.sin(Math.PI / 2 + i * 2 * Math.PI / 5), 0));
    const s = { out: LINKS.map(l => l.slice()), rank: pagerank(LINKS), share: [], gap: 0, ticks: 0, phase: 1 }, hist = []; let rand = rng(11);
    const home = t => P[t].clone().multiplyScalar(1 - 0.55 / RING).setZ(0.25), a = new V3(), b = new V3(), tip = new V3(), mat = new THREE.Matrix4(), col = new THREE.Color();
    const link = k.handle(home(1), C.yellow, { radius: 0.13, constrain: v => { clampBox(v, 1.9); v.z = 0.25; return v; }, onRelease: h => h.p.copy(home(s.out[0][0])) });
    // an arrow along the floor from page u towards page v, kept clear of the pillars and a little to one side so that two-way links do not overlap
    const lay = (arrow, u, to) => { b.copy(to).sub(P[u]).setZ(0); const L = b.length(); b.divideScalar(L || 1); a.set(-b.y, b.x, 0).multiplyScalar(0.07).add(P[u]).setZ(0.04); arrow.set(a.clone().addScaledVector(b, 0.4), a.clone().addScaledVector(b, Math.max(0.45, L - 0.4))); };
    LINKS.forEach((t, u) => { if (u) t.forEach(v => lay(k.arrow(C.grey, { shaft: 0.018, head: 0.17, headR: 0.06 }), u, P[v])); });
    const yellow = k.arrow(C.yellow, { shaft: 0.028, head: 0.2, headR: 0.08 });
    const tube = new THREE.CylinderGeometry(0.33, 0.33, 1, 24).rotateX(Math.PI / 2).translate(0, 0, 0.5), hoop = new THREE.TorusGeometry(0.37, 0.016, 6, 36);
    const pillars = P.map(p => { const m = k.add(new THREE.Mesh(tube, new THREE.MeshBasicMaterial({ color: C.blue, transparent: true, opacity: 0.32, depthWrite: false }))); m.position.copy(p); return m; });
    const hoops = P.map(p => { const m = k.add(new THREE.Mesh(hoop, new THREE.MeshBasicMaterial({ color: C.white }))); m.position.copy(p); return m; }), labels = P.map((p, i) => k.label(NAMES[i], '#e8eaee', { size: 0.62, upright: true }));
    const crowd = k.add(new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.036), new THREE.MeshBasicMaterial({ color: 0xffffff }), CROWD)); crowd.frustumCulled = false;
    const from = new Int8Array(CROWD), to = new Int8Array(CROWD), jump = new Uint8Array(CROWD), off = new Float32Array(2 * CROWD);
    function count() { const c = new Array(n).fill(0); for (let i = 0; i < CROWD; i++) c[to[i]]++; s.share = c.map(v => v / CROWD); s.gap = 0.5 * s.share.reduce((g, v, i) => g + Math.abs(v - s.rank[i]), 0); }
    function scatter() { for (let i = 0; i < CROWD; i++) { const r = 0.29 * Math.sqrt(rand()), t = 6.2832 * rand(); off[2 * i] = r * Math.cos(t); off[2 * i + 1] = r * Math.sin(t); from[i] = to[i] = Math.floor(rand() * n); jump[i] = 0; crowd.setColorAt(i, col.setHex(0xffffff)); } crowd.instanceColor.needsUpdate = true; s.ticks = 0; s.phase = 1; count(); hist.length = 0; hist.push(s.gap); k.dirty(); }
    function tick() { for (let i = 0; i < CROWD; i++) { const v = hop(to[i], s.out, D, rand); from[i] = to[i]; to[i] = v % n; jump[i] = v >= n ? 1 : 0; crowd.setColorAt(i, col.setHex(jump[i] ? C.pink : 0xffffff)); } crowd.instanceColor.needsUpdate = true; s.ticks++; count(); hist.push(s.gap); if (hist.length > KEEP + 1) hist.shift(); k.dirty(); }
    scatter();
    return {
      hint: 'Grab the yellow ball at the tip of the yellow link and carry it to another page. Pink surfers are jumping.',
      buttons: [{ label: () => 'Scatter the crowd', act: scatter }],
      s, link, hist, P, home,
      chart: () => ({ title: 'Gap between the crowd and the rank', xlabel: 'Steps taken by the crowd (the last ' + KEEP + ')', ylabel: 'Half the total difference in share', ymin: 0, ymaxMin: 0.5, xmax: KEEP, series: [{ name: 'Gap', color: css(C.blue), ys: hist }] }),
      update(dt) {
        if (link.held) { let t = s.out[0][0]; for (let i = 1; i < n; i++) if (Math.hypot(link.p.x - P[i].x, link.p.y - P[i].y) < Math.hypot(link.p.x - P[t].x, link.p.y - P[t].y) - 1e-9) t = i; if (t !== s.out[0][0]) { s.out[0] = [t]; s.rank = pagerank(s.out); count(); k.dirty(); } }
        if (link.held) { tip.copy(link.p).setZ(0); tip.setLength(tip.length() + 0.55); } lay(yellow, 0, link.held ? tip : P[s.out[0][0]]);
        s.phase += dt / TICK; if (s.phase >= 1) { s.phase -= 1; tick(); }
        const e = Math.min(1, s.phase / 0.7), w = e * e * (3 - 2 * e);
        for (let i = 0; i < CROWD; i++) { const p = P[from[i]], q = P[to[i]]; crowd.setMatrixAt(i, mat.makeTranslation(p.x + (q.x - p.x) * w + off[2 * i], p.y + (q.y - p.y) * w + off[2 * i + 1], 0.05 + (jump[i] ? 0.8 * Math.sin(Math.PI * w) : 0))); }
        crowd.instanceMatrix.needsUpdate = true;
        P.forEach((p, i) => { pillars[i].scale.z = Math.max(0.001, TALL * s.share[i]); hoops[i].position.z = TALL * s.rank[i]; labels[i].position.set(p.x, p.y, TALL * Math.max(s.share[i], s.rank[i]) + 0.28); });
      },
      draw(x) {
        const pct = v => (100 * v).toFixed(1) + '%'; x.font = '28px ' + SANS; x.fillStyle = '#9aa3b2'; x.fillText('Page', 44, 130); x.fillStyle = css(C.blue); x.fillText('Share of the crowd', 190, 130); x.fillStyle = '#e8eaee'; x.fillText('Rank', 520, 130);
        x.font = '34px ' + SERIF; for (let i = 0; i < n; i++) { const y = 170 + 36 * i; x.fillStyle = '#e8eaee'; x.fillText(NAMES[i], 44, y); x.fillText(pct(s.rank[i]), 520, y); x.fillStyle = css(C.blue); x.fillText(pct(s.share[i]), 190, y); }
        x.fillStyle = css(C.yellow); x.fillText('A’s one link points at ' + NAMES[s.out[0][0]], 44, 398);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        wrapText(x, 'Each surfer follows a link of its page; ' + Math.round(100 * (1 - D)) + ' times in 100 it jumps to any page instead. The blue pillars are the crowd. They settle at the white hoops, the rank: the shares that one more step leaves unchanged.', 44, 444, 690, 38);
      },
      reset() { s.out = LINKS.map(l => l.slice()); s.rank = pagerank(s.out); link.p.copy(home(1)); rand = rng(11); scatter(); },
      test(T) {
        const o = {}, same = (p, q, e = 1e-9) => p.every((v, i) => T.near(v, q[i], e));
        // the balance equations r = (1 - d)/n + d M r, solved exactly by elimination
        const solve = out => { const A = out.map((_, i) => out.map((_, j) => i === j ? 1 : 0)), rhs = new Array(n).fill((1 - D) / n), x = new Array(n); out.forEach((t, j) => t.forEach(i => { A[i][j] -= D / t.length; }));
          for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; [rhs[c], rhs[p]] = [rhs[p], rhs[c]]; for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; for (let q = c; q < n; q++) A[r][q] -= f * A[c][q]; rhs[r] -= f * rhs[c]; } }
          for (let r = n - 1; r >= 0; r--) { let v = rhs[r]; for (let q = r + 1; q < n; q++) v -= A[r][q] * x[q]; x[r] = v / A[r][r]; } return x; };
        // a larger crowd stepped many times by the same rule, away from the screen: its average shares, and how often it jumped
        const big = out => { const r = rng(5), at = Array.from({ length: 4000 }, (_, i) => i % n), sum = new Array(n).fill(0); let jumps = 0, hops = 0; for (let t = 0; t < 60; t++) for (let i = 0; i < at.length; i++) { const v = hop(at[i], out, D, r); hops++; if (v >= n) jumps++; at[i] = v % n; if (t >= 20) sum[at[i]] += 1 / (40 * at.length); } return { sum, jumps: jumps / hops }; };
        T.step(); o.rank_solves_the_balance_equations = same(s.rank, solve(s.out)) && T.near(s.rank.reduce((p, q) => p + q, 0), 1, 1e-12);
        o.hub_ranks_highest = s.rank[0] === Math.max(...s.rank) && s.rank[1] >= D * s.rank[0] && s.out[0].join() === '1';
        const sim = big(s.out); o.crowd_settles_at_the_rank = same(sim.sum, s.rank, 0.01); o.jumps_are_fifteen_in_a_hundred = T.near(sim.jumps, 1 - D, 0.01);
        T.step(2); o.crowd_steps = s.ticks >= 1 && T.near(s.share.reduce((p, q) => p + q, 0), 1, 1e-9) && hist.length === s.ticks + 1 && T.near(s.gap, 0.5 * s.share.reduce((g, v, i) => g + Math.abs(v - s.rank[i]), 0), 1e-12) && T.near(pillars[2].scale.z, TALL * s.share[2], 1e-9);
        const before = s.rank.slice(); T.dragTo(link, P[3].clone()); T.step();
        o.link_moved_to_d = s.out[0].join() === '3' && same(s.rank, solve(s.out)) && s.rank[3] > before[3] + 0.1 && s.rank[1] < before[1] - 0.1 && link.p.distanceTo(home(3)) < 1e-9 && T.near(hoops[3].position.z, TALL * s.rank[3], 1e-9);
        o.crowd_settles_at_the_new_rank = same(big(s.out).sum, s.rank, 0.01);
        T.dragTo(link, new V3(0.01, 0.02, 1)); T.step(); o.a_cannot_link_to_itself = s.out[0].length === 1 && s.out[0][0] !== 0 && T.near(link.p.z, 0.25);
        T.press(0); o.scatter = s.ticks <= 1 && hist.length === s.ticks + 1;
        return o;
      },
    };
  },
};
