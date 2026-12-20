# QA report — lonceng-badai

## Pass 1 (2026-12-19)

- MP4: `out/lonceng-badai.mp4`, 116.93 s, 720x960, 67 shots, mean 1.75 s, 33 cuts/min, 116 sounds.
- Measured style score vs `lab/target/profile.json`: **71.6 / 100**
  (camera 46, arc 55, detail 67, colour 78, pacing 82, captions 88, sound 98; narration not measured).
- Visual review: **70 / 100** — from memory of the style rules only (no target video file in the repo to compare).
  Rubric highlights: faces alive and captions crisp (9); camera too static and world frames read empty (6);
  rain at t=100 covered the narrator's face; night festival look was the strongest segment.
- **Final (0.7 measured + 0.3 visual): 71.1 / 100** — logged in `lab/scores.csv`.
  13.9 below the 85 goal → self-improving loop stays on.

### Fixes applied for pass 2 (commit "qa pass 1")
1. camera: orbit drift (4/8/9 deg by shot size) + pushes raised (>= 0.19 wide, >= 0.22 med, 0.08 close);
   aerial rewritten as a fly-over with real travel keys.
2. arc: GOLDEN look override on coda scenes (exposure 0.85, warm grade, warm sky/fog).
3. readability: rain count 3200 -> 2300, opacity 0.55 -> 0.4, box pushed 4 studs away from the lens.
4. detail: crowd bands added behind the plaza/storm close-ups (shots 7, 8, 13, 17, 42, 43, 49).

## Pass 2 (2026-12-20)

- Measured: **79.4 / 100** (camera 46->67, arc 55->77, pacing 82->91, colour 79, detail 65, captions 88, sound 98).
  Frame-change median 2.60 -> 3.85, near-still frames 16% -> 5%; brightness ratio 1.01 -> 0.83, warmth 1.08 -> 1.21.
- Visual: **74** (golden coda and motion clearly better; storm close-ups still veiled by rain at t=100).
- **Final: 77.8** (logged as lonceng-badai-p2). 7.2 below goal -> loop stays on.

### Fixes applied for pass 3
1. rain: count 2300 -> 1500, opacity 0.4 -> 0.3, streak length 13 -> 11.
2. camera: drift +3 deg on every shot size (close 6, med 11, wide 12, whip 9).
3. colour/arc: day look exposure 1.0 -> 1.1 with warm gain [1.05, 1.0, 0.95]; GOLDEN exposure 0.85 -> 0.92,
   gain [1.13, 0.99, 0.85].

## Pass 3

(to be filled after the third render)
