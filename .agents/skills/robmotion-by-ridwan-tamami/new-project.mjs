#!/usr/bin/env node
// RobMotion — buat proyek film baru dari template skill ini.
// Pakai: node <folder-skill>/new-project.mjs <folder-proyek> [--with-example]
//   --with-example  ikut salin film contoh "Konstantinopel" (94 dtk) sebagai bahan belajar.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const dest = process.argv[2];
const withExample = process.argv.includes("--with-example");
if (!dest) {
  console.error("Pakai: node new-project.mjs <folder-proyek> [--with-example]");
  process.exit(1);
}
const target = path.resolve(dest);
if (fs.existsSync(target) && fs.readdirSync(target).length) {
  console.error(`Folder ${target} sudah berisi file. Pilih folder baru/kosong.`);
  process.exit(1);
}
const src = path.join(here, "template");
const skip = (rel) => rel.split(path.sep).includes("node_modules") || (!withExample && rel.startsWith(path.join("src", "films", "konstantinopel")));
const copy = (from, to) => {
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (skip(path.relative(src, a))) continue;
    if (e.isDirectory()) {
      fs.mkdirSync(b, { recursive: true });
      copy(a, b);
    } else fs.copyFileSync(a, b);
  }
};
fs.mkdirSync(target, { recursive: true });
copy(src, target);
for (const d of ["out", "public/audio"]) fs.mkdirSync(path.join(target, d), { recursive: true });
fs.writeFileSync(path.join(target, "NOTES.md"), "# Catatan proyek RobMotion\n\n- Offset VO:\n- Panjang VO:\n- Revisi:\n");
console.log(`Proyek RobMotion dibuat di ${target}`);
console.log("Berikutnya: cd ke folder itu, lalu npm install, npm run check-env, npm run smoke");
