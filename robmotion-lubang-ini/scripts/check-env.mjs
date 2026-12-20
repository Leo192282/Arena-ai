// RobMotion — cek perangkat: Node, ffmpeg/ffprobe, Python + faster-whisper (untuk transkripsi VO).
import { spawnSync } from "node:child_process";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import ffprobe from "@ffprobe-installer/ffprobe";

const ok = (m) => console.log("  ✓ " + m);
const bad = (m) => console.log("  ✗ " + m);
const run = (cmd, args) => spawnSync(cmd, args, { encoding: "utf8", shell: process.platform === "win32" });

console.log("RobMotion — cek perangkat");
const [maj, min] = process.versions.node.split(".").map(Number);
maj > 22 || (maj === 22 && min >= 13) ? ok(`Node ${process.versions.node}`) : bad(`Node ${process.versions.node} (butuh ≥ 22.13)`);
for (const [t, bin] of [["ffmpeg", ffmpeg.path], ["ffprobe", ffprobe.path]]) {
  const r = run(bin, ["-version"]);
  r.status === 0 ? ok(r.stdout.split("\n")[0]) : bad(`${t} tidak bisa dijalankan dari paket proyek`);
}
const py = ["python", "python3", "py"].find((p) => run(p, ["--version"]).status === 0);
if (!py) bad("Python tidak ditemukan (opsional: hanya untuk transkripsi VO otomatis)");
else {
  const r = run(py, ["-c", "import faster_whisper; print(faster_whisper.__version__)"]);
  r.status === 0 ? ok(`faster-whisper ${r.stdout.trim()} (${py})`) : bad(`faster-whisper belum terpasang: ${py} -m pip install faster-whisper`);
}
