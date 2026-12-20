// Materials: blocky-game "smooth plastic" plus procedural canvas textures (cobble, stone with
// brick bands, planks, tiles, carpet, grass, water ripples). Everything cached and seeded.
import { CanvasTexture, Color, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, type Texture } from "three";
import { mulberry32 } from "./util.ts";

const mats = new Map<string, MeshStandardMaterial>();

/** Flat smooth plastic, the blocky-avatar look. */
export const plastic = (color: string, rough = 0.5) => {
  const k = `p${color}${rough}`;
  let m = mats.get(k);
  if (!m) {
    m = new MeshStandardMaterial({ color: new Color(color), roughness: rough, metalness: 0 });
    mats.set(k, m);
  }
  return m;
};
export const metal = (color: string, rough = 0.32) => {
  const k = `m${color}${rough}`;
  let m = mats.get(k);
  if (!m) {
    m = new MeshStandardMaterial({ color: new Color(color), roughness: rough, metalness: 0.85 });
    mats.set(k, m);
  }
  return m;
};
export const glow = (color: string, intensity = 2) => {
  const k = `g${color}${intensity}`;
  let m = mats.get(k);
  if (!m) {
    m = new MeshStandardMaterial({ color: new Color(color), emissive: new Color(color), emissiveIntensity: intensity, roughness: 0.6 });
    mats.set(k, m);
  }
  return m;
};

type Painter = (g: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void;
const texCache = new Map<string, CanvasTexture>();
const canvasTex = (key: string, w: number, h: number, paint: Painter, seed = 7): CanvasTexture => {
  let t = texCache.get(key);
  if (t) return t;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  paint(g, w, h, mulberry32(seed));
  t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  texCache.set(key, t);
  return t;
};
const shade = (hex: string, k: number) => {
  const c = new Color(hex);
  c.multiplyScalar(k);
  return `#${c.getHexString()}`;
};

const cobble: Painter = (g, w, h, r) => {
  g.fillStyle = "#6f655a";
  g.fillRect(0, 0, w, h);
  const n = 11;
  const cs = w / n;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const cx = (x + 0.5 + (y % 2) * 0.5) * cs + (r() - 0.5) * cs * 0.25;
      const cy = (y + 0.5) * cs + (r() - 0.5) * cs * 0.25;
      const rx = cs * (0.38 + r() * 0.08), ry = cs * (0.36 + r() * 0.08);
      const base = ["#a39684", "#8f8270", "#b2a590", "#978a76", "#857a6b"][Math.floor(r() * 5)];
      for (const dx of [-w, 0, w]) {
        const grd = g.createRadialGradient(cx + dx - rx * 0.3, cy - ry * 0.3, 1, cx + dx, cy, rx * 1.1);
        grd.addColorStop(0, shade(base, 1.18));
        grd.addColorStop(1, shade(base, 0.72));
        g.fillStyle = grd;
        g.beginPath();
        g.ellipse(cx + dx, cy, rx, ry, r() * 3, 0, Math.PI * 2);
        g.fill();
      }
    }
};

const stoneBand: Painter = (g, w, h, r) => {
  // Big ashlar blocks with a red-brick band every few courses (Theodosian-wall look).
  g.fillStyle = "#8e8576";
  g.fillRect(0, 0, w, h);
  const rows = 8;
  const rh = h / rows;
  for (let y = 0; y < rows; y++) {
    const brick = y % 4 === 3;
    const bw = brick ? w / 10 : w / 4;
    const off = (y % 2) * bw * 0.5;
    for (let x = -1; x < w / bw + 1; x++) {
      const base = brick
        ? ["#9b4a33", "#8c3f2b", "#a85a3e"][Math.floor(r() * 3)]
        : ["#cbbf9f", "#bdb08f", "#d4c8a8", "#b6a886", "#c6b996"][Math.floor(r() * 5)];
      const x0 = x * bw + off;
      const grd = g.createLinearGradient(0, y * rh, 0, (y + 1) * rh);
      grd.addColorStop(0, shade(base, 1.08));
      grd.addColorStop(1, shade(base, 0.86));
      g.fillStyle = grd;
      g.fillRect(x0 + 2, y * rh + 2, bw - 4, rh - 4);
      // pits
      g.fillStyle = "rgba(60,50,40,0.18)";
      for (let k = 0; k < 6; k++) g.fillRect(x0 + r() * bw, y * rh + r() * rh, 2 + r() * 4, 2 + r() * 3);
    }
  }
};

const planks: Painter = (g, w, h, r) => {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const base = ["#8a5a33", "#7c4f2c", "#94633a", "#835530"][i % 4];
    g.fillStyle = base;
    g.fillRect(0, (i * h) / n, w, h / n);
    g.strokeStyle = "rgba(40,22,10,0.25)";
    g.lineWidth = 1.5;
    for (let k = 0; k < 9; k++) {
      const y = (i * h) / n + r() * (h / n);
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 6, w * 0.7, y + (r() - 0.5) * 6, w, y);
      g.stroke();
    }
    g.fillStyle = "rgba(30,15,5,0.55)";
    g.fillRect(0, (i * h) / n, w, 3);
  }
};

const tiles: Painter = (g, w, h, r) => {
  const n = 4;
  const s = w / n;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      g.fillStyle = (x + y) % 2 ? "#e8dcc4" : "#d8c7a6";
      g.fillRect(x * s, y * s, s, s);
      g.fillStyle = "#2f6f8f";
      g.save();
      g.translate(x * s + s / 2, y * s + s / 2);
      g.rotate(Math.PI / 4);
      g.fillRect(-s * 0.12, -s * 0.12, s * 0.24, s * 0.24);
      g.restore();
      g.strokeStyle = "rgba(90,70,50,0.35)";
      g.lineWidth = 3;
      g.strokeRect(x * s, y * s, s, s);
      void r;
    }
};

const carpet: Painter = (g, w, h, r) => {
  g.fillStyle = "#a3242b";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#e3b34c";
  g.lineWidth = w * 0.03;
  g.strokeRect(w * 0.06, h * 0.06, w * 0.88, h * 0.88);
  g.strokeStyle = "#1f3f6b";
  g.lineWidth = w * 0.015;
  g.strokeRect(w * 0.12, h * 0.12, w * 0.76, h * 0.76);
  g.fillStyle = "#e3b34c";
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      g.save();
      g.translate(w * (0.25 + i * 0.125), h * (0.25 + j * 0.125));
      g.rotate(Math.PI / 4);
      g.fillRect(-w * 0.02, -w * 0.02, w * 0.04, w * 0.04);
      g.restore();
    }
  void r;
};

const grass: Painter = (g, w, h, r) => {
  g.fillStyle = "#58a43d";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = ["#4f9a36", "#62b046", "#4a8f33", "#6cbb4e"][Math.floor(r() * 4)];
    g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 5);
  }
};

const sand: Painter = (g, w, h, r) => {
  g.fillStyle = "#cdb88a";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2000; i++) {
    g.fillStyle = ["#c2ad7e", "#d6c294", "#bba574"][Math.floor(r() * 3)];
    g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4);
  }
};

const roofTiles: Painter = (g, w, h, r) => {
  const rows = 8;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < 8; x++) {
      const base = ["#b5523a", "#a8492f", "#c06046"][Math.floor(r() * 3)];
      const x0 = (x + (y % 2) * 0.5) * (w / 8);
      const grd = g.createLinearGradient(0, (y * h) / rows, 0, ((y + 1) * h) / rows);
      grd.addColorStop(0, shade(base, 0.8));
      grd.addColorStop(1, shade(base, 1.1));
      g.fillStyle = grd;
      g.fillRect(x0 - w / 8, (y * h) / rows, w / 8 - 2, h / rows - 2);
      g.fillRect(x0, (y * h) / rows, w / 8 - 2, h / rows - 2);
    }
  }
};

const plaster: Painter = (g, w, h, r) => {
  g.fillStyle = "#efe2c6";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(150,120,80,${0.04 + r() * 0.05})`;
    g.fillRect(r() * w, r() * h, 3 + r() * 10, 3 + r() * 10);
  }
};

const ripple: Painter = (g, w, h, r) => {
  // Normal-map-like ripples encoded as colour: neutral (128,128,255) with soft waves.
  const img = g.createImageData(w, h);
  const ph = Array.from({ length: 6 }, () => [r() * 6.28, 1 + Math.floor(r() * 4), 1 + Math.floor(r() * 4)]);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let dx = 0, dy = 0;
      for (const [p, fx, fy] of ph) {
        const a = ((x / w) * fx + (y / h) * fy) * Math.PI * 2 + p;
        dx += Math.cos(a) * fx * 0.12;
        dy += Math.cos(a) * fy * 0.12;
      }
      const i = (y * w + x) * 4;
      img.data[i] = 128 + dx * 60;
      img.data[i + 1] = 128 + dy * 60;
      img.data[i + 2] = 255;
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
};

export const TEX = {
  cobble: () => canvasTex("cobble", 512, 512, cobble, 11),
  stone: () => canvasTex("stone", 512, 512, stoneBand, 21),
  planks: () => canvasTex("planks", 512, 512, planks, 31),
  tiles: () => canvasTex("tiles", 512, 512, tiles, 41),
  carpet: () => canvasTex("carpet", 512, 512, carpet, 51),
  grass: () => canvasTex("grass", 512, 512, grass, 61),
  sand: () => canvasTex("sand", 512, 512, sand, 71),
  roof: () => canvasTex("roof", 256, 256, roofTiles, 81),
  plaster: () => canvasTex("plaster", 256, 256, plaster, 91),
  ripple: () => {
    const t = canvasTex("ripple", 256, 256, ripple, 101);
    t.colorSpace = "";
    return t;
  },
};

/** Textured material; `rep` = texture repeats (cloned texture per key). */
export const textured = (name: keyof typeof TEX, rep: [number, number], tint = "#ffffff", rough = 0.85) => {
  const k = `t${name}${rep}${tint}${rough}`;
  let m = mats.get(k);
  if (!m) {
    const base = TEX[name]() as Texture;
    const t = base.clone();
    t.repeat.set(rep[0], rep[1]);
    t.needsUpdate = true;
    m = new MeshStandardMaterial({ map: t, color: new Color(tint), roughness: rough, metalness: 0 });
    mats.set(k, m);
  }
  return m;
};

const waterMats = new Map<string, MeshStandardMaterial>();
/** Blue game water; offset animated by the caller through `setWaterTime`. */
export const water = (color = "#2a86c8", rep = 8) => {
  const k = `${color}${rep}`;
  let m = waterMats.get(k);
  if (!m) {
    const n = TEX.ripple().clone();
    n.repeat.set(rep, rep);
    n.needsUpdate = true;
    m = new MeshStandardMaterial({ color: new Color(color), roughness: 0.12, metalness: 0.05, normalMap: n, transparent: true, opacity: 0.93 });
    m.normalScale.set(0.35, 0.35);
    waterMats.set(k, m);
  }
  return m;
};
export const setWaterTime = (t: number) => {
  for (const m of waterMats.values()) {
    const n = m.normalMap!;
    n.offset.set(t * 0.02, t * 0.013);
  }
};
