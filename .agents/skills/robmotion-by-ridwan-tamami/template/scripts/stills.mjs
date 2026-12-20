// RobMotion — render beberapa still dari satu komposisi + lembar kontak (_sheet.jpg).
// Pakai: node scripts/stills.mjs <Komposisi> <detik1,detik2,...> <folderKeluar> [--props='{"startAt":0}']
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const [comp, times, outDir = "out/stills", ...rest] = process.argv.slice(2);
if (!comp || !times) {
  console.error("Pakai: node scripts/stills.mjs <Komposisi> <detik1,detik2,...> <folderKeluar>");
  process.exit(1);
}
const propsArg = rest.find((a) => a.startsWith("--props="));
const inputProps = propsArg ? JSON.parse(propsArg.slice(8)) : {};
const gl = process.env.GL || "angle";

fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id: comp, inputProps, chromiumOptions: { gl } });
const files = [];
for (const s of times.split(",").map(Number)) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(s * composition.fps));
  const output = path.join(outDir, `${comp}_${s.toFixed(2).replace(".", "_")}s.jpg`);
  await renderStill({ serveUrl, composition, frame, output, inputProps, imageFormat: "jpeg", jpegQuality: 92, chromiumOptions: { gl } });
  files.push(output);
  console.log("still", s + "s", "→", output);
}

// lembar kontak: maksimal 6 kolom, tiap still diperkecil ke lebar 270 px dengan label waktu
const cols = Math.min(6, files.length);
const rows = Math.ceil(files.length / cols);
const list = path.join(outDir, "_list.txt");
fs.writeFileSync(list, files.map((f) => `file '${path.resolve(f).replace(/\\/g, "/")}'`).join("\n"));
try {
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-vf", `scale=270:-1,tile=${cols}x${rows}:padding=4:color=black`, "-frames:v", "1", path.join(outDir, "_sheet.jpg")]);
  console.log("lembar kontak →", path.join(outDir, "_sheet.jpg"));
} catch {
  console.warn("ffmpeg tidak ada / gagal: lembar kontak dilewati (still tetap ada).");
}
fs.rmSync(list, { force: true });
