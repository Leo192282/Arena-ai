// Mesin render: Three.js (WebGL) -> warna + bayangan, normal/kedalaman, garis tinta. Semua geometri 3D asli.
import * as THREE from './lib/three.module.js';
import { rng } from './util.js';
export { THREE };
export const W = 1080, H = 1920;
const q = new URLSearchParams(location.search), SC = +(q.get('s') || 1);
export const PW = Math.round(W * SC), PH = Math.round(H * SC);
const gl = document.createElement('canvas');
export const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(PW, PH, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
export const glCanvas = gl;

// ---------- material ----------
const grad = (() => { const v = [96, 96, 150, 255, 255, 255], d = new Uint8Array(v.length * 4); v.forEach((x, i) => d.set([x, x, x, 255], i * 4)); const t = new THREE.DataTexture(d, v.length, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
export const mat = (color, o = {}) => new THREE.MeshToonMaterial({ gradientMap: grad, color, ...o });
export const flat = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
export const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const tex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

// ---------- geometri ----------
export const mesh = (geo, m, parent, x = 0, y = 0, z = 0, o = {}) => {
  const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = o.cast ?? true; k.receiveShadow = o.recv ?? true;
  if (o.noink) k.layers.set(1); if (o.rot) k.rotation.set(...o.rot); if (o.scale) k.scale.set(...o.scale); parent.add(k); return k;
};
export const box = (w, h, d, t = 0) => {
  const g = new THREE.BoxGeometry(w, h, d); if (!t) return g;
  const uv = g.attributes.uv, D = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * D[f][0] / t, uv.getY(i) * D[f][1] / t); } return g;
};
export const rrect = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
/** balok bersudut bulat, pusat di origin */
export const rbox = (w, h, d, r = 0.03, bev = Math.min(r, d / 3) * 0.6) => { const g = new THREE.ExtrudeGeometry(rrect(w - bev * 2, h - bev * 2, Math.max(0.001, r - bev)), { depth: d - bev * 2, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -d / 2 + bev); return g; };
export const cyl = (r0, r1, h, n = 24) => new THREE.CylinderGeometry(r0, r1, h, n);
export const ball = (r, a = 32, b = 24) => new THREE.SphereGeometry(r, a, b);
export const capsule = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);

/** Tabung lentur yang bentuknya dihitung ulang tiap frame (lengan, kaki, tali). */
export class Tube {
  constructor(parent, m, seg = 22, rad = 12) {
    this.seg = seg; this.rad = rad; const n = (seg + 1) * (rad + 1), g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const ix = []; for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, m); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; parent.add(this.mesh);
  }
  /** curve(t)->Vector3, radius(t)->number, untuk t di [t0,t1]; ujung dibulatkan */
  set(curve, radius, t0 = 0, t1 = 1, cap = 0.12) {
    const { seg, rad } = this, P = this.g.attributes.position, N = this.g.attributes.normal, pts = [];
    for (let i = 0; i <= seg; i++) { const u = i / seg, v = 0.5 - 0.5 * Math.cos(Math.PI * u); pts.push([curve(t0 + (t1 - t0) * v), v]); }
    const T = new THREE.Vector3(), X = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(), nrm = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      T.copy(pts[Math.min(seg, i + 1)][0]).sub(pts[Math.max(0, i - 1)][0]).normalize();
      if (Math.abs(T.dot(X)) > 0.97) X.set(T.y, T.z, T.x); X.addScaledVector(T, -T.dot(X)).normalize(); Y.crossVectors(T, X);
      const v = pts[i][1], e = Math.min(1, v / cap, (1 - v) / cap), k = Math.sqrt(Math.max(0, 1 - (1 - e) ** 2)), r = radius(t0 + (t1 - t0) * v) * k, sl = (1 - k) * (v < 0.5 ? -1 : 1);
      for (let j = 0; j <= rad; j++) { const a = j / rad * Math.PI * 2, ix = i * (rad + 1) + j; nrm.set(0, 0, 0).addScaledVector(X, Math.cos(a)).addScaledVector(Y, Math.sin(a)); P.setXYZ(ix, pts[i][0].x + nrm.x * r, pts[i][0].y + nrm.y * r, pts[i][0].z + nrm.z * r); nrm.addScaledVector(T, sl * 2).normalize(); N.setXYZ(ix, nrm.x, nrm.y, nrm.z); }
    }
    P.needsUpdate = N.needsUpdate = true;
  }
}

// ---------- tekstur lukis ----------
export const texPlank = (seed, h = 28, s = 45, l = 52) => { const [c, g] = canvas2d(1024, 1024), r = rng(seed), n = 6, w = 1024 / n; for (let i = 0; i < n; i++) { const L = l - 4 + r() * 8; g.fillStyle = `hsl(${h + r() * 5},${s}%,${L}%)`; g.fillRect(i * w, 0, w, 1024); for (let k = 0; k < 12; k++) { g.strokeStyle = `hsla(${h - 4},${s}%,${L - 9}%,.45)`; g.lineWidth = 1.5 + r() * 3; const x = i * w + 8 + r() * (w - 16); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + r() * 14 - 7, 340, x + r() * 14 - 7, 680, x, 1024); g.stroke(); } g.fillStyle = `hsla(${h - 6},${s}%,${l - 28}%,.9)`; g.fillRect(i * w, 0, 5, 1024); g.fillRect(i * w, r() * 1024, w, 5); } return c; };
export const texWall = (col, seed = 3) => { const [c, g] = canvas2d(512, 512), r = rng(seed); g.fillStyle = col; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 70; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.028)' : 'rgba(0,0,0,.016)'; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 70, 10 + r() * 30, r() * 3, 0, 7); g.fill(); } return c; };
const [blobC, bg] = canvas2d(128, 128); { const k = bg.createRadialGradient(64, 64, 4, 64, 64, 64); k.addColorStop(0, 'rgba(30,14,20,.55)'); k.addColorStop(0.5, 'rgba(30,14,20,.3)'); k.addColorStop(1, 'rgba(30,14,20,0)'); bg.fillStyle = k; bg.fillRect(0, 0, 128, 128); }
const blobM = new THREE.MeshBasicMaterial({ map: tex(blobC), transparent: true, depthWrite: false });
/** bayangan kontak lembut di lantai */
export const contact = (parent, x, z, w, d, y = 0.006) => { const m = mesh(new THREE.PlaneGeometry(w, d), blobM, parent, x, y, z, { cast: false, recv: false, noink: true, rot: [-Math.PI / 2, 0, 0] }); m.renderOrder = 1; return m; };

// ---------- pass ----------
export const rtC = new THREE.WebGLRenderTarget(PW, PH, { samples: 4, type: THREE.HalfFloatType });
const rtN = new THREE.WebGLRenderTarget(PW, PH, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const ndMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: `varying vec3 vN; varying float vD; void main(){ vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`, fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; gl_FragColor=vec4(n,vD); }` });
const post = { col: { value: rtC.texture }, nd: { value: rtN.texture }, res: { value: new THREE.Vector2(PW, PH) }, px: { value: 2.4 * SC }, gain: { value: new THREE.Color(1, 1, 1) }, sat: { value: 1.06 }, vig: { value: 0.3 }, flash: { value: 0 }, flashCol: { value: new THREE.Color('#fff1cf') } };
const fsS = new THREE.Scene(), fsC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
fsS.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: post, depthTest: false, toneMapped: false, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 gain, flashCol; varying vec2 vUv;
  void main(){
    vec3 c = texture2D(col, vUv).rgb; vec4 p = texture2D(nd, vUv); float d = p.a < .001 ? 1e3 : p.a, e = 0.;
    float r = px * clamp(4.2/d, .55, 1.5);
    // intip 4 arah dulu; kalau permukaannya rata, 12 sampel penuh dilewati (hemat waktu render)
    float hot = 0.; if (p.a > .001) for (int i=0;i<4;i++){ float a = float(i)*1.5707963+.26; vec4 s = texture2D(nd, vUv + vec2(cos(a),sin(a))*r*1.25/res); float ds = s.a < .001 ? 1e3 : s.a; if (abs(ds-d)/d > .008 || dot(p.rgb,s.rgb) < .93) hot = 1.; }
    if (hot > .5) for (int i=0;i<12;i++){ float a = float(i)*.5235988; float k = mod(float(i),2.) < .5 ? 1. : .6;
      vec4 s = texture2D(nd, vUv + vec2(cos(a),sin(a))*r*k/res); float ds = s.a < .001 ? 1e3 : s.a;
      e += smoothstep(.012,.04,(ds-d)/d) * .34;                                  // siluet, sisi dekat saja
      if (abs(ds-d)/d < .05) e += smoothstep(.8,.45,dot(p.rgb,s.rgb)) * .2; }    // lipatan
    e = clamp(e,0.,1.) * (1.-smoothstep(12.,30.,d)*.7);
    c = mix(c, vec3(.02,.012,.02), e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat) * gain;
    vec2 q = (vUv-.5)*vec2(1.,.8); c *= 1. - vig*dot(q,q)*2.;
    c = mix(c, flashCol, flash);
    gl_FragColor = linearToOutputTexel(vec4(c,1.)); }` })));
export const camera = new THREE.PerspectiveCamera(42, W / H, 0.05, 80);
export const setPost = (o) => { for (const k in o) if (post[k].value?.set) post[k].value.set(o[k]); else post[k].value = o[k]; };
export function renderScene(scene) {
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  camera.layers.enableAll(); renderer.setRenderTarget(rtC); renderer.clear(); renderer.render(scene, camera);
  const bg0 = scene.background; scene.background = null; camera.layers.set(0); scene.overrideMaterial = ndMat; renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(rtN); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, camera);
  scene.overrideMaterial = null; scene.background = bg0; renderer.shadowMap.autoUpdate = true; camera.layers.enableAll();
  renderer.setRenderTarget(null); renderer.render(fsS, fsC);
}
