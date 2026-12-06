// Conic sections: a plane cutting a double cone. Tilting the plane turns the cut from a circle into an ellipse,
// a parabola (when the plane is exactly as steep as the cone's side) and a hyperbola (when it is steeper and
// meets both cones). The eccentricity is sin(tilt of the plane) / sin(tilt of the side).
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, M = 0.75, HC = 1.9, X0 = -0.45, D = 0.7, RH = 1.3, DEG = Math.PI / 180, NU = 181, NL = 91, WX = Math.cos(110 * DEG), WY = Math.sin(110 * DEG);
export const SIDE = Math.atan(1 / M);                      // the tilt of the cone's side, measured like the plane's tilt
// The maths lives in a frame turned 110° about the axis, so that the plane rises away from the viewer: there the
// plane passes through (X0, 0, D) and holds the y direction, and K is its offset in  z cos(tilt) - x sin(tilt) = K.
const world = (x, y, z, out) => out.set(x * WX - y * WY, x * WY + y * WX, z), along = v => v.x * WX + v.y * WY, across = v => v.y * WX - v.x * WY;
export const offset = beta => D * Math.cos(beta) - X0 * Math.sin(beta);
// Height of the cut on the cone line at angle phi round the axis, or null where that line never meets the plane.
export function cutZ(beta, phi) { const den = Math.cos(beta) - M * Math.sin(beta) * Math.cos(phi); return Math.abs(den) < 1e-12 ? null : offset(beta) / den; }
export const point = (beta, phi, out) => { const z = cutZ(beta, phi); return world(M * z * Math.cos(phi), M * z * Math.sin(phi), z, out); };
export const eccentricity = beta => Math.sin(beta) / Math.sin(SIDE);
export const kind = beta => beta < 1e-9 ? 'circle' : Math.abs(beta - SIDE) < 1e-9 ? 'parabola' : beta < SIDE ? 'ellipse' : 'hyperbola';
const ORDER = ['circle', 'ellipse', 'parabola', 'hyperbola'], PRESET = [0, 30 * DEG, SIDE, 75 * DEG], cap = w => w[0].toUpperCase() + w.slice(1);
export default {
  id: 'conic-sections', group: 'Geometry', title: 'Conic sections', blurb: 'Tilt a plane through a double cone.',
  create(k) {
    k.refGrid(2);
    k.param(48, 12, C.teal, { opacity: 0.22, everyU: 6, everyV: 6, wire: 0.2 }).set((u, v, out) => { const z = HC * (2 * v - 1); return out.set(M * z * Math.cos(2 * Math.PI * u), M * z * Math.sin(2 * Math.PI * u), z); });
    const p = new V3(), q = [0, 1, 2, 3].map(() => new V3()), side = [], arc = [];
    side.push(...world(-M * HC, 0, -HC, p).toArray(), ...world(M * HC, 0, HC, p).toArray()); k.add(k.segs(side, C.green));
    const at = (b, out) => world(X0 - RH * Math.cos(b), 0, D - RH * Math.sin(b), out);
    for (let i = 0; i < 24; i++) for (const j of [i, i + 1]) arc.push(...at(j * Math.PI / 48, p).toArray()); k.add(k.segs(arc, 0xffffff, 0.35));
    const s = { beta: 0, e: 0, kind: '', lower: false };
    // the ball rides a quarter circle round the pivot; near level and near the side's tilt it clicks to the exact case
    const onArc = v => { let b = Math.atan2(D - v.z, X0 - along(v)); if (b < -Math.PI / 2) b = Math.PI / 2; b = Math.max(0, Math.min(Math.PI / 2, b)); if (b < 2 * DEG) b = 0; if (Math.abs(b - SIDE) < 2 * DEG) b = SIDE; return at(b, v); };
    const h = k.handle(at(PRESET[1], new V3()), C.yellow, { constrain: onArc });
    const plane = k.quad(C.blue, 0.16), up = k.dyn(NU, C.pink, 1, true), low = k.dyn(NL, C.pink, 1, true);
    return {
      hint: 'Grab the yellow ball and tilt the blue plane. The green line is the side of the cone.',
      buttons: [{ label: () => cap(ORDER[(ORDER.indexOf(s.kind) + 1) % 4]), act: () => at(PRESET[(ORDER.indexOf(s.kind) + 1) % 4], h.p) }],
      s, h, up, low,
      update() {
        const be = s.beta = Math.max(0, Math.atan2(D - h.p.z, X0 - along(h.p))), cb = Math.cos(be), sb = Math.sin(be), K = offset(be); s.e = eccentricity(be); s.kind = kind(be);
        // the part of each branch inside the drawn cone: the upper cone where cos(phi) <= qu, the lower where cos(phi) >= ql
        const qu = (cb - K / HC) / (M * sb), ql = (cb + K / HC) / (M * sb), f0 = qu >= 1 ? 0 : Math.acos(Math.max(-1, qu)), f1 = ql > 1 ? 0 : Math.acos(ql);
        for (let i = 0; i < NU; i++) up.put(i, point(be, f0 + (2 * Math.PI - 2 * f0) * i / (NU - 1), p)); up.flush();
        s.lower = low.obj.visible = ql <= 1; if (s.lower) { for (let i = 0; i < NL; i++) low.put(i, point(be, -f1 + 2 * f1 * i / (NL - 1), p)); low.flush(); }
        const s1 = Math.min((1.8 - X0) / cb, (2 - D) / sb), s0 = -Math.min((1.8 + X0) / cb, (2 + D) / sb);
        [[s0, -1.4], [s1, -1.4], [s1, 1.4], [s0, 1.4]].forEach(([u, y], i) => world(X0 + u * cb, y, D + u * sb, q[i])); plane.set(q[0], q[1], q[2], q[3]); k.dirty();
      },
      draw(x) {
        x.font = '58px ' + SERIF; x.fillStyle = css(C.pink); x.fillText(cap(s.kind), 44, 166);
        const row = (label, text, y, col) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 540, y); };
        row('Tilt of the plane', fmt(s.beta / DEG, 1) + '°', 236, css(C.blue)); row('Tilt of the cone\'s side', fmt(SIDE / DEG, 1) + '°', 288, css(C.green)); row('Eccentricity', fmt(s.e, 3), 340, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const msg = { circle: ['The plane is level, so every point of the cut is the', 'same distance from the axis.'],
          ellipse: ['The plane is less steep than the green side, so it', 'crosses every line of the upper cone and the cut closes.'],
          parabola: ['The plane is exactly as steep as the green line and', 'never meets it. The cut runs off along one cone for ever.'],
          hyperbola: ['The plane is steeper than the side, so it cuts both', s.lower ? 'cones. The cut has two branches that never join.' : 'cones. The second branch is still far down, off the picture.'] }[s.kind];
        msg.concat(['', 'Eccentricity = sin(tilt of plane) ÷ sin(tilt of side):', '0 for a circle, below 1 for an ellipse, exactly 1 for a', 'parabola and above 1 for a hyperbola.']).forEach((l, i) => x.fillText(l, 44, 408 + 38 * i));
      },
      reset() { at(PRESET[1], h.p); k.dirty(); },
      test(T) {
        const o = {}, sa = Math.cos(SIDE), ca = Math.sin(SIDE);       // sine and cosine of the cone's half-angle
        // Independent: the sphere inside the upper cone that touches the plane gives a focus F and a directrix, and
        // (distance to F) / (distance to the directrix) must equal the eccentricity at every point of the cut.
        const ratio = (be, phi) => { const K = offset(be), c = K / (Math.cos(be) + sa), rho = c * sa, F = world(-rho * Math.sin(be), 0, c + rho * Math.cos(be), new V3()), P = point(be, phi, new V3()); return P.distanceTo(F) / (Math.abs(P.z - c * ca * ca) / Math.sin(be)); };
        const drawn = (d, n) => { let ok = true; for (let i = 0; i < n; i++) { const X = d.arr[3 * i], Y = d.arr[3 * i + 1], Z = d.arr[3 * i + 2]; if (Math.abs(X * X + Y * Y - M * M * Z * Z) > 1e-4 || Math.abs(Z * Math.cos(s.beta) - (X * WX + Y * WY) * Math.sin(s.beta) - offset(s.beta)) > 1e-4 || Math.abs(Z) > HC + 1e-4) ok = false; } return ok; };
        T.step(); o.starts_as_ellipse = s.kind === 'ellipse' && T.near(s.beta, 30 * DEG, 1e-9) && [0.3, 1.7, 3.1, 4.4].every(f => T.near(ratio(s.beta, f), s.e, 1e-9)) && s.e < 1;
        o.drawn_on_cone_and_plane = drawn(up, NU) && !s.lower && T.near(up.arr[0], up.arr[3 * NU - 3], 1e-5);
        T.dragTo(h, at(0.5 * DEG, new V3()).add(world(0, 0.4, 0, p))); T.step(); let round = true; for (let i = 0; i < NU; i++) if (!T.near(Math.hypot(up.arr[3 * i], up.arr[3 * i + 1]), M * D, 1e-5) || !T.near(up.arr[3 * i + 2], D, 1e-5)) round = false;
        o.level_is_circle = s.kind === 'circle' && s.e === 0 && round && T.near(across(h.p), 0) && T.near(h.p.distanceTo(world(X0, 0, D, p)), RH);
        T.press(0); T.press(0); o.parabola = s.kind === 'parabola' && T.near(s.e, 1, 1e-12) && cutZ(s.beta, 0) === null && T.near(ratio(s.beta, 2), 1, 1e-9) && T.near(up.arr[2], HC, 1e-4) && drawn(up, NU) && !s.lower;
        T.dragTo(h, at(SIDE + 1.2 * DEG, new V3())); T.step(); o.clicks_to_parabola = s.kind === 'parabola' && T.near(s.beta, SIDE, 1e-12);
        T.press(0); T.step(); o.hyperbola = s.kind === 'hyperbola' && s.e > 1 && s.lower && low.arr[2] < 0 && up.arr[2] > 0 && drawn(up, NU) && drawn(low, NL) && T.near(ratio(s.beta, 0.1), s.e, 1e-9) && T.near(ratio(s.beta, 3), s.e, 1e-9);
        T.dragTo(h, world(X0 + 0.5, 0, D - 1.5, new V3())); T.step(); o.upright_plane = T.near(s.beta, Math.PI / 2, 1e-9) && T.near(s.e, Math.hypot(1, M), 1e-9) && T.near(along(point(s.beta, 0, p)), X0, 1e-9) && T.near(along(point(s.beta, 2.5, p)), X0, 1e-9);
        return o;
      },
    };
  },
};
