#!/usr/bin/env python3
"""Build custom avatars (leo, mira, kevin, penjaga) into assets/avatars_classic/.

Clone a base avatar, repaint its body.png atlas by mapping pixels through the
mesh triangles (world-Y bands per part: sleeves / pants / skin / shoes), swap in
donor accessories, and add procedural accessories (headphones, cross, chains).
Run from the engine root:  python town4/make_avatars.py
"""
import copy
import json
import math
import os
import shutil
import sys

import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = os.path.join(ROOT, "bounce", "clips")  # unused, keeps linters quiet
ENG = "/tmp/town3js"
SRC = os.path.join(ENG, "assets", "avatars_classic")
DST = SRC


def load_avatar(name):
    with open(os.path.join(SRC, name, "avatar.json")) as f:
        return json.load(f)


def skin_sample(img, data):
    """Skin colour = the avatar's head colour (sRGB) from avatar.json."""
    col = data["parts"].get("Head", {}).get("color")
    if col:
        return np.array(col, dtype=float) * 255.0
    """Median skin colour from the arm 'hand' cap triangles (worldY < -0.8)."""
    part = data["parts"]["Left Arm"]
    px = []
    W, H = img.shape[1], img.shape[0]
    for tri in part["faces"]:
        ys = [part["verts"][i][1] for i in tri]
        if min(ys) > -0.7:
            continue
        for i in tri:
            u, v = part["uvs"][i]
            x, y = int(u * (W - 1)), int(v * (H - 1))  # Roblox v measured from image top
            px.append(img[y, x])
    if not px:
        return np.array([240, 205, 170], dtype=float)
    return np.median(np.array(px), axis=0)


def paint_bands(img, data, spec):
    """spec: part -> list of (y_lo, y_hi, hexcolor) bands by Roblox world-Y of the part verts.
    Pixels inside each triangle get the band colour of their barycentric world-Y, shaded by
    the original luminance so folds survive."""
    H, W = img.shape[:2]
    out = img.astype(float).copy()
    skin = skin_sample(img, data)
    for pname, bands in spec.items():
        part = data["parts"][pname]
        verts = np.array(part["verts"], dtype=float)
        uvs = np.array(part["uvs"], dtype=float)
        for tri in part["faces"]:
            (u0, v0), (u1, v1), (u2, v2) = [uvs[i] for i in tri]
            xs = [u0 * (W - 1), u1 * (W - 1), u2 * (W - 1)]
            ys = [v0 * (H - 1), v1 * (H - 1), v2 * (H - 1)]  # Roblox v from image top
            x0, x1 = max(0, int(min(xs))), min(W - 1, int(max(xs)) + 1)
            y0, y1 = max(0, int(min(ys))), min(H - 1, int(max(ys)) + 1)
            if x1 <= x0 or y1 <= y0:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
            (ax, ay), (bx, by), (cx, cy) = (xs[0], ys[0]), (xs[1], ys[1]), (xs[2], ys[2])
            d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
            if abs(d) < 1e-9:
                continue
            w0 = ((by - cy) * (gx - cx) + (cx - bx) * (gy - cy)) / d
            w1 = ((cy - ay) * (gx - cx) + (ax - cx) * (gy - cy)) / d
            w2 = 1 - w0 - w1
            inside = (w0 >= -0.01) & (w1 >= -0.01) & (w2 >= -0.01)
            if not inside.any():
                continue
            wy = verts[[tri[0], tri[1], tri[2]], 1]
            world_y = w0 * wy[0] + w1 * wy[1] + w2 * wy[2]
            region = out[y0:y1 + 1, x0:x1 + 1]
            lum = region[:, :, :3].mean(axis=2) / 255.0
            shade = np.clip(0.55 + 0.55 * lum, 0.35, 1.12)
            for band in bands:
                lo, hi, col = band[:3]
                flat = len(band) > 3 and band[3]
                if col == "SKIN":
                    target = skin / 255.0
                elif col == "KEEP":
                    continue
                else:
                    target = np.array([int(col[i:i + 2], 16) / 255.0 for i in (0, 2, 4)])
                m = inside & (world_y >= lo) & (world_y < hi)
                if m.any():
                    sh = np.ones_like(shade) if flat else shade
                    region[m] = (target[None, :] * sh[m][:, None] * 255.0)
            out[y0:y1 + 1, x0:x1 + 1] = region
    return np.clip(out, 0, 255).astype(np.uint8)


def star_poly(cx, cy, r, rot=0.0):
    pts = []
    for i in range(10):
        a = rot + i * math.pi / 5 - math.pi / 2
        rr = r if i % 2 == 0 else r * 0.45
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return pts


def draw_chest_stars(img_path, data, color=(255, 255, 255)):
    im = Image.open(img_path).convert("RGB")
    W, H = im.size
    part = data["parts"]["Torso"]
    verts = np.array(part["verts"]); uvs = np.array(part["uvs"])
    # front-facing tris: normal z < -0.8 (Roblox forward is -z)
    found = []
    for tri in part["faces"]:
        a, b, c = [verts[i] for i in tri]
        n = np.cross(b - a, c - a)
        nn = np.linalg.norm(n)
        if nn > 0 and n[2] / nn < -0.8:
            us = [uvs[i][0] for i in tri]; vs = [uvs[i][1] for i in tri]
            found.append((min(us) * W, max(us) * W, min(vs) * H, max(vs) * H))
    if not found:
        return
    x0 = min(f[0] for f in found); x1 = max(f[1] for f in found)
    y0 = min(f[2] for f in found); y1 = max(f[3] for f in found)
    d = ImageDraw.Draw(im, "RGBA")
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 - (y1 - y0) * 0.08
    r = (x1 - x0) * 0.30
    d.polygon(star_poly(cx, cy, r, rot=0.12), fill=color + (255,))
    im.save(img_path)


# ---------------------------------------------------------------- procedural accessory geometry
def _rot(v, rx, ry, rz):
    x, y, z = v
    cx, sx = math.cos(rx), math.sin(rx)
    y, z = y * cx - z * sx, y * sx + z * cx
    cy, sy = math.cos(ry), math.sin(ry)
    x, z = x * cy + z * sy, -x * sy + z * cy
    cz, sz = math.cos(rz), math.sin(rz)
    x, y = x * cz - y * sz, x * sz + y * cz
    return [x, y, z]


def append_box(acc, c, s, rot=(0, 0, 0)):
    """Append a box (center c, size s, euler rot radians XYZ intrinsic-ish) to accessory lists."""
    hx, hy, hz = s[0] / 2, s[1] / 2, s[2] / 2
    corners = [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
               (-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)]
    faces_def = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    normals_def = [(0, 0, -1), (0, 0, 1), (0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0)]
    uv_def = [(0, 0), (1, 0), (1, 1), (0, 1)]
    base = len(acc["verts"])
    for px, py, pz in corners:
        p = _rot([px, py, pz], *rot)
        acc["verts"].append([c[0] + p[0], c[1] + p[1], c[2] + p[2]])
    for (fx, fy, fz) in normals_def:
        n = _rot([fx, fy, fz], *rot)
        acc["normals"].append(n)
    # verts duplicated per face for correct normals/uvs: simpler to emit 24 verts
    acc["verts"] = acc["verts"][:base]
    acc["normals"] = acc["normals"][:base]
    for fi, f in enumerate(faces_def):
        ni = len(acc["normals"])
        acc["normals"].append(list(_rot(normals_def[fi], *rot)))
        vi = []
        for k, ci in enumerate(f):
            p = _rot(list(corners[ci]), *rot)
            acc["verts"].append([c[0] + p[0], c[1] + p[1], c[2] + p[2]])
            u, v = uv_def[k]
            acc["uvs"].append([u, v])
            acc["normals"].append(list(_rot(normals_def[fi], *rot)))
            vi.append(len(acc["verts"]) - 1)
        acc["faces"].append([vi[0], vi[1], vi[2]])
        acc["faces"].append([vi[0], vi[2], vi[3]])
    return acc


def new_acc(name, part, texture, tint, aid):
    return {"id": aid, "name": name, "part": part, "texture": texture, "tint": tint,
            "verts": [], "normals": [], "uvs": [], "faces": []}


def headphones_acc():
    acc = new_acc("Star Headphones", "Head", "acc_starphones.png", [1, 1, 1], 424242001)
    for sx in (-1, 1):
        append_box(acc, (sx * 0.82, 0.02, 0.0), (0.26, 0.66, 0.66))
    R = 0.90
    for i in range(9):
        a = math.radians(180 - i * 22.5)
        x, y = math.cos(a) * R, 0.14 + math.sin(a) * R * 0.95
        append_box(acc, (x, y, 0), (0.36, 0.16, 0.28), rot=(0, 0, a - math.pi / 2))
    return acc


def shades_acc():
    acc = new_acc("Black Shades", "Head", None, [0.05, 0.05, 0.07], 424242004)
    for sx in (-1, 1):
        append_box(acc, (sx * 0.29, 0.03, -0.62), (0.48, 0.36, 0.10))
        append_box(acc, (sx * 0.57, 0.10, -0.28), (0.07, 0.09, 0.62), rot=(0, math.radians(sx * 8), 0))
    append_box(acc, (0, 0.09, -0.62), (0.18, 0.09, 0.09))
    return acc


def cross_acc():
    acc = new_acc("Silver Cross", "Torso", None, [0.82, 0.85, 0.92], 424242002)
    # chain V: two thin boxes from neck to pendant
    append_box(acc, (-0.16, 0.78, -0.53), (0.045, 0.5, 0.045), rot=(0, 0, math.radians(38)))
    append_box(acc, (0.16, 0.78, -0.53), (0.045, 0.5, 0.045), rot=(0, 0, math.radians(-38)))
    # cross pendant
    append_box(acc, (0, 0.42, -0.58), (0.09, 0.38, 0.05))
    append_box(acc, (0, 0.48, -0.58), (0.26, 0.09, 0.05))
    return acc


def chain_acc(tint, aid, pendant=True):
    acc = new_acc("Gold Chain", "Torso", None, tint, aid)
    cx, cy, cz, R = 0.0, 0.88, -0.30, 0.34
    for i in range(12):
        a = i * math.pi / 6
        x = cx + math.cos(a) * R
        y = cy + math.sin(a) * R * 0.62 - 0.10
        z = cz - abs(math.sin(a)) * 0.20 - (0.10 if math.sin(a) < 0 else 0.16)
        append_box(acc, (x, y, z), (0.1, 0.07, 0.07))
    if pendant:
        append_box(acc, (0, 0.52, -0.56), (0.16, 0.2, 0.06))
    return acc


def starphones_texture(path):
    S = 256
    im = Image.new("RGB", (S, S), (52, 55, 66))
    d = ImageDraw.Draw(im)
    d.ellipse([-30, -30, S + 30, S + 30], outline=(70, 72, 84), width=6)
    d.polygon(star_poly(S / 2, S / 2, 78, rot=0.1), fill=(245, 245, 245))
    d.polygon(star_poly(S / 2, S / 2, 62, rot=0.1), fill=(255, 255, 255))
    for (x, y, r) in [(40, 44, 13), (216, 60, 10), (52, 210, 9), (204, 200, 12)]:
        d.polygon(star_poly(x, y, r), fill=(200, 200, 210))
    im.save(path)


def whiten_texture(path):
    im = Image.open(path).convert("RGB")
    a = np.array(im).astype(float)
    lum = a.mean(axis=2, keepdims=True) / 255.0
    out = np.clip((0.74 + 0.34 * lum) * 255 * np.array([1.0, 0.995, 0.98]), 0, 255).astype(np.uint8)
    Image.fromarray(out).save(path)


def donor_acc(donor, aid):
    d = load_avatar(donor)
    for a in d["accessories"]:
        if a["id"] == aid:
            return copy.deepcopy(a)
    raise KeyError(f"{donor} has no accessory {aid}")



def shrink_acc(acc, scale, center=(0, 0, 0)):
    for v in acc["verts"]:
        for i in range(3):
            v[i] = center[i] + (v[i] - center[i]) * scale[i]


def build(name, base, spec, keep_accs, add_accs, chest_star=False, acc_repaints=None, acc_transforms=None):
    src_dir = os.path.join(SRC, base)
    dst_dir = os.path.join(DST, name)
    if os.path.abspath(dst_dir) != os.path.abspath(src_dir):
        if os.path.exists(dst_dir):
            shutil.rmtree(dst_dir)
        shutil.copytree(src_dir, dst_dir)
    data = load_avatar(name)
    data["name"] = name
    # body repaint
    img = np.array(Image.open(os.path.join(dst_dir, "body.png")).convert("RGB"))
    img2 = paint_bands(img, data, spec)
    Image.fromarray(img2).save(os.path.join(dst_dir, "body.png"))
    if chest_star:
        draw_chest_stars(os.path.join(dst_dir, "body.png"), data)
    # accessories
    data["accessories"] = [a for a in data["accessories"] if a["id"] in keep_accs]
    for a in add_accs:
        if isinstance(a, tuple):  # (donor, id)
            acc = donor_acc(a[0], a[1])
            if acc.get("texture"):
                shutil.copy(os.path.join(SRC, a[0], acc["texture"]), os.path.join(dst_dir, acc["texture"]))
            data["accessories"].append(acc)
        else:
            data["accessories"].append(a)
    if acc_repaints:
        for aid, fn in acc_repaints.items():
            for a in data["accessories"]:
                if a["id"] == aid and a.get("texture"):
                    fn(os.path.join(dst_dir, a["texture"]))
    if acc_transforms:
        for aid, fn in acc_transforms.items():
            for a in data["accessories"]:
                if a["id"] == aid:
                    fn(a)
    with open(os.path.join(dst_dir, "avatar.json"), "w") as f:
        json.dump(data, f)
    print("built", name, "accs:", [(a["id"], a["name"]) for a in data["accessories"]])


ARM = lambda sleeve, skin_below=-9: [(skin_below, 99, sleeve)]  # placeholder replaced below
def arm_spec(top_color, split_y):
    return [(split_y, 99, top_color), (-99, split_y, "SKIN")]


def main():
    ALL = 99
    # ---- LEO: base remy (orange shirt + his hair), repaint brighter orange tee,
    #      white shorts + skin legs + white shoes; skye glasses; star headphones; silver cross.
    build(
        "leo", "remy",
        spec={
            "Torso": [(-99, 99, "f07818")],
            "Left Arm": arm_spec("f07818", 0.25),
            "Right Arm": arm_spec("f07818", 0.25),
            "Left Leg": [(0.2, 99, "f5f2ea"), (-0.72, 0.2, "SKIN"), (-99, -0.72, "f5f2ea")],
            "Right Leg": [(0.2, 99, "f5f2ea"), (-0.72, 0.2, "SKIN"), (-99, -0.72, "f5f2ea")],
        },
        keep_accs=[139952763739095],
        add_accs=[shades_acc(), headphones_acc(), cross_acc()],
        chest_star=True,
        acc_transforms={139952763739095: lambda a: shrink_acc(a, (0.84, 0.88, 0.84), (0, 0.08, 0))},
    )
    starphones_texture(os.path.join(DST, "leo", "acc_starphones.png"))
    # ---- MIRA: base zoe, pink hoodie (long sleeves), blue skirt, nora ponytail hair.
    build(
        "mira", "zoe",
        spec={
            "Torso": [(-99, 99, "f06292")],
            "Left Arm": arm_spec("f06292", -0.75),
            "Right Arm": arm_spec("f06292", -0.75),
            "Left Leg": [(0.18, 99, "2f6fd0"), (-0.78, 0.18, "SKIN"), (-99, -0.78, "f7f7f7")],
            "Right Leg": [(0.18, 99, "2f6fd0"), (-0.78, 0.18, "SKIN"), (-99, -0.78, "f7f7f7")],
        },
        keep_accs=[],
        add_accs=[("nora", 10154313766)],
    )
    # ---- KEVIN: base jax (blond hair + black pants), black jacket repaint, gold chain.
    build(
        "kevin", "jax",
        spec={
            "Torso": [(-99, 99, "23242c")],
            "Left Arm": arm_spec("23242c", -0.75),
            "Right Arm": arm_spec("23242c", -0.75),
            "Left Leg": [(-99, 99, "1d1e24")],
            "Right Leg": [(-99, 99, "1d1e24")],
        },
        keep_accs=[14603381296],
        add_accs=[chain_acc([1.0, 0.76, 0.22], 424242003)],
    )
    # ---- PENJAGA KOTA: base gary, white robe, jesus hair+beard whitened.
    build(
        "penjaga", "gary",
        spec={
            "Torso": [(-99, 99, "ffffff", True)],
            "Left Arm": [(lo, hi, c, True) for lo, hi, c in arm_spec("f6f2e7", -0.8)],
            "Right Arm": [(lo, hi, c, True) for lo, hi, c in arm_spec("f6f2e7", -0.8)],
            "Left Leg": [(-0.8, 99, "ffffff", True), (-99, -0.8, "ece5d3", True)],
            "Right Leg": [(-0.8, 99, "ffffff", True), (-99, -0.8, "ece5d3", True)],
        },
        keep_accs=[74671705389941],
        add_accs=[],
        acc_repaints={74671705389941: whiten_texture},
    )


if __name__ == "__main__":
    main()
