// S05 — Penjelasan: baja memuai saat panas. Dua milimeter itu ruang agar rel tetap lurus.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#f3d3a0', bottom: '#fbeacc' },
    ambient: 0.88,
    sunDir: [0.25, 0.9, 0.3],
    lightColor: '#ffd9a8',
    shadow: 0.22,
  },
  grade: { tint: '#ffb867', amount: 0.14, vignette: 0.3 },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const Z = 0;
  props.ground(W, { color: '#d8c191', hillColor: '#c2a877' });
  W.plane({ pos: [0, 0.01, Z], size: [34, 3.4], color: '#a89d88', seg: 2, outline: false });
  for (let i = -10; i <= 10; i++) W.box({ pos: [i * 1.15, 0.02, Z], size: [0.28, 0.16, 2.3], color: '#6b5138' });
  for (const dz of [-0.72, 0.72]) W.box({ pos: [0, 0.19, Z + dz], size: [30, 0.09, 0.12], color: '#b9bec6', mat: 'steel' });

  // sambungan: dua ujung rel dengan celah kecil yang bisa menyempit (animasi pemuaian)
  const gap0 = 0.06;
  const mkEnd = (dir, x0) => {
    const seg = W.box({ pos: [x0, 0.2, Z + 0.72], size: [2.4, 0.09, 0.12], color: '#cfd4dc', mat: 'steel' });
    seg.update = (t, o) => {
      // kehangatan: rel memuai → ujung bergerak menutup celah
      const k = S.tween(t, at('memuai') - 0.4, at('memuai') + 1.4, 0, 1, 'inOutSine');
      const shift = (gap0 / 2) * k * dir;
      o.pos = [x0 + shift, 0.2, Z + 0.72];
      o.color = k > 0.55 ? '#e8b27a' : '#cfd4dc';
    };
    W.updaters.push(seg);
    return seg;
  };
  mkEnd(-1, -1.2 - gap0 / 2 - 1.2);
  mkEnd(1, 1.2 + gap0 / 2 + 1.2);

  // dua orang mengamati
  const hero = W.character({
    id: 'hero', pos: [-0.9, 0, Z - 1.5], yaw: 22, height: 1.7,
    style: { shirt: '#f2a33c', hat: 'helmet', hatColor: '#f2c230', hair: 'short', skin: '#e8b98f', beard: 'stubble' },
  });
  const boss = W.character({
    id: 'boss', pos: [1.3, 0, Z - 1.6], yaw: -16, height: 1.78,
    style: { shirt: '#3c4a5c', hat: 'cap', hatColor: '#243040', hair: 'short', skin: '#c79670', beard: 'full' },
  });
  hero.act([{ t: 0, pose: 'stand', blend: 0 }, { t: at('ruang') - 0.4, pose: 'point', blend: 0.3 }, { t: at('bengkok') - 0.6, pose: 'handsHips', blend: 0.3 }]);
  hero.face([
    { t: 0, eyes: 'normal', mouth: 'flat', look: [0, -0.4] },
    { t: at('ruang') - 0.4, eyes: 'normal', mouth: 'smile', look: [0, -0.3] },
    { t: at('bengkok') - 0.6, eyes: 'half', mouth: 'flat', brows: 'flat' },
  ]);
  boss.act([{ t: 0, pose: 'handsHips', blend: 0 }, { t: at('memuai'), pose: 'think', blend: 0.35 }, { t: at('bengkok') - 0.6, pose: 'idle', blend: 0.35 }]);
  boss.face([
    { t: 0, eyes: 'angry', mouth: 'flat', brows: 'angry' },
    { t: at('memuai') + 0.4, eyes: 'wide', mouth: 'o', brows: 'raised' },
    { t: at('bengkok') - 0.6, eyes: 'sad', mouth: 'flat', brows: 'sad' },
  ]);

  // gerbong yang keluar jalur (sisa insiden)
  const wreck = W.group({ id: 'wreck', pos: [4.2, 0, Z - 1.6], rot: [0, -22, -7] });
  W.box({ parent: wreck, pos: [0, 0.42, 0], size: [3.2, 0.7, 1.45], color: '#7a5a3a' });
  W.box({ parent: wreck, pos: [0, 0.78, 0], size: [3.3, 0.1, 1.5], color: '#5c4429' });

  // sisa rel bengkok di latar
  const bent = W.box({ pos: [4.6, 0.2, Z + 0.72], size: [3.0, 0.09, 0.12], color: '#b9bec6', mat: 'steel' });
  bent.update = (t, o) => { o.rot = [0, 16 * S.tween(t, 0, duration, 0, 1, 'inOutSine'), 0]; };
  W.updaters.push(bent);

  // Kamera (posisi eksplisit)
  cam.at(0, { pos: [0.0, 3.2, 8.6], target: [1.6, 0.6, 0.0], fov: 46 });
  cam.at(at('baja') + 0.2, { pos: [1.35, 1.15, 2.9], target: [0.4, 0.28, 0.7], fov: 42, ease: 'inOutCubic' });
  cam.hold(at('baja') + 0.25, 0.2);
  cam.at(at('dua'), { pos: [1.15, 1.05, 2.35], target: [0.4, 0.28, 0.7], fov: 40, ease: 'inOutCubic' });
  cam.at(at('tanpa'), { pos: [-0.6, 2.0, 3.6], target: [0.2, 1.0, -0.6], fov: 44, ease: 'inOutCubic' });
  cam.at(duration, { pos: [1.6, 2.5, 6.2], target: [2.4, 0.6, 0.0], fov: 44 });
}
