# video02 — AC "pencuri panas" (Arena local adaptation, NO subtitles)

Short vertical explainer (skill `3d-engineering-video`, Arena local route — see
repo root `SKILL_INSTALL.md`). Topic: an AC doesn't make cold, it moves heat
outside. Gaul/funny Indonesian narration for TikTok/YouTube Shorts, deliberately
**without burned-in captions**: the story is carried by visuals (sweat → remote
click → spinning fan → heat arrows dumped outside → snow + thermometer falling
32°→24°) and big comic tags, so it still reads muted.

## Result (this job)

- `ac_gaul_final.mp4` — **the deliverable**: clean picture (no subtitles) +
  narration/SFX mix. 1080x1920, **native 30 fps**, 1248 frames, 41.6 s,
  h264/yuv420p/bt709, AAC 48 kHz stereo, −12.5 LUFS, peak −2.2 dBFS.
  md5 `59e38f521cbb9167900708c143945889`.
- `ac_gaul_clean_master.mp4` — same picture, no sound (md5 `16e10f7e13e555e82e6f546a5ef6a117`).
- `ac_gaul.mp4` — the kit's captioned (`cards`) encode, kept only as a reference;
  it is NOT the deliverable.
- QA: `COLOUR OK`; frame scan 2 single-frame pop suspects / 1248.

## Story (5 gaul lines, `script.txt`, voice-01)

1. Hook with wordplay, core deliberately withheld (hot room, sweat, 32°).
2. Mystery: the white box on the wall secretly steals the room's heat via pipes
   (remote click, fan spins up, flow dots start).
3. Core, paced in: compressor pumps refrigerant around the loop, heat is dumped
   outside (heat arrows, sun shrinks), cold air arrives (streams, snow,
   thermometer drops) — punchline: "AC bukan bikin dingin, dia mindahin panas!".
4. Question to the audience ("AC kamarmu biasanya di angka berapa? Tulis di
   komen!") with a big pulsing "?".
5. CTA: like & subscribe "untuk cerita lucu berikutnya" + a fridge pops in as
   the next-episode tease ("pencuri panas yang suka ngemil tengah malam").

## How it was made

1. Arena voice (`voice-01`, generic AI voice, not a clone) per line →
   kit `vo_prep.py` → `local-runtime/arena_align.py` (no ASR weights reachable
   in the sandbox) → kit `align.py` → `words.json` (sentence timing
   pause-anchored; word timing inside a sentence is syllable-estimated).
2. SFX synthesized procedurally with ffmpeg (`local-runtime/sfx_ac.py`), placed
   on cue words: hot-wind gust, sweat plips, tag pops, remote click, fan
   spin-up whoosh + quiet hum bed, bubbling refrigerant loop, heat-blast
   whoosh, cold-wind swell, thermometer ding, punchline ding, question boing,
   CTA sparkle arpeggio. Mixed under the narration (`vo_clean.wav` →
   `vo_proc.wav`), then the kit's `vo_final.sh`.
3. Scene `ac_gaul.py`: room/wall/yard cutaway, indoor + outdoor units, spinning
   fan with spin-up curve, hot/cold flow dots in the pipes, heat arrows, cold
   streams + snowflakes + wind streaks, animated thermometer, starburst at the
   punchline, flying sweat, fridge tease. `scene_check.py` clean.
4. Render: **native 30 fps on CPU**, 540x960 SPP 2, 1248 frames (~2.6 h,
   2 procs), Lanczos-upscaled to 1080x1920, kit `finish.sh` (scan/colour QA).
   The kit has no `none` caption style, so the deliverable is the clean-master
   picture + `vo_final.wav` muxed (`-c:v copy`); `CAPTION_STYLE=cards` in
   `job.env` only drives the reference encode.

## Full-quality render (later, needs GPU)

`job.env`: `FPS=30` (already), `RX=1080`, `RY=1920`, `SPP=64`, render on GPU —
in the upstream workflow via the `higgsfield-blender-render` skill
(Claude + Higgsfield MCP). CPU at SPP 64 takes many hours here.

## Rebuild in this sandbox

```bash
bash ../../local-runtime/setup_runtime.sh
export PATH=$HOME/.venvs/3dv/bin:$PATH LD_LIBRARY_PATH=$HOME/.venvs/3dv/xstubs PY=$HOME/.venvs/3dv/bin/python KIT_DEVICE=CPU
export FR=$PWD/frames QA=$PWD/qa            # job.sh defaults point at /root — override!
$PY ../../local-runtime/sfx_ac.py           # rebuild vo_proc.wav (narration+SFX) from vo_clean.wav
bash render.sh && bash vo_final.sh && bash finish.sh
ffmpeg -y -i ac_gaul_clean_master.mp4 -i vo_final.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart ac_gaul_final.mp4
```

Note: the flat kit-code copies that `newjob.sh` puts in this folder are working
copies and are not committed; the canonical kit lives in `../../kit/`.
Media intermediates (`frames/`, `qa/`, `logs/`, `*.wav`) are gitignored; only
the final mp4 is force-added.
