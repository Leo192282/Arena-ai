# video01 — Septic tank gaul edition (Arena local adaptation)

Short vertical explainer (skill `3d-engineering-video`, adapted local route —
see repo root `SKILL_INSTALL.md`). Topic: how a septic tank works, gaul/funny
Indonesian narration for TikTok/YouTube Shorts.

## Result (this job)

- `septic_gaul.mp4` — final with burned-in `cards` captions + narration.
  1080x1920, 12 fps (preview), 28.5 s, h264/yuv420p/bt709, -13.4 LUFS.
  md5 `0ae44d6b85c5872619d8f35c270e1605`.
- `septic_gaul_clean_master.mp4` — same picture, no captions, no sound
  (for music/SFX later). md5 `7ac433756a78bebc07a9b7e12670d727`.
- QA: `COLOUR OK`, 342/342 frames analysed, 3 scan suspects (single-frame
  pop artefacts), contact sheets in `qa/final_*.jpg`.

## How it was made

1. Script `script.txt` (4 gaul lines) → Arena voice (`voice-01`, generic AI
   voice selected by the user — **not** a clone of any real person),
   one clip per line (`../arena-demo-gaul/`).
2. `vo_prep.py` (kit, local) → `arena_align.py` (repo `local-runtime/`,
   pause+syllable timing — no ASR weights reachable in the sandbox) →
   kit `align.py` → `words.json` (sentence timing pause-anchored;
   word-level inside a sentence is syllable-estimated).
3. Scene `septic_gaul.py` (from `kit/scene_template.py`): house, cutaway
   septic tank with two baffles, settling sludge + falling solids, flow
   dots inlet→under baffle→resapan, soakaway gravel + drip arrows,
   gaul tags popping on their word cues, mascot. `scene_check.py` clean
   (0 flashes, 0 camera jumps).
4. Preview render on CPU: **540x960, SPP 4, 12 fps** (342 frames, 2 procs),
   then upscaled to 1080x1920 and finished with the kit's `finish.sh`
   (captions, scan, colour/loudness QA). This is a preview-quality render:
   soft upscaled picture, 12 fps motion.

## Full-quality render (later, needs GPU)

Set in `job.env`: `FPS=30`, `RX=1080`, `RY=1920`, `SPP=64`, then render with
`bash render.sh` + `bash finish.sh` on a GPU machine — in the upstream
workflow that is the `higgsfield-blender-render` skill (Claude + Higgsfield
MCP). CPU-only at those settings takes hours in this sandbox.

## Rebuild in this sandbox

```bash
bash ../../local-runtime/setup_runtime.sh   # venv, bpy, ffmpeg/ffprobe-shim, fonts
export PATH=$HOME/.venvs/3dv/bin:$PATH LD_LIBRARY_PATH=$HOME/.venvs/3dv/xstubs PY=$HOME/.venvs/3dv/bin/python KIT_DEVICE=CPU
export FR=$PWD/frames QA=$PWD/qa            # job.sh defaults point at /root — override!
bash render.sh && bash vo_final.sh && bash finish.sh
```

Note: the flat kit-code copies that `newjob.sh` puts in this folder are
working copies and are not committed; the canonical kit lives in `../../kit/`.
Media outputs (`*.mp4`, `frames/`, `qa/`, `logs/`, `*.wav`) are gitignored.
