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

## Runtime (installed)

`bash skills/install-runtime.sh` installs everything with GitHub/npm/PyPI only — apt and the Playwright CDN
are blocked in this sandbox. `bash skills/install-runtime.sh --check` reports the current state.

| Piece | How it got here |
|---|---|
| node v22.22.3, npm | pre-installed (needs 22.6+ for `stripTypeScriptTypes`) |
| numpy, Pillow, scipy, soundfile, **skia-python 144.1**, sherpa-onnx 2.0.4 | pip |
| **ffmpeg 9.0.2**, **ffprobe** | binaries shipped inside the `imageio-ffmpeg` wheel / `ffprobe-static` npm package, symlinked to `/usr/local/bin` |
| **Chromium 158** + SwiftShader WebGL | `@sparticuz/chromium` npm bundle (the Playwright CDN is unreachable), copied into Playwright's cache path `~/.cache/ms-playwright/chromium-1260/...` so `chromium.launch()` works unmodified |
| NSS/nspr + ANGLE `libEGL`/`libGLESv2` + fonts | extracted from the same Chromium bundle into `/usr/lib/x86_64-linux-gnu` and `/usr/share/fonts` (the image has **no fonts**, canvas text would be blank) |
| `libGL.so.1` | generated no-op shim (skia links desktop GL but raster rendering never calls it) |
| three.js r160, `toon.ts` | vendored in `cartoon-audio-short/kit/vendor/` |

Verified end-to-end after install: the `cartoon-audio-short` example rendered 10 stills at ~4.5 s/frame
(1080x1920, ink pass + painted textures + diegetic text correct), and the ReachMora engine rendered
contact sheets from `examples/marshmallow` with its handwriting fonts.

Notes:
- The ~460 MB sherpa-onnx Parakeet model is **not** downloadable here (GitHub release assets are blocked).
  Both skills fall back to pause/energy-based timing, which is less exact — upload the script text with the
  voiceover so the fallback has something to align to.
- Installs live outside the repo (system libs, site-packages, `~/.cache`), so they are **not** part of the
  workspace snapshot. On a fresh sandbox, re-run `bash skills/install-runtime.sh`.
