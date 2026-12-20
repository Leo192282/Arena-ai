// S03 — REKAMAN CCTV (mode 2D, layar penuh): tukang pos berdiri diam tiga detik, telinga menempel ke pintu.
export const meta = {
  mode: '2d',
  stage: { bg: ['#0a1114', '#0a1114'] },
  grade: { vignette: 0.45 },
};

export default function (S) {
  const { layer, cam, at, duration, tween } = S;

  const W = 1080, H = 1920;
  const tStand = Math.max(0.3, at('berdiri') - 0.35);

  const base = layer({ parallax: 0 });
  base.draw((ctx, t) => {
    // ---- latar lorong malam (rekaman) ----
    const g = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
    g.addColorStop(0, '#1d2b2b'); g.addColorStop(0.45, '#33474a'); g.addColorStop(1, '#1a2623');
    ctx.fillStyle = g; ctx.fillRect(-W / 2, -H / 2, W, H);

    // lantai + garis perspektif lorong
    ctx.fillStyle = '#3b524d'; ctx.fillRect(-W / 2, 300, W, 660);
    ctx.strokeStyle = 'rgba(210,240,232,0.2)'; ctx.lineWidth = 5;
    for (const k of [-0.8, -0.4, 0.05, 0.45, 0.8]) {
      ctx.beginPath(); ctx.moveTo(k * W * 0.5, 960); ctx.lineTo(k * W * 0.16, 300); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-W / 2, 300); ctx.lineTo(W / 2, 300); ctx.stroke();

    // pintu nenek
    const dw = 300, dx = 60, dtop = -190, dh = 490;
    ctx.fillStyle = '#6b5138'; ctx.fillRect(dx, dtop, dw, dh);
    ctx.strokeStyle = '#a4865f'; ctx.lineWidth = 10; ctx.strokeRect(dx, dtop, dw, dh);
    ctx.fillStyle = '#e0cf9a'; ctx.beginPath(); ctx.arc(dx + dw - 45, dtop + dh * 0.6, 13, 0, 7); ctx.fill();

    // ---- siluet tukang pos: datang → berdiri & menempel telinga → pergi ----
    const arrive = tween(t, 0, 1.1, -620, 40, 'outCubic');
    const tLeave = Math.max(tStand + 0.8, at('pergi') - 0.4);
    const leave = tween(t, tLeave, tLeave + 1.0, 0, -760, 'inCubic');
    const x = arrive + leave;
    const lean = t > tStand && t < tLeave ? 0.12 : 0;
    ctx.save(); ctx.translate(x, 0); ctx.scale(0.62, 0.62); ctx.rotate(lean);
    ctx.fillStyle = '#f4fbf7';
    ctx.beginPath(); ctx.arc(60, -300, 66, 0, 7); ctx.fill();                    // kepala
    ctx.fillRect(10, -240, 110, 250);                                            // badan
    ctx.fillRect(28, 8, 30, 210);                                                // kaki kiri
    ctx.fillRect(80, 8, 30, 210);                                                // kaki kanan
    ctx.fillRect(120, -215, 80, 26);                                             // lengan menempel pintu
    ctx.fillRect(-30, -220, 44, 26);                                             // lengan lain
    ctx.restore();

    // ---- overlay kamera ----
    if (Math.sin(t * 6.5) > 0) { ctx.fillStyle = '#ff4a4a'; ctx.beginPath(); ctx.arc(-W / 2 + 80, -H / 2 + 80, 22, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#f2fff9'; ctx.font = 'bold 46px Poppins'; ctx.textAlign = 'left';
    ctx.fillText('REC', -W / 2 + 112, -H / 2 + 96);
    ctx.font = '36px Poppins'; ctx.textAlign = 'right';
    ctx.fillText('04:12  12/03', W / 2 - 60, -H / 2 + 92);
    ctx.textAlign = 'left';
    ctx.fillText('CAM 01 — DEPAN RUMAH', -W / 2 + 56, H / 2 - 64);

    // scanline + grain + vignette
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let y = -H / 2; y < H / 2; y += 26) ctx.fillRect(-W / 2, y, W, 7);
    for (let i = 0; i < 320; i++) {
      const gx = (Math.sin(i * 91.7 + t * 0.4) * 0.5 + 0.5) * W - W / 2;
      const gy = (Math.sin(i * 47.3 + t * 0.7) * 0.5 + 0.5) * H - H / 2;
      ctx.fillStyle = `rgba(255,255,255,${0.03 + (i % 4) * 0.012})`;
      ctx.fillRect(gx, gy, 8, 8);
    }
    const vg = ctx.createRadialGradient(0, 0, H * 0.12, 0, 0, H * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = vg; ctx.fillRect(-W / 2, -H / 2, W, H);
  });

  // kamera 2D: push-in halus ke rekaman
  cam.shot(0, { x: 0, y: 0, zoom: 1.0 });
  cam.shot(tStand, { x: 0, y: 20, zoom: 1.06, ease: 'inOutSine' });
  cam.shake(tStand, 0.3, 4);
  cam.shot(tStand + 2.2, { x: 10, y: 40, zoom: 1.12, ease: 'inOutSine' });
  cam.shot(duration, { x: 20, y: 56, zoom: 1.18 });
}
