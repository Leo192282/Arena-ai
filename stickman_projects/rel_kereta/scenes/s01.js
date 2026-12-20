// S01 — HOOK: seorang pekerja rel menyisakan celah dua milimeter di setiap sambungan. Mandornya marah besar.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#8fc4e8', bottom: '#f2ead6' },
    ambient: 0.9,
    sunDir: [-0.4, 0.85, 0.35],
    lightColor: '#fff2da',
    shadow: 0.24,
  },
  grade: { vignette: 0.24 },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const Z = 0;
  props.ground(W, { color: '#c9b98a', hillColor: '#b3a274' });
  W.plane({ pos: [0, 0.01, Z], size: [40, 4.2], color: '#9c9282', seg: 2, outline: false });
  // bantalan + rel
  for (let i = -12; i <= 12; i++) {
    W.box({ pos: [i * 1.15, 0.02, Z], size: [0.28, 0.16, 2.5], color: '#6b5138' });
  }
  for (const dz of [-0.75, 0.75]) {
    W.box({ pos: [0, 0.19, Z + dz], size: [34, 0.09, 0.12], color: '#b9bec6', mat: 'steel' });
  }
  // sambungan rel: dua ujung dengan celah tipis yang dia sisakan
  W.box({ pos: [0.35, 0.2, Z - 0.75], size: [0.34, 0.1, 0.125], color: '#cfd4dc', mat: 'steel' });
  W.box({ pos: [0.35, 0.2, Z + 0.75], size: [0.34, 0.1, 0.125], color: '#cfd4dc', mat: 'steel' });

  // pekerja rel
  const hero = W.character({
    id: 'hero', pos: [-0.2, 0, Z - 1.15], yaw: 24, height: 1.7,
    style: { shirt: '#f2a33c', hat: 'helmet', hatColor: '#f2c230', hair: 'short', skin: '#e8b98f', beard: 'stubble' },
  });
  hero.act([{ t: 0, pose: 'crouch', blend: 0 }, { t: at('celah') + 0.6, pose: 'reach', blend: 0.25 }, { t: at('mandor') - 0.2, pose: 'stand', blend: 0.3 }]);
  hero.face([{ t: 0, eyes: 'normal', mouth: 'flat', look: [0, -0.4] }, { t: at('mandor'), eyes: 'wide', mouth: 'flat', brows: 'raised' }]);

  // mandor datang marah
  const boss = W.character({
    id: 'boss', pos: [-3.4, 0, Z + 1.5], yaw: 296, height: 1.78,
    style: { shirt: '#3c4a5c', hat: 'cap', hatColor: '#243040', hair: 'short', skin: '#d9a976', beard: 'full' },
  });
  const tBoss = Math.max(1.5, at('mandor') - 0.6);
  boss.act([{ t: 0, pose: 'walk' }, { t: tBoss, pose: 'point', blend: 0.25 }, { t: tBoss + 0.9, pose: 'angry', blend: 0.3 }, { t: at('anjlok') + 0.4, pose: 'pointUp', blend: 0.3 }]);
  boss.move([{ t: 0, v: [-3.4, 0, Z + 1.5] }, { t: tBoss, v: [-1.35, 0, Z + 0.95], ease: 'outCubic' }]);
  boss.turn([{ t: 0, v: 296 }, { t: tBoss, v: 330 }]);
  boss.face([{ t: 0, eyes: 'angry', mouth: 'scream', brows: 'angry' }, { t: tBoss + 1.0, eyes: 'angry', mouth: 'open', brows: 'angry' }]);

  // Kamera
  cam.shot(0, { target: [0, 0.35, Z], yaw: 46, pitch: 16, dist: 8.6, fov: 46 });
  cam.shot(at('celah') + 0.3, { target: [0.2, 0.3, Z - 0.4], yaw: 34, pitch: 10, dist: 3.0, fov: 42, ease: 'inOutCubic' });
  cam.hold(at('celah') + 0.35, 0.25);
  cam.shot(tBoss + 0.5, { target: boss, yaw: 20, pitch: 6, dist: 3.6, fov: 44, ease: 'inOutCubic' });
  cam.shot(at('anjlok'), { target: hero, yaw: -8, pitch: 4, dist: 2.6, fov: 41, ease: 'outCubic' });
  cam.shot(duration, { target: boss, yaw: 12, pitch: 4, dist: 2.9, fov: 42 });
}
