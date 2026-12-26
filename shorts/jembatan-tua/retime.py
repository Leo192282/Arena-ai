#!/usr/bin/env python3
"""Re-time the whole short onto a new voiceover.

The shot plan in web/story.js and the cue sheet in audio.py are authored on the
original 623-frame edit (0..622). A different narration changes the phrase
timings, so this script

  1. runs timing.py on voice.mp3 (silence-align, no ASR in this sandbox),
  2. groups the 10 phrases into the 6 story beats,
  3. puts each cut in the middle of the silent gap between beats,
  4. writes a piecewise-linear frame warp old -> new into web/story.js and
     audio.py, plus the new TOTAL / DUR.

Nothing else in story.js has to change: every shot, camera key, actor beat and
FX cue is authored in old frames and is mapped through the warp at render time.

usage: python3 retime.py [voice.mp3] [script.txt]   (phrase split: phrases.txt)
"""
import itertools
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
VOICE = sys.argv[1] if len(sys.argv) > 1 else "voice.mp3"
SCRIPT = sys.argv[2] if len(sys.argv) > 2 else "script.txt"

# shot boundaries of the original edit, and which phrases belong to each shot
OLD = [(0, 146), (147, 237), (238, 301), (302, 451), (452, 556), (557, 622)]
# story beats, as script lines (timing.py may merge neighbouring lines that have
# no pause between them, so detected segments are aligned back to lines below)
BEATS = [("rule", [0, 1]), ("arrive", [2, 3]), ("pray", [4]),
         ("years", [5, 6]), ("stands", [7, 8]), ("never", [9])]

out = subprocess.run([sys.executable, "timing.py", VOICE, SCRIPT, "--out", "work"],
                     cwd=ROOT, capture_output=True, text=True)
if out.returncode:
    sys.exit(out.stderr or out.stdout)
print(out.stdout.rstrip())

total = int(re.search(r"frames=(\d+)", out.stdout).group(1))
phr = [tuple(map(int, m.groups()))
       for m in re.finditer(r"f\s*(\d+)-\s*(\d+)", out.stdout)]
# phrases.txt holds the sentence split the voiceover actually reads (one phrase
# per line); script.txt is just the prose, used when phrases.txt is missing.
pf = ROOT / "phrases.txt"
if pf.exists():
    lines = [l.strip() for l in pf.read_text().splitlines() if l.strip()]
else:
    raw = " ".join(l.strip() for l in (ROOT / SCRIPT).read_text().splitlines() if l.strip())
    lines = [x.strip() for x in re.split(r"(?<=[.!?])\s+", raw) if x.strip()]
if len(lines) != 10 or not 6 <= len(phr) <= len(lines):
    sys.exit(f"expected 10 script lines and >=6 segments, got {len(lines)} / {len(phr)}")


def align(lines, phr):
    """Assign script lines to detected segments (contiguous, never empty) so that
    cumulative speech time tracks cumulative line length as closely as possible."""
    L, N = len(lines), len(phr)
    w = [len(l.replace(" ", "")) for l in lines]
    tw, td = sum(w), sum(e - s for s, e in phr)
    best = None
    for cuts in itertools.combinations(range(1, L), N - 1):
        b = (0,) + cuts + (L,)
        cw = cd = cost = 0
        for j in range(N):
            cw += sum(w[b[j]:b[j + 1]])
            cd += phr[j][1] - phr[j][0]
            cost += abs(cw / tw - cd / td)
        if best is None or cost < best[0]:
            best = (cost, b)
    return best[1]          # line index -> segment index


bounds = align(lines, phr)
seg = {}                    # line index -> segment index it landed in
for j in range(len(phr)):
    for li in range(bounds[j], bounds[j + 1]):
        seg[li] = j
print("  line->segment:", " ".join(str(seg[i]) for i in range(len(lines))))

# cut in the middle of each silent gap between beats
new = []
for i, (_, idx) in enumerate(BEATS):
    a = 0 if i == 0 else new[-1][1] + 1
    if i:
        a = (phr[seg[BEATS[i - 1][1][-1]]][1] + phr[seg[idx[0]]][0]) // 2
    b = total - 1 if i == len(BEATS) - 1 else (phr[seg[idx[-1]]][1] + phr[seg[BEATS[i + 1][1][0]]][0]) // 2
    new.append((a, b))
for (name, _), (a, b) in zip(BEATS, new):
    print(f"  {name:<7} f {a:3d}-{b:3d}   ({b + 1 - a:3d} frames, {a / 30:5.2f}-{b / 30:5.2f}s)")

warp = [(o0, o1, n0, n1) for (o0, o1), (n0, n1) in zip(OLD, new)]

# --- web/story.js -----------------------------------------------------------
p = ROOT / "web/story.js"
s = p.read_text()
s, n1 = re.subn(r"export const FPS = 30, TOTAL = \d+, DECK = 6;",
                f"export const FPS = 30, TOTAL = {total}, DECK = 6;", s)
s, n2 = re.subn(r"const WARP = \[.*?\];",
                "const WARP = [" + ", ".join(f"[{o0}, {o1}, {n0}, {n1}]" for o0, o1, n0, n1 in warp) + "];",
                s)
p.write_text(s)

# --- audio.py ---------------------------------------------------------------
p = ROOT / "audio.py"
s = p.read_text()
s, n3 = re.subn(r"^DUR = \d+ / 30", f"DUR = {total} / 30", s, flags=re.M)
s, n4 = re.subn(r"^WARP = \[.*?\]$",
                "WARP = [" + ", ".join(f"({o0}, {o1}, {n0}, {n1})" for o0, o1, n0, n1 in warp) + "]",
                s, flags=re.M)
p.write_text(s)

if not all((n1, n2, n3, n4)):
    sys.exit(f"patch failed: story TOTAL={n1} WARP={n2} audio DUR={n3} WARP={n4}")
print(f"patched story.js (TOTAL={total}) + audio.py (DUR={total / 30:.2f}s)")
print("next: rm -rf frames && node render.mjs frames \"0-%d\" && bash finish.sh" % (total - 1))
