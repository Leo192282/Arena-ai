#!/usr/bin/env python3
"""Minimal ffprobe shim for the 3d-engineering-video kit in Arena sandbox (no system ffmpeg).
Implements only the call patterns the kit uses, via `ffmpeg -i` parsing + frame counting.
Subset: -show_entries stream=<csv>:format=<csv> with -of csv=p=0 | compact=p=0:nk=0,
and -show_streams -show_format -of json. Not a general ffprobe replacement."""
import json, os, re, subprocess, sys
from fractions import Fraction

FFMPEG = os.environ.get("FFMPEG_EXE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "ffmpeg")

def probe_text(path):
    p = subprocess.run([FFMPEG, "-hide_banner", "-i", path], capture_output=True, text=True)
    return p.stderr

def parse(path):
    txt = probe_text(path)
    info = {"streams": [], "format": {"duration": "0", "size": str(os.path.getsize(path) if os.path.exists(path) else 0)}}
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", txt)
    if m:
        info["format"]["duration"] = str(int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3)))
    for line in txt.splitlines():
        sm = re.search(r"Stream #\d+:\d+(?:\[[^\]]*\])?(?:\([^)]*\))?:\s*(Video|Audio):\s*([^\s,(]+)", line)
        if not sm:
            continue
        kind = sm.group(1).lower(); codec = sm.group(2); s = {"codec_type": kind, "codec_name": codec}
        if kind == "video":
            wm = re.search(r"(\d{2,5})x(\d{2,5})", line)
            if wm: s["width"], s["height"] = wm.group(1), wm.group(2)
            pm = re.search(r",\s*([a-z0-9]+)\(", line)
            if pm: s["pix_fmt"] = pm.group(1)
            fm = re.search(r"([\d.]+) fps", line)
            if fm:
                f = Fraction(float(fm.group(1))).limit_denominator(100000)
                s["r_frame_rate"] = f"{f.numerator}/{f.denominator}"
            cm = re.search(r"\(([^)]*bt709[^)]*|[^)]*smpte170m[^)]*|[^)]*bt470bg[^)]*)\)", line)
            if cm:
                for tok in ("bt709", "smpte170m", "bt470bg", "bt2020nc", "bt2020c"):
                    if tok in cm.group(1): s["color_space"] = tok; break
            else:
                s["color_space"] = "unknown"
            s["color_range"] = "pc" if re.search(r"\bpc\b", line) else "tv"
            accm = re.search(r"(\d+) tbr", line)
            if accm and "r_frame_rate" not in s: s["r_frame_rate"] = accm.group(1) + "/1"
        else:
            hm = re.search(r"(\d+) Hz", line)
            if hm: s["sample_rate"] = hm.group(1)
            s["channels"] = "6" if "5.1" in line else ("1" if "mono" in line else "2")
        info["streams"].append(s)
    return info

def count_frames(path):
    p = subprocess.run([FFMPEG, "-hide_banner", "-v", "info", "-i", path, "-map", "0:v:0", "-f", "null", "-"],
                       capture_output=True, text=True)
    frames = re.findall(r"frame=\s*(\d+)", p.stderr)
    return frames[-1] if frames else "0"

def main(argv):
    args = argv[1:]
    out_fmt = "csv"; show_entries = None; show_streams = show_format = False
    path = None; selector = None
    i = 0
    while i < len(args):
        a = args[i]
        if a == "-of": out_fmt = args[i + 1]; i += 2; continue
        if a == "-show_entries": show_entries = args[i + 1]; i += 2; continue
        if a == "-select_streams": selector = args[i + 1]; i += 2; continue
        if a == "-show_streams": show_streams = True; i += 1; continue
        if a == "-show_format": show_format = True; i += 1; continue
        if a.startswith("-"): i += 2 if a in ("-v", "-select_streams") else 1; continue
        path = a; i += 1
    if not path:
        print("ffprobe-shim: no input file", file=sys.stderr); return 1
    info = parse(path)
    vid = next((s for s in info["streams"] if s["codec_type"] == "video"), {})
    aud = next((s for s in info["streams"] if s["codec_type"] == "audio"), {})
    def val(key):
        if key == "nb_frames": return count_frames(path)
        if key in vid: return vid[key]
        if key in aud: return aud[key]
        if key in info["format"]: return info["format"][key]
        return "unknown"
    if show_streams or show_format:
        out = {}
        if show_streams:
            for s in info["streams"]:
                if s["codec_type"] == "video" and "nb_frames" not in s:
                    s["nb_frames"] = count_frames(path)
            out["streams"] = info["streams"]
        if show_format: out["format"] = info["format"]
        print(json.dumps(out, indent=2))
        return 0
    entries = []  # (section, key)
    if show_entries:
        for part in show_entries.split(":"):
            if "=" in part:
                sec, keys = part.split("=", 1)
                entries += [(sec, k) for k in keys.split(",") if k]
    if out_fmt.startswith("compact"):
        for sec, key in entries:
            print(f"{sec}|{key}={val(key)}")
        return 0
    for sec, key in entries:
        print(val(key))
    return 0

if __name__ == "__main__":
    sys.exit(main(sys.argv))
