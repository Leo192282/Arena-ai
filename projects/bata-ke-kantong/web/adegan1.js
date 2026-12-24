// ADEGAN 1 - HP DI KANTONG: kamar Leo -> batu bata vs kantong -> Buku Waktu -> trotoar Manhattan 1973.
import { THREE } from './engine.js';
import { Leo, POSE, alive } from './rig.js';
import { BukuWaktu, mejaBundar } from './props.js';
import { HPModern, Bata, Prototipe, diKanan, diKiri } from './ponsel.js';
import { kamar } from './kamar.js';
import { kota } from './kota.js';
import { G, cermin, bawaBuku, dunia } from './aksi.js';
import { Debu, Kilau, Uap } from './partikel.js';
import { lerp, smooth, back, keys, ramp } from './util.js';

const HP = { // pose tangan kiri memegang HP; telapak ke kamera = layar terlihat, telapak ke wajah = Leo membaca
  tunjuk: { x: 0.44, y: 1.07, z: 0.25, idx: 0.12, oth: 0.12, th: 0.25, dir: [-0.3, 0.95, 0.06], aim: 1, thumb: [-0.95, -0.3, 0.1], out: 1, py: -1, pz: -0.2 },
  peluk: { x: 0.36, y: 1.04, z: 0.22, idx: 0.12, oth: 0.12, th: 0.25, dir: [-0.34, 0.94, 0.0], aim: 1, thumb: [-0.94, -0.34, 0.15], out: 1, py: -1, pz: -0.2 },
  baca: { x: 0.14, y: 0.93, z: 0.36, idx: 0.12, oth: 0.12, th: 0.25, dir: [0.36, 0.86, 0.3], aim: 1, thumb: [0.9, -0.36, 0], out: 1, py: -0.9, pz: -0.4 },
  tidur: { x: 0.12, y: 0.93, z: 0.25, idx: 0.12, oth: 0.12, th: 0.25, dir: [-0.5, 0.85, 0.02], aim: 1, thumb: [-0.85, -0.5, 0.2], out: 1, py: -0.9, pz: -0.3 },
  kantong: { x: 0.09, y: 0.87, z: 0.2, idx: 0.12, oth: 0.12, th: 0.25, dir: [-0.62, -0.78, -0.1], aim: 1, thumb: [-0.78, 0.62, 0.1], out: 1.1, py: -0.2, pz: -0.5 } };
const BT = { // tangan kanan memegang benda tebal dari sisi luar
  ambil: { x: -0.545, y: 0.77, z: 0.2, idx: 0.5, oth: 0.5, th: 0.75, dir: [0.12, 0.0, 1], aim: 1, thumb: [0, 1, 0], out: 0.9, py: -0.3, pz: -0.6 },
  kantong: { x: -0.17, y: 0.8, z: 0.24, idx: 0.5, oth: 0.5, th: 0.75, dir: [0.35, -0.1, 1], aim: 1, thumb: [-0.25, 1, 0.1], out: 1.1, py: -0.4, pz: -0.6 },
  pamer: { x: -0.45, y: 1.08, z: 0.24, idx: 0.5, oth: 0.5, th: 0.75, dir: [0.12, 0.05, 1], aim: 1, thumb: [0, 1, 0], out: 1, py: -1, pz: -0.3 } };
const TELUNJUK = { x: -0.34, y: 1.13, z: 0.2, idx: 0, oth: 0.95, th: 0.1, dir: [-0.12, 1, 0.1], aim: 1, thumb: [1, 0, 0.2], out: 1, py: -1, pz: -0.2 };

export function build() {
  const { scene, room, cut } = kamar(), leo = new Leo(room), book = new BukuWaktu(leo.g), tangan = { L: leo.arm[1].h, R: leo.arm[0].h };
  const meja = mejaBundar(room, 0.21, 0.66, '#c98a4f'); meja.position.set(-0.6, 0.022, 0.72);
  const hp = new HPModern(tangan.L.g), hpK = new HPModern(leo.torso, 1), bt = new Bata(tangan.R.g), pr = new Prototipe(tangan.R.g), btM = new Bata(room), prM = new Prototipe(room);
  diKiri(tangan.L, hp.g); const pas = new THREE.Group(); diKanan(tangan.R, pas); pas.add(bt.g, pr.g);
  hpK.g.position.set(-0.02, 0.1, 0.112); hpK.g.rotation.set(0.25, 0, -0.05); btM.g.position.set(-0.6, 0.807, 0.72); btM.g.rotation.y = 0.12; prM.g.position.set(-0.6, 0.807, 0.72); prM.g.rotation.y = 0.12;
  const NY = kota(), leo2 = new Leo(NY.P), book2 = new BukuWaktu(leo2.g);
  // partikel tipis: debu di cahaya jendela, percik kecil saat bata berubah dan buku terbuka, uap jalanan
  const db = new Debu(room, [-1.2, 1.2, 0.4, 2.7, -1.2, 1.0], 38, '#ffe9b8', 0.6, 29), ki = new Kilau(room, 70, '#ffe9a0'), db2 = new Debu(NY.P, [-2.4, 2.4, 0.2, 3.2, -0.6, 2.0], 34, '#fff3cf', 0.42, 3, 1.1), ua = new Uap(NY.P, [-2.2, -0.1, -2.2], 14, 0.42, 2.0, 3), ub = new Uap(NY.P, [1.9, -0.1, -3.9], 12, 0.34, 2.4, 8), ki2 = new Kilau(NY.P, 24, '#ffe9a0');

  const P0 = { ...POSE, x: 0, y: 0.03, z: 0.42, yaw: 0, L: { ...HP.tunjuk, x: 0.33, y: 0.92 } };
  const act = (t, W) => keys(t, P0, [
    [0.72, 0.4, { R: { x: -0.43, y: 1.2, z: 0.16, idx: 0, oth: 0, th: 0.9, out: 1, py: -1, pz: -0.2, dir: [-0.22, 1, 0.12], aim: 0.9, thumb: [1, 0, 0.2] }, face: { smile: 1, browY: 0.6 }, head: { roll: 0.06 }, tilt: 0.02 }],                                  // melambai
    [W('Sekarang') + 0.3, 0.45, { R: G.pinggang, L: HP.tunjuk, head: { yaw: 0.36, roll: -0.03, pitch: 0.04 }, twist: 0.1, tilt: -0.02, face: { lookX: 0.8, lookY: -0.2, smile: 0.9, browY: 0.5 } }],                                                                            // pamer HP
    [W('kayak') + 0.35, 0.45, { L: HP.peluk, head: { yaw: 0.06, roll: -0.2, pitch: 0.02 }, twist: 0, tilt: -0.05, sway: 0.015, face: { lookX: 0.2, lookY: 0, smile: 1, browY: 0.7, blink: 0.25 } }],                                                                               // disayang
    [W('Bangun') + 0.1, 0.35, { R: G.turun, L: HP.baca, head: { yaw: 0.05, roll: 0.05, pitch: 0.2 }, tilt: 0, sway: 0, face: { lookX: 0.15, lookY: -0.7, smile: 0.1, browY: -0.4, blink: 0.62 } }],                                                             // baru bangun, langsung dicek
    [W('langsung') + 0.15, 0.2, { face: { blink: 0, browY: 1, smile: 0.5, wide: 0.2 }, head: { roll: 0, pitch: 0.24 } }],
    [W('tidur', 1) + 0.12, 0.4, { L: HP.tidur, R: { x: -0.03, y: 0.94, z: 0.27, idx: 0.3, oth: 0.35, th: 0.4, dir: [0.75, 0.55, 0.05], aim: 1, thumb: [-0.5, 0.8, 0.2], out: 1, py: -0.9, pz: -0.3 }, head: { yaw: 0, roll: -0.24, pitch: 0.12 }, tilt: -0.05, sway: 0.02, face: { blink: 1, lookX: 0, lookY: 0, smile: 0.8, browY: 0.2, wide: 0 } }], // tidur sambil dipeluk
    [W('Tapi') + 0.12, 0.3, { L: { ...HP.peluk, x: 0.33, y: 0.92 }, R: TELUNJUK, head: { yaw: 0, roll: 0.06, pitch: -0.02 }, tilt: 0.02, sway: 0, lean: 0.05, face: { blink: 0, browY: 0.9, smile: 0.7 } }],                                                       // "tahu nggak"
    [W('HP', 1) + 0.24, 0.42, { L: HP.kantong, R: BT.ambil, head: { yaw: -0.4, pitch: 0.2, roll: 0 }, lean: 0.06, twist: -0.12, tilt: 0.05, sway: -0.03, face: { lookX: -0.7, lookY: -0.5, browY: 0.3, smile: 0.5 } }],                                                   // ambil bata; HP masuk kantong
    [W('itu') + 0.18, 0.4, { L: { x: 0.2, y: 0.8, z: 0.24, idx: 0.3, oth: 0.35, th: 0.5, dir: [-0.8, -0.1, 0.5], aim: 1, thumb: [0, 1, 0.2], out: 1.1, py: -0.3, pz: -0.5 }, R: BT.kantong, head: { yaw: -0.06, pitch: 0.32 }, twist: 0, tilt: 0, sway: 0, lean: 0.04, face: { lookX: -0.2, lookY: -0.9, browA: 0.5, browY: 0.1, smile: 0.1 } }], // dicoba ke kantong
    [W('kantong.') + 0.02, 0.2, { head: { yaw: 0, pitch: 0.02, roll: 0.08 }, face: { lookX: 0, lookY: 0, browA: 0.2, browY: 0.7, smile: -0.35 } }],
    [W('Bentuknya') + 0.35, 0.45, { R: BT.pamer, L: { x: 0.26, y: 0.93, z: 0.22, idx: 0.1, oth: 0.15, th: 0.7, dir: [0.4, 0.35, 0.8], aim: 1, thumb: [0.3, 1, 0], out: 0.9, py: -0.7, pz: -0.5 }, lean: 0, head: { yaw: -0.36, roll: 0.05, pitch: -0.02 }, twist: -0.08, face: { lookX: -0.8, lookY: 0.1, browA: 0, browY: 0.8, smile: 0.7 } }], // bata sejajar wajah
    [W('bata.') + 0.55, 0.3, { head: { yaw: -0.12, roll: -0.05, pitch: -0.04 }, face: { lookX: -0.5, browY: 1.1, smile: 1, open: 0.5 } }],
    [W('Yuk,') - 0.02, 0.35, { L: { x: 0.2, y: 0.71, z: 0.15, idx: 0.6, oth: 0.7, th: 0.5, dir: [-0.1, -1, 0.1], aim: 0.7, thumb: [-0.6, 0, 0.8], out: 1, py: 0, pz: -0.6 }, face: { open: 0 } }],                                                                              // merogoh tas
    [W('Yuk,') + 0.22, 0.3, { R: { ...BT.ambil, y: 0.79 }, head: { yaw: -0.1, pitch: 0.12, roll: 0 }, twist: 0, face: { lookX: -0.2, lookY: -0.3, smile: 1, browY: 0.6 } }],
    [W('kita') + 0.35, 0.35, { R: { ...G.telapak, x: -0.2, y: 0.84 }, head: { yaw: 0, pitch: 0.24 }, face: { lookX: 0, lookY: -0.7, browY: 1 } }],
  ]);
  const B0 = { x: 0.2, y: 0.66, z: 0.17, rx: 0.2, ry: 0.5, rz: 0.4, open: 0, glow: 0, s: 0, kota: 0 };
  const bookAt = (t, W) => keys(t, B0, [
    [W('Yuk,') + 0.12, 0.12, { s: 1 }], [W('kita') + 0.24, 0.42, { x: 0, y: 0.9, z: 0.34, rx: -0.3, ry: 0, rz: 0 }], [W('mundur') + 0.34, 0.4, { open: 0.96, glow: 0.05 }], [W('jalanan') + 0.3, 0.6, { kota: 1 }], [W('New'), 0.45, { glow: 0.16 }],
  ]);
  const tk = (W) => W('New') + 0.12; // potong ke Manhattan
  const Q0 = { ...POSE, x: 0.12, y: 0, z: 0.55, yaw: 0.1 };
  const act2 = (t, W) => keys(t, Q0, [
    [tk(W) + 0.3, 0.3, { R: G.kagum, head: { yaw: 0, pitch: -0.04 }, face: { browY: 1, smile: 0.8, open: 0.4 } }],
    [W('tahun') + 0.5, 0.55, { yaw: -0.5, head: { yaw: -0.5, pitch: -0.26, roll: 0.03 }, twist: -0.12, lean: -0.05, face: { lookX: -0.4, lookY: 0.9, browY: 1.2, smile: 1 } }],
    [W('1973.') + 0.75, 0.6, { yaw: 0.05, R: { ...G.telapak, x: -0.42, y: 1.02, dir: [-0.8, 0.45, 0.4] }, head: { yaw: 0, pitch: -0.05, roll: 0.05 }, twist: 0, lean: 0, face: { lookX: 0, lookY: 0, browY: 0.9 } }],
  ]);
  const camK = (t, W) => keys(t, { pos: [0.16, 1.32, 3.7], look: [0.02, 1.14, 0.2], fov: 43 }, [
    [W('Sekarang') + 1.0, 2.0, { pos: [0.5, 1.36, 4.2], look: [0.0, 1.1, 0.1] }],
    [W('Tapi'), 3.4, { pos: [0.12, 1.3, 3.55], look: [0.02, 1.13, 0.3] }],
    [W('kantong.'), 1.9, { pos: [-0.5, 1.26, 3.75], look: [-0.1, 1.06, 0.3] }],
    [W('bata.') + 0.5, 1.4, { pos: [-0.36, 1.26, 3.15], look: [-0.16, 1.18, 0.45], fov: 42 }],
    [W('kita') + 0.3, 0.75, { pos: [0.05, 1.4, 3.2], look: [0, 1.1, 0.5] }],
    [tk(W), 0.95, { pos: [0.05, 1.08, 1.42], look: [0.05, 0.93, 0.76], fov: 36 }],
  ]);
  const camN = (t, W) => keys(t, { pos: [0.75, 0.62, 2.75], look: [0.05, 1.75, -0.6], fov: 58 }, [[W('1973.') + 1.5, 2.4, { pos: [-0.25, 1.0, 4.15], look: [0.0, 1.95, -0.6], fov: 55 }, (x) => { x = Math.min(1, Math.max(0, x)); return 1 - (1 - x) ** 2.2; }]]);
  const pilih = (a, b) => (t, W) => t < tk(W) ? a(t, W) : b(t, W);
  const cams = {
    path: pilih(camK, camN),
    depan: pilih(() => ({ pos: [0, 1.4, 4.6], look: [0, 1.16, 0], fov: 43 }), () => ({ pos: [0, 1.3, 4.9], look: [0, 1.75, 0], fov: 50 })),
    samping45: pilih(() => ({ pos: [2.95, 1.5, 3.5], look: [0.2, 1.0, 0.1], fov: 46 }), () => ({ pos: [3.3, 1.4, 3.8], look: [0.05, 1.5, 0.2], fov: 50 })),
    atas: pilih(() => ({ pos: [0.6, 3.5, 4.2], look: [0.02, 0.82, 0], fov: 44 }), () => ({ pos: [0.5, 3.6, 4.6], look: [0, 0.95, -0.6], fov: 50 })),
  };
  const update = (t, W, env, cam, s) => {
    if (t >= tk(W)) { const p = alive(act2(t, W), t, env, 1, 1); bawaBuku(book2, p, t, { t0: tk(W) - 0.1, t1: s.t1 }, { masuk: 1, keluar: 0 }); leo2.pose(p); NY.jalan(t - tk(W), 0); db2.draw(t); ua.draw(t); ub.draw(t); ki2.draw(t, [{ t: tk(W) + 0.1, p: [p.x, 1.0, p.z + 0.35], r: 0.55, n: 18, s: 0.05 }]); return; }
    const b = bookAt(t, W), p = alive(act(t, W), t, env, 1, 1);
    if (t < W('Sekarang') - 0.05 && t > 0.4) { const k = Math.sin((t - 0.4) * 13) * ramp(t, 0.4, 0.7); p.R.dir[0] += 0.42 * k; p.R.x -= 0.025 * k; }
    // bata mentok di mulut kantong: dua kali didorong, dua kali mental
    { const u = t - W('nggak') + 0.02, d = u > 0 && u < 0.72 ? Math.abs(Math.sin(u / 0.36 * Math.PI)) : 0; p.R.y -= 0.05 * d; p.R.x += 0.03 * d; p.crouch += 0.02 * d; p.head.pitch += 0.05 * d; }
    // siapa memegang apa
    const tA = W('HP', 1) + 0.24, tP = W('HP', 1) + 0.3, tT = W('Yuk,') + 0.22, tB = W('bata.') + 0.34, pg = t >= tA && t < tT; hp.g.visible = t < tP; hpK.g.visible = t >= tP; btM.g.visible = t < tA; prM.g.visible = t >= tT; pas.visible = pg;
    { const k = smooth(ramp(t, tP, tP + 0.3)); hpK.g.position.y = lerp(0.17, 0.1, k); hpK.g.position.z = lerp(0.132, 0.112, k); }
    { const u = ramp(t, tB, tB + 0.55), a = smooth(u) * Math.PI * 2; bt.g.visible = u < 0.5; pr.g.visible = u >= 0.5; bt.g.rotation.y = pr.g.rotation.y = a; const z = 1 + 0.16 * Math.sin(Math.PI * u); bt.g.scale.setScalar(z); pr.g.scale.setScalar(z); p.R.y += 0.035 * Math.sin(Math.PI * u); }
    if (t > W('dicek,') - 0.35 && t < W('tidur', 1)) p.L.y += 0.006 * Math.sin(t * 22);                                  // jempol menggulir
    const n = [W('langsung') + 0.05, W('dicek,') + 0.1]; hp.draw(t, 1, n); hpK.draw(t, 1, []); hp.light.intensity = 0.32 * smooth(ramp(t, W('Bangun'), W('langsung'))) * (1 - smooth(ramp(t, W('tidur', 1), W('tidur', 1) + 0.3)));
    book.set(b); const gl = smooth(ramp(t, W('Yuk,') - 0.05, W('Yuk,') + 0.12)), gr = smooth(ramp(t, W('kita') + 0.05, W('kita') + 0.42));
    for (const [H, s1, k] of [[p.R, -1, gr], [p.L, 1, gl]]) if (k > 0) { const q = book.grip(s1); q.x += s1 * 0.012; H.x = lerp(H.x, q.x, k); H.y = lerp(H.y, q.y, k); H.z = lerp(H.z, q.z, k); H.dir = [lerp(H.dir?.[0] ?? 0, -s1 * 0.5, k), lerp(H.dir?.[1] ?? 0, 0.55, k), lerp(H.dir?.[2] ?? 1, 0.7, k)]; H.idx = lerp(H.idx, 0.42, k); H.oth = lerp(H.oth, 0.45, k); H.th = lerp(H.th, 0.35, k); H.thumb = [-s1 * 0.2, 1, 0.2]; H.out = 0.9; H.py = -0.8; H.pz = -0.3; }
    leo.pose(p); cut(cam);
    db.draw(t); { const o = (q) => dunia(p, q); ki.draw(t, [{ t: W('Sekarang') + 0.5, p: o([0.44, 1.2, 0.3]), r: 0.24, n: 8, s: 0.035 }, { t: tB + 0.24, p: o([BT.pamer.x, 1.16, 0.3]), r: 0.4, n: 18, s: 0.05 }, { t: W('mundur') + 0.5, p: o([0, 1.0, 0.36]), r: 0.34, n: 14, s: 0.032 }, { t: W('jalanan') + 0.25, p: o([0, 1.02, 0.4]), r: 0.3, n: 12, s: 0.026 }]); }
  };
  return { scene, scenes: (t, W) => t < tk(W) ? scene : NY.scene, update, cams, leo, post: (t, W) => ({ flash: Math.max(t < tk(W) ? smooth(ramp(t, tk(W) - 0.42, tk(W))) : 1 - smooth(ramp(t, tk(W), tk(W) + 0.42)), 0), gain: '#ffffff', vig: 0.32, sat: 1.05 }), caps: (W) => [{ t0: W('Sekarang'), t1: W('Bangun') - 0.05, text: 'HP DARI MANA?' }, { t0: W('mirip'), t1: W('Yuk,') + 0.05, text: 'MIRIP BATA' }] };
}
