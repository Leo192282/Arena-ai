# Installed skills

Skills live in `<skill-name>/SKILL.md` (YAML frontmatter with `name` + `description`) plus their supporting code.
Installed from the shared Google Drive folder *"2D Animation"*.

| Skill | What it does | Assets |
|---|---|---|
| `cartoon-audio-short` | Vertical 1080x1920 cartoon short: 10 ideas → script → your voiceover → finished MP4 with music/SFX at 50% of the voice. | `kit/` — three.js engine, pen cast library, worked example, `tools/` (setup, timing, render, contact sheet, finish) |
| `reachmora-2d-longform` | 16:9 long-form (3/5/10/15 min) animated video for faceless channels: ideas → length → script → voiceover → 1080p MP4, driven by a `story.json` storyboard. Made by ReachMora. | `engine/` (skia+ffmpeg renderer, shot library), `references/`, `examples/marshmallow/`, `fonts/`, `scripts/setup.sh` |

## Using a skill

1. Say what you want to make (e.g. "make a cartoon short about …" / "long-form video on …"). The matching
   `SKILL.md` is the procedure the agent follows.
2. Upload the voiceover (mp3/wav) when asked; add the script text for exact timing.
3. Scratch projects are created outside the skill folder (e.g. `~/shorts/<slug>`), so the skill stays read-only.

## Runtime requirements (not installed yet in this sandbox)

- **cartoon-audio-short**: Node 22.6+ (have v22.22.3), Python 3 + numpy + Pillow, `ffmpeg`, Playwright Chromium.
  `kit/tools/setup.sh` fetches three.js r160 and `toon.ts` from GitHub/npm on first run.
- **reachmora-2d-longform**: `ffmpeg`, `skia-python numpy scipy soundfile sherpa-onnx`, plus a ~460 MB speech
  model downloaded by `scripts/setup.sh` (falls back to pause detection without it).

Missing here: `ffmpeg`, numpy/Pillow/scipy/soundfile/skia-python, Playwright. Install on demand before the first render.
