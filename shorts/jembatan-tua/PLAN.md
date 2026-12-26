# Shot plan — "Jembatan yang Tidak Pernah Dilewati" (20.77 s, 623 f, 1080x1920)

Voice: voice-02 (male, 20-25, casual Indonesian). Timing: silence-align fallback (no ASR model in sandbox).

| # | frames | phrase | setting / light | camera | actors | fx / sfx |
|---|--------|--------|-----------------|--------|--------|----------|
| 1 rule | 0-146 | "Kota ini cuma punya satu aturan:" / "nggak ada yang boleh nyebrang jembatan tua itu." | village approach, day | wide 3/4 crane-in, lands on the painted board (DILARANG LEWAT) | guard by the gate, one trader strolling up | leaves, footsteps |
| 2 arrive | 147-237 | "Tiap pagi," / "para pedagang berhenti di tepi," | deck corridor looking back at the village, golden | slow push, eye level | 3 traders + elder arrive and stop | steps fading out |
| 3 pray | 238-301 | "doa bareng biar jembatannya kuat." | same axis, closer, golden | near-static two-shot, soft DOF | elder + trader, hands clasped at the belly | soft whoosh |
| 4 years | 302-451 | "Mereka doa bertahun-tahun." / "Nggak ada satu pun yang berani melangkah." | golden, moss appears on the gate (old) | slow push from mid to chest-up | the leaner (nervous → relief), two waiting, elder arms crossed | leaves, wind, deck creak |
| 5 stands | 452-556 | "Jembatannya masih berdiri sampai sekarang." / "Kokoh." | river level → rise, day | crane up, bridge whole across frame | two tiny walkers for scale | whoosh, water, low thunk on "Kokoh." |
| 6 never | 557-622 | "Karena nggak pernah ada yang nginjak." | empty deck, day | low insert, empty planks + cobweb in the corner | none | dust motes, one leaf lands, sting + drone |

Audio: music (rustic pluck loop) stops on the twist at 18.90 s, low drone after; music locked to voice −6.0 dB (50%), SFX −9.3 dB with peaks capped.

## Voiceover
`voice.mp3` is generated with `generate_speech` (voice id in `samples/`):
voice-05 — young male Indonesian, F0 128 Hz, 23% of energy below 200 Hz
(light, not bassy). Takes that were auditioned are kept in `samples/`
(`full-voice-00/01/02/03/05.mp3`); `python3 voicestat.py <mp3>` prints pitch
and low/mid/high balance for any take.

`voice-02-backup.mp3` / `voice-01-backup.mp3` are the two earlier cuts.

## Swapping the voiceover
1. drop the new take in as `voice.mp3`
2. `python3 retime.py` — re-runs timing, re-groups the 10 phrases into the 6
   beats, cuts in the middle of each silent gap, and rewrites `TOTAL` + `WARP`
   in `web/story.js` and `DUR` + `WARP` in `audio.py`
3. `python3 audio.py && python3 mix.py voice.mp3 music.wav sfx.wav`
4. `rm -rf frames && RESUME=1 node render.mjs frames "0-<TOTAL-1>"` — always
   wipe `frames/`, the old frames belong to the old timing
5. `bash finish.sh "<title>"`

Nothing in `web/story.js` needs editing when the voice changes: every shot,
camera key, actor beat and FX cue is authored on the original 623-frame edit
and is mapped through the piecewise-linear `WARP` at render time.

## Delivered cut (voice-05)
`jembatan-tua.mp4` — 22.33 s, 670 frames, 1080×1920 @30 fps, h264 crf 17
(5.15 Mbps) + aac 192k, 14.9 MB, **−14.0 LUFS**, true peak −3.0 dBFS, LRA 2.2 LU,
no black or frozen spans. Shot cuts (30 fps): rule 0–176, arrive 176–281,
pray 281–357, years 357–503, stands 503–606, never 606–669.
