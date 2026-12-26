"""Mix voice + music + sfx for the cartoon short, with the kit's level rule:
the music bed sits at 50% of the voice's gated RMS (-6 dB) and the SFX at 50%
with peaks capped at 0.7x the voice peak. Only one linear gain and a peak
limiter go on the whole mix — no ducking, no compression.

usage: python3 mix.py voice.mp3 music.wav sfx.wav  ->  mix_raw.wav
"""
import sys, subprocess, wave
import numpy as np

SR = 48000
voice_p, music_p, sfx_p = (sys.argv[1:4] + ["voice.mp3", "music.wav", "sfx.wav"])[:3]

def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

def gated_rms(x, frame=0.05, gate_db=-45.0):
    """RMS of the frames that actually carry voice (gate 45 dB below full scale)."""
    n = int(frame * SR); m = len(x) // n
    if m == 0: return float(np.sqrt(np.mean(x ** 2) + 1e-20))
    fr = x[: m * n].reshape(m, n)
    r = np.sqrt(np.mean(fr ** 2, axis=1) + 1e-20)
    live = r > 10 ** (gate_db / 20)
    return float(np.sqrt(np.mean(r[live] ** 2))) if live.any() else float(np.sqrt(np.mean(x ** 2) + 1e-20))

voice = load(voice_p)
music = load(music_p)
sfx = load(sfx_p)
L = max(len(voice), len(music), len(sfx))
pad = lambda x: np.pad(x, (0, L - len(x)))
voice, music, sfx = pad(voice), pad(music), pad(sfx)

vr = gated_rms(voice)
target = vr * 0.5                      # music at exactly half the voice level (-6.0 dB)
def scale_to(x, rms):
    cur = float(np.sqrt(np.mean(x ** 2) + 1e-20))
    return x * (rms / max(cur, 1e-9)), cur

music, _ = scale_to(music, target)
sfx, _ = scale_to(sfx, target)
m_cur = float(np.sqrt(np.mean(music ** 2) + 1e-20))
s_cur = float(np.sqrt(np.mean(sfx ** 2) + 1e-20))
vpeak = float(np.max(np.abs(voice)))
speak = float(np.max(np.abs(sfx)))
if speak > 0.7 * vpeak:                 # no hit may poke out over the narration
    sfx *= (0.7 * vpeak) / speak
    s_cur = float(np.sqrt(np.mean(sfx ** 2) + 1e-20))

mix = voice + music + sfx
peak = float(np.max(np.abs(mix)))
g = min(1.0, 0.891 / peak) if peak > 0 else 1.0     # -1 dBFS ceiling
mix *= g
over = np.abs(mix) > 0.891
if over.any():                                     # gentle peak limiter, no gain change
    mix[over] = np.tanh(mix[over] / 0.891) * 0.891

db = lambda a, b: 20 * np.log10(max(a, 1e-9) / max(b, 1e-9))
print("voice gated RMS %6.1f dBFS" % (20 * np.log10(vr)))
print("music          %6.1f dBFS   vs voice %+5.1f dB (target -6.0)" % (20 * np.log10(max(m_cur, 1e-9)), db(m_cur, vr)))
print("sfx            %6.1f dBFS   vs voice %+5.1f dB (target <= -6.0)" % (20 * np.log10(max(s_cur, 1e-9)), db(s_cur, vr)))
print("mix peak %.3f -> gain %.3f, limiter %s" % (peak, g, "engaged" if over.any() else "idle"))

pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
with wave.open("mix_raw.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print("wrote mix_raw.wav  %.2fs" % (len(pcm) / SR))
