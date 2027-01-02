// town4 renderer: bake.json (bounce engine) -> three.js frames.
// Coordinate systems:
//   Blender world (bake): x right, y back (camera side +y), z up. Avatar faces +y at yaw 0.
//   Roblox rig space (avatar.json verts): x right, y up, -z forward.
//   three world: x right, y up, z toward camera default side... we map Blender (x,y,z) -> (x,z,-y).
//   three rig space == Roblox numeric coords (identity), because M=(x,z,-y) applied to Blender-converted
//   Roblox coords (x,-z,y) gives (x,y,z). Joint rotations: R_three = M * R_blender * M^-1.
import * as THREE from 'three';

const QS = new URLSearchParams(location.search);
const BAKE = QS.get('bake');
const SEG = parseInt(QS.get('seg') || '0', 10);
const W = parseInt(QS.get('w') || '540', 10);
const H = parseInt(QS.get('h') || '960', 10);
const ASSETS = QS.get('assets') || 'file:///tmp/town3js/assets/';
window.__errs = [];
window.addEventListener('error', e => { window.__errs.push(String(e.message)); });

// --------------------------------------------------------------- math helpers
const _v = new THREE.Vector3();
function convB(p) { return new THREE.Vector3(p[0], p[2], -p[1]); }         // Blender world -> three world
const Mmat = new THREE.Matrix4().set(1,0,0,0,  0,0,1,0,  0,-1,0,0,  0,0,0,1); // Blender axes -> three rig axes
const Minv = Mmat.clone().invert();
function eulerQuatB(e, order) {
  // anim._euler: XYZ -> Rz*Ry*Rx ; XZY -> Ry*Rz*Rx  (Blender space), then conjugate.
  const rx = new THREE.Matrix4().makeRotationX(e[0]);
  const ry = new THREE.Matrix4().makeRotationY(e[1]);
  const rz = new THREE.Matrix4().makeRotationZ(e[2]);
  let R;
  if (order === 'XZY') R = ry.multiply(rz).multiply(rx);
  else R = rz.multiply(ry).multiply(rx);
  const Rc = Mmat.clone().multiply(R).multiply(Minv);
  return new THREE.Quaternion().setFromRotationMatrix(Rc);
}
function rng(seed) { // deterministic pseudo-random
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// --------------------------------------------------------------- canvas textures
function canvasTex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function studTexture(base, stud, dark) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  const R = rng(7);
  for (let i = 0; i < 900; i++) { // speckle
    g.fillStyle = R() > 0.5 ? dark : stud;
    g.globalAlpha = 0.05 + R() * 0.06;
    g.fillRect(R() * 256, R() * 256, 2, 2);
  }
  g.globalAlpha = 1;
  const n = 8, cell = 256 / n, r = cell * 0.30;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = (i + 0.5) * cell, y = (j + 0.5) * cell;
    g.fillStyle = stud;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.20)';
    g.beginPath(); g.arc(x - r * 0.3, y - r * 0.35, r * 0.55, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  }
  const t = canvasTex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function radialSprite(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return canvasTex(c, false);
}
function sparkleTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.translate(64, 64);
  const gr = g.createRadialGradient(0, 0, 2, 0, 0, 30);
  gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(1, 'rgba(255,240,180,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,240,0.95)';
  g.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    g.moveTo(Math.cos(a) * 60, Math.sin(a) * 60);
    g.lineTo(Math.cos(a + 0.22) * 9, Math.sin(a + 0.22) * 9);
    g.lineTo(Math.cos(a + Math.PI / 2) * 60 * 0, 0);
  }
  // 4-point star via path
  g.beginPath();
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, rr = i % 2 === 0 ? 58 : 11;
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < 8; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath(); g.fill();
  return canvasTex(c, false);
}
function skyTexture(night) {
  const c = document.createElement('canvas'); c.width = 32; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  if (night) {
    gr.addColorStop(0, '#070b1d'); gr.addColorStop(0.55, '#101c3d'); gr.addColorStop(0.8, '#24365e'); gr.addColorStop(1, '#3d4f73');
  } else {
    gr.addColorStop(0, '#5fa8e8'); gr.addColorStop(0.5, '#8ec9f2'); gr.addColorStop(0.8, '#bfe4fb'); gr.addColorStop(1, '#dff2fd');
  }
  g.fillStyle = gr; g.fillRect(0, 0, 32, 256);
  if (night) {
    const R = rng(42); g.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(R() * 32, R() * 150, 0.7, 0, 7); g.fill(); }
  }
  const t = canvasTex(c);
  return t;
}

// --------------------------------------------------------------- textures loading
const texLoader = new THREE.TextureLoader();
const texCache = new Map();
async function loadTex(url) {
  if (texCache.has(url)) return texCache.get(url);
  const t = await texLoader.loadAsync(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(url, t);
  return t;
}
async function fetchJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('fetch failed ' + url + ' ' + r.status);
  return r.json();
}
async function loadImageEl(url) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = url;
  });
}

// --------------------------------------------------------------- avatar builder
function geometryFrom(g) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(g.verts.length * 3);
  g.verts.forEach((v, i) => { pos[i * 3] = v[0]; pos[i * 3 + 1] = v[1]; pos[i * 3 + 2] = v[2]; });
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (g.normals && g.normals.length === g.verts.length) {
    const nor = new Float32Array(g.normals.length * 3);
    g.normals.forEach((v, i) => { nor[i * 3] = v[0]; nor[i * 3 + 1] = v[1]; nor[i * 3 + 2] = v[2]; });
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  } else geo.computeVertexNormals();
  if (g.uvs) {
    const uv = new Float32Array(g.uvs.length * 2);
    g.uvs.forEach((u, i) => { uv[i * 2] = u[0]; uv[i * 2 + 1] = 1.0 - u[1]; });
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  const idx = [];
  for (const f of g.faces) idx.push(f[0], f[1], f[2]);
  geo.setIndex(idx);
  return geo;
}
const stdMat = (opts) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.62, metalness: 0.0 }, opts));

async function buildAvatar(avatarName) {
  const dir = ASSETS + 'avatars_classic/' + avatarName + '/';
  const data = await fetchJSON(dir + 'avatar.json');
  const root = new THREE.Group();
  const parts = {}, joints = {};
  const bodyTexCache = {};
  async function bodyMat(tex) {
    if (!bodyTexCache[tex]) bodyTexCache[tex] = stdMat({ map: await loadTex(dir + tex) });
    return bodyTexCache[tex];
  }
  // head material: skin colour + face decal composited on canvas
  const headPart = Object.values(data.parts).find(p => !(p.texture === 'body.png' || p.texture.startsWith('limb_')));
  const skin = headPart && headPart.color ? headPart.color : [0.96, 0.80, 0.65];
  const skinCss = `rgb(${Math.round(skin[0] * 255)},${Math.round(skin[1] * 255)},${Math.round(skin[2] * 255)})`;
  const faceCache = new Map();
  async function faceTexture(faceName) {
    const key = faceName || '__own__';
    if (faceCache.has(key)) return faceCache.get(key);
    const url = faceName ? ASSETS + 'generated/faces/' + faceName + '.png' : dir + (headPart ? headPart.texture : 'face.png');
    const img = await loadImageEl(url);
    const c = document.createElement('canvas'); c.width = img.width || 256; c.height = img.height || 256;
    const g = c.getContext('2d');
    g.fillStyle = skinCss; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    const t = canvasTex(c);
    faceCache.set(key, t);
    return t;
  }
  const headMat = stdMat({ map: await faceTexture(null), roughness: 0.62 });
  let curFace = null;
  async function setFace(fn) {
    if ((fn || null) === curFace) return;
    curFace = fn || null;
    try { headMat.map = await faceTexture(curFace); headMat.needsUpdate = true; }
    catch (e) { /* keep previous */ }
  }

  const order = Object.keys(data.parts).sort((a, b) =>
    ((data.parts[a].parent !== null) - (data.parts[b].parent !== null)) || (a === 'Torso' ? -1 : 1));
  for (const pname of order) {
    const p = data.parts[pname];
    const isHead = !(p.texture === 'body.png' || p.texture.startsWith('limb_'));
    const mat = isHead ? headMat : await bodyMat(p.texture);
    const joint = new THREE.Group();
    const mesh = new THREE.Mesh(geometryFrom(p), mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    if (p.parent === null) {
      joint.position.set(p.center[0], p.center[1] + 3.0, p.center[2]);
      joint.add(mesh);
      root.add(joint);
    } else {
      joint.position.set(p.pivot[0], p.pivot[1], p.pivot[2]);
      mesh.position.set(p.center[0] - p.pivot[0], p.center[1] - p.pivot[1], p.center[2] - p.pivot[2]);
      joint.add(mesh);
      parts[p.parent].add(joint);
    }
    parts[pname] = mesh; joints[pname] = joint;
  }
  for (const a of (data.accessories || [])) {
    let mat;
    if (a.texture) {
      const tex = await loadTex(dir + a.texture);
      mat = stdMat({ map: tex, roughness: 0.7 });
      if (a.tint && (Math.abs(a.tint[0] - 1) > 0.01 || Math.abs(a.tint[1] - 1) > 0.01 || Math.abs(a.tint[2] - 1) > 0.01))
        mat.color.setRGB(a.tint[0], a.tint[1], a.tint[2], THREE.SRGBColorSpace);
    } else {
      mat = stdMat({ color: new THREE.Color().setRGB(a.tint[0], a.tint[1], a.tint[2], THREE.SRGBColorSpace), roughness: 0.7 });
    }
    const m = new THREE.Mesh(geometryFrom(a), mat);
    m.castShadow = true;
    if (parts[a.part]) parts[a.part].add(m);
  }
  // head top height in rig units (for floaters): approximate from Head joint world after build: use bbox
  const headMesh = parts['Head'];
  let headTopY = 5.3;
  if (headMesh) {
    headMesh.geometry.computeBoundingBox();
    const bb = headMesh.geometry.boundingBox;
    headTopY = 5.2 + (bb.max.y + bb.min.y) / 2;
  }
  return {
    root, parts, joints, headMat, setFace, headTopY, avatarName,
    faceQueue: Promise.resolve(),
    applyFace(fn) { this.faceQueue = this.faceQueue.then(() => setFace(fn)); },
  };
}

// --------------------------------------------------------------- prop builders (rig space: y up, forward -z, base at origin)
function box(w, h, d, color, x = 0, y = 0, z = 0, opts = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
    opts.mat || stdMat({ color: new THREE.Color(opts.colorHex || color), roughness: opts.rough ?? 0.75, metalness: opts.metal ?? 0 }));
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function grp(...children) { const g = new THREE.Group(); children.forEach(c => g.add(c)); return g; }

const JS_PROPS = {
  bread() { // roti: golden loaf with scored top
    const g = new THREE.Group();
    const crust = '#c98a4b', soft = '#eda95e';
    g.add(box(1.25, 0.5, 0.62, crust, 0, 0.28, 0));
    g.add(box(1.05, 0.22, 0.5, soft, 0, 0.56, 0));
    for (let i = -1; i <= 1; i++) {
      const s = box(0.34, 0.05, 0.12, '#f7d9a8', i * 0.33, 0.68, 0);
      s.rotation.z = 0.5; g.add(s);
    }
    return g;
  },
  bag() { // tas ransel Leo: blue backpack
    const g = new THREE.Group();
    g.add(box(0.95, 1.15, 0.5, '#3b6fe0', 0, 0.6, 0));
    g.add(box(0.99, 0.3, 0.54, '#2b52b8', 0, 1.1, 0));           // flap band
    g.add(box(0.6, 0.55, 0.14, '#2b52b8', 0, 0.45, -0.3));     // front pocket (forward -z)
    g.add(box(0.62, 0.18, 0.06, '#c9ccd4', 0, 0.62, -0.38));   // pocket zip stripe
    g.add(box(0.16, 0.75, 0.06, '#27407c', -0.24, 0.62, 0.28)); // straps (back +z)
    g.add(box(0.16, 0.75, 0.06, '#27407c', 0.24, 0.62, 0.28));
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 14, Math.PI), stdMat({ color: 0x27407c, roughness: 0.8 }));
    handle.position.set(0, 1.28, 0); handle.castShadow = true; g.add(handle);
    return g;
  },
  cookie() {
    const g = new THREE.Group();
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 20), stdMat({ color: 0xc98a4b, roughness: 0.9 }));
    c.position.y = 0.06; c.castShadow = true; g.add(c);
    const R = rng(3);
    for (let i = 0; i < 5; i++) g.add(box(0.07, 0.04, 0.07, '#3b2314', (R() - 0.5) * 0.35, 0.13, (R() - 0.5) * 0.35));
    return g;
  },
  mug() {
    const g = new THREE.Group();
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.5, 18), stdMat({ color: 0xe14b4b, roughness: 0.5 }));
    c.position.y = 0.25; c.castShadow = true; g.add(c);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 14, Math.PI), stdMat({ color: 0xe14b4b, roughness: 0.5 }));
    h.position.set(0.3, 0.25, 0); h.rotation.z = -Math.PI / 2; h.castShadow = true; g.add(h);
    return g;
  },
  phone() {
    const g = new THREE.Group();
    g.add(box(0.55, 0.98, 0.12, '#15161a', 0, 0.5, 0, { rough: 0.35 }));
    const scr = box(0.46, 0.84, 0.03, '#7dd3fc', 0, 0.5, -0.07, { rough: 0.2 });
    scr.material = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x3d7ea6, emissiveIntensity: 0.9, roughness: 0.25 });
    g.add(scr);
    return g;
  },
};
// grip transforms in three rig space per held item (converted from propinfo Blender values; tuned visually)
const GRIPS = {
  bread: { loc: [0, -0.2, -1.75], rotY: 0 },
  bag: { loc: [0, -0.55, -1.9], rotY: 0 },
  cookie: { loc: [0, 0.1, -1.8], rotY: 0 },
  mug: { loc: [0, -0.35, -1.8], rotY: 0 },
  phone: { loc: [0, -0.75, -1.65], rotY: 0 },
};
function gripQuat() { // default propinfo hold_rot (-90,0,0) Blender -> about three X axis by -90 deg keeps arm-forward items upright
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
}

// --------------------------------------------------------------- creatures (rig space, forward -z)
function buildCat() {
  const g = new THREE.Group();
  const white = stdMat({ color: 0xf8f6f1, roughness: 0.95 });
  const pink = stdMat({ color: 0xf2a7bb, roughness: 0.8 });
  const dark = stdMat({ color: 0x2c2c34, roughness: 0.4 });
  const W = (w, h, d, x, y, z, mat = white) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
  };
  // body (sitting-ish kitten): haunches + chest
  W(0.52, 0.42, 0.62, 0, 0.34, 0.1);
  W(0.46, 0.4, 0.3, 0, 0.3, -0.32);
  const head = new THREE.Group(); head.position.set(0, 0.62, -0.42); g.add(head);
  const hm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.4, 0.42), white); hm.castShadow = true; head.add(hm);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 4), white);
    ear.position.set(sx * 0.15, 0.27, 0.02); ear.rotation.y = Math.PI / 4; ear.castShadow = true; head.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 4), pink);
    inner.position.set(sx * 0.15, 0.26, -0.05); inner.rotation.y = Math.PI / 4; head.add(inner);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.03), stdMat({ color: 0x2f7d3a, roughness: 0.25 }));
    eye.position.set(sx * 0.11, 0.03, -0.215); head.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.03), pink);
  nose.position.set(0, -0.05, -0.22); head.add(nose);
  // front legs
  W(0.12, 0.34, 0.12, -0.14, 0.17, -0.38);
  W(0.12, 0.34, 0.12, 0.14, 0.17, -0.38);
  // haunch feet
  W(0.16, 0.12, 0.26, -0.24, 0.06, -0.18);
  W(0.16, 0.12, 0.26, 0.24, 0.06, -0.18);
  // tail: pivot at rear, curls up
  const tail = new THREE.Group(); tail.position.set(0, 0.42, 0.42); g.add(tail);
  const tm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.1), white);
  tm.position.set(0, 0.24, 0.08); tm.rotation.x = 0.5; tm.castShadow = true; tail.add(tm);
  g.userData.parts = { tail, head };
  return g;
}
function buildCreature(style) {
  if (style === 'cat') return buildCat();
  // fallback: simple blob
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 1.0), stdMat({ color: 0xffffff }));
  m.position.y = 0.4; g.add(m);
  return g;
}

// --------------------------------------------------------------- sets (three world coords; back = +z)
const SET_LOOK = {
  baseplate: 'day', baseplate_night: 'night', driveway: 'day', park: 'day',
  school_front: 'day', school_hall: 'hall', school_hall_night: 'hall_night',
  cafeteria: 'hall', bedroom: 'room',
};
const SET_GROUND = {
  baseplate: ['#69b83e', '#57a934', '#7cc94f'], baseplate_night: ['#2e4a26', '#27401f', '#37592c'],
  driveway: ['#b7b2bd', '#a5a09e', '#c6c1c9'], park: ['#69b83e', '#57a934', '#7cc94f'],
  school_front: ['#b7b2bd', '#a5a09e', '#c6c1c9'], school_hall: ['#cfc8bd', '#bfb8ab', '#ddd6c9'],
  school_hall_night: ['#5a5f74', '#4b5064', '#686e84'], cafeteria: ['#cfc8bd', '#bfb8ab', '#ddd6c9'],
  bedroom: ['#b08a5e', '#9c7a52', '#bf9a6e'],
};
function voxelPine(scale = 1) {
  const g = new THREE.Group();
  const trunk = box(0.5, 1.2, 0.5, '#7a4a2b', 0, 0.6, 0); g.add(trunk);
  const cols = ['#2e7d32', '#388e3c', '#43a047'];
  [[2.6, 1.3, 1.8], [2.0, 1.3, 3.1], [1.4, 1.3, 4.4]].forEach(([w, h, y], i) => {
    g.add(box(w, h, w, cols[i], 0, y, 0));
  });
  g.scale.setScalar(scale);
  return g;
}
function blockHouse(w, h, d, color, roofColor) {
  const g = new THREE.Group();
  g.add(box(w, h, d, color, 0, h / 2, 0));
  const roofH = h * 0.45;
  const slabL = box(w * 0.72, 0.25, d * 1.12, roofColor);
  slabL.position.set(-w * 0.24, h + roofH * 0.42, 0); slabL.rotation.z = 0.62; g.add(slabL);
  const slabR = box(w * 0.72, 0.25, d * 1.12, roofColor);
  slabR.position.set(w * 0.24, h + roofH * 0.42, 0); slabR.rotation.z = -0.62; g.add(slabR);
  g.add(box(w * 0.24, h * 0.5, 0.15, '#5a3d24', -w * 0.25, h * 0.25, -d / 2 - 0.05));
  g.add(box(w * 0.2, h * 0.28, 0.12, '#9fd8f2', w * 0.22, h * 0.55, -d / 2 - 0.05, { rough: 0.3 }));
  g.add(box(w * 0.2, h * 0.28, 0.12, '#9fd8f2', -w * 0.22, h * 0.72, -d / 2 - 0.05, { rough: 0.3 }));
  return g;
}
function buildSet(name, look) {
  const g = new THREE.Group();
  const night = look === 'night' || look === 'hall_night';
  const [base, dark, light] = SET_GROUND[name] || SET_GROUND.baseplate;
  const tex = studTexture(base, light, dark);
  tex.repeat.set(46, 46);
  const groundMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(368, 368), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  g.add(ground);
  const R = rng([...name].reduce((a, c) => a + c.charCodeAt(0), 0) * 131 + 7);
  const clearStage = (x, z) => !(Math.abs(x) < 15 && z > -10 && z < 9);
  // backdrop buildings behind actors (+z three == Blender -y)
  if (name !== 'bedroom' && !name.includes('hall') && name !== 'cafeteria') {
    const palette = ['#d9c9a8', '#c9d4e8', '#e8c9c9', '#cfe8c9', '#e8d9b0', '#b8c4d8'];
    for (let i = 0; i < 9; i++) {
      const x = -52 + i * 13 + (R() - 0.5) * 4;
      const z = 24 + R() * 14;
      const h = 7 + R() * 11, w = 8 + R() * 5, d = 7 + R() * 3;
      const b = box(w, h, d, palette[i % palette.length], x, h / 2, z, { rough: 0.9 });
      g.add(b);
      const win = new THREE.MeshStandardMaterial({ color: night ? 0xffd27a : 0x9fd8f2, emissive: night ? 0xffb84d : 0x000000, emissiveIntensity: night ? 1.4 : 0, roughness: 0.4 });
      for (let wy = 1.6; wy < h - 1; wy += 2.4) for (let wx = -w / 2 + 1.6; wx < w / 2 - 1; wx += 2.6) {
        if (R() < (night ? 0.45 : 0.7)) {
          const wm = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.5), win);
          wm.position.set(x + wx, wy, z - d / 2 - 0.06); wm.rotation.y = Math.PI; g.add(wm);
        }
      }
    }
    // houses to the sides
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
      const x = sx * (20 + i * 9 + R() * 3), z = -4 + i * 7 + R() * 3;
      const hs = blockHouse(7 + R() * 2, 4.5 + R() * 1.5, 6, palette[(i + 2) % palette.length], '#8a4b38');
      hs.position.set(x, 0, z); hs.rotation.y = sx * (Math.PI / 2) * (R() * 0.3 + 0.85);
      g.add(hs);
    }
  }
  // trees
  for (let i = 0; i < 26; i++) {
    const x = (R() - 0.5) * 110, z = -14 + R() * 48;
    if (!clearStage(x, z)) continue;
    const t = voxelPine(0.9 + R() * 0.7);
    t.position.set(x, 0, z); t.rotation.y = R() * 6.28;
    g.add(t);
  }
  // set-specific ground dressing
  if (name === 'park') {
    const path = new THREE.Mesh(new THREE.PlaneGeometry(300, 6), stdMat({ color: 0xbdb6ab, roughness: 0.95 }));
    path.rotation.x = -Math.PI / 2; path.position.set(0, 0.02, 0); path.receiveShadow = true; g.add(path);
    for (const sx of [-14, 14]) {
      const bench = grp(box(3.4, 0.18, 0.9, '#8a5a3c', 0, 0.95, 0), box(3.4, 0.7, 0.15, '#8a5a3c', 0, 1.45, 0.42),
        box(0.18, 0.9, 0.8, '#4a4a52', -1.4, 0.45, 0), box(0.18, 0.9, 0.8, '#4a4a52', 1.4, 0.45, 0));
      bench.position.set(sx, 0, 2.8); bench.rotation.y = sx > 0 ? Math.PI : 0; g.add(bench);
    }
  }
  if (name === 'school_front') {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(300, 11), stdMat({ color: 0x4a4a52, roughness: 0.95 }));
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0.015, 15.5); road.receiveShadow = true; g.add(road);
    for (let i = -14; i <= 14; i++) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.35), stdMat({ color: 0xf2e9c9, roughness: 0.9 }));
      dash.rotation.x = -Math.PI / 2; dash.position.set(i * 4, 0.03, 15.5); g.add(dash);
    }
  }
  if (name === 'driveway') {
    const drive = new THREE.Mesh(new THREE.PlaneGeometry(15, 26), stdMat({ color: 0xbdb6ab, roughness: 0.95 }));
    drive.rotation.x = -Math.PI / 2; drive.position.set(0, 0.015, 6); drive.receiveShadow = true; g.add(drive);
    const house = blockHouse(14, 7, 8, '#e8dcc0', '#9c5a44');
    house.position.set(-3, 0, 17); g.add(house);
  }
  return g;
}

// --------------------------------------------------------------- text sprites (floating numbers etc.)
function makeTextSprite(w = 256, h = 160) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = canvasTex(c);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(2.6, 2.6 * h / w, 1);
  const api = {
    sprite: sp, canvas: c, tex,
    set(text, { color = '#ffffff', glow = 'rgba(80,180,255,0.9)', size = 92, stroke = 'rgba(10,20,40,0.85)', weight = 900 } = {}) {
      const g = c.getContext('2d');
      g.clearRect(0, 0, w, h);
      g.font = `${weight} ${size}px 'Arial Black', Arial, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = glow; g.shadowBlur = 26;
      g.strokeStyle = stroke; g.lineWidth = size * 0.16;
      g.strokeText(text, w / 2, h / 2 + 2);
      g.fillStyle = color;
      g.fillText(text, w / 2, h / 2 + 2);
      g.shadowBlur = 0;
      g.strokeText(text, w / 2, h / 2 + 2);
      tex.needsUpdate = true;
    },
    clear() { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); tex.needsUpdate = true; },
  };
  return api;
}

// --------------------------------------------------------------- effects (dust / sparkle / impact)
function buildEffects(effects) {
  const dustTex = radialSprite('rgba(214,200,175,0.85)', 'rgba(214,200,175,0)');
  const sparkTex = sparkleTexture();
  const items = [];
  const group = new THREE.Group();
  (effects || []).forEach((e, ei) => {
    const R = rng(1000 + ei * 37);
    const n = Math.min(24, e.n || 6);
    const sp = [];
    for (let i = 0; i < n; i++) {
      const isSpark = e.kind === 'sparkle';
      const mat = new THREE.SpriteMaterial({
        map: isSpark ? sparkTex : dustTex, transparent: true, depthWrite: false,
        opacity: 0, color: isSpark ? 0xffe9a8 : 0xffffff,
      });
      const s = new THREE.Sprite(mat);
      const ang = R() * Math.PI * 2, rad = (R() - 0.2) * (e.spread || 1);
      const p = convB(e.pos || [0, 0, 0]);
      s.position.set(p.x + Math.cos(ang) * rad, p.y + (e.pos?.[2] || 0) * 0 + (R() * 0.6) + (e.kind === 'sparkle' ? 2.5 : 0.3), p.z + Math.sin(ang) * rad);
      if (e.pos) s.position.y = convB([e.pos[0], e.pos[1], e.pos[2] || 0]).y + (R() * 0.6) + (e.kind === 'sparkle' ? 1.5 : 0.2);
      s.visible = false;
      group.add(s);
      sp.push({ s, phase: R() * 6.28, speed: 0.7 + R() * 0.6 });
    }
    items.push({ e, sprites: sp });
  });
  return {
    group,
    update(t) {
      for (const { e, sprites } of items) {
        const age = t - (e.t || 0);
        const dur = e.kind === 'sparkle' ? 0.7 : 0.55;
        const on = age >= 0 && age <= dur;
        for (const { s, phase, speed } of sprites) {
          s.visible = on;
          if (!on) continue;
          const k = age / dur;
          const sc = (e.size || 0.5) * (0.7 + k * 1.8) * speed;
          s.scale.set(sc, sc, 1);
          s.material.opacity = (e.kind === 'sparkle' ? 0.95 : 0.55) * (1 - k) * (k < 0.15 ? k / 0.15 : 1);
          s.material.rotation = phase + age * 2;
        }
      }
    },
  };
}

// --------------------------------------------------------------- prop path interpolation (Blender keys)
function propPathObj(p) {
  const keys = p.path || [];
  const at = (t) => {
    if (!keys.length) return null;
    if (t <= keys[0][0]) return keys[0];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (t >= a[0] && t <= b[0]) {
        const k = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 0;
        const out = a.slice();
        for (let j = 1; j < Math.max(a.length, b.length); j++) out[j] = (a[j] ?? b[j] ?? 0) + ((b[j] ?? a[j] ?? 0) - (a[j] ?? b[j] ?? 0)) * k;
        return out;
      }
    }
    return keys[keys.length - 1];
  };
  return at;
}

// --------------------------------------------------------------- main
async function main() {
  const bake = await fetchJSON(BAKE);
  const fps = bake.fps || 24;
  const frames = bake.frames;
  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const look = (bake.look && SET_LOOK[bake.look] !== undefined ? bake.look : null) || bake.look || SET_LOOK[bake.set] || 'day';
  const night = look === 'night' || look === 'hall_night' || bake.set === 'baseplate_night';
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 12),
    new THREE.MeshBasicMaterial({ map: skyTexture(night), side: THREE.BackSide, fog: false }));
  scene.add(sky);
  scene.fog = new THREE.Fog(night ? 0x27334f : 0xbfe0f5, 70, 260);

  const hemi = new THREE.HemisphereLight(night ? 0x5f74b8 : 0xd8efff, night ? 0x22301e : 0x7fae5a, night ? 0.55 : 1.05);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(night ? 0xaac4ff : 0xfff1d6, night ? 0.85 : 2.6);
  sun.position.set(night ? -18 : -26, night ? 30 : 38, night ? -10 : -20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -38; sun.shadow.camera.right = 38;
  sun.shadow.camera.top = 38; sun.shadow.camera.bottom = -38;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 140;
  sun.shadow.bias = -0.0006;
  scene.add(sun); scene.add(sun.target);
  const fill = new THREE.DirectionalLight(night ? 0x6f87c9 : 0xcfe6ff, night ? 0.35 : 0.5);
  fill.position.set(18, 20, -30);
  scene.add(fill);

  scene.add(buildSet(bake.set || 'baseplate', look));

  const camera = new THREE.PerspectiveCamera(60, W / H, 0.1, 900);

  // actors
  const rigs = {};
  for (const [name, avatar] of Object.entries(bake.actors || {})) {
    const rig = await buildAvatar(avatar);
    rigs[name] = rig;
    scene.add(rig.root);
  }
  const JOINT_ORDER = bake.joint_order || {};

  // held items
  const heldItems = []; // {objs:[], t0, t1, actor}
  for (const [aname, items] of Object.entries(bake.held || {})) {
    const rig = rigs[aname];
    const armPart = rig && rig.parts['Right Arm'];
    if (!armPart) continue;
    for (const [kind, t0, t1] of items) {
      const builder = JS_PROPS[kind];
      if (!builder) { window.__errs.push('no JS prop builder for held: ' + kind); continue; }
      const item = builder();
      const grip = GRIPS[kind] || { loc: [0, -0.3, -1.8] };
      item.position.set(grip.loc[0], grip.loc[1], grip.loc[2]);
      item.quaternion.copy(gripQuat());
      if (grip.rotY) item.rotateY(grip.rotY);
      armPart.add(item);
      heldItems.push({ objs: [item], t0, t1, actor: aname });
    }
  }

  // placed props
  const propUpdaters = [];
  for (const p of (bake.props || [])) {
    let obj = null;
    if (p.kind === 'box') {
      const sz = p.size || [1, 1, 1];
      obj = box(sz[0], sz[2], sz[1], p.color || '#999999');
      obj.geometry.translate(0, sz[2] / 2, 0); // bake pos z is the BOTTOM of the box
      obj.material = stdMat({ color: new THREE.Color(p.color || '#999999'), roughness: 0.85 });
    } else if (p.kind === 'lib') {
      const b = JS_PROPS[p.prop];
      if (!b) { window.__errs.push('no JS prop builder: ' + p.prop); continue; }
      obj = b();
    } else if (p.kind === 'turkey') {
      obj = buildCreature(p.style || 'dog');
    } else if (p.kind === 'sign') {
      continue; // set signs handled by dressing if needed
    } else {
      window.__errs.push('unsupported prop kind: ' + p.kind);
      continue;
    }
    const at = propPathObj(p);
    const basePos = p.pos || [0, 0, 0];
    const baseYaw = p.yaw || 0;
    const baseScale = p.scale || 1;
    const applyAt = (key) => {
      if (!key) { obj.position.copy(convB(basePos)); obj.rotation.set(0, baseYaw * 180 / Math.PI * 0 + baseYaw, 0); obj.scale.setScalar(baseScale); return; }
      obj.position.copy(convB([key[1], key[2], key[4] ?? basePos[2]]));
      obj.rotation.set(0, key[3] || 0, 0);
      if (key[5]) obj.rotateX(key[5]); // pitch (Blender x-rot) approx about three x
      const sc = key.length > 6 ? key[6] : baseScale;
      obj.scale.setScalar(sc);
    };
    // NOTE: bake path yaw is in RADIANS already for creatures? Blender prop(): rotation_euler z = radians(pyaw) -> pyaw in degrees.
    // bake frame actor yaw is radians. For prop path we assume degrees (see sets.prop) -- handle: if path present treat yaw as degrees.
    const applyAtDeg = (key) => {
      if (!key) { obj.position.copy(convB(basePos)); obj.rotation.set(0, THREE.MathUtils.degToRad(baseYaw), 0); obj.scale.setScalar(baseScale); return; }
      obj.position.copy(convB([key[1], key[2], key[4] ?? basePos[2]]));
      obj.rotation.set(0, THREE.MathUtils.degToRad(key[3] || 0), 0);
      if (key[5]) obj.rotateX(THREE.MathUtils.degToRad(key[5]));
      const sc = key.length > 6 ? key[6] : baseScale;
      obj.scale.setScalar(sc);
    };
    if (p.kind === 'box') { applyAtDeg(null); }
    scene.add(obj);
    if (keys0(p)) propUpdaters.push((t) => applyAtDeg(at(t)));
    else if (p.kind === 'turkey' && obj.userData.parts) { /* idle below */ }
  }
  function keys0(p) { return p.path && p.path.length; }

  // creature idle animation refs
  const creatures = [];
  scene.traverse(o => { if (o.userData && o.userData.parts && o.userData.parts.tail) creatures.push(o); });

  // effects
  const effects = buildEffects(bake.effects || []);
  scene.add(effects.group);

  // dressing (clip-specific)
  let dressing = null;
  try {
    const mod = await import('./dressing.js');
    if (mod && typeof mod.buildScene === 'function') {
      dressing = mod.buildScene(SEG, {
        THREE, scene, rigs, bake, convB, box, stdMat, grp, makeTextSprite,
        studTexture, voxelPine, blockHouse, JS_PROPS, rng, look, night,
        loadTex: (rel) => loadTex(ASSETS + rel),
      }) || null;
      if (dressing && dressing.group) scene.add(dressing.group);
    }
  } catch (e) { window.__errs.push('dressing: ' + e.message); }

  const _target = new THREE.Vector3();
  const _right = new THREE.Vector3(), _up = new THREE.Vector3();
  let lastFace = {};

  function applyFrame(i) {
    const fr = frames[Math.max(0, Math.min(frames.length - 1, i))];
    const t = fr.t !== undefined ? fr.t : i / fps;
    for (const [name, st] of Object.entries(fr.actors || {})) {
      const rig = rigs[name];
      if (!rig) continue;
      rig.root.visible = st.vis !== false;
      rig.root.position.copy(convB(st.loc));
      rig.root.rotation.set(0, st.yaw || 0, 0);
      const girth = st.girth || 0;
      rig.root.scale.set(1 + 0.1 * girth, 1, 1 + 0.12 * girth);
      for (const [part, e] of Object.entries(st.joints || {})) {
        const j = rig.joints[part];
        if (j) j.quaternion.copy(eulerQuatB(e, JOINT_ORDER[part] || 'XYZ'));
      }
      const fn = st.face || null;
      if (lastFace[name] !== fn) { lastFace[name] = fn; rig.applyFace(fn); }
    }
    for (const h of heldItems) {
      const on = t >= h.t0 - 1e-4 && t <= h.t1 + 1e-4 && rigs[h.actor].root.visible;
      h.objs.forEach(o => { o.visible = on; });
    }
    for (const u of propUpdaters) u(t);
    for (const c of creatures) {
      const parts = c.userData.parts;
      parts.tail.rotation.y = Math.sin(t * 2.2) * 0.35;
      parts.tail.rotation.x = Math.sin(t * 1.7) * 0.1;
      parts.head.rotation.y = Math.sin(t * 0.9) * 0.12;
    }
    effects.update(t);
    // camera
    const cam = fr.cam || {};
    if (cam.pos) camera.position.copy(convB(cam.pos));
    if (cam.target) {
      _target.copy(convB(cam.target));
      camera.lookAt(_target);
      if (cam.sx || cam.sy) {
        camera.updateMatrixWorld();
        _right.setFromMatrixColumn(camera.matrixWorld, 0);
        _up.setFromMatrixColumn(camera.matrixWorld, 1);
        _target.addScaledVector(_right, cam.sx || 0).addScaledVector(_up, cam.sy || 0);
        camera.lookAt(_target);
      }
      if (cam.roll) camera.rotateZ(-cam.roll);
    }
    if (cam.fov && Math.abs(cam.fov - camera.fov) > 0.01) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
    if (dressing && dressing.update) dressing.update(t, rigs, fr);
    // let pending face textures settle synchronously-ish before capture: faces are canvas-cached after first load
  }

  window.renderFrame = async (i) => {
    applyFrame(i);
    // await any pending face swaps for this frame (first-time textures)
    await Promise.all(Object.values(rigs).map(r => r.faceQueue));
    applyFrame(i);
    renderer.render(scene, camera);
  };
  window.__ready = true;
  window.__info = { frames: frames.length, set: bake.set, seg: SEG };
}

main().catch(e => { window.__errs.push('main: ' + (e.stack || e.message)); console.error(e); });
