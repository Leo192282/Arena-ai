#!/usr/bin/env python3
"""hantu_overlay.py — tempel teks overlay (hook, subtitle dialog, PART 2?, watermark)
ke frame 3D hasil Blender (PNG 1080x1920) supaya identik dengan versi 2D.

Pakai:
  python3 hantu_overlay.py --in build/hantu/frames --out build/hantu/frames_txt
  python3 hantu_overlay.py --in build/hantu/checks --out build/hantu/checks_txt
  # satu file:  python3 hantu_overlay.py --single build/hantu/checks/check_0300.png --frame 300
Frame dibaca dari nama file: check_0300.png / frame_0300.png (4 digit, mulai 1).
Memakai Pillow (apt python3-pil) — bukan Blender, jadi teks tetap tajam.
"""
import argparse
import os
import re
import sys

from PIL import Image, ImageDraw, ImageFont

try:
    from hantu.anim import DIALOG
except Exception:  # dijalankan dari folder lain
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from hantu.anim import DIALOG

W, H = 1080, 1920
NAMES = {"RAKA": "Raka", "LUNA": "Luna", "KAEL": "Kael", "MIKA": "Mika", "ZANE": "Zane",
         "SHADOW": "Penjaga", "NANA": "Nana", "DIMAS": "Dimas", "NOEL": "Noel", "BIBI": "Bibi"}
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
_FONT_CACHE = {}


def font(size, bold=True):
    key = (size, bold)
    if key not in _FONT_CACHE:
        path = FONT_BOLD if bold else FONT_REG
        try:
            _FONT_CACHE[key] = ImageFont.truetype(path, size)
        except Exception:
            _FONT_CACHE[key] = ImageFont.load_default()
    return _FONT_CACHE[key]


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
    """Gambar hook (f<=150), subtitle dialog, PART 2? (f>=2520), watermark.
    Digambar di kanvas 1080x1920 lalu diperkecil bila perlu (untuk frame uji 360x640)."""
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    # ---- HOOK 0:00-0:05 (frame 1..150)
    if f <= 150:
        alpha = 1.0 if f < 135 else max(0.0, 1.0 - (f - 135) / 15.0)
        big = font(84)
        y = 300
        for ln in ("JANGAN MASUK", "SEKOLAH JAM", "12 MALAM"):
            tw = d.textlength(ln, font=big)
            d.text(((W - tw) / 2 + 4, y + 4), ln, font=big, fill=(0, 0, 0, int(230 * alpha)))
            d.text(((W - tw) / 2, y), ln, font=big, fill=(255, 214, 10, int(255 * alpha)))
            y += 100
        s2 = font(38)
        t2 = "PUKUL 00:00"
        tw = d.textlength(t2, font=s2)
        d.text(((W - tw) / 2, y + 4), t2, font=s2, fill=(230, 230, 240, int(220 * alpha)))
    # ---- SUBTITLE dialog
    for (a, b, who, txt, _shot) in DIALOG:
        if a <= f <= b:
            fnt = font(52)
            lines = wrap_text(d, txt, fnt, W - 110)
            total_h = len(lines) * 62
            y = H - 250 - total_h
            nm = NAMES.get(who, who)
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
    d.text((30, H - 46), "HANTU SEKOLAH JAM 12 MALAM", font=font(26), fill=(200, 200, 220, 120))
    if img.size != (W, H):
        layer = layer.resize(img.size, Image.LANCZOS)
    out = img.convert("RGBA")
    out.alpha_composite(layer)
    return out.convert("RGB")


def frame_of(path):
    m = re.search(r"(\d{4,})\.png$", os.path.basename(path))
    return int(m.group(1)) if m else None


def apply_file(src, dst, f):
    im = Image.open(src).convert("RGB")
    im = draw_overlays(im, f)
    im.save(dst, optimize=False)
    return dst


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="src", help="folder PNG masukan")
    ap.add_argument("--out", dest="dst", help="folder PNG keluaran")
    ap.add_argument("--single", help="satu berkas PNG")
    ap.add_argument("--frame", type=int, help="nomor frame untuk --single")
    ap.add_argument("--skip-existing", action="store_true")
    a = ap.parse_args()
    if a.single:
        f = a.frame if a.frame is not None else frame_of(a.single)
        out = a.dst or a.single
        apply_file(a.single, out, f)
        print("[overlay] %s -> %s (frame %d)" % (a.single, out, f))
        return
    if not a.src or not a.dst:
        ap.error("butuh --in dan --out (atau --single)")
    os.makedirs(a.dst, exist_ok=True)
    files = sorted(f for f in os.listdir(a.src) if f.lower().endswith(".png"))
    n = 0
    for name in files:
        f = frame_of(name)
        if f is None:
            continue
        dst = os.path.join(a.dst, name)
        if a.skip_existing and os.path.exists(dst):
            continue
        apply_file(os.path.join(a.src, name), dst, f)
        n += 1
    print("[overlay] %d frame diproses -> %s" % (n, a.dst))


if __name__ == "__main__":
    main()
