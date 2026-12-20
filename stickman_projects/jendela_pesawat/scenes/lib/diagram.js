// Diagram 2D potongan jendela pesawat — digambar di kanvas, jadi selalu terbaca di 9:16.

const F = (px) => px; // px pada lebar referensi

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function arrowHead(ctx, x, y, size, color, dir = 1) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + dir * size, y);
  ctx.lineTo(x - dir * size * 0.6, y - size * 0.7);
  ctx.lineTo(x - dir * size * 0.6, y + size * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * o = {
 *   t, spread (0..1 jarak antar panel), glow (0..1 lubang menyala),
 *   flow (0..1 udara mengalir), drops (0..1 embun), frost (0..1 es),
 *   labels: 'none'|'layers'|'pressure'|'balance'|'moisture',
 *   screenLabels: bool (KABIN / LUAR)
 * }
 */
export function drawSection(ctx, W, H, o) {
  const t = o.t || 0;
  const x0 = W * 0.10, x1 = W * 0.90;
  const yTop = H * 0.27, yBot = H * 0.68;
  const midY = (yTop + yBot) / 2;
  const gap = W * (0.055 + 0.035 * (o.spread || 0));
  const paneW = W * 0.032;
  const cx = W * 0.50;
  const cxScratch = cx - gap - paneW;
  const cxMid = cx;
  const cxOuter = cx + gap + paneW;

  // zona kabin (kiri)
  const gCabin = ctx.createLinearGradient(x0, 0, cxScratch, 0);
  gCabin.addColorStop(0, 'rgba(255,214,150,0.16)');
  gCabin.addColorStop(1, 'rgba(255,214,150,0.02)');
  ctx.fillStyle = gCabin;
  rr(ctx, x0, yTop, cxScratch - x0, yBot - yTop, W * 0.02);
  ctx.fill();

  // zona luar (kanan)
  const gOut = ctx.createLinearGradient(cxOuter, 0, x1, 0);
  gOut.addColorStop(0, 'rgba(120,190,240,0.04)');
  gOut.addColorStop(1, 'rgba(120,190,240,0.14)');
  ctx.fillStyle = gOut;
  rr(ctx, cxOuter + paneW, yTop, x1 - cxOuter - paneW, yBot - yTop, W * 0.02);
  ctx.fill();

  // tiga panel
  const pane = (x, w, fill, stroke) => {
    const g = ctx.createLinearGradient(x, yTop, x + w, yBot);
    g.addColorStop(0, fill[0]);
    g.addColorStop(1, fill[1]);
    ctx.fillStyle = g;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = W * 0.003;
    rr(ctx, x, yTop, w, yBot - yTop, w * 0.4);
    ctx.fill();
    ctx.stroke();
  };
  pane(cxScratch, paneW, ['#d9f0ff', '#9fcfe8'], 'rgba(220,245,255,0.9)');
  pane(cxMid, paneW, ['#9fdcf7', '#4fa6cf'], 'rgba(200,240,255,0.95)');
  pane(cxOuter, paneW, ['#5fb4dd', '#2a7fa8'], 'rgba(180,230,255,0.95)');

  // lubang di panel tengah
  const hy = midY - H * 0.03;
  const hr = W * 0.012;
  ctx.save();
  if (o.glow > 0) {
    ctx.shadowColor = 'rgba(255,210,63,0.95)';
    ctx.shadowBlur = W * 0.05 * o.glow;
  }
  ctx.fillStyle = o.glow > 0.15 ? '#ffd23f' : '#0d1c28';
  ctx.beginPath();
  ctx.arc(cxMid + paneW / 2, hy, hr, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // embun di rongga (antara panel tengah & luar)
  if (o.drops > 0) {
    const n = 16;
    for (let i = 0; i < n; i++) {
      const p = (i / n) * 2 * Math.PI + t * 0.6;
      const dx = cxMid + paneW + (gap - paneW) * (0.35 + 0.3 * Math.sin(p * 1.7));
      const dy = yTop + ((i * 37) % 100) / 100 * (yBot - yTop) * 0.92 + H * 0.02;
      ctx.globalAlpha = 0.85 * o.drops;
      ctx.fillStyle = '#dff2ff';
      ctx.beginPath();
      ctx.arc(dx + Math.sin(p) * W * 0.006, dy, W * 0.0065, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // es di tepi panel luar
  if (o.frost > 0) {
    ctx.save();
    ctx.globalAlpha = 0.9 * o.frost;
    ctx.strokeStyle = '#eaf7ff';
    ctx.lineWidth = W * 0.003;
    for (let i = 0; i < 9; i++) {
      const y = yTop + (i + 0.5) * (yBot - yTop) / 9;
      ctx.beginPath();
      ctx.moveTo(cxOuter + paneW * 0.15, y);
      ctx.lineTo(cxOuter + paneW * 0.85, y - H * 0.008);
      ctx.stroke();
    }
    ctx.restore();
  }

  // aliran udara dari kabin → lubang → rongga
  if (o.flow > 0) {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const k = ((t * 0.55 + i / n) % 1);
      const x = cxScratch - W * 0.10 + k * (gap + paneW + W * 0.10);
      const y = hy + (i - (n - 1) / 2) * W * 0.022 * (1 - k * 0.6);
      ctx.globalAlpha = (0.25 + 0.65 * Math.sin(Math.PI * k)) * o.flow;
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.arc(x, y, W * 0.008, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // panah tekanan kabin (kiri → kanan)
  if (o.arrows > 0) {
    const rows = 5;
    const a = o.arrows;
    const ay0 = yTop + H * 0.125, ay1 = yBot - H * 0.025;
    for (let i = 0; i < rows; i++) {
      const y = ay0 + (i + 0.5) * (ay1 - ay0) / rows;
      const phase = Math.sin(t * 2.2 + i * 0.7);
      ctx.globalAlpha = 0.9 * a;
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = W * 0.006;
      const xA = x0 + W * 0.02 + phase * W * 0.01;
      const xB = cxScratch - W * 0.03;
      ctx.beginPath();
      ctx.moveTo(xA, y);
      ctx.lineTo(xB, y);
      ctx.stroke();
      arrowHead(ctx, xB, y, W * 0.014, '#ffd23f', 1);
    }
    // panah kecil dari luar
    for (let i = 0; i < 3; i++) {
      const y = ay0 + (i + 1) * (ay1 - ay0) / 4;
      ctx.globalAlpha = 0.75 * a;
      ctx.strokeStyle = '#8fd0f0';
      ctx.lineWidth = W * 0.005;
      ctx.beginPath();
      ctx.moveTo(x1 - W * 0.02, y);
      ctx.lineTo(cxOuter + paneW + W * 0.04, y);
      ctx.stroke();
      arrowHead(ctx, cxOuter + paneW + W * 0.04, y, W * 0.011, '#8fd0f0', -1);
    }
    ctx.globalAlpha = 1;
  }

  // label zona
  const txt = (x, y, s, color, size = 0.026, align = 'center', weight = 800) => {
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.font = `${weight} ${W * size}px Poppins, Arial, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
    ctx.restore();
  };
  if (o.screenLabels) {
    const cz = (x0 + cxScratch) / 2, oz = (cxOuter + paneW + x1) / 2;
    txt(cz, yTop + H * 0.032, 'KABIN', '#ffd23f', 0.029);
    txt(cz, yTop + H * 0.066, 'tekanan tinggi', '#ffe9a8', 0.019, 'center', 600);
    txt(oz, yTop + H * 0.032, 'LUAR', '#9fd0ee', 0.029);
    txt(oz, yTop + H * 0.066, 'tekanan rendah', '#cfe9ff', 0.019, 'center', 600);
    txt(oz, yTop + H * 0.098, '−50 °C', '#cfe9ff', 0.019, 'center', 600);
  }

  // label panel (kiri-bawah)
  if (o.labels === 'layers') {
    const items = [
      ['panel luar — menahan beban', '#7cc6ea'],
      ['panel tengah — berlubang', '#9fdcf7'],
      ['panel tipis (scratch)', '#e2f4ff'],
    ];
    items.forEach(([s, c], i) => {
      const y = H * 0.115 + i * H * 0.033;
      ctx.fillStyle = c;
      rr(ctx, x0, y - W * 0.010, W * 0.018, W * 0.018, W * 0.004);
      ctx.fill();
      txt(x0 + W * 0.030, y, s, c, 0.021, 'left', 700);
    });
  }
}

/** Inset pembesaran: permukaan panel dengan lubang kecil (bleed hole). */
export function drawHoleZoom(ctx, W, H, cx, cy, R, p = 1) {
  if (p <= 0) return;
  const r = R * (0.75 + 0.25 * p);
  ctx.save();
  ctx.globalAlpha = Math.min(1, p * 1.4);
  // panel gelap di belakang inset supaya terbaca di dinding terang
  const pw = r * 2.5, ph = r * 3.15;
  ctx.fillStyle = 'rgba(6,14,22,0.78)';
  ctx.strokeStyle = 'rgba(159,208,238,0.55)';
  ctx.lineWidth = W * 0.0025;
  const px = cx - pw / 2, py = cy - r * 1.22;
  rr(ctx, px, py, pw, ph, W * 0.02);
  ctx.fill();
  ctx.stroke();
  // garis penghubung
  ctx.strokeStyle = 'rgba(255,210,63,0.55)';
  ctx.lineWidth = W * 0.0025;
  ctx.setLineDash([W * 0.008, W * 0.008]);
  ctx.beginPath();
  ctx.moveTo(cx + r * 0.7, cy + r * 0.7);
  ctx.lineTo(cx + r * 1.9, cy + r * 1.85);
  ctx.stroke();
  ctx.setLineDash([]);

  // bulatan inset
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.save();
  ctx.clip();
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  g.addColorStop(0, '#cfe9ff');
  g.addColorStop(0.55, '#8ec6e8');
  g.addColorStop(1, '#3c81a8');
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  // tekstur garis halus
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = W * 0.0015;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(cx - r, cy + i * r * 0.22);
    ctx.lineTo(cx + r, cy + i * r * 0.22 - r * 0.05);
    ctx.stroke();
  }
  // lubang
  ctx.fillStyle = '#0a1a26';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // cincin penanda
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = W * 0.005;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  // label
  ctx.font = `800 ${W * 0.028}px Poppins, Arial, sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BLEED HOLE', cx, cy + r * 1.30);
  ctx.font = `600 ${W * 0.018}px Poppins, Arial, sans-serif`;
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('± 1 mm · panel tengah', cx, cy + r * 1.63);
  ctx.restore();
}
