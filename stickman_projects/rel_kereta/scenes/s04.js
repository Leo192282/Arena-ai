// S04 — Malam: mandor membongkar celah. Paginya si pekerja membuatnya lagi tanpa bicara.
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
  props.ground(W, { color: '#46543f', hillColor: '#384734' });
  W.plane({ pos: [0, 0.01, Z], size: [40, 4.2], color: '#57554f', seg: 2, outline: false });
  for (let i = -12; i <= 12; i++) W.box({ pos: [i * 1.15, 0.02, Z], size: [0.28, 0.16, 2.5], color: '#3a2c1e' });
  for (const dz of [-0.75, 0.75]) W.box({ pos: [0, 0.19, Z + dz], size: [34, 0.09, 0.12], color: '#8e959d', mat: 'steel' });

  // titik-titik celah yang dia buat (berkilau di malam)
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
    { t: at('pagi') - 1.4, pose: 'reach', blend: 0.3 },
    { t: at('membuatnya') - 0.2, pose: 'stand', blend: 0.35 },
  ]);
  hero.face([
    { t: 0, eyes: 'normal', mouth: 'smile', look: [0, -0.3] },
    { t: at('pagi') - 1.0, eyes: 'normal', mouth: 'flat' },
  ]);

  // lentera di tanah
  W.light({ pos: [0.1, 0.6, Z - 1.1], color: '#ffcf7a', radius: 2.4, intensity: 0.95 });
  W.cylinder({ pos: [-0.05, 0.22, Z - 1.25], r: 0.12, h: 0.24, color: '#ffd98a', emissive: '#ffd98a', sides: 10 });

  // mandor membongkar di kejauhan
  const boss = W.character({
    id: 'boss', pos: [4.6, 0, Z + 1.2], yaw: 250, height: 1.78,
    style: { shirt: '#3c4a5c', hat: 'cap', hatColor: '#243040', hair: 'short', skin: '#c79670', beard: 'full' },
  });
  boss.act([{ t: 0, pose: 'crouch', blend: 0 }, { t: at('mengunci') + 0.2, pose: 'work', speed: 1.2, blend: 0.3 }]);
  boss.face([{ t: 0, eyes: 'angry', mouth: 'flat', brows: 'angry' }]);
  W.light({ pos: [4.6, 0.9, Z + 1.4], color: '#ffd08a', radius: 1.8, intensity: 0.7 });
  W.light({ pos: [-4, 3.2, -2], color: '#a8c0ff', radius: 6, intensity: 0.35 });

  // fajar menjelang akhir: cahaya hangat menerpa rel
  const dawn = W.light({ pos: [-6, 1.4, 2.0], color: '#ffb977', radius: 9, intensity: 0 });
  dawn.update = (t, o) => { o.intensity = S.tween(t, at('pagi') - 1.2, at('pagi') + 1.2, 0, 0.75, 'inOutSine'); };
  W.updaters.push(dawn);

  // Kamera: susuri rel (malam) → tangan mandor → rel kosong tanpa celah → pekerja datang saat fajar
  cam.at(0, { pos: [-1.6, 1.1, 3.6], target: [-0.9, 0.4, 0.0], fov: 42 });
  cam.at(at('malam') + 1.6, { pos: [1.4, 0.9, 3.0], target: [1.2, 0.35, 0.0], fov: 43, ease: 'inOutSine' });
  cam.at(at('membongkar') + 0.4, { pos: [3.9, 1.5, 3.4], target: [4.6, 0.5, 1.2], fov: 40, ease: 'inOutCubic' });
  cam.hold(at('membongkar') + 0.45, 0.2);
  cam.at(at('pagi') - 1.0, { pos: [1.3, 1.35, 3.5], target: [-0.3, 0.75, -1.0], fov: 43, ease: 'inOutCubic' });
  cam.at(at('membuatnya'), { pos: [1.5, 1.7, 4.3], target: { obj: 'hero', offset: [0, 1.1, 0] }, fov: 43, ease: 'inOutCubic' });
  cam.at(duration, { pos: [2.6, 2.0, 4.6], target: [0.4, 0.8, -0.4], fov: 45 });
}
