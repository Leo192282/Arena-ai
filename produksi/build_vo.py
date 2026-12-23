#!/usr/bin/env python3
"""Bangun track VO final dari klip per-adegan (produksi/audio) → produksi/narration.mp3.
  - atempo Otomatis dipilih supaya durasi track masuk target user 255-275s (pitch dipertahankan, kata tidak diubah)
  - jeda antar adegan 0,35s | lead 0,20s | tail 1,20s
  - menulis produksi/scene_offsets.json (batas awal tiap adegan TERUKUR, bukan perkiraan)
Pakai: python3 produksi/build_vo.py
"""
from __future__ import annotations

import json
import subprocess
from pathlib import Path

R = Path(__file__).resolve().parent
A, F = R / "audio", R / "audio_f"
GAP, LEAD, TAIL = 0.40, 0.70, 2.20
TARGET_LO, TARGET_HI, TARGET_MID = 255.0, 275.0, 268.0
scenes = json.load(open(R / "naskah.json", encoding="utf-8"))["scenes"]


def dur(p) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                          "-of", "default=nk=1:nw=1", str(p)], capture_output=True, text=True, check=True).stdout
    return float(out.strip())


def run(cmd) -> None:
    subprocess.run(cmd, check=True, capture_output=True)


def main() -> int:
    F.mkdir(exist_ok=True)
    raw = {s["id"]: dur(A / f"{s['id']}.mp3") for s in scenes}
    total_raw = sum(raw.values())
    fixed = GAP * (len(scenes) - 1) + LEAD + TAIL
    atempo = 1.0
    if total_raw + fixed > TARGET_HI or total_raw + fixed < TARGET_LO:
        atempo = max(1.0, min(1.12, total_raw / (TARGET_MID - fixed)))
    print(f"VO mentah {total_raw:.2f}s | +jeda/statis {fixed:.2f}s | atempo → {atempo:.3f}")

    for s in scenes:
        fl = ["atempo=%.3f" % atempo] if abs(atempo - 1) > 0.001 else []
        cmd = ["ffmpeg", "-v", "error", "-y", "-i", str(A / f"{s['id']}.mp3")]
        if fl:
            cmd += ["-filter:a", ",".join(fl)]
        cmd += ["-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-q:a", "3", str(F / f"{s['id']}.mp3")]
        run(cmd)
    for name, t in (("_gap.mp3", GAP), ("_lead.mp3", LEAD), ("_tail.mp3", TAIL)):
        run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"anullsrc=r=44100:cl=mono", "-t", str(t),
             "-c:a", "libmp3lame", "-q:a", "6", str(R / name)])
    order = [R / "_lead.mp3"]
    for i, s in enumerate(scenes):
        order.append(F / f"{s['id']}.mp3")
        if i < len(scenes) - 1:
            order.append(R / "_gap.mp3")
    order.append(R / "_tail.mp3")
    (R / "_list.txt").write_text("".join(f"file '{p.as_posix()}'\n" for p in order), encoding="utf-8")
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(R / "_list.txt"),
         "-c:a", "libmp3lame", "-q:a", "2", str(R / "narration.mp3")])

    fin = {s["id"]: dur(F / f"{s['id']}.mp3") for s in scenes}
    t, offs = LEAD, {}
    for s in scenes:
        offs[s["id"]] = round(t, 3)
        t += fin[s["id"]] + GAP
    total = dur(R / "narration.mp3")
    words = sum(len(s["naskah"].split()) for s in scenes)
    print(f"\n{'adegan':7}{'mulai':>9}{'durasi':>9}{'brief':>12}")
    for s in scenes:
        print(f"{s['id']:7}{offs[s['id']]:9.2f}{fin[s['id']]:9.2f}{s['tc']:>12}")
    print(f"\nTOTAL track : {total:.2f}s  → target 255-275s {'OK' if TARGET_LO <= total <= TARGET_HI else 'DI LUAR TARGET'}")
    print(f"tempo nyata : {words / (total - LEAD - TAIL) * 60:.0f} wpm (spec 125-135)")
    json.dump({"voice": "voice-03", "atempo": round(atempo, 4), "gap": GAP, "lead": LEAD, "tail": TAIL,
               "totalSec": round(total, 3), "sceneStart": offs, "clips": {k: round(v, 3) for k, v in fin.items()},
               "words": words, "wpm": round(words / (total - LEAD - TAIL) * 60, 1)},
              open(R / "scene_offsets.json", "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    print("tertulis: produksi/narration.mp3, produksi/scene_offsets.json")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
