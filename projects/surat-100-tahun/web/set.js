// Pembangun ruangan 3D: lantai, dinding tebal, jendela berlubang sungguhan, plafon, cahaya matahari + bayangan.
import { THREE, mat, flat, mesh, box, rbox, cyl, ball, tex, texPlank, texWall, canvas2d } from './engine.js';
import { rng } from './util.js';
const TH = 0.16;
export const texUbin = (a, b, n = 4) => { const [c, g] = canvas2d(512, 512), w = 512 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * w, j * w, w, w); g.strokeStyle = 'rgba(30,24,30,.28)'; g.lineWidth = 4; g.strokeRect(i * w, j * w, w, w); } return c; };
export const texBata = (h = 14, s = 38, l = 46, seed = 5) => { const [c, g] = canvas2d(512, 512), r = rng(seed); g.fillStyle = `hsl(${h + 14},18%,${l + 16}%)`; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { g.fillStyle = `hsl(${h + r() * 7},${s}%,${l - 5 + r() * 10}%)`; g.beginPath(); g.roundRect(x * 128 + (y % 2) * 64 + 4, y * 64 + 4, 120, 56, 7); g.fill(); } return c; };
/** dinding dengan lubang opsional [a0,a1,y0,y1]; sumbu 'z' = dinding samping, 'x' = dinding belakang */
const dinding = (g, m, ax, p, a, b, H, hole, fr, sky) => {
  const seg = (u, v, y0, y1) => { if (v - u < 1e-3 || y1 - y0 < 1e-3) return; ax === 'z' ? mesh(box(TH, y1 - y0, v - u, 1.6), m, g, p, (y0 + y1) / 2, (u + v) / 2) : mesh(box(v - u, y1 - y0, TH, 1.6), m, g, (u + v) / 2, (y0 + y1) / 2, p); };
  if (!hole) return seg(a, b, 0, H); const [u0, u1, y0, y1] = hole; seg(a, u0, 0, H); seg(u1, b, 0, H); seg(u0, u1, 0, y0); seg(u0, u1, y1, H);
  const um = (u0 + u1) / 2, ym = (y0 + y1) / 2, L = u1 - u0, h = y1 - y0, put = (l, hh, d, u, y) => ax === 'z' ? mesh(box(d, hh, l), fr, g, p, y, u) : mesh(box(l, hh, d), fr, g, u, y, p);
  for (const y of [y0, y1]) put(L + 0.12, 0.05, TH + 0.07, um, y); for (const u of [u0, u1]) put(0.05, h, TH + 0.05, u, ym); put(0.035, h, 0.035, um, ym); put(L, 0.035, 0.035, um, ym);
  if (sky) { const k = mesh(new THREE.PlaneGeometry(L * 3 + 2, h * 2 + 1.5), flat(sky), g, 0, ym + 0.2, 0, { cast: false, noink: true }); if (ax === 'z') { k.position.set(p + Math.sign(p) * 0.9, ym, um); k.rotation.y = -Math.sign(p) * Math.PI / 2; } else k.position.set(um, ym, p - 1.4); }
};
export function ruang(o) {
  const { X0 = -1.6, X1 = 1.6, Zb = -1.9, Zf = 1.2, H = 3.1, wall = '#7fb0a6', wallTex, trim = '#f3e6cc', floor, ceil = '#efe2c8', beam, wains, winL, winB, sky = '#ffe9b8', bg = '#3a2f3f', sun = {}, hemi = ['#e6edff', '#d8b08c', 1.4], lamp, ext = 2.9, floorD = 8.5, frame = '#f6ecd6' } = o;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(bg); const room = new THREE.Group(); scene.add(room); const wm = mat('#ffffff', { map: tex(wallTex || texWall(wall)) }), tr = mat(trim), fr = mat(frame), cx = (X0 + X1) / 2, W = X1 - X0, D = Zf - Zb, cz = (Zb + Zf) / 2;
  mesh(box(W + 5, 0.14, floorD, floor?.t || 1.5), mat('#ffffff', { map: tex(floor?.tex || texPlank(4)) }), room, cx, -0.07, Zb - TH + floorD / 2, { cast: false });
  dinding(room, wm, 'x', Zb - TH / 2, X0 - TH, X1 + TH, H, winB, fr, sky); const L = new THREE.Group(), Rw = new THREE.Group(); room.add(L, Rw); dinding(L, wm, 'z', X0 - TH / 2, Zb, Zf, H, winL, fr, sky); dinding(Rw, wm, 'z', X1 + TH / 2, Zb, Zf, H);
  const lis = (h, d, m, y) => { mesh(box(W, h, d), m, room, cx, y, Zb + d / 2); mesh(box(d, h, D), m, L, X0 + d / 2, y, cz); mesh(box(d, h, D), m, Rw, X1 - d / 2, y, cz); }; lis(0.11, 0.03, tr, 0.055);
  if (wains) { const m = mat(wains.warna); lis(wains.h, 0.022, m, wains.h / 2); lis(0.05, 0.05, mat(wains.lis || wains.warna), wains.h); for (let x = X0 + 0.2; x < X1; x += 0.4) mesh(box(0.03, wains.h - 0.16, 0.012), mat(wains.lis || wains.warna), room, x, wains.h / 2 + 0.05, Zb + 0.03); }
  const C = new THREE.Group(); room.add(C); mesh(box(W + TH * 2, 0.12, D + TH, 1.6), mat(ceil), C, cx, H + 0.06, cz, { cast: false }); if (beam) for (const z of [Zb + 0.7, Zb + 1.85]) mesh(box(W, 0.12, 0.13), mat(beam), C, cx, H - 0.06, z, { cast: false });
  const S = new THREE.DirectionalLight(sun.warna || '#fff5e4', sun.k ?? 2.75); S.position.set(...(sun.pos || [-3.3, 4.3, 3.7])).add(new THREE.Vector3(cx, 0, 0)); S.target.position.set(cx, 0.6, -0.2); S.castShadow = true; S.shadow.mapSize.set(2048, 2048); Object.assign(S.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 0.5, far: 14 }); S.shadow.bias = -0.0008; S.shadow.normalBias = 0.018; S.shadow.radius = 3; scene.add(S, S.target);
  const hl = new THREE.HemisphereLight(...hemi); scene.add(hl); if (lamp) { const l = new THREE.PointLight(lamp.warna, lamp.k, lamp.jauh || 4.5, 1.6); l.position.set(...lamp.pos); scene.add(l); }
  const cut = (cam) => { C.visible = cam.pos[1] < H - 0.35; Rw.visible = cam.pos[0] < X1; L.visible = cam.pos[0] > X0; };
  return { scene, room, wm, cut, sun: S, hemi: hl };
}
/** tirai berlipat, geometri bergelombang tebal */
export const tirai = (parent, w, h, col, x, y, z, n = 14) => { const g = new THREE.PlaneGeometry(w, h, n * 8, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) / w; P.setZ(i, 0.055 * Math.sin(u * n * Math.PI * 2) + 0.012 * Math.sin(u * 31)); } g.computeVertexNormals(); return mesh(g, mat(col, { side: THREE.DoubleSide }), parent, x, y, z); };
