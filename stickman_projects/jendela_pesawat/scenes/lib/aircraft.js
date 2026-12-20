// Labu bantu: potongan jendela pesawat (3 panel akrilik + bleed hole) dan teks di layar.

/** Panel jendela: scratch (dalam), tengah (berlubang), luar. Semua relatif ke group. */
export function windowRig(W, { pos = [0, 0, 0], rotY = 0, scale = 1, hole = true, wall = true } = {}) {
  const g = W.group({ pos, rot: [0, rotY, 0], scale: [scale, scale, scale] });
  const CY = 1.15;           // pusat jendela
  const AY = 0.78, AZ = 1.0; // setengah tinggi / setengah lebar bukaan

  // dinding kabin dengan bukaan jendela (4 potong di sekitar bukaan)
  if (wall) {
    const wx = -0.30, wt = 0.14, wc = '#e6eaf0';
    W.box({ parent: g, pos: [wx, CY + AY + 0.9, 0], size: [wt, 1.8, 5.2], color: wc });   // atas
    W.box({ parent: g, pos: [wx, CY - AY - 0.9, 0], size: [wt, 1.8, 5.2], color: wc });   // bawah
    W.box({ parent: g, pos: [wx, CY, AZ + 1.1], size: [wt, 2 * AY + 1.8, 2.2], color: wc }); // depan
    W.box({ parent: g, pos: [wx, CY, -AZ - 1.1], size: [wt, 2 * AY + 1.8, 2.2], color: wc }); // belakang
  }

  // bingkai jendela (empat balok, bidang YZ)
  const fc = '#f2f5f9', fx = -0.20, ft = 0.16;
  W.box({ parent: g, pos: [fx, CY + AY, 0], size: [ft, 0.12, 2 * AZ + 0.24], color: fc });
  W.box({ parent: g, pos: [fx, CY - AY, 0], size: [ft, 0.12, 2 * AZ + 0.24], color: fc });
  W.box({ parent: g, pos: [fx, CY, AZ + 0.06], size: [ft, 2 * AY, 0.12], color: fc });
  W.box({ parent: g, pos: [fx, CY, -AZ - 0.06], size: [ft, 2 * AY, 0.12], color: fc });

  // panel: dalam (scratch) → luar
  const panes = {};
  const mk = (name, x, thick, color, opacity) => {
    const p = W.box({ parent: g, pos: [x, CY, 0], size: [thick, 2 * AY, 2 * AZ], color, opacity });
    panes[name] = p;
    return p;
  };
  mk('scratch', -0.12, 0.04, '#dff0ff', 0.35);
  mk('middle', -0.04, 0.07, '#bfe2ff', 0.45);
  mk('outer', 0.05, 0.09, '#a8d4f0', 0.5);

  if (hole) {
    panes.hole = W.cylinder({
      parent: g, pos: [-0.04, CY - 0.18, 0.42], r: 0.045, h: 0.12, rot: [0, 0, 90],
      color: '#4a5866', sides: 12,
    });
  }
  return { group: g, panes, CY };
}

/** Kabin penumpang sederhana: dinding + jendela + jok + bagasi atas. */
export function cabin(W, props, { windowZ = 0, seatColor = '#3b4c66', wall = '#e7eaee', rows = [0, -1.9] } = {}) {
  const r = props.room(W, { w: 3.4, d: 9, h: 2.45, wall, floor: '#6f7783', ceiling: '#f2f4f7' });
  // bagasi atas
  for (const x of [-1.35, 1.35]) {
    W.box({ pos: [x, 1.95, 0], size: [0.62, 0.55, 8.6], color: '#d5dae1' });
  }
  // jendela di dinding kiri (x = -1.7)
  W.box({ pos: [-1.69, 1.2, windowZ], size: [0.04, 0.78, 1.02], color: '#0d2b3a', outline: false });  // lubang gelap
  W.box({ pos: [-1.62, 1.2, windowZ], size: [0.05, 0.72, 0.96], color: '#bfe2ff', opacity: 0.22 });
  W.box({ pos: [-1.56, 1.2, windowZ], size: [0.04, 0.6, 0.86], color: '#cfe9ff', opacity: 0.18 });
  // bingkai jendela
  W.box({ pos: [-1.66, 1.62, windowZ], size: [0.1, 0.08, 1.1], color: '#eef1f5' });
  W.box({ pos: [-1.66, 0.79, windowZ], size: [0.1, 0.08, 1.1], color: '#eef1f5' });
  W.box({ pos: [-1.66, 1.2, windowZ - 0.54], size: [0.1, 0.9, 0.08], color: '#eef1f5' });
  W.box({ pos: [-1.66, 1.2, windowZ + 0.54], size: [0.1, 0.9, 0.08], color: '#eef1f5' });
  // dua baris jok
  const seats = [];
  for (const dz of rows) {
    const zRow = windowZ + dz;
    for (const x of [-0.75, 0.75]) {
      const s = W.group({ pos: [x, 0, zRow] });
      W.box({ parent: s, pos: [0, 0, 0], size: [0.6, 0.14, 0.62], color: seatColor });
      W.box({ parent: s, pos: [0, 0.55, -0.26], size: [0.6, 0.9, 0.12], color: seatColor });
      W.box({ parent: s, pos: [0, 0.62, 0.3], size: [0.24, 0.12, 0.2], color: '#c9ced6' }); // sandaran kepala
      seats.push(s);
    }
  }
  return { ...r, seats };
}

/** Label teks 2D. x/y relatif (0..1). */
export function label(ctx, x, y, text, { size = 0.030, color = '#ffffff', bg = 'rgba(10,16,24,0.62)', pad = 0.5 } = {}) {
  const Wd = ctx.canvas.width, H = ctx.canvas.height;
  const fs = Wd * size;
  ctx.save();
  ctx.font = `700 ${fs}px Poppins, Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width;
  if (bg) {
    const pw = w + fs * pad * 2, ph = fs * 1.6;
    ctx.fillStyle = bg;
    const rx = Wd * x - pw / 2, ry = H * y - ph / 2, r = ph * 0.28;
    ctx.beginPath();
    ctx.moveTo(rx + r, ry);
    ctx.arcTo(rx + pw, ry, rx + pw, ry + ph, r);
    ctx.arcTo(rx + pw, ry + ph, rx, ry + ph, r);
    ctx.arcTo(rx, ry + ph, rx, ry, r);
    ctx.arcTo(rx, ry, rx + pw, ry, r);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.fillText(text, Wd * x, H * y);
  ctx.restore();
}

/** Garis penghubung label → titik. */
export function leader(ctx, x1, y1, x2, y2, color = 'rgba(255,255,255,0.75)') {
  const Wd = ctx.canvas.width, H = ctx.canvas.height;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, Wd * 0.0025);
  ctx.beginPath();
  ctx.moveTo(Wd * x1, H * y1);
  ctx.lineTo(Wd * x2, H * y2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(Wd * x2, H * y2, Wd * 0.006, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/** Diagram potongan melintang: tiga panel akrilik berjajar di sumbu X (kabin -X, luar +X). */
export function crossSection(W, { hole = true, panes = true, x0 = -0.55, gap = 0.55, label = true } = {}) {
  const refs = { panes: {} };
  // bidang gelap sebagai dasar supaya panel terbaca
  W.plane({ pos: [0, 0.005, 0], size: [12, 8], color: '#0e1c2a', outline: false });

  const mk = (name, dx, thick, color, opacity) => {
    const p = W.box({
      pos: [x0 + dx, 1.15, 0], size: [thick, 1.25, 1.9], color, opacity,
    });
    refs.panes[name] = p;
    return p;
  };
  if (panes) {
    mk('scratch', 0, 0.10, '#dff0ff', 0.34);
    mk('middle', gap, 0.12, '#8fd3f4', 0.55);
    mk('outer', gap * 2, 0.12, '#3f9cd0', 0.75);
    if (hole) {
      refs.hole = W.cylinder({
        pos: [x0 + gap, 0.95, 0.55], r: 0.055, h: 0.16, rot: [0, 0, 90],
        color: '#0b1620', sides: 12,
      });
    }
  }
  return refs;
}

/** Panah 3D sederhana (balok + kerucut) yang bisa dipakai untuk tekanan/aliran. */
export function arrow(W, { pos = [0, 0, 0], len = 0.5, color = '#ffd23f', dir = 1, thickness = 0.06, id } = {}) {
  const g = W.group({ pos, id });
  W.box({ parent: g, pos: [dir * len / 2, 0, 0], size: [len, thickness, thickness], color });
  W.cone({ parent: g, pos: [dir * (len + 0.1), 0, 0], r: thickness * 1.3, h: 0.22, rot: [0, 0, dir > 0 ? -90 : 90], color });
  return g;
}

/** Latar gelap sederhana untuk adegan diagram. */
export function backdrop(W, { color = '#0b1622', floor = '#0a131c', light = '#7fb6dc' } = {}) {
  W.wall({ from: [-6, -6], to: [6, -6], h: 8, y0: -1, color });
  W.plane({ pos: [0, -0.9, 0], size: [16, 16], color: floor, outline: false });
  W.light({ pos: [-2.5, 2.2, 1.6], color: light, radius: 6, intensity: 0.5 });
  W.light({ pos: [3.0, 1.4, 1.0], color: '#ffcf8a', radius: 5, intensity: 0.28 });
}
