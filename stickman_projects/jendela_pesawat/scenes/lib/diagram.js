// Diagram 2D potongan jendela pesawat — digambar di kanvas, jadi selalu terbaca di 9:16.
// Mendukung zoom/fokus supaya gambar tidak monoton saat adegan panjang.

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
 *   t, spread(0..1), zoom(1..1.8), focus(0=kabin,1=luar),
 *   glow, flow, drops, frost, arrows (0..1),
 *   labels: 'none'|'layers', screenLabels: bool,
 *   note: string|null, badge: string|null
 * }
 */
export function drawSection(ctx, W, H, o) {
  const t = o.t || 0;
  const x0 = W * 0.10, x1 = W * 0.90;
  const yTop = H * 0.305, yBot = H * 0.625;
  const midY = (yTop + yBot) / 2;
  const gap = W * (0.048 + 0.030 * (o.spread || 0));
  const paneW = W * 0.055;
  const cx = W * 0.50;
  const cxScratch = cx - gap - paneW;
  const cxMid = cx;
  const cxOuter = cx + gap + paneW;

  // ---- transformasi zoom mengikuti fokus (kabin ↔ luar)
  const z = o.zoom || 1;
  const focus0 = cxScratch + paneW / 2, focus1 = cxOuter + paneW / 2;
  const fxCenter = focus0 + (focus1 - focus0) * (o.focus ?? 0.5);
  const gx = (x) => fxCenter + (x - fxCenter) * z;
  const gw = (w) => w * z;
  const gy = (y) => midY + (y - midY) * z;

  // zona kabin (kiri)
  const gCabin = ctx.createLinearGradient(x0, 0, gx(cxScratch), 0);
  gCabin.addColorStop(0, 'rgba(255,206,132,0.20)');
  gCabin.addColorStop(1, 'rgba(255,206,132,0.03)');
  ctx.fillStyle = gCabin;
  rr(ctx, x0, yTop, Math.max(0, gx(cxScratch) - x0), yBot - yTop, W * 0.02);
  ctx.fill();

  // zona luar (kanan)
  const gOut = ctx.createLinearGradient(gx(cxOuter + paneW), 0, x1, 0);
  gOut.addColorStop(0, 'rgba(120,190,240,0.05)');
  gOut.addColorStop(1, 'rgba(120,190,240,0.18)');
  ctx.fillStyle = gOut;
  rr(ctx, gx(cxOuter + paneW), yTop, Math.max(0, x1 - gx(cxOuter + paneW)), yBot - yTop, W * 0.02);
  ctx.fill();

  // tiga panel
  const pane = (x, w, fill, stroke) => {
    const px = gx(x), pw = gw(w);
    const yt = Math.max(H * 0.235, gy(yTop)), yb = Math.min(H * 0.700, gy(yBot));
    const g = ctx.createLinearGradient(px, yt, px + pw, yb);
    g.addColorStop(0, fill[0]);
    g.addColorStop(1, fill[1]);
    ctx.fillStyle = g;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = W * 0.003;
    rr(ctx, px, yt, pw, yb - yt, Math.max(2, pw * 0.4));
    ctx.fill();
    ctx.stroke();
  };
  pane(cxScratch, paneW, ['#e6f6ff', '#a9d8ee'], 'rgba(226,247,255,0.95)');
  pane(cxMid, paneW, ['#a9e3fb', '#4fa6cf'], 'rgba(206,242,255,0.98)');
  pane(cxOuter, paneW, ['#67b9e0', '#2a7fa8'], 'rgba(186,232,255,0.98)');

  // lubang di panel tengah
  const hy = gy(midY - H * 0.03);
  const hr = gw(W * 0.013) * (o.glow > 0.15 ? 1.3 : 1);
  ctx.save();
  if (o.glow > 0) {
    ctx.shadowColor = 'rgba(255,210,63,0.95)';
    ctx.shadowBlur = W * 0.06 * o.glow;
  }
  ctx.fillStyle = o.glow > 0.15 ? '#ffd23f' : '#0d1c28';
  ctx.beginPath();
  ctx.arc(gx(cxMid + paneW / 2), hy, hr, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // embun di rongga (antara panel tengah & luar)
  if (o.drops > 0) {
    const n = 18;
    for (let i = 0; i < n; i++) {
      const p = (i / n) * 2 * Math.PI + t * 0.6;
      const baseX = cxMid + paneW + (gap - paneW) * (0.32 + 0.32 * Math.sin(p * 1.7));
      const baseY = yTop + ((i * 37) % 100) / 100 * (yBot - yTop) * 0.9 + H * 0.02;
      ctx.globalAlpha = 0.9 * o.drops;
      ctx.fillStyle = '#e6f6ff';
      ctx.beginPath();
      ctx.arc(gx(baseX) + Math.sin(p) * W * 0.005, gy(baseY), gw(W * 0.0062), 0, Math.PI * 2);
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
    for (let i = 0; i < 10; i++) {
      const y = gy(yTop + (i + 0.5) * (yBot - yTop) / 10);
      ctx.beginPath();
      ctx.moveTo(gx(cxOuter) + gw(paneW * 0.15), y);
      ctx.lineTo(gx(cxOuter) + gw(paneW * 0.85), y - H * 0.006);
      ctx.stroke();
    }
    ctx.restore();
  }

  // aliran udara: kabin → lubang → rongga (chevron bergerak)
  if (o.flow > 0) {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const k = ((t * 0.5 + i / n) % 1);
      const spanA = cxScratch - W * 0.09, spanB = cxMid + paneW + gap * 0.4;
      const x = gx(spanA + k * (spanB - spanA));
      const dy = (i - (n - 1) / 2) * W * 0.016 * (1 - k * 0.55);
      const y = hy + gy(dy) - gy(0) + dy * 0.0 + dy;
      ctx.globalAlpha = (0.2 + 0.75 * Math.sin(Math.PI * k)) * o.flow;
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = W * 0.0045;
      ctx.beginPath();
      ctx.moveTo(x - W * 0.010, y - W * 0.008);
      ctx.lineTo(x + W * 0.006, y);
      ctx.lineTo(x - W * 0.010, y + W * 0.008);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // panah tekanan kabin (kiri → kanan) + panah balik dari luar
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
      const xB = gx(cxScratch) - W * 0.02;
      if (xB > xA) {
        ctx.beginPath();
        ctx.moveTo(xA, y);
        ctx.lineTo(xB, y);
        ctx.stroke();
        arrowHead(ctx, xB, y, W * 0.014, '#ffd23f', 1);
      }
    }
    for (let i = 0; i < 3; i++) {
      const y = ay0 + (i + 1) * (ay1 - ay0) / 4;
      ctx.globalAlpha = 0.75 * a;
      ctx.strokeStyle = '#8fd0f0';
      ctx.lineWidth = W * 0.005;
      const xA = x1 - W * 0.02;
      const xB = gx(cxOuter + paneW) + W * 0.03;
      if (xA > xB) {
        ctx.beginPath();
        ctx.moveTo(xA, y);
        ctx.lineTo(xB, y);
        ctx.stroke();
        arrowHead(ctx, xB, y, W * 0.011, '#8fd0f0', -1);
      }
    }
    ctx.globalAlpha = 1;
  }

  // teks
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
    const cz = (x0 + gx(cxScratch)) / 2, oz = (gx(cxOuter + paneW) + x1) / 2;
    if (gx(cxScratch) - x0 > W * 0.16) {
      txt(cz, yTop + H * 0.032, 'KABIN', '#ffd23f', 0.029);
      txt(cz, yTop + H * 0.066, 'tekanan tinggi', '#ffe9a8', 0.019, 'center', 600);
    }
    if (x1 - gx(cxOuter + paneW) > W * 0.16) {
      txt(oz, yTop + H * 0.032, 'LUAR', '#9fd0ee', 0.029);
      txt(oz, yTop + H * 0.066, 'tekanan rendah', '#cfe9ff', 0.019, 'center', 600);
      txt(oz, yTop + H * 0.098, '−50 °C', '#cfe9ff', 0.019, 'center', 600);
    }
  }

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

  // catatan penjelas (mis. "bukan dibuang ke luar")
  if (o.note) {
    ctx.save();
    ctx.font = `700 ${W * 0.022}px Poppins, Arial, sans-serif`;
    const tw = ctx.measureText(o.note).width;
    const bx = W * 0.5 - tw / 2 - W * 0.03, by = H * 0.705;
    ctx.fillStyle = 'rgba(8,16,26,0.78)';
    rr(ctx, bx, by, tw + W * 0.06, H * 0.046, W * 0.02);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,63,0.6)';
    ctx.lineWidth = W * 0.0025;
    ctx.stroke();
    ctx.restore();
    txt(W * 0.5, H * 0.705 + H * 0.023, o.note, '#ffd23f', 0.022, 'center', 700);
  }

  // badge angka (mis. "± 8 psi")
  if (o.badge) {
    ctx.save();
    ctx.font = `800 ${W * 0.052}px Poppins, Arial, sans-serif`;
    const tw = ctx.measureText(o.badge).width;
    const bx = W * 0.5 - tw / 2 - W * 0.04, by = H * 0.145;
    ctx.fillStyle = 'rgba(255,210,63,0.14)';
    rr(ctx, bx, by, tw + W * 0.08, H * 0.085, W * 0.02);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,63,0.85)';
    ctx.lineWidth = W * 0.004;
    ctx.stroke();
    ctx.restore();
    txt(W * 0.5, H * 0.145 + H * 0.043, o.badge, '#ffd23f', 0.048, 'center', 800);
  }
}

/** Inset pembesaran: permukaan panel dengan lubang kecil (bleed hole). */
export function drawHoleZoom(ctx, W, H, cx, cy, R, p = 1) {
  if (p <= 0) return;
  const r = R * (0.75 + 0.25 * p);
  ctx.save();
  ctx.globalAlpha = Math.min(1, p * 1.4);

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
  ctx.moveTo(cx + r * 0.75, cy + r * 0.75);
  ctx.lineTo(cx + r * 2.0, cy + r * 1.9);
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
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = W * 0.0015;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(cx - r, cy + i * r * 0.22);
    ctx.lineTo(cx + r, cy + i * r * 0.22 - r * 0.05);
    ctx.stroke();
  }
  ctx.fillStyle = '#0a1a26';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = W * 0.005;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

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
