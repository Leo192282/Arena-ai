import { BEATS as b, local } from './lib/beats.js';
// S04 — Di ketinggian 11 km: udara luar sangat tipis dan dingin (−50 °C).
// Adegan ilustrasi penuh di kanvas (silhouette pesawat + HUD ketinggian).
export const meta = {
  mode: '3d',
  world: { sky: { top: '#050f1c', bottom: '#0a1b2b' }, ambient: 0.5, sunDir: [0.4, 0.6, 0.4], lightColor: '#9fc4e4', shadow: 0 },
  grade: { vignette: 0.34, tint: '#7fb0d8', amount: 0.06 },
};

const START = 29.47;

export default function (S) {
  const { cam, at, duration } = S;
  cam.at(0, { pos: [0, 1.4, 5.0], target: [0, 1.3, 0], fov: 44 });
  cam.at(duration, { pos: [0, 1.3, 4.6], target: [0, 1.3, 0], fov: 44 });

  const stars = Array.from({ length: 56 }, (_, i) => ({
    x: ((i * 137) % 100) / 100,
    y: ((i * 61) % 52) / 100,
    r: 0.0012 + ((i * 7) % 5) * 0.0007,
    p: (i * 0.9) % 6.28,
  }));

  return {
    update() {},
    overlay(ctx, t, Wd, H) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#040d18');
      g.addColorStop(0.42, '#0b2740');
      g.addColorStop(0.72, '#1a4b6e');
      g.addColorStop(1, '#2a6c92');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, Wd, H);

      // cahaya matahari rendah di kanan atas
      const sg = ctx.createRadialGradient(Wd * 0.86, H * 0.16, 0, Wd * 0.86, H * 0.16, Wd * 0.55);
      sg.addColorStop(0, 'rgba(255,236,190,0.55)');
      sg.addColorStop(1, 'rgba(255,236,190,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, Wd, H);

      // bintang
      for (const s of stars) {
        const a = 0.35 + 0.55 * Math.abs(Math.sin(t * 0.9 + s.p));
        ctx.globalAlpha = a;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(s.x * Wd, s.y * H, Wd * s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // lapisan awan tipis jauh di bawah
      for (let i = 0; i < 7; i++) {
        const yy = H * (0.70 + (i % 3) * 0.055);
        const drift = ((t * (0.02 + i * 0.004) + i * 0.17) % 1.4) - 0.2;
        const w = Wd * (0.55 + (i % 3) * 0.22);
        const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.5);
        cg.addColorStop(0, 'rgba(198,224,244,0.28)');
        cg.addColorStop(1, 'rgba(198,224,244,0)');
        ctx.save();
        ctx.translate(drift * Wd, yy);
        ctx.scale(1, 0.28);
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, w * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // pesawat (tampak samping, sedikit menanjak)
      const cx = Wd * 0.5, cy = H * 0.44 + Math.sin(t * 0.8) * H * 0.004;
      const sc = Wd * 0.00042;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.045);

      // garis gerak
      ctx.strokeStyle = 'rgba(220,238,255,0.22)';
      ctx.lineWidth = Wd * 0.002;
      for (let i = 0; i < 4; i++) {
        const yy = -60 + i * 34;
        const len = Wd * (0.12 + 0.05 * ((i + Math.floor(t * 6)) % 3));
        ctx.beginPath();
        ctx.moveTo(-Wd * 0.30 - len, yy * sc * 22);
        ctx.lineTo(-Wd * 0.30, yy * sc * 22);
        ctx.stroke();
      }

      // badan pesawat
      ctx.fillStyle = '#e8eef5';
      ctx.beginPath();
      ctx.ellipse(0, 0, 300 * sc, 62 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      // hidung
      ctx.beginPath();
      ctx.moveTo(280 * sc, -44 * sc);
      ctx.quadraticCurveTo(360 * sc, -18 * sc, 356 * sc, 0);
      ctx.quadraticCurveTo(360 * sc, 18 * sc, 280 * sc, 44 * sc);
      ctx.closePath();
      ctx.fill();
      // ekor
      ctx.beginPath();
      ctx.moveTo(-250 * sc, -30 * sc);
      ctx.lineTo(-330 * sc, -130 * sc);
      ctx.lineTo(-240 * sc, -128 * sc);
      ctx.lineTo(-180 * sc, -30 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-270 * sc, 10 * sc);
      ctx.lineTo(-360 * sc, 26 * sc);
      ctx.lineTo(-250 * sc, 52 * sc);
      ctx.closePath();
      ctx.fill();
      // sayap (dilihat dari bawah: bidang gelap)
      ctx.fillStyle = '#b9c6d4';
      ctx.beginPath();
      ctx.moveTo(30 * sc, 40 * sc);
      ctx.lineTo(-150 * sc, 120 * sc);
      ctx.lineTo(-40 * sc, 128 * sc);
      ctx.lineTo(120 * sc, 52 * sc);
      ctx.closePath();
      ctx.fill();
      // jendela kabin
      ctx.fillStyle = '#ffe9a8';
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.arc((60 + i * 19) * sc, -10 * sc, 5.2 * sc, 0, Math.PI * 2);
        ctx.fill();
      }
      // garis biru lambung
      ctx.strokeStyle = '#3f7fb0';
      ctx.lineWidth = 10 * sc;
      ctx.beginPath();
      ctx.moveTo(-292 * sc, 8 * sc);
      ctx.lineTo(300 * sc, 8 * sc);
      ctx.stroke();
      ctx.restore();

      // garis ketinggian putus-putus
      const ly = H * 0.545;
      ctx.strokeStyle = 'rgba(255,210,63,0.75)';
      ctx.lineWidth = Wd * 0.003;
      ctx.setLineDash([Wd * 0.018, Wd * 0.014]);
      ctx.beginPath();
      ctx.moveTo(Wd * 0.08, ly);
      ctx.lineTo(Wd * 0.92, ly);
      ctx.stroke();
      ctx.setLineDash([]);

      // label
      const txt = (x, y, s, color, size, align = 'center', weight = 700) => {
        ctx.save();
        ctx.font = `${weight} ${Wd * size}px Poppins, Arial, sans-serif`;
        ctx.textAlign = align;
        ctx.textBaseline = 'middle';
        ctx.fillStyle = color;
        ctx.fillText(s, x, y);
        ctx.restore();
      };
      txt(Wd * 0.5, ly - H * 0.028, '11.000 meter', '#ffd23f', 0.036, 'center', 800);
      txt(Wd * 0.5, ly + H * 0.026, 'udara di luar sangat tipis', '#cfe9ff', 0.023, 'center', 600);

      // badge suhu
      const tp = S.prog(t, local(b.minus, START) - 0.5, local(b.minus, START) + 0.7);
      if (tp > 0) {
        ctx.save();
        ctx.globalAlpha = tp;
        const bw = Wd * 0.30, bh = H * 0.062, bx = Wd * 0.09, by = H * 0.255;
        ctx.fillStyle = 'rgba(10,26,40,0.72)';
        ctx.strokeStyle = 'rgba(159,208,238,0.75)';
        ctx.lineWidth = Wd * 0.003;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, Wd * 0.02) : ctx.rect(bx, by, bw, bh);
        ctx.fill();
        ctx.stroke();
        // kepingan salju
        ctx.strokeStyle = '#bfe6ff';
        ctx.lineWidth = Wd * 0.003;
        const sx = bx + bh * 0.55, sy = by + bh / 2, sr = bh * 0.25;
        for (let i = 0; i < 3; i++) {
          const a = (Math.PI / 3) * i;
          ctx.beginPath();
          ctx.moveTo(sx - Math.cos(a) * sr, sy - Math.sin(a) * sr);
          ctx.lineTo(sx + Math.cos(a) * sr, sy + Math.sin(a) * sr);
          ctx.stroke();
        }
        txt(bx + bh * 1.05, sy, '−50 °C', '#e6f4ff', 0.030, 'left', 800);
        ctx.restore();
      }
    },
  };
}
