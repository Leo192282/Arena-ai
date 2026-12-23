#!/usr/bin/env python3
"""Sinkronisasi tingkat tinggi: align PER-ADEGAN (clip sendiri + teks sendiri) lalu di-anchor ke
batas adegan yang TERUKUR (produksi/scene_offsets.json). Hasilnya words.json global untuk project.

Kenapa tidak align sekali jalan untuk 219 detik? Metode energi/jeda bisa melenceng 1-1,5s di tengah
track panjang. Dengan align per klip (18-32s) + jangkar batas yang diukur ffprobe, kesalahan tidak
menumpuk antar-adegan. Timing per kata MASIH perkiraan (tidak ada model Whisper: Hugging Face diblokir
di sandbox ini) — dicatat di align_meta.json.

Pakai: python3 produksi/align_scenes.py
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

R = Path(__file__).resolve().parent
ROOT = R.parent
SKILL = ROOT / ".claude" / "skills" / "creative-aldi-stickman-animation"
PROJ = ROOT / "stickman_projects" / "ai-mesin-belajar"
VPY = SKILL / ".venv" / "bin" / "python"
CLIPS = R / "audio_f"

scenes = json.load(open(R / "naskah.json", encoding="utf-8"))["scenes"]
off = json.load(open(R / "scene_offsets.json", encoding="utf-8"))
env_path = f"{ROOT}/tools/bin:" + __import__("os").environ.get("PATH", "")
env = {"PATH": env_path, "HOME": str(Path.home())}


def align_local(sid: str, text: str) -> list[dict]:
    """Jalankan audio_align.py skill untuk satu klip → daftar kata dengan waktu LOKAL klip."""
    with tempfile.TemporaryDirectory() as td:
        d = Path(td)
        script = d / "script.txt"
        script.write_text(text + "\n", encoding="utf-8")
        r = subprocess.run([str(VPY), str(SKILL / "scripts" / "audio_align.py"), str(d),
                            "--audio", str(CLIPS / f"{sid}.mp3"), "--script", str(script)],
                           capture_output=True, text=True, env=env)
        if r.returncode != 0:
            sys.exit(f"align gagal untuk {sid}:\n{r.stdout}\n{r.stderr}")
        return json.loads((d / "words.json").read_text(encoding="utf-8"))


def main() -> int:
    shutil.copy2(R / "narration.mp3", PROJ / "audio" / "narration.mp3")
    (PROJ / "script.txt").write_text((R / "narasi.txt").read_text(encoding="utf-8"), encoding="utf-8")

    merged, start_word, idx = [], {}, 0
    for s in scenes:
        local = align_local(s["id"], s["naskah"])
        t0 = off["sceneStart"][s["id"]]
        start_word[s["id"]] = idx
        for w in local:
            merged.append({"i": idx, "text": w["text"], "start": round(w["start"] + t0, 3),
                           "end": round(w["end"] + t0, 3), "estimated": True, "scene": s["id"]})
            idx += 1
        print(f"{s['id']}: {len(local):3} kata | mulai global {start_word[s['id']]:3} @ {t0:6.2f}s "
              f"| kata pertama '{local[0]['text']}' lok {local[0]['start']:.2f}")

    sys.path.insert(0, str(SKILL / "scripts"))
    from timeline import sentences  # noqa: E402

    (PROJ / "words.json").write_text(json.dumps(merged, ensure_ascii=False), encoding="utf-8")
    (PROJ / "sentences.json").write_text(json.dumps(sentences(merged), ensure_ascii=False), encoding="utf-8")
    (PROJ / "align_meta.json").write_text(json.dumps({
        "method": "energy-pauses per-adegan + jangkar batas adegan terukur (ffprobe)",
        "perSceneClips": True, "sceneStartSource": "produksi/scene_offsets.json",
        "voice": off.get("voice"), "atempo": off.get("atempo"), "wpm": off.get("wpm"),
        "confidence": ("batas ATAS/BAWAH tiap adegan akurat (terukur dari file audio); timing per kata "
                       "di dalam adegan tetap PERKIRAAN ±0,25s (median) — model Whisper tidak bisa "
                       "diunduh di sandbox (Hugging Face diblokir)"),
        "words": len(merged), "totalSec": off["totalSec"]}, indent=2, ensure_ascii=False), encoding="utf-8")

    sb = json.loads((PROJ / "storyboard.json").read_text(encoding="utf-8"))
    sb["title"] = "AI: MESIN YANG BELAJAR BERPIKIR"
    sb["audio"] = "audio/narration.mp3"
    sb["backend3d"] = "lite"          # Three.js butuh WebGL (libgbm/libvulkan) — tidak tersedia di sandbox
    sb["resolution"] = "1080p"
    sb["fps"] = 30
    sb["aspect"] = "9:16"
    sb["timingSource"] = "estimated-anchored"
    sb["captionStyle"] = {"y": 0.70, "sizeRel": 0.062, "uppercase": True, "highlight": "#ffd23f"}
    sb["defaultTransition"] = {"type": "whip", "dur": 0.35, "dir": "left"}
    sb["grade"] = {"vignette": 0.24}
    tr = {"s02": {"type": "zoom", "dur": 0.45, "note": "masuk garis cahaya biru Buku Waktu"},
          "s03": {"type": "whip", "dur": 0.35, "dir": "right"},
          "s04": {"type": "dissolve" if False else "crossfade", "dur": 0.5, "note": "nuansa memudar ke musim dingin"},
          "s05": {"type": "whip", "dur": 0.35, "dir": "right", "note": "es mencair"},
          "s06": {"type": "zoom", "dur": 0.4},
          "s07": {"type": "whip", "dur": 0.35, "dir": "left"},
          "s08": {"type": "whip", "dur": 0.35, "dir": "right", "note": "kembali ke kamar Leo"},
          "s09": {"type": "crossfade", "dur": 0.6}}
    notes = {s["id"]: f"{s['title']} | caption: {', '.join(s['caption'])}" for s in scenes}
    sb["scenes"] = [{"id": s["id"], "startWord": start_word[s["id"]], "notes": notes[s["id"]],
                     **({"transition": {k: v for k, v in tr[s["id"]].items() if k != "note"}} if s["id"] in tr else {})}
                    for s in scenes]
    (PROJ / "storyboard.json").write_text(json.dumps(sb, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"\ntertulis: words.json ({len(merged)} kata), sentences.json, align_meta.json, storyboard.json")
    print("startWord per adegan:", start_word)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
