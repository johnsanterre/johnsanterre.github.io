// Powers modulo a prime: the powers of g, kept as remainders on division by p, walk round a clock of the residues.
// The walk climbs one floor a step, so a cycle shows as a spiral stair. Fermat's little theorem puts step p − 1 back
// above 1, so the length of the cycle divides p − 1. A primitive root is a base whose cycle takes in every residue but 0.
import { THREE, C, css, wrapText, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, PS = [7, 11, 13, 17, 19], PMAX = 19, G0 = 4, RC = 1.4, HT = 1.5, TWO = 2 * Math.PI, TILT = 0.8;
// The powers g, g², g³, ... modulo p, up to the first return to 1. The length of the list is the order of g.
export function powers(g, p) { const out = []; let x = 1; do { x = x * g % p; out.push(x); } while (x !== 1 && out.length < p); return out; }
// Where residue r sits on a clock of p places, as [x, y] on the unit circle: 0 on the far side, counting clockwise.
export const place = (r, p) => [Math.sin(TWO * r / p), Math.cos(TWO * r / p)];
export default {
  id: 'powers-mod-p', group: 'Number theory', title: 'Powers modulo a prime', blurb: 'The powers of g walk round a clock and return to 1.',
  create(k) {
    const s = { pi: 0, p: 0, g: 0, order: 0, laps: 0, list: [] }, v = new V3(), ring = []; for (let i = 0; i < 96; i++) ring.push(RC * Math.cos(TWO * i / 96), RC * Math.sin(TWO * i / 96), 0, RC * Math.cos(TWO * (i + 1) / 96), RC * Math.sin(TWO * (i + 1) / 96), 0);
    const G = k.add(new THREE.Group()); G.position.set(0, 0, -0.55); G.rotation.x = TILT; G.add(k.segs(ring, 0x9aa3b2, 0.6)); const inv = G.quaternion.clone().invert();
    const toLocal = w => w.sub(G.position).applyQuaternion(inv), toMath = l => l.applyQuaternion(G.quaternion).add(G.position), spot = (r, p, z = 0, rad = RC) => { const c = place(r, p); return v.set(rad * c[0], rad * c[1], z); };
    const onClock = w => { toLocal(w); w.z = 0; if (w.lengthSq() < 1e-6) w.set(0, -1, 0); w.setLength(RC); return toMath(w); };
    const h = k.handle(toMath(spot(G0, PS[0]).clone()), C.yellow, { constrain: onClock, onRelease: hh => hh.p.copy(toMath(spot(s.g, s.p).clone())) });
    const balls = [], tags = [], backs = [], treads = []; for (let r = 0; r < PMAX; r++) { balls.push(k.ball(C.grey, 0.06)); treads.push(k.ball(C.blue, 0.04)); tags.push(k.label('', '#e8eaee', { size: 0.6, upright: true })); if (r) backs.push(k.ball(C.pink, 0.055)); }
    const walk = k.dyn(PMAX, C.blue, 1, true), floor = k.dyn(PMAX, C.blue, 0.45, true), drops = k.dyn(2 * PMAX, 0xffffff, 0.35), pole = k.dyn(2, C.pink, 0.9); G.add(...balls, ...tags, ...backs, ...treads, walk.obj, floor.obj, drops.obj, pole.obj);
    const retext = (l, text, colour) => { const c = l.material.map.image, x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.fillStyle = colour; x.textAlign = 'center'; x.font = '80px ' + SERIF; x.fillText(text, c.width / 2, 100); l.material.map.needsUpdate = true; };
    function build() {
      const { p, g } = s; s.list = powers(g, p); s.order = s.list.length; s.laps = (p - 1) / s.order; const seen = new Set(s.list), dz = HT / (p - 1);
      for (let r = 0; r < PMAX; r++) {
        balls[r].visible = tags[r].visible = r < p; if (r >= p) continue; const on = seen.has(r);
        balls[r].position.copy(spot(r, p)); balls[r].material.color.setHex(on ? C.blue : r ? C.grey : 0x3a414d); tags[r].position.copy(spot(r, p, 0, RC + 0.3)); retext(tags[r], String(r), r === g ? css(C.yellow) : on ? css(C.blue) : r ? '#9aa3b2' : '#596273');
      }
      treads.forEach((b, i) => { b.visible = i < p && i % s.order !== 0; });
      for (let i = 0, x = 1; i < p; i++, x = x * g % p) { walk.put(i, spot(x, p, i * dz)); treads[i].position.copy(v); if (i <= s.order) floor.put(i, spot(x, p, 0.01)); drops.put(2 * i, spot(x, p, 0)); drops.put(2 * i + 1, spot(x, p, i * dz)); }
      walk.flush(p); floor.flush(s.order + 1); drops.flush(2 * p); pole.put(0, spot(1, p, 0)); pole.put(1, spot(1, p, HT)); pole.flush();
      backs.forEach((b, j) => { b.visible = j < s.laps; b.position.copy(spot(1, p, (j + 1) * s.order * dz)); }); k.dirty();
    }
    return {
      hint: 'Grab the yellow ball and set it on any number of the clock: that number is the base g.',
      buttons: [{ label: () => 'p = ' + PS[(s.pi + 1) % PS.length], act: () => { s.pi = (s.pi + 1) % PS.length; } }],
      s, h, walk, backs,
      update() {
        const l = toLocal(v.copy(h.p)), p = PS[s.pi], a = ((Math.atan2(l.x, l.y) / TWO) % 1 + 1) % 1 * p, g = Math.max(1, Math.min(p - 1, Math.round(a)));
        if (p !== s.p || g !== s.g) { s.p = p; s.g = g; build(); if (!h.held) h.p.copy(toMath(spot(g, p).clone())); }
      },
      draw(x, W) {
        const row = (label, text, y, c = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = c; x.fillText(label, 44, y); x.fillText(text, 560, y); };
        row('Prime, p', String(s.p), 150); row('Base, g', String(s.g), 204, css(C.yellow));
        x.font = '28px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText('Powers of ' + s.g + ', as remainders on division by ' + s.p + ':', 44, 256);
        x.font = '30px ' + SERIF; x.fillStyle = css(C.blue); wrapText(x, s.list.join(', '), 44, 298, W - 88, 36);
        row('Steps before it is back at 1', String(s.order), 396, css(C.pink)); row('Times that fits in p − 1 = ' + (s.p - 1), String(s.laps), 450, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.laps === 1 ? ['The powers of ' + s.g + ' reach every number on the clock', 'except 0 before they return to 1. Such a base is', 'called a primitive root of ' + s.p + '.']
          : ['Each step up the stair multiplies by ' + s.g + '. Step p − 1 is', 'always above 1 (Fermat’s little theorem), so the', 'cycle of ' + s.order + ' must fit a whole number of times.']).forEach((t, i) => x.fillText(t, 44, 510 + 38 * i));
      },
      reset() { s.pi = 0; h.p.copy(toMath(spot(G0, PS[0]).clone())); k.dirty(); },
      test(T) {
        const o = {}, mp = (g, e, p) => { let r = 1, b = g % p; while (e) { if (e & 1) r = r * b % p; b = b * b % p; e >>= 1; } return r; }, gcd = (a, b) => (b ? gcd(b, a % b) : a);
        const ord = (g, p) => { for (let d = 1; d < p; d++) if ((p - 1) % d === 0 && mp(g, d, p) === 1) return d; }, home = (r, p) => toMath(new V3(RC * Math.sin(TWO * r / p), RC * Math.cos(TWO * r / p), 0));
        T.step(); o.starts_at_four_mod_seven = s.p === 7 && s.g === 4 && s.list.join() === '4,2,1' && s.order === 3 && s.laps === 2 && backs.filter(b => b.visible).length === 2;
        let orders = true, roots = true, fermat = true;
        for (const p of PS) { let prim = 0, phi = 0; for (let g = 1; g < p; g++) { const l = powers(g, p); if (l.length !== ord(g, p) || (p - 1) % l.length || l[l.length - 1] !== 1 || new Set(l).size !== l.length) orders = false; if (l.length === p - 1) prim++; if (gcd(g, p - 1) === 1) phi++; if (mp(g, p - 1, p) !== 1) fermat = false; } if (prim !== phi) roots = false; }
        o.cycle_length_divides_p_minus_1 = orders; o.primitive_roots_number_phi = roots; o.fermat_little_theorem = fermat;
        const top = new V3(walk.arr[18], walk.arr[19], walk.arr[20]); o.top_of_stair_is_above_one = top.distanceTo(new V3(RC * Math.sin(TWO / 7), RC * Math.cos(TWO / 7), HT)) < 1e-6;
        T.dragTo(h, home(3, 7).add(new V3(0.05, -0.3, 0.2))); T.step(); o.three_is_a_primitive_root = s.g === 3 && s.order === 6 && s.laps === 1 && new Set(s.list).size === 6 && h.p.distanceTo(home(3, 7)) < 1e-6;
        T.dragTo(h, new V3(3, -4, 5), false); const l = toLocal(h.p.clone()); o.kept_on_the_clock = T.near(l.z, 0) && T.near(Math.hypot(l.x, l.y), RC); T.release();
        T.dragTo(h, home(6, 7)); T.step(); o.minus_one_has_order_two = s.g === 6 && s.list.join() === '6,1' && s.laps === 3;
        T.press(0); T.step(); o.next_prime = s.p === 11 && s.order === ord(s.g, 11) && s.list.length === s.order && h.p.distanceTo(home(s.g, 11)) < 1e-6 && mp(s.g, s.order, 11) === 1;
        return o;
      },
    };
  },
};
