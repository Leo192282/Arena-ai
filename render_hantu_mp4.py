#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
render_hantu_mp4.py — Render MP4 "HANTU SEKOLAH JAM 12 MALAM" (1080x1920, 30 fps, 2700 frame, 90 dtk)
tanpa Blender: renderer 2D prosedural (Pillow + numpy) + ffmpeg.

Semua data animasi diambil PERSIS dari aturan roblox_story.py:
  - START, adegan, kecepatan (WALK/SLOW/RUN), TURN, jadwal frame, dialog, kamera, flicker, eyes
  - pengecualian yang perlu (Bibi lari) diterapkan sesuai ATURAN WAJIB no.7:
    "geser WAKTU mulai gerak (delay), JANGAN ubah posisi tujuan" -> FASE3_DELAYS di bawah.
Karakter digambar sesuai 10 avatar di foto referensi.

Pakai:  python3 render_hantu_mp4.py            (render penuh -> out/hantu-sekolah-jam-12-malam.mp4)
        python3 render_hantu_mp4.py --test 3   (3 frame uji -> out/hantu_check_*.png)
"""
import os
import sys
import math
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent
OUT_DIR = ROOT / "out"
BUILD = ROOT / "build"

W, H = 1080, 1920
FPS = 30
END = 2700
WALK = 1.4 / FPS
SLOW = 1.0 / FPS
RUN = 3.5 / FPS
TURN = 15
MIN_DIST = 1.2
WALL_X = 4.3

_vig = Image.new("L", (W // 4, H // 4), 0)
_dv = ImageDraw.Draw(_vig)
_dv.ellipse([-W // 8, -H // 12, W // 4 + W // 8, H // 4 + H // 12], fill=255)
_vig = _vig.resize((W, H), Image.BILINEAR).filter(ImageFilter.GaussianBlur(60))
VIG_MASK = np.asarray(_vig, dtype=np.float32) / 255.0 * 0.55 + 0.45   # 0.45..1.0
VIG_DARK = np.array([2, 3, 10], dtype=np.float32)

FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

# ------------------------------------------------------------------ KARAKTER (sesuai tabel C + foto)
CH = {
    "RAKA":   dict(obj="C01_Raka",    name="Raka",    hair="#121216", skin="#F0C9A4", top="#15151A", pants="#101014", shoes="#F2F2F2", acc="glasses"),
    "LUNA":   dict(obj="C02_Luna",    name="Luna",    hair="#E8C98A", skin="#F4D2B0", top="#F4F1EA", pants="#EDE9DF", shoes="#F4F4F4", acc="bearhat"),
    "KAEL":   dict(obj="C03_Kael",    name="Kael",    hair="#121216", skin="#F0C9A4", top="#111114", pants="#0C0C10", shoes="#E8E8E8", acc="horns_red"),
    "MIKA":   dict(obj="C04_Mika",    name="Mika",    hair="#6B4423", skin="#F4D2B0", top="#F6F1EE", pants="#F0F0F2", shoes="#F4A6B8", acc="headphone_pink"),
    "ZANE":   dict(obj="C05_Zane",    name="Zane",    hair="#E8E8EA", skin="#F0C9A4", top="#E8E8EA", pants="#15151A", shoes="#F0F0F0", acc="shades"),
    "SHADOW": dict(obj="C06_Penjaga", name="Penjaga", hair="#0A0A0E", skin="#141A2A", top="#0E1626", pants="#0B1220", shoes="#06080E", acc="cap_glow"),
    "NANA":   dict(obj="C07_Nana",    name="Nana",    hair="#F2A6B8", skin="#F4D2B0", top="#F7B7C4", pants="#F4F1EA", shoes="#F4A6B8", acc="catphone"),
    "DIMAS":  dict(obj="C08_Dimas",   name="Dimas",   hair="#121216", skin="#F0C9A4", top="#C9CBD1", pants="#15151A", shoes="#F0F0F0", acc="hoodie_star"),
    "NOEL":   dict(obj="C09_Noel",    name="Noel",    hair="#121216", skin="#F0C9A4", top="#0E1420", pants="#0A1018", shoes="#DCE6F4", acc="horns_blue"),
    "BIBI":   dict(obj="C10_Bibi",    name="Bibi",    hair="#E8C98A", skin="#F4D2B0", top="#F7F1E6", pants="#F0E6D8", shoes="#F4A6B8", acc="bearhat_bibi"),
}
ORDER = list(CH.keys())

FACING = {"camera": (0, -1), "away": (0, 1)}
DIALOG = [
    (100, 145, "SHADOW", "...Akhirnya ada yang datang."),
    (160, 230, "LUNA", "Bibi, kamu kenapa dari tadi murung?"),
    (240, 330, "BIBI", "Teddy aku ketinggalan di kelas... hiks."),
    (340, 400, "DIMAS", "Hah?! Sekarang? Jam 12 malam?!"),
    (410, 480, "RAKA", "Teddy itu penting buat Bibi. Kita ambil sekarang."),
    (490, 560, "ZANE", "Santai. Gue pakai kacamata hitam, anti takut."),
    (570, 630, "KAEL", "Di tempat gelap malah gak kelihatan, Zane."),
    (640, 710, "MIKA", "Aku rekam ya! Konten malam nih!"),
    (1050, 1130, "NANA", "Ssst... kalian dengar? Ada suara langkah..."),
    (1140, 1195, "NOEL", "Kok lampunya kedip-kedip sendiri?"),
    (1380, 1440, "DIMAS", "AAAA! ADA HANTUUU!"),
    (1450, 1510, "KAEL", "Mundur! Aku di depan."),
    (1560, 1620, "RAKA", "Tunggu... dia nggak menyerang."),
    (1630, 1720, "SHADOW", "...Ini punya siapa?"),
    (1730, 1790, "BIBI", "TEDDY AKU!!"),
    (1860, 1940, "SHADOW", "Tadi siang jatuh di tangga. Aku Penjaga Malam, bukan hantu."),
    (1950, 2020, "DIMAS", "Terus kenapa matamu menyala?!"),
    (2030, 2090, "SHADOW", "...Itu senter. Baterainya bocor."),
    (2100, 2190, "LUNA", "Zane, coba buka kacamata kamu."),
    (2200, 2270, "ZANE", "...Pantesan dari tadi gelap banget."),
    (2290, 2350, "MIKA", "Konten aman! Nggak ada hantu!"),
    (2420, 2500, "SHADOW", "Besok jangan ketinggalan lagi ya... atau kusimpan."),
]

# Perbaikan FASE 3 (ATURAN WAJIB 7): hanya geser WAKTU mulai, bukan koordinat/kecepatan/dialog.
# Bibi lari dari (0,-8.5) ke (0,11.2) pada f=1790 menabrak 9 karakter tim di y=5.5, x -3.5..2.8.
# Delay ke 780: saat itu tim sudah di y=13.5 (1627 frame dulu), jadi Bibi lewat lorong kosong.
FASE3_DELAYS = {"BIBI_RUN": 780}

# ------------------------------------------------------------------ KEYFRAME (tiru roblox_story.py)
KF = {k: {} for k in ORDER}       # KF[k][frame] = (x, y, z, rz)
ST = {}
WARNINGS = []


def _heading(dx, dy):
    return math.atan2(dy, dx) - math.pi / 2


def _unwrap(k, rz):
    prev = ST[k]["rz"]
    while rz - prev > math.pi:
        rz -= 2 * math.pi
    while rz - prev < -math.pi:
        rz += 2 * math.pi
    return rz


def _key(k, f, x, y, rz, z=0.0):
    KF[k][f] = (x, y, z, rz)
    ST[k].update(x=x, y=y, rz=rz)


def place(k, x, y, face=(0, 1)):
    ST[k] = {"x": x, "y": y, "rz": _heading(*face)}
    _key(k, 1, x, y, ST[k]["rz"])


def hold(k, f):
    s = ST[k]
    _key(k, f, s["x"], s["y"], s["rz"])


def face(k, f0, dx, dy, dur=TURN):
    s = ST[k]
    hold(k, f0)
    _key(k, f0 + dur, s["x"], s["y"], _unwrap(k, _heading(dx, dy)))
    return f0 + dur


def walk(k, f0, x, y, speed=WALK):
    s = ST[k]
    x0, y0, old = s["x"], s["y"], s["rz"]
    dx, dy = x - x0, y - y0
    dist = math.hypot(dx, dy)
    new = _unwrap(k, _heading(dx, dy))
    _key(k, f0, x0, y0, old)
    t0 = f0
    if abs(new - old) > 0.1:
        t0 = f0 + TURN
        _key(k, t0, x0, y0, new)
    f1 = t0 + max(1, round(dist / speed))
    slow = speed <= WALK * 1.01
    stp, amp = (14, 0.05) if slow else (8, 0.10)
    for i, ff in enumerate(range(t0 + stp // 2, f1 - stp // 2, stp)):
        KF[k][ff] = (x0, y0, amp if i % 2 == 0 else 0.0, new)
    _key(k, f1, x, y, new)
    return f1


def step(k, f0, f1, dx, dy):
    s = ST[k]
    _key(k, f0, s["x"], s["y"], s["rz"])
    _key(k, f1, s["x"] + dx, s["y"] + dy, s["rz"])


def shake(k, f0, f1, amp=0.08):
    s = ST[k]
    for i, ff in enumerate(range(f0, f1, 3)):
        _key(k, ff, s["x"], s["y"], s["rz"] + (amp if i % 2 else -amp))
    _key(k, f1, s["x"], s["y"], s["rz"])


def build_timeline():
    START = {"MIKA": (-2.8, -8.5), "LUNA": (-1.4, -8.5), "BIBI": (0, -8.5), "NANA": (1.4, -8.5), "DIMAS": (2.8, -8.5),
             "ZANE": (-3.5, -7.0), "KAEL": (-2.1, -7.0), "RAKA": (2.1, -7.0), "NOEL": (3.5, -7.0)}
    for k, (x, y) in START.items():
        place(k, x, y, (0, -1))
    place("SHADOW", 0, 24, (0, -1))
    GROUP = list(START)

    # ADEGAN 3: march +14 m, semua mulai di 720
    ends = [walk(k, 720, ST[k]["x"], ST[k]["y"] + 14) for k in GROUP]
    assert len(set(ends)) == 1 and ends[0] == 1035, ends

    # ADEGAN 4: penampakan
    f_sh = walk("SHADOW", 1200, 0, 12.5, SLOW)       # selesai 1545
    shake("DIMAS", 1290, 1380)
    step("DIMAS", 1380, 1400, 0, -1.2)
    step("KAEL", 1440, 1460, 0, 1.0)
    step("RAKA", 1530, 1550, 0, 0.8)

    # ADEGAN 5: twist — Bibi lari (di-delay ke 780 sesuai FASE 3)
    fb = walk("BIBI", FASE3_DELAYS["BIBI_RUN"], 0, 11.2, RUN)
    # ADEGAN 6: ending
    fe = walk("SHADOW", 2360, 0, 22)
    face("SHADOW", fe + 6, 0, -1)
    for k in ORDER:
        hold(k, END)
    return dict(f_sh=f_sh, fb=fb, fe=fe)


def pos_at(k, f):
    ks = sorted(KF[k])
    if f <= ks[0]:
        return KF[k][ks[0]]
    if f >= ks[-1]:
        return KF[k][ks[-1]]
    import bisect
    i = bisect.bisect_right(ks, f) - 1
    f0, f1 = ks[i], ks[i + 1]
    a, b = KF[k][f0], KF[k][f1]
    t = (f - f0) / (f1 - f0) if f1 > f0 else 0.0
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t,
            a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t)


# ------------------------------------------------------------------ KAMERA (dari roblox_story.py)
def cam_pos_at(f):
    """Kamera mengikuti daftar cam_add() di roblox_story.py (posisi + push-in)."""
    cams = [
        (1,   (0, 15, 1.5),   (0, 24, 1.4),  28, (0, 13.0, 1.5)),
        (91,  (0, 21, 1.7),   (0, 24, 1.7),  50, None),
        (151, (0, -20, 1.8),  (0, -7.8, 1.3), 24, (0, -17.0, 1.8)),
        (711, (0, -14, 1.7),  (0, 10, 1.4),  28, (0, -3, 1.7)),
        (1201, (0, 2.0, 1.7), (0, 14, 1.4),  35, (0, 3.0, 1.7)),
        (1511, (0, 2.5, 1.7), (0, 14, 1.4),  35, None),
        (1791, (0, 2.0, 1.5), (0, 10, 1.4),  35, None),
        (2351, (0, 2.5, 1.7), (0, 16, 1.4),  35, None),
        (2601, (0, 19.5, 1.7), (0, 22, 1.7), 50, None),
    ]
    cur = cams[0]
    nxt_cam = None
    for i, c in enumerate(cams):
        if f >= c[0]:
            cur = c
            nxt_cam = cams[i + 1][0] - 1 if i + 1 < len(cams) else END
    # close-up dialog: kamera ke karakter aktif (cu() di roblox_story.py)
    for (a, b, who, _txt) in DIALOG:
        if a <= f <= b:
            p = pos_at(who, (a + b) // 2)
            fx, fy = -math.sin(p[3]), math.cos(p[3])
            rx, ry = math.cos(p[3]), math.sin(p[3])
            dist = 3.0
            if who in ("SHADOW",):
                dist = 3.0
            side = 0.0
            if who == "SHADOW" and a in (1630, 1860, 2030):
                side = 2.0
            if who == "DIMAS" and a == 1950:
                dist, side = 2.0, -0.9
            if who == "LUNA" and a == 2100:
                dist, side = 2.2, 0.8
            if who == "MIKA" and a == 2290:
                side = -1.0
            px = p[0] + fx * dist + rx * side
            py = p[1] + fy * dist + ry * side
            return (px, py, 1.55), (p[0], p[1], 1.45), 50, None, nxt_cam
    # interpolasi push-in antara cur[0] dan nxt_cam
    p0 = np.array(cur[1], dtype=float)
    if cur[4] is not None and nxt_cam:
        t = min(1.0, max(0.0, (f - cur[0]) / max(1, nxt_cam - cur[0])))
        p = p0 + (np.array(cur[4], dtype=float) - p0) * t
    else:
        p = p0
    return tuple(p), cur[2], cur[3], None, nxt_cam


# ------------------------------------------------------------------ STATE WAKTU
def flicker_factor(f, base=800):
    pat = [1, .1, 1, .3, 1, 0, 1, 1]
    if 1 <= f <= 150:
        return pat[((f - 1) // 4) % 8]
    if 1036 <= f <= 1200:
        return pat[((f - 1036) // 4) % 8] * (600 / 800.0)
    if 1200 <= f <= 1545:
        return pat[((f - 1200) // 4) % 8] * (500 / 800.0)
    return 1.0


def eye_strength(f):
    if f < 80:
        return 0.0
    if f < 1850:
        return 15.0
    if f < 2600:
        return 4.0
    return 25.0


def talk_weights(f):
    w = {}
    for (a, b, who, _t) in DIALOG:
        if a <= f <= b:
            w[who] = w.get(who, 0.0) + (1.0 if a + 4 <= f <= b - 4 else 0.35)
    return w


def teddy_visible(name, f):
    if name == "Teddy_Prop":
        return 1545 <= f < 1845
    if name == "C10_Teddy":
        return f >= 1845
    return True


# ------------------------------------------------------------------ CANVAS / FONT
def font(size, bold=True):
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)


def hexc(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def project(pos3, cam, tgt, focal_px, sx, sy, cy):
    """proyeksi perspektif sederhana."""
    px, py, pz = pos3
    cx, cyy, cz = cam
    tx, ty, tz = tgt
    fx, fy, fz = tx - cx, ty - cyy, tz - cz
    fl = math.sqrt(fx * fx + fy * fy + fz * fz) or 1.0
    fx, fy, fz = fx / fl, fy / fl, tz * 0 + fz / fl
    # right vector = f x up
    rx, ry, rz = fy * 1 - fz * 0, fz * 0 - fx * 1, 0
    # right = f x (0,0,1) = (fy*1 - fz*0, fz*0 - fx*1, 0) = (fy, -fx, 0)
    rx, ry, rz = fy, -fx, 0.0
    rl = math.sqrt(rx * rx + ry * ry) or 1.0
    rx, ry, rz = rx / rl, ry / rl, 0.0
    ux = ry * fz - rz * fy
    uy = rz * fx - rx * fz
    uz = rx * fy - ry * fx
    dx, dy, dz = px - cx, py - cyy, pz - cz
    d_f = dx * fx + dy * fy + dz * fz
    d_r = dx * rx + dy * ry + dz * rz
    d_u = dx * ux + dy * uy + dz * uz
    if d_f < 0.15:
        d_f = 0.15
    x = sx + (d_r / d_f) * focal_px
    y = cy - (d_u / d_f) * focal_px
    return x, y, d_f


# ------------------------------------------------------------------ GAMBAR KARAKTER
def draw_char(d, k, f, cam, tgt, focal_px, sx, sy, cy, lamp):
    ch = CH[k]
    x, y, z, rz = pos_at(k, f)
    # menghadap? rz = -pi (hadap -Y = kamera untuk kamera utama) / 0 (hadap +Y)
    # proyeksi titik kaki & kepala (tinggi 1.8 m)
    bx, by, bd = project((x, y, 0.0), cam, tgt, focal_px, sx, sy, cy)
    tx, ty, td = project((x, y, 1.82), cam, tgt, focal_px, sx, sy, cy)
    # tinggi badan dalam piksel
    hpx = abs(by - ty)
    if hpx < 6 or by < -400 or by > H + 600:
        return
    wpx = hpx * 0.30
    # unit piksel per meter
    ppm = hpx / 1.82
    x0 = bx
    feet = by
    # bayangan lantai
    d.ellipse([x0 - wpx, feet - wpx * 0.26, x0 + wpx, feet + wpx * 0.10], fill=(0, 0, 0, 105))
    # warna terkoreksi lampu
    def col(h, mul=1.0):
        r, g, b = hexc(h)
        r = r * lamp[0] * mul; g = g * lamp[1] * mul; b = b * lamp[2] * mul
        return (int(min(255, r)), int(min(255, g)), int(min(255, b)))

    talk = talk_weights(f).get(k, 0.0)
    bob = 0.0
    swing = 0.0
    if k in KF and len(KF[k]) > 2:
        # ayunan naik-turun saat berjalan -> pakai z dari keyframe (amp 0.10)
        bob = z * ppm
    # badan: kotak (roblox blocky)
    bw = wpx * 0.92
    bh = hpx * 0.42
    torso_y = feet - hpx * 0.55 - bob
    # kaki
    lw = bw * 0.44
    legtop = feet - hpx * 0.42 - bob
    for side, lxp in (("L", x0 - lw * 0.52), ("R", x0 + lw * 0.52)):
        swing_off = 0.0
        if bob > 0.001:
            swing_off = (hpx * 0.02) * (1 if side == "L" else -1)
        d.rectangle([lxp - lw / 2, legtop + swing_off, lxp + lw / 2, feet - hpx * 0.02],
                    fill=col(ch["pants"]))
        d.rounded_rectangle([lxp - lw / 2 - 2, feet - hpx * 0.07, lxp + lw / 2 + 2, feet],
                            radius=max(2, int(hpx * 0.02)), fill=col(ch["shoes"]))
    # torso + lengan
    d.rounded_rectangle([x0 - bw / 2, torso_y - bh, x0 + bw / 2, torso_y + bh * 0.08],
                        radius=max(2, int(hpx * 0.03)), fill=col(ch["top"]))
    for sgn in (-1, 1):
        ax = x0 + sgn * (bw * 0.5 + wpx * 0.12)
        d.rounded_rectangle([ax - wpx * 0.12, torso_y - bh * 0.95, ax + wpx * 0.12, torso_y + bh * 0.35],
                            radius=max(2, int(hpx * 0.02)), fill=col(ch["top"]))
        d.rounded_rectangle([ax - wpx * 0.12, torso_y + bh * 0.20, ax + wpx * 0.12, torso_y + bh * 0.45],
                            radius=max(2, int(hpx * 0.02)), fill=col(ch["skin"]))
    # aksesori baju
    acc = ch["acc"]
    if acc == "glasses":
        d.rectangle([x0 - bw * 0.12, torso_y - bh * 0.15, x0 + bw * 0.12, torso_y - bh * 0.02], fill=col("#E4E4E8"))
        d.line([(x0, torso_y - bh * 0.05), (x0, torso_y + bh * 0.35)], fill=col("#E4E4E8"), width=max(1, int(hpx * 0.012)))
    elif acc == "hoodie_star":
        d.rectangle([x0 - bw * 0.1, torso_y - bh * 0.5, x0 + bw * 0.1, torso_y - bh * 0.2], fill=col("#111114"))
    elif acc == "horns_red" or acc == "horns_blue":
        d.rectangle([x0 - bw * 0.4, torso_y - bh * 0.2, x0 - bw * 0.25, torso_y + bh * 0.4], fill=col("#EF4444" if acc == "horns_red" else "#3B82F6"))
        d.rectangle([x0 + bw * 0.25, torso_y - bh * 0.3, x0 + bw * 0.4, torso_y + bh * 0.3], fill=col("#EF4444" if acc == "horns_red" else "#3B82F6"))
    # leher + kepala (silinder bevel)
    hw = wpx * 0.74
    hh = hpx * 0.25
    hy = torso_y - bh - hh * 0.85
    d.rectangle([x0 - wpx * 0.15, torso_y - bh - hh * 0.3, x0 + wpx * 0.15, torso_y - bh + 2], fill=col(ch["skin"]))
    # rambut belakang (untuk rambut panjang) digambar dulu di belakang kepala
    long_hair = acc in ("bearhat", "headphone_pink", "catphone", "bearhat_bibi")
    if long_hair:
        d.rounded_rectangle([x0 - hw * 0.58, hy - hh * 0.45, x0 + hw * 0.58, hy + hh * 1.25],
                            radius=max(3, int(hw * 0.30)), fill=col(ch["hair"]))
    # kepala
    d.rounded_rectangle([x0 - hw / 2, hy - hh / 2, x0 + hw / 2, hy + hh / 2],
                        radius=max(3, int(hw * 0.30)), fill=col(ch["skin"]))
    # rambut atas + poni
    d.rounded_rectangle([x0 - hw / 2 - hw * 0.05, hy - hh / 2 - hh * 0.30, x0 + hw / 2 + hw * 0.05, hy - hh * 0.12],
                        radius=max(3, int(hw * 0.22)), fill=col(ch["hair"]))
    if not long_hair:
        for i in range(4):
            hxx = x0 - hw / 2 + (i + 0.5) * hw / 4
            d.polygon([(hxx - hw * 0.11, hy - hh * 0.42), (hxx + hw * 0.11, hy - hh * 0.42),
                       (hxx + hw * 0.02, hy - hh * 0.86)], fill=col(ch["hair"]))
    else:
        # rambut samping panjang di kiri-kanan kepala (di luar wajah)
        for sgn in (-1, 1):
            d.rounded_rectangle([x0 + sgn * hw * 0.55 - hw * 0.14, hy - hh * 0.25,
                                 x0 + sgn * hw * 0.55 + hw * 0.14, hy + hh * 1.35],
                                radius=max(3, int(hw * 0.14)), fill=col(ch["hair"]))
    # topi / headphone / tanduk
    if acc in ("bearhat", "bearhat_bibi"):
        d.rounded_rectangle([x0 - hw * 0.60, hy - hh * 1.05, x0 + hw * 0.60, hy - hh * 0.28],
                            radius=max(3, int(hw * 0.34)), fill=col("#F6F6F6"))
        for sgn in (-1, 1):
            d.ellipse([x0 + sgn * hw * 0.42 - hw * 0.17, hy - hh * 1.34, x0 + sgn * hw * 0.42 + hw * 0.17, hy - hh * 1.0],
                      fill=col("#F6F6F6"))
    if acc == "cap_glow":
        d.rounded_rectangle([x0 - hw * 0.60, hy - hh * 1.02, x0 + hw * 0.60, hy - hh * 0.34],
                            radius=max(3, int(hw * 0.22)), fill=col("#12161F"))
        d.rectangle([x0 - hw * 0.60, hy - hh * 0.36, x0 + hw * 0.78, hy - hh * 0.18], fill=col("#12161F"))
    if acc in ("headphone_pink", "catphone"):
        d.rounded_rectangle([x0 - hw * 0.66, hy - hh * 0.98, x0 + hw * 0.66, hy - hh * 0.66],
                            radius=max(2, int(hw * 0.1)), fill=col("#F6F6F6"))
        for sgn in (-1, 1):
            d.ellipse([x0 + sgn * hw * 0.66 - hw * 0.21, hy - hh * 0.55, x0 + sgn * hw * 0.66 + hw * 0.21, hy + hh * 0.08],
                      fill=col("#F6F6F6"))
        if acc == "catphone":
            for sgn in (-1, 1):
                d.polygon([(x0 + sgn * hw * 0.32 - hw * 0.13, hy - hh * 0.95), (x0 + sgn * hw * 0.32 + hw * 0.13, hy - hh * 0.95),
                           (x0 + sgn * hw * 0.32, hy - hh * 1.5)], fill=col("#F6F6F6"))
    if acc in ("horns_red", "horns_blue"):
        hc = col("#EF4444" if acc == "horns_red" else "#3B82F6")
        for sgn in (-1, 1):
            d.polygon([(x0 + sgn * hw * 0.36 - hw * 0.1, hy - hh * 0.78), (x0 + sgn * hw * 0.36 + hw * 0.1, hy - hh * 0.78),
                       (x0 + sgn * hw * 0.50, hy - hh * 1.45)], fill=hc)
        d.rounded_rectangle([x0 - hw * 0.43, hy + hh * 0.02, x0 + hw * 0.43, hy + hh * 0.52],
                            radius=max(2, int(hw * 0.12)), fill=col("#0A0E18"))
    # wajah
    facing_cam = math.cos(rz) < -0.2
    ey = hy + hh * 0.02
    ew = hw * 0.135
    if facing_cam:
        if k == "ZANE" and f < 2220:
            d.rounded_rectangle([x0 - hw * 0.44, ey - hh * 0.13, x0 + hw * 0.44, ey + hh * 0.15],
                                radius=max(2, int(hw * 0.05)), fill=col("#0C0C10"))
        else:
            glow = eye_strength(f) if k == "SHADOW" else 0.0
            for sgn in (-1, 1):
                ex = x0 + sgn * hw * 0.21
                if k == "SHADOW" and glow > 0:
                    g = int(min(255, 140 + glow * 6))
                    d.ellipse([ex - ew * 1.25, ey - ew, ex + ew * 1.25, ey + ew], fill=(g, g, g))
                elif k == "BIBI":
                    d.ellipse([ex - ew, ey - ew * 0.9, ex + ew, ey + ew * 0.9], fill=col("#3B82F6"))
                    d.ellipse([ex - ew * 0.35, ey - ew * 0.55, ex + ew * 0.05, ey - ew * 0.15], fill=col("#FFFFFF"))
                else:
                    d.ellipse([ex - ew, ey - ew * 0.9, ex + ew, ey + ew * 0.9], fill=col("#0A0A0C"))
                    d.ellipse([ex - ew * 0.42, ey - ew * 0.5, ex - ew * 0.02, ey - ew * 0.1], fill=col("#FFFFFF"))
            # alis (marah untuk Kael/Noel)
            if acc in ("horns_red", "horns_blue"):
                for sgn in (-1, 1):
                    ex = x0 + sgn * hw * 0.21
                    d.line([(ex - sgn * ew * 1.2, ey - ew * 1.7), (ex + sgn * ew * 1.2, ey - ew * 1.2)],
                           fill=col("#111114"), width=max(1, int(hw * 0.03)))
        # mulut
        my = hy + hh * 0.27
        if talk > 0.05:
            mo = hh * (0.025 + 0.075 * talk)
            d.ellipse([x0 - hw * 0.13, my - mo, x0 + hw * 0.13, my + mo], fill=col("#3A0E14"))
        else:
            d.line([(x0 - hw * 0.12, my), (x0 + hw * 0.12, my)], fill=col("#0A0A0C"), width=max(1, int(hw * 0.035)))
    # properti teddy
    if k == "SHADOW" and teddy_visible("Teddy_Prop", f):
        txp = x0 + wpx * 0.72
        typ = feet - hpx * 0.55 - bob
        _draw_teddy(d, txp, typ, hpx * 0.16, col)
    if k == "BIBI" and teddy_visible("C10_Teddy", f):
        txp = x0 - wpx * 0.75
        typ = feet - hpx * 0.5 - bob
        _draw_teddy(d, txp, typ, hpx * 0.14, col)


def _draw_teddy(d, cx, cy, r, col):
    d.ellipse([cx - r * 0.75, cy - r * 0.7, cx + r * 0.75, cy + r * 0.9], fill=col("#B07A45"))
    d.ellipse([cx - r * 0.55, cy - r * 1.45, cx + r * 0.55, cy - r * 0.5], fill=col("#B07A45"))
    for sgn in (-1, 1):
        d.ellipse([cx + sgn * r * 0.45 - r * 0.25, cy - r * 1.7, cx + sgn * r * 0.45 + r * 0.25, cy - r * 1.2], fill=col("#B07A45"))
        d.ellipse([cx + sgn * r * 0.25 - r * 0.1, cy - r * 1.15, cx + sgn * r * 0.25 + r * 0.1, cy - r * 0.95], fill=col("#15151A"))


# ------------------------------------------------------------------ GAMBAR SET / LATAR
def draw_scene(img, f, cam, tgt, lens, char_layer):
    d = ImageDraw.Draw(img, "RGBA")
    focal_px = lens / 36.0 * W * 1.01
    sx, sy, cy = W / 2.0, H / 2.0, H / 2.0
    cx, cyy, cz = cam
    # ---- latar (langit/world malam)
    img.paste((7, 10, 26), [0, 0, W, H])
    # horizon berdasarkan pitch kamera (package sederhana)
    hz = int(cy + (cyy - tgt[1]) * 40 + 0)
    hz = int(H * 0.46 - (math.atan2(tgt[2] - cz, 1.0) - 0.0) * 200)
    # gradient langit
    grad = Image.new("RGB", (1, H))
    for y in range(H):
        t = y / H
        if y < hz:
            col = (int(8 + 10 * t), int(12 + 14 * t), int(34 + 30 * t))
        else:
            col = (int(14 + 10 * t), int(18 + 12 * t), int(30 + 18 * t))
        grad.putpixel((0, y), col)
    img.paste(grad.resize((W, H)), (0, 0))
    d = ImageDraw.Draw(img, "RGBA")

    def P(x, y, z):
        return project((x, y, z), cam, tgt, focal_px, sx, sy, cy)

    # ---- LORONG (y 0..30) / HALAMAN (y -12..0): selalu gambar keduanya, kamera yang menentukan
    # dinding & lantai: gambar sebagai quad dari titik proyeksi
    def quad(pts, fill, outline=None):
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        if max(xs) < -50 or min(xs) > W + 50 or max(ys) < -50 or min(ys) > H + 50:
            return
        d.polygon([(p[0], p[1]) for p in pts], fill=fill, outline=outline)

    # lantai lorong
    quad([P(-5, 0, 0), P(5, 0, 0), P(5, 30, 0), P(-5, 30, 0)], (26, 32, 48))
    # lantai halaman
    quad([P(-7, -12, 0), P(7, -12, 0), P(7, 0, 0), P(-7, 0, 0)], (34, 38, 46))
    # dinding lorong
    quad([P(-5, 0, 0), P(-5, 30, 0), P(-5, 30, 3.5), P(-5, 0, 3.5)], (30, 38, 58))
    quad([P(5, 0, 0), P(5, 30, 0), P(5, 30, 3.5), P(5, 0, 3.5)], (30, 38, 58))
    # plafon
    quad([P(-5, 0, 3.5), P(5, 0, 3.5), P(5, 30, 3.5), P(-5, 30, 3.5)], (20, 26, 40))
    # 6 pintu (3 kiri, 3 kanan) y=5,15,25
    for y in (5.0, 15.0, 25.0):
        for sgn in (-1, 1):
            x = 5 * sgn
            quad([P(x, y - 0.5, 0), P(x, y + 0.5, 0), P(x, y + 0.5, 2.05), P(x, y - 0.5, 2.05)], (72, 52, 34))
            quad([P(x - 0.01 * sgn, y - 0.2, 1.2), P(x - 0.01 * sgn, y + 0.2, 1.2),
                  P(x - 0.01 * sgn, y + 0.2, 1.6), P(x - 0.01 * sgn, y - 0.2, 1.6)], (20, 28, 44))
    # gerbang y=-3
    for sgn in (-1, 1):
        quad([P(4.4 * sgn - 0.27, -3, 0), P(4.4 * sgn + 0.27, -3, 0), P(4.4 * sgn + 0.27, -3, 2.7), P(4.4 * sgn - 0.27, -3, 2.7)], (24, 30, 42))
    quad([P(-4.4, -3, 2.4), P(4.4, -3, 2.4), P(4.4, -3, 2.7), P(-4.4, -3, 2.7)], (24, 30, 42))
    # pagar
    quad([P(-7, -3, 0), P(-4.6, -3, 0), P(-4.6, -3, 1.6), P(-7, -3, 1.6)], (34, 40, 54))
    quad([P(4.6, -3, 0), P(7, -3, 0), P(7, -3, 1.6), P(4.6, -3, 1.6)], (34, 40, 54))

    # -- gambar karakter: urut jauh -> dekat
    items = []
    for k in ORDER:
        x, y, z, rz = pos_at(k, f)
        items.append((y, k))
    # urutkan berdasarkan jarak ke kamera (jauh dulu)
    items.sort(key=lambda it: -math.hypot(pos_at(it[1], f)[0] - cx, pos_at(it[1], f)[1] - cyy))
    fl = flicker_factor(f)
    lamp = (0.45 + 0.55 * fl, 0.52 + 0.55 * fl, 0.72 + 0.55 * fl)
    for _y, k in items:
        draw_char(d, k, f, cam, tgt, focal_px, sx, sy, cy, lamp)

    # ---- vinyet & kabut malam (mask di-cache sekali, blend numpy)
    arr = np.asarray(img, dtype=np.float32)
    arr = arr * VIG_MASK[..., None] + VIG_DARK[None, None, :] * (1.0 - VIG_MASK[..., None])
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


# ------------------------------------------------------------------ OVERLAY TEKS
def wrap_text(draw, txt, fnt, max_w):
    words = txt.split()
    lines, cur = [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=fnt) <= max_w:
            cur = t
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def draw_overlays(img, f):
    d = ImageDraw.Draw(img, "RGBA")
    # ---- HOOK 0:00-0:05 (frame 1..150)
    if f <= 150:
        alpha = 1.0 if f < 135 else max(0.0, 1.0 - (f - 135) / 15.0)
        big = font(84)
        lines = ["JANGAN MASUK", "SEKOLAH JAM", "12 MALAM"]
        y = 300
        for ln in lines:
            tw = d.textlength(ln, font=big)
            d.text(((W - tw) / 2 + 4, y + 4), ln, font=big, fill=(0, 0, 0, int(230 * alpha)))
            d.text(((W - tw) / 2, y), ln, font=big, fill=(255, 214, 10, int(255 * alpha)))
            y += 100
        # tulisan kecil bawah judul
        s2 = font(38)
        t2 = "PUKUL 00:00"
        tw = d.textlength(t2, font=s2)
        d.text(((W - tw) / 2, y + 4), t2, font=s2, fill=(230, 230, 240, int(220 * alpha)))
    # ---- tanda adegan (bukan wajib, hanya penanda visual waktu)
    # ---- SUBTITLE dialog
    for (a, b, who, txt) in DIALOG:
        if a <= f <= b:
            fnt = font(52)
            lines = wrap_text(d, txt, fnt, W - 110)
            total_h = len(lines) * 62
            y = H - 250 - total_h
            # gelembung nama
            nm = CH[who]["name"]
            nf = font(34)
            nwid = d.textlength(nm, font=nf) + 36
            d.rounded_rectangle([60, y - 58, 60 + nwid, y - 14], radius=16, fill=(255, 214, 10, 240))
            d.text((78, y - 54), nm, font=nf, fill=(15, 15, 20, 255))
            for ln in lines:
                tw = d.textlength(ln, font=fnt)
                x = (W - tw) / 2
                for ox, oy in ((-3, 0), (3, 0), (0, -3), (0, 3), (-2, -2), (2, 2), (-2, 2), (2, -2)):
                    d.text((x + ox, y + oy), ln, font=fnt, fill=(0, 0, 0, 235))
                d.text((x, y), ln, font=fnt, fill=(255, 255, 255, 255))
                y += 62
            break
    # ---- teks akhir PART 2? (frame 2520..2700)
    if f >= 2520:
        a = min(1.0, (f - 2520) / 20.0)
        big = font(120)
        txt = "PART 2?"
        tw = d.textlength(txt, font=big)
        y = 420
        d.text(((W - tw) / 2 + 6, y + 6), txt, font=big, fill=(0, 0, 0, int(230 * a)))
        d.text(((W - tw) / 2, y), txt, font=big, fill=(255, 214, 10, int(255 * a)))
        s2 = font(42)
        t2 = "Komen 'LANJUT'"
        tw2 = d.textlength(t2, font=s2)
        d.text(((W - tw2) / 2, y + 150), t2, font=s2, fill=(255, 255, 255, int(240 * a)))
    # ---- watermark episode kecil
    wm = font(26)
    d.text((30, H - 46), "HANTU SEKOLAH JAM 12 MALAM", font=wm, fill=(200, 200, 220, 120))
    return img


# ------------------------------------------------------------------ RENDER SATU FRAME
def render_frame(f):
    cam, tgt, lens, _x, _y = cam_pos_at(f)
    img = Image.new("RGB", (W, H), (7, 10, 26))
    img = draw_scene(img, f, cam, tgt, lens, None)
    img = draw_overlays(img, f)
    return img


def main():
    OUT_DIR.mkdir(exist_ok=True)
    BUILD.mkdir(exist_ok=True)
    tl = build_timeline()
    print("[timeline] march selesai:", 1035, "| SHADOW selesai:", tl["f_sh"], "| BIBI lari selesai:", tl["fb"], "| SHADOW pergi:", tl["fe"])

    if "--test" in sys.argv:
        for fr in (30, 300, 1035, 1545, 1845, 2620):
            im = render_frame(fr)
            p = OUT_DIR / ("hantu_check_%04d.png" % fr)
            im.save(p)
            print("  [uji] ->", p.name)
        return

    # ---- audio (opsional): generate dulu lewat generate_audio_hantu.py kalau ada
    wav = BUILD / "hantu_audio.wav"
    mp4 = OUT_DIR / "hantu-sekolah-jam-12-malam.mp4"
    png_dir = BUILD / "hantu_frames"
    png_dir.mkdir(parents=True, exist_ok=True)

    ff = "ffmpeg"
    try:
        import imageio_ffmpeg
        ff = imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        pass
    if not os.path.exists(ff) and not any(os.access(os.path.join(p, "ffmpeg"), os.X_OK) for p in os.environ.get("PATH", "").split(os.pathsep)):
        raise SystemExit("ffmpeg tidak ditemukan — pip install imageio-ffmpeg")
    cmd = [ff, "-y", "-hide_banner", "-loglevel", "error",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-"]
    if wav.exists():
        cmd += ["-i", str(wav)]
    cmd += ["-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p"]
    if wav.exists():
        cmd += ["-c:a", "aac", "-b:a", "128k", "-shortest"]
    cmd += ["-movflags", "+faststart", str(mp4)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(1, END + 1):
        im = render_frame(f)
        proc.stdin.write(im.tobytes())
        if f % 150 == 0:
            print("  render frame %4d / %d" % (f, END), flush=True)
    proc.stdin.close()
    proc.wait()
    print("[SELESAI]", mp4, "%.1f MB" % (mp4.stat().st_size / 1e6) if mp4.exists() else "GAGAL")


if __name__ == "__main__":
    main()
