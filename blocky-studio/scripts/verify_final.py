"""Checks a finished video against its final.json and words.json.
usage: python verify_final.py <video.mp4> <project dir> <contact sheet out.jpg>
 - caption switches: the frame where the caption band changes vs the frame the word should start on
 - cuts: the frame where the picture changes most vs each shot's start frame
 - audio: where sound ends vs end of speech, and the length of the silent hold
 - re-transcribes the mixed audio and compares word onsets with the caption frames

Frames are checked as a stream so a full-resolution video does not need to fit in RAM."""
import sys, json, subprocess, os
import numpy as np, cv2, imageio_ffmpeg
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import langs

video, proj, sheet = sys.argv[1:4]
fin = json.load(open(os.path.join(proj, "final.json"))); words = json.load(open(os.path.join(proj, "words.json")))
lang = langs.resolve(words.get("language"), proj)
starts = np.cumsum([0] + [s["frames"] for s in fin["shots"]["shots"]])[1:-1]
tile_indices = [0] + [int(k) for s in starts for k in (s, s + 8)]
tile_wanted = {int(k) for k in tile_indices}
cap = cv2.VideoCapture(video)
fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
expected_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
frames = 0; H = W = 0; prev = prev_mask = None
blank_count = 0; changes = []; diffs = []; tiles_at = {}; last_small = None
first_caption = fin["captions"][0]["f"] if fin.get("captions") else 0
while True:
    ok, frame = cap.read()
    if not ok: break
    if not frames:
        H, W = frame.shape[:2]
        y0, y1 = int(H * 0.655), int(H * 0.735)
        x0, x1 = int(W * 0.1), int(W * 0.9)
    mask = frame[y0:y1, x0:x1].min(axis=2) > 236
    mask_sum = int(mask.sum())
    if frames >= first_caption and mask_sum < 150: blank_count += 1
    if prev_mask is not None:
        changed = int(np.logical_xor(mask, prev_mask).sum())
        if changed > 0.25 * max(mask_sum, int(prev_mask.sum()), 1): changes.append(frames)
        diffs.append(float(np.abs(frame.astype(np.int16) - prev.astype(np.int16)).mean()))
    if frames in tile_wanted:
        tile = cv2.resize(frame, (180, 240))
        cv2.putText(tile, str(frames), (4, 16), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 255, 255), 1)
        tiles_at[frames] = tile
    last_small = cv2.resize(frame, (180, 240))
    prev, prev_mask = frame, mask
    frames += 1
cap.release()
if not frames: raise SystemExit(f"could not decode any frames from {video}")
n = frames
print(f"video: {W}x{H}, {fps:.0f} fps, {n} frames ({n / fps:.2f} s)" + (f" (container reported {expected_frames})" if expected_frames and expected_frames != n else ""))
exp = [c["f"] for c in fin["captions"] if c["f"] > 0]
off = [min(changes, key=lambda x: abs(x - e)) - e for e in exp] if changes else []
if off:
    print(f"captions: {len(exp)} expected switches, {len(changes)} detected; offsets (frames) min {min(off)} max {max(off)}; exact {sum(o == 0 for o in off)}/{len(off)}; frames with no caption after the first word: {blank_count}")
else:
    print(f"captions: {len(exp)} expected switches, {len(changes)} detected; no caption changes found; frames with no caption after the first word: {blank_count}")
# cuts: retain only a single per-frame scalar difference above, not the decoded full frames.
for s in starts:
    lo, hi = max(1, int(s) - 3), min(n, int(s) + 4)
    if lo < hi:
        k = max(range(lo, hi), key=lambda i: diffs[i - 1])
        print(f"  cut expected at frame {s}: biggest picture change at {k} (offset {k - s})")
# audio
raw = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-i", video, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True).stdout
a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
win = 160; m = len(a) // win
rms = np.sqrt((a[:m * win].reshape(m, win) ** 2).mean(axis=1) + 1e-12) if m else np.array([])
loud = np.nonzero(20 * np.log10(rms) > -50)[0] if len(rms) else np.array([], dtype=int)
end = (loud[-1] + 1) * win / 16000 if len(loud) else 0.0
level = 20 * np.log10(rms[max(0, loud[-1] - 9):loud[-1] + 1].mean()) if len(loud) else float("-inf")
print(f"audio: {len(a) / 16000:.2f} s; last sound at {end:.2f} s (speech ends {words['speech_end']:.2f} s); silent hold {n / fps - end:.2f} s; level in the last 0.1 s of sound {level:.1f} dBFS")
try:
    from faster_whisper import WhisperModel
    segs, _ = WhisperModel("small", device="cpu", compute_type="int8").transcribe(a, word_timestamps=True, language=langs.LANGS[lang]["whisper"])
    heard = [w for s in segs for w in s.words]
    if len(heard) == len(fin["captions"]):
        d = [c["f"] / fps - w.start for c, w in zip(fin["captions"], heard)]
        print(f"sync: caption start minus spoken onset in the finished file: median {np.median(d) * 1000:+.0f} ms, worst {max(d, key=abs) * 1000:+.0f} ms")
    else: print(f"sync: re-transcription heard {len(heard)} words vs {len(fin['captions'])} captions; not compared")
except Exception as e: print("sync: skipped:", e)
# Sampled, reduced-size images are enough for the contact sheet.
tiles = [tiles_at[k] for k in tile_indices if k in tiles_at]
if last_small is not None: tiles.append(last_small)
while len(tiles) % 9: tiles.append(np.zeros_like(tiles[0]))
os.makedirs(os.path.dirname(os.path.abspath(sheet)), exist_ok=True)
cv2.imwrite(sheet, np.vstack([np.hstack(tiles[i:i + 9]) for i in range(0, len(tiles), 9)]))
