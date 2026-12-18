"""hantu/kit.py — utilitas Blender (kompatibel 3.6 & 4.0-4.3+), tanpa bpy.ops.

Isi: material PBR (base color + rough/metal/coat/emission),
mesh builder (box/cyl/sphere/kapsul/ribbon), bevel 3 segmen + weighted normals,
helper keyframe (BEZIER/LINEAR/CONSTANT/BACK/BOUNCE), helper lampu & kamera.
"""
import math
import bpy
from mathutils import Vector, Euler

R = math.radians


# ------------------------------------------------------------------ material
def _hex(c):
    c = c.lstrip("#")
    out = []
    for i in (0, 2, 4):
        v = int(c[i:i + 2], 16) / 255.0
        out.append(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
    return (out[0], out[1], out[2], 1.0)


def _set(b, names, value):
    for n in names:
        if n in b.inputs:
            try:
                b.inputs[n].default_value = value
                return True
            except Exception:
                pass
    return False


def get_bsdf(m):
    m.use_nodes = True
    nt = m.node_tree
    for n in nt.nodes:
        if n.type == "BSDF_PRINCIPLED":
            return n
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    out = next((x for x in nt.nodes if x.type == "OUTPUT_MATERIAL"), None)
    if out is None:
        out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(b.outputs[0], out.inputs[0])
    return b


def mat(name, hexcol="#FFFFFF", rough=0.5, metal=0.0, coat=0.3, spec=0.5,
        emission=None, emit=0.0, noise=0.0, noise_scale=40.0):
    """Buat/ambil material PBR. noise>0 menambah bump halus (kain/kulit)."""
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = get_bsdf(m)
    col = _hex(hexcol)
    _set(b, ["Base Color"], col)
    _set(b, ["Roughness"], rough)
    _set(b, ["Metallic"], metal)
    _set(b, ["Specular IOR Level", "Specular"], spec)
    _set(b, ["Coat Weight", "Clearcoat"], coat)
    _set(b, ["Coat Roughness", "Clearcoat Roughness"], 0.08)
    if emission is not None or emit > 0:
        ec = _hex(emission or hexcol)
        _set(b, ["Emission Color", "Emission"], ec)
        _set(b, ["Emission Strength"], emit)
    if noise > 0 and nt.nodes.get("NoiseTex") is None:
        try:
            tex = nt.nodes.new("ShaderNodeTexNoise")
            tex.name = "NoiseTex"
            tex.inputs["Scale"].default_value = noise_scale
            tex.inputs["Detail"].default_value = 4.0
            bump = nt.nodes.new("ShaderNodeBump")
            bump.name = "BumpTex"
            bump.inputs["Strength"].default_value = noise
            nt.links.new(tex.outputs["Fac"], bump.inputs["Height"])
            nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
        except Exception:
            pass
    m.diffuse_color = col
    try:
        m.roughness = rough
        m.metallic = metal
    except Exception:
        pass
    return m


def emit_mat(name, hexcol="#FFFFFF", strength=8.0):
    return mat(name, hexcol, rough=0.25, coat=0.0, emission=hexcol, emit=strength)


# ------------------------------------------------------------------ mesh builders
def box_vf(sx, sy, sz):
    x, y, z = sx / 2.0, sy / 2.0, sz / 2.0
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z),
         (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def cyl_vf(radius, depth, segs=24, axis="Z", radius2=None, cap=True):
    r2 = radius if radius2 is None else radius2
    h = depth / 2.0
    v = []
    for i in range(segs):
        a = 2 * math.pi * i / segs
        v.append((math.cos(a) * radius, math.sin(a) * radius, -h))
    for i in range(segs):
        a = 2 * math.pi * i / segs
        v.append((math.cos(a) * r2, math.sin(a) * r2, h))
    f = []
    for i in range(segs):
        j = (i + 1) % segs
        f.append((i, j, segs + j, segs + i))
    if cap:
        f.append(tuple(reversed(range(segs))))
        f.append(tuple(range(segs, 2 * segs)))
    if axis == "Y":
        v = [(x, z, -y) for (x, y, z) in v]
        f = [tuple(reversed(q)) for q in f]
    elif axis == "X":
        v = [(z, y, -x) for (x, y, z) in v]
        f = [tuple(reversed(q)) for q in f]
    return v, f


def sph_vf(radius, rings=14, segs=20, scale=(1, 1, 1)):
    v = []
    for r in range(rings + 1):
        phi = math.pi * r / rings
        for s in range(segs):
            th = 2 * math.pi * s / segs
            v.append((math.sin(phi) * math.cos(th) * radius * scale[0],
                      math.sin(phi) * math.sin(th) * radius * scale[1],
                      math.cos(phi) * radius * scale[2]))
    f = []
    for r in range(rings):
        for s in range(segs):
            a = r * segs + s
            b = r * segs + (s + 1) % segs
            c = (r + 1) * segs + (s + 1) % segs
            d = (r + 1) * segs + s
            f.append((a, b, c, d))
    return v, f


def capsule_vf(radius, length, rings=4, segs=16, axis="Z"):
    """kapsul: silinder + dua hemisfer (untuk lengan/kaki bulat ala Roblox R15)."""
    half = max(0.0, length / 2.0 - radius)
    v, f = [], []
    # ring di sepanjang sumbu Z: dari -half-radius .. half+radius
    rows = []
    for i in range(rings + 1):                       # hemisfer bawah
        t = i / rings
        ang = -math.pi / 2 + t * (math.pi / 2)
        rows.append((math.cos(ang) * radius, -half + math.sin(ang) * radius))
    for i in range(rings + 1):                       # hemisfer atas
        t = i / rings
        ang = t * (math.pi / 2)
        rows.append((math.cos(ang) * radius, half + math.sin(ang) * radius))
    for (rr, zz) in rows:
        for s in range(segs):
            a = 2 * math.pi * s / segs
            v.append((math.cos(a) * rr, math.sin(a) * rr, zz))
    n = len(rows)
    for r in range(n - 1):
        for s in range(segs):
            a = r * segs + s
            b = r * segs + (s + 1) % segs
            c = (r + 1) * segs + (s + 1) % segs
            d = (r + 1) * segs + s
            f.append((a, b, c, d))
    # tutup
    f.append(tuple(range(segs)))
    f.append(tuple(reversed(range((n - 1) * segs, n * segs))))
    if axis == "Y":
        v = [(x, z, -y) for (x, y, z) in v]
        f = [tuple(reversed(q)) for q in f]
    elif axis == "X":
        v = [(z, y, -x) for (x, y, z) in v]
        f = [tuple(reversed(q)) for q in f]
    return v, f


def ribbon_vf(radius, thickness, deg0, deg1, depth, steps=14):
    """pita melengkung di bidang XZ (senyum / alis)."""
    inner, outer = radius - thickness / 2.0, radius + thickness / 2.0
    half = depth / 2.0
    v, f = [], []
    for i in range(steps + 1):
        a = R(deg0 + (deg1 - deg0) * i / steps)
        cx, cz = math.cos(a), math.sin(a)
        for (rr, yy) in ((outer, -half), (outer, half), (inner, half), (inner, -half)):
            v.append((cx * rr, yy, cz * rr))
    for i in range(steps):
        b0, b1 = i * 4, (i + 1) * 4
        for k in range(4):
            k2 = (k + 1) % 4
            f.append((b0 + k, b1 + k, b1 + k2, b0 + k2))
    f.append((0, 1, 2, 3))
    n = steps * 4
    f.append((n + 3, n + 2, n + 1, n))
    return v, f


def mesh_obj(name, v, f, material=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1),
             parent=None, col=None, smooth=True, bevel=0.0, bevel_segs=3):
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f)
    me.update()
    ob = bpy.data.objects.new(name, me)
    (col or bpy.context.scene.collection).objects.link(ob)
    if material is not None:
        me.materials.append(material)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    if parent is not None:
        ob.parent = parent
    ob.location = Vector(loc)
    ob.rotation_euler = Euler(rot, "XYZ")
    ob.scale = Vector(scale)
    if bevel and bevel > 0 and ob.type == "MESH":
        md = ob.modifiers.new("Bevel", "BEVEL")
        md.width = bevel
        md.segments = bevel_segs
        md.limit_method = "ANGLE"
        md.angle_limit = R(40)
        try:
            wn = ob.modifiers.new("WeightedNormal", "WEIGHTED_NORMAL")
            wn.keep_sharp = True
            wn.weight = 50
        except Exception:
            pass
    return ob


def add_bevel(ob, width=0.03, segs=3, angle=40.0):
    if ob.type != "MESH":
        return
    md = ob.modifiers.new("Bevel", "BEVEL")
    md.width = width
    md.segments = segs
    md.limit_method = "ANGLE"
    md.angle_limit = R(angle)
    try:
        wn = ob.modifiers.new("WeightedNormal", "WEIGHTED_NORMAL")
        wn.keep_sharp = True
        wn.weight = 50
    except Exception:
        pass


def box(name, size, loc=(0, 0, 0), material=None, rot=(0, 0, 0), parent=None, col=None,
        bevel=0.03, segs=3, smooth=True, scale=(1, 1, 1)):
    v, f = box_vf(*size)
    return mesh_obj(name, v, f, material, loc, rot, scale, parent, col, smooth,
                    min(bevel, min(size) * 0.45) if bevel else 0.0, segs)


def cyl(name, radius, depth, loc=(0, 0, 0), material=None, axis="Z", rot=(0, 0, 0),
        parent=None, col=None, segs=20, radius2=None, bevel=0.0, scale=(1, 1, 1), smooth=True):
    v, f = cyl_vf(radius, depth, segs, axis, radius2)
    return mesh_obj(name, v, f, material, loc, rot, scale, parent, col, smooth, bevel, 3)


def sph(name, radius, loc=(0, 0, 0), material=None, scale=(1, 1, 1), rot=(0, 0, 0),
        parent=None, col=None, rings=12, segs=16, bevel=0.0, smooth=True):
    v, f = sph_vf(radius, rings, segs, scale)
    return mesh_obj(name, v, f, material, loc, rot, (1, 1, 1), parent, col, smooth, bevel, 2)


def capsule(name, radius, length, loc=(0, 0, 0), material=None, axis="Z", rot=(0, 0, 0),
            parent=None, col=None, rings=4, segs=14, bevel=0.0):
    v, f = capsule_vf(radius, length, rings, segs, axis)
    return mesh_obj(name, v, f, material, loc, rot, (1, 1, 1), parent, col, True, bevel, 2)


def ribbon(name, radius, thickness, deg0, deg1, depth, loc=(0, 0, 0), material=None,
           rot=(0, 0, 0), parent=None, col=None):
    v, f = ribbon_vf(radius, thickness, deg0, deg1, depth)
    return mesh_obj(name, v, f, material, loc, rot, (1, 1, 1), parent, col, True, 0.0, 2)


def empty(name, loc=(0, 0, 0), parent=None, col=None, size=0.15):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = size
    e.empty_display_type = "PLAIN_AXES"
    (col or bpy.context.scene.collection).objects.link(e)
    e.location = Vector(loc)
    if parent is not None:
        e.parent = parent
    return e


# ------------------------------------------------------------------ animasi keyframe
def _fcurves(idblock):
    try:
        if idblock.animation_data and idblock.animation_data.action:
            return list(idblock.animation_data.action.fcurves)
        if hasattr(idblock, "node_tree") and idblock.node_tree and idblock.node_tree.animation_data \
           and idblock.node_tree.animation_data.action:
            return list(idblock.node_tree.animation_data.action.fcurves)
    except Exception:
        pass
    return []


def action_fcurves(action):
    """Ambil semua fcurve dari Action — kompatibel Blender 3.x/4.x (legacy) dan 4.4+/5.x (layered action)."""
    if action is None:
        return []
    try:
        fcs = list(action.fcurves)
        if fcs:
            return fcs
    except Exception:
        pass
    out = []
    try:
        slots = list(action.slots) if hasattr(action, "slots") else []
        for layer in action.layers:
            for strip in layer.strips:
                for slot in slots:
                    try:
                        cb = strip.channelbag(slot)
                    except Exception:
                        cb = None
                    if cb is not None:
                        out.extend(list(cb.fcurves))
    except Exception:
        pass
    return out


def _set_interp_fcurves(anim_data, data_path, frame, interp, index=-1):
    if anim_data is None or anim_data.action is None:
        return
    for fc in action_fcurves(anim_data.action):
        if fc.data_path != data_path:
            continue
        if index >= 0 and fc.array_index != index:
            continue
        for kp in fc.keyframe_points:
            if abs(kp.co.x - frame) < 0.01:
                kp.interpolation = interp


def key(idblock, data_path, frame, value, interp="BEZIER", index=-1):
    """Set nilai + keyframe + paksa interpolasi (BEZIER/LINEAR/CONSTANT/BACK/BOUNCE)."""
    frame = int(round(frame))
    try:
        cur = getattr(idblock, data_path)
        if index >= 0:
            cur[index] = value
        else:
            try:
                setattr(idblock, data_path, value)
            except Exception:
                # Vector/Euler: salin per komponen
                n = len(cur)
                for i in range(min(n, len(value))):
                    cur[i] = value[i]
    except Exception:
        pass
    ad = getattr(idblock, "animation_data", None)
    if ad is None:
        try:
            ad = idblock.animation_data_create()
        except Exception:
            ad = None
    try:
        idblock.keyframe_insert(data_path=data_path, frame=frame, index=index)
        _set_interp_fcurves(ad, data_path, frame, interp, index)
        return
    except Exception:
        pass
    # fallback (mis. node_tree): coba tanpa index lalu set manual
    try:
        idblock.keyframe_insert(data_path=data_path, frame=frame)
        _set_interp_fcurves(ad, data_path, frame, interp, index)
    except Exception:
        pass


def key_loc(ob, frame, loc, interp="BEZIER"):
    key(ob, "location", frame, Vector(loc), interp)


def key_rot(ob, frame, rot, interp="BEZIER"):
    key(ob, "rotation_euler", frame, Euler(rot, "XYZ"), interp)


def key_scale(ob, frame, s, interp="BEZIER"):
    key(ob, "scale", frame, Vector(s), interp)


def key_vis(ob, frame, visible, interp="CONSTANT"):
    key(ob, "hide_render", frame, (not visible), interp)
    key(ob, "hide_viewport", frame, (not visible), interp)


# ------------------------------------------------------------------ lampu & kamera
def add_light(col, name, ltype, loc, energy, color=(1, 1, 1), size=1.0, rot=(0, 0, 0), radius=0.3):
    ld = bpy.data.lights.new(name, ltype)
    ld.energy = energy
    ld.color = color
    try:
        if ltype == "AREA":
            ld.size = size
        elif ltype in ("POINT", "SPOT"):
            ld.shadow_soft_size = radius
    except Exception:
        pass
    ob = bpy.data.objects.new(name, ld)
    (col or bpy.context.scene.collection).objects.link(ob)
    ob.location = Vector(loc)
    ob.rotation_euler = Euler(rot, "XYZ")
    return ob


def look_at(ob, target):
    """Arahkan objek (kamera/lampu) ke target memakai constraint TRACK_TO (tanpa operator)."""
    t = bpy.data.objects.get("_AimTarget")
    if t is None:
        t = bpy.data.objects.new("_AimTarget", None)
        bpy.context.scene.collection.objects.link(t)
    t.location = Vector(target)
    c = ob.constraints.new("TRACK_TO")
    c.target = t
    c.track_axis = "TRACK_NEGATIVE_Z"
    c.up_axis = "UP_Y"
    return c


def kick(ot, frame, amount=0.055, dur=6, interp="BACK"):
    """Lompatan halus (squash & stretch) pada root saat bicara/aksi."""
    frame = int(round(frame))
    cur = Vector(ot.scale)
    key(ot, "scale", frame - 1, cur, "CONSTANT")
    key(ot, "scale", frame, Vector((cur.x * (1 - amount), cur.y * (1 - amount), cur.z * (1 + amount))), "BEZIER")
    key(ot, "scale", frame + dur, cur, interp)


def key_node(idblock, data_path, frame, value, interp="BEZIER"):
    """Keyframe pada property node_tree (mis. emission strength). idblock = node_tree."""
    frame = int(round(frame))
    nt = idblock
    # path: nodes["Nama"].inputs["Socket"].default_value
    try:
        import re as _re
        m = _re.match(r'nodes\["(.+?)"\]\.inputs\["(.+?)"\]\.default_value$', data_path)
        if m:
            node = nt.nodes.get(m.group(1))
            if node is not None and m.group(2) in node.inputs:
                node.inputs[m.group(2)].default_value = value
                node.inputs[m.group(2)].keyframe_insert("default_value", frame=frame)
                ad = nt.animation_data
                if ad is not None and ad.action is not None:
                    for fc in action_fcurves(ad.action):
                        if fc.data_path == data_path:
                            for kp in fc.keyframe_points:
                                if abs(kp.co.x - frame) < 0.01:
                                    kp.interpolation = interp
                return True
    except Exception as e:
        print("[kit] key_node gagal:", data_path, e)
    return False
