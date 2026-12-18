#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
render_final.py — "Obby Tersusah Demi 1 Hal"

Runner end-to-end:
  1. (opsional) pastikan build/budi_obby.blend ada -> jalankan build_blender_scene.py
  2. Render semua frame dari build/budi_obby.blend via Blender headless (EEVEE)
     -> build/frames/frame_0000.png ...
  3. Encode frame + build/master_audio.wav + burn build/subtitles.ass via FFmpeg
     -> build/video_only.mp4 (tanpa audio) dan out/budi-obby-remote.mp4 (final 1080x1920 @30fps)

Cara pakai:
    python3 scripts/render_final.py                 # full pipeline (build → render → merge)
    python3 scripts/render_final.py --skip-build    # pakai .blend yang sudah ada
    python3 scripts/render_final.py --skip-render   # pakai frame yang sudah dirender
    python3 scripts/render_final.py --samples 12    # kualitas lebih cepat (default 32)
    python3 scripts/render_final.py --percent 50    # resolusi setengah (uji cepat)
    python3 scripts/render_final.py --start 1040 --end 1281   # render sebagian frame saja

Env opsional:
    BLENDER_BIN   path ke binary blender (kalau tidak ada di PATH, pakai modul `bpy`)
    FFMPEG_BIN    path ke binary ffmpeg (kalau tidak ada, pakai imageio-ffmpeg)
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "build"
OUT = ROOT / "out"
FRAMES = BUILD / "frames"
SCRIPTS = ROOT / "scripts"

BUILD.mkdir(exist_ok=True)
OUT.mkdir(exist_ok=True)


# --------------------------------------------------------------------------------------
# TOOLS
# --------------------------------------------------------------------------------------
def find_ffmpeg() -> str:
    exe = os.environ.get("FFMPEG_BIN") or shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg  # type: ignore
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        raise RuntimeError("FFmpeg tidak ditemukan. Install ffmpeg atau `pip install imageio-ffmpeg`.")


def find_blender() -> str | None:
    exe = os.environ.get("BLENDER_BIN") or shutil.which("blender")
    if exe:
        return exe
    for c in ("/usr/bin/blender", "/usr/local/bin/blender", "/snap/bin/blender",
              "/Applications/Blender.app/Contents/MacOS/Blender"):
        if Path(c).exists():
            return c
    return None


def have_bpy() -> bool:
    try:
        import bpy  # noqa: F401
        return True
    except Exception:
        return False


def run(cmd, cwd=None, timeout=None, env=None):
    print("[run]", " ".join(str(c) for c in cmd[:10]), ("..." if len(cmd) > 10 else ""))
    p = subprocess.run([str(c) for c in cmd], cwd=cwd, timeout=timeout, env=env)
    if p.returncode != 0:
        raise RuntimeError("perintah gagal (exit %d): %s" % (p.returncode, " ".join(str(c) for c in cmd[:6])))
    return p


# --------------------------------------------------------------------------------------
# RENDER FRAMES (Blender)
# --------------------------------------------------------------------------------------
RENDER_FRAMES_PY = r'''
# Script kecil yang dijalankan DI DALAM Blender untuk merender frame dari .blend.
# Mode: chunked `render(animation=True)` -> jauh lebih cepat daripada write_still per frame,
# dan resume-friendly (`use_overwrite=False` sehingga frame yang sudah ada dilewati).
import bpy, sys, os, time, glob

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
args = {}
i = 0
while i < len(argv):
    if argv[i].startswith("--"):
        k = argv[i][2:]
        if i + 1 < len(argv) and not argv[i + 1].startswith("--"):
            args[k] = argv[i + 1]; i += 2
        else:
            args[k] = "1"; i += 1
    else:
        i += 1

blend = args.get("blend")
outdir = args.get("outdir")
step = int(args.get("step", "1"))
samples = args.get("samples")
percent = args.get("percent")
fast = args.get("fast") == "1"
chunk = int(args.get("chunk", "150"))
nogui = args.get("nogui", "1") == "1"

bpy.ops.wm.open_mainfile(filepath=blend)
sc = bpy.context.scene
if samples and hasattr(sc, "eevee"):
    sc.eevee.taa_render_samples = int(samples)
if percent:
    sc.render.resolution_percentage = int(percent)
if fast:
    # mode hemat: matikan efek mahal untuk mesin tanpa GPU
    ee = sc.eevee
    for k, v in (("use_ssr", False), ("use_gtao", False), ("use_soft_shadows", False),
                 ("shadow_cube_size", "512"), ("shadow_cascade_size", "1024"),
                 ("use_shadow_high_bitdepth", False), ("light_threshold", 1.0)):
        try:
            setattr(ee, k, v)
        except Exception:
            pass
    # NOTE: use_persistent_data sengaja TIDAK dinyalakan — pada RAM kecil (<=4 GB) cache
    # data render menumpuk antar-frame hingga OOM; untung kecepatannya hanya ~8%.
    sc.render.use_persistent_data = False
    sc.render.use_motion_blur = False
    try:
        sc.node_tree.nodes["BloomGlare"].quality = "MEDIUM"
    except Exception:
        pass

sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGB"
sc.render.image_settings.compression = 15
sc.render.use_file_extension = True
sc.render.use_overwrite = False
sc.render.use_placeholder = False

os.makedirs(outdir, exist_ok=True)

f0 = int(args.get("start") or sc.frame_start)
f1 = int(args.get("end") or sc.frame_end)
sc.frame_start = f0
sc.frame_end = f1
sc.frame_step = step
sc.render.filepath = os.path.join(outdir, "frame_####")
print("[render] engine=%s res=%dx%d @%d%% samples=%s frames %d..%d step %d chunk %d" % (
    sc.render.engine, sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage,
    getattr(getattr(sc, "eevee", None), "taa_render_samples", "?"), f0, f1, step, chunk), flush=True)

t0 = time.time()
cur = f0
while cur <= f1:
    hi = min(cur + chunk - 1, f1)
    sc.frame_start = cur
    sc.frame_end = hi
    t1 = time.time()
    bpy.ops.render.render(animation=True)
    done = len(glob.glob(os.path.join(outdir, "frame_*.png")))
    el = time.time() - t0
    n_chunk = (hi - cur) // step + 1
    print("[render] selesai frame %d..%d (%d frame, %.1fs) | total %d file, %.1fs total" % (
        cur, hi, n_chunk, time.time() - t1, done, el), flush=True)
    cur = hi + 1
print("[render] SELESAI %.1fs" % (time.time() - t0), flush=True)
'''


def _worker_cmd(helper, blender, blend, f0, f1, args):
    common = ["--blend", str(blend), "--outdir", str(FRAMES),
              "--start", str(f0), "--end", str(f1), "--step", str(args.step),
              "--samples", str(args.samples), "--percent", str(args.percent),
              "--chunk", str(args.chunk),
              "--fast", "1" if args.fast else "0"]
    if blender:
        return [blender, "--background", "--factory-startup", "--python", str(helper), "--"] + common
    return [sys.executable, str(helper), "--"] + common


def render_frames(args, blender: str | None):
    tl = json.loads((BUILD / "timeline.json").read_text(encoding="utf-8"))
    f_start = args.start if args.start is not None else 0
    f_end = args.end if args.end is not None else tl["totalFrames"] - 1
    blend = BUILD / "budi_obby.blend"

    if not blender and not have_bpy():
        raise RuntimeError(
            "Blender tidak ditemukan.\n"
            "  - Install Blender (https://www.blender.org/download/) lalu jalankan ulang, ATAU\n"
            "  - `pip install bpy` (Blender sebagai modul Python), ATAU\n"
            "  - set env BLENDER_BIN=/path/ke/blender")

    FRAMES.mkdir(exist_ok=True)
    helper = BUILD / "_render_frames.py"
    helper.write_text(RENDER_FRAMES_PY, encoding="utf-8")

    jobs = max(1, int(args.jobs))
    env = dict(os.environ)
    env.setdefault("PYTHONUNBUFFERED", "1")

    if jobs == 1:
        # satu proses per blok frame: memori OSMesa/EEVEE dibebaskan tiap blok
        # (mencegah OOM di mesin RAM kecil). Frame yang sudah ada otomatis dilewati.
        chunk = max(1, int(args.chunk))
        cur = f_start
        while cur <= f_end:
            hi = min(cur + chunk - 1, f_end)
            run(_worker_cmd(helper, blender, blend, cur, hi, args), env=env)
            cur = hi + 1
        return

    # pecah rentang frame ke beberapa proses paralel (interleaved agar beban mirip)
    all_frames = list(range(f_start, f_end + 1, args.step))
    chunks = [all_frames[i::jobs] for i in range(jobs)]
    chunks = [c for c in chunks if c]
    print("[render] %d proses paralel, masing-masing ~%d frame" % (len(chunks), len(chunks[0])))
    procs = []
    for idx, c in enumerate(chunks):
        # worker ke-idx memakai step internal = jobs; frame yang dirender: c[0], c[0]+jobs, ...
        cmd = _worker_cmd(helper, blender, blend, c[0], c[-1], args)
        cmd[cmd.index("--step") + 1] = str(args.step * jobs)
        log = open(BUILD / ("_render_job%d.log" % idx), "w")
        print("[run] job%d:" % idx, " ".join(str(x) for x in cmd[:3]), "... frames %d..%d" % (c[0], c[-1]))
        procs.append((idx, subprocess.Popen([str(x) for x in cmd], env=env, stdout=log, stderr=subprocess.STDOUT), log))
    t0 = time.time()
    last = 0
    while any(p.poll() is None for _, p, _ in procs):
        time.sleep(20)
        done = len(list(FRAMES.glob("frame_*.png"))) + len(list(FRAMES.glob("frame_*.jpg")))
        if done != last:
            el = time.time() - t0
            print("[render] %d frame selesai (%.0fs)" % (done, el), flush=True)
            last = done
    bad = [idx for idx, p, _ in procs if p.returncode != 0]
    for _, _, lg in procs:
        lg.close()
    if bad:
        raise RuntimeError("worker render gagal: %s (lihat build/_render_job*.log)" % bad)



# --------------------------------------------------------------------------------------
# ENCODE + MERGE + SUBTITLE
# --------------------------------------------------------------------------------------
def encode_final(ffmpeg: str, args):
    tl = json.loads((BUILD / "timeline.json").read_text(encoding="utf-8"))
    fps = int(tl["fps"])
    total = int(tl["totalFrames"])
    audio = Path(tl.get("audio", {}).get("master", "build/master_audio.wav"))
    if not audio.is_absolute():
        audio = ROOT / audio
    if not audio.exists():
        audio = BUILD / "master_audio.wav"
    subs = BUILD / "subtitles.ass"
    video_only = BUILD / "video_only.mp4"
    final = OUT / "budi-obby-remote.mp4"

    nums = sorted(int(p.stem.split("_")[1]) for p in FRAMES.glob("frame_*.png"))
    if not nums:
        raise RuntimeError("Tidak ada frame di %s — jalankan render dulu (tanpa --skip-render)." % FRAMES)
    first, last = nums[0], nums[-1]
    contiguous = sum(1 for i in range(first, last + 1) if (FRAMES / ("frame_%04d.png" % i)).exists())
    frames_glob = str(FRAMES / "frame_%04d.png")
    n_video = min(total, contiguous)
    if contiguous < total:
        print("[encode] PERINGATAN: hanya %d dari %d frame tersedia (%d..%d) — video akan lebih pendek." % (
            contiguous, total, first, last))

    # --- 1. video_only.mp4 (frame sequence -> h264, tanpa audio) ---
    run([ffmpeg, "-y", "-hide_banner", "-loglevel", "warning",
         "-framerate", str(fps), "-start_number", str(first), "-i", frames_glob,
         "-frames:v", str(n_video),
         "-c:v", "libx264", "-preset", "medium", "-crf", "17",
         "-pix_fmt", "yuv420p", "-movflags", "+faststart",
         str(video_only)])

    # --- 2. final: video + audio + burn .ass ---
    parts = []
    if args.percent and int(args.percent) < 100:
        # render parsial (mis. 25%) -> upscale ke 1080x1920 dgn lanczos
        parts.append("scale=1080:1920:flags=lanczos")
    parts.append("fps=%d" % fps)
    if subs.exists():
        # path relatif supaya escaping filter aman (ass=filename)
        parts.append("ass=subtitles.ass")
    vf = ",".join(parts)

    cmd = [ffmpeg, "-y", "-hide_banner", "-loglevel", "warning",
           "-i", str(video_only), "-i", str(audio),
           "-vf", vf,
           "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
           "-t", "%.3f" % (n_video / float(fps)),
           "-movflags", "+faststart",
           "-shortest",
           str(final)]
    run(cmd, cwd=str(BUILD))
    return video_only, final


# --------------------------------------------------------------------------------------
# MAIN
# --------------------------------------------------------------------------------------
def main():
    ap = argparse.ArgumentParser(description="Render final video 'Obby Tersusah Demi 1 Hal'")
    ap.add_argument("--skip-build", action="store_true", help="jangan rebuild .blend (pakai yang ada)")
    ap.add_argument("--skip-render", action="store_true", help="jangan render frame (pakai frame yang ada)")
    ap.add_argument("--skip-audio", action="store_true", help="jangan jalankan generate_audio.py")
    ap.add_argument("--samples", type=int, default=32, help="EEVEE taa_render_samples (default 32)")
    ap.add_argument("--percent", type=int, default=100, help="resolution percentage (default 100)")
    ap.add_argument("--step", type=int, default=1, help="render setiap N frame (1 = semua)")
    ap.add_argument("--fast", action="store_true", help="matikan efek mahal (SSR/AO/soft shadow) + persistent data — cocok untuk mesin tanpa GPU")
    ap.add_argument("--jobs", type=int, default=1, help="jumlah proses render paralel (default 1)")
    ap.add_argument("--chunk", type=int, default=150, help="render per blok N frame (default 150)")
    ap.add_argument("--start", type=int, default=None)
    ap.add_argument("--end", type=int, default=None)
    ap.add_argument("--only-encode", action="store_true", help="lewati build & render, langsung encode")
    args = ap.parse_args()

    t0 = time.time()
    print("=" * 78)
    print("  RENDER FINAL — Obby Tersusah Demi 1 Hal")
    print("=" * 78)

    ffmpeg = find_ffmpeg()
    blender = find_blender()
    print("FFmpeg  :", ffmpeg)
    print("Blender :", blender or ("bpy module" if have_bpy() else "TIDAK ADA"))
    print("Python  :", sys.executable)

    # ---- 0. audio + timeline + subtitle ----
    if not args.skip_audio and not args.only_encode:
        if not (BUILD / "timeline.json").exists() or not (BUILD / "master_audio.wav").exists() or not (BUILD / "subtitles.ass").exists():
            print("\n[0/3] generate audio + timeline + subtitle ...")
            run([sys.executable, str(SCRIPTS / "generate_audio.py")])
        else:
            print("\n[0/3] audio/timeline/subtitle sudah ada — lewati (pakai --skip-audio untuk memaksa lewat)")

    # ---- 1. build .blend ----
    if not args.skip_build and not args.only_encode:
        print("\n[1/3] build scene Blender ...")
        if blender:
            run([blender, "--background", "--python", str(SCRIPTS / "build_blender_scene.py"), "--", "--no-checks"])
        elif have_bpy():
            run([sys.executable, str(SCRIPTS / "build_blender_scene.py"), "--", "--no-checks"])
        else:
            raise RuntimeError("Blender/bpy tidak tersedia untuk build scene.")

    # ---- 2. render frame ----
    if not args.skip_render and not args.only_encode:
        print("\n[2/3] render frame (%d%% resolusi, %d samples) ..." % (args.percent, args.samples))
        t1 = time.time()
        if args.start is not None or args.end is not None:
            # mode parsial: render hanya rentang yang diminta, lalu tetap encode video penuh
            # dari seluruh frame yang tersedia di build/frames
            render_frames(args, blender)
        else:
            render_frames(args, blender)
        print("[2/3] render selesai dalam %.1fs" % (time.time() - t1))

    # ---- 3. encode + audio + subtitle ----
    print("\n[3/3] encode + merge audio + burn subtitle ...")
    video_only, final = encode_final(ffmpeg, args)
    print("\n[SELESAI] total %.1fs" % (time.time() - t0))
    print("  video tanpa audio : %s" % video_only)
    print("  VIDEO FINAL       : %s" % final)


if __name__ == "__main__":
    main()
