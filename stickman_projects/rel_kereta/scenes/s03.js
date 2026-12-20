// S03 — Setiap malam mandor membongkar celah itu; setiap pagi pria itu membuatnya lagi.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#050b22', bottom: '#16244a' },
    ambient: 0.4,
    lightColor: '#9fb2ff',
    sunDir: [0.3, 0.8, 0.4],
    shadow: 0.3,
    fog: { color: '#101a38', near: 14, far: 42, max: 0.5 },
  },
  grade: { tint: '#22305c', amount: 0.16, vignette: 0.44 },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const Z = 0;
  props.ground(W, { color: '#4a5c42', hillColor: '#3c4a38' });
  W.plane({ pos: [0, 0.01, Z], size: [40, 4.2], color: '#5c5a54', seg: 2, outline: false });
  for (let i = -12; i <= 12; i++) W.box({ pos: [i * 1.15, 0.02, Z], size: [0.28, 0.16, 2.5], color: '#3a2c1e' });
  for (const dz of [-0.75, 0.75]) W.box({ pos: [0, 0.19, Z + dz], size: [34, 0.09, 0.12], color: '#8e959d', mat: 'steel' });

  // beberapa titik celah yang dia buat (berkilau di malam)
  for (const x of [-2.4, -0.6, 1.2, 3.0]) {
    for (const dz of [-0.75, 0.75]) {
      W.box({ pos: [x, 0.2, Z + dz], size: [0.05, 0.1, 0.13], color: '#ffe27a', emissive: '#ffe27a' });
    }
  }

  const hero = W.character({
    id: 'hero', pos: [-0.6, 0, Z - 1.0], yaw: 20, height: 1.7,
    style: { shirt: '#f2a33c', hat: 'helmet', hatColor: '#f2c230', hair: 'short', skin: '#e8b98f', beard: 'stubble' },
  });
  hero.act([
    { t: 0, pose: 'crouch', blend: 0 },
    { t: at('pagi') - 1.2, pose: 'stand', blend: 0.35 },
  ]);
  hero.face([{ t: 0, eyes: 'normal', mouth: 'smile', look: [0, -0.3] }, { t: at('pagi') - 1.0, eyes: 'normal', mouth: 'flat' }]);

  // lentera
  W.light({ pos: [0.1, 0.6, Z - 1.1], color: '#ffcf7a', radius: 2.4, intensity: 0.95 });
  W.cylinder({ pos: [-0.05, 0.22, Z - 1.25], r: 0.12, h: 0.24, color: '#ffd98a', emissive: '#ffd98a', sides: 10 });

  // mandor membongkar di kejauhan (bayangan dengan lampu)
  const boss = W.character({
    id: 'boss', pos: [4.6, 0, Z + 1.2], yaw: 250, height: 1.78,
    style: { shirt: '#3c4a5c', hat: 'cap', hatColor: '#243040', hair: 'short', skin: '#c79670', beard: 'full' },
  });
  boss.act([{ t: 0, pose: 'crouch', blend: 0 }, { t: at('pagi') - 0.6, pose: 'stand', blend: 0.3 }]);
  boss.face([{ t: 0, eyes: 'angry', mouth: 'flat', brows: 'angry' }]);
  W.light({ pos: [4.6, 0.9, Z + 1.4], color: '#ffd08a', radius: 1.8, intensity: 0.7 });

  // cahaya bulan
  W.light({ pos: [-4, 3.2, -2], color: '#a8c0ff', radius: 6, intensity: 0.35 });

  // Kamera: menyusuri rel (dolly) → berhenti di pekerja → lihat mandor di kejauhan
  cam.shot(0, { target: [-1.2, 0.3, Z], yaw: 30, pitch: 8, dist: 3.4, fov: 44 });
  cam.shot(at('malam') + 1.6, { target: [1.6, 0.3, Z], yaw: 22, pitch: 7, dist: 3.2, fov: 44, ease: 'inOutSine' });
  cam.shot(at('membongkar') + 0.4, { target: hero, yaw: 14, pitch: 5, dist: 2.4, fov: 42, ease: 'inOutCubic' });
  cam.hold(at('membongkar') + 0.45, 0.25);
  cam.shot(at('membuatnya'), { target: boss, yaw: -18, pitch: 8, dist: 4.0, fov: 44, ease: 'inOutCubic' });
  cam.shot(duration, { target: [0.6, 0.45, Z], yaw: 26, pitch: 9, dist: 4.6, fov: 45 });
}
