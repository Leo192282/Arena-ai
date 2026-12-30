#!/usr/bin/env python3
"""arena_align.py - word timings WITHOUT ASR, for the Arena local adaptation.

Why this exists: the kit's asr.py needs faster-whisper weights, which are
unreachable from the Arena sandbox (Hugging Face and its mirrors are blocked
by the sandbox egress allowlist; copies on GitHub are Git LFS pointers whose
object host is also blocked; codeload tarballs contain the pointers).
Higgsfield is likewise unavailable in Arena (connector status: unsupported).

Adapted route (chosen by the user 2026-12-29): narration is generated with
Arena's own voice tools, one clip per script line (S01, S02, ...), concatenated
with >= 0.3 s gaps, then processed locally:
    python3 vo_prep.py <target> vo_raw.mp3        # kit, local ffmpeg
    python3 arena_align.py                        # this file (cwd = job folder)
    python3 align.py <id|en>                      # kit, unchanged -> words.json

Method: detect speech runs in vo_proc.wav (same energy logic as kit align.py).
If there is exactly one run per script line, each line owns its run; word
times inside the line are proportional to syllable counts. Otherwise the
whole speech span is sliced per line by syllable totals and kit align.py's
pause-snapping fixes the sentence boundaries. Output is asr_proc.json in the
kit format {asr, script, times, diff} so kit align.py runs unchanged.

Accuracy: sentence-level timing is anchored to real pauses (good). Word-level
timing inside a sentence is syllable-interpolated (approximate, +-0.1-0.3 s
on long sentences). Report this honestly; upgrade path is a real ASR model
file (ggml/CT2) used through a local asr replacement.

usage: python3 arena_align.py [lang]      env: LANG_CODE=id|en (default id)
"""
import json, os, re, subprocess, sys

LANG = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("LANG_CODE", "id")
SR = 48000; HOP = 480
SCRIPT = "script.txt" if os.path.exists("script.txt") else "script_b.txt"
AUDIO = "vo_proc.wav"

rows = [l.rstrip("\n").split("|", 1) for l in open(SCRIPT, encoding="utf8") if l.strip()]
lines = []          # (sentence_id, [word...])
sw = []             # (sentence_id, word) flat, kit asr.py convention
for sid, text in rows:
    ws = [w for w in text.split() if re.search(r"[A-Za-z]", w)]
    lines.append((sid, ws)); sw += [(sid, w) for w in ws]

raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", AUDIO, "-ac", "1", "-ar", str(SR),
                      "-f", "f32le", "-"], capture_output=True).stdout
import numpy as np
x = np.frombuffer(raw, dtype=np.float32).astype(np.float64); m = len(x) // HOP
e = 20 * np.log10(np.sqrt((x[:m * HOP].reshape(m, HOP) ** 2).mean(axis=1)) + 1e-9)
act = e > (np.percentile(e, 95) - 38)
runs_raw, i = [], 0
while i < m:
    j = i
    while j < m and act[j] == act[i]: j += 1
    runs_raw.append((bool(act[i]), i / 100, j / 100)); i = j
# drop speech blips < 30 ms, close silences < 60 ms (same as kit align.py)
runs_raw = [(v, a, b) for v, a, b in runs_raw if not v or b - a >= 0.03]
merged = []
for v, a, b in runs_raw:
    if merged and not v and merged[-1][0] and b - merged[-1][2] < 0.06:
        merged[-1] = (True, merged[-1][1], b)
    elif merged and v and merged[-1][0]:
        merged[-1] = (True, merged[-1][1], b)
    else:
        merged.append((v, a, b))
sp = [(a, b) for v, a, b in merged if v]
if not sp:
    sys.exit("arena_align: no speech runs found in " + AUDIO)
T0, T1 = sp[0][0], sp[-1][1]

syl = lambda w: max(len(re.findall(r"[aeiouy]+" if LANG == "en" else r"[aiueo]",
                                   re.sub(r"[^a-z]", "", w.lower()))), 1)

times = []
if len(sp) == len(lines):
    mode = f"one speech run per line ({len(sp)} runs)"
    spans = sp
else:
    mode = f"run/line mismatch ({len(sp)} runs vs {len(lines)} lines); syllable-sliced span"
    tot = sum(syl(w) for _, ws in lines for w in ws) or 1
    spans, acc = [], 0.0
    for _, ws in lines:
        wsum = sum(syl(w) for w in ws)
        spans.append((T0 + (T1 - T0) * acc / tot, T0 + (T1 - T0) * (acc + wsum) / tot)); acc += wsum

for (sid, ws), (a, b) in zip(lines, spans):
    if not ws:
        continue
    tot = sum(syl(w) for w in ws); acc = 0.0
    for w in ws:
        s0 = a + (b - a) * acc / tot; acc += syl(w); s1 = a + (b - a) * acc / tot
        times.append([round(s0, 3), round(s1, 3)])

aw = [[w, times[k][0], times[k][1]] for k, (_, w) in enumerate(sw)]
json.dump({"asr": aw, "script": sw, "times": times, "diff": []},
          open("asr_proc.json", "w"), ensure_ascii=False)
print(f"arena_align: {mode}")
print(f"span {T0:.2f}..{T1:.2f} s, lines {len(lines)}, words {len(sw)}")
print("wrote asr_proc.json - next: python3 align.py " + LANG)
