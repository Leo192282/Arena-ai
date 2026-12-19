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

## Pass 2

(to be filled after the second render: measured, visual, final, remaining weakest categories)
