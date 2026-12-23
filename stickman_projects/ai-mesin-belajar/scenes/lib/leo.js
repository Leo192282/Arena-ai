// LEO — tokoh utama & narator. IDENTITAS TERKUNCI (tidak boleh berubah bentuk di adegan mana pun):
// garis tubuh hitam · hoodie oranye · kacamata bulat hitam · tas selempang biru · sepatu putih.
// Engine sudah menggambar kacamata BULAT dari style.glasses=true (stickman.js: arc di tiap mata, warna garis).
// Hoodie (kerudung), tali tas selempang biru + badag tas, dan sepatu putih ditambahkan lewat hero.extra().
// Yang boleh berubah hanya pose/ekspresi/arah/cahaya — lewat argumen.

export const LEO_COLORS = {
  line: '#141414',
  hoodie: '#ff8f17',
  hoodieDark: '#cf6f13',
  bag: '#276ee4',
  bagDark: '#1b4fb0',
  shoe: '#ffffff',
  skin: '#ffffff',
  hair: '#23160e',
};

export function makeLeo(S, o = {}) {
  const { W } = S;
  const C = o.colors || LEO_COLORS;
  const height = o.height || 1.7;
  const hero = W.character({
    id: o.id || 'leo',
    pos: o.pos || [0, 0, 0],
    yaw: o.yaw || 0,
    height,
    facing: 'front',
    shadow: true,
    boardPull: o.boardPull || 0.22,
    style: {
      line: C.line, lineW: 0.055,
      skin: C.skin,
      shirt: C.hoodie, body: 'shirt',
      headShape: 'bean',
      hair: o.hair || 'short', hairColor: C.hair,
      glasses: true,          // terkunci: kacamata bulat hitam
      cheeks: !!o.cheeks,
    },
  });

  // --- atribut terkunci yang tidak ada di preset style: kerudung hoodie, tas selempang biru, sepatu putih ---
  hero.extra = (ctx, j, t, sizePx) => {
    if (!j || !j.hip || !j.chest || !j.head) return;
    const u = sizePx;                       // 1 = tinggi karakter; pakai px langsung
    const lw = Math.max(1.5, u * 0.012);
    const [hx, hy] = j.hip, [cx, cy] = j.chest, [hdx, hdy] = j.head, hr = j.headR || u * 0.13;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    // sepatu putih (di kaki)
    if (j.feet) {
      const [fx, fy] = j.feet, s = u * 0.075;
      ctx.fillStyle = C.shoe; ctx.strokeStyle = C.line; ctx.lineWidth = lw;
      for (const dx of [-s * 0.85, s * 0.85]) {
        ctx.beginPath(); ctx.ellipse(fx + dx, fy - s * 0.18, s * 1.05, s * 0.52, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
    }

    // kerudung hoodie di belakang kepala
    ctx.fillStyle = C.hoodieDark; ctx.strokeStyle = C.line; ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(hdx, hdy + hr * 0.72, hr * 1.18, hr * 0.72, 0, Math.PI * 0.06, Math.PI * 0.94, false);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // tali tas selempang biru (bahu -> pinggul berlawanan)
    ctx.strokeStyle = C.bag; ctx.lineWidth = u * 0.036;
    ctx.beginPath(); ctx.moveTo(cx - u * 0.075, cy - u * 0.055); ctx.lineTo(hx + u * 0.075, hy - u * 0.01); ctx.stroke();
    ctx.strokeStyle = C.line; ctx.lineWidth = lw * 0.8;
    ctx.beginPath(); ctx.moveTo(cx - u * 0.075, cy - u * 0.055); ctx.lineTo(hx + u * 0.075, hy - u * 0.01); ctx.stroke();

    // badag tas di pinggul
    const bw = u * 0.15, bh = u * 0.115, bx = hx + u * 0.055, by = hy - bh * 0.55;
    ctx.fillStyle = C.bag; ctx.strokeStyle = C.line; ctx.lineWidth = lw;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, u * 0.022);
    else ctx.rect(bx - bw / 2, by - bh / 2, bw, bh);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.bagDark;
    ctx.fillRect(bx - bw / 2 + u * 0.012, by - bh * 0.12, bw - u * 0.024, bh * 0.16);
    ctx.restore();
  };

  if (o.act) hero.act(o.act);
  if (o.move) hero.move(o.move);
  if (o.turn) hero.turn(o.turn);
  if (o.face) hero.face(o.face);
  return hero;
}
