import { THREE, renderer, camera, renderScene, setPost, glCanvas, PW, PH } from './engine.js';
import { drawCaption } from './caption.js';
import { build as adegan1 } from './adegan1.js';
import { adegan2, adegan3 } from './adegan2_3.js';
import { adegan4, adegan5 } from './adegan4_5.js';
import { adegan6, adegan7, adegan8 } from './adegan6_8.js';
const TL = await (await fetch('timeline.json')).json(); await document.fonts.load('100px Lalezar');
const out = document.getElementById('out'); out.width = PW; out.height = PH; const g = out.getContext('2d');
const env = (t) => { const x = t * TL.fps, i = Math.floor(x), a = TL.env; const v = (j) => a[Math.max(0, Math.min(a.length - 1, j))]; return (v(i) * 0.6 + v(i - 1) * 0.2 + v(i + 1) * 0.2); };
const BUILD = { 1: adegan1, 2: adegan2, 3: adegan3, 4: adegan4, 5: adegan5, 6: adegan6, 7: adegan7, 8: adegan8 }, cache = {}; const get = (id) => (cache[id] ||= BUILD[id]());
/** waktu mulai kata ke-n (mulai 0) di adegan, dari audio asli */
const wordT = (id) => (w, n = 0) => { const q = TL.adegan[id - 1].kata.filter((k) => k.w === w); if (!q[n]) throw Error(`kata "${w}"#${n} tidak ada di adegan ${id}`); return q[n].t0; };
window.renderAt = (t, cam = 'path', cap = true) => {
  const s = TL.adegan.find((a) => t < a.t1) || TL.adegan.at(-1), S = get(s.adegan), W = wordT(s.adegan), C = (S.cams[cam] || S.cams.path)(t, W, s); S.update(t, W, env, C, s);
  if (s.adegan > 1 && cam === 'path') { // napas kamera: bingkai tidak pernah benar-benar diam
    const o = s.adegan * 1.9, d = Math.hypot(...C.pos.map((v, i) => v - C.look[i])) / 5; C.pos = [C.pos[0] + 0.075 * d * Math.sin(t * 0.8 + o), C.pos[1] + 0.03 * d * Math.sin(t * 1.13 + o * 2), C.pos[2] + 0.05 * d * Math.sin(t * 0.61 + o)]; }
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.fov = C.fov; setPost({ flash: 0, ...S.post(t, W, s) }); renderScene(S.scenes ? S.scenes(t, W) : S.scene);
  g.drawImage(glCanvas, 0, 0); if (cap) drawCaption(g, PW, PH, t, S.caps(W, s)); return true;
};
window.renderFrame = (f, cam, cap) => window.renderAt(f / TL.fps, cam, cap);
window.info = (id = 1) => { const G = renderer.getContext(), e = G.getExtension('WEBGL_debug_renderer_info'); let n = 0, tri = 0; get(id).scene.traverse((o) => { if (o.isMesh) { n++; tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } }); return { three: THREE.REVISION, webgl: G.getParameter(G.VERSION), gpu: e ? G.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?', meshes: n, triangles: Math.round(tri), bayangan: renderer.shadowMap.enabled, kamera: camera.type }; };
window.adegan = get; window.ready = true;
