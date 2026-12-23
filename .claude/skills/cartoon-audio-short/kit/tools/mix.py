#!/usr/bin/env python3
"""Level-locked mix: voice + music.wav + sfx.wav -> mix_raw.wav

Usage:  python3 mix.py voice.mp3 music.wav sfx.wav [--out mix_raw.wav]

- voice: untouched (gain 1.0, no filtering, no re-timing). It sets the length of the mix.
- music: one gain, so its gated RMS is exactly 50 % of the voice's (-6.0 dB).
- sfx:   one gain to 50 % of the voice's gated RMS, or less if a hit would peak above 0.7x the voice peak.
No ducking, compression or clipping: the output is 32-bit float, and finish.sh sets the final loudness.

Gated RMS = RMS over 50 ms blocks, skipping blocks more than 30 dB below the loudest one, so pauses in the
voice and gaps between effects don't count. The gate is relative, so a gain never changes what it measures.
"""
import argparse, subprocess, sys
import numpy as np

SR = 48000
LEVEL = 0.5          # music and sfx level relative to the voice (gated RMS)
SFX_PEAK = 0.7       # sfx peak ceiling relative to the voice peak
BLOCK = int(0.05 * SR)
GATE_DB = -30.0
db = lambda x: 20 * np.log10(max(float(x), 1e-9))


def run(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, **kw)
    if r.returncode: sys.exit(f"mix.py: {cmd[0]} failed: {r.stderr.decode(errors='replace').strip()}")
    return r.stdout


def channels(path):
    out = run(["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", "stream=channels", "-of", "csv=p=0", path])
    if not out.strip(): sys.exit(f"mix.py: no audio stream in {path}")
    return int(out.split()[0].strip(b","))


def load(path, ch):
    x = np.frombuffer(run(["ffmpeg", "-v", "error", "-i", path, "-map", "0:a:0", "-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"]), np.float32)
    return x.reshape(-1, ch).astype(np.float64)


def gated_rms(x):
    if not len(x): return 0.0
    p = np.array([np.mean(x[i:i + BLOCK] ** 2) for i in range(0, len(x), BLOCK)])
    return float(np.sqrt(p[p >= p.max() * 10 ** (GATE_DB / 10)].mean()))


def fit(x, n, name):
    if abs(len(x) - n) > SR / 30:   # more than one video frame off
        print(f"WARNING: {name} is {len(x) / SR:.2f} s but the voice is {n / SR:.2f} s. Fix DUR in audio.py and re-run it.")
    return np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Level-locked mix of voice, music and sfx.")
    ap.add_argument("voice"); ap.add_argument("music"); ap.add_argument("sfx"); ap.add_argument("--out", default="mix_raw.wav")
    a = ap.parse_args()

    ch = min(2, channels(a.voice))               # keep a stereo voice stereo; the mono stems go to both sides
    voice = load(a.voice, ch); n = len(voice)
    music, sfx = fit(load(a.music, 1), n, "music"), fit(load(a.sfx, 1), n, "sfx")
    v_rms, v_peak = gated_rms(voice), np.abs(voice).max() if n else 0
    if v_rms < 1e-5: sys.exit("mix.py: the voice file is silent")

    m_rms, s_rms, s_peak = gated_rms(music), gated_rms(sfx), np.abs(sfx).max()
    if m_rms: music *= LEVEL * v_rms / m_rms
    if s_rms: sfx *= min(LEVEL * v_rms / s_rms, SFX_PEAK * v_peak / s_peak)

    # measured on the scaled stems, not assumed
    print(f"voice  {db(v_rms):6.1f} dBFS gated RMS, peak {db(v_peak):.1f} dBFS, {n / SR:.2f} s, {ch} ch (unchanged)")
    print(f"music  {db(gated_rms(music) / v_rms):+6.1f} dB vs voice (target -6.0)" if m_rms else "music  silent")
    print(f"sfx    {db(gated_rms(sfx) / v_rms):+6.1f} dB vs voice (target -6.0 or lower), peak {np.abs(sfx).max() / v_peak:.2f}x voice peak (max 0.70)" if s_rms else "sfx    silent")

    mix = (voice + music + sfx).astype(np.float32)
    run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", str(ch), "-i", "-", "-c:a", "pcm_f32le", a.out], input=mix.tobytes())
    print(f"wrote  {a.out}")
