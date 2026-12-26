import * as THREE from './lib/three.module.min.js';

const M = (color, rough = 0.95, metal = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

function makeLabelTexture(text, color) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.font = '900 88px "Archivo Black", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(text, 64, 68);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Stickman builder — shared rig for LEO and historical figures.
 * Faces +z by default. Returns articulated refs for animation.
 * opts: { shirt, sleeve, pants, shoes, sole, hair, skin,
 *         hoodie, glasses, cowlick, bag, chestLabel }
 */
export function buildStickman(opts = {}) {
  const o = Object.assign({
    shirt: 0x27272a, sleeve: 0x27272a, pants: 0x18181b,
    shoes: 0xffffff, sole: 0xd4d4d8, hair: 0x151515, skin: 0xffffff,
    hoodie: false, glasses: false, cowlick: false, bag: false, chestLabel: false,
  }, opts);

  const black = M(0x1a1a1e);
  const g = new THREE.Group();

  const pelvis = new THREE.Group(); pelvis.position.y = 0.95; g.add(pelvis);

  // torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.125, 0.55, 12), M(o.shirt));
  torso.position.y = 0.32; pelvis.add(torso);
  // shorts
  const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.158, 0.24, 12), M(o.pants));
  shorts.position.y = -0.06; pelvis.add(shorts);

  if (o.hoodie) {
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.055, 8, 14, Math.PI), M(o.sleeve));
    hood.position.set(0, 0.56, -0.05); hood.rotation.x = Math.PI / 2 + 0.4;
    pelvis.add(hood);
  }
  if (o.chestLabel) {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17),
      new THREE.MeshBasicMaterial({ map: makeLabelTexture('L', '#ffffff'), transparent: true }));
    pl.position.set(0.075, 0.40, 0.152); pelvis.add(pl);
  }
  if (o.bag) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.62, 0.02), M(0x2f80ed, 0.8));
    strap.position.set(0.02, 0.30, 0.148); strap.rotation.z = 0.62; pelvis.add(strap);
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.24, 0.09), M(0x2f80ed, 0.8));
    pouch.position.set(0.22, -0.02, 0.02); pelvis.add(pouch);
  }

  // ---- head ----
  const head = new THREE.Group(); head.position.y = 0.64; pelvis.add(head);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.10, 8), M(o.skin, 0.8));
  neck.position.y = 0.02; head.add(neck);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16), M(o.skin, 0.7));
  skull.position.y = 0.24; head.add(skull);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.168, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.44), M(o.hair, 0.9));
  hair.position.y = 0.265; head.add(hair);
  if (o.cowlick) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 8), M(o.hair));
    c.position.set(0.055, 0.42, 0.01); c.rotation.z = -0.6; head.add(c);
  }
  const eyeGeo = new THREE.SphereGeometry(0.028, 10, 8);
  const eyeL = new THREE.Mesh(eyeGeo, black);
  eyeL.scale.set(1, 1.45, 0.55); eyeL.position.set(-0.062, 0.26, 0.158); head.add(eyeL);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.062; head.add(eyeR);
  const browGeo = new THREE.BoxGeometry(0.075, 0.02, 0.02);
  const browL = new THREE.Mesh(browGeo, black);
  browL.position.set(-0.062, 0.335, 0.162); browL.rotation.z = 0.12; head.add(browL);
  const browR = browL.clone(); browR.position.x = 0.062; browR.rotation.z = -0.12; head.add(browR);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.013, 8, 12, Math.PI), black);
  mouth.position.set(0, 0.155, 0.162); mouth.rotation.z = Math.PI; head.add(mouth);
  if (o.glasses) {
    const rimGeo = new THREE.TorusGeometry(0.062, 0.012, 8, 16);
    const gl = new THREE.Mesh(rimGeo, black); gl.position.set(-0.062, 0.26, 0.172); head.add(gl);
    const gr = gl.clone(); gr.position.x = 0.062; head.add(gr);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.014, 0.014), black);
    bridge.position.set(0, 0.27, 0.172); head.add(bridge);
  }

  // ---- limbs ----
  function arm(side) {
    const sh = new THREE.Group(); sh.position.set(0.205 * side, 0.52, 0); pelvis.add(sh);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.046, 0.30, 10), M(o.sleeve));
    up.position.y = -0.15; sh.add(up);
    const el = new THREE.Group(); el.position.y = -0.30; sh.add(el);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.28, 10), black);
    fore.position.y = -0.14; el.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), M(o.skin, 0.8));
    hand.position.y = -0.30; el.add(hand);
    return [sh, el];
  }
  function leg(side) {
    const hip = new THREE.Group(); hip.position.set(0.098 * side, -0.16, 0); pelvis.add(hip);
    const th = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.34, 10), black);
    th.position.y = -0.17; hip.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.34; hip.add(kn);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.32, 10), black);
    sh.position.y = -0.16; kn.add(sh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.24), M(o.shoes, 0.8));
    shoe.position.set(0, -0.335, 0.05); kn.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.03, 0.25), M(o.sole, 0.9));
    sole.position.set(0, -0.39, 0.05); kn.add(sole);
    return [hip, kn];
  }
  const [armL, elbowL] = arm(-1);
  const [armR, elbowR] = arm(1);
  const [legL, kneeL] = leg(-1);
  const [legR, kneeR] = leg(1);

  return { root: g, pelvis, head, armL, armR, elbowL, elbowR, legL, legR, kneeL, kneeR, mouth, browL, browR };
}

// Standard looks — LOCKED character designs
export const LEO_OPTS = {
  shirt: 0xff8a1f, sleeve: 0xff8a1f, pants: 0x18181b,
  shoes: 0xffffff, sole: 0xd4d4d8, hair: 0x151515, skin: 0xffffff,
  hoodie: true, glasses: true, cowlick: true, bag: true, chestLabel: true,
};
export const ORVILLE_OPTS = {
  shirt: 0x8a93a5, sleeve: 0x8a93a5, pants: 0x2c2c30,
  shoes: 0x4a3f2f, sole: 0x2e2a24, hair: 0x2a2a2a, skin: 0xffffff,
};
export const WILBUR_OPTS = {
  shirt: 0x8c6e4a, sleeve: 0x8c6e4a, pants: 0x2c2c30,
  shoes: 0x4a3f2f, sole: 0x2e2a24, hair: 0x2a2a2a, skin: 0xffffff,
};
