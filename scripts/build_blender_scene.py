#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_blender_scene.py — "Obby Tersusah Demi 1 Hal"

Script Blender (bpy) yang membangun seluruh dunia + karakter R15 gaya Roblox +
animasi 7 adegan (sinkron dengan build/timeline.json) + kamera + pencahayaan,
lalu menyimpan build/budi_obby.blend dan (opsional) merender 3 frame uji PNG.

Kompatibel: Blender 3.6 LTS  dan  Blender 4.0 – 4.3+  (bpy 4.2 juga jalan via `import bpy`)

Jalankan:
    blender --background --python scripts/build_blender_scene.py
    # atau (modul bpy untuk python):
    python3 scripts/build_blender_scene.py
    # tanpa render frame uji:
    ... -- --no-checks
"""

from __future__ import annotations

import json
import math
import os
import re
import sys
from pathlib import Path

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

# --------------------------------------------------------------------------------------
# KONFIGURASI & PATH
# --------------------------------------------------------------------------------------
ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "build"
OUT = ROOT / "out"
BUILD.mkdir(parents=True, exist_ok=True)
OUT.mkdir(parents=True, exist_ok=True)

FPS = 30
RES_X, RES_Y = 1080, 1920

ARGV = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
DO_CHECKS = "--no-checks" not in ARGV

R = math.radians


# --------------------------------------------------------------------------------------
# TIMELINE
# --------------------------------------------------------------------------------------
def load_timeline():
    p = BUILD / "timeline.json"
    if p.exists():
        try:
            return json.loads(p.read_text(encoding="utf-8"))
        except Exception as e:
            print("[warn] timeline.json gagal dibaca:", e)
    # fallback: 7 adegan @9 dtk supaya script tetap jalan tanpa generate_audio
    print("[warn] timeline.json tidak ditemukan -> pakai timing fallback")
    scenes = []
    cur = 0
    names = ["obby_reveal", "slippery_block", "giant_hammers", "thin_bridge",
             "golden_chest", "remote_twist", "admin_riko"]
    for i, nm in enumerate(names, start=1):
        d = 9.0
        scenes.append(dict(
            id=i, name=nm, startFrame=cur, endFrame=cur + int(d * FPS),
            durationInFrames=int(d * FPS), startSeconds=cur / FPS, durationSeconds=d,
            segments=[], beats={},
        ))
        cur += int(d * FPS)
    return dict(fps=FPS, totalFrames=cur, totalSeconds=cur / FPS, scenes=scenes, segments=[])


TL = load_timeline()
SC = {s["id"]: s for s in TL["scenes"]}
TOTAL_FRAMES = int(TL["totalFrames"])
FPS = int(TL.get("fps", FPS))


def beat(scene_id, name, default_frac=0.5):
    s = SC[scene_id]
    b = s.get("beats") or {}
    if name in b:
        return int(b[name])
    return int(s["startFrame"] + default_frac * s["durationInFrames"])


def seg_time(scene_id, seg_i, frac=0.0, default_frac=0.5):
    """frame absolut di dalam segmen ke-seg_i adegan"""
    s = SC[scene_id]
    segs = s.get("segments") or []
    if seg_i < len(segs):
        t = segs[seg_i]["start"] + frac * (segs[seg_i]["end"] - segs[seg_i]["start"])
        return int(round(t * FPS))
    return beat(scene_id, "none", default_frac)


# --------------------------------------------------------------------------------------
# COLLECTIONS
# --------------------------------------------------------------------------------------
def new_collection(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    return c


def link(ob, col):
    for c in list(ob.users_collection):
        c.objects.unlink(ob)
    col.objects.link(ob)
    return ob


# --------------------------------------------------------------------------------------
# RESET SCENE
# --------------------------------------------------------------------------------------
def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.name = "BudiObby"
    sc.unit_settings.system = "METRIC"
    sc.render.fps = FPS
    sc.render.fps_base = 1.0
    sc.frame_start = 0
    sc.frame_end = TOTAL_FRAMES
    sc.frame_current = 0
    return sc


# --------------------------------------------------------------------------------------
# MATERIAL HELPERS (kompatibel 3.6 + 4.x)
# --------------------------------------------------------------------------------------
def set_bsdf(bsdf, names, value):
    """Set socket Principled BSDF dengan beberapa kemungkinan nama (3.6 vs 4.x)."""
    for n in names:
        if n in bsdf.inputs:
            try:
                bsdf.inputs[n].default_value = value
                return True
            except Exception:
                pass
    return False


def get_bsdf(mat):
    nt = mat.node_tree
    for n in nt.nodes:
        if n.type == "BSDF_PRINCIPLED":
            return n
    n = nt.nodes.new("ShaderNodeBsdfPrincipled")
    out = next((x for x in nt.nodes if x.type == "OUTPUT_MATERIAL"), None)
    if out:
        nt.links.new(n.outputs[0], out.inputs[0])
    return n


def make_mat(name, color, rough=0.32, metal=0.0, coat=0.35, spec=0.55,
             emission=None, emission_strength=0.0, alpha=1.0):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = get_bsdf(m)
    col4 = (color[0], color[1], color[2], 1.0)
    set_bsdf(b, ["Base Color"], col4)
    set_bsdf(b, ["Roughness"], rough)
    set_bsdf(b, ["Metallic"], metal)
    set_bsdf(b, ["Specular IOR Level", "Specular"], spec)
    set_bsdf(b, ["Coat Weight", "Clearcoat"], coat)
    set_bsdf(b, ["Coat Roughness", "Clearcoat Roughness"], 0.06)
    if emission is not None:
        set_bsdf(b, ["Emission Color", "Emission"], (emission[0], emission[1], emission[2], 1.0))
        set_bsdf(b, ["Emission Strength"], emission_strength)
    if alpha < 1.0:
        set_bsdf(b, ["Alpha"], alpha)
        try:
            m.blend_method = "BLEND"
        except Exception:
            pass
    m.diffuse_color = (color[0], color[1], color[2], alpha)
    m.roughness = rough
    m.metallic = metal
    return m


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))


def srgb_to_linear(c):
    return tuple((v / 12.92) if v <= 0.04045 else (((v + 0.055) / 1.055) ** 2.4) for v in c)


def hex_lin(h):
    return srgb_to_linear(hex_rgb(h))


# --------------------------------------------------------------------------------------
# MESH BUILDERS (tanpa bpy.ops -> stabil di background)
# --------------------------------------------------------------------------------------
def _box_verts_faces(sx, sy, sz):
    x, y, z = sx / 2.0, sy / 2.0, sz / 2.0
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z),
         (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def _cyl_verts_faces(radius, depth, segments=32, axis="Z", cap=True, radius2=None):
    r2 = radius if radius2 is None else radius2
    h = depth / 2.0
    verts = []
    for i in range(segments):
        a = 2 * math.pi * i / segments
        verts.append((math.cos(a) * radius, math.sin(a) * radius, -h))
    for i in range(segments):
        a = 2 * math.pi * i / segments
        verts.append((math.cos(a) * r2, math.sin(a) * r2, h))
    faces = []
    for i in range(segments):
        j = (i + 1) % segments
        faces.append((i, j, segments + j, segments + i))
    if cap:
        faces.append(tuple(reversed(range(segments))))
        faces.append(tuple(range(segments, 2 * segments)))
    if axis == "Y":
        verts = [(x, z, -y) for (x, y, z) in verts]
        faces = [tuple(reversed(f)) for f in faces]
    elif axis == "X":
        verts = [(z, y, -x) for (x, y, z) in verts]
        faces = [tuple(reversed(f)) for f in faces]
    return verts, faces


def _sphere_verts_faces(radius, rings=16, segs=24, scale=(1, 1, 1)):
    verts = []
    for r in range(rings + 1):
        phi = math.pi * r / rings
        for s in range(segs):
            th = 2 * math.pi * s / segs
            x = math.sin(phi) * math.cos(th) * radius * scale[0]
            y = math.sin(phi) * math.sin(th) * radius * scale[1]
            z = math.cos(phi) * radius * scale[2]
            verts.append((x, y, z))
    faces = []
    for r in range(rings):
        for s in range(segs):
            a = r * segs + s
            b_ = r * segs + (s + 1) % segs
            c = (r + 1) * segs + (s + 1) % segs
            d = (r + 1) * segs + s
            faces.append((a, b_, c, d))
    return verts, faces


def _ribbon_arc_verts_faces(radius, thickness, deg0, deg1, depth, steps=20):
    """Pita melengkung di bidang XZ (untuk mulut senyum)."""
    inner, outer = radius - thickness / 2.0, radius + thickness / 2.0
    half = depth / 2.0
    verts, faces = [], []
    for i in range(steps + 1):
        a = R(deg0 + (deg1 - deg0) * i / steps)
        cx, cz = math.cos(a), math.sin(a)
        for (rr, yy) in ((outer, -half), (outer, half), (inner, half), (inner, -half)):
            verts.append((cx * rr, yy, cz * rr))
    for i in range(steps):
        b0 = i * 4
        b1 = (i + 1) * 4
        for k in range(4):
            k2 = (k + 1) % 4
            faces.append((b0 + k, b1 + k, b1 + k2, b0 + k2))
    faces.append((0, 1, 2, 3))
    n = steps * 4
    faces.append((n + 3, n + 2, n + 1, n))
    return verts, faces


def mesh_from(name, verts, faces, mat=None, col=None, parent=None, loc=(0, 0, 0),
              rot=(0, 0, 0), smooth=True, scale=(1, 1, 1)):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    # normals rapi
    try:
        me.validate()
    except Exception:
        pass
    ob = bpy.data.objects.new(name, me)
    (col or bpy.context.scene.collection).objects.link(ob)
    if mat is not None:
        me.materials.append(mat)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    if parent is not None:
        ob.parent = parent
    ob.location = Vector(loc)
    ob.rotation_euler = Euler(rot, "XYZ")
    ob.scale = Vector(scale)
    return ob


def add_bevel(ob, width=0.045, segments=3, angle_deg=45.0):
    if ob.type != "MESH":
        return None
    md = ob.modifiers.new("Bevel", "BEVEL")
    md.width = width
    md.segments = segments
    md.limit_method = "ANGLE"
    md.angle_limit = R(angle_deg)
    try:
        md.harden_normals = False
    except Exception:
        pass
    # Weighted Normal -> permukaan datar tetap crisp walau smooth shading (3.6 & 4.x)
    try:
        wn = ob.modifiers.new("WeightedNormal", "WEIGHTED_NORMAL")
        wn.keep_sharp = True
        wn.weight = 50
    except Exception:
        pass
    return md


def box(name, size, loc=(0, 0, 0), mat=None, bevel=0.045, segs=3, parent=None,
        col=None, rot=(0, 0, 0), smooth=True, angle_deg=45.0):
    v, f = _box_verts_faces(*size)
    ob = mesh_from(name, v, f, mat=mat, col=col, parent=parent, loc=loc, rot=rot, smooth=smooth)
    if bevel and bevel > 0:
        add_bevel(ob, min(bevel, min(size) * 0.45), segs, angle_deg)
    return ob


def cyl(name, radius, depth, loc=(0, 0, 0), mat=None, segs=32, axis="Z", bevel=None,
        bevel_segs=3, parent=None, col=None, rot=(0, 0, 0), smooth=True, scale=(1, 1, 1), radius2=None):
    v, f = _cyl_verts_faces(radius, depth, segs, axis, radius2=radius2)
    ob = mesh_from(name, v, f, mat=mat, col=col, parent=parent, loc=loc, rot=rot, smooth=smooth, scale=scale)
    if bevel:
        add_bevel(ob, bevel, bevel_segs, 50.0)
    return ob


def sphere(name, radius, loc=(0, 0, 0), mat=None, parent=None, col=None,
           scale=(1, 1, 1), rot=(0, 0, 0), rings=16, segs=24):
    v, f = _sphere_verts_faces(radius, rings, segs, scale)
    return mesh_from(name, v, f, mat=mat, col=col, parent=parent, loc=loc, rot=rot, smooth=True)


def empty(name, loc=(0, 0, 0), parent=None, col=None, rot=(0, 0, 0), size=0.14):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = size
    e.empty_display_type = "PLAIN_AXES"
    (col or bpy.context.scene.collection).objects.link(e)
    if parent is not None:
        e.parent = parent
    e.location = Vector(loc)
    e.rotation_euler = Euler(rot, "XYZ")
    return e


# --------------------------------------------------------------------------------------
# KEYFRAME HELPERS
# --------------------------------------------------------------------------------------
_PART_RE = re.compile(r"^([A-Za-z_][A-Za-z0-9_]*)((\[[^\]]+\])*)$")


def _walk(idblock, path, create_ok=False):
    cur = idblock
    parts = path.split(".")
    for i, part in enumerate(parts):
        is_last = i == len(parts) - 1
        m = _PART_RE.match(part)
        if not m:
            raise ValueError("path tidak dikenali: %s" % path)
        name, idxs = m.group(1), m.group(2)
        if is_last:
            return cur, name, idxs
        cur = getattr(cur, name)
        for idx in re.findall(r"\[([^\]]+)\]", idxs):
            key = idx.strip().strip("\"'")
            cur = cur[int(key)] if key.lstrip("-").isdigit() else cur[key]
    raise ValueError(path)


def _assign(idblock, path, value):
    parent, name, idxs = _walk(idblock, path)
    if not idxs:
        setattr(parent, name, value)
        return
    cur = getattr(parent, name)
    keys = [k.strip().strip("\"'") for k in re.findall(r"\[([^\]]+)\]", idxs)]
    for k in keys[:-1]:
        cur = cur[int(k)] if k.lstrip("-").isdigit() else cur[k]
    k = keys[-1]
    if k.lstrip("-").isdigit():
        cur[int(k)] = value
    else:
        cur[k] = value


def _fcurves_of(idblock):
    ad = getattr(idblock, "animation_data", None)
    if not ad or not ad.action:
        return []
    act = ad.action
    try:
        return list(act.fcurves)
    except Exception:
        pass
    out = []
    try:  # Blender 4.4+ slotted actions
        for layer in act.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    out.extend(list(bag.fcurves))
    except Exception:
        pass
    return out


def set_key(idblock, data_path, frame, value, interp="BEZIER", easing=None, back=None):
    """Set value + insert keyframe + atur interpolasi (BEZIER/BACK/BOUNCE/CONSTANT/...)."""
    frame = int(round(frame))
    _assign(idblock, data_path, value)
    try:
        idblock.keyframe_insert(data_path=data_path, frame=frame)
    except Exception as e:
        print("[warn] keyframe_insert gagal %s @ %s: %s" % (data_path, frame, e))
        return
    for fc in _fcurves_of(idblock):
        if fc.data_path != data_path:
            continue
        for kp in fc.keyframe_points:
            if abs(kp.co[0] - frame) < 0.01:
                kp.interpolation = interp
                if interp == "BACK":
                    kp.easing = easing or "EASE_OUT"
                    kp.back = 1.6 if back is None else back
                elif interp in ("BOUNCE", "ELASTIC"):
                    kp.easing = easing or "EASE_OUT"
                elif interp in ("SINE", "QUAD", "CUBIC", "QUART", "QUINT", "EXPO", "CIRC"):
                    kp.easing = easing or "EASE_IN_OUT"
                if interp == "BEZIER":
                    kp.handle_left_type = "AUTO_CLAMPED"
                    kp.handle_right_type = "AUTO_CLAMPED"
        fc.update()


def key_loc(idblock, frame, value, interp="BEZIER", easing=None):
    set_key(idblock, "location", frame, Vector(value), interp, easing)


def key_rot(idblock, frame, value, interp="BEZIER", easing=None):
    """value dalam derajat (x,y,z)"""
    set_key(idblock, "rotation_euler", frame, Euler((R(value[0]), R(value[1]), R(value[2])), "XYZ"), interp, easing)


def key_scale(idblock, frame, value, interp="BEZIER", easing=None):
    if isinstance(value, (int, float)):
        value = (value, value, value)
    set_key(idblock, "scale", frame, Vector(value), interp, easing)


# --------------------------------------------------------------------------------------
# MATERIAL PALETTE
# --------------------------------------------------------------------------------------
MAT = {}


def build_materials():
    def M(name, *a, **kw):
        MAT[name] = make_mat(name, *a, **kw)
        return MAT[name]

    # --- plastik mainan Roblox (mulus & mengilap) ---
    plastic = dict(rough=0.32, coat=0.35, spec=0.55)
    M("budi_skin", hex_lin("#FACC15"), **plastic)
    M("budi_torso", hex_lin("#2563EB"), **plastic)
    M("budi_legs", hex_lin("#22C55E"), **plastic)
    M("riko_skin", hex_lin("#FDE68A"), **plastic)
    M("riko_torso", hex_lin("#18181B"), **plastic)
    M("riko_legs", hex_lin("#27272A"), **plastic)
    M("riko_tie", hex_lin("#DC2626"), rough=0.35, coat=0.4, spec=0.5)

    # --- wajah ---
    M("face_black", (0.008, 0.008, 0.012), rough=0.05, coat=0.6, spec=0.8)
    M("face_white", (0.95, 0.95, 0.95), rough=0.08, coat=0.5, spec=0.7, emission=(1, 1, 1), emission_strength=0.22)
    M("sweat_blue", (0.15, 0.55, 1.0), rough=0.05, coat=1.0, spec=0.9, emission=(0.1, 0.45, 1.0), emission_strength=1.0)
    M("gold", (1.0, 0.72, 0.16), rough=0.15, metal=0.95, coat=0.6, spec=0.9)
    M("gold_glow", (1.0, 0.74, 0.20), rough=0.18, metal=0.85, coat=0.5, spec=0.8,
      emission=(1.0, 0.68, 0.16), emission_strength=0.26)
    M("crown_gem", (0.9, 0.12, 0.35), rough=0.05, coat=1.0, spec=0.9,
      emission=(1.0, 0.1, 0.4), emission_strength=1.8)
    M("lens_red", (0.92, 0.08, 0.12), rough=0.05, coat=1.0, spec=0.9,
      emission=(1.0, 0.06, 0.1), emission_strength=3.5)
    M("sunglass_frame", (0.015, 0.015, 0.02), rough=0.12, coat=0.8, spec=0.8)

    # --- arena ---
    M("platform_start", hex_lin("#3F8F4F"), rough=0.28, coat=0.4, spec=0.55)
    M("platform_grey", hex_lin("#8A94A6"), rough=0.38, coat=0.3, spec=0.5)
    M("board_white", (0.92, 0.92, 0.95), rough=0.3, coat=0.4, spec=0.6)
    M("checkpoint_red", hex_lin("#E11D48"), rough=0.3, coat=0.4, spec=0.6,
      emission=(0.9, 0.05, 0.15), emission_strength=0.8)
    M("slick_cyan", hex_lin("#22D3EE"), rough=0.08, coat=1.0, spec=0.85)
    M("bridge_red", hex_lin("#B91C1C"), rough=0.3, coat=0.4, spec=0.55)
    M("bridge_grey", hex_lin("#4B5563"), rough=0.35, coat=0.35, spec=0.5)
    M("hammer_steel", (0.42, 0.46, 0.52), rough=0.25, metal=0.85, coat=0.4, spec=0.75)
    M("hammer_red", hex_lin("#EF4444"), rough=0.3, coat=0.4, spec=0.6)
    M("thin_yellow", hex_lin("#FDE047"), rough=0.25, coat=0.5, spec=0.6)
    M("finish_purple", hex_lin("#6D28D9"), rough=0.28, coat=0.45, spec=0.6)
    M("neon_yellow", (1.0, 0.85, 0.1), rough=0.3, coat=0.2, spec=0.5,
      emission=(1.0, 0.78, 0.05), emission_strength=5.5)
    M("remote_black", (0.03, 0.03, 0.04), rough=0.18, coat=0.8, spec=0.7)
    M("btn_red", (1.0, 0.1, 0.1), rough=0.2, coat=0.5, spec=0.6, emission=(1.0, 0.05, 0.05), emission_strength=1.6)
    M("btn_green", (0.1, 0.95, 0.25), rough=0.2, coat=0.5, spec=0.6, emission=(0.05, 0.9, 0.2), emission_strength=1.6)
    M("btn_blue", (0.15, 0.35, 1.0), rough=0.2, coat=0.5, spec=0.6, emission=(0.1, 0.3, 1.0), emission_strength=1.6)
    M("btn_yellow", (1.0, 0.85, 0.1), rough=0.2, coat=0.5, spec=0.6, emission=(1.0, 0.8, 0.05), emission_strength=1.6)

    # --- ruang tamu ---
    M("wall_cream", hex_lin("#F3E3C3"), rough=0.85, coat=0.0, spec=0.2)
    M("wall_trim", hex_lin("#D9BE93"), rough=0.6, coat=0.1, spec=0.3)
    M("ceiling", (0.95, 0.93, 0.88), rough=0.9, coat=0.0, spec=0.15)
    M("sofa_red", hex_lin("#B91C1C"), rough=0.55, coat=0.15, spec=0.35)
    M("sofa_red_dark", hex_lin("#7F1D1D"), rough=0.6, coat=0.1, spec=0.3)
    M("cushion_cream", hex_lin("#F5E7C6"), rough=0.85, coat=0.0, spec=0.2)
    M("wood_dark", hex_lin("#5B3A1E"), rough=0.5, coat=0.25, spec=0.4)
    M("tv_black", (0.02, 0.02, 0.03), rough=0.22, coat=0.7, spec=0.7)
    M("tv_screen", (0.1, 0.35, 0.9), rough=0.1, coat=0.8, spec=0.8,
      emission=(0.15, 0.45, 1.0), emission_strength=1.6)
    M("window_sky", (0.45, 0.68, 1.0), rough=0.4, coat=0.0, spec=0.3,
      emission=(0.4, 0.65, 1.0), emission_strength=1.4)
    M("painting_a", hex_lin("#F59E0B"), rough=0.7, coat=0.1, spec=0.25)
    M("painting_b", hex_lin("#0EA5E9"), rough=0.7, coat=0.1, spec=0.25)
    M("frame_gold", (0.85, 0.65, 0.2), rough=0.35, metal=0.7, coat=0.3, spec=0.6)
    M("popcorn", (1.0, 0.95, 0.75), rough=0.8, coat=0.0, spec=0.2)
    M("cup_white", (0.9, 0.9, 0.92), rough=0.25, coat=0.5, spec=0.6)
    return MAT


# --------------------------------------------------------------------------------------
# KARAKTER ROBLOX R15
# --------------------------------------------------------------------------------------
HEAD_RADIUS = 0.25
HEAD_HEIGHT = 0.40
PELVIS_Z = 0.66


class RobloxCharacter:
    """Karakter blocky mulus gaya Roblox R15 dengan hierarki Empty pivot (tanpa Armature)."""

    def __init__(self, name, palette, style="noob", col=None):
        self.name = name
        self.style = style
        self.col = col
        self.p = {}       # pivot empties
        self.mesh = {}    # mesh parts
        self.face = {}    # fitur wajah
        self.skin = palette["skin"]
        self.root = empty(name + "_root", (0, 0, 0), col=col, size=0.4)
        self.root.rotation_mode = "QUATERNION"
        self.root.rotation_quaternion = Euler((0, 0, math.pi), "XYZ").to_quaternion()
        self._build(palette)
        self._build_face()
        if style == "admin":
            self._build_crown_and_glasses()

    # ---------- helpers ----------
    def _e(self, key, loc, parent):
        e = empty("%s_%s" % (self.name, key), loc, parent=parent, col=self.col)
        self.p[key] = e
        return e

    def _m(self, key, ob):
        self.mesh[key] = ob
        return ob

    # ---------- body ----------
    def _build(self, pal):
        skin, torso_m, legs_m = MAT[pal["skin"]], MAT[pal["torso"]], MAT[pal["legs"]]
        arm_skin = MAT[pal.get("arms_skin", pal["skin"])]
        sleeve = MAT[pal["torso"]] if pal.get("sleeves", False) else arm_skin
        c = self.col

        # ROOT -> PELVIS -> TORSO -> NECK -> HEAD
        pelvis = self._e("pelvis", (0, 0, PELVIS_Z), self.root)
        torso = self._e("torso", (0, 0, 0.0), pelvis)
        neck = self._e("neck", (0, 0, 0.44), torso)
        head = self._e("head", (0, 0, 0.06), neck)

        # pelvis mesh
        self._m("pelvis", box(self.name + "_pelvis_mesh", (0.46, 0.28, 0.16), (0, 0, 0.0), torso_m if pal.get("pelvis_torso") else legs_m, parent=pelvis, col=c))
        # torso mesh
        self._m("torso", box(self.name + "_torso_mesh", (0.52, 0.30, 0.46), (0, 0, 0.23), torso_m, parent=torso, col=c))
        # head mesh: silinder dengan bevel besar (ikonik Roblox)
        self._m("head", cyl(self.name + "_head_mesh", HEAD_RADIUS, HEAD_HEIGHT, (0, 0, 0.20), skin,
                            segs=48, axis="Z", bevel=0.10, bevel_segs=5, parent=head, col=c))

        # ARMS
        for side, sx in (("L", 1.0), ("R", -1.0)):
            shoulder = self._e("shoulder_" + side, (0.35 * sx, 0, 0.40), torso)
            upper = self._e("upper_arm_" + side, (0, 0, 0), shoulder)
            elbow = self._e("elbow_" + side, (0, 0, -0.32), upper)
            lower = self._e("lower_arm_" + side, (0, 0, 0), elbow)
            self._m("upper_arm_" + side, box("%s_upper_arm_%s_mesh" % (self.name, side), (0.20, 0.24, 0.33),
                                             (0, 0, -0.16), sleeve, bevel=0.04, parent=upper, col=c))
            self._m("lower_arm_" + side, box("%s_lower_arm_%s_mesh" % (self.name, side), (0.20, 0.22, 0.33),
                                             (0, 0, -0.16), arm_skin, bevel=0.04, parent=lower, col=c))
            self._m("hand_" + side, box("%s_hand_%s_mesh" % (self.name, side), (0.21, 0.22, 0.15),
                                        (0, 0, -0.40), arm_skin, bevel=0.045, parent=lower, col=c))

        # LEGS
        for side, sx in (("L", 1.0), ("R", -1.0)):
            hip = self._e("hip_" + side, (0.13 * sx, 0, -0.02), pelvis)
            upper = self._e("upper_leg_" + side, (0, 0, 0), hip)
            knee = self._e("knee_" + side, (0, 0, -0.30), upper)
            lower = self._e("lower_leg_" + side, (0, 0, 0), knee)
            self._m("upper_leg_" + side, box("%s_upper_leg_%s_mesh" % (self.name, side), (0.24, 0.28, 0.31),
                                             (0, 0, -0.15), legs_m, bevel=0.045, parent=upper, col=c))
            self._m("lower_leg_" + side, box("%s_lower_leg_%s_mesh" % (self.name, side), (0.24, 0.27, 0.27),
                                             (0, 0, -0.13), legs_m, bevel=0.045, parent=lower, col=c))
            self._m("foot_" + side, box("%s_foot_%s_mesh" % (self.name, side), (0.25, 0.36, 0.10),
                                        (0, -0.05, -0.27), MAT["face_black"] if self.style == "admin" else legs_m,
                                        bevel=0.04, parent=lower, col=c))

        # DASI (admin)
        if pal.get("tie"):
            tie = box(self.name + "_tie", (0.10, 0.05, 0.34), (0, -0.16, 0.26), MAT["riko_tie"],
                      bevel=0.02, parent=torso, col=c)
            knot = box(self.name + "_tie_knot", (0.11, 0.055, 0.08), (0, -0.165, 0.43), MAT["riko_tie"],
                       bevel=0.025, parent=torso, col=c)
            self._m("tie", tie)
            self._m("tie_knot", knot)

    # ---------- wajah 3D ----------
    def _build_face(self):
        head = self.p["head"]
        c = self.col
        black, white, skinm = MAT["face_black"], MAT["face_white"], MAT[self.skin[6:] if False else ("budi_skin" if self.style == "noob" else "riko_skin")]
        self.skin_mat = skinm
        FY = -0.245  # bidang muka (head radius 0.25 -> sedikit menempel)

        for side, sx in (("L", 1.0), ("R", -1.0)):
            eye = cyl("%s_eye_%s" % (self.name, side), 0.048, 0.035, (0.088 * sx, FY, 0.225), black,
                      segs=28, axis="Y", parent=head, col=c)
            eye.rotation_euler = (0, 0, 0)
            self.face["eye_" + side] = eye

            catch = sphere("%s_catch_%s" % (self.name, side), 0.015, (0.072 * sx, FY - 0.022, 0.243), white,
                           parent=head, col=c, rings=10, segs=14)
            self.face["catch_" + side] = catch

            brow = box("%s_brow_%s" % (self.name, side), (0.115, 0.035, 0.026), (0.088 * sx, FY - 0.005, 0.31),
                       black, bevel=0.012, parent=head, col=c)
            brow.rotation_mode = "XYZ"
            self.face["brow_" + side] = brow

            cross_a = box("%s_crossA_%s" % (self.name, side), (0.092, 0.032, 0.030), (0.088 * sx, FY - 0.012, 0.225),
                          black, bevel=0.012, parent=head, col=c, rot=(0, R(45), 0))
            cross_b = box("%s_crossB_%s" % (self.name, side), (0.092, 0.032, 0.030), (0.088 * sx, FY - 0.012, 0.225),
                          black, bevel=0.012, parent=head, col=c, rot=(0, R(-45), 0))
            self.face["crossA_" + side] = cross_a
            self.face["crossB_" + side] = cross_b

            lid = box("%s_lid_%s" % (self.name, side), (0.115, 0.045, 0.105), (0.088 * sx, FY - 0.005, 0.225),
                      self.skin_mat, bevel=0.02, parent=head, col=c)
            self.face["lid_" + side] = lid

        # ----- 5 mulut ekspresif -----
        base_z = 0.085
        # 1. happy: senyum melengkung klasik Roblox
        v, f = _ribbon_arc_verts_faces(radius=0.095, thickness=0.030, deg0=203, deg1=337, depth=0.038, steps=22)
        happy = mesh_from(self.name + "_mouth_happy", v, f, mat=black, col=c, parent=head,
                          loc=(0, FY, base_z + 0.072))
        self.face["mouth_happy"] = happy
        # 2. panic: oval kaget
        panic = cyl(self.name + "_mouth_panic", 0.062, 0.040, (0, FY, base_z - 0.005), black,
                    segs=28, axis="Y", parent=head, col=c, scale=(0.86, 1, 1.25))
        self.face["mouth_panic"] = panic
        # 3. determined: garis datar serius
        det = box(self.name + "_mouth_determined", (0.16, 0.04, 0.028), (0, FY, base_z), black,
                  bevel=0.012, parent=head, col=c)
        self.face["mouth_determined"] = det
        # 4. derp: garis tipis pasrah
        derp = box(self.name + "_mouth_derp", (0.135, 0.04, 0.020), (0, FY, base_z - 0.012), black,
                   bevel=0.008, parent=head, col=c)
        self.face["mouth_derp"] = derp
        # 5. oof: mulut terbuka
        oof = cyl(self.name + "_mouth_oof", 0.082, 0.040, (0, FY, base_z - 0.012), black,
                  segs=28, axis="Y", parent=head, col=c, scale=(0.92, 1, 1.18))
        self.face["mouth_oof"] = oof

        # keringat (2 tetes)
        for side, sx in (("L", 1.0), ("R", -1.0)):
            sw = sphere("%s_sweat_%s" % (self.name, side), 0.05, (0.30 * sx, -0.02, 0.36), MAT["sweat_blue"],
                        parent=head, col=c, scale=(0.75, 0.75, 1.35), rings=12, segs=16)
            self.face["sweat_" + side] = sw

        # state awal: semua mulut & cross & sweat & lid tersembunyi
        for k in ("mouth_happy", "mouth_panic", "mouth_determined", "mouth_derp", "mouth_oof",
                  "crossA_L", "crossB_L", "crossA_R", "crossB_R", "sweat_L", "sweat_R", "lid_L", "lid_R"):
            ob = self.face[k]
            ob.scale = Vector((0, 0, 0))
            set_key(ob, "scale", 0, Vector((0, 0, 0)), "CONSTANT")
        self._set_face_now("happy")

    def _set_face_now(self, mode):
        """set pose wajah tanpa keyframe (untuk nilai awal / frame 0)"""
        f = self.face
        hidden = ["mouth_happy", "mouth_panic", "mouth_determined", "mouth_derp", "mouth_oof",
                  "crossA_L", "crossB_L", "crossA_R", "crossB_R"]
        for k in hidden:
            f[k].scale = Vector((0, 0, 0))
        for side in ("L", "R"):
            f["eye_" + side].scale = Vector((1, 1, 1))
            f["catch_" + side].scale = Vector((1, 1, 1))

    # ---------- mahkota & kacamata (Riko) ----------
    def _build_crown_and_glasses(self):
        head = self.p["head"]
        c = self.col
        gold = MAT["gold"]
        crown = empty(self.name + "_crown_pivot", (0, 0, 0.40), parent=head, col=c)
        self.p["crown"] = crown
        ring = cyl(self.name + "_crown_ring", 0.20, 0.11, (0, 0, 0.02), gold, segs=28, axis="Z",
                   bevel=0.02, parent=crown, col=c)
        # 6 gigi mahkota
        for i in range(6):
            a = 2 * math.pi * i / 6
            spike = cyl("%s_crown_spike_%d" % (self.name, i), 0.055, 0.20, (math.cos(a) * 0.175, math.sin(a) * 0.175, 0.13),
                        gold, segs=12, axis="Z", bevel=0.025, parent=crown, col=c, radius2=0.012) if False else \
                cyl("%s_crown_spike_%d" % (self.name, i), 0.052, 0.20, (math.cos(a) * 0.175, math.sin(a) * 0.175, 0.13),
                    gold, segs=12, axis="Z", bevel=0.02, parent=crown, col=c)
            spike.scale = Vector((1, 1, 1))
        gem = sphere(self.name + "_crown_gem", 0.045, (0, -0.20, 0.03), MAT["crown_gem"], parent=crown, col=c)
        self.face["crown"] = crown

        # kacamata hitam + strip lensa merah menyala
        glasses = empty(self.name + "_glasses_pivot", (0, 0, 0), parent=head, col=c)
        self.p["glasses"] = glasses
        frame_mat = MAT["sunglass_frame"]
        box(self.name + "_glasses_L", (0.13, 0.05, 0.10), (0.088, -0.262, 0.225), frame_mat, bevel=0.03, parent=glasses, col=c)
        box(self.name + "_glasses_R", (0.13, 0.05, 0.10), (-0.088, -0.262, 0.225), frame_mat, bevel=0.03, parent=glasses, col=c)
        box(self.name + "_glasses_bridge", (0.10, 0.045, 0.035), (0, -0.262, 0.245), frame_mat, bevel=0.015, parent=glasses, col=c)
        box(self.name + "_glasses_temple_L", (0.04, 0.26, 0.035), (0.205, -0.12, 0.235), frame_mat, bevel=0.012, parent=glasses, col=c)
        box(self.name + "_glasses_temple_R", (0.04, 0.26, 0.035), (-0.205, -0.12, 0.235), frame_mat, bevel=0.012, parent=glasses, col=c)
        box(self.name + "_glasses_lens_L", (0.105, 0.03, 0.042), (0.088, -0.283, 0.228), MAT["lens_red"], bevel=0.012, parent=glasses, col=c)
        box(self.name + "_glasses_lens_R", (0.105, 0.03, 0.042), (-0.088, -0.283, 0.228), MAT["lens_red"], bevel=0.012, parent=glasses, col=c)
        # sembunyikan mata biasa Riko (kacamata menutupi)
        for k in ("eye_L", "eye_R", "catch_L", "catch_R", "lid_L", "lid_R"):
            self.face[k].scale = Vector((0, 0, 0))

    # ---------- ROOT TRANSFORM HELPERS ----------
    def place(self, y=0.0, x=0.0, z=0.0, yaw_deg=180.0, frame=None, interp="BEZIER",
              pitch=0.0, roll=0.0):
        """Set posisi+orientasi root (world). yaw 180 = menghadap +Y."""
        loc = Vector((x, y, z))
        q = self.quat(yaw_deg, pitch, roll)
        if frame is None:
            self.root.location = loc
            self.root.rotation_quaternion = q
        else:
            set_key(self.root, "location", frame, loc, interp)
            set_key(self.root, "rotation_quaternion", frame, q, interp)

    @staticmethod
    def quat(yaw_deg=180.0, pitch_deg=0.0, roll_deg=0.0):
        """rotasi dunia: Rx(pitch) @ Ry(roll) @ Rz(yaw)"""
        e = Euler((R(pitch_deg), R(roll_deg), R(yaw_deg)), "XYZ")
        return e.to_quaternion()

    # ---------- WAJAH ----------
    def set_face(self, frame, mode, interp="CONSTANT", sweat=None):
        f = self.face
        hidden = ["mouth_happy", "mouth_panic", "mouth_determined", "mouth_derp", "mouth_oof",
                  "crossA_L", "crossB_L", "crossA_R", "crossB_R"]
        target = {k: (0, 0, 0) for k in hidden}
        eye_s = 1.0
        brow_rot = (0.0, 0.0)
        brow_dz = 0.0

        if mode == "happy":
            target["mouth_happy"] = (1, 1, 1)
            eye_s = 1.0
            brow_rot = (0.0, 0.0)
            brow_dz = 0.015
        elif mode == "panic":
            target["mouth_panic"] = (1, 1, 1)
            eye_s = 1.42
            brow_rot = (R(-16), R(16))
            brow_dz = 0.045
        elif mode == "determined":
            target["mouth_determined"] = (1, 1, 1)
            eye_s = 0.92
            brow_rot = (R(-26), R(26))
            brow_dz = -0.012
        elif mode == "derp":
            target["mouth_derp"] = (1, 1, 1)
            eye_s = 0.62
            brow_rot = (R(6), R(-6))
            brow_dz = -0.004
        elif mode == "oof":
            target["mouth_oof"] = (1, 1, 1)
            target["crossA_L"] = target["crossB_L"] = target["crossA_R"] = target["crossB_R"] = (1, 1, 1)
            eye_s = 0.0
            brow_rot = (R(-20), R(20))
            brow_dz = 0.05

        for k, v in target.items():
            set_key(f[k], "scale", frame, Vector(v), interp)
        for side in ("L", "R"):
            set_key(f["eye_" + side], "scale", frame, Vector((eye_s, 1, eye_s)), interp)
            set_key(f["catch_" + side], "scale", frame, Vector((eye_s, 1, eye_s)), interp)
            set_key(f["brow_" + side], "rotation_euler", frame,
                    Euler((0, brow_rot[0 if side == "L" else 1], 0), "XYZ"), interp)
            set_key(f["brow_" + side], "location", frame,
                    Vector((0.088 * (1 if side == "L" else -1), -0.25, 0.31 + brow_dz)), interp)

        if sweat is not None:
            self.set_sweat(frame, sweat, interp)

    def set_sweat(self, frame, on, interp="CONSTANT"):
        v = Vector((1, 1, 1)) if on else Vector((0, 0, 0))
        for side in ("L", "R"):
            set_key(self.face["sweat_" + side], "scale", frame, v, interp)

    def blink(self, frame):
        for side in ("L", "R"):
            lid = self.face["lid_" + side]
            set_key(lid, "scale", frame, Vector((1, 1, 1)), "CONSTANT")
            set_key(lid, "scale", frame + 3, Vector((0, 0, 0)), "CONSTANT")


# --------------------------------------------------------------------------------------
# ANIMASI REUSABLE
# --------------------------------------------------------------------------------------
def anim_blink(ch, f_start, f_end, spacing=80, offset=18):
    if ch.style == "admin":
        return
    f = f_start + offset
    while f < f_end - 4:
        ch.blink(int(f))
        f += spacing


def anim_idle(ch, f_start, f_end, amp=1.0, step=8, period=68):
    p = ch.p
    for f in range(int(f_start), int(f_end) + 1, step):
        ph = 2 * math.pi * (f - f_start) / period
        breath = math.sin(ph)
        key_loc(p["pelvis"], f, (0, 0, PELVIS_Z + 0.014 * amp * breath))
        key_rot(p["torso"], f, (R(1.5) * amp * breath, 0, R(2.5) * amp * math.sin(ph * 0.5)))
        key_rot(p["head"], f, (R(-1.5) * amp * breath, 0, R(5.0) * amp * math.sin(ph * 0.5 + 0.6)))
        key_rot(p["upper_arm_L"], f, (R(2) * breath, 0, R(-4) - R(2) * breath))
        key_rot(p["upper_arm_R"], f, (R(2) * breath, 0, R(4) + R(2) * breath))
        key_rot(p["lower_arm_L"], f, (R(-8) - R(3) * breath, 0, 0))
        key_rot(p["lower_arm_R"], f, (R(-8) - R(3) * breath, 0, 0))
        key_rot(p["upper_leg_L"], f, (R(0.5) * breath, 0, 0))
        key_rot(p["upper_leg_R"], f, (R(-0.5) * breath, 0, 0))
        key_rot(p["lower_leg_L"], f, (R(1.0), 0, 0))
        key_rot(p["lower_leg_R"], f, (R(1.0), 0, 0))


def anim_run(ch, f_start, f_end, speed=1.0, step=2, lean=14.0, amp=1.0):
    """Lari R15 dinamis: paha & lutut menekuk, lengan & siku menekuk, torso berlawanan, pinggul memantul."""
    p = ch.p
    period = 15.0 / max(0.4, speed)
    arm_amp, leg_amp = 46.0 * amp, 52.0 * amp
    for f in range(int(f_start), int(f_end) + 1, step):
        ph = 2 * math.pi * (f - f_start) / period
        s, c = math.sin(ph), math.cos(ph)
        # kaki
        hipL = -leg_amp * s
        hipR = leg_amp * s
        kneeL = max(0.0, 58.0 * amp * math.sin(ph - 1.5)) + 12.0
        kneeR = max(0.0, 58.0 * amp * math.sin(ph + math.pi - 1.5)) + 12.0
        key_rot(p["upper_leg_L"], f, (R(hipL), 0, 0))
        key_rot(p["upper_leg_R"], f, (R(hipR), 0, 0))
        key_rot(p["lower_leg_L"], f, (R(kneeL), 0, 0))
        key_rot(p["lower_leg_R"], f, (R(kneeR), 0, 0))
        # lengan berlawanan dengan kaki
        key_rot(p["upper_arm_L"], f, (R(arm_amp * s - 8), 0, R(-7)))
        key_rot(p["upper_arm_R"], f, (R(-arm_amp * s - 8), 0, R(7)))
        key_rot(p["lower_arm_L"], f, (R(-72 - 26 * max(0.0, s)), 0, 0))
        key_rot(p["lower_arm_R"], f, (R(-72 - 26 * max(0.0, -s)), 0, 0))
        # torso condong ke depan + berputar berlawanan + memantul
        key_rot(p["torso"], f, (R(lean + 3.0 * abs(s)), 0, R(11.0 * s)), "BEZIER")
        key_rot(p["head"], f, (R(-lean * 0.55), 0, R(-6.0 * s)))
        key_loc(p["pelvis"], f, (0, 0, PELVIS_Z - 0.04 + 0.055 * abs(c)))


def anim_walk_slow(ch, f_start, f_end, step=3, period=42):
    """Jalan super pelan di jembatan tipis: tangan merentang ke samping, badan goyang."""
    p = ch.p
    for f in range(int(f_start), int(f_end) + 1, step):
        ph = 2 * math.pi * (f - f_start) / period
        s = math.sin(ph)
        sway = math.sin(ph * 0.5)
        key_rot(p["upper_leg_L"], f, (R(-16 * s), 0, 0))
        key_rot(p["upper_leg_R"], f, (R(16 * s), 0, 0))
        key_rot(p["lower_leg_L"], f, (R(10 + 14 * max(0.0, s)), 0, 0))
        key_rot(p["lower_leg_R"], f, (R(10 + 14 * max(0.0, -s)), 0, 0))
        # tangan merentang (rotasi Y)
        key_rot(p["upper_arm_L"], f, (R(-4), R(-80 + 6 * sway), R(0)))
        key_rot(p["upper_arm_R"], f, (R(-4), R(80 + 6 * sway), R(0)))
        key_rot(p["lower_arm_L"], f, (R(-6), R(-8 + 5 * sway), 0))
        key_rot(p["lower_arm_R"], f, (R(-6), R(8 - 5 * sway), 0))
        key_rot(p["torso"], f, (R(6), 0, R(4.0 * sway)))
        key_rot(p["head"], f, (R(6), 0, R(-5.0 * sway)))
        key_loc(p["pelvis"], f, (0, 0, PELVIS_Z - 0.03 + 0.022 * abs(s)))
        # whole body sway (root roll) kecil
        ch.place(y=None, frame=None) if False else None


def anim_squash_stretch(ch, frame, amount, duration=8, easing="BACK"):
    """amount > 0 = memanjang (stretch), < 0 = memipih (squash). Volume terjaga."""
    sz = 1.0 + amount
    if sz < 0.55:
        sz = 0.55
    sx = 1.0 / math.sqrt(sz)
    set_key(ch.p["pelvis"], "scale", frame, Vector((sx, sx, sz)), "BEZIER")
    set_key(ch.p["pelvis"], "scale", frame + duration, Vector((1, 1, 1)), easing)


def anim_jump(ch, f_takeoff, dur, height=0.9, base_y=0.0, y_to=None, x=0.0,
              tuck=True, squash_before=True, land_squash=0.17):
    """Lompatan penuh dengan BACK/BEUNCE easing. Root z 0 -> height -> 0."""
    y0 = base_y if y_to is None else base_y
    y1 = y_to if y_to is not None else base_y
    f_apex = int(f_takeoff + dur * 0.48)
    f_land = int(f_takeoff + dur)
    root = ch.root

    if squash_before:
        anim_squash_stretch(ch, f_takeoff - 5, -0.12, duration=5, easing="BEZIER")
    anim_squash_stretch(ch, f_takeoff + 1, 0.16, duration=int(dur * 0.6), easing="BEZIER")

    set_key(root, "location", f_takeoff - 1, Vector((x, y0, 0.0)), "BEZIER")
    set_key(root, "location", f_apex, Vector((x, (y0 + y1) * 0.5, height)), "BEZIER")
    set_key(root, "location", f_land, Vector((x, y1, 0.0)), "BOUNCE")

    if tuck:
        # ngangkat lutut di udara (tuck)
        for side in ("L", "R"):
            key_rot(ch.p["upper_leg_" + side], f_takeoff, (R(-14), 0, 0), "BEZIER")
            key_rot(ch.p["upper_leg_" + side], f_apex, (R(-62), 0, 0), "BEZIER")
            key_rot(ch.p["upper_leg_" + side], f_land - 2, (R(-10), 0, 0), "BEZIER")
            key_rot(ch.p["lower_leg_" + side], f_takeoff, (R(8), 0, 0), "BEZIER")
            key_rot(ch.p["lower_leg_" + side], f_apex, (R(96), 0, 0), "BEZIER")
            key_rot(ch.p["lower_leg_" + side], f_land - 2, (R(10), 0, 0), "BEZIER")
        # tangan ke atas
        key_rot(ch.p["upper_arm_L"], f_takeoff, (R(20), 0, R(-12)), "BEZIER")
        key_rot(ch.p["upper_arm_R"], f_takeoff, (R(20), 0, R(12)), "BEZIER")
        key_rot(ch.p["upper_arm_L"], f_apex, (R(-150), 0, R(-20)), "BACK")
        key_rot(ch.p["upper_arm_R"], f_apex, (R(-150), 0, R(20)), "BACK")
        key_rot(ch.p["lower_arm_L"], f_apex, (R(-20), 0, 0), "BEZIER")
        key_rot(ch.p["lower_arm_R"], f_apex, (R(-20), 0, 0), "BEZIER")
        key_rot(ch.p["upper_arm_L"], f_land, (R(8), 0, R(-10)), "BEZIER")
        key_rot(ch.p["upper_arm_R"], f_land, (R(8), 0, R(10)), "BEZIER")
        key_rot(ch.p["torso"], f_apex, (R(-6), 0, 0), "BEZIER")
        key_rot(ch.p["torso"], f_land, (R(10), 0, 0), "BEZIER")
    # mendarat: squash lalu memantul balik (BOUNCE)
    anim_squash_stretch(ch, f_land, -land_squash, duration=10, easing="BOUNCE")
    return f_land


# --------------------------------------------------------------------------------------
# DUNIA: LANTAI DUA-MODE (LAVA -> KARPET)
# --------------------------------------------------------------------------------------
def build_floor(col):
    # Plane besar 140x140 di z = LAVA_Z
    v, f = _box_verts_faces(140.0, 140.0, 0.2)
    floor = mesh_from("LavaFloor", v, f, col=col, loc=(0, 14.0, LAVA_Z - 0.1), smooth=False)

    m = bpy.data.materials.new("M_LavaCarpet")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    floor.data.materials.append(m)

    out = nt.nodes.new("ShaderNodeOutputMaterial"); out.location = (900, 0)
    mix = nt.nodes.new("ShaderNodeMixShader"); mix.name = "MixShade"; mix.label = "Lava <-> Karpet"; mix.location = (620, 0)

    tex = nt.nodes.new("ShaderNodeTexCoord"); tex.location = (-1000, 150)

    # ---------- LAVA ----------
    mapping = nt.nodes.new("ShaderNodeMapping"); mapping.location = (-800, 250)
    mapping.inputs["Scale"].default_value = (0.75, 0.75, 0.75)
    nt.links.new(tex.outputs["Object"], mapping.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise"); noise.location = (-580, 280)
    noise.noise_dimensions = "3D"
    set_bsdf_noise(noise, scale=0.22, detail=7.0, roughness=0.62, distortion=0.55)
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB"); ramp.location = (-360, 280)
    ramp.color_ramp.interpolation = "EASE"
    e = ramp.color_ramp.elements
    e[0].position = 0.30; e[0].color = (0.055, 0.0035, 0.0, 1)
    e[1].position = 0.86; e[1].color = (1.0, 0.46, 0.03, 1)
    mid = ramp.color_ramp.elements.new(0.50); mid.color = (0.42, 0.022, 0.0, 1)
    hot = ramp.color_ramp.elements.new(0.68); hot.color = (0.95, 0.18, 0.01, 1)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])

    lava_em = nt.nodes.new("ShaderNodeEmission"); lava_em.location = (-40, 280); lava_em.name = "LavaEmission"
    nt.links.new(ramp.outputs["Color"], lava_em.inputs["Color"])
    lava_em.inputs["Strength"].default_value = 1.55

    # ---------- KARPET ----------
    checker = nt.nodes.new("ShaderNodeTexChecker"); checker.location = (-580, -220)
    checker.inputs["Scale"].default_value = 1.05
    checker.inputs["Color1"].default_value = (0.045, 0.10, 0.34, 1)   # biru
    checker.inputs["Color2"].default_value = (0.80, 0.72, 0.52, 1)    # krem
    nt.links.new(tex.outputs["Object"], checker.inputs["Vector"])

    carpet = nt.nodes.new("ShaderNodeBsdfPrincipled"); carpet.location = (-40, -240); carpet.name = "CarpetBSDF"
    nt.links.new(checker.outputs["Color"], carpet.inputs["Base Color"])
    set_bsdf(carpet, ["Roughness"], 0.92)
    set_bsdf(carpet, ["Specular IOR Level", "Specular"], 0.12)
    set_bsdf(carpet, ["Coat Weight", "Clearcoat"], 0.0)

    nt.links.new(lava_em.outputs["Emission"], mix.inputs[1])
    nt.links.new(carpet.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])

    return floor, m


def set_bsdf_noise(node, scale=None, detail=None, roughness=None, distortion=None):
    if scale is not None and "Scale" in node.inputs:
        node.inputs["Scale"].default_value = scale
    if detail is not None and "Detail" in node.inputs:
        node.inputs["Detail"].default_value = detail
    if roughness is not None and "Roughness" in node.inputs:
        node.inputs["Roughness"].default_value = roughness
    if distortion is not None and "Distortion" in node.inputs:
        node.inputs["Distortion"].default_value = distortion


# --------------------------------------------------------------------------------------
# POSISI DUNIA
# --------------------------------------------------------------------------------------
LAVA_Z = -1.35
FLOOR_TOP = 0.0

# koordinat penting (dipakai juga oleh koreografi kamera)
Y_START = 0.0
Y_BLOCKS = [4.55, 6.0, 7.45]
Y_HAMMER1 = 12.0
Y_HAMMER2 = 15.0
Y_BRIDGE = [18.5, 20.0, 21.5]
Y_FINISH = 25.3
Y_CHEST = 25.55
Y_SOFA = 28.0
SWITCH_BEAT_KEY = "switch"


def build_arena(col, hammers):
    """Membangun arena obby sepanjang sumbu Y."""
    objs = []
    # ---- Platform Start (Y = 0) ----
    box("StartPlatform", (3.6, 3.4, 0.65), (0, Y_START, -0.325), MAT["platform_start"], bevel=0.09, segs=4, col=col)
    box("StartPlatformTop", (3.0, 2.8, 0.08), (0, Y_START, 0.02), MAT["board_white"], bevel=0.03, col=col)
    # tiang checkpoint
    cyl("CheckpointPole", 0.075, 2.1, (-1.25, Y_START - 0.9, 1.05), MAT["platform_grey"], segs=20, bevel=0.02, col=col)
    box("CheckpointFlag", (0.62, 0.06, 0.42), (-0.92, Y_START - 0.9, 1.72), MAT["checkpoint_red"], bevel=0.03, col=col)
    sphere("CheckpointLamp", 0.11, (-1.25, Y_START - 0.9, 2.16), MAT["checkpoint_red"], col=col)

    # ---- Rintangan 1: 3 balok licin cyan (Y 4.55..7.45) ----
    for i, y in enumerate(Y_BLOCKS):
        z = -0.24 if i != 1 else -0.16
        box("SlickBlock_%d" % i, (1.55, 1.05, 0.5), (0, y, z), MAT["slick_cyan"], bevel=0.07, segs=4, col=col)
        objs.append(bpy.data.objects.get("SlickBlock_%d" % i))

    # ---- Rintangan 2: jembatan palu (Y 10.4..16.6) ----
    box("HammerBridge", (2.2, 6.6, 0.5), (0, 13.4, -0.25), MAT["bridge_grey"], bevel=0.08, segs=4, col=col)
    box("HammerBridgeStripe", (2.3, 6.6, 0.08), (0, 13.4, 0.03), MAT["bridge_red"], bevel=0.03, col=col)
    # gantry cantilever: balok atas + 2 tiang di ujung belakang (tidak menghalangi pandangan)
    box("HammerGantry", (1.25, 8.1, 0.5), (0, 13.45, 6.15), MAT["bridge_grey"], bevel=0.08, segs=4, col=col)
    for sx in (-1.45, 1.45):
        box("HammerPost_%s" % ("L" if sx < 0 else "R"), (0.34, 0.34, 6.4), (sx, 17.15, 3.1), MAT["bridge_grey"], bevel=0.06, col=col)
        box("HammerBrace_%s" % ("L" if sx < 0 else "R"), (0.28, 5.2, 5.2), (sx, 14.9, 4.9), MAT["bridge_grey"], bevel=0.05, col=col,
            rot=(R(-32), 0, 0)) if False else None

    for i, (hy, period, phase, amp) in enumerate(((Y_HAMMER1, 46.0, 0.0, 0.95),
                                                  (Y_HAMMER2, 38.0, math.pi * 0.75, 1.05)), start=1):
        piv = empty("Hammer%d_Pivot" % i, (0, hy, 6.05), col=col, size=0.5)
        # batang
        box("Hammer%d_Handle" % i, (0.24, 0.24, 3.1), (0, 0, -1.55), MAT["hammer_steel"], bevel=0.06, col=col, parent=piv)
        # kepala palu
        box("Hammer%d_Head" % i, (1.75, 1.05, 1.05), (0, 0, -3.55), MAT["hammer_steel"], bevel=0.12, segs=4, col=col, parent=piv)
        box("Hammer%d_BandA" % i, (1.80, 1.10, 0.14), (0, 0, -3.15), MAT["hammer_red"], bevel=0.04, col=col, parent=piv)
        box("Hammer%d_BandB" % i, (1.80, 1.10, 0.14), (0, 0, -3.95), MAT["hammer_red"], bevel=0.04, col=col, parent=piv)
        hammers.append(dict(pivot=piv, period=period, phase=phase, amp=amp, y=hy))

    # ---- Rintangan 3: jembatan tipis kuning (Y 18.5..21.5) ----
    for i, y in enumerate(Y_BRIDGE):
        box("ThinBridge_%d" % i, (0.42, 1.25, 0.22), (0, y, -0.11), MAT["thin_yellow"], bevel=0.05, col=col)
    box("ThinBridgePoleA", (0.16, 0.16, 5.4), (0, 18.5, 0.6), MAT["bridge_grey"], bevel=0.04, col=col) if False else None

    # ---- Platform Finish (Y = 25.3) ----
    box("FinishPlatform", (5.2, 4.2, 0.65), (0, Y_FINISH, -0.325), MAT["finish_purple"], bevel=0.1, segs=4, col=col)
    box("FinishPlatformTop", (4.6, 3.6, 0.08), (0, Y_FINISH, 0.02), MAT["board_white"], bevel=0.03, col=col)
    # pedestal emas + peti emas
    cyl("Pedestal", 0.62, 0.34, (0, Y_CHEST, 0.22), MAT["gold"], segs=36, bevel=0.05, bevel_segs=3, col=col)
    cyl("PedestalTop", 0.72, 0.09, (0, Y_CHEST, 0.42), MAT["gold"], segs=36, bevel=0.03, col=col)

    chest = empty("Chest_Root", (0, Y_CHEST, 0.46), col=col, size=0.4)
    box("Chest_Base", (0.98, 0.74, 0.52), (0, 0, 0.26), MAT["gold_glow"], bevel=0.07, segs=4, col=col, parent=chest)
    box("Chest_Band", (1.04, 0.80, 0.10), (0, 0, 0.16), MAT["gold"], bevel=0.03, col=col, parent=chest)
    box("Chest_Lock", (0.16, 0.08, 0.18), (0, -0.40, 0.44), MAT["gold"], bevel=0.03, col=col, parent=chest)
    lid_piv = empty("Chest_LidPivot", (0, 0.36, 0.52), parent=chest, col=col, size=0.3)
    box("Chest_Lid", (1.02, 0.78, 0.26), (0, -0.38, 0.10), MAT["gold_glow"], bevel=0.08, segs=4, col=col, parent=lid_piv)
    box("Chest_LidBand", (1.06, 0.12, 0.30), (0, -0.38, 0.10), MAT["gold"], bevel=0.03, col=col, parent=lid_piv)
    # piringan emas di dalam peti
    cyl("Chest_GoldDisc", 0.34, 0.04, (0, 0, 0.50), MAT["gold"], segs=24, col=col, parent=chest)

    # papan neon "HADIAH RAHASIA!" — teks dua sisi supaya terbaca dari obby MAUPUN ruang tamu
    try:
        SIGN_X = -1.72
        SIGN_Y = Y_CHEST + 0.74
        SIGN_Z = 2.28
        # panel gelap di tengah
        box("NeonSignPanel", (3.0, 0.12, 0.74), (SIGN_X, SIGN_Y, SIGN_Z), MAT["tv_black"], bevel=0.05, col=col)
        for tag, dy, rot in (("Front", -0.10, (R(78), 0, 0)), ("Back", 0.10, (R(-78), 0, R(180)))):
            bpy.ops.object.text_add(location=(SIGN_X, SIGN_Y + dy, SIGN_Z), rotation=rot)
            txt = bpy.context.active_object
            txt.name = "NeonSign" + tag
            txt.data.body = "HADIAH RAHASIA!"
            txt.data.align_x = "CENTER"
            txt.data.align_y = "CENTER"
            txt.data.size = 0.285
            txt.data.extrude = 0.03
            txt.data.bevel_depth = 0.008
            txt.data.bevel_resolution = 2
            if not txt.data.materials:
                txt.data.materials.append(MAT["neon_yellow"])
            link(txt, col)
        box("NeonSignStrutL", (0.10, 0.10, 0.55), (SIGN_X - 0.82, SIGN_Y, 2.03), MAT["platform_grey"], bevel=0.03, col=col)
        box("NeonSignStrutR", (0.10, 0.10, 0.55), (SIGN_X + 0.82, SIGN_Y, 2.03), MAT["platform_grey"], bevel=0.03, col=col)
    except Exception as e:
        print("[warn] teks neon gagal dibuat:", e)

    return dict(chest=chest, lid=lid_piv)


def build_remote(col, parent):
    """Remote TV 3D di tangan Budi (parent: empty lower_arm_R)."""
    root = empty("RemoteTV_Root", (0, -0.02, -0.44), parent=parent, col=col, size=0.2)
    root.rotation_mode = "XYZ"
    root.rotation_euler = (R(90), 0, 0)
    box("RemoteTV_Body", (0.17, 0.075, 0.38), (0, 0, 0), MAT["remote_black"], bevel=0.035, segs=4, col=col, parent=root)
    btns = (("btn_red", 0.115, -0.10), ("btn_green", 0.085, 0.0),
            ("btn_blue", 0.055, 0.10), ("btn_yellow", 0.025, -0.10))
    for i, (mname, bz, bx) in enumerate(btns):
        cyl("RemoteTV_Btn%d" % i, 0.026, 0.03, (bx, -0.042, bz), MAT[mname], segs=16, axis="Y", col=col, parent=root)
    cyl("RemoteTV_Power", 0.020, 0.03, (0.0, -0.042, 0.155), MAT["btn_red"], segs=14, axis="Y", col=col, parent=root)
    # skala awal 0 (muncul saat peti dibuka)
    root.scale = Vector((0, 0, 0))
    set_key(root, "scale", 0, Vector((0, 0, 0)), "CONSTANT")
    return root


def build_living_room(col):
    """Dinding ruang tamu + karpet raise + jendela + lukisan. Semua di-hide sampai twist."""
    objs = []
    X0, X1 = -6.5, 6.5
    Y0, Y1 = 20.8, 32.5
    H = 4.4
    cx, cy = (X0 + X1) / 2, (Y0 + Y1) / 2

    def W(name, size, loc, mat, bevel=0.05):
        ob = box(name, size, loc, mat, bevel=bevel, col=col)
        objs.append(ob)
        return ob

    # lantai karpet tebal setinggi platform (z=0)
    fl = W("LivingRoomFloor", (X1 - X0, Y1 - Y0, 0.16), (cx, cy, -0.08 + 0.001), MAT["sofa_red"], bevel=0.03)
    # ganti material -> karpet checker via material sendiri
    cm = bpy.data.materials.new("M_CarpetFloor")
    cm.use_nodes = True
    nt = cm.node_tree
    cbs = get_bsdf(cm)
    tex = nt.nodes.new("ShaderNodeTexChecker")
    tex.inputs["Scale"].default_value = 0.9
    tex.inputs["Color1"].default_value = (0.05, 0.11, 0.36, 1)
    tex.inputs["Color2"].default_value = (0.82, 0.74, 0.54, 1)
    nt.links.new(tex.outputs["Color"], cbs.inputs["Base Color"])
    set_bsdf(cbs, ["Roughness"], 0.93)
    set_bsdf(cbs, ["Specular IOR Level", "Specular"], 0.1)
    set_bsdf(cbs, ["Coat Weight", "Clearcoat"], 0.0)
    fl.data.materials.clear()
    fl.data.materials.append(cm)
    fl.modifiers.clear()

    # dinding
    W("LR_WallBack", (X1 - X0, 0.25, H), (cx, Y1, H / 2), MAT["wall_cream"], bevel=0.02)
    W("LR_WallLeft", (0.25, Y1 - Y0, H), (X0, cy, H / 2), MAT["wall_cream"], bevel=0.02)
    W("LR_WallRight", (0.25, Y1 - Y0, H), (X1, cy, H / 2), MAT["wall_cream"], bevel=0.02)
    W("LR_WallFrontL", (6.0, 0.25, H), (X0 + 3.0, Y0, H / 2), MAT["wall_cream"], bevel=0.02)
    W("LR_WallFrontR", (2.2, 0.25, H), (X1 - 1.1, Y0, H / 2), MAT["wall_cream"], bevel=0.02)
    W("LR_Ceiling", (X1 - X0, Y1 - Y0, 0.25), (cx, cy, H + 0.1), MAT["ceiling"], bevel=0.02)
    # plint / trim
    W("LR_TrimBack", (X1 - X0, 0.10, 0.22), (cx, Y1 - 0.16, 0.12), MAT["wall_trim"], bevel=0.02)
    W("LR_TrimLeft", (0.10, Y1 - Y0, 0.22), (X0 + 0.16, cy, 0.12), MAT["wall_trim"], bevel=0.02)
    W("LR_TrimRight", (0.10, Y1 - Y0, 0.22), (X1 - 0.16, cy, 0.12), MAT["wall_trim"], bevel=0.02)

    # jendela di dinding kiri (X0)
    W("LR_WindowGlass", (0.08, 3.0, 1.9), (X0 + 0.16, 27.2, 2.5), MAT["window_sky"], bevel=0.02)
    W("LR_WindowFrameTop", (0.20, 3.35, 0.16), (X0 + 0.18, 27.2, 3.53), MAT["wall_trim"], bevel=0.03)
    W("LR_WindowFrameBot", (0.20, 3.35, 0.16), (X0 + 0.18, 27.2, 1.47), MAT["wall_trim"], bevel=0.03)
    W("LR_WindowFrameMid", (0.20, 0.12, 1.9), (X0 + 0.18, 27.2, 2.5), MAT["wall_trim"], bevel=0.03)
    for yy in (25.63, 28.77):
        W("LR_WindowFrameSide%.1f" % yy, (0.20, 0.16, 2.05), (X0 + 0.18, yy, 2.5), MAT["wall_trim"], bevel=0.03)

    # lukisan di dinding belakang
    for i, (px, pmat) in enumerate(((-2.6, "painting_a"), (0.0, "painting_b"), (2.9, "painting_a"))):
        W("LR_Frame%d" % i, (1.5, 0.12, 1.15), (px, Y1 - 0.22, 2.35), MAT["frame_gold"], bevel=0.04)
        W("LR_Canvas%d" % i, (1.26, 0.14, 0.92), (px, Y1 - 0.26, 2.35), MAT[pmat], bevel=0.02)

    # ---- SOFA MERAH (menghadap -X: TV di kiri ruangan) ----
    sofa_x = 3.35
    W("Sofa_Base", (1.15, 3.1, 0.55), (sofa_x, Y_SOFA, 0.30), MAT["sofa_red"], bevel=0.12)
    W("Sofa_Back", (0.34, 3.1, 1.05), (sofa_x + 0.52, Y_SOFA, 0.86), MAT["sofa_red"], bevel=0.13)
    W("Sofa_ArmA", (1.15, 0.30, 0.78), (sofa_x, Y_SOFA - 1.55, 0.55), MAT["sofa_red_dark"], bevel=0.11)
    W("Sofa_ArmB", (1.15, 0.30, 0.78), (sofa_x, Y_SOFA + 1.55, 0.55), MAT["sofa_red_dark"], bevel=0.11)
    for i, yy in enumerate((Y_SOFA - 0.95, Y_SOFA, Y_SOFA + 0.95)):
        W("Sofa_Seat%d" % i, (0.92, 0.92, 0.20), (sofa_x - 0.08, yy, 0.66), MAT["sofa_red_dark"], bevel=0.09)
        W("Sofa_BackCushion%d" % i, (0.22, 0.90, 0.62), (sofa_x + 0.34, yy, 1.02), MAT["sofa_red_dark"], bevel=0.09)
    W("Sofa_PillowA", (0.20, 0.44, 0.44), (sofa_x + 0.16, Y_SOFA - 1.12, 0.92), MAT["cushion_cream"], bevel=0.09)
    W("Sofa_PillowB", (0.20, 0.44, 0.44), (sofa_x + 0.16, Y_SOFA + 1.18, 0.92), MAT["painting_b"], bevel=0.09)
    for i, (yy) in enumerate((Y_SOFA - 1.25, Y_SOFA + 1.25)):
        W("Sofa_Leg%d" % i, (0.14, 0.14, 0.12), (sofa_x - 0.4, yy, 0.05), MAT["wood_dark"], bevel=0.03)
        W("Sofa_LegB%d" % i, (0.14, 0.14, 0.12), (sofa_x + 0.4, yy, 0.05), MAT["wood_dark"], bevel=0.03)

    # meja kecil + ember popcorn + cangkir
    W("Table_Top", (0.95, 1.35, 0.10), (1.65, Y_SOFA + 0.75, 0.62), MAT["wood_dark"], bevel=0.04)
    for i, (dx, dy) in enumerate(((-0.35, -0.5), (0.35, -0.5), (-0.35, 0.5), (0.35, 0.5))):
        W("Table_Leg%d" % i, (0.10, 0.10, 0.60), (1.65 + dx, Y_SOFA + 0.75 + dy, 0.31), MAT["wood_dark"], bevel=0.03)
    cyl("PopcornBucket", 0.20, 0.30, (1.62, Y_SOFA + 0.42, 0.83), MAT["cushion_cream"], segs=24, bevel=0.04, col=col)
    for i in range(7):
        a = i * 0.9
        sphere("Popcorn%d" % i, 0.07, (1.62 + 0.10 * math.cos(a), Y_SOFA + 0.42 + 0.10 * math.sin(a), 0.97 + 0.03 * (i % 3)),
               MAT["popcorn"], col=col, rings=8, segs=12)
    cyl("Cup", 0.085, 0.20, (1.75, Y_SOFA + 1.02, 0.78), MAT["cup_white"], segs=20, bevel=0.03, col=col)
    cyl("CupDrink", 0.07, 0.02, (1.75, Y_SOFA + 1.02, 0.88), MAT["wood_dark"], segs=20, col=col)

    # TV kotak besar di seberang sofa (menghadap +X)
    W("TV_Stand", (0.95, 2.2, 0.55), (-3.6, Y_SOFA, 0.30), MAT["wood_dark"], bevel=0.06)
    W("TV_Body", (0.42, 1.95, 1.35), (-3.6, Y_SOFA, 1.38), MAT["tv_black"], bevel=0.10)
    W("TV_Screen", (0.06, 1.66, 1.06), (-3.38, Y_SOFA, 1.38), MAT["tv_screen"], bevel=0.04)
    W("TV_Antenna", (0.06, 0.06, 0.55), (-3.6, Y_SOFA - 0.3, 2.32), MAT["platform_grey"], bevel=0.02)
    W("TV_AntennaB", (0.06, 0.06, 0.55), (-3.6, Y_SOFA + 0.3, 2.32), MAT["platform_grey"], bevel=0.02)

    # lampu lantai sudut
    cyl("LampPole", 0.045, 1.85, (-4.9, Y_SOFA + 2.4, 0.95), MAT["gold"], segs=16, col=col)
    cyl("LampShade", 0.32, 0.42, (-4.9, Y_SOFA + 2.4, 1.95), MAT["cushion_cream"], segs=24,
        radius2=0.20, bevel=0.03, col=col)
    return dict(objs=objs)


def build_sofa_riko(col, riko):
    """Riko rebahan santai di sofa: punggung di sandaran, kepala ke +Y, wajah menghadap langit-langit."""
    lay = empty("Riko_LayPivot", (3.16, Y_SOFA - 1.36, 0.90), col=col, size=0.4)
    lay.rotation_euler = Euler((R(30), 0, 0), "XYZ")
    riko.root.parent = lay
    riko.root.location = (0, 0, 0)
    # Basis: lokal +Z (atas badan) -> dunia +Y ; lokal -Y (muka) -> dunia +Z ; lokal +X -> +X
    m = Matrix(((1, 0, 0),
                (0, 0, 1),
                (0, -1, 0))).to_4x4()
    riko.root.rotation_quaternion = m.to_quaternion()
    return lay


def iter_hierarchy(obj):
    yield obj
    for ch in obj.children:
        yield from iter_hierarchy(ch)


# --------------------------------------------------------------------------------------
# LAMPU, DUNIA, KAMERA, COMPOSITOR, RENDER SETTINGS
# --------------------------------------------------------------------------------------
def build_world(sc):
    w = bpy.data.worlds.new("World_Obby")
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes.get("Background") or nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = (0.0055, 0.0022, 0.0135, 1.0)  # #0D071E dalam linear
    bg.inputs["Strength"].default_value = 1.0
    return w, bg


def add_light(col, name, ltype, loc, energy, color=(1, 1, 1), size=2.0, rot=(0, 0, 0),
              radius=0.5, spot_size=None):
    ld = bpy.data.lights.new(name, ltype)
    ld.energy = energy
    ld.color = color
    if ltype == "AREA":
        ld.size = size
    elif ltype == "POINT":
        ld.shadow_soft_size = radius
        try:
            ld.use_soft_falloff = True
        except Exception:
            pass
    elif ltype == "SUN":
        ld.angle = R(12)
    try:
        ld.use_shadow = True
    except Exception:
        pass
    ob = bpy.data.objects.new(name, ld)
    col.objects.link(ob)
    ob.location = Vector(loc)
    ob.rotation_euler = Euler([R(a) for a in rot], "XYZ")
    return ob


def point_at(ob, target, roll=0.0):
    d = Vector(target) - ob.location
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def build_lights(col, switch_frame):
    lights = {}
    # Key light hangat (dramatis)
    key = add_light(col, "KeyLight_Warm", "SUN", (6, -4, 12), 1.55, color=(1.0, 0.80, 0.60), rot=(52, 0, 32))
    lights["key"] = key
    # Fill dingin lembut
    fill = add_light(col, "FillLight_Cool", "AREA", (-6, 18, 8), 150, color=(0.45, 0.55, 1.0), size=10.0)
    point_at(fill, (0, 13, 0))
    lights["fill"] = fill
    # Rim lights mengikuti lintasan
    for i, (y, col_rgb, e) in enumerate(((4.0, (0.25, 0.85, 1.0), 130), (13.0, (1.0, 0.35, 0.55), 130), (21.5, (0.25, 0.85, 1.0), 120))):
        rl = add_light(col, "RimLight_%d" % i, "AREA", (2.6, y + 1.6, 3.0), e, color=col_rgb, size=1.6)
        point_at(rl, (0, y, 1.0))
    # Glow lava (point lights oranye)
    for i, y in enumerate((2.5, 8.5, 15.5, 21.0)):
        pl = add_light(col, "LavaGlow_%d" % i, "POINT", (0, y, LAVA_Z + 1.0), 55, color=(1.0, 0.36, 0.06), radius=2.2)
        pl["lava_glow"] = True
    lights["lava_glows"] = [o for o in bpy.data.objects if o.type == "LIGHT" and o.get("lava_glow")]

    # Fill sun dari kiri-depan: penyinaran rata (tanpa falloff) untuk karakter yang
    # berjalan menjauhi kamera di S2-S5 (sebelumnya badan Budi nyaris silhouette).
    # arah sinar: dari kiri-depan-atas (searah kamera), supaya sisi depan karakter kena cahaya
    ffill_sun = add_light(col, "FillSun_Left", "SUN", (-8, -6, 8), 1.15,
                          color=(0.72, 0.82, 1.0), rot=(50.1, -0.0, -144.0))
    lights["front_sun"] = ffill_sun

    # Front fill: menyinari karakter yang berjalan ke +Y (kamera ada di -Y, jadi wajah
    # karakternya menghadap kamera). KeyLight (SUN) datang dari depan-atas, tapi sisi
    # karakter yang menghadap kamera masih gelap tanpa lampu ini.
    ffill = add_light(col, "FrontFill_Cool", "AREA", (0.0, 6.0, 3.2), 700, color=(0.88, 0.93, 1.0), size=8.0)
    point_at(ffill, (0.0, 0.5, 1.1))
    lights["front_fill"] = ffill

    # Cahaya dalam peti emas (nyala saat dibuka)
    chest_light = add_light(col, "ChestLight", "POINT", (0, Y_CHEST - 0.05, 0.95), 0.0, color=(1.0, 0.86, 0.45), radius=0.35)
    lights["chest"] = chest_light

    # Lampu langit-langit ruang tamu (0 -> 1800 saat twist)
    ceil = add_light(col, "LivingRoom_CeilingLight", "AREA", (0.0, Y_FINISH + 2.2, 4.05), 0.0,
                     color=(1.0, 0.94, 0.84), size=6.0)
    ceil.rotation_euler = (0, 0, 0)  # AREA default menghadap -Z (ke bawah) -> bagus
    lights["ceiling"] = ceil
    # lampu meja (hangat kecil) + fill ruang tamu
    lamp = add_light(col, "LivingRoom_LampLight", "POINT", (-4.9, Y_SOFA + 2.4, 1.8), 0.0, color=(1.0, 0.78, 0.5), radius=0.4)
    lights["lamp"] = lamp
    fill2 = add_light(col, "LivingRoom_Fill", "AREA", (2.0, 23.6, 3.8), 0.0, color=(1.0, 0.97, 0.92), size=5.0)
    fill2.rotation_euler = Euler((R(35), 0, 0), "XYZ")
    lights["room_fill"] = fill2
    return lights


def build_camera(sc, col):
    cd = bpy.data.cameras.new("MainCamera")
    cd.lens = 32.0
    cd.sensor_width = 36.0
    cam = bpy.data.objects.new("MainCamera", cd)
    col.objects.link(cam)
    cam.location = Vector((8, -6, 9))
    sc.camera = cam
    tgt = empty("CamTarget", (0, 8, 0), col=col, size=0.5)
    con = cam.constraints.new("TRACK_TO")
    con.target = tgt
    con.track_axis = "TRACK_NEGATIVE_Z"
    con.up_axis = "UP_Y"
    return cam, tgt


class CameraRig:
    def __init__(self, cam, tgt):
        self.cam, self.tgt = cam, tgt
        self.last_pos = Vector(cam.location)
        self.last_tgt = Vector(tgt.location)

    def key(self, frame, pos, tgt, interp="BEZIER", cut=False):
        frame = int(round(frame))
        if cut:
            # tahan nilai lama sampai frame-1 (CONSTANT), lalu pindah tajam di `frame`
            set_key(self.cam, "location", frame - 1, self.last_pos, "CONSTANT")
            set_key(self.tgt, "location", frame - 1, self.last_tgt, "CONSTANT")
        set_key(self.cam, "location", frame, Vector(pos), interp)
        set_key(self.tgt, "location", frame, Vector(tgt), interp)
        self.last_pos = Vector(pos)
        self.last_tgt = Vector(tgt)

    def hold(self, frame):
        frame = int(round(frame))
        set_key(self.cam, "location", frame, self.last_pos, "CONSTANT")
        set_key(self.tgt, "location", frame, self.last_tgt, "CONSTANT")


def setup_render(sc):
    # ---- engine: EEVEE Next (4.2+) atau EEVEE klasik (3.6 / 4.0-4.1) ----
    try:
        engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
    except Exception:
        engines = []
    if "BLENDER_EEVEE_NEXT" in engines:
        sc.render.engine = "BLENDER_EEVEE_NEXT"
    elif "BLENDER_EEVEE" in engines:
        sc.render.engine = "BLENDER_EEVEE"
    print("[render] engine:", sc.render.engine)

    sc.render.resolution_x = RES_X
    sc.render.resolution_y = RES_Y
    sc.render.resolution_percentage = 100
    sc.render.fps = FPS
    sc.render.fps_base = 1.0
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.image_settings.compression = 15

    ee = sc.eevee
    for attr, val in (("taa_render_samples", 32), ("use_shadows", True), ("use_gtao", True),
                      ("gtao_distance", 0.6), ("use_soft_shadows", True), ("use_ssr", True),
                      ("use_bloom", False), ("use_motion_blur", True), ("motion_blur_steps", 1),
                      ("shadow_cube_size", "1024"), ("shadow_cascade_size", "2048")):
        if hasattr(ee, attr):
            try:
                setattr(ee, attr, val)
            except Exception:
                pass
    sc.render.use_motion_blur = True
    sc.render.motion_blur_shutter = 0.35
    if hasattr(sc.render, "use_high_quality_normals"):
        sc.render.use_high_quality_normals = True

    # ---- color management ----
    try:
        sc.view_settings.view_transform = "AgX"
    except Exception:
        try:
            sc.view_settings.view_transform = "Filmic"
        except Exception:
            pass
    for look in ("AgX - Medium High Contrast", "AgX - Medium High Contrast Punchy", "Medium High Contrast"):
        try:
            sc.view_settings.look = look
            break
        except Exception:
            continue
    try:
        sc.view_settings.exposure = 0.0
        sc.view_settings.gamma = 1.0
    except Exception:
        pass

    # ---- compositor: Glare FOG_GLOW (pengganti bloom 4.2+) ----
    sc.use_nodes = True
    nt = sc.node_tree
    nt.nodes.clear()
    rl = nt.nodes.new("CompositorNodeRLayers"); rl.location = (-360, 0)
    glare = nt.nodes.new("CompositorNodeGlare"); glare.location = (-40, 0); glare.name = "BloomGlare"
    try:
        glare.glare_type = "FOG_GLOW"
    except Exception:
        pass
    for attr, val in (("threshold", 1.2), ("mix", 0.0), ("size", 7)):
        try:
            setattr(glare, attr, val)
        except Exception:
            pass
    try:
        glare.quality = "HIGH"
    except Exception:
        pass
    comp = nt.nodes.new("CompositorNodeComposite"); comp.location = (300, 0)
    try:
        nt.links.new(rl.outputs["Image"], glare.inputs["Image"])
        nt.links.new(glare.outputs["Image"], comp.inputs["Image"])
    except Exception as e:
        print("[warn] compositor link gagal:", e)


# --------------------------------------------------------------------------------------
# BUILD SCENE
# --------------------------------------------------------------------------------------
def build():
    sc = reset_scene()
    C_CHAR = new_collection("Characters")
    C_ARENA = new_collection("Arena")
    C_FX = new_collection("FX_Remote")
    C_LR = new_collection("LivingRoom")
    C_LIGHT = new_collection("Lights")
    C_CAM = new_collection("Camera")

    build_materials()

    # ---------- dunia & lantai ----------
    floor, floor_mat = build_floor(C_ARENA)
    world, world_bg = build_world(sc)

    # ---------- arena ----------
    hammers = []
    arena = build_arena(C_ARENA, hammers)
    chest = arena["chest"]
    lid_piv = arena["lid"]

    # ---------- ruang tamu ----------
    lr = build_living_room(C_LR)

    # ---------- karakter ----------
    budi_pal = dict(skin="budi_skin", torso="budi_torso", legs="budi_legs", sleeves=False)
    riko_pal = dict(skin="riko_skin", torso="riko_torso", legs="riko_legs", tie=True, sleeves=True, arms_skin="riko_skin")
    budi = RobloxCharacter("Budi", budi_pal, style="noob", col=C_CHAR)
    riko = RobloxCharacter("Riko", riko_pal, style="admin", col=C_CHAR)
    lay_pivot = build_sofa_riko(C_LR, riko)

    # ---------- remote TV di tangan kanan Budi ----------
    remote = build_remote(C_FX, budi.p["lower_arm_R"])

    # ---------- lampu, kamera, render ----------
    switch_f = beat(6, "switch", 0.45)
    lights = build_lights(C_LIGHT, switch_f)
    cam, cam_tgt = build_camera(sc, C_CAM)
    rig = CameraRig(cam, cam_tgt)
    setup_render(sc)

    # ==================================================================================
    # KUNCI TRANSFORMASI TWIST (Scene 6): lava -> karpet, dunia gelap -> terang, ruang tamu muncul
    # ==================================================================================
    ms = "nodes[\"MixShade\"].inputs[0].default_value"
    set_key(floor_mat.node_tree, ms, 0, 0.0, "CONSTANT")
    set_key(floor_mat.node_tree, ms, switch_f, 1.0, "CONSTANT")

    # world: ungu gelap -> hangat
    set_key(world.node_tree, "nodes[\"Background\"].inputs[\"Color\"].default_value", 0,
            (0.0055, 0.0022, 0.0135, 1.0), "CONSTANT")
    set_key(world.node_tree, "nodes[\"Background\"].inputs[\"Color\"].default_value", switch_f,
            (0.075, 0.062, 0.052, 1.0), "CONSTANT")
    set_key(world.node_tree, "nodes[\"Background\"].inputs[\"Strength\"].default_value", 0, 1.0, "CONSTANT")
    set_key(world.node_tree, "nodes[\"Background\"].inputs[\"Strength\"].default_value", switch_f, 0.75, "CONSTANT")

    # kompensasi exposure saat lampu 1800W menyala (tetap sesuai spesifikasi)
    try:
        set_key(sc.view_settings, "exposure", 0, 0.0, "CONSTANT")
        set_key(sc.view_settings, "exposure", switch_f, -1.75, "CONSTANT")
    except Exception as e:
        print("[warn] exposure keyframe:", e)

    # lampu langit-langit + lampu ruang tamu: 0 -> ON
    set_key(lights["ceiling"].data, "energy", 0, 0.0, "CONSTANT")
    set_key(lights["ceiling"].data, "energy", switch_f, 1800.0, "CONSTANT")
    set_key(lights["lamp"].data, "energy", 0, 0.0, "CONSTANT")
    set_key(lights["lamp"].data, "energy", switch_f, 160.0, "CONSTANT")
    set_key(lights["room_fill"].data, "energy", 0, 0.0, "CONSTANT")
    set_key(lights["room_fill"].data, "energy", switch_f, 420.0, "CONSTANT")
    # key light hangat sedikit diredupkan saat ruang tamu menyala, fill dingin dimatikan
    # (nilai dibaca dari lampu itu sendiri supaya tidak menduplikasi angka default)
    key_e0 = lights["key"].data.energy
    fill_e0 = lights["fill"].data.energy
    set_key(lights["key"].data, "energy", 0, key_e0, "CONSTANT")
    set_key(lights["key"].data, "energy", switch_f, round(key_e0 * 1.31, 2), "CONSTANT")
    set_key(lights["fill"].data, "energy", 0, fill_e0, "CONSTANT")
    set_key(lights["fill"].data, "energy", switch_f, round(fill_e0 * 0.125, 1), "CONSTANT")

    # lava glow mati saat twist
    for i, gl in enumerate(lights["lava_glows"]):
        gl_e0 = gl.data.energy
        set_key(gl.data, "energy", 0, gl_e0, "CONSTANT")
        set_key(gl.data, "energy", switch_f, 0.0, "CONSTANT")

    # ruang tamu (dinding, sofa, TV, dekor) -> hide_render sampai switch
    for ob in lr["objs"]:
        set_key(ob, "hide_render", 0, True, "CONSTANT")
        set_key(ob, "hide_render", switch_f, False, "CONSTANT")
        try:
            ob.hide_viewport = False
        except Exception:
            pass
    # Riko ikut tersembunyi sampai twist (root ada di dalam lay_pivot)
    for f in (0, switch_f):
        pass
    _hide_riko = list(iter_hierarchy(lay_pivot))
    # hanya root Riko yang perlu; anak-anak tetap ikut parent
    set_key(lay_pivot, "hide_render", 0, True, "CONSTANT")
    set_key(lay_pivot, "hide_render", switch_f, False, "CONSTANT")
    set_key(riko.root, "hide_render", 0, True, "CONSTANT")
    set_key(riko.root, "hide_render", switch_f, False, "CONSTANT")

    # ==================================================================================
    # KAMERA + KOREORAFI 7 ADEGAN
    # ==================================================================================
    choreography(sc, budi, riko, lay_pivot, remote, chest, lid_piv, hammers, lights, rig, switch_f)
    _finalize_root_locations(budi, rig)

    # frame 0: semua nilai awal beres
    sc.frame_set(0)
    bpy.context.view_layer.update()
    return sc, budi, riko, remote, chest, lid_piv, lights, rig


# --------------------------------------------------------------------------------------
# KOREORAFI
# --------------------------------------------------------------------------------------
def root_pos_at(budi, frame):
    """Perkiraan posisi root Budi pada `frame` (interpolasi linear antar-key).
    Dipakai untuk menaruh kamera supaya mengikuti Budi. Key CONSTANT "hold" (jarak <=2 frame)
    diabaikan supaya nilai di sela adegan tidak memantul."""
    v = [0.0, 0.0, 0.0]
    for fc in _fcurves_of(budi.root):
        if fc.data_path != "location" or not (0 <= fc.array_index < 3):
            continue
        kps = sorted(fc.keyframe_points, key=lambda k: k.co[0])
        if not kps:
            continue
        f = float(frame)
        if f <= kps[0].co[0]:
            v[fc.array_index] = kps[0].co[1]
            continue
        if f >= kps[-1].co[0]:
            v[fc.array_index] = kps[-1].co[1]
            continue
        for a, b in zip(kps, kps[1:]):
            if a.co[0] <= f <= b.co[0]:
                span = max(1e-6, b.co[0] - a.co[0])
                t = (f - a.co[0]) / span
                v[fc.array_index] = a.co[1] + (b.co[1] - a.co[1]) * t
                break
    return Vector(v)


def _finalize_root_locations(budi, rig):
    """Rapikan interpolasi key `location` milik budi.root setelah semua adegan dibuat.

    Aturan (per key, adegan ditentukan dari startFrame tiap adegan di SC):
      - "hold" 1-2 frame (jarak ke key berikutnya <= 2)            -> CONSTANT (snap cut)
      - key yang diikuti key milik adegan BERBEDA (teleport antar-adegan) -> CONSTANT,
        supaya Budi menunggu di posisi akhir adegannya lalu melompat (cut) di frame
        pertama adegan berikutnya -- bukan meluncur pelan keluar frame.
      - sisanya (termasuk key pertama adegan)                      -> BEZIER
    """
    starts = sorted(int(SC[i]["startFrame"]) for i in SC if i in SC)

    def scene_of(f):
        return max([k for k, st in enumerate(starts) if f >= st - 1] or [0])

    for fc in _fcurves_of(budi.root):
        if fc.data_path != "location":
            continue
        kps = sorted(fc.keyframe_points, key=lambda k: k.co[0])
        for i, kp in enumerate(kps):
            nxt = kps[i + 1] if i + 1 < len(kps) else None
            if nxt is None:
                continue
            f0, f1 = kp.co[0], nxt.co[0]
            if abs(f1 - f0) <= 2.0 or scene_of(f0) != scene_of(f1):
                kp.interpolation = "CONSTANT"
            else:
                kp.interpolation = "BEZIER"
        fc.update()


def choreography(sc, budi, riko, lay_pivot, remote, chest, lid_piv, hammers, lights, rig, switch_f):
    # ---------- helper umum ----------
    def hammer_anim(f0, f1, step=4):
        for h in hammers:
            piv = h["pivot"]
            for f in range(f0, f1 + 1, step):
                a = h["amp"] * math.sin(2 * math.pi * f / h["period"] + h["phase"])
                set_key(piv, "rotation_euler", f, Euler((0, a, 0), "XYZ"), "BEZIER")

    hammer_anim(0, TOTAL_FRAMES + 6, step=4)

    # FrontFill_Cool: menyala penuh saat obby (S1-S5), diredupkan saat ruang tamu menyala
    fsun = bpy.data.objects.get("FillSun_Left")
    if fsun is not None and hasattr(fsun.data, "energy"):
        fs_e0 = fsun.data.energy
        set_key(fsun.data, "energy", 0, fs_e0, "CONSTANT")
        set_key(fsun.data, "energy", switch_f, 0.0, "CONSTANT")

    ff = bpy.data.objects.get("FrontFill_Cool")
    if ff is not None and hasattr(ff.data, "energy"):
        ff_e0 = ff.data.energy
        set_key(ff.data, "energy", 0, ff_e0, "CONSTANT")
        set_key(ff.data, "energy", switch_f, 40, "CONSTANT")

    # ==================================================================================
    # SCENE 1 — Orbit-zoom arena, Budi lompat semangat & menunjuk ke depan
    # ==================================================================================
    # (Scene 1: Budi menghadap +Y, kamera mengorbit dari -Y jadi ia terlihat dari depan-belakang;
    #  FrontFill_Cool memastikan badannya tetap terbaca.)
    s1a, s1b = SC[1]["startFrame"], SC[1]["endFrame"]
    f_jump = beat(1, "budi_jump", 0.06)
    f_point = beat(1, "budi_point", 0.8)
    dur1 = s1b - s1a

    budi.place(y=0.0, x=0.0, z=0.0, yaw_deg=180.0, frame=0)
    budi.place(y=0.0, x=0.0, z=0.0, yaw_deg=180.0, frame=s1a)
    budi.set_face(0, "happy")
    budi.set_face(s1a, "happy")
    budi.set_sweat(0, False)
    anim_idle(budi, s1a, max(s1a + 4, f_jump - 8), amp=1.0)
    # lompat semangat (BACK)
    anim_jump(budi, f_jump, 20, height=0.45, base_y=0.0, tuck=False, squash_before=True, land_squash=0.12)
    anim_idle(budi, f_jump + 24, max(f_jump + 30, f_point - 12), amp=0.8)
    # menunjuk ke depan (tangan kanan lurus ke depan + badan sedikit maju)
    key_rot(budi.p["upper_arm_R"], f_point - 10, (R(4), 0, R(6)), "BEZIER")
    key_rot(budi.p["upper_arm_R"], f_point + 2, (R(-104), 0, R(6)), "BACK")
    key_rot(budi.p["lower_arm_R"], f_point + 2, (R(-6), 0, 0), "BEZIER")
    key_rot(budi.p["torso"], f_point + 2, (R(-6), 0, R(-14)), "BACK")
    key_rot(budi.p["head"], f_point + 2, (R(-8), 0, R(10)), "BACK")
    key_rot(budi.p["upper_arm_L"], f_point + 2, (R(16), 0, R(-26)), "BEZIER")
    key_loc(budi.p["pelvis"], f_point + 2, (0, 0, PELVIS_Z + 0.03), "BACK")
    key_loc(budi.p["pelvis"], f_point + 26, (0, 0, PELVIS_Z), "BEZIER")
    # tahan pose sampai akhir adegan
    for f in (s1b - 8, s1b):
        key_rot(budi.p["upper_arm_R"], f, (R(-100), 0, R(6)), "BEZIER")
        key_rot(budi.p["lower_arm_R"], f, (R(-8), 0, 0), "BEZIER")
    anim_blink(budi, s1a, s1b, spacing=78, offset=30)

    # kamera: orbit-zoom arena -> mendekat ke Budi (Budi tetap di frame sepanjang orbit)
    rig.key(s1a, (9.0, -7.0, 8.0), (0.0, 2.4, 0.6))
    rig.key(s1a + int(dur1 * 0.22), (7.6, -1.2, 6.4), (0.0, 2.0, 0.7))
    rig.key(s1a + int(dur1 * 0.48), (5.4, 2.2, 4.4), (0.0, 1.5, 0.85))
    rig.key(s1a + int(dur1 * 0.72), (3.7, 3.6, 2.9), (0.0, 1.0, 1.0))
    rig.key(s1a + int(dur1 * 0.88), (2.7, 3.7, 2.0), (0.0, 0.4, 1.02))
    rig.key(s1b - 2, (2.2, 3.1, 1.75), (0.0, 0.35, 1.05))

    # ==================================================================================
    # SCENE 2 — Lari ke balok cyan, terpeleset, gaya balet dadakan
    # ==================================================================================
    s2a, s2b = SC[2]["startFrame"], SC[2]["endFrame"]
    f_slip = beat(2, "slip", 0.78)
    f_ballet = beat(2, "ballet", 0.08)
    f_slip = min(f_slip, f_ballet - 20)
    y_start2, y_block = 0.9, Y_BLOCKS[0] - 0.15

    # lari
    budi.place(y=y_start2, x=0.0, z=0.0, yaw_deg=180.0, frame=s2a)
    budi.place(y=y_block, x=0.0, z=0.0, yaw_deg=180.0, frame=f_slip - 2, interp="BEZIER")
    set_key(budi.root, "location", s2a, Vector((0, y_start2, 0.0)), "CONSTANT")
    anim_run(budi, s2a, f_slip - 2, speed=1.0)
    budi.set_face(s2a, "determined")
    budi.set_sweat(s2a, False)

    # ---------- TERPELESET (35 derajat, satu kaki terangkat, tangan berputar) ----------
    slip_len = max(26, f_ballet - f_slip)
    key_loc(budi.root, f_slip, (0.0, y_block, 0.0), "BEZIER")
    set_key(budi.root, "rotation_quaternion", f_slip, RobloxCharacter.quat(180.0, 0.0, 0.0), "BEZIER")
    # badan miring 35 derajat (roll) + sedikit berputar
    set_key(budi.root, "rotation_quaternion", f_slip + 5, RobloxCharacter.quat(180.0, -6.0, 35.0), "BACK")
    key_loc(budi.root, f_slip + 5, (0.22, y_block + 0.30, 0.05), "BACK")
    budi.set_face(f_slip + 2, "panic", sweat=True)
    # satu kaki terangkat tinggi (kanan), kiri jadi tumpuan
    key_rot(budi.p["upper_leg_R"], f_slip + 4, (R(-92), 0, R(-20)), "BACK")
    key_rot(budi.p["lower_leg_R"], f_slip + 4, (R(74), 0, 0), "BACK")
    key_rot(budi.p["upper_leg_L"], f_slip + 4, (R(16), 0, 0), "BACK")
    key_rot(budi.p["lower_leg_L"], f_slip + 4, (R(14), 0, 0), "BEZIER")
    key_rot(budi.p["torso"], f_slip + 4, (R(-10), 0, R(22)), "BACK")
    key_rot(budi.p["head"], f_slip + 4, (R(-6), 0, R(-16)), "BACK")
    # kedua tangan berputar-putar panik (windmill di sekitar sumbu Y bahu)
    windmill(budi.p["upper_arm_L"], f_slip + 2, f_slip + slip_len + 6, turns=2.6, direction=1)
    windmill(budi.p["upper_arm_R"], f_slip + 2, f_slip + slip_len + 6, turns=2.6, direction=-1)
    key_rot(budi.p["lower_arm_L"], f_slip + 2, (R(-10), R(-20), 0), "BEZIER")
    key_rot(budi.p["lower_arm_R"], f_slip + 2, (R(-10), R(20), 0), "BEZIER")

    # pulih: berdiri lagi, tangan turun, wajah panic tetap sampai akhir adegan
    f_rec = min(f_slip + slip_len + 4, s2b - 14)
    set_key(budi.root, "rotation_quaternion", f_rec, RobloxCharacter.quat(180.0, 0.0, 0.0), "BACK")
    key_loc(budi.root, f_rec, (0.0, y_block + 0.45, 0.0), "BEZIER")
    key_rot(budi.p["upper_leg_R"], f_rec, (R(-14), 0, 0), "BEZIER")
    key_rot(budi.p["lower_leg_R"], f_rec, (R(16), 0, 0), "BEZIER")
    key_rot(budi.p["upper_leg_L"], f_rec, (R(4), 0, 0), "BEZIER")
    key_rot(budi.p["lower_leg_L"], f_rec, (R(4), 0, 0), "BEZIER")
    key_rot(budi.p["torso"], f_rec, (R(8), 0, 0), "BEZIER")
    key_rot(budi.p["head"], f_rec, (R(-4), 0, 0), "BEZIER")
    key_rot(budi.p["upper_arm_L"], f_rec, (R(60), R(-140), 0), "BEZIER")
    key_rot(budi.p["upper_arm_R"], f_rec, (R(60), R(140), 0), "BEZIER")
    # tangan kembali ke bawah
    key_rot(budi.p["upper_arm_L"], f_rec + 8, (R(4), 0, R(-8)), "BEZIER")
    key_rot(budi.p["upper_arm_R"], f_rec + 8, (R(4), 0, R(8)), "BEZIER")
    key_rot(budi.p["lower_arm_L"], f_rec + 8, (R(-10), 0, 0), "BEZIER")
    key_rot(budi.p["lower_arm_R"], f_rec + 8, (R(-10), 0, 0), "BEZIER")
    anim_idle(budi, f_rec + 10, s2b, amp=1.2)
    budi.set_face(s2b, "panic", sweat=True)
    anim_blink(budi, s2a, s2b, spacing=110, offset=20)

    # kamera scene 2: ikut dari kiri-depan mengikuti Budi yang lari, lalu zoom saat terpeleset.
    # Posisi kamera dihitung relatif terhadap posisi Budi pada frame kunci (lihat root_pos_at).
    s2_cam_keys = ((0.00, 2.4, -1.0, 2.5), (0.35, 2.3, -1.05, 2.35), (0.70, 2.15, -1.0, 2.15))
    for i, (frac, dx, dy, cz) in enumerate(s2_cam_keys):
        fk = int(s2a + (f_slip - s2a) * frac)
        yb = root_pos_at(budi, fk).y
        rig.key(fk, (-dx, yb + dy, cz), (0.0, yb + 0.45, 0.95), cut=(i == 0))
    rig.key(f_slip - 4, (-1.75, 6.6, 1.95), (0.05, 4.6, 0.95))
    rig.key(f_slip + 8, (-1.35, 6.9, 1.6), (0.15, 4.75, 1.0))
    rig.key(s2b - 2, (-1.25, 7.0, 1.55), (0.15, 4.8, 1.02))

    # ==================================================================================
    # SCENE 3 — 2 palu raksasa: nunduk di palu 1, lompat tinggi di palu 2
    # ==================================================================================
    s3a, s3b = SC[3]["startFrame"], SC[3]["endFrame"]
    f_duck = beat(3, "duck", 0.34)
    f_jump3 = beat(3, "jump", 0.62)
    f_whoosh = beat(3, "whoosh", 0.74)
    f_jump3 = max(f_jump3, f_duck + 34)
    y_s3, y_duck, y_jump_from, y_jump_to = 8.6, Y_HAMMER1 - 0.25, Y_HAMMER2 - 0.65, Y_HAMMER2 + 1.15

    budi.place(y=y_s3, x=0.0, z=0.0, yaw_deg=180.0, frame=s3a)
    set_key(budi.root, "location", s3a, Vector((0, y_s3, 0.0)), "CONSTANT")
    set_key(budi.root, "rotation_quaternion", s3a, RobloxCharacter.quat(180.0, 0.0, 0.0), "CONSTANT")
    budi.set_face(s3a, "determined")
    budi.set_sweat(s3a, False)

    # lari ke palu 1
    set_key(budi.root, "location", f_duck - 6, Vector((0, y_duck, 0.0)), "BEZIER")
    anim_run(budi, s3a, f_duck - 6, speed=1.05)

    # ---------- NUNDUK (jongkok rendah, squash) di palu 1 ----------
    f_duck_end = f_duck + 24
    # pelvis turun + lutut menekuk + torso membungkuk
    key_loc(budi.p["pelvis"], f_duck - 2, (0, 0, PELVIS_Z), "BEZIER")
    key_loc(budi.p["pelvis"], f_duck + 3, (0, 0, PELVIS_Z - 0.30), "BACK")
    key_loc(budi.p["pelvis"], f_duck_end + 2, (0, 0, PELVIS_Z - 0.26), "BEZIER")
    key_loc(budi.p["pelvis"], f_duck_end + 9, (0, 0, PELVIS_Z), "BACK")
    for side in ("L", "R"):
        key_rot(budi.p["upper_leg_" + side], f_duck - 2, (R(0), 0, 0), "BEZIER")
        key_rot(budi.p["upper_leg_" + side], f_duck + 3, (R(-74), 0, 0), "BACK")
        key_rot(budi.p["lower_leg_" + side], f_duck + 3, (R(104), 0, 0), "BACK")
        key_rot(budi.p["upper_leg_" + side], f_duck_end + 2, (R(-70), 0, 0), "BEZIER")
        key_rot(budi.p["lower_leg_" + side], f_duck_end + 2, (R(100), 0, 0), "BEZIER")
        key_rot(budi.p["upper_leg_" + side], f_duck_end + 9, (R(0), 0, 0), "BACK")
        key_rot(budi.p["lower_leg_" + side], f_duck_end + 9, (R(8), 0, 0), "BEZIER")
    key_rot(budi.p["torso"], f_duck + 3, (R(46), 0, 0), "BACK")
    key_rot(budi.p["head"], f_duck + 3, (R(-18), 0, 0), "BACK")
    key_rot(budi.p["upper_arm_L"], f_duck + 3, (R(-36), 0, R(-30)), "BACK")
    key_rot(budi.p["upper_arm_R"], f_duck + 3, (R(-36), 0, R(30)), "BACK")
    key_rot(budi.p["lower_arm_L"], f_duck + 3, (R(-56), 0, 0), "BACK")
    key_rot(budi.p["lower_arm_R"], f_duck + 3, (R(-56), 0, 0), "BACK")
    anim_squash_stretch(budi, f_duck + 3, -0.16, duration=16, easing="BACK")
    budi.set_face(f_duck, "determined")

    # lari lagi ke palu 2
    f_run3b = f_duck_end + 10
    key_loc(budi.root, f_duck_end + 8, (0, y_duck, 0.0), "BEZIER")
    key_loc(budi.root, f_jump3 - 2, (0, y_jump_from, 0.0), "BEZIER")
    key_rot(budi.p["torso"], f_run3b, (R(10), 0, 0), "BEZIER")
    key_rot(budi.p["upper_arm_L"], f_run3b, (R(0), 0, R(-8)), "BEZIER")
    key_rot(budi.p["upper_arm_R"], f_run3b, (R(0), 0, R(8)), "BEZIER")
    key_rot(budi.p["lower_arm_L"], f_run3b, (R(-60), 0, 0), "BEZIER")
    key_rot(budi.p["lower_arm_R"], f_run3b, (R(-60), 0, 0), "BEZIER")
    anim_run(budi, f_run3b, f_jump3 - 4, speed=1.1)

    # ---------- LOMPAT TINGGI di palu 2 (lutut tertekuk saat palu lewat di bawah) ----------
    jump_dur = max(26, min(f_whoosh - f_jump3 + 12, 36))
    f_land3 = anim_jump(budi, f_jump3, jump_dur, height=1.35, base_y=y_jump_from, y_to=y_jump_to,
                        tuck=True, squash_before=True, land_squash=0.20)
    budi.set_face(f_jump3, "determined")
    budi.set_face(f_land3 + 1, "happy")
    # setelah mendarat: idle di ujung jembatan
    key_rot(budi.p["torso"], f_land3 + 4, (R(4), 0, 0), "BEZIER")
    anim_idle(budi, f_land3 + 8, s3b, amp=1.1)
    anim_blink(budi, s3a, s3b, spacing=90, offset=16)

    # kamera scene 3: samping kiri, mengikuti Budi dari lari -> nunduk -> lompat -> mendarat.
    # (Kamera TIDAK boleh berada di belakang Budi: di S3 ia lari ke +Y, jadi kamera ikut
    #  bergerak ke +Y bersama target supaya Budi selalu di dalam frame.)
    rig.key(s3a, (-4.6, 6.9, 2.9), (0.0, 8.7, 1.0), cut=True)
    rig.key(f_duck - 10, (-4.35, 9.7, 2.9), (0.0, 11.35, 0.95))
    rig.key(f_duck + 8, (-4.05, 10.8, 2.6), (0.05, 12.15, 0.85))
    rig.key(f_duck_end + 12, (-4.35, 12.1, 2.85), (0.05, 13.65, 1.1))
    rig.key(f_jump3 - 4, (-4.5, 12.7, 3.0), (0.05, 14.35, 1.45))
    rig.key(f_jump3 + int(jump_dur * 0.5), (-4.6, 13.45, 3.2), (0.05, 15.25, 1.95))
    rig.key(f_land3 + 4, (-4.6, 14.6, 3.0), (0.05, 16.6, 1.25))
    rig.key(s3b - 2, (-4.4, 15.2, 2.9), (0.05, 17.2, 1.2))

    # ==================================================================================
    # SCENE 4 — Jembatan tipis: jalan super pelan, tangan merentang, keringat dingin
    # ==================================================================================
    s4a, s4b = SC[4]["startFrame"], SC[4]["endFrame"]
    f_sweat = beat(4, "sweat", 0.55)
    f_wob = beat(4, "wobble", 0.1)
    y_b0, y_b1 = Y_BRIDGE[0] - 0.55, Y_BRIDGE[-1] + 0.25

    budi.place(y=y_b0, x=0.0, z=0.0, yaw_deg=180.0, frame=s4a)
    set_key(budi.root, "location", s4a, Vector((0, y_b0, 0.0)), "CONSTANT")
    set_key(budi.root, "rotation_quaternion", s4a, RobloxCharacter.quat(180.0, 0.0, 0.0), "CONSTANT")
    budi.set_face(s4a, "panic", sweat=False)
    budi.set_sweat(f_sweat, True)
    # wajah panic sepanjang adegan
    budi.set_face(f_sweat, "panic", sweat=True)
    budi.set_face(f_wob, "panic", sweat=True)
    budi.set_face(s4b, "panic", sweat=True)

    # gerak maju super pelan (linear-ish)
    set_key(budi.root, "location", f_wob, Vector((0.0, y_b0 + (y_b1 - y_b0) * 0.32, 0.0)), "BEZIER")
    set_key(budi.root, "location", s4b - 4, Vector((0.0, y_b1, 0.0)), "BEZIER")
    anim_walk_slow(budi, s4a, s4b, step=3, period=44)
    # goyangan badan kiri-kanan (roll root) — tidak terlalu sering
    pt = 0
    for f in range(s4a + 6, s4b - 4, 22):
        roll = 5.5 if pt % 2 == 0 else -5.5
        set_key(budi.root, "rotation_quaternion", f, RobloxCharacter.quat(180.0, 0.0, roll), "SINE", easing="EASE_IN_OUT")
        pt += 1
    set_key(budi.root, "rotation_quaternion", s4b, RobloxCharacter.quat(180.0, 0.0, 0.0), "SINE")
    # keringat menetes (dua tetes turun lalu reset)
    for side, sgn in (("L", 1.0), ("R", -1.0)):
        sw = budi.face["sweat_" + side]
        set_key(sw, "location", f_sweat, Vector((0.30 * sgn, -0.02, 0.36)), "BEZIER")
        for k in range(0, 5):
            f0 = f_sweat + 2 + k * 26
            if f0 + 22 > s4b:
                break
            set_key(sw, "location", f0 + 20, Vector((0.30 * sgn, -0.04, 0.18)), "BEZIER")
            set_key(sw, "location", f0 + 22, Vector((0.30 * sgn, -0.02, 0.38)), "CONSTANT")
    anim_blink(budi, s4a, s4b, spacing=64, offset=12)

    # kamera close-up depan-samping: posisi relatif terhadap Budi (jarak ~2 satuan) supaya
    # ia TIDAK PERNAH keluar frame saat berjalan super pelan.
    for frac, y_off, cx, cz in ((0.00, 1.66, 1.75, 1.35), (0.28, 1.64, 1.72, 1.36),
                                (0.58, 1.62, 1.69, 1.38), (0.85, 1.60, 1.67, 1.36),
                                (0.985, 1.58, 1.64, 1.35)):
        fk = s4b - 2 if frac > 0.98 else int(s4a + (s4b - s4a) * frac)
        yb = root_pos_at(budi, fk).y
        rig.key(fk, (cx, yb + y_off, cz), (0.0, yb + 0.10, 1.06), cut=(frac == 0.0))

    # ==================================================================================
    # SCENE 5 — Lompat dramatis ke finish, buka peti emas, cahaya menyinari wajah
    # ==================================================================================
    s5a, s5b = SC[5]["startFrame"], SC[5]["endFrame"]
    f_jump5 = beat(5, "jump", 0.30)
    f_land5 = max(f_jump5 + 26, beat(5, "land", 0.62))
    f_open = beat(5, "open", 0.66)
    f_open = max(f_open, f_land5 + 14)
    y_s5 = y_b1
    y_land5 = Y_CHEST - 0.78

    budi.place(y=y_s5, x=0.0, z=0.0, yaw_deg=180.0, frame=s5a)
    set_key(budi.root, "location", s5a, Vector((0, y_s5, 0.0)), "CONSTANT")
    set_key(budi.root, "rotation_quaternion", s5a, RobloxCharacter.quat(180.0, 0.0, 0.0), "CONSTANT")
    budi.set_face(s5a, "determined", sweat=False)
    budi.set_sweat(s5a, False)

    # ancang-ancang kecil lalu lompat dramatis
    anim_idle(budi, s5a, max(s5a + 4, f_jump5 - 8), amp=0.8)
    jump5_dur = max(28, f_land5 - f_jump5)
    f_land5_actual = anim_jump(budi, f_jump5, jump5_dur, height=1.15, base_y=y_s5, y_to=y_land5,
                               tuck=True, squash_before=True, land_squash=0.22)
    budi.set_face(f_jump5, "determined", sweat=False)
    budi.set_face(f_land5_actual + 1, "happy", sweat=False)

    # idle singkat lalu mengulurkan kedua tangan membuka tutup peti
    f_reach0 = max(f_land5_actual + 8, f_open - 16)
    anim_idle(budi, f_land5_actual + 8, max(f_land5_actual + 10, f_reach0 - 2), amp=0.9)
    for side, sgn in (("L", -1.0), ("R", 1.0)):
        key_rot(budi.p["upper_arm_" + side], f_reach0, (R(6), 0, R(8 * sgn)), "BEZIER")
        key_rot(budi.p["upper_arm_" + side], f_open - 6, (R(-72), 0, R(-6 * sgn)), "BACK")
        key_rot(budi.p["lower_arm_" + side], f_open - 6, (R(-16), 0, 0), "BEZIER")
        key_rot(budi.p["upper_arm_" + side], f_open + 2, (R(-88), 0, R(-10 * sgn)), "BEZIER")
    key_rot(budi.p["torso"], f_open - 6, (R(12), 0, 0), "BACK")
    key_rot(budi.p["head"], f_open - 6, (R(10), 0, 0), "BACK")
    key_rot(budi.p["torso"], f_open + 6, (R(-4), 0, 0), "BACK")
    key_rot(budi.p["head"], f_open + 6, (R(-10), 0, 0), "BACK")
    key_loc(budi.p["pelvis"], f_open - 6, (0, 0, PELVIS_Z - 0.03), "BEZIER")
    key_loc(budi.p["pelvis"], f_open + 6, (0, 0, PELVIS_Z + 0.02), "BACK")

    # tutup peti terbuka (berengsel)
    set_key(lid_piv, "rotation_euler", 0, Euler((0, 0, 0), "XYZ"), "CONSTANT")
    set_key(lid_piv, "rotation_euler", f_open - 4, Euler((0, 0, 0), "XYZ"), "BEZIER")
    set_key(lid_piv, "rotation_euler", f_open + 10, Euler((R(-112), 0, 0), "XYZ"), "BACK")
    set_key(lid_piv, "rotation_euler", f_open + 18, Euler((R(-106), 0, 0), "XYZ"), "BEZIER")

    # cahaya peti menyala
    set_key(lights["chest"].data, "energy", 0, 0.0, "CONSTANT")
    set_key(lights["chest"].data, "energy", f_open - 2, 0.0, "BEZIER")
    set_key(lights["chest"].data, "energy", f_open + 8, 260.0, "BACK")
    set_key(lights["chest"].data, "energy", f_open + 26, 210.0, "BEZIER")
    # remote muncul di tangan saat peti dibuka
    set_key(remote, "scale", 0, Vector((0, 0, 0)), "CONSTANT")
    set_key(remote, "scale", f_open + 6, Vector((0, 0, 0)), "CONSTANT")
    set_key(remote, "scale", f_open + 7, Vector((1, 1, 1)), "BACK")

    # Budi menatap isi peti (happy) sampai akhir adegan
    budi.set_face(f_open + 2, "happy", sweat=False)
    budi.set_face(s5b, "happy", sweat=False)
    anim_blink(budi, f_land5_actual + 6, s5b, spacing=70, offset=20)
    # tahan pose tangan terbuka
    for side, sgn in (("L", -1.0), ("R", 1.0)):
        key_rot(budi.p["upper_arm_" + side], s5b, (R(-80), 0, R(-8 * sgn)), "BEZIER")
        key_rot(budi.p["lower_arm_" + side], s5b, (R(-20), 0, 0), "BEZIER")

    # kamera scene 5: dari samping-belakang melengkung ke depan menghadap wajah Budi + peti
    for i, (fk, dx, dy, cz, tdy, tz) in enumerate((
            (s5a, -3.0, -1.35, 2.15, 0.65, 1.05),
            (f_jump5, -3.15, -1.5, 2.35, 0.55, 1.25),
            (f_jump5 + int(jump5_dur * 0.5), -3.2, -1.6, 2.5, 0.35, 1.55),
            (f_land5_actual + 4, -2.7, 1.75, 2.05, -0.05, 1.1))):
        bp = root_pos_at(budi, fk)
        tx = -0.15 if i == 3 else 0.0
        rig.key(fk, (dx, bp.y + dy, cz), (tx, bp.y + tdy, tz), cut=(i == 0))
    rig.key(f_open - 8, (-2.35, 27.0, 1.78), (-0.2, 25.2, 1.02))
    rig.key(f_open + 12, (-2.05, 27.2, 1.62), (-0.25, 25.25, 1.0))
    rig.key(s5b - 2, (-1.95, 27.3, 1.56), (-0.28, 25.25, 1.02))

    # ==================================================================================
    # SCENE 6 — Angkat remote (derp), lalu KLIK: lampu nyala, ruang tamu muncul, lava -> karpet
    # ==================================================================================
    s6a, s6b = SC[6]["startFrame"], SC[6]["endFrame"]
    f_lift = beat(6, "lift_remote", 0.05)
    f_sw = switch_f

    # Budi berdiri di depan peti, masih memegang remote
    set_key(budi.root, "location", s6a, Vector((0, y_land5, 0.0)), "CONSTANT")
    set_key(budi.root, "rotation_quaternion", s6a, RobloxCharacter.quat(180.0, 0.0, 0.0), "CONSTANT")
    budi.set_face(s6a, "happy", sweat=False)
    budi.set_sweat(s6a, False)

    # angkat remote ke depan wajah dengan dua tangan
    f_lift2 = max(f_lift + 4, s6a + 4)
    key_rot(budi.p["upper_arm_R"], f_lift2, (R(-80), 0, R(-8)), "BEZIER")
    key_rot(budi.p["upper_arm_R"], f_lift2 + 8, (R(-108), 0, R(-26)), "BACK")
    key_rot(budi.p["lower_arm_R"], f_lift2, (R(-20), 0, 0), "BEZIER")
    key_rot(budi.p["lower_arm_R"], f_lift2 + 8, (R(-78), 0, R(-12)), "BACK")
    key_rot(budi.p["upper_arm_L"], f_lift2, (R(-80), 0, R(8)), "BEZIER")
    key_rot(budi.p["upper_arm_L"], f_lift2 + 8, (R(-100), 0, R(30)), "BACK")
    key_rot(budi.p["lower_arm_L"], f_lift2 + 8, (R(-74), 0, R(14)), "BACK")
    key_rot(budi.p["head"], f_lift2 + 6, (R(16), 0, R(0)), "BACK")
    key_rot(budi.p["torso"], f_lift2 + 6, (R(-4), 0, 0), "BACK")
    budi.set_face(f_lift2 + 4, "derp", sweat=False)
    budi.set_face(f_sw, "derp", sweat=False)

    # KLIK! Budi kaget sedikit (BACK) — lampu nyala
    k = f_sw + 2
    key_rot(budi.p["head"], k, (R(-8), 0, R(8)), "BACK")
    key_loc(budi.p["pelvis"], k, (0, 0, PELVIS_Z + 0.05), "BACK")
    anim_squash_stretch(budi, k, 0.10, duration=10, easing="BACK")
    key_loc(budi.p["pelvis"], k + 12, (0, 0, PELVIS_Z), "BEZIER")
    key_rot(budi.p["head"], k + 14, (R(14), 0, R(0)), "BEZIER")
    # tetap memegang remote sampai akhir adegan
    for side, sgn in (("L", 1.0), ("R", -1.0)):
        key_rot(budi.p["upper_arm_" + side], s6b, (R(-100), 0, R(28 * sgn)), "BEZIER")
        key_rot(budi.p["lower_arm_" + side], s6b, (R(-76), 0, R(14 * sgn)), "BEZIER")
    budi.set_face(s6b, "derp", sweat=False)
    anim_blink(budi, k + 16, s6b, spacing=64, offset=10)
    # idle halus setelah twist (mulai dari pelvis netral)
    for f in range(k + 20, s6b, 10):
        ph = 2 * math.pi * (f - k) / 70.0
        key_loc(budi.p["pelvis"], f, (0, 0, PELVIS_Z + 0.012 * math.sin(ph)))
        key_rot(budi.p["head"], f, (R(14) + R(2) * math.sin(ph), 0, R(3) * math.sin(ph * 0.5)))

    # kamera scene 6: close-up wajah + remote; setelah klik pull-back memperlihatkan ruangan
    rig.key(s6a, (-1.35, 25.95, 1.5), (0.0, 24.80, 1.24), cut=True)
    rig.key(f_lift2 + 10, (-1.25, 25.85, 1.48), (0.0, 24.79, 1.26))
    rig.key(f_sw - 2, (-1.2, 25.8, 1.48), (0.0, 24.79, 1.27))
    rig.key(f_sw + 18, (-2.7, 23.6, 2.2), (0.7, 26.0, 1.1))
    rig.key(s6b - 2, (-3.1, 23.2, 2.35), (0.95, 26.3, 1.05))

    # ==================================================================================
    # SCENE 7 — Pull-back ke Riko di sofa, cut ke Budi: beku 12 frame, lalu jatuh kaku (OOF)
    # ==================================================================================
    s7a, s7b = SC[7]["startFrame"], SC[7]["endFrame"]
    f_wave = beat(7, "riko_wave", 0.45)
    f_freeze = beat(7, "freeze", 0.0)
    f_fall = beat(7, "fall", 0.52)
    f_oof = beat(7, "oof", 0.72)
    f_fall = max(f_fall, f_freeze + 14)

    # Budi memegang remote, membeku dengan wajah derp
    X_FALL = -1.18
    set_key(budi.root, "location", s7a, Vector((0, y_land5, 0.0)), "CONSTANT")
    # pindah ke kiri tepat saat cut ke Budi (tidak terlihat karena cut)
    set_key(budi.root, "location", f_freeze - 2, Vector((0, y_land5, 0.0)), "CONSTANT")
    set_key(budi.root, "location", f_freeze - 1, Vector((X_FALL, y_land5, 0.0)), "CONSTANT")
    set_key(budi.root, "rotation_quaternion", s7a, RobloxCharacter.quat(180.0, 0.0, 0.0), "CONSTANT")
    set_key(budi.root, "rotation_quaternion", f_fall - 1, RobloxCharacter.quat(180.0, 0.0, 0.0), "CONSTANT")
    key_loc(budi.p["pelvis"], s7a, (0, 0, PELVIS_Z), "BEZIER")
    budi.set_face(s7a, "derp", sweat=False)
    budi.set_sweat(s7a, False)
    budi.set_face(f_oof - 2, "derp", sweat=False)

    # pose membeku: tangan masih memegang remote di depan dada, kaki lurus kaku
    for side, sgn in (("L", 1.0), ("R", -1.0)):
        key_rot(budi.p["upper_arm_" + side], s7a, (R(-100), 0, R(28 * sgn)), "BEZIER")
        key_rot(budi.p["lower_arm_" + side], s7a, (R(-76), 0, R(14 * sgn)), "BEZIER")
        key_rot(budi.p["upper_arm_" + side], f_fall, (R(-84), 0, R(18 * sgn)), "BEZIER")
        key_rot(budi.p["lower_arm_" + side], f_fall, (R(-52), 0, R(10 * sgn)), "BEZIER")
        key_rot(budi.p["upper_leg_" + side], s7a, (R(0), 0, 0), "BEZIER")
        key_rot(budi.p["lower_leg_" + side], s7a, (R(2), 0, 0), "BEZIER")
        key_rot(budi.p["upper_leg_" + side], f_fall, (R(0), 0, 0), "BEZIER")
        key_rot(budi.p["lower_leg_" + side], f_fall, (R(0), 0, 0), "BEZIER")
    key_rot(budi.p["torso"], s7a, (R(-2), 0, R(0)), "BEZIER")
    key_rot(budi.p["torso"], f_fall, (R(0), 0, 0), "BEZIER")
    key_rot(budi.p["head"], s7a, (R(12), 0, 0), "BEZIER")
    key_rot(budi.p["head"], f_fall, (R(-6), 0, 0), "BEZIER")

    # ---------- JATUH KAKU LURUS TENGKURAP KE DEPAN (rotasi X -90, BOUNCE) ----------
    fall_dur = max(9, min(14, f_oof - f_fall))
    f_hit = f_fall + fall_dur
    # rotasi dunia: pitch -90 (tengkurap, muka menghadap lantai)
    set_key(budi.root, "rotation_quaternion", f_fall, RobloxCharacter.quat(180.0, 0.0, 0.0), "BEZIER")
    set_key(budi.root, "rotation_quaternion", f_hit, RobloxCharacter.quat(180.0, -90.0, 0.0), "BOUNCE")
    # root tetap di tempat (pivot di telapak kaki), turunkan sedikit agar badan menempel lantai
    key_loc(budi.root, f_fall, (X_FALL, y_land5, 0.0), "BEZIER")
    key_loc(budi.root, f_hit, (X_FALL, y_land5 + 0.10, 0.16), "BOUNCE")
    # memantul kecil setelah menghantam lantai
    key_loc(budi.root, f_hit + 6, (X_FALL, y_land5 + 0.10, 0.19), "BEZIER")
    key_loc(budi.root, f_hit + 14, (X_FALL, y_land5 + 0.10, 0.16), "BEZIER")
    # squash saat menghantam
    anim_squash_stretch(budi, f_hit, -0.10, duration=10, easing="BOUNCE")
    # kepala terangkat sedikit setelah impact supaya wajah "X X" terlihat (komedi)
    key_rot(budi.p["neck"], f_fall, (R(0), 0, 0), "BEZIER")
    key_rot(budi.p["neck"], f_hit + 2, (R(-78), 0, 0), "BOUNCE")
    key_rot(budi.p["neck"], f_hit + 12, (R(-70), 0, 0), "BEZIER")
    key_rot(budi.p["head"], f_hit + 2, (R(10), 0, R(-14)), "BACK")
    # wajah: mata X X (oof) + mulut terbuka, keringat tidak muncul
    budi.set_face(f_hit - 1, "oof", sweat=False)
    budi.set_face(s7b, "oof", sweat=False)
    # tangan masih memegang remote saat tengkurap (ditekuk ke depan)
    for side, sgn in (("L", 1.0), ("R", -1.0)):
        key_rot(budi.p["upper_arm_" + side], f_hit, (R(-76), 0, R(30 * sgn)), "BOUNCE")
        key_rot(budi.p["lower_arm_" + side], f_hit, (R(-64), 0, R(10 * sgn)), "BEZIER")
        key_rot(budi.p["upper_arm_" + side], f_hit + 12, (R(-70), 0, R(34 * sgn)), "BEZIER")
    # kaki sedikit terangkat lalu jatuh (komedi)
    for side in ("L", "R"):
        key_rot(budi.p["lower_leg_" + side], f_hit, (R(14), 0, 0), "BOUNCE")
        key_rot(budi.p["lower_leg_" + side], f_hit + 10, (R(4), 0, 0), "BEZIER")

    # ---------- RIKO DI SOFA: rebahan santai + melambai ----------
    # pose kaki & tangan santai
    key_rot(riko.p["upper_leg_L"], 0, (R(-22), 0, R(-8)), "BEZIER")
    key_rot(riko.p["lower_leg_L"], 0, (R(34), 0, 0), "BEZIER")
    key_rot(riko.p["upper_leg_R"], 0, (R(-44), 0, R(14)), "BEZIER")
    key_rot(riko.p["lower_leg_R"], 0, (R(70), 0, 0), "BEZIER")
    key_rot(riko.p["upper_arm_L"], 0, (R(10), R(-46), 0), "BEZIER")
    key_rot(riko.p["lower_arm_L"], 0, (R(-30), 0, 0), "BEZIER")
    key_rot(riko.p["head"], 0, (R(6), 0, R(0)), "BEZIER")
    # tangan kanan terangkat melambai
    key_rot(riko.p["upper_arm_R"], 0, (R(20), R(150), R(0)), "BEZIER")
    key_rot(riko.p["lower_arm_R"], 0, (R(-10), R(40), 0), "BEZIER")
    f_wave0 = max(s7a + 4, f_wave - 12)
    key_rot(riko.p["upper_arm_R"], f_wave0, (R(20), R(150), R(0)), "BEZIER")
    wf = f_wave0
    sign = 1
    while wf < s7b - 6:
        wf += 8
        key_rot(riko.p["upper_arm_R"], wf, (R(20), R(150 + 26 * sign), R(0)), "SINE", easing="EASE_IN_OUT")
        key_rot(riko.p["lower_arm_R"], wf, (R(-10), R(40 + 30 * sign), 0), "SINE", easing="EASE_IN_OUT")
        sign *= -1
    # Riko tersenyum (tapi kacamata menutupi mata -> happy mouth)
    riko.set_face(0, "happy")

    # kamera scene 7: pull-back & pan ke sofa, lalu CUT ke Budi (beku) -> jatuh
    rig.key(s7a, (-3.1, 23.2, 2.35), (0.95, 26.3, 1.05), cut=True)
    rig.key(s7a + int((f_freeze - s7a) * 0.30), (-1.6, 22.6, 2.55), (1.5, 27.0, 1.0))
    rig.key(s7a + int((f_freeze - s7a) * 0.62), (0.6, 22.9, 2.5), (2.7, 27.6, 0.95))
    rig.key(f_freeze - 4, (1.1, 23.4, 2.35), (2.95, 27.6, 0.95))
    # ---------- CUT ke Budi (beku 12 frame) ----------
    rig.key(f_freeze - 3, (1.1, 23.4, 2.35), (2.95, 27.6, 0.95), interp="CONSTANT", cut=True)
    rig.key(f_freeze + 2, (-0.75, 26.25, 1.32), (-1.18, 24.88, 1.0))
    rig.key(f_fall - 2, (-0.72, 26.2, 1.3), (-1.18, 24.88, 0.98))
    # ---------- CUT ke low angle dari samping-kiri saat Budi jatuh ----------
    rig.key(f_fall - 3, (-0.72, 26.2, 1.3), (-1.18, 24.88, 0.98), interp="CONSTANT", cut=True)
    rig.key(f_fall, (-3.4, 21.9, 0.98), (-1.18, 24.95, 0.55))
    rig.key(f_hit + 2, (-3.2, 21.85, 0.86), (-1.18, 24.82, 0.45))
    rig.key(s7b - 2, (-3.1, 21.8, 0.8), (-1.18, 24.8, 0.42))

    # animasi idle Riko setelah twist (naik-turun nafas santai)
    for f in range(f_wave, s7b, 14):
        ph = 2 * math.pi * f / 80.0
        key_rot(riko.p["torso"], f, (R(2) * math.sin(ph), 0, 0), "BEZIER")
        key_rot(riko.p["head"], f, (R(6) + R(2) * math.sin(ph), 0, R(4) * math.sin(ph * 0.5)), "BEZIER")


def windmill(empty_obj, f0, f1, turns=2.0, direction=1, step=2, center=(0.0, 0.0)):
    """Putaran penuh lengan di sekitar sumbu Y bahu (panik / balet)."""
    total = max(1, f1 - f0)
    for f in range(int(f0), int(f1) + 1, step):
        k = (f - f0) / total
        a = 2 * math.pi * turns * k * direction
        key_rot(empty_obj, f, (R(center[0]), a, R(center[1])), "BEZIER")


# --------------------------------------------------------------------------------------
# RENDER 3 FRAME UJI
# --------------------------------------------------------------------------------------
def render_checks(sc):
    checks = [
        ("check-1-obby.png", max(1, SC[1]["startFrame"] + int(SC[1]["durationInFrames"] * 0.30)), "Arena Obby + lava"),
        ("check-2-chest.png", min(SC[5]["endFrame"] - 2, beat(5, "open", 0.66) + 12), "Peti emas terbuka"),
        ("check-3-twist.png", min(SC[7]["endFrame"] - 4, beat(7, "freeze", 0.0) - 8), "Riko di sofa (twist)"),
    ]
    # sampel lebih rendah supaya cepat (hanya untuk frame uji)
    old_samples = sc.eevee.taa_render_samples if hasattr(sc, "eevee") else 32
    try:
        if hasattr(sc.eevee, "taa_render_samples"):
            sc.eevee.taa_render_samples = 16
        for fname, frame, label in checks:
            sc.frame_set(int(frame))
            sc.render.filepath = str(OUT / fname)
            print("[check] render %s (frame %d) — %s" % (fname, frame, label))
            bpy.ops.render.render(write_still=True)
    finally:
        try:
            sc.eevee.taa_render_samples = old_samples
        except Exception:
            pass


def main():
    print("=" * 78)
    print("  BUILD BLENDER SCENE — Obby Tersusah Demi 1 Hal")
    print("  Blender:", bpy.app.version_string, "| totalFrames:", TOTAL_FRAMES, "| fps:", FPS)
    print("=" * 78)
    t0 = __import__("time").time()
    sc, budi, riko, remote, chest, lid_piv, lights, rig = build()
    print("[build] selesai dalam %.1fs — objek: %d, material: %d" % (
        __import__("time").time() - t0, len(bpy.data.objects), len(bpy.data.materials)))

    blend_path = BUILD / "budi_obby.blend"
    try:
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
        print("[save] %s" % blend_path)
    except Exception as e:
        print("[error] gagal simpan .blend:", e)

    if DO_CHECKS:
        try:
            render_checks(sc)
        except Exception as e:
            import traceback
            traceback.print_exc()
            print("[error] render check gagal:", e)
    print("[done]")


if __name__ == "__main__":
    main()
