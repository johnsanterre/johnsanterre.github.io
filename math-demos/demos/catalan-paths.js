// Catalan numbers: one count, three pictures. Paths of n steps right and n steps up that never rise above the
// diagonal, n pairs of brackets that match, and the ways to cut a polygon with n + 2 sides into triangles. The
// viewer chooses n and walks through the list; all the paths stand one behind the other.
import { THREE, C, css, wrapText, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NMAX = 5, GX = -1.75, GZ = 0.15, GW = 1.7, D0 = -1.3, D1 = 1.3, PC = [1.1, 1.0], PR = 0.8;
// Every balanced word of n pairs of brackets, in dictionary order.
export function words(n) { const out = [], go = (w, open, close) => { if (w.length === 2 * n) { out.push(w); return; } if (open < n) go(w + '(', open + 1, close); if (close < open) go(w + ')', open, close + 1); }; go('', 0, 0); return out; }
// The triangles that match a word. The word reads ( A ) B. In the polygon with corners lo to hi, the triangle on the
// side lo-hi has its third corner at mid; A fills the part from lo to mid in the same way, and B the part from mid to hi.
export function triangles(w, lo = 0, hi = w.length / 2 + 1, out = []) {
  if (!w) return out; let depth = 0, i = 0; do { depth += w[i] === '(' ? 1 : -1; i++; } while (depth);
  const mid = lo + i / 2; out.push([lo, mid, hi]); triangles(w.slice(1, i - 1), lo, mid, out); return triangles(w.slice(i), mid, hi, out);
}
// The cuts of a set of triangles: the sides that are not sides of the polygon with n + 2 corners.
export const cuts = (tris, n) => { const out = new Set(); for (const [a, b, c] of tris) for (const [p, q] of [[a, b], [b, c], [a, c]]) if (q - p > 1 && !(p === 0 && q === n + 1)) out.add(p + '-' + q); return [...out].sort(); };
export const catalan = n => { let c = 1; for (let i = 0; i < n; i++) c = c * 2 * (2 * i + 1) / (i + 2); return Math.round(c); };
export default {
  id: 'catalan-paths', group: 'Graphs and counting', title: 'Catalan numbers', blurb: 'Paths, brackets and triangles, counted together.',
  create(k) {
    const s = { n: 3, k: 2, list: words(3), word: '', tris: [] };
    const railN = k.rail(new V3(-1.2, -1.2, -1.1), new V3(1.2, -1.2, -1.1)), railK = k.rail(new V3(-1.97, D0, GZ), new V3(-1.97, D1, GZ));
    const hn = k.handle(railN.at(0.5), C.yellow, { constrain: railN.constrain, onRelease: h => h.p.copy(railN.at((s.n - 1) / (NMAX - 1))) }), hk = k.handle(railK.at(0.5), C.green, { radius: 0.12, constrain: railK.constrain });
    for (let i = 1; i <= NMAX; i++) k.label(String(i), '#9aa3b2', { size: 0.5, upright: true }).position.copy(railN.at((i - 1) / (NMAX - 1))).add(new V3(0, 0, -0.26));
    const opens = [], closes = []; for (let i = 0; i < 2 * NMAX; i++) { opens.push(k.label('(', css(C.blue), { size: 0.85, upright: true })); closes.push(k.label(')', css(C.pink), { size: 0.85, upright: true })); }
    const CMAX = catalan(NMAX), grid = k.dyn(4 * (NMAX + 1) + 2, 0x9aa3b2, 0.5), stack = k.dyn(CMAX * NMAX * 4, C.grey, 0.4), right = k.dyn(2 * NMAX, C.blue), up = k.dyn(2 * NMAX, C.pink), rim = k.dyn(2 * (NMAX + 2), C.white), cut = k.dyn(2 * NMAX, C.yellow);
    const depth = q => s.list.length > 1 ? D0 + (D1 - D0) * q / (s.list.length - 1) : 0, a = new V3(), b = new V3(); let drawn = '';
    const corner = j => { const t = Math.PI / 2 - 2 * Math.PI * (j + 0.5) / (s.n + 2); return new V3(PC[0] + PR * Math.cos(t), depth(s.k), PC[1] + PR * Math.sin(t)); };
    function rebuild() {
      const n = s.n, c = GW / n, y = depth(s.k); s.word = s.list[s.k]; s.tris = triangles(s.word); let ng = 0, ns = 0, nr = 0, nu = 0;
      for (let i = 0; i <= n; i++) { grid.put(ng++, a.set(GX, y, GZ + c * i)); grid.put(ng++, a.set(GX + GW, y, GZ + c * i)); grid.put(ng++, a.set(GX + c * i, y, GZ)); grid.put(ng++, a.set(GX + c * i, y, GZ + GW)); }
      grid.put(ng++, a.set(GX, y, GZ)); grid.put(ng++, a.set(GX + GW, y, GZ + GW)); grid.flush(ng);
      s.list.forEach((w, q) => { let i = 0, j = 0; const yq = depth(q); for (const ch of w) { a.set(GX + c * i, yq, GZ + c * j); if (ch === '(') i++; else j++; b.set(GX + c * i, yq, GZ + c * j);
        if (q !== s.k) { stack.put(ns++, a); stack.put(ns++, b); } else if (ch === '(') { right.put(nr++, a); right.put(nr++, b); } else { up.put(nu++, a); up.put(nu++, b); } } });
      stack.flush(ns); right.flush(nr); up.flush(nu);
      for (let j = 0; j < n + 2; j++) { rim.put(2 * j, corner(j)); rim.put(2 * j + 1, corner((j + 1) % (n + 2))); } rim.flush(2 * (n + 2));
      const cs = cuts(s.tris, n); cs.forEach((e, i) => { const [p, q] = e.split('-').map(Number); cut.put(2 * i, corner(p)); cut.put(2 * i + 1, corner(q)); }); cut.flush(2 * cs.length);
      for (let i = 0; i < 2 * NMAX; i++) { const ch = s.word[i]; opens[i].visible = ch === '('; closes[i].visible = ch === ')'; (ch === '(' ? opens : closes)[i].position.set((i - n + 0.5) * 0.3, y, -0.35); }
      k.dirty();
    }
    const move = d => { s.k = (s.k + d + s.list.length) % s.list.length; };
    return {
      hint: 'Slide the yellow ball to choose n. Slide the green ball, or press Next, to walk through the list.',
      buttons: [{ label: () => 'Next', act: () => move(1) }, { label: () => 'Previous', act: () => move(-1) }],
      s, hn, hk, railN, railK,
      update() {
        const n = 1 + Math.round(railN.t(hn.p) * (NMAX - 1)); if (n !== s.n) { s.n = n; s.list = words(n); s.k = Math.min(s.k, s.list.length - 1); }
        const top = s.list.length - 1; if (hk.held) s.k = Math.round(railK.t(hk.p) * top); else hk.p.copy(railK.at(top ? s.k / top : 0.5));
        const key = s.n + ':' + s.k; if (key !== drawn) { drawn = key; rebuild(); }
      },
      draw(x) {
        const n = s.n, row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 520, y); };
        row('Size n', String(n), 150, css(C.yellow)); row('How many there are', String(s.list.length), 204); row('Showing', 'number ' + (s.k + 1), 258, css(C.green));
        x.font = '52px ' + SERIF; let px = 44; for (const ch of s.word) { x.fillStyle = css(ch === '(' ? C.blue : C.pink); x.fillText(ch, px, 332); px += 30; }
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        wrapText(x, 'A blue step to the right opens a bracket and a pink step up closes one. Staying under the diagonal means never closing more than were opened. Each matched pair is also one triangle of the polygon with ' + (n + 2) + ' sides, so paths, brackets and triangle cuttings have the same count: ' + s.list.length + ' when n is ' + n + '.', 44, 392, 690, 38);
      },
      reset() { hn.p.copy(railN.at(0.5)); s.n = 3; s.list = words(3); s.k = 2; drawn = ''; k.dirty(); },
      test(T) {
        const o = {}, sizes = [1, 2, 3, 4, 5], fact = m => m < 2 ? 1 : m * fact(m - 1);
        const balanced = w => { let d = 0; for (const ch of w) { d += ch === '(' ? 1 : -1; if (d < 0) return false; } return d === 0; };
        const everyWord = n => { let c = 0; for (let m = 0; m < 4 ** n; m++) { let w = ''; for (let i = 0; i < 2 * n; i++) w += m >> i & 1 ? ')' : '('; if (balanced(w)) c++; } return c; };
        const cross = (p, q) => (p[0] < q[0] && q[0] < p[1] && p[1] < q[1]) || (q[0] < p[0] && p[0] < q[1] && q[1] < p[1]);
        // every way of choosing n - 1 cuts of the polygon that do not cross, counted directly
        const everyCutting = n => { const N = n + 2, all = []; for (let p = 0; p < N; p++) for (let q = p + 2; q < N; q++) if (!(p === 0 && q === N - 1)) all.push([p, q]); let c = 0; const go = (i, got) => { if (got.length === n - 1) { c++; return; } for (let j = i; j < all.length; j++) if (got.every(d => !cross(d, all[j]))) go(j + 1, got.concat([all[j]])); }; go(0, []); return c; };
        const cat = sizes.map(n => words(n).length);
        o.words_match_all_strings_tried = sizes.every((n, i) => cat[i] === everyWord(n) && words(n).every(balanced) && new Set(words(n)).size === cat[i]);
        o.formula = sizes.every((n, i) => cat[i] === fact(2 * n) / (fact(n) * fact(n) * (n + 1)) && cat[i] === catalan(n)) && cat.join() === '1,2,5,14,42';
        o.each_word_gives_a_different_cutting = sizes.every((n, i) => { const keys = words(n).map(w => { const t = triangles(w), cs = cuts(t, n).map(e => e.split('-').map(Number)); return t.length === n && cs.length === n - 1 && cs.every(p => cs.every(q => !cross(p, q))) ? cs.join('|') : 'bad' + w; }); return new Set(keys).size === cat[i] && !keys.some(q => q.startsWith('bad')); });
        o.cuttings_match_all_cuts_tried = sizes.every((n, i) => everyCutting(n) === cat[i]);
        o.split_at_the_first_return = [1, 2, 3, 4].every(n => { let sum = 0; for (let i = 0; i <= n; i++) sum += (i ? cat[i - 1] : 1) * (n - i ? cat[n - i - 1] : 1); return sum === cat[n]; });
        T.step(); o.starts_at_five = s.n === 3 && s.list.length === 5 && s.k === 2 && balanced(s.word) && s.tris.length === 3 && T.near(hk.p.y, 0);
        T.dragTo(hn, railN.at(1).add(new V3(0.5, 0.4, 0.3))); T.step(); o.size_five_has_forty_two = s.n === 5 && s.list.length === 42 && hn.p.distanceTo(railN.at(1)) < 1e-9 && s.k === 2;
        T.dragTo(hk, railK.at(1)); T.step(); o.last_in_the_list = s.k === 41 && s.word === '()()()()()' && cuts(s.tris, 5).join() === '1-6,2-6,3-6,4-6' && T.near(hk.p.y, D1);
        T.press(0); o.next_wraps = s.k === 0 && s.word === '((((()))))' && cuts(s.tris, 5).join() === '0-2,0-3,0-4,0-5'; T.step(); o.green_ball_follows = T.near(hk.p.y, D0); T.press(1); o.previous = s.k === 41;
        T.dragTo(hn, railN.at(0)); T.step(); o.size_one = s.n === 1 && s.list.length === 1 && s.k === 0 && s.word === '()' && s.tris.join() === '0,1,2' && cuts(s.tris, 1).length === 0;
        return o;
      },
    };
  },
};
