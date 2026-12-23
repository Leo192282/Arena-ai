// S03 — Jantungnya dag dig dug… lalu Budi menyalakan lampu.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#03081a', bottom: '#101e40' },
    ambient: 0.7,
    lightColor: '#8b9ee8',
    sunDir: [0.15, 0.85, 0.4],
    shadow: 0.3,
    fog: { color: '#0b1530', near: 9, far: 26, max: 0.45 },
  },
  grade: { tint: '#22356a', amount: 0.18, vignette: 0.5 },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const r = props.room(W, { w: 6.5, d: 6, h: 3.0, wall: '#262e46', floor: '#201b28', rug: '#332a42' });
  props.doorOn(W, r.back, { x: 0.9, color: '#151a2e' });
  props.windowOn(W, r.back, { x: -1.7, y: 1.25, size: [1.0, 0.9], sky: ['#080f2a', '#1b2b52'], curtain: '#2a355c', moon: true });
  props.table(W, { pos: [-1.6, 0, -1.2], size: [0.8, 0.5, 0.6] });
  const lamp = props.lamp(W, { pos: [1.9, 0, -1.9], on: false });

  const tLamp = Math.max(1.0, at('lampu') + 0.15);

  // lampu menyala di tengah adegan
  const glow = W.light({ pos: [1.9, 1.75, -1.9], color: '#ffdca8', radius: 3.0, intensity: 1.15 });
  glow.update = (t, o) => { const k = S.tween(t, tLamp, tLamp + 0.35, 0, 1, 'outCubic'); o.intensity = 1.15 * k; o.visible = t > tLamp; };
  W.updaters.push(glow);

  const budi = W.character({
    id: 'budi', pos: [0.1, 0, 0.35], yaw: 14,
    style: { shirt: '#2fa39a', hair: 'short', hairColor: '#2b2118', skin: '#f0c9a5' },
  });
  budi.act([
    { t: 0, pose: 'scared', blend: 0 },
    { t: at('dag'), pose: 'panic', speed: 1.15, blend: 0.2 },
    { t: tLamp, pose: 'surprised', blend: 0.35 },
    { t: tLamp + 0.9, pose: 'idle', blend: 0.4 },
  ]);
  budi.face([
    { t: 0, eyes: 'wide', mouth: 'scream', brows: 'worried', look: [0.6, -0.3] },
    { t: at('dig'), eyes: 'wide', mouth: 'o', brows: 'raised', look: [0.9, -0.2] },
    { t: at('dug') + 0.1, eyes: 'closed', mouth: 'wavy', brows: 'worried', look: [0, 0] },
    { t: at('menyalakan'), eyes: 'half', mouth: 'flat', brows: 'worried', look: [1, 0.2] },
    { t: tLamp, eyes: 'wide', mouth: 'o', brows: 'raised', look: [1, 0] },
    { t: tLamp + 1.1, eyes: 'normal', mouth: 'smile', brows: 'flat', look: [0.3, 0] },
  ]);

  // detak jantung: papan kecil di atas kepala yang berdenyut
  const beat = W.sprite({
    pos: [0.1, 1.95, 0.35], size: [0.2, 0.2], anchor: 'center',
    draw: (ctx, t) => {
      const b = 0.85 + 0.35 * Math.max(0, Math.sin(t * 7.0));
      ctx.save(); ctx.scale(b, b);
      ctx.fillStyle = 'rgba(255,86,110,0.92)';
      ctx.beginPath();
      ctx.moveTo(0, 0.13);
      ctx.bezierCurveTo(-0.2, -0.02, -0.09, -0.2, 0, -0.09);
      ctx.bezierCurveTo(0.09, -0.2, 0.2, -0.02, 0, 0.13);
      ctx.fill(); ctx.restore();
    },
  });
  beat.update = (t, o) => {
    const k = S.tween(t, 0, 0.3, 0, 1, 'outCubic') * (1 - S.tween(t, tLamp - 0.15, tLamp + 0.25, 0, 1, 'outCubic'));
    o.visible = k > 0.02; o.opacity = k;
    o.pos = [0.1, 1.93 + 0.035 * Math.sin(t * 7.0), 0.35];
  };
  W.updaters.push(beat);

  // Kamera: close-up mendekat + shake tiap suku kata, lalu stabil saat lampu nyala
  cam.shot(0, { target: { obj: 'budi', offset: [0, 1.2, 0] }, yaw: 8, pitch: 4, dist: 3.1, fov: 42 });
  cam.shot(at('dag'), { target: { obj: 'budi', offset: [0, 1.22, 0] }, yaw: 6, pitch: 3, dist: 2.35, fov: 39 });
  cam.shake(at('dag'), 0.22, 0.03);
  cam.shake(at('dig'), 0.22, 0.028);
  cam.shake(at('dug'), 0.26, 0.034);
  cam.hold(at('dug'), 0.2);
  cam.shot(at('menyalakan'), { target: { obj: 'budi', offset: [0, 1.2, 0] }, yaw: -4, pitch: 2, dist: 2.6, fov: 40 });
  cam.shot(tLamp + 0.2, { target: { obj: 'budi', offset: [0, 1.15, 0] }, yaw: 12, pitch: 4, dist: 3.0, fov: 42, ease: 'outExpo' });
  cam.shot(duration, { target: budi, yaw: 22, pitch: 6, dist: 3.4, fov: 43 });
}
