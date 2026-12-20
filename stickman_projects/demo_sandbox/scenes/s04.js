// S04 — Ternyata cuma Momo, kucing yang kelaparan.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#0d1a38', bottom: '#1e3159' },
    ambient: 0.86,
    lightColor: '#ffe0b0',
    sunDir: [0.3, 0.8, 0.35],
    shadow: 0.24,
  },
  grade: { tint: '#3a2f55', amount: 0.06, vignette: 0.34, light: { at: [0.78, 0.12], color: 'rgba(255,214,150,0.26)' } },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const r = props.room(W, { w: 6, d: 5.5, h: 3.0, wall: '#3c3a52', floor: '#2a2434', checker: ['#f2efe6', '#d8d3c4'], checkerN: 10 });
  props.windowOn(W, r.back, { x: -1.5, y: 1.3, size: [1.0, 0.9], sky: ['#0a1430', '#243a68'], curtain: '#3a4570', moon: true });
  const fr = props.fridge(W, { pos: [-2.2, 0, -2.2], rotY: 90 });
  props.table(W, { pos: [2.5, 0, -2.3], size: [1.0, 0.55, 0.7] });
  W.light({ pos: [0.4, 2.2, -1.4], color: '#ffe6b8', radius: 3.4, intensity: 0.85 });

  // Momo — kucing oranye (billboard 2D, gaya sama dengan karakter)
  const momo = W.sprite({
    pos: [1.0, 0.02, -1.85], size: [0.62, 0.42], anchor: 'bottom', id: 'momo',
    draw: (ctx, t) => {
      const wag = Math.sin(t * 3.4) * 0.1;
      ctx.strokeStyle = '#c9762a'; ctx.lineWidth = 0.055; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0.24, -0.18); ctx.quadraticCurveTo(0.42 + wag, -0.3, 0.36 + wag, -0.5); ctx.stroke();
      ctx.fillStyle = '#e8973c'; ctx.strokeStyle = '#2a1f18'; ctx.lineWidth = 0.018;
      ctx.beginPath(); ctx.ellipse(0, -0.17, 0.3, 0.16, 0, 0, 7); ctx.fill(); ctx.stroke();            // badan
      ctx.beginPath(); ctx.ellipse(-0.23, -0.31, 0.13, 0.115, 0, 0, 7); ctx.fill(); ctx.stroke();     // kepala
      ctx.beginPath(); ctx.moveTo(-0.32, -0.38); ctx.lineTo(-0.36, -0.5); ctx.lineTo(-0.24, -0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-0.15, -0.4); ctx.lineTo(-0.12, -0.51); ctx.lineTo(-0.06, -0.41); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2a1f18';
      ctx.beginPath(); ctx.arc(-0.27, -0.32, 0.018, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(-0.18, -0.32, 0.018, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(-0.225, -0.27, 0.014, 0, 7); ctx.fill();                                // hidung
      ctx.strokeStyle = '#2a1f18'; ctx.lineWidth = 0.012;
      ctx.beginPath(); ctx.moveTo(-0.225, -0.26); ctx.lineTo(-0.24, -0.235); ctx.moveTo(-0.225, -0.26); ctx.lineTo(-0.21, -0.235); ctx.stroke();
      for (const dx of [-0.045, 0.045]) {                                                              // kumis
        ctx.beginPath(); ctx.moveTo(-0.225 + dx, -0.28); ctx.lineTo(-0.225 + dx * 2.6, -0.30); ctx.stroke();
      }
    },
  });
  momo.update = (t, o) => { o.pos = [1.0, 0.02 + 0.012 * Math.sin(t * 3.2), -1.85]; };
  W.updaters.push(momo);

  const budi = W.character({
    id: 'budi', pos: [1.55, 0, 0.15], yaw: -34,
    style: { shirt: '#2fa39a', hair: 'short', hairColor: '#2b2118', skin: '#f0c9a5' },
  });
  budi.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: at('momo') - 0.25, pose: 'surprised', blend: 0.3 },
    { t: at('kucing'), pose: 'laughHard', speed: 0.95, blend: 0.35 },
  ]);
  budi.face([
    { t: 0, eyes: 'wide', mouth: 'o', brows: 'raised', look: [-0.5, -0.2] },
    { t: at('momo') , eyes: 'wide', mouth: 'open', brows: 'raised', look: [-0.6, -0.3] },
    { t: at('kucing') + 0.2, eyes: 'happy', mouth: 'grin', brows: 'flat', look: [-0.4, -0.25] },
  ]);

  // Kamera: low angle ke kucing (reveal) → pan ke Budi tertawa
  cam.shot(0, { target: { obj: 'momo', offset: [0, 0.2, 0] }, yaw: -24, pitch: 3, dist: 2.7, fov: 44 });
  cam.shot(at('momo'), { target: { obj: 'momo', offset: [0, 0.22, 0] }, yaw: -6, pitch: 5, dist: 2.15, fov: 42, ease: 'outCubic' });
  cam.hold(at('momo'), 0.25);
  cam.shot(at('kucing'), { target: budi, yaw: 18, pitch: 6, dist: 3.4, fov: 43, ease: 'inOutCubic' });
  cam.shot(duration, { target: { obj: 'budi', offset: [0, 0.95, 0] }, yaw: 8, pitch: 4, dist: 2.9, fov: 42, ease: 'outCubic' });
}
