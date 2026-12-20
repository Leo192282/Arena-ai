import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import { once } from "node:events";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const W = 720;
const H = 1280;
const FPS = 30;
const VO_LEN = 72.336;
const DURATION = Number(process.env.RENDER_DURATION || 73.5);
const output = process.argv[2] || "out/lubang-ini-1080x1920.mp4";
const assets = path.resolve("assets");
const vo = path.resolve("public/audio/voiceover.mp3");
const narration = "Di kota ini, siapa pun yang jatuh ke lubang misterius katanya bakal balik lagi dalam lima detik. Kedengarannya aman, kan? Tapi ada satu hal yang bikin merinding. Suatu sore, Noob sama Bacon nemu lubang gede di tengah hutan. Noob penasaran banget, terus ngintip ke bawah. Belum sempat Bacon bilang jangan, Noob malah kepleset dan jatuh! Bacon panik, langsung hitung mundur. Lima... empat... tiga... dua... satu! Eh, beneran muncul lagi! Tapi Noob yang balik ini aneh banget. Mukanya sama, bajunya juga, tapi dia bengong kayak nggak kenal Bacon. Terus dari dalam lubang kedengeran suara, Bacon! Tolong gue! Gue masih di bawah! Bacon langsung noleh ke Noob di sampingnya. Noob itu malah senyum tipis dan bilang, Jangan percaya suara itu. Gue Noob yang asli. Waduh, terus yang di bawah siapa? Belum sempat Bacon jawab, sebuah tangan muncul dari lubang dan nyamber ke atas! Baru deh Bacon sadar. Lubang itu nggak pernah balikin orang yang jatuh. Lubang itu bikin salinannya. Dan sekarang, si tiruan mulai ngejar Bacon. Kalau lo jadi Bacon, bakal lari, atau nekat nyusul Noob asli?";

if (!fs.existsSync(vo)) throw new Error(`File VO tidak ditemukan: ${vo}`);
fs.mkdirSync(path.dirname(output), { recursive: true });
GlobalFonts.registerFromPath(path.resolve("public/fonts/jakarta-800.ttf"), "Jakarta");

const [discovery, clones, chase] = await Promise.all([
  loadImage(path.join(assets, "scene-discovery.png")),
  loadImage(path.join(assets, "scene-clones.png")),
  loadImage(path.join(assets, "scene-chase.png")),
]);

// Cut sesuai beat cerita; tiap segmen memakai gerak kamera digital yang berbeda pada frame ilustrasi.
const scenes = [
  { a: 0, b: 11.2, image: discovery, from: [0.52, 0.56], to: [0.52, 0.7], z: [1.0, 1.12] },
  { a: 11.2, b: 16, image: discovery, from: [0.65, 0.55], to: [0.64, 0.53], z: [1.05, 1.18] },
  { a: 16, b: 26.5, image: discovery, from: [0.54, 0.78], to: [0.53, 0.72], z: [1.08, 1.24] },
  { a: 26.5, b: 36, image: clones, from: [0.5, 0.54], to: [0.5, 0.58], z: [1.0, 1.1] },
  { a: 36, b: 44, image: clones, from: [0.72, 0.68], to: [0.7, 0.7], z: [1.14, 1.28] },
  { a: 44, b: 53, image: clones, from: [0.36, 0.52], to: [0.44, 0.55], z: [1.15, 1.28] },
  { a: 53, b: 59, image: clones, from: [0.72, 0.76], to: [0.69, 0.72], z: [1.25, 1.42] },
  { a: 59, b: 65, image: clones, from: [0.52, 0.43], to: [0.45, 0.45], z: [1.18, 1.3] },
  { a: 65, b: DURATION, image: chase, from: [0.5, 0.5], to: [0.5, 0.57], z: [1.0, 1.14] },
];

const tokens = [...narration.matchAll(/[\p{L}\p{N}]+(?:[’'][\p{L}\p{N}]+)*/gu)];
const weights = tokens.map((m, i) => {
  const next = tokens[i + 1];
  const between = next ? narration.slice(m.index + m[0].length, next.index) : "";
  const pause = /\.\.\./.test(between) ? 0.8 : /[.!?]/.test(between) ? 0.42 : /[,;:]/.test(between) ? 0.18 : 0;
  return 0.12 + m[0].length * 0.035 + pause;
});
const fit = (VO_LEN - 0.25) / weights.reduce((a, b) => a + b, 0);
let tick = 0.12;
const words = tokens.map((m, i) => {
  const len = weights[i] * fit;
  const item = { text: m[0], start: tick, end: tick + len * 0.82 };
  tick += len;
  return item;
});

const canvas = createCanvas(W, H);
const ctx = canvas.getContext("2d");
const ease = (x) => x * x * (3 - 2 * x);
const drawCover = (image, focusX, focusY, zoom, t) => {
  const base = Math.max(W / image.width, H / image.height) * zoom;
  const dw = image.width * base;
  const dh = image.height * base;
  const driftX = Math.sin(t * 0.55) * 2.5;
  const driftY = Math.sin(t * 0.7) * 2.2;
  const dx = W / 2 - focusX * dw + driftX;
  const dy = H / 2 - focusY * dh + driftY;
  ctx.drawImage(image, dx, dy, dw, dh);
};
const drawCaption = (t) => {
  let active = null;
  for (const word of words) {
    if (word.start <= t && word.end + 0.05 >= t) active = word;
  }
  if (!active) return;
  const text = active.text.toUpperCase();
  const size = text.length > 18 ? 47 : text.length > 11 ? 54 : 62;
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${size}px Jakarta, sans-serif`;
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(0,0,0,.65)";
  ctx.shadowBlur = 14;
  ctx.lineWidth = 11;
  ctx.strokeStyle = "#171019";
  ctx.strokeText(text, W / 2, 927, W - 52);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#09080b";
  ctx.strokeText(text, W / 2, 927, W - 52);
  ctx.fillStyle = "#ffe12e";
  ctx.fillText(text, W / 2, 927, W - 52);
  ctx.restore();
};
const drawTitle = (t) => {
  if (t > 4.8) return;
  const alpha = Math.min(1, t / 0.25, (4.8 - t) / 0.45);
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.font = "800 45px Jakarta, sans-serif";
  ctx.lineJoin = "round";
  ctx.lineWidth = 11;
  ctx.strokeStyle = "#171019";
  ctx.shadowColor = "#7d31b2";
  ctx.shadowBlur = 22;
  ctx.strokeText("LUBANG INI BALIKIN ORANG...", W / 2, 74, W - 42);
  ctx.fillStyle = "#ffe12e";
  ctx.fillText("LUBANG INI BALIKIN ORANG...", W / 2, 74, W - 42);
  ctx.font = "800 31px Jakarta, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#171019";
  ctx.lineWidth = 8;
  ctx.strokeText("TAPI ADA YANG ANEH!", W / 2, 132, W - 42);
  ctx.fillText("TAPI ADA YANG ANEH!", W / 2, 132, W - 42);
  ctx.restore();
};
const drawAtmosphere = (t, imageKey) => {
  // Vignette and pulsing purple light keep the stills feeling connected as one short film.
  const vignette = ctx.createRadialGradient(W * 0.5, H * 0.47, H * 0.18, W * 0.5, H * 0.5, H * 0.78);
  vignette.addColorStop(0, "rgba(5,4,12,0)");
  vignette.addColorStop(1, "rgba(4,2,10,0.42)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
  if (imageKey !== "chase") {
    const pulse = 0.1 + (0.035 * (1 + Math.sin(t * 3.4)));
    const glow = ctx.createRadialGradient(W * 0.52, H * 0.77, 8, W * 0.52, H * 0.77, W * 0.65);
    glow.addColorStop(0, `rgba(162,62,255,${pulse})`);
    glow.addColorStop(1, "rgba(105,40,210,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }
  // A short, gentle handheld bump on the reveal beats.
  if ((t > 23 && t < 27) || (t > 52 && t < 56)) {
    ctx.fillStyle = `rgba(180,65,255,${0.035 + Math.abs(Math.sin(t * 29)) * 0.025})`;
    ctx.fillRect(0, 0, W, H);
  }
};

const ff = spawn(ffmpeg.path, [
  "-y", "-hide_banner", "-loglevel", "error",
  "-f", "image2pipe", "-vcodec", "mjpeg", "-framerate", String(FPS), "-i", "pipe:0",
  "-i", vo,
  "-map", "0:v:0", "-map", "1:a:0", "-t", DURATION.toFixed(3),
  "-vf", "scale=1080:1920:flags=lanczos,fps=30,format=yuv420p",
  "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-r", "30",
  "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", output,
], { stdio: ["pipe", "inherit", "inherit"] });

let frame = 0;
const total = Math.ceil(DURATION * FPS);
for (let i = 0; i < total; i++) {
  const t = i / FPS;
  const scene = scenes.find((s) => t >= s.a && t < s.b) || scenes[scenes.length - 1];
  const u = ease(Math.max(0, Math.min(1, (t - scene.a) / (scene.b - scene.a))));
  const focusX = scene.from[0] + (scene.to[0] - scene.from[0]) * u;
  const focusY = scene.from[1] + (scene.to[1] - scene.from[1]) * u;
  const zoom = scene.z[0] + (scene.z[1] - scene.z[0]) * u;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  drawCover(scene.image, focusX, focusY, zoom, t);
  const imageKey = scene.image === chase ? "chase" : "forest";
  drawAtmosphere(t, imageKey);
  drawTitle(t);
  drawCaption(t);
  // Progress bar adds a subtle Shorts-style pacing cue without obscuring the image.
  ctx.fillStyle = "rgba(255,255,255,0.24)";
  ctx.fillRect(24, H - 23, W - 48, 3);
  ctx.fillStyle = "#ffe12e";
  ctx.fillRect(24, H - 23, (W - 48) * (t / DURATION), 3);
  ctx.restore();
  const jpeg = canvas.toBuffer("image/jpeg", 86);
  if (!ff.stdin.write(jpeg)) await once(ff.stdin, "drain");
  frame++;
  if (frame % (FPS * 10) === 0) console.log(`frame ${frame}/${total} (${Math.round((frame / total) * 100)}%)`);
}
ff.stdin.end();
const [code] = await once(ff, "close");
if (code !== 0) throw new Error(`FFmpeg exited with code ${code}`);
console.log(`Video selesai → ${output}`);
