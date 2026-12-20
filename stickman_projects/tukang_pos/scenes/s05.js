// S05 — TWIST: di balik pintu, nenek menempelkan tangan. Ketukan pelan itulah yang dia tunggu.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#16203c', bottom: '#2a3358' },
    ambient: 0.62,
    lightColor: '#ffdca8',
    sunDir: [0.2, 0.8, 0.4],
    shadow: 0.24,
  },
  grade: { tint: '#4a3350', amount: 0.14, vignette: 0.38, light: { at: [0.8, 0.1], color: 'rgba(255,206,150,0.26)' } },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const r = props.room(W, { w: 5.2, d: 4.6, h: 2.9, wall: '#e0cbb4', floor: '#b98f62', rug: '#a05a52' });
  const door = props.doorOn(W, r.back, { x: 0.7, color: '#7a4a33' });
  props.frameOn(W, r.left, { x: 0.4, y: 1.6, size: [0.5, 0.6], bg: '#f6e6c8', accent: '#b4794f' });
  props.chair(W, { pos: [-1.5, 0, -1.4], rotY: 24, color: '#8a5a3c' });
  props.table(W, { pos: [-1.9, 0, -0.2], size: [0.7, 0.6, 0.6], color: '#9a6a45' });
  W.light({ pos: [0.2, 2.1, -0.4], color: '#ffd9a2', radius: 3.0, intensity: 0.9 });
  W.light({ pos: [0.7, 1.3, -2.1], color: '#ffe6bc', radius: 1.2, intensity: 0.5 });

  const tKnock2 = Math.max(0.8, at('ketukan') - 0.85);

  const nenek = W.character({
    id: 'nenek', pos: [0.7, 0, -1.35], yaw: 178, height: 1.48,
    style: { shirt: '#a8758a', hair: 'bun', hairColor: '#d6d6de', skin: '#e9c6a8', glasses: true, headShape: 'round' },
  });
  nenek.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: tKnock2, pose: 'surprised', blend: 0.35 },
    { t: tKnock2 + 0.6, pose: 'reach', blend: 0.3 },
    { t: at('menyelamatkan') - 0.3, pose: 'idle', blend: 0.35 },
  ]);
  nenek.face([
    { t: 0, eyes: 'closed', mouth: 'flat', brows: 'sad' },
    { t: tKnock2, eyes: 'wide', mouth: 'o', brows: 'raised' },
    { t: tKnock2 + 0.8, eyes: 'half', mouth: 'smile', brows: 'flat' },
    { t: at('menyelamatkan') - 0.3, eyes: 'happy', mouth: 'grin', brows: 'flat' },
  ]);
  // tangan menempel ke pintu (pintu di dinding belakang, z = -2.3)
  nenek.reach([{ hand: 'R', target: [0.7, 1.05, -2.28], from: tKnock2 + 0.5, to: duration }]);
  nenek.turn([{ t: 0, v: 178 }, { t: at('menyelamatkan') - 0.25, v: 30 }]);

  // getaran ketukan pelan di pintu
  const rings = W.sprite({
    mode: 'fixed', pos: [0.7, 1.05, -2.26], size: [0.9, 0.9], anchor: 'center',
    draw: (ctx, t) => {
      for (let i = 0; i < 3; i++) {
        const k = ((t - tKnock2 - i * 0.35) / 0.9);
        if (k < 0 || k > 1) continue;
        ctx.strokeStyle = `rgba(255,226,168,${0.75 * (1 - k)})`;
        ctx.lineWidth = 0.02;
        ctx.beginPath(); ctx.arc(0, 0, 0.05 + k * 0.3, 0, 7); ctx.stroke();
      }
    },
  });
  rings.update = (t, o) => { o.visible = t > tKnock2 - 0.1; };
  W.updaters.push(rings);

  // Kamera: dari belakang nenek → tangan di pintu → wajahnya saat menoleh
  cam.shot(0, { target: { obj: 'nenek', offset: [0, 1.25, 0] }, yaw: 12, pitch: 8, dist: 3.0, fov: 44 });
  cam.shot(tKnock2 + 0.2, { target: { obj: 'nenek', offset: [0, 1.1, 0] }, yaw: 6, pitch: 4, dist: 2.4, fov: 42, ease: 'inOutCubic' });
  cam.hold(tKnock2 + 0.25, 0.25);
  cam.shot(tKnock2 + 1.1, { target: [0.7, 1.05, -1.9], yaw: -8, pitch: 2, dist: 1.5, fov: 39, ease: 'outCubic' });
  cam.shot(at('menyelamatkan') + 0.2, { target: { obj: 'nenek', offset: [0, 1.2, 0] }, yaw: 24, pitch: 4, dist: 2.0, fov: 41, ease: 'inOutCubic' });
  cam.shot(duration, { target: { obj: 'nenek', offset: [0, 1.2, 0] }, yaw: 4, pitch: 3, dist: 1.75, fov: 40, ease: 'outCubic' });
}
