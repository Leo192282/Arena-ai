#!/usr/bin/env python3
"""Builds story.json for lonceng-badai: 67 shots over the 49 sentences.

Run: python3 make_story.py   (needs words.json from align.py)
Cues are word indices from script.txt; vfx local frames come from words.json times.
Staging follows lab/lessons.md: alive faces, real travel, push-ins 15-25% (close-ups <=8%),
filled frames, day haze, night flames <=3, sound pack placement per sfx/usage.md.
"""
import json, os, math, copy

HERE = os.path.dirname(os.path.abspath(__file__))
words = json.load(open(os.path.join(HERE, "words.json"), encoding="utf-8"))["words"]

def tf(i):  # frame of word i
    return round(words[i]["t"] * 30)

# ---------------------------------------------------------------- cameras
def _pos(sx, sz, ang, d, h):
    a = math.radians(ang)
    return [round(sx + math.sin(a) * d, 2), h, round(sz + math.cos(a) * d, 2)]

def cam(sx, sz, ang=0.0, dist=12.0, ty=4.0, push=0.23, h=4.3, fov=47, ease="linear", target=None,
        drift=7.0):
    """push-in PLUS a lateral orbit (drift degrees) so every frame keeps changing"""
    t = target if target else [sx, ty, sz]
    return {"fov": fov, "keys": [
        {"u": 0, "pos": _pos(sx, sz, ang, dist, h), "target": t},
        {"u": 1, "pos": _pos(sx, sz, ang + drift, dist * (1 - push), h), "target": t, "ease": ease}]}

def med(sx, sz, ang=0.0, push=0.22, **kw):
    d = {"dist": 12.0, "ty": 4.0, "h": 4.3, "drift": 11.0}
    d.update(kw)
    return cam(sx, sz, ang, push=push, **d)

def close(sx, sz, ang=0.0, push=0.08, **kw):
    # close-up: target y 4.6-4.8, distance 7.5-8.5, small push so the head stays whole
    d = {"dist": 8.0, "ty": 4.7, "h": 4.6, "drift": 6.0}
    d.update(kw)
    return cam(sx, sz, ang, push=push, **d)

def wide(sx, sz, ang=0.0, push=0.2, h=8.0, dist=27.0, ty=3.4, **kw):
    d = {"dist": dist, "ty": ty, "h": h, "drift": 12.0}
    d.update(kw)
    return cam(sx, sz, ang, push=push, **d)

def whip(sx, sz, ang=0.0, dist=12.0, ty=4.0, h=4.3, side=7.0, fov=47):
    """whip-in: already swinging on frame -1, lands on the subject by f4, then creeps + orbits"""
    subj = [sx, ty, sz]
    return {"fov": fov, "keys": [
        {"f": -1, "pos": _pos(sx + side, sz, ang, dist, h), "target": [sx + side + 6, ty, sz]},
        {"f": 4, "pos": _pos(sx, sz, ang, dist, h), "target": subj, "ease": "easeOutCubic"},
        {"u": 1, "pos": _pos(sx, sz, ang + 9, dist * 0.84, h), "target": subj, "ease": "linear"}]}

def track(sx, sz, dx, dz, ang=0.0, dist=12.0, ty=4.0, h=4.3, push=0.12, fov=47):
    """camera travels with a walker: both keys move by the same delta"""
    p0 = _pos(sx, sz, ang, dist, h)
    p1 = _pos(sx + dx, sz + dz, ang, dist * (1 - push), h)
    return {"fov": fov, "keys": [
        {"u": 0, "pos": p0, "target": [sx, ty, sz]},
        {"u": 1, "pos": p1, "target": [sx + dx, ty, sz + dz], "ease": "linear"}]}

# ---------------------------------------------------------------- scenes
KITCHEN_LIGHTS = {"lights": {"hemi": {"sky": "#e6ddd2", "ground": "#8a7a6a", "intensity": 1.9},
                             "key": {"color": "#fff0dc", "intensity": 1.8, "from": [0.5, 0.8, 0.7], "shadow": True}}}
DAY_HAZE = {"fog": {"color": "#c4d2ec", "density": 0.0028},
            "post": {"toneMapping": "none", "exposure": 1.1,
                     "bloom": {"strength": 0.18, "radius": 0.6, "threshold": 0.95},
                     "grade": {"saturation": 1.04, "contrast": 1.0, "lift": [0, 0, 0],
                               "gain": [1.05, 1.0, 0.95], "gamma": 1, "vignette": 0}}}
STORM_SKY = {"sky": {"top": "#141018", "horizon": "#2a2030", "gradientHeight": 0.5, "haze": "#2a2030",
                     "hazeHeight": 0.04, "cloudLight": "#4a4452", "cloudDark": "#16121c",
                     "cloudCover": 0.95, "cloudScale": 1.4, "cloudSeed": 5}}
STORM_FOG = {"fog": {"color": "#2a2432", "density": 0.007}}
STORM_LIGHTS = {"lights": {"hemi": {"sky": "#3a3648", "ground": "#141018", "intensity": 0.7},
                           "key": {"color": "#aab4d0", "intensity": 1.2, "from": [-0.3, 0.6, 0.8], "shadow": True}}}
STORM_POST = {"post": {"toneMapping": "none", "exposure": 0.9,
                       "bloom": {"strength": 0.35, "radius": 0.7, "threshold": 0.9},
                       "ao": {"radius": 1.5, "intensity": 1},
                       "grade": {"saturation": 0.9, "contrast": 1.05, "lift": [0, 0, 0],
                                 "gain": [0.95, 0.97, 1.05], "gamma": 1, "vignette": 0.1}}}
STORM = {**STORM_SKY, **STORM_FOG, **STORM_LIGHTS, **STORM_POST}
PREVIEW = {  # day turning to the storm's face for the warning shot
    "sky": {"top": "#3c4258", "horizon": "#586078", "gradientHeight": 0.35, "haze": "#586078",
            "hazeHeight": 0.04, "cloudLight": "#9aa2b4", "cloudDark": "#333a4c",
            "cloudCover": 0.9, "cloudScale": 1.3, "cloudSeed": 7},
    "fog": {"color": "#5a6278", "density": 0.005},
    "lights": {"hemi": {"sky": "#6a7288", "ground": "#3a3e4c", "intensity": 0.8},
               "key": {"color": "#c8cede", "intensity": 1.4, "from": [-0.6, 0.7, 0.4], "shadow": True}}}
NIGHT_SKY_CLEAR = {"sky": {"top": "#1c1014", "horizon": "#5a3026", "gradientHeight": 0.5, "haze": "#603428",
                          "hazeHeight": 0.03, "cloudLight": "#6a372c", "cloudDark": "#241416",
                          "cloudCover": 0.08, "cloudScale": 1, "cloudSeed": 3}}
# golden late afternoon for the coda: warm + a stop darker so the video's arc ends warm and low
GOLDEN = {
    "sky": {"top": "#6a74a8", "horizon": "#f0c8a0", "gradientHeight": 0.3, "haze": "#f2cca8",
            "hazeHeight": 0.045, "cloudLight": "#ffe6cc", "cloudDark": "#b09a94",
            "cloudCover": 0.3, "cloudScale": 1.1, "cloudSeed": 4},
    "fog": {"color": "#e8c4a0", "density": 0.0045},
    "lights": {"hemi": {"sky": "#ffe4d0", "ground": "#7a6252", "intensity": 0.85},
               "key": {"color": "#ffcf9e", "intensity": 2.4, "from": [-0.8, 0.4, 0.45], "shadow": True}},
    "post": {"toneMapping": "none", "exposure": 0.92,
             "bloom": {"strength": 0.3, "radius": 0.6, "threshold": 0.92},
             "ao": {"radius": 1.2, "intensity": 1},
             "grade": {"saturation": 1.05, "contrast": 1.0, "lift": [0, 0, 0],
                       "gain": [1.13, 0.99, 0.85], "gamma": 1, "vignette": 0.08}}}

BELL = {"type": "props", "items": [
    {"shape": "box", "pos": [4.5, 2.7, -12], "size": [0.7, 5.4, 0.7], "color": "#4a3526"},
    {"shape": "box", "pos": [8.5, 2.7, -12], "size": [0.7, 5.4, 0.7], "color": "#4a3526"},
    {"shape": "box", "pos": [6.5, 5.7, -12], "size": [5.2, 0.7, 0.9], "color": "#4a3526"},
    {"shape": "cyl", "pos": [6.5, 4.4, -12], "size": [1.2, 1.8], "color": "#c9a227", "glow": 0.15},
    {"shape": "box", "pos": [6.5, 2.3, -12], "size": [0.18, 4.0, 0.18], "color": "#1c1c22"}]}
STALLS = {"type": "props", "items": [
    {"shape": "box", "pos": [-13, 1.6, 6], "size": [5, 3.2, 3.4], "color": "#b3541e"},
    {"shape": "box", "pos": [-14, 1.4, -8], "size": [4.6, 2.8, 3.2], "color": "#2a8f8f"},
    {"shape": "box", "pos": [12, 1.5, -9], "size": [5, 3, 3.4], "color": "#c9a227"}]}
FALLEN = {"type": "props", "items": [
    {"shape": "box", "pos": [1.5, 0.9, 3], "size": [5.4, 2.6, 3.2], "color": "#b3541e", "rotZ": 0.45}]}

def rain_vfx(cam0):
    # thinner and pushed away from the lens so faces stay readable behind it
    return {"type": "rain", "count": 1500, "box": [46, 26, 36],
            "centre": [round(cam0[0], 1), 9, round(cam0[2] - 11, 1)], "length": 11, "opacity": 0.3}

EMBERS = {"type": "embers", "count": 220, "box": [46, 16, 40], "centre": [0, 9, -6], "size": 0.16, "gain": 1.2}

SCENES = {
    "aerial":      {"set": "aerialKingdoms", "look": "DAY_SUN",
                    "shadow": {"focus": [0, 0, -600], "extent": 700}},
    "plazaDay":    {"set": "tabletPlaza", "look": "DAY_SUN", "lookOverrides": DAY_HAZE,
                    "shadow": {"focus": [0, 0, -8], "extent": 46}},
    "streetDay":   {"set": "fireStreet", "look": "DAY_SUN", "lookOverrides": DAY_HAZE,
                    "shadow": {"focus": [-2, 0, -10], "extent": 50}},
    "streetDusk":  {"set": "fireStreet", "look": "DUSK_MAGENTA", "setParams": {"houses": {"lit": 0.5}},
                    "shadow": {"focus": [-2, 0, -10], "extent": 50}},
    "preview":     {"set": "fireStreet", "look": "DAY_SUN", "lookOverrides": PREVIEW,
                    "shadow": {"focus": [-2, 0, -12], "extent": 55}},
    "kitchen":     {"set": "kitchen", "look": "INTERIOR_NEUTRAL", "lookOverrides": KITCHEN_LIGHTS,
                    "shadow": {"focus": [-4, 3, -3], "extent": 26}},
    "festivalDusk":{"set": "tabletPlaza", "look": "DUSK_MAGENTA", "shadow": {"focus": [0, 0, -6], "extent": 60}},
    "festivalNight":{"set": "tabletPlaza", "look": "NIGHT_EMBER", "shadow": {"focus": [0, 0, -6], "extent": 60}},
    "storm":       {"set": "tabletPlaza", "look": "NIGHT_EMBER", "lookOverrides": STORM,
                    "shadow": {"focus": [0, 0, -6], "extent": 60}},
    "nightClear":  {"set": "tabletPlaza", "look": "NIGHT_EMBER", "lookOverrides": NIGHT_SKY_CLEAR,
                    "shadow": {"focus": [0, 0, -6], "extent": 60}},
    "codaStreet":  {"set": "fireStreet", "look": "DAY_SUN", "lookOverrides": GOLDEN,
                    "shadow": {"focus": [-2, 0, -10], "extent": 50}},
    "codaPlaza":   {"set": "tabletPlaza", "look": "DAY_SUN", "lookOverrides": GOLDEN,
                    "shadow": {"focus": [0, 0, -8], "extent": 50}},
}

# ---------------------------------------------------------------- helpers
def A(character, x, z, yaw=0, faces=None, clips=None, talk=None, look=None, to=None, path=None):
    a = {"character": character, "pos": [x, z], "yaw": yaw}
    if faces:  a["faces"] = faces
    if clips:  a["clips"] = clips
    if talk is not None: a["talk"] = talk
    if look:   a["look"] = look
    if to:     a["to"] = to
    if path:   a["path"] = path
    return a

def F(*pairs):
    """faces: (word_or_frame, name, 'w'|'f') tuples -> [{...}] with mandatory f:0 entry"""
    out = []
    for p in pairs:
        idx, v, kind = (p + ("w",))[:3] if len(p) == 2 else p
        out.append({"word": idx, "v": v} if kind == "w" else {"f": idx, "v": v})
    if not out or (out[0].get("f", out[0].get("word", 0)) != 0 and "f" not in out[0]):
        out.insert(0, {"f": 0, "v": "neutralTalk"})
    return out

def layer(t, gain=-3):
    return {"type": t, "dur": "shot", "gain": gain}

SHOTS = []
def shot(id, cue, scene, camera, actors=None, crowds=None, vfx=None, sfx=None,
         sound=None, setParams=None, lookOverrides=None, shadow=None, motionBlur=None):
    s = {"id": id, "cue": cue, **copy.deepcopy(SCENES[scene]), "camera": camera,
         "actors": actors or []}
    if crowds:  s["crowds"] = crowds
    if vfx:     s["vfx"] = vfx
    if sfx:     s["sfx"] = sfx
    if sound:   s["sound"] = sound
    if setParams: s["setParams"] = {**s.get("setParams", {}), **setParams}
    if lookOverrides: s["lookOverrides"] = {**s.get("lookOverrides", {}), **lookOverrides}
    if shadow:  s["shadow"] = shadow
    if motionBlur: s["motionBlur"] = motionBlur
    SHOTS.append(s)
    return s

P = ["pop_soft_in", "pop_b", "pop_c", "pop_soft"]   # alternate pops, never twice the same
W = ["whoosh_air", "whoosh_short"]                  # alternate whooshes
def pop(kind, word):  return {"type": kind, "word": word}
def whoosh(kind, word): return {"type": kind, "word": word}

# ---------------------------------------------------------------- shots (cue = first word)
# 1  aerial world opening: real fly-over travel (was too static)
shot("1_aerial", 0, "aerial",
     {"fov": 42, "keys": [
         {"u": 0, "pos": [10, 175, 90], "target": [0, 0, -320]},
         {"u": 1, "pos": [-8, 135, -30], "target": [0, 0, -340], "ease": "linear"}]},
     sound="hit")
# 2  the bell that makes the heat (day plaza + distant crowd)
shot("2_bell_day", 4, "plazaDay", wide(6.5, -12, ang=160, dist=24, ty=4.2, push=0.20),
     crowds=[{"palette": "fire", "count": 8, "area": [-14, -24, 12, 2], "facing": 40, "walk": 0.3, "seed": 11}],
     vfx=[BELL])
# 3  two rings: the storm comes from the sea (preview sky, crowd hurrying)
shot("3_storm_preview", 9, "preview",
     {**wide(-2, -6, ang=15, dist=26, ty=4.5, push=0.20),
      "shake": [{"f0": 6, "f1": 46, "ampDeg": [0.04, 0.3], "mode": "alt", "bursts": 2}]},
     crowds=[{"palette": "water", "count": 14, "area": [-7, -26, 16, 8], "facing": 200, "walk": 0.7,
              "mood": "worried", "seed": 12}],
     sound="hit")
# 4  how it works: one ring, the town bathes and opens up
shot("4_one_ring", 15, "streetDay", wide(0, -8, ang=30, dist=24, ty=4.0, push=0.21),
     actors=[A("nar", -4, -4, 160, faces=F((15, "neutralTalk"), (19, "happyArcs")), talk=[15, 21])],
     crowds=[{"palette": "fire", "count": 14, "area": [-7, -24, 14, 8], "facing": 30, "cheer": 0.3,
              "walk": 0.3, "seed": 13}],
     sfx=[pop(P[0], 15)])
# 5  two rings: everyone shuts their doors
shot("5_two_rings", 22, "streetDay", whip(2, -10, ang=170, dist=22, ty=4.0, side=-8),
     crowds=[{"palette": "water", "count": 16, "area": [-7, -26, 14, 8], "facing": 160, "walk": 0.8,
              "bothWays": True, "mood": "worried", "seed": 14}],
     sfx=[whoosh(W[0], 22)])
# 6  the one rule, short as a sign
shot("6_rule", 29, "plazaDay", wide(0, -6, ang=170, dist=25, ty=4.6, push=0.21),
     actors=[A("nar", -3, -3, 20, faces=F((29, "angryTalk")), clips=[{"clip": "pointUp", "word": 32}], talk=[29, 33])],
     crowds=[{"palette": "fire", "count": 7, "area": [-14, -22, -4, -4], "facing": 60, "seed": 15}],
     vfx=[BELL], sound="hit")
# 7  close: never ring it twice
shot("7_never_twice", 34, "plazaDay", close(-3, -3, ang=15, push=0.06),
     actors=[A("nar", -3, -3, 12, faces=F((34, "angryTalk"), (38, "deadpan")), talk=[34, 39])],
     crowds=[{"palette": "fire", "count": 9, "area": [-15, -25, -5, -8], "facing": 60, "seed": 41}])
# 8  the weird part: he smirks
shot("8_weird", 40, "plazaDay", med(-3, -3, ang=-12, push=0.22),
     actors=[A("nar", -3, -3, -8, faces=F((40, "smug")), talk=[40, 43])],
     crowds=[{"palette": "fire", "count": 7, "area": [-15, -24, -6, -10], "facing": 55, "seed": 42}])
# 9-10  the bell rings itself over an empty yard
shot("9_self_ring", 44, "plazaDay", wide(6.5, -12, ang=195, dist=23, ty=4.4, push=0.20),
     crowds=[{"palette": "water", "count": 5, "area": [-15, -25, -6, -12], "facing": 70, "seed": 16}],
     vfx=[BELL], sfx=[pop("bell_pop", 46)])
shot("10_empty_yard", 48, "plazaDay", wide(4, -10, ang=120, dist=26, h=9.5, ty=3.4, push=0.19),
     crowds=[{"palette": "water", "count": 4, "area": [-15, -25, -8, -14], "facing": 60, "seed": 17}],
     vfx=[BELL])
# 11  nobody knows why: shrug
shot("11_nobody_knows", 53, "plazaDay", med(-3, -3, ang=25, push=0.22),
     actors=[A("nar", -3, -3, 18, faces=F((53, "deadpan")), clips=[{"clip": "shrugOut", "word": 54}], talk=[53, 58])])
# 12-13  alone under the bell every afternoon, he learns its voice
shot("12_alone", 59, "plazaDay", wide(5, -11, ang=200, dist=26, ty=3.8, push=0.21),
     actors=[A("nar", 3, -8, 175, faces=F((59, "neutralTalk")))],
     vfx=[BELL], sfx=[{"type": "clock_tick", "word": 59, "dur": "shot", "gain": -4}])
shot("13_hafal", 63, "plazaDay", close(3, -8, ang=170, push=0.06),
     actors=[A("nar", 3, -8, 178, faces=F((63, "neutralTalk"), (66, "happyArcs")), look=[0, -0.04], talk=[63, 66])],
     crowds=[{"palette": "fire", "count": 8, "area": [-14, -25, -6, -10], "facing": 60, "seed": 43}],
     sfx=[{"type": "clock_tick", "word": 63, "dur": "shot", "gain": -4}])
# 14-15  late to school, late home: real travel
shot("14_late_school", 67, "streetDay",
     track(-6, 2, dx=9, dz=-3, ang=25, dist=13, ty=4.0, push=0.16),
     actors=[A("nar", -6, 2, 110, faces=F((67, "worried")),
               clips=[{"clip": "runLeaning", "at": -100}], to=[3, -1], talk=None)],
     crowds=[{"palette": "fire", "count": 8, "area": [-4, -20, 12, 6], "facing": 20, "walk": 0.3, "seed": 18}],
     sfx=[pop(P[1], 67)])
shot("15_late_home", 70, "streetDusk", med(0, -6, ang=200, push=0.21),
     actors=[A("nar", 0, -6, 210, faces=F((70, "neutralTalk")),
               clips=[{"clip": "walk", "at": -100}], to=[-5, -2])],
     sfx=[{"type": "transition", "word": 70}])
# 16-17  waiting at the bell, listening
shot("16_wait", 72, "plazaDay", wide(5.5, -11, ang=15, dist=25, ty=3.8, push=0.21),
     actors=[A("nar", 4, -8, 15, faces=F((72, "neutralTalk")))],
     vfx=[BELL], sfx=[{"type": "clock_tick", "word": 72, "dur": "shot", "gain": -4}])
shot("17_listen", 79, "plazaDay", close(4, -8, ang=30, push=0.06),
     actors=[A("nar", 4, -8, 24, faces=F((79, "neutralTalk"), (82, "happyArcs")), look=[0, -0.05], talk=[79, 84])],
     crowds=[{"palette": "fire", "count": 7, "area": [-14, -24, -7, -12], "facing": 60, "seed": 44}],
     sfx=[{"type": "clock_tick", "word": 79, "dur": "shot", "gain": -4}])
# 18  Bima yells the nickname
shot("18_bima_yells", 85, "plazaDay", med(0, -5, ang=185, push=0.23),
     actors=[A("bima", 0, -5, 185, faces=F((85, "laugh")),
               clips=[{"clip": "pointUp", "word": 88}], talk=[85, 89]),
            A("sari", -5, -3, 150, faces=F((85, "happyArcs"))),
            A("nar", 5, -4, 160, faces=F((85, "deadpan")))],
     crowds=[{"palette": "fire", "count": 6, "area": [-12, -18, 10, 0], "facing": 30, "cheer": 0.2, "seed": 19}],
     sfx=[pop(P[2], 85)])
# 19  now everyone calls him that
shot("19_everyone_calls", 90, "plazaDay", med(-1, -4, ang=25, push=0.22),
     actors=[A("nar", -1, -4, 20, faces=F((90, "deadpan")), talk=[90, 94]),
            A("sari", -6, -6, 140, faces=F((90, "happyArcs"))),
            A("bima", 5, -7, 200, faces=F((90, "smug")))],
     crowds=[{"palette": "fire", "count": 5, "area": [-13, -20, -7, -8], "facing": 60, "seed": 20}],
     sfx=[pop(P[3], 90)])
# 20  grandma's line, in the kitchen
shot("20_grandma", 95, "kitchen", wide(-4, -3, ang=48, dist=20, ty=3.9, push=0.19, fov=44),
     actors=[A("nenek", -4.5, -3.5, 40, faces=F((95, "dotSmile"))),
            A("nar", -3, -6, -60, faces=F((95, "neutralTalk")))],
     setParams={"chairs": []},
     sfx=[pop(P[0], 95), {"type": "transition", "word": 95}])
# 21  close: the line itself
shot("21_the_line", 100, "kitchen", close(-4.5, -3.5, ang=42, push=0.06, fov=44),
     actors=[A("nenek", -4.5, -3.5, 40, faces=F((100, "dotSmile"), (104, "eyesClosedTalk")), talk=[100, 105])],
     setParams={"chairs": []})
# 22  he thought they were just words
shot("22_just_words", 106, "kitchen", close(-3, -6, ang=-30, push=0.06, fov=44),
     actors=[A("nar", -3, -6, -55, faces=F((106, "deadpan"), (109, "smug")), talk=[106, 110])],
     setParams={"chairs": []})
# 23  the festival begins (dusk, establishing)
shot("23_festival_dusk", 111, "festivalDusk", wide(0, -4, ang=140, dist=30, h=9, ty=3.2, push=0.19),
     crowds=[{"palette": "fire", "count": 44, "area": [-16, -24, 13, 6], "facing": 30, "cheer": 0.35,
              "walk": 0.25, "seed": 21}],
     vfx=[BELL, STALLS, EMBERS],
     sfx=[{"type": "transition", "word": 111}, layer("crowd_cheer", -2), layer("fire", -4)])
# 24  clear night sky over the field
shot("24_sky_stars", 118, "festivalNight", cam(0, -4, ang=90, dist=14, ty=26, push=0.08, h=3.2, fov=52,
                                              target=[6, 30, -30]),
     crowds=[{"palette": "fire", "count": 10, "area": [-14, -18, 10, 4], "facing": 0, "cheer": 0.3, "seed": 22}],
     vfx=[BELL, STALLS],
     sfx=[layer("crowd_cheer", -2), layer("fire", -4)])
# 25  music from the end of the field: stalls + moving crowd
shot("25_stalls", 122, "festivalNight", wide(-6, -6, ang=70, dist=26, ty=3.6, push=0.20),
     crowds=[{"palette": "fire", "count": 30, "area": [-16, -22, 10, 6], "facing": 60, "cheer": 0.4,
              "walk": 0.3, "bothWays": True, "seed": 23}],
     vfx=[BELL, STALLS, EMBERS],
     sfx=[layer("crowd_cheer", -2), layer("fire", -4)])
# 26  the bell rings by itself: nar turns
shot("26_self_ring_night", 126, "festivalNight", med(2, -6, ang=150, push=0.23),
     actors=[A("nar", 2, -6, 155, faces=F((126, "neutralTalk"), (129, "worried")), talk=[126, 130])],
     crowds=[{"palette": "fire", "count": 16, "area": [-16, -22, 6, 2], "facing": 40, "cheer": 0.3, "seed": 24}],
     vfx=[BELL, STALLS, EMBERS],
     sfx=[pop("bell_pop", 129), layer("crowd_cheer", -2), layer("fire", -4)])
# 27  two rings: close on the bell, two hits
shot("27_two_rings", 131, "festivalNight", close(6.5, -12, ang=170, push=0.06),
     vfx=[BELL],
     sfx=[pop("bell_pop", 131), {"type": "bell_pop", "at": 22}, pop(P[1], 131),
          layer("crowd_cheer", -2), layer("fire", -4)],
     sound="hit")
# 28  Bima runs at the bell
shot("28_bima_runs", 133, "festivalNight",
     track(0, -2, dx=5, dz=-7, ang=30, dist=14, ty=4.0, push=0.16),
     actors=[A("bima", 0, -2, 205, faces=F((133, "grittedAngry")),
               clips=[{"clip": "runLeaning", "at": -100}], to=[5, -9])],
     crowds=[{"palette": "fire", "count": 14, "area": [-15, -20, 4, 0], "facing": 40, "cheer": 0.2, "seed": 25}],
     vfx=[BELL, STALLS, EMBERS],
     sfx=[whoosh(W[1], 134), layer("crowd_cheer", -2), layer("fire", -4)])
# 29  wet hands on the rope
shot("29_rope", 137, "festivalNight", close(5.5, -10, ang=160, push=0.06),
     actors=[A("bima", 5, -9, 175, faces=F((137, "worried")),
               clips=[{"clip": "reachForward", "at": 0}])],
     vfx=[BELL],
     sfx=[layer("crowd_cheer", -2), layer("fire", -4)])
# 30  it keeps ringing
shot("30_keeps_ringing", 140, "festivalNight", close(6.5, -12, ang=195, push=0.06),
     vfx=[BELL],
     sfx=[pop("bell_pop", 140), layer("crowd_cheer", -2), layer("fire", -4)])
# 31  gagal
shot("31_fail_bima", 142, "festivalNight", close(5, -9, ang=150, push=0.06),
     actors=[A("bima", 5, -9, 175, faces=F((142, "grittedAngry")))],
     sfx=[pop(P[2], 142), layer("crowd_cheer", -2), layer("fire", -4)], sound="hit")
# 32  Sari pulls the rope
shot("32_sari_pulls", 143, "festivalNight", med(8, -8, ang=210, push=0.23),
     actors=[A("sari", 8, -8, 215, faces=F((143, "grittedAngry")),
               clips=[{"clip": "reachForward", "at": 0}])],
     crowds=[{"palette": "fire", "count": 10, "area": [-12, -20, 2, -2], "facing": 50, "seed": 26}],
     vfx=[BELL],
     sfx=[layer("crowd_cheer", -2), layer("fire", -4)])
# 33  the rope snaps
shot("33_rope_snaps", 147, "festivalNight", close(8, -8, ang=215, push=0.06),
     actors=[A("sari", 8, -8, 215, faces=F((147, "hollowShock")),
               clips=[{"clip": "armsUp", "at": 0}])],
     sfx=[whoosh(W[1], 147), layer("crowd_cheer", -2), layer("fire", -4)])
# 34  gagal
shot("34_fail_sari", 150, "festivalNight", close(8, -8, ang=200, push=0.06),
     actors=[A("sari", 8, -8, 210, faces=F((150, "worried")))],
     sfx=[pop(P[3], 150), layer("crowd_cheer", -2), layer("fire", -4)], sound="hit")
# 35  everyone covers their ears
shot("35_cover_ears", 151, "festivalNight", wide(0, -4, ang=100, dist=27, h=7.5, ty=3.6, push=0.19),
     actors=[A("nar", -2, -3, 165, faces=F((151, "worried"))),
            A("sari", 4, -5, 190, faces=F((151, "nervous"))),
            A("bima", -6, -7, 150, faces=F((151, "worried")))],
     crowds=[{"palette": "fire", "count": 34, "area": [-16, -24, 12, 6], "facing": 20, "mood": "panic",
              "walk": 0.25, "seed": 27}],
     vfx=[BELL, STALLS, EMBERS],
     sfx=[layer("crowd_cheer", -2), layer("fire", -4)])
# 36  but the storm still comes (clouds roll in)
shot("36_storm_comes", 155, "festivalNight",
     {**wide(0, -4, ang=110, dist=28, h=8.5, ty=6.5, push=0.20),
      "shake": [{"f0": 4, "f1": 44, "ampDeg": [0.04, 0.32], "mode": "alt", "bursts": 3}]},
     actors=[A("nar", -2, -3, 165, faces=F((155, "nervous")))],
     lookOverrides=STORM,
     crowds=[{"palette": "fire", "count": 30, "area": [-16, -24, 12, 6], "facing": 20, "mood": "panic",
              "walk": 0.3, "seed": 28}],
     vfx=[BELL, STALLS],
     sfx=[layer("crowd_panic", -2)])
# 37  the storm hits: rain, running crowd, fear riser ends here
shot("37_storm_hit", 159, "storm",
     {**wide(0, -2, ang=95, dist=27, h=8, ty=4.2, push=0.21),
      "shake": [{"f0": 0, "f1": 40, "ampDeg": [0.05, 0.4], "mode": "alt", "bursts": 2}]},
     actors=[A("nar", -3, -2, 170, faces=F((159, "scream")),
               clips=[{"clip": "runLeaning", "at": -100}], to=[-9, 4]),
            A("sari", 3, -4, 200, faces=F((159, "scream")),
              clips=[{"clip": "runLeaning", "at": -100}], to=[9, 4])],
     crowds=[{"palette": "fire", "count": 30, "area": [-14, -22, 12, 4], "facing": 200, "mood": "panic",
              "walk": 0.8, "bothWays": True, "run": True, "seed": 29}],
     vfx=[BELL, STALLS, rain_vfx([0, 8, 25])],
     sfx=[{"type": "riser_fear", "at": 0, "lead": 7.15}, layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 38  Brak! the first stall falls
shot("38_brak", 166, "storm",
     {**med(1.5, 3, ang=60, dist=13, ty=3.4, push=0.12),
      "shake": [{"f0": 0, "f1": 10, "ampDeg": [0.5, 0.5], "mode": "alt", "decay": 0.75}]},
     actors=[A("nar", -4, 5, 90, faces=F((166, "scream"))),
            A("bima", 5, 6, 240, faces=F((166, "worried")))],
     vfx=[FALLEN, rain_vfx([1.5, 8, 16])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)], sound="hit")
# 39  wide: the stall lies across the way
shot("39_fallen_wide", 167, "storm", wide(1, 3, ang=75, dist=25, ty=3.6, push=0.20),
     crowds=[{"palette": "fire", "count": 18, "area": [-10, -18, 10, 8], "facing": 140, "mood": "panic",
              "walk": 0.5, "bothWays": True, "seed": 30}],
     vfx=[FALLEN, BELL, rain_vfx([1, 8, 22])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 40  Bima falls (high angle reads as down)
shot("40_bima_down", 172, "storm",
     cam(5, 6, ang=60, dist=9.5, ty=1.6, push=0.06, h=7.5, target=[5, 1.8, 6]),
     actors=[A("bima", 5, 6, 240, faces=F((172, "hollowShock")))],
     vfx=[FALLEN, rain_vfx([5, 8, 14])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)], sound="hit")
# 41  the crowd stands staring at the bell
shot("41_frozen_crowd", 175, "storm", wide(0, -4, ang=85, dist=28, h=8.5, ty=4.0, push=0.20),
     crowds=[{"palette": "fire", "count": 34, "area": [-16, -24, 12, 6], "facing": 10, "mood": "stunned",
              "seed": 31}],
     vfx=[BELL, STALLS, rain_vfx([0, 9, 21])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 42  reframe opens: that's when I understood (fear riser bursts onto this cut)
shot("42_understood", 180, "storm", close(-2, -3, ang=80, push=0.06),
     actors=[A("nar", -2, -3, 140, faces=F((180, "smug")), talk=[180, 183])],
     crowds=[{"palette": "fire", "count": 12, "area": [-15, -24, -8, -12], "facing": 60, "mood": "stunned", "seed": 45}],
     vfx=[rain_vfx([-2, 7, 5])],
     sfx=[{"type": "riser_burst", "at": 0, "lead": 2.31}, layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 43  the bell doesn't call the storm
shot("43_not_call", 184, "storm", med(-2, -3, ang=95, push=0.22),
     actors=[A("nar", -2, -3, 130, faces=F((184, "angryTalk")), talk=[184, 187])],
     crowds=[{"palette": "fire", "count": 12, "area": [-15, -24, -8, -12], "facing": 60, "mood": "stunned", "seed": 46}],
     vfx=[rain_vfx([-2, 7, 6])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 44  it screams first: the bell in the wind
shot("44_bell_screams", 188, "storm", close(6.5, -12, ang=175, push=0.06),
     vfx=[BELL, rain_vfx([6.5, 8, -4])],
     sfx=[pop("bell_pop", 189), layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 45  the rope hangs still
shot("45_rope_still", 192, "storm", cam(6.5, -12, ang=180, dist=7.5, ty=3.2, push=0.06, h=3.4,
                                       target=[6.5, 3.0, -12]),
     vfx=[BELL, rain_vfx([6.5, 7, -5])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 46  nobody near it
shot("46_nobody_near", 195, "storm", wide(4, -9, ang=140, dist=26, ty=4.2, push=0.20),
     crowds=[{"palette": "fire", "count": 8, "area": [-15, -24, -6, -10], "facing": 60, "mood": "stunned",
              "seed": 32}],
     vfx=[BELL, rain_vfx([4, 9, 2])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 47-48  grandma again (cutaway), then the line lands
shot("47_grandma_flash", 199, "kitchen", med(-4.5, -3.5, ang=46, dist=12.5, ty=4.1, push=0.21, fov=44),
     actors=[A("nenek", -4.5, -3.5, 40, faces=F((199, "dotSmile")), talk=[199, 202]),
            A("nar", -3, -6, -60, faces=F((199, "neutralTalk")))],
     setParams={"chairs": []},
     sfx=[{"type": "transition", "word": 199}])
shot("48_line_lands", 203, "kitchen", close(-3, -6, ang=-30, push=0.06, fov=44),
     actors=[A("nar", -3, -6, -55, faces=F((203, "blank"), (206, "smug")), talk=[203, 206])],
     setParams={"chairs": []})
# 49  back to the storm: he knows every knot
shot("49_knows_knots", 207, "storm", med(-2, -3, ang=70, push=0.22),
     actors=[A("nar", -2, -3, 150, faces=F((207, "angryTalk")), talk=[207, 210])],
     crowds=[{"palette": "fire", "count": 12, "area": [-15, -24, -8, -12], "facing": 60, "mood": "stunned", "seed": 47}],
     vfx=[rain_vfx([-2, 7, 6])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 50  flashback: every afternoon he waited there
shot("50_flash_wait", 211, "plazaDay", med(4, -8, ang=35, push=0.21),
     actors=[A("nar", 4, -8, 25, faces=F((211, "neutralTalk")))],
     vfx=[BELL],
     sfx=[whoosh(W[1], 211), {"type": "clock_tick", "word": 211, "dur": "shot", "gain": -4}])
# 51  flashback wide: alone with the bell all afternoon
shot("51_flash_wide", 214, "plazaDay", wide(5, -11, ang=190, dist=26, ty=3.8, push=0.21),
     actors=[A("nar", 4, -8, 175, faces=F((214, "neutralTalk")))],
     vfx=[BELL],
     sfx=[{"type": "clock_tick", "word": 214, "dur": "shot", "gain": -4}])
# 52  he walks toward Bima in the rain
shot("52_approach", 221, "storm",
     track(-6, 6, dx=7, dz=-4, ang=55, dist=14, ty=4.0, push=0.16),
     actors=[A("nar", -6, 6, 145, faces=F((221, "worried")),
               clips=[{"clip": "walk", "at": -100}], to=[1, 2])],
     vfx=[rain_vfx([-6, 7, 13])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 53  the wind pulls his jacket
shot("53_wind_pull", 223, "storm",
     {**med(0, 3, ang=75, dist=12.5, ty=4.1, push=0.20),
      "shake": [{"f0": 0, "f1": 26, "ampDeg": [0.12, 0.18], "mode": "random"}]},
     actors=[A("nar", 0, 3, 140, faces=F((223, "worried"), (225, "nervous")),
               clips=[{"clip": "walk", "at": -100}], to=[3, 1])],
     vfx=[rain_vfx([0, 7, 10])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 54-56  maju, maju, maju: three quick steps, closer each time
shot("54_maju_a", 227, "storm", med(2, 4, ang=70, dist=13, ty=4.0, push=0.2),
     actors=[A("nar", 2, 4, 135, faces=F((227, "angryTalk")),
               clips=[{"clip": "walk", "at": -100}], to=[4, 3])],
     vfx=[rain_vfx([2, 7, 11])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)])
shot("55_maju_b", 228, "storm", med(4, 3, ang=70, dist=11.5, ty=4.1, push=0.2),
     actors=[A("nar", 4, 3, 135, faces=F((228, "grittedAngry")),
               clips=[{"clip": "walk", "at": -100}], to=[6, 2])],
     vfx=[rain_vfx([4, 7, 10])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)])
shot("56_maju_c", 229, "storm", close(6, 2, ang=70, push=0.06),
     actors=[A("nar", 6, 2, 135, faces=F((229, "grittedAngry")))],
     vfx=[rain_vfx([6, 7, 9])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 57  take my hand
shot("57_take_hand", 230, "storm", med(4, 5, ang=50, dist=12, ty=3.6, push=0.12, h=5.2),
     actors=[A("nar", 3, 4, 120, faces=F((230, "worried")),
               clips=[{"clip": "reachForward", "at": 0}]),
            A("bima", 6, 6, 250, faces=F((230, "hollowShock")),
              clips=[{"clip": "reachForward", "at": 2}])],
     vfx=[FALLEN, rain_vfx([4, 8, 12])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 58  Bima gets up, holds his jacket
shot("58_bima_up", 232, "storm", med(4.5, 5, ang=55, dist=12.5, ty=4.0, push=0.20),
     actors=[A("bima", 6, 6, 250, faces=F((232, "worried"), (234, "happyArcs")),
               clips=[{"clip": "handUpQuick", "at": 0}]),
            A("nar", 3, 4, 120, faces=F((232, "worried"), (234, "happyArcs")))],
     vfx=[rain_vfx([4.5, 8, 12])],
     sfx=[pop(P[0], 232), layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 59-60  the silent crowd, then the pair
shot("59_crowd_stares", 236, "storm", wide(2, 4, ang=40, dist=27, h=8, ty=3.8, push=0.19),
     actors=[A("nar", 3, 4, 140, faces=F((236, "happyArcs"))),
            A("bima", 6, 6, 250, faces=F((236, "happyArcs")))],
     crowds=[{"palette": "fire", "count": 34, "area": [-16, -24, 12, 6], "facing": 30, "mood": "stunned",
              "seed": 33}],
     vfx=[BELL, STALLS, rain_vfx([2, 9, 17])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)])
shot("60_pair", 241, "storm", med(4.5, 5, ang=65, dist=12.5, ty=4.1, push=0.22),
     actors=[A("nar", 3, 4, 140, faces=F((241, "happyArcs")), talk=[241, 242]),
            A("bima", 6, 6, 250, faces=F((241, "happyArcs")))],
     vfx=[rain_vfx([4.5, 8, 12])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 61  Bima nods
shot("61_nod", 243, "storm", close(6, 6, ang=60, push=0.06),
     actors=[A("bima", 6, 6, 250, faces=F((243, "happyArcs"), (246, "bigHappy")))],
     vfx=[rain_vfx([6, 8, 13])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 62  nar's half smile
shot("62_half_smile", 247, "storm", close(3, 4, ang=120, push=0.06),
     actors=[A("nar", 3, 4, 140, faces=F((247, "dotSmile")))],
     vfx=[rain_vfx([3, 8, 11])],
     sfx=[layer("rain_heavy", -2), layer("crowd_panic", -2)])
# 63  the storm passes before dawn
shot("63_passes", 249, "nightClear", wide(0, -4, ang=100, dist=28, h=8.5, ty=4.5, push=0.19),
     actors=[A("nar", 3, 4, 140, faces=F((249, "happyArcs"))),
            A("bima", 6, 6, 250, faces=F((249, "happyArcs")))],
     crowds=[{"palette": "fire", "count": 20, "area": [-16, -24, 12, 6], "facing": 30, "mood": "calm",
              "walk": 0.2, "seed": 34}],
     vfx=[BELL, STALLS],
     sfx=[whoosh(W[0], 249), layer("rain_light", -3), layer("fire", -4)])
# 64-65  besoknya: nobody calls him that anymore
shot("64_next_day", 253, "codaStreet", wide(-2, -8, ang=35, dist=25, ty=4.0, push=0.20),
     actors=[A("nar", -5, -2, 110, faces=F((253, "happyArcs")),
               clips=[{"clip": "walk", "at": -100}], to=[1, -5])],
     crowds=[{"palette": "fire", "count": 14, "area": [-7, -24, 14, 8], "facing": 30, "cheer": 0.25,
              "walk": 0.3, "seed": 35}],
     sfx=[{"type": "transition", "word": 253}])
shot("65_nobody_calls", 257, "codaStreet", med(0, -6, ang=30, push=0.22),
     actors=[A("nar", 0, -6, 25, faces=F((257, "neutralTalk")), talk=[257, 260]),
            A("bima", -5, -8, 60, faces=F((257, "happyArcs"))),
            A("sari", 5, -9, 320, faces=F((257, "happyArcs")))],
     crowds=[{"palette": "fire", "count": 8, "area": [-8, -20, 12, 2], "facing": 40, "walk": 0.25, "seed": 36}],
     sfx=[pop(P[1], 257)])
# 66  everyone waits for him
shot("66_waits", 261, "codaPlaza", wide(2, -6, ang=165, dist=26, ty=4.0, push=0.20),
     actors=[A("nar", 6, -4, 170, faces=F((261, "happyArcs")),
               clips=[{"clip": "walk", "at": -100}], to=[2, -6]),
            A("bima", -4, -6, 150, faces=F((261, "happyArcs"))),
            A("sari", -8, -4, 130, faces=F((261, "happyArcs")))],
     crowds=[{"palette": "fire", "count": 16, "area": [-14, -22, 10, 2], "facing": 50, "cheer": 0.2,
              "walk": 0.2, "seed": 37}],
     vfx=[BELL],
     sfx=[pop(P[2], 261)])
# 67  the callback, close on the deadpan face
shot("67_callback", 265, "codaPlaza", close(2, -6, ang=170, push=0.06),
     actors=[A("nar", 2, -6, 168, faces=F((265, "deadpan"), (269, "bigHappy")), talk=[265, 269])],
     crowds=[{"palette": "fire", "count": 7, "area": [-13, -22, -5, -8], "facing": 60, "seed": 38}],
     vfx=[BELL])

# ---------------------------------------------------------------- validate + write
cues = [s["cue"] for s in SHOTS]
assert cues == sorted(cues) and len(set(cues)) == len(cues), f"cues not strictly increasing: {cues}"
assert cues[0] == 0, "first cue must be 0"
for a, b in zip(cues, cues[1:] + [len(words)]):
    assert b > a, f"empty shot at cue {a}"
# talk ranges must sit inside their shot
for s in SHOTS:
    i = cues.index(s["cue"])
    end = cues[i + 1] - 1 if i + 1 < len(cues) else len(words) - 1
    for a in s["actors"]:
        t = a.get("talk")
        if isinstance(t, list):
            assert s["cue"] <= t[0] and t[1] <= end, f"{s['id']} talk {t} outside [{s['cue']},{end}]"
        for c in a.get("clips", []):
            if "word" in c:
                assert s["cue"] <= c["word"] <= end, f"{s['id']} clip word {c['word']} outside shot"
        for f in a.get("faces", []):
            if "word" in f:
                assert s["cue"] <= f["word"] <= end, f"{s['id']} face word {f['word']} outside shot"

story = {
    "audio": "audio/lonceng-badai.wav",
    "names": ["Bima", "Sari"],
    "sfx": ["Brak"],
    "endHoldFrames": 32,
    "shots": SHOTS,
}
out = os.path.join(HERE, "story.json")
json.dump(story, open(out, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print(f"wrote {out}: {len(SHOTS)} shots, cues {cues[0]}..{cues[-1]}, {len(words)} words total")
