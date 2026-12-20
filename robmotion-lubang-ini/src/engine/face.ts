// Head geometry (rounded "can" head) and decal faces painted on its texture.
// Lathe u=0.5 faces +Z (phiStart = -PI), v is arc length along the profile, so the face texture is
// painted in world units without distortion.
import { CanvasTexture, Color, LatheGeometry, MeshStandardMaterial, SRGBColorSpace, Vector2 } from "three";

export const HEAD = { r: 0.66, h: 1.24, cr: 0.3 };

const profile = (() => {
  const { r, h, cr } = HEAD;
  const raw: [number, number][] = [];
  raw.push([0, 0]);
  for (let i = 0; i <= 12; i++) {
    const a = -Math.PI / 2 + (i / 12) * (Math.PI / 2);
    raw.push([r - cr + Math.cos(a) * cr, cr + Math.sin(a) * cr]);
  }
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * (Math.PI / 2);
    raw.push([r - cr + Math.cos(a) * cr, h - cr + Math.sin(a) * cr]);
  }
  raw.push([0, h]);
  // resample uniformly in arc length
  const seg: number[] = [0];
  for (let i = 1; i < raw.length; i++) seg.push(seg[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const L = seg[seg.length - 1];
  const N = 64;
  const out: Vector2[] = [];
  for (let k = 0; k <= N; k++) {
    const s = (k / N) * L;
    let i = 1;
    while (i < seg.length - 1 && seg[i] < s) i++;
    const f = (s - seg[i - 1]) / Math.max(1e-6, seg[i] - seg[i - 1]);
    out.push(new Vector2(raw[i - 1][0] + (raw[i][0] - raw[i - 1][0]) * f, raw[i - 1][1] + (raw[i][1] - raw[i - 1][1]) * f));
  }
  // arc length from bottom to the side's mid height
  const sMid = r - cr + (Math.PI / 2) * cr + (h / 2 - cr);
  return { pts: out, L, sMid };
})();

let headGeo: LatheGeometry | null = null;
export const headGeometry = () => {
  if (!headGeo) {
    headGeo = new LatheGeometry(profile.pts, 72, -Math.PI, Math.PI * 2);
    headGeo.translate(0, -HEAD.h / 2, 0);
  }
  return headGeo;
};

export type Expr = "neutral" | "smile" | "grin" | "shock" | "determined" | "angry" | "cry" | "calm" | "worried" | "smug" | "think";

const W = 2048;
const H = Math.round((W * profile.L) / (2 * Math.PI * HEAD.r));
const PX = W / (2 * Math.PI * HEAD.r); // pixels per world unit, both axes

const cache = new Map<string, MeshStandardMaterial>();

/** Head material with the face painted on. `dy` = face centre offset from head centre (world units). */
export const faceMaterial = (skin: string, expr: Expr) => {
  const key = skin + expr;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = skin;
  g.fillRect(0, 0, W, H);
  // face centre (canvas): u = 0.5, v = arc length at mid side, slightly lower
  const cx = W / 2;
  const cy = H - (profile.sMid - 0.02) * PX;
  const u = (n: number) => n * PX;
  g.lineCap = "round";
  g.lineJoin = "round";
  const ink = "#15110f";
  const ex = 0.19, ey = -0.07; // eye offsets (y up in world → minus in canvas)
  const oval = (x: number, y: number, rx: number, ry: number, col = ink) => {
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(cx + u(x), cy + u(y), u(rx), u(ry), 0, 0, Math.PI * 2);
    g.fill();
  };
  const stroke = (w: number, col = ink) => {
    g.strokeStyle = col;
    g.lineWidth = u(w);
    g.stroke();
  };
  const brow = (side: -1 | 1, inner: number, outer: number) => {
    g.beginPath();
    g.moveTo(cx + u(side * 0.09), cy + u(-0.2 - inner));
    g.lineTo(cx + u(side * 0.29), cy + u(-0.2 - outer));
    stroke(0.035);
  };
  const smileArc = (w: number, depth: number, y = 0.17) => {
    g.beginPath();
    g.moveTo(cx - u(w), cy + u(y));
    g.quadraticCurveTo(cx, cy + u(y + depth), cx + u(w), cy + u(y));
    stroke(0.032);
  };
  const openMouth = (w: number, d: number, y = 0.15) => {
    g.beginPath();
    g.moveTo(cx - u(w), cy + u(y));
    g.quadraticCurveTo(cx, cy + u(y + d * 2), cx + u(w), cy + u(y));
    g.closePath();
    g.fillStyle = "#3a1012";
    g.fill();
    // tongue
    g.save();
    g.clip();
    g.fillStyle = "#e0333c";
    g.beginPath();
    g.ellipse(cx, cy + u(y + d * 1.05), u(w * 0.55), u(d * 0.55), 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };
  const closedEye = (x: number, up: boolean) => {
    g.beginPath();
    if (up) {
      g.moveTo(cx + u(x - 0.07), cy + u(ey + 0.02));
      g.quadraticCurveTo(cx + u(x), cy + u(ey - 0.06), cx + u(x + 0.07), cy + u(ey + 0.02));
    } else {
      g.moveTo(cx + u(x - 0.075), cy + u(ey - 0.01));
      g.quadraticCurveTo(cx + u(x), cy + u(ey + 0.06), cx + u(x + 0.075), cy + u(ey - 0.01));
    }
    stroke(0.028);
  };
  const ovalEyes = (ry = 0.075) => {
    oval(-ex, ey, 0.042, ry);
    oval(ex, ey, 0.042, ry);
    g.fillStyle = "rgba(255,255,255,0.85)";
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(cx + u(s * ex + 0.012), cy + u(ey - ry * 0.45), u(0.012), 0, Math.PI * 2);
      g.fill();
    }
  };
  const roundEyes = () => {
    for (const s of [-1, 1]) {
      oval(s * ex, ey, 0.085, 0.085, "#ffffff");
      g.beginPath();
      g.arc(cx + u(s * ex), cy + u(ey), u(0.085), 0, Math.PI * 2);
      stroke(0.022);
      oval(s * ex, ey + 0.005, 0.035, 0.035);
    }
  };
  switch (expr) {
    case "neutral":
      ovalEyes();
      smileArc(0.09, 0.03);
      break;
    case "smile":
      ovalEyes();
      smileArc(0.14, 0.09);
      break;
    case "grin":
      ovalEyes();
      openMouth(0.15, 0.08);
      break;
    case "shock":
      roundEyes();
      oval(0, 0.2, 0.05, 0.065, "#3a1012");
      break;
    case "determined":
      ovalEyes(0.065);
      brow(-1, -0.03, 0.03);
      brow(1, -0.03, 0.03);
      g.beginPath();
      g.moveTo(cx - u(0.1), cy + u(0.19));
      g.quadraticCurveTo(cx + u(0.02), cy + u(0.2), cx + u(0.12), cy + u(0.165));
      stroke(0.03);
      break;
    case "angry":
      ovalEyes(0.06);
      brow(-1, -0.06, 0.04);
      brow(1, -0.06, 0.04);
      smileArc(0.1, -0.05, 0.22);
      break;
    case "cry":
      closedEye(-ex, false);
      closedEye(ex, false);
      g.fillStyle = "#4fb3f0";
      for (const s of [-1, 1]) g.fillRect(cx + u(s * ex - 0.02), cy + u(ey + 0.04), u(0.04), u(0.28));
      openMouth(0.1, 0.06, 0.2);
      break;
    case "calm":
      closedEye(-ex, true);
      closedEye(ex, true);
      smileArc(0.12, 0.07);
      break;
    case "worried":
      ovalEyes();
      brow(-1, 0.06, -0.01);
      brow(1, 0.06, -0.01);
      oval(0, 0.2, 0.04, 0.03, "#3a1012");
      break;
    case "smug":
      ovalEyes(0.06);
      brow(-1, 0.0, 0.0);
      brow(1, -0.05, 0.04);
      g.beginPath();
      g.moveTo(cx - u(0.06), cy + u(0.19));
      g.quadraticCurveTo(cx + u(0.06), cy + u(0.21), cx + u(0.15), cy + u(0.13));
      stroke(0.03);
      break;
    case "think":
      ovalEyes();
      brow(-1, 0.02, 0.0);
      brow(1, -0.04, 0.03);
      g.beginPath();
      g.moveTo(cx - u(0.06), cy + u(0.2));
      g.lineTo(cx + u(0.08), cy + u(0.18));
      stroke(0.03);
      break;
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  const m = new MeshStandardMaterial({ map: tex, color: new Color("#ffffff"), roughness: 0.5, metalness: 0 });
  cache.set(key, m);
  return m;
};
