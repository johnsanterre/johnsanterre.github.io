// Shortest paths by Dijkstra's method. A wave leaves the start A and runs along every link at one speed. A node is
// settled when the wave first reaches it, and that node is always the nearest one not yet settled. A link's length
// is its length in space, so moving a node changes the routes.
import { THREE, C, css, fmt, clampBox, wrapText, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NAMES = 'ABCDEFGHI', SPEED = 2.5, EPS = 1e-9;
const START = [[-1.7, -0.6, 0.3], [-0.9, 0.9, 1.2], [-0.8, -1.2, -0.6], [0, 0.2, 0.2], [0.5, -1.2, 1.5], [0.3, 1.4, -0.5], [1.3, 0.8, 0.9], [1.2, -0.7, -0.4], [1.8, 0.2, 0.4]];
export const LINKS = [[0, 1], [0, 2], [0, 3], [1, 3], [1, 5], [1, 6], [2, 3], [2, 4], [2, 7], [3, 4], [3, 6], [3, 7], [4, 7], [4, 6], [5, 6], [5, 8], [6, 8], [7, 8]];
// Dijkstra: settle the nearest unsettled node, then offer its neighbours a route through it. order is the order of settling.
export function dijkstra(P, E, src = 0) {
  const n = P.length, dist = new Array(n).fill(Infinity), parent = new Array(n).fill(-1), done = new Array(n).fill(false), order = []; dist[src] = 0;
  for (let it = 0; it < n; it++) {
    let u = -1; for (let i = 0; i < n; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i; if (dist[u] === Infinity) break; done[u] = true; order.push(u);
    for (const [a, b] of E) { if (a !== u && b !== u) continue; const v = a === u ? b : a, w = P[a].distanceTo(P[b]); if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; parent[v] = u; } }
  }
  return { dist, parent, order };
}
// The best route to v found so far, when only the settled nodes may be used on the way: Dijkstra's running estimate.
export const estimate = (P, E, dist, settled, v) => E.reduce((m, [a, b]) => { const u = a === v ? b : b === v ? a : -1; return u >= 0 && settled[u] ? Math.min(m, dist[u] + P[a].distanceTo(P[b])) : m; }, Infinity);
export default {
  id: 'shortest-path', group: 'Graphs and counting', title: 'Shortest path', blurb: 'A wave spreads from A and settles the nearest node.',
  create(k) {
    k.refGrid(2);
    const n = START.length, E = LINKS.length, s = { d: 0, goal: 0, count: 1, next: -1, r: null, settled: [], est: [] };
    const hs = START.map((p, i) => k.handle(new V3(...p), i ? C.grey : C.pink, { radius: 0.15, constrain: v => clampBox(v, 1.9) })), P = hs.map(h => h.p);
    const cores = hs.map(() => k.ball(C.grey, 0.09)), labels = hs.map((h, i) => k.label(NAMES[i], '#e8eaee', { size: 0.62, upright: true }));
    const dry = k.dyn(2 * E, C.grey, 0.55), wet = k.dyn(4 * E, C.blue), tree = k.dyn(2 * E, C.yellow), tips = []; for (let i = 0; i < 2 * E; i++) tips.push(k.ball(C.blue, 0.045));
    const a = new V3(), b = new V3();
    function solve() {
      const r = s.r = dijkstra(P, LINKS); s.settled = r.dist.map(v => v <= s.d + EPS); s.count = s.settled.filter(Boolean).length;
      s.est = r.dist.map((v, i) => s.settled[i] ? v : estimate(P, LINKS, r.dist, s.settled, i)); s.next = r.order.find(i => !s.settled[i]); if (s.next === undefined) s.next = -1;
    }
    const begin = () => { s.d = 0; solve(); s.d = s.goal = s.r.dist[s.r.order[3]]; solve(); k.dirty(); };
    begin();
    return {
      hint: 'Press Step to let the wave reach one more node. Grab any node and move it: the pink one is the start.',
      buttons: [{ label: () => s.count === n ? 'Start again' : 'Step', act: () => { if (s.count === n) s.d = s.goal = 0; else s.goal = s.r.dist[s.next]; } }, { label: () => 'Run', act: () => { if (s.count === n) s.d = 0; s.goal = Infinity; } }],
      s, hs,
      update(dt) {
        solve(); const r = s.r, far = Math.max(...LINKS.map(([i, j]) => (r.dist[i] + r.dist[j] + P[i].distanceTo(P[j])) / 2));   // when the last link is covered
        if (s.goal > far) s.goal = far; if (s.d < s.goal) { s.d = Math.min(s.goal, s.d + SPEED * dt); solve(); } else s.goal = s.d = Math.min(s.d, far);
        let nd = 0, nw = 0, nt = 0, np = 0; const tip = v => { tips[np].visible = true; tips[np++].position.copy(v); };
        LINKS.forEach(([i, j]) => {
          const w = P[i].distanceTo(P[j]), kept = (r.parent[j] === i && s.settled[j]) || (r.parent[i] === j && s.settled[i]);
          const ri = Math.max(0, Math.min(w, s.d - r.dist[i])), rj = Math.max(0, Math.min(w, s.d - r.dist[j]));
          if (kept) { tree.put(nt++, P[i]); tree.put(nt++, P[j]); return; }
          if (ri + rj >= w - EPS) { wet.put(nw++, P[i]); wet.put(nw++, P[j]); return; }
          a.lerpVectors(P[i], P[j], ri / w); b.lerpVectors(P[i], P[j], 1 - rj / w); dry.put(nd++, a); dry.put(nd++, b);
          if (ri > 0) { wet.put(nw++, P[i]); wet.put(nw++, a); tip(a); } if (rj > 0) { wet.put(nw++, b); wet.put(nw++, P[j]); tip(b); }
        });
        dry.flush(nd); wet.flush(nw); tree.flush(nt); for (let i = np; i < tips.length; i++) tips[i].visible = false;
        hs.forEach((h, i) => { cores[i].position.copy(h.p); cores[i].material.color.setHex(i === 0 ? C.pink : s.settled[i] ? C.yellow : C.grey); labels[i].position.set(h.p.x, h.p.y, h.p.z + 0.3); });
        k.dirty();
      },
      draw(x) {
        const r = s.r, row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 440, y); };
        row('Wave has travelled', fmt(s.d), 150, css(C.blue)); row('Nodes settled', s.count + ' of ' + n, 204, css(C.yellow));
        row('Next to settle', s.next < 0 ? 'none left' : NAMES[s.next] + ' at ' + fmt(r.dist[s.next]), 258);
        x.font = '32px ' + SERIF; r.order.forEach((v, q) => { const fin = Number.isFinite(s.est[v]); x.fillStyle = s.settled[v] ? css(C.yellow) : fin ? css(C.blue) : '#7f8896'; x.fillText(NAMES[v] + '  ' + (s.settled[v] ? fmt(r.dist[v]) : fin ? '≤ ' + fmt(s.est[v]) : 'not seen'), 44 + 232 * (q % 3), 320 + 44 * Math.floor(q / 3)); });
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        wrapText(x, s.count === n ? 'Every node is settled. The yellow links are the shortest routes from A. The wave ran along the blue links as well, but another route reached their far ends sooner.'
          : 'The wave runs along every link at one speed, so the node it reaches first is the nearest one left. No other route can get there sooner, which makes that distance final. A blue number is only the best route found so far.', 44, 468, 690, 38);
      },
      reset() { START.forEach((p, i) => hs[i].p.set(...p)); begin(); },
      test(T) {
        const o = {}, W = () => { const m = P.map((_, i) => P.map((_, j) => i === j ? 0 : Infinity)); for (const [i, j] of LINKS) m[i][j] = m[j][i] = P[i].distanceTo(P[j]); return m; };
        const floyd = () => { const m = W(); for (let c = 0; c < n; c++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) m[i][j] = Math.min(m[i][j], m[i][c] + m[c][j]); return m[0]; };
        const everyRoute = () => { const m = W(), best = new Array(n).fill(Infinity), seen = new Array(n).fill(false); const go = (u, len) => { best[u] = Math.min(best[u], len); seen[u] = true; for (let v = 0; v < n; v++) if (!seen[v] && m[u][v] < Infinity) go(v, len + m[u][v]); seen[u] = false; }; go(0, 0); return best; };
        const same = (p, q) => p.every((v, i) => T.near(v, q[i], 1e-9)), nearest = f => f.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
        let f = floyd(); o.matches_the_all_pairs_method = same(s.r.dist, f) && s.r.order.join() === nearest(f).join();
        o.starts_with_the_four_nearest = s.count === 4 && nearest(f).slice(0, 4).every(i => s.settled[i]) && T.near(s.d, f[nearest(f)[3]], 1e-9);
        o.estimate_is_never_too_short = s.est.every((v, i) => v >= f[i] - 1e-9) && T.near(s.est[s.next], f[s.next], 1e-9) && s.next === nearest(f)[4];
        T.press(0); for (let i = 0; i < 12 && s.d < s.goal; i++) T.step(10); o.step_settles_the_nearest_left = s.count === 5 && s.settled[nearest(f)[4]] && T.near(s.d, f[nearest(f)[4]], 1e-9) && s.d === s.goal;
        T.dragTo(hs[3], new V3(-1.2, 1.6, -1.5)); T.dragTo(hs[8], new V3(0.4, -0.4, 1.7)); T.step(); f = floyd();
        o.moved_nodes_match_every_route_tried = same(s.r.dist, everyRoute()) && same(f, everyRoute()) && T.near(hs[3].p.z, -1.5);
        o.never_shorter_than_the_straight_line = s.r.dist.every((v, i) => v >= P[i].distanceTo(P[0]) - 1e-9) && s.r.dist.some((v, i) => i > 0 && T.near(v, P[i].distanceTo(P[0]), 1e-9));
        T.press(1); T.step(10); o.run_settles_in_order = s.d < s.goal && s.count < n && s.count === f.filter(v => v <= s.d).length && s.r.order.slice(0, s.count).every(i => s.settled[i]) && tips.some(t => t.visible);
        // the nodes are pulled close together, so that the run ends soon
        hs.forEach((h, i) => { if (i) T.dragTo(h, P[0].clone().add(new V3(0.12 * i, 0.3 * (i % 3), 0.2 * (i % 2)))); }); T.step(); f = floyd(); for (let i = 0; i < 8 && s.d < s.goal; i++) T.step(5);
        o.run_covers_every_link = s.count === n && s.d >= Math.max(...f) && T.near(s.d, Math.max(...LINKS.map(([i, j]) => (f[i] + f[j] + P[i].distanceTo(P[j])) / 2)), 1e-9) && s.next === -1 && tips.every(t => !t.visible);
        o.kept_links_form_the_routes = s.r.parent.filter(p => p >= 0).length === n - 1 && s.r.parent.every((p, v) => p < 0 ? v === 0 : T.near(f[p] + P[p].distanceTo(P[v]), f[v], 1e-9));
        T.press(0); o.start_again = s.d === 0 && s.count === 1 && s.settled[0];
        return o;
      },
    };
  },
};
