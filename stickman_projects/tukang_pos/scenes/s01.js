// S01 — HOOK: pagi. Tukang pos mengetuk pintu sekali, sangat pelan, lalu pergi tanpa menunggu.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#a5d2f7', bottom: '#eef8ff' },
    ambient: 0.9,
    sunDir: [-0.35, 0.85, 0.4],
    lightColor: '#fff6e0',
    shadow: 0.22,
  },
  grade: { vignette: 0.22 },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  // Jalan kampung + rumah nenek
  props.ground(W, { color: '#7cc45a', hillColor: '#68b04c' });
  W.plane({ pos: [0, 0.012, 0.55], size: [18, 4.6], color: '#d3c8b0', seg: 2, outline: false });
  props.house(W, { pos: [0, 0, -4.2], w: 6.4, d: 4.5, doorX: 0.2, door: '#b7553f', color: '#e8dfd0', roof: '#9a4f3b' });
  props.house(W, { pos: [-7.2, 0, -6.4], w: 5, d: 4, color: '#d6cdba', roof: '#7d4a3a' });
  props.tree(W, { pos: [-3.9, 0, -1.9], h: 3.6, color: '#4fae4a' });
  props.bush(W, { pos: [3.8, 0, -1.6], color: '#4a9c45' });
  props.lampPost(W, { pos: [-2.4, 0, 1.4], h: 3.0 });

  const pos = W.character({
    id: 'pos', pos: [-3.0, 0, 0.7], yaw: 86, height: 1.68,
    style: { shirt: '#2f6fb6', hat: 'cap', hatColor: '#1f4c86', hair: 'short', skin: '#e8b98f' },
  });
  const tArrive = Math.max(1.6, at('mengetuk') - 0.5);
  const tKnock = tArrive + 0.35;
  const tLeave = tKnock + 1.6;
  pos.act([
    { t: 0, pose: 'walk' },
    { t: tArrive, pose: 'idle', blend: 0.25 },
    { t: tKnock + 0.1, pose: 'reach', blend: 0.2 },
    { t: tKnock + 0.65, pose: 'idle', blend: 0.25 },
    { t: tLeave, pose: 'walk' },
  ]);
  pos.move([
    { t: 0, v: [-3.0, 0, 0.7] },
    { t: tArrive, v: [0.2, 0, -0.35], ease: 'inOutSine' },
    { t: tLeave, v: [0.2, 0, -0.35] },
    { t: duration, v: [4.6, 0, 0.8], ease: 'inOutSine' },
  ]);
  pos.turn([{ t: 0, v: 86 }, { t: tArrive - 0.2, v: 132 }, { t: tLeave, v: 92 }]);
  pos.face([
    { t: 0, eyes: 'normal', mouth: 'flat' },
    { t: tKnock, eyes: 'half', mouth: 'smile', look: [-0.2, 0.2] },
    { t: tLeave, eyes: 'normal', mouth: 'smile', look: [-0.6, 0.2] },
  ]);
  // ketukan: tangan kanan ke pintu (permukaan pintu z ≈ -1.92)
  pos.reach([{ hand: 'R', target: [0.2, 1.15, -1.9], from: tKnock, to: tKnock + 0.45 }]);

  // gelombang ketukan pelan
  const ring = W.sprite({
    mode: 'fixed', pos: [0.2, 1.15, -1.88], size: [0.6, 0.6], anchor: 'center',
    draw: (ctx, t) => {
      const k = (t - tKnock) / 0.8;
      if (k < 0 || k > 1) return;
      ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - k)})`;
      ctx.lineWidth = 0.03;
      ctx.beginPath(); ctx.arc(0, 0, 0.07 + k * 0.26, 0, 7); ctx.stroke();
    },
  });
  ring.update = (t, o) => { o.visible = t > tKnock - 0.05 && t < tKnock + 0.95; };
  W.updaters.push(ring);

  // Kamera: establish rumah → ikuti → ketukan (dekat) → dia pergi, tahan di pintu
  cam.shot(0, { target: [0.0, 1.15, -0.9], yaw: 54, pitch: 13, dist: 8.8, fov: 46 });
  cam.shot(tArrive - 0.3, { target: pos, yaw: 42, pitch: 6, dist: 4.8, fov: 44 });
  cam.shot(tKnock + 0.2, { target: [0.2, 1.15, -1.35], yaw: 48, pitch: 6, dist: 4.2, fov: 42, ease: 'outCubic' });
  cam.hold(tKnock + 0.25, 0.3);
  cam.shot(tLeave + 0.6, { target: pos, yaw: 30, pitch: 6, dist: 5.0, fov: 45 });
  cam.shot(duration, { target: [0.2, 1.25, -1.9], yaw: 18, pitch: 5, dist: 5.2, fov: 43, ease: 'outCubic' });
}
