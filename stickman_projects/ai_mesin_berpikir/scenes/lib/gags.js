// Gag 2D untuk overlay layar (punchline naskah). Digambar dengan kode, tanpa aset/AI image.
// Semua fungsi menerima koordinat piksel pusat + ukuran s (piksel) + alpha a (0..1).

const INK = '#12151f';
const RED = '#e0453b';
const GRAY = '#7b8794';

function esc(ctx, a) { ctx.globalAlpha = Math.max(0, Math.min(1, a)); }

function strike(ctx, x, y, s, a) {
  esc(ctx, a);
  ctx.strokeStyle = RED; ctx.lineWidth = s * 0.14; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.5, y - s * 0.5); ctx.lineTo(x + s * 0.5, y + s * 0.5);
  ctx.moveTo(x + s * 0.5, y - s * 0.5); ctx.lineTo(x - s * 0.5, y + s * 0.5);
  ctx.stroke();
}

/** Robot truk generik dari film — siluet abu-abu + palang merah. */
export function drawTruck(ctx, x, y, s, a) {
  esc(ctx, a);
  const w = s, h = s * 0.62;
  ctx.fillStyle = GRAY; ctx.strokeStyle = INK; ctx.lineWidth = s * 0.035;
  // bak truk
  ctx.beginPath(); ctx.roundRect(x - w * 0.5, y - h * 0.5, w * 0.36, h * 0.8, s * 0.04);
  ctx.fill(); ctx.stroke();
  // kabin
  ctx.beginPath(); ctx.roundRect(x - w * 0.1, y - h * 0.28, w * 0.6, h * 0.58, s * 0.06);
  ctx.fill(); ctx.stroke();
  // kaca
  ctx.fillStyle = '#2a323d';
  ctx.beginPath(); ctx.roundRect(x + w * 0.02, y - h * 0.16, w * 0.34, h * 0.22, s * 0.03); ctx.fill();
  // roda
  ctx.fillStyle = INK;
  for (const cx of [-w * 0.34, -w * 0.06, w * 0.36]) {
    ctx.beginPath(); ctx.arc(x + cx, y + h * 0.46, s * 0.1, 0, 7); ctx.fill();
  }
  // antena + mata robot kecil di kabin (isyarat "robot film")
  ctx.strokeStyle = INK; ctx.lineWidth = s * 0.03;
  ctx.beginPath(); ctx.moveTo(x + w * 0.24, y - h * 0.28); ctx.lineTo(x + w * 0.24, y - h * 0.5); ctx.stroke();
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x + w * 0.24, y - h * 0.54, s * 0.045, 0, 7); ctx.fill();
  strike(ctx, x, y + h * 0.1, s * 0.78, a);
}

/** Kalkulator raksasa dengan mahkota catur. */
export function drawCalculator(ctx, x, y, s, a) {
  esc(ctx, a);
  const w = s * 0.72, h = s * 1.0;
  ctx.fillStyle = '#c9d2da'; ctx.strokeStyle = INK; ctx.lineWidth = s * 0.04;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, s * 0.07); ctx.fill(); ctx.stroke();
  // layar
  ctx.fillStyle = '#183024';
  ctx.beginPath(); ctx.roundRect(x - w * 0.38, y - h * 0.42, w * 0.76, h * 0.22, s * 0.02); ctx.fill();
  ctx.fillStyle = '#7cf0a8'; ctx.font = `700 ${s * 0.17}px Poppins, Arial, sans-serif`;
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.fillText('3.5', x + w * 0.3, y - h * 0.31);
  // tombol
  ctx.fillStyle = '#8c98a5';
  for (let r2 = 0; r2 < 3; r2++) for (let c = 0; c < 3; c++) {
    ctx.beginPath();
    ctx.roundRect(x - w * 0.38 + c * w * 0.27, y - h * 0.1 + r2 * h * 0.15, w * 0.2, h * 0.1, s * 0.02);
    ctx.fill();
  }
  // mahkota catur kecil
  ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = INK; ctx.lineWidth = s * 0.025;
  const cy = y - h * 0.62;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.16, cy + s * 0.1);
  ctx.lineTo(x - s * 0.16, cy - s * 0.02);
  ctx.lineTo(x - s * 0.08, cy + s * 0.03);
  ctx.lineTo(x, cy - s * 0.08);
  ctx.lineTo(x + s * 0.08, cy + s * 0.03);
  ctx.lineTo(x + s * 0.16, cy - s * 0.02);
  ctx.lineTo(x + s * 0.16, cy + s * 0.1);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}

/** Baterai HP kosong (mode hemat). */
export function drawBattery(ctx, x, y, s, a) {
  esc(ctx, a);
  const w = s * 0.5, h = s * 1.0;
  ctx.strokeStyle = '#eaf7ff'; ctx.lineWidth = s * 0.07; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, s * 0.08); ctx.stroke();
  ctx.fillStyle = '#eaf7ff';
  ctx.beginPath(); ctx.roundRect(x - s * 0.06, y - h / 2 - s * 0.1, s * 0.12, s * 0.1, s * 0.03); ctx.fill();
  // isi tinggal sedikit + berkedip merah
  const blink = 0.55 + 0.45 * Math.sin(s * 0 + (a > 0 ? 1 : 0) * 6);
  ctx.fillStyle = RED; ctx.globalAlpha = Math.min(1, a) * blink;
  ctx.beginPath(); ctx.roundRect(x - w / 2 + s * 0.06, y + h / 2 - s * 0.2, w - s * 0.12, s * 0.14, s * 0.02); ctx.fill();
  ctx.globalAlpha = Math.min(1, a);
  // tanda seru
  ctx.fillStyle = RED;
  ctx.beginPath(); ctx.roundRect(x - s * 0.03, y - h * 0.28, s * 0.06, s * 0.3, s * 0.02); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - h * 0.06, s * 0.035, 0, 7); ctx.fill();
}

/** Percikan bintang kecil (kayak sulap). */
export function drawSparkles(ctx, x, y, s, a, t) {
  esc(ctx, a);
  ctx.fillStyle = '#ffe9a8'; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = s * 0.02;
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2 + t * 0.5;
    const rad = s * (0.5 + 0.32 * Math.sin(t * 2.2 + i * 1.7));
    const px = x + Math.cos(ang) * rad, py = y + Math.sin(ang) * rad * 0.7;
    const r2 = s * (0.07 + 0.04 * Math.sin(t * 3 + i));
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const th = (k / 8) * Math.PI * 2;
      const rr = k % 2 ? r2 * 0.42 : r2;
      const vx = px + Math.cos(th) * rr, vy = py + Math.sin(th) * rr;
      k ? ctx.lineTo(vx, vy) : ctx.moveTo(vx, vy);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

/** Ikon mata sederhana ("mesin bisa liat"). */
export function drawEye(ctx, x, y, s, a) {
  esc(ctx, a);
  ctx.fillStyle = 'rgba(14,22,34,0.82)'; ctx.strokeStyle = '#5ad1ff'; ctx.lineWidth = s * 0.05;
  ctx.beginPath(); ctx.ellipse(x, y, s * 0.52, s * 0.34, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#eaf7ff';
  ctx.beginPath(); ctx.ellipse(x, y, s * 0.34, s * 0.22, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#12202c';
  ctx.beginPath(); ctx.arc(x + s * 0.02, y, s * 0.12, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(x + s * 0.12, y - s * 0.08, s * 0.035, 0, 7); ctx.fill();
}

/** Siluet robot generik kecil (untuk "bukan nama robot"). */
export function drawRobotMini(ctx, x, y, s, a) {
  esc(ctx, a);
  ctx.fillStyle = GRAY; ctx.strokeStyle = INK; ctx.lineWidth = s * 0.045; ctx.lineJoin = 'round';
  // kepala
  ctx.beginPath(); ctx.roundRect(x - s * 0.24, y - s * 0.5, s * 0.48, s * 0.38, s * 0.1); ctx.fill(); ctx.stroke();
  // mata
  ctx.fillStyle = '#2a323d';
  for (const dx of [-0.09, 0.09]) { ctx.beginPath(); ctx.arc(x + s * dx, y - s * 0.32, s * 0.055, 0, 7); ctx.fill(); }
  // badan
  ctx.fillStyle = GRAY;
  ctx.beginPath(); ctx.roundRect(x - s * 0.2, y - s * 0.1, s * 0.4, s * 0.34, s * 0.06); ctx.fill(); ctx.stroke();
  // kaki
  ctx.beginPath(); ctx.moveTo(x - s * 0.1, y + s * 0.24); ctx.lineTo(x - s * 0.1, y + s * 0.46);
  ctx.moveTo(x + s * 0.1, y + s * 0.24); ctx.lineTo(x + s * 0.1, y + s * 0.46); ctx.stroke();
  // antena
  ctx.beginPath(); ctx.moveTo(x, y - s * 0.5); ctx.lineTo(x, y - s * 0.62); ctx.stroke();
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y - s * 0.65, s * 0.045, 0, 7); ctx.fill();
}

/** Tumpukan versi yang bertambah cepat (kadang lo belum sempet update). */
export function drawVersionStack(ctx, x, y, s, a, n) {
  esc(ctx, a);
  const w = s * 1.15, h = s * 0.22;
  for (let i = 0; i < n; i++) {
    const py = y + s * 0.62 - i * h * 1.12;
    ctx.save();
    ctx.translate(x + (i % 2 ? 1 : -1) * s * 0.05, py);
    ctx.rotate((i % 2 ? 1 : -1) * 0.035);
    ctx.fillStyle = i === n - 1 ? '#5ad1ff' : '#d3dbe3';
    ctx.strokeStyle = INK; ctx.lineWidth = s * 0.03;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.32); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(18,21,31,0.45)'; ctx.lineWidth = s * 0.022;
    ctx.beginPath(); ctx.moveTo(-w * 0.32, 0); ctx.lineTo(w * 0.06, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(w * 0.26, 0, s * 0.045, 0, 7); ctx.stroke();
    ctx.restore();
  }
}

/** Stickman ngeyel: tangan dilipat + gelembung jawaban ngawur yang disilang. */
export function drawStubborn(ctx, x, y, s, a) {
  esc(ctx, a);
  ctx.strokeStyle = INK; ctx.lineWidth = s * 0.055; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const hy = y - s * 0.52, hx = x - s * 0.12;
  ctx.beginPath(); ctx.arc(hx, hy, s * 0.11, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hx, hy + s * 0.11); ctx.lineTo(hx, hy + s * 0.44); ctx.stroke();       // badan
  ctx.beginPath(); ctx.moveTo(hx, hy + s * 0.44); ctx.lineTo(hx - s * 0.13, hy + s * 0.78);           // kaki
  ctx.moveTo(hx, hy + s * 0.44); ctx.lineTo(hx + s * 0.13, hy + s * 0.78); ctx.stroke();
  // tangan dilipat
  ctx.beginPath(); ctx.moveTo(hx, hy + s * 0.2); ctx.lineTo(hx + s * 0.16, hy + s * 0.3);
  ctx.lineTo(hx - s * 0.14, hy + s * 0.32); ctx.stroke();
  // gelembung jawaban ngawur
  const bx = x + s * 0.42, by = y - s * 0.72;
  ctx.fillStyle = '#f7f3e8'; ctx.strokeStyle = INK; ctx.lineWidth = s * 0.04;
  ctx.beginPath(); ctx.roundRect(bx - s * 0.34, by - s * 0.2, s * 0.68, s * 0.4, s * 0.1); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx - s * 0.22, by + s * 0.2); ctx.lineTo(bx - s * 0.3, by + s * 0.32);
  ctx.lineTo(bx - s * 0.1, by + s * 0.2); ctx.fillStyle = '#f7f3e8'; ctx.fill();
  // isi ngawur: coretan acak
  ctx.strokeStyle = 'rgba(40,50,65,0.75)'; ctx.lineWidth = s * 0.03;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(bx - s * 0.24, by - s * 0.1 + i * s * 0.1);
    for (let k = 1; k <= 4; k++) ctx.lineTo(bx - s * 0.24 + k * s * 0.12, by - s * 0.1 + i * s * 0.1 + (k % 2 ? -s * 0.03 : s * 0.03));
    ctx.stroke();
  }
  strike(ctx, bx, by, s * 0.42, a * 0.95);
  // tanda tanya di atas kepala
  ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = INK; ctx.lineWidth = s * 0.02;
  ctx.font = `800 ${s * 0.34}px Poppins, Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', hx - s * 0.02, hy - s * 0.3); ctx.strokeText('?', hx - s * 0.02, hy - s * 0.3);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}
