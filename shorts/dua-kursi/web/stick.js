// Stickman rigs for "Dua Kursi di Rapat Kampung".
//
// Canonical card space: 520 x 700 units, feet on y = 652, drawn facing +x
// (facing: -1 mirrors). Every character is built from the same skeleton so the
// silhouettes stay consistent shot to shot.
//
// Locked features (must not change in any scene):
//   LEO   : round black glasses, orange #FF8A1F hoodie with a white "L", blue #2F80ED sling bag
//   DARMO : black peci, white koko shirt, green sarung over the right shoulder
//   BAGUS : denim #2C3E50 jacket, black trousers, black canvas backpack
//   ARIS  : flannel #C0392B shirt, light brown trousers, canvas holdall
import { INK } from './toon.js';

export const COL = {
  leo:   { top: '#FF8A1F', topDark: '#cf6a10', topLight: '#ffab55', pants: '#1d1d21', shoe: '#ffffff', sole: '#c2c2c4', bag: '#2F80ED', bagDark: '#1b5cc0' },
  darmo: { top: '#f7f4ec', topDark: '#d6cfbd', topLight: '#fffdf7', pants: '#23232c', shoe: '#2b2b33', sarung: '#1f7038', sarungDark: '#134d26' },
  bagus: { top: '#2C3E50', topDark: '#1b2836', topLight: '#3d5570', pants: '#191920', shoe: '#2a2826', pack: '#232124', packDark: '#121114' },
  aris:  { top: '#C0392B', topDark: '#7d2220', topLight: '#d8574a', pants: '#a5794a', shoe: '#43342a', bag: '#cdb993', bagDark: '#9d8760' },
};

const rad = (d) => d * Math.PI / 180;
const SKIN = '#ffffff';
const SK = { headR: 64, headCy: 218, neck: 292, shoulder: 302, shoulderX: 27, hip: 430, hipX: 13, foot: 652 };

// arm presets: [upperAngle, bend]  (0 = straight down, + = outward / forward)
export const ARM = {
  down: [14, -8], hang: [10, -4], hip: [26, -74], reach: [64, -18], grab: [92, -24], point: [88, -6],
  wave: [150, -20], up: [172, -8], beard: [22, -100], temple: [44, -122], belly: [18, -92],
  cup: [34, -92], behind: [-10, -14], shoulder: [48, -58], run: [52, -42], hold: [30, -70], pray: [56, -84],
};
export const LEG = { stand: [0, 0], stride: [16, -4], step: [26, -12], kneel: [46, -70], sit: [78, -78] };

const P = (x, y, a, L) => [x + Math.sin(rad(a)) * L, y + Math.cos(rad(a)) * L];

// limb: upper bone + lower bone. w = ink width, col = sleeve/trouser colour
const bone = (p, a, b, w, col) => {
  p.stroke([a, b], w, INK);
  if (col) p.stroke([a, b], w * 0.62, col);
};

export function stick(p, who, o = {}) {
  const C = COL[who] || COL.leo;
  const f = o.facing ?? 1;
  const walk = o.walk || 0;
  const tilt = o.headTilt || 0;
  const lean = o.lean || 0;
  const scaleY = o.squish || 1;
  const A = (k) => (typeof k === 'string' ? ARM[k] || ARM.down : k || ARM.down);

  // arms: left arm angles are mirrored so both hang outwards by default
  let aL = A(o.armL ?? 'down'), aR = A(o.armR ?? 'down');
  let lL = LEG[o.legL || 'stand'] || LEG.stand, lR = LEG[o.legR || 'stand'] || LEG.stand;
  if (walk) {
    const s = Math.sin(walk * Math.PI * 2);
    lL = [s * 24, -6 + s * 6]; lR = [-s * 24, -6 - s * 6];
    if (!o.armL) aL = [-s * 20, -8]; if (!o.armR) aR = [s * 20, -8];
  }

  p.g.save();
  if (f < 0) { p.g.translate(260, 0); p.g.scale(-1, 1); }
  p.g.translate(0, 0);
  if (scaleY !== 1) { p.g.translate(0, SK.foot * (1 - scaleY)); p.g.scale(1, scaleY); }

  const hipY = SK.hip + (o.duck || 0);
  const shY = SK.shoulder + (o.duck || 0) * 1.1;
  const headY = SK.headCy + (o.duck || 0) * 1.2;
  const shL = [260 - SK.shoulderX + lean, shY], shR = [260 + SK.shoulderX + lean, shY];
  const hipL = [260 - SK.hipX + lean * 0.4, hipY], hipR = [260 + SK.hipX + lean * 0.4, hipY];
  const headC = [260 + lean * 1.3, headY];

  const legs = () => {
    for (const [h, ang] of [[hipL, lL], [hipR, lR]]) {
      const kn = P(h[0], h[1], ang[0], 110), ft = P(kn[0], kn[1], ang[0] + ang[1], 108);
      bone(p, h, kn, 16, C.pants); bone(p, kn, ft, 15, C.pants);
      // shoe
      p.poly([[ft[0] - 20, ft[1] - 12], [ft[0] + 26, ft[1] - 12], [ft[0] + 30, ft[1] + 3], [ft[0] - 22, ft[1] + 3]], C.shoe, 7);
      p.poly([[ft[0] - 22, ft[1] + 2], [ft[0] + 30, ft[1] + 2], [ft[0] + 30, ft[1] + 11], [ft[0] - 23, ft[1] + 11]], C.sole, 6);
    }
  };
  const arm = (s, ang, col, sleeve) => {
    const el = P(s[0], s[1], ang[0], 84), hd = P(el[0], el[1], ang[0] + ang[1], 80);
    bone(p, s, el, 15, col); bone(p, el, hd, 14, col);
    if (sleeve === 'long') { p.stroke([el, hd], 9, col); }
    p.dot(hd[0], hd[1], 10, SKIN);
    return hd;
  };
  const torso = () => {
    const pts = [[shL[0] - 4, shL[1] - 8], [shR[0] + 4, shR[1] - 8], [hipR[0] + 12, hipR[1] + 10], [hipL[0] - 12, hipL[1] + 10]];
    p.poly(pts, C.top, 13);
    return pts;
  };

  if (who === 'leo') {
    p.stroke([[shL[0], shL[1] + 6], [hipR[0] + 6, hipR[1] + 6]], 12, C.bag);         // sling strap
    arm(shL, [-aL[0], aL[1]], INK, null); legs();
    torso();
    p.poly([[shL[0] - 10, shL[1] - 14], [shR[0] + 6, shR[1] - 16], [shR[0] - 2, shR[1] + 14], [shL[0] - 16, shL[1] + 18]], C.topDark, 10); // hood
    p.stroke([[hipL[0] + 2, hipY - 34], [hipR[0] - 2, hipY - 34]], 6, C.topDark);   // pocket
    p.stroke([[shL[0] + 26, shY + 6], [shL[0] + 28, shY + 40]], 5, '#fff3e0');      // drawstring
    p.stroke([[shR[0] - 26, shY + 6], [shR[0] - 28, shY + 40]], 5, '#fff3e0');
    // locked "L" on the left chest
    p.stroke([[shL[0] + 8, shY + 10], [shL[0] + 8, shY + 40]], 8, '#ffffff');
    p.stroke([[shL[0] + 8, shY + 40], [shL[0] + 24, shY + 40]], 8, '#ffffff');
    const hd = arm(shR, [aR[0], aR[1]], C.top, 'long');
    // sling bag on the right hip
    p.poly([[hipR[0] + 16, hipY - 16], [hipR[0] + 58, hipY - 10], [hipR[0] + 54, hipY + 34], [hipR[0] + 12, hipY + 28]], C.bag, 11);
    p.stroke([[hipR[0] + 20, hipY], [hipR[0] + 54, hipY + 6]], 6, C.bagDark);
    head(p, headC, tilt, o, () => glasses(p, headC, o));
    hair(p, headC, tilt, 'tuft');
    return p.g.restore(), hd;
  }

  if (who === 'darmo') {
    arm(shL, [-aL[0], aL[1]], C.top, 'long'); legs();
    // sarung over the right shoulder folds behind the torso
    p.poly([[shR[0] + 10, shR[1] - 18], [shR[0] + 34, shR[1] - 8], [hipR[0] + 6, hipY + 16], [hipR[0] - 22, hipY + 4]], C.sarungDark, 11);
    torso();
    p.stroke([[shL[0] - 4, shY + 12], [shL[0] - 4, hipY - 6]], 5, C.topDark);
    for (let i = 0; i < 4; i++) p.dot(shL[0] + 14, shY + 24 + i * 22, 3.6, '#c9c3b1');
    arm(shR, [aR[0], aR[1]], C.top, 'long');
    head(p, headC, tilt, o, null);
    peci(p, headC, tilt);
    return p.g.restore();
  }

  if (who === 'warga') {   // anonymous meeting-goer: same skeleton, plain clothes
    const col = o.col || '#5f6f57', dark = o.col2 || '#42503c';
    arm(shL, [-aL[0], aL[1]], col, 'long'); legs();
    const keep = C.top; C.top = col;
    torso();
    p.stroke([[shL[0] - 4, shY + 12], [shL[0] - 4, hipY - 6]], 5, dark);
    arm(shR, [aR[0], aR[1]], col, 'long');
    C.top = keep;
    head(p, headC, tilt, o, null);
    hair(p, headC, tilt, 'short');
    return p.g.restore();
  }

  if (who === 'bagus') {
    p.poly([[shL[0] - 26, shY + 4], [shL[0] + 4, shY - 2], [hipL[0] + 8, hipY + 14], [hipL[0] - 22, hipY + 20]], C.pack, 11); // backpack
    p.stroke([[shL[0] - 14, shY + 16], [hipL[0] - 10, hipY]], 5, C.packDark);
    arm(shL, [-aL[0], aL[1]], C.top, 'long'); legs();
    torso();
    p.poly([[shR[0] - 2, shY - 10], [shR[0] + 4, shY - 8], [hipR[0] + 10, hipY + 8], [hipR[0] - 6, hipY + 8]], C.topDark, 9); // jacket front panel
    p.stroke([[shL[0] + 4, shY + 12], [shL[0] + 4, hipY - 4]], 4, '#d8dde4');
    arm(shR, [aR[0], aR[1]], C.top, 'long');
    head(p, headC, tilt, o, null);
    hair(p, headC, tilt, 'short');
    return p.g.restore();
  }

  // ARIS
  arm(shL, [-aL[0], aL[1]], C.top, 'long'); legs();
  torso();
  for (let i = 0; i < 4; i++) p.stroke([[shL[0] - 6 + i * 18, shY - 2], [hipL[0] - 4 + i * 18, hipY + 8]], 2.6, C.topDark);
  for (let i = 0; i < 4; i++) p.stroke([[shL[0] - 2, shY + 12 + i * 26], [shR[0] + 2, shY + 8 + i * 26]], 2.6, C.topDark);
  const hd = arm(shR, [aR[0], aR[1]], C.top, 'long');
  head(p, headC, tilt, o, null);
  hair(p, headC, tilt, 'short');
  if (o.bag !== false) { // canvas holdall in the right hand
    p.stroke([hd, [hd[0] + 2, hd[1] + 20]], 6, C.bagDark);
    p.poly([[hd[0] - 22, hd[1] + 16], [hd[0] + 28, hd[1] + 16], [hd[0] + 24, hd[1] + 66], [hd[0] - 18, hd[1] + 66]], C.bag, 11);
    p.stroke([[hd[0] - 16, hd[1] + 34], [hd[0] + 22, hd[1] + 34]], 5, C.bagDark);
  }
  return p.g.restore();
}

// ---------- head & face ----------
function head(p, c, tilt, o, extra) {
  p.g.save();
  p.g.translate(c[0], c[1]); p.g.rotate(rad(tilt)); p.g.translate(-c[0], -c[1]);
  p.ell(c[0], c[1], SK.headR, SK.headR, '#ffffff', 12);
  const expr = o.expr || 'neutral';
  const ex = (o.look || 0) * 8;
  const shut = o.blink ? 1 : 0;
  const E = {
    neutral:   { eh: 16, ew: 8.5, brow: [0, 0], mt: 0.12 },
    curious:   { eh: 19, ew: 9, brow: [-5, 7], mt: 0.3 },
    tense:     { eh: 13, ew: 8, brow: [7, -6], mt: -0.5 },
    sad:       { eh: 15, ew: 8, brow: [-9, 5], mt: -0.7 },
    warm:      { eh: 13, ew: 8, brow: [-3, 3], mt: 0.65 },
    challenge: { eh: 14, ew: 8.5, brow: [8, -8], mt: 0.45 },
    shock:     { eh: 22, ew: 10, brow: [-10, -10], mt: 0 },
    whisper:   { eh: 12, ew: 8, brow: [3, 1], mt: 0.15 },
    wonder:    { eh: 21, ew: 9.5, brow: [-7, 5], mt: 0.35 },
  }[expr] || { eh: 16, ew: 8.5, brow: [0, 0], mt: 0.12 };

  if (shut) { // eyes closed: two arcs
    p.arc(c[0] - 24 + ex, c[1] - 2, 11, 7, 200, 340, 6);
    p.arc(c[0] + 24 + ex, c[1] - 2, 11, 7, 200, 340, 6);
  } else {
    p.ell(c[0] - 24 + ex, c[1] - 2, E.ew, E.eh, INK, 0);
    p.ell(c[0] + 24 + ex, c[1] - 2, E.ew, E.eh, INK, 0);
  }
  p.stroke([[c[0] - 38, c[1] - 32 + E.brow[0]], [c[0] - 10, c[1] - 36 + E.brow[0]]], 8, INK);
  p.stroke([[c[0] + 10, c[1] - 36 + E.brow[1]], [c[0] + 38, c[1] - 32 + E.brow[1]]], 8, INK);
  if (expr === 'shock') p.ell(c[0], c[1] + 32, 11, 14, INK, 0);
  else if (Math.abs(E.mt) > 0.18) p.arc(c[0], c[1] + 26, 22, Math.abs(E.mt) * 18, E.mt > 0 ? 15 : 200, E.mt > 0 ? 165 : 335, 7, INK);
  else p.stroke([[c[0] - 14, c[1] + 32], [c[0] + 14, c[1] + 32]], 6, INK);
  if (extra) extra();
  p.g.restore();
}

const glasses = (p, c, o) => {
  const ex = (o.look || 0) * 8;
  p.ell(c[0] - 24 + ex, c[1] - 2, 23, 23, null, 8);
  p.ell(c[0] + 24 + ex, c[1] - 2, 23, 23, null, 8);
  p.stroke([[c[0] - 4 + ex, c[1] - 3], [c[0] + 4 + ex, c[1] - 3]], 7, INK);
  p.stroke([[c[0] - 46 + ex, c[1] - 6], [c[0] - 62, c[1] - 14]], 6, INK);
  p.stroke([[c[0] + 46 + ex, c[1] - 6], [c[0] + 62, c[1] - 14]], 6, INK);
};

const hair = (p, c, tilt, kind) => {
  p.g.save();
  p.g.translate(c[0], c[1]); p.g.rotate(rad(tilt)); p.g.translate(-c[0], -c[1]);
  p.poly([[c[0] - 62, c[1] - 10], [c[0] - 56, c[1] - 44], [c[0] - 24, c[1] - 66], [c[0] + 18, c[1] - 66], [c[0] + 58, c[1] - 40], [c[0] + 62, c[1] - 8],
          [c[0] + 34, c[1] - 30], [c[0] - 4, c[1] - 34], [c[0] - 42, c[1] - 22]], '#16161a', 9);
  if (kind === 'tuft') p.poly([[c[0] + 14, c[1] - 62], [c[0] + 62, c[1] - 86], [c[0] + 46, c[1] - 50]], '#16161a', 8);
  p.g.restore();
};

const peci = (p, c, tilt) => {
  p.g.save();
  p.g.translate(c[0], c[1]); p.g.rotate(rad(tilt)); p.g.translate(-c[0], -c[1]);
  p.poly([[c[0] - 54, c[1] - 38], [c[0] - 48, c[1] - 70], [c[0] + 48, c[1] - 70], [c[0] + 54, c[1] - 38]], '#17171b', 10);
  p.stroke([[c[0] - 52, c[1] - 44], [c[0] + 52, c[1] - 44]], 6, '#2f2f39');
  p.g.restore();
};
