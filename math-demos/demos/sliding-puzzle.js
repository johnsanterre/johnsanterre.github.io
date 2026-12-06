// The 3 by 3 sliding puzzle as a groupoid. Its objects are the nine places the blank can be, and an arrow is a
// rearrangement made by slides, running from the blank's first place to its last. A slide is possible only beside
// the blank, so two rearrangements compose only when the first leaves the blank where the second starts.
import { THREE, C, css, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, W = 1.1, YT = 0.3, FY = 0.05, HOME = 8, SOLVED = [1, 2, 3, 4, 5, 6, 7, 8, 0], PLACE = ['top left', 'top', 'top right', 'left', 'centre', 'right', 'bottom left', 'bottom', 'bottom right'];
export const beside = c => [c - 3, c + 3, c % 3 ? c - 1 : -1, c % 3 < 2 ? c + 1 : -1].filter(n => n >= 0 && n < 9);   // the places next to place c
// The board after the tile at place c slides into the blank, or null when that tile is not beside the blank.
export const slide = (board, c) => { const b = board.indexOf(0), out = board.slice(); if (!beside(b).includes(c)) return null; out[b] = board[c]; out[c] = 0; return out; };
// +1 or −1: whether a board is an even or an odd reshuffle of the solved one, found by counting the pairs that are out of order.
export function sign(board) { const a = board.map(t => (t + 8) % 9); let n = 0; for (let i = 0; i < 9; i++) for (let j = i + 1; j < 9; j++) if (a[i] > a[j]) n++; return n % 2 ? -1 : 1; }
// With the blank at home, the tiles as cycles: each tile sits in the home of the tile written after it.
export function cycles(board) { const seen = [], out = []; for (let t = 1; t <= 8; t++) { if (seen[t] || board[t - 1] === t) continue; const cyc = []; for (let u = t; !seen[u]; u = board.indexOf(u) + 1) { seen[u] = true; cyc.push(u); } out.push(cyc); } return out; }
// Every board that slides can reach from the solved one, found by trying them all: [boards reached, those among them with the blank at home].
export function reachable() {
  const F = [40320, 5040, 720, 120, 24, 6, 2, 1, 1], rank = b => { let r = 0; for (let i = 0; i < 9; i++) { let m = 0; for (let j = i + 1; j < 9; j++) if (b[j] < b[i]) m++; r += m * F[i]; } return r; };
  const seen = new Uint8Array(362880), queue = [SOLVED]; seen[rank(SOLVED)] = 1; let home = 0;
  for (let q = 0; q < queue.length; q++) { const b = queue[q], z = b.indexOf(0); if (z === HOME) home++; for (const c of beside(z)) { const n = b.slice(); n[z] = b[c]; n[c] = 0; const r = rank(n); if (!seen[r]) { seen[r] = 1; queue.push(n); } } }
  return [queue.length, home];
}
const fact = n => (n < 2 ? 1 : n * fact(n - 1)), MAXT = 80;
export default {
  id: 'sliding-puzzle', group: 'Groupoids', title: 'Sliding puzzle', blurb: 'Slides compose only where the blank allows.',
  create(k) {
    const s = { board: SOLVED.slice(), hist: [HOME], blank: HOME, moves: 2, len: 0, raw: 0, loop: true, cyc: '', swaps: 0, away: 0, seed: 1, loops: fact(8) / 2 }, v = new V3();
    const cell = (c, out, y = YT) => out.set((c % 3 - 1) * W, y, (1 - Math.floor(c / 3)) * W), e = 1.5 * W, h = 0.46 * W, hc = cell(HOME, new V3(), YT - 0.17);
    k.add(k.segs([-e, YT, -e, e, YT, -e, e, YT, -e, e, YT, e, e, YT, e, -e, YT, e, -e, YT, e, -e, YT, -e], 0x9aa3b2, 0.7));
    k.add(k.segs([hc.x - h, hc.y, hc.z - h, hc.x + h, hc.y, hc.z - h, hc.x + h, hc.y, hc.z - h, hc.x + h, hc.y, hc.z + h, hc.x + h, hc.y, hc.z + h, hc.x - h, hc.y, hc.z + h, hc.x - h, hc.y, hc.z + h, hc.x - h, hc.y, hc.z - h], C.pink, 1));   // the blank's home
    const geo = new THREE.BoxGeometry(0.96 * W, 0.3, 0.96 * W), tiles = SOLVED.slice(0, 8).map(t => { const m = k.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x1f7f99 }))); cell(t - 1, m.position); return { m, l: k.label(String(t), '#ffffff', { size: 1.1, upright: true }) }; });
    const hb = k.handle(cell(HOME, new V3(), FY), C.yellow, { radius: 0.2, constrain: p => { p.x = Math.max(-W, Math.min(W, p.x)); p.z = Math.max(-W, Math.min(W, p.z)); p.y = FY; return p; } }), trail = k.dyn(MAXT, C.yellow, 1, true);
    function move(c) { s.board = slide(s.board, c); s.raw++; if (s.hist.length > 1 && s.hist[s.hist.length - 2] === c) s.hist.pop(); else s.hist.push(c); read(); }   // a slide straight back cancels the slide before it
    function read() { const b = s.board; s.blank = b.indexOf(0); s.moves = beside(s.blank).length; s.len = s.hist.length - 1; s.loop = s.blank === HOME; s.away = b.filter((t, i) => t && t !== i + 1).length;
      const cyc = s.loop ? cycles(b) : []; s.cyc = cyc.map(c => '(' + c.join(' ') + ')').join(''); s.swaps = cyc.reduce((n, c) => n + c.length - 1, 0); k.dirty(); }
    return {
      hint: 'The yellow ball is the blank. Carry it onto the tile beside it, and that tile slides into the gap.',
      buttons: [{ label: () => 'Undo', act: () => { if (s.len) move(s.hist[s.len - 1]); } }, { label: () => 'Scramble', act: () => { const r = rng(s.seed++); for (let i = 0; i < 12; i++) { const go = beside(s.blank).filter(c => c !== s.hist[s.len - 1]); move(go[Math.floor(r() * go.length)]); } } }],
      s, hb, cell, tiles,
      update(dt) {
        if (hb.held) { const col = Math.round(hb.p.x / W) + 1, row = 1 - Math.round(hb.p.z / W); for (let b = s.blank; b !== row * 3 + col; b = s.blank) move(b % 3 !== col ? b + Math.sign(col - b % 3) : b + 3 * Math.sign(row - Math.floor(b / 3))); }
        else cell(s.blank, hb.p, FY);
        const f = 1 - Math.exp(-dt * 16); tiles.forEach((t, i) => { t.m.position.lerp(cell(s.board.indexOf(i + 1), v), f); t.l.position.copy(t.m.position); t.l.position.y -= 0.18; });
        const n = Math.min(MAXT, s.hist.length), from = s.hist.length - n; for (let i = 0; i < n; i++) trail.put(i, cell(s.hist[from + i], v, FY)); trail.flush(n);
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee', X = 470) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, X, y); };
        row('The blank is at the', PLACE[s.blank], 148, css(C.yellow), 360); row('Slides possible from here', String(s.moves), 198); row('Slides in the path so far', String(s.len), 248);
        x.font = '30px ' + SANS; x.fillStyle = css(C.pink); x.fillText(s.loop ? 'A loop: the blank is back at the ' + PLACE[HOME] + '.' : 'An arrow from ' + PLACE[HOME] + ' to ' + PLACE[s.blank] + '.', 44, 306);
        if (s.loop) { row('Tiles go round as', s.cyc || 'nothing has moved', 358, '#e8eaee', 330); row('The same as this many swaps', s.swaps + ' (even)', 408, '#e8eaee', 520); } else row('Tiles out of place', String(s.away), 358);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.loop ? ['Loops at one place of the blank do form a group. A', 'loop takes an even number of slides, so it is an even', 'reshuffle of the tiles, and no loop swaps just two.', 'There are ' + s.loops + ' loops here, half of the ' + fact(8) + '.']
          : ['A slide needs the blank beside the tile, so it is an', 'arrow from one place of the blank to another. Two', 'rearrangements compose only when the first leaves', 'the blank where the second starts: a groupoid on', 'nine objects, and not a group.']).forEach((l, i) => x.fillText(l, 44, (s.loop ? 468 : 420) + 37 * i));
      },
      reset() { s.board = SOLVED.slice(); s.hist = [HOME]; s.raw = 0; s.seed = 1; read(); cell(HOME, hb.p, FY); },
      test(T) {
        const o = {}, to = c => { T.dragTo(hb, cell(c, new V3(), FY).add(new V3(0.2, 0.6, -0.15))); T.step(); }, bd = () => s.board.join('');
        T.step(); o.solved_start = bd() === '123456780' && s.blank === HOME && s.moves === 2 && s.loop && s.len === 0 && s.cyc === '';
        to(7); const one = bd() === '123456708' && s.moves === 3 && !s.loop && s.len === 1; to(4); o.the_tile_beside_the_blank_slides = one && bd() === slide(slide(SOLVED, 7), 4).join('') && bd() === '123406758' && s.moves === 4 && s.away === 2;
        o.only_beside_the_blank = slide(s.board, 0) === null && slide(s.board, 8) === null && slide(s.board, 4) === null && beside(4).length === 4 && beside(0).join() === '3,1';
        T.press(0); T.press(0); const undone = bd() === '123456780' && s.len === 0 && s.loop; to(5); to(8); o.undo_and_sliding_back_cancel = undone && s.len === 0 && s.raw === 6 && bd() === '123456780';
        to(5); to(4); to(7); to(8); T.step(30); o.a_loop_is_an_even_reshuffle = s.loop && s.len === 4 && bd() === '123485760' && s.cyc === '(5 6 8)' && s.swaps === 2 && sign(s.board) === 1 && tiles[7].m.position.distanceTo(cell(4, new V3())) < 1e-2;
        // each slide swaps the blank with one tile, so the sign changes every time, and the blank changes colour on a chessboard every time
        let parity = true; for (let i = 0; i < 3; i++) { T.press(1); const z = s.blank; if (sign(s.board) !== (s.raw % 2 ? -1 : 1) || (z % 3 + Math.floor(z / 3)) % 2 !== s.raw % 2) parity = false; } o.sign_counts_the_slides = parity && s.raw === 46 && s.len > 4 && sign([2, 1, 3, 4, 5, 6, 7, 8, 0]) === -1;
        const [total, home] = reachable(); o.half_of_all_boards_by_search = total === fact(9) / 2 && home === s.loops && home === 20160 && total === 9 * home;
        T.dragTo(hb, new V3(-9, 3, 9)); T.step(); o.the_blank_can_be_carried_anywhere = s.blank === 0 && s.moves === 2 && hb.p.x === -W && hb.p.z === W && hb.p.y === FY;
        return o;
      },
    };
  },
};
