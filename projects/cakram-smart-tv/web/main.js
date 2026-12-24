import { THREE, renderer, camera, renderScene, setPost, glCanvas, PW, PH } from './engine.js';
import { drawCaption } from './caption.js';
import * as S1 from './scene1.js';
const TL = await (await fetch('timeline.json')).json(); await document.fonts.load('100px Lalezar');
const out = document.getElementById('out'); out.width = PW; out.height = PH; const g = out.getContext('2d');
const env = (t) => { const x = t * TL.fps, i = Math.floor(x), a = TL.env; const v = (j) => a[Math.max(0, Math.min(a.length - 1, j))]; return (v(i) * 0.6 + v(i - 1) * 0.2 + v(i + 1) * 0.2); };
const BUILD = { 1: S1.build }, cache = {}; const get = (id) => (cache[id] ||= BUILD[id]());
/** waktu mulai kata ke-n (mulai 0) di adegan, dari audio asli */
const wordT = (id) => (w, n = 0) => { const q = TL.adegan[id - 1].kata.filter((k) => k.w === w); if (!q[n]) throw Error(`kata "${w}"#${n} tidak ada di adegan ${id}`); return q[n].t0; };
window.renderAt = (t, cam = 'path', cap = true) => {
  const s = TL.adegan.find((a) => t < a.t1) || TL.adegan.at(-1), S = get(s.adegan), W = wordT(s.adegan), C = S.cams[cam](t, W); S.update(t, W, env, C);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.fov = C.fov; setPost({ flash: 0, ...S.post(t, W) }); renderScene(S.scene);
  g.drawImage(glCanvas, 0, 0); if (cap) drawCaption(g, PW, PH, t, S.caps(W)); return true;
};
window.renderFrame = (f, cam, cap) => window.renderAt(f / TL.fps, cam, cap);
window.info = () => { const G = renderer.getContext(), e = G.getExtension('WEBGL_debug_renderer_info'); let n = 0, tri = 0; get(1).scene.traverse((o) => { if (o.isMesh) { n++; tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } }); return { three: THREE.REVISION, webgl: G.getParameter(G.VERSION), gpu: e ? G.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?', meshes: n, triangles: Math.round(tri), bayangan: renderer.shadowMap.enabled, kamera: camera.type }; };
window.adegan = get; window.ready = true;
