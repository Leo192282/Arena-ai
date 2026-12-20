#!/usr/bin/env python3
"""Build the Proklamasi short's Remotion storyboard from its approved script and word timings."""
from __future__ import annotations
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
words = json.loads((ROOT / "words.json").read_text(encoding="utf-8"))["words"]

# The audio alignment file is an estimated, waveform-based alignment. Cues are word indices from that file.
# 50 cuts across the 80-second narration, with quicker inserts on dates, jokes, the gust, and the reveal.
P = [
    # cue, scene, framing, expression, second expression, action, cast, crowd, title/event annotations
    (0,   "street", "establish", "blank",       "worried",     "wake",       "solo",  "street",  "title"),
    (4,   "street", "medium",    "worried",     "blank",       "lookUp",     "solo",  None,      None),
    (8,   "street", "close",     "blank",       "hollowShock", "pointUp",    "solo",  None,      None),
    (11,  "street", "medium",    "hollowShock", "smug",        "shrug",      "solo",  None,      None),
    (13,  "study",  "two",       "neutralTalk", "smug",        "study",      "solo",  None,      "studyProps"),
    (17,  "street", "close",     "worried",     "hollowShock", "phone",      "solo",  None,      "phone"),
    (21,  "street", "medium",    "hollowShock", "worried",     "phoneDown",  "solo",  None,      "phone"),
    (25,  "street", "establish", "blank",       "worried",     "lookAround", "solo",  "street",  "flags"),
    (29,  "street", "wide",      "worried",     "smug",        "wave",       "solo",  "street",  "flags"),
    (33,  "plaza",  "medium",    "blank",       "smug",        "pointUp",    "solo",  "plaza",   "reveal"),
    (36,  "plaza",  "close",     "smug",        "bigHappy",    "handUp",     "solo",  None,      None),
    (39,  "plaza",  "medium",    "smug",        "bigHappy",    "guide",      "solo",  None,      None),
    (43,  "plaza",  "close",     "bigHappy",    "smug",        "pointUp",    "solo",  None,      None),
    (45,  "plaza",  "medium",    "smug",        "laugh",       "shrug",      "solo",  None,      None),
    (47,  "plaza",  "wide",      "smug",        "bigHappy",    "guide",      "solo",  "plaza",   None),
    (51,  "plaza",  "close",     "smug",        "laugh",       "handUp",     "solo",  None,      None),
    (55,  "plaza",  "two",       "neutralTalk", "worried",     "listen",     "pair",  "plaza",   None),
    (58,  "plaza",  "over",      "worried",     "worried",     "listen",     "pair",  None,      "father"),
    (60,  "plaza",  "two",       "worried",     "worried",     "listen",     "pair",  None,      None),
    (63,  "plaza",  "medium",    "smug",        "bigHappy",    "pointUp",    "pair",  None,      "reply"),
    (67,  "kitchen","track",     "smug",        "worried",     "guideWalk",  "pair",  None,      "transition"),
    (69,  "kitchen","two",       "worried",     "blank",       "stumble",    "pair",  None,      None),
    (71,  "kitchen","wide",      "blank",       "deadpan",     "arrive",     "pair",  None,      "kitchen"),
    (75,  "kitchen","close",     "deadpan",     "smug",        "shrug",      "pair",  None,      "punchline"),
    (79,  "prep",   "establish", "worried",     "neutralTalk", "lookAround", "solo",  "prep",    "transition"),
    (83,  "prep",   "medium",    "neutralTalk", "worried",     "pointUp",    "solo",  "prep",    "prepProps"),
    (87,  "prep",   "close",     "smug",        "bigHappy",    "phoneUp",    "solo",  None,      "phone"),
    (89,  "prep",   "medium",    "smug",        "laugh",       "handUp",     "solo",  None,      None),
    (91,  "prep",   "close",     "smug",        "neutralTalk", "phoneUp",    "solo",  None,      None),
    (93,  "prep",   "close",     "blank",       "worried",     "phoneDead",  "solo",  None,      "deadPhone"),
    (98,  "prep",   "medium",    "worried",     "smug",        "keepTalking","pair",  None,      "fakeLive"),
    (102, "prep",   "close",       "worried",     "dotSmile",    "radioLook",  "pair",  None,      "fatherBelieves"),
    (106, "prep",   "close",     "dotSmile",    "neutralTalk", "pointUp",    "pair",  None,      None),
    (110, "prep",   "medium",    "worried",     "hollowShock", "gust",       "solo",  "prep",    "papers"),
    (114, "prep",   "wide",      "worried",     "blank",       "lookUp",     "solo",  "prep",    "papers"),
    (118, "prep",   "track",     "worried",     "scream",      "runA",       "solo",  "prep",    "papers"),
    (123, "prep",   "track",     "scream",       "worried",     "runB",       "solo",  "prep",    "papers"),
    (127, "prep",   "high",      "worried",     "scream",      "runC",       "solo",  "panic",   "papers"),
    (130, "prep",   "medium",    "blank",       "bigHappy",    "catch",      "solo",  "prep",    "catch"),
    (134, "prep",   "close",     "bigHappy",    "worried",     "holdPaper",  "solo",  None,      None),
    (138, "prep",   "two",       "worried",     "bigHappy",    "paperDuo",   "dito",  "prep",    "dito"),
    (142, "main",   "track",     "worried",     "bigHappy",    "runToStage", "dito",  "ceremony","transition"),
    (147, "main",   "wide",      "worried",     "bigHappy",    "ceremony",   "dito",  "ceremony","flag"),
    (150, "main",   "flag",      "bigHappy",    "worried",     "lookUp",     "dito",  "ceremony","flag"),
    (153, "main",   "wide",      "bigHappy",    "laugh",       "cheer",      "dito",  "ceremony","cheer"),
    (155, "main",   "close",     "bigHappy",    "laugh",       "cheer",      "solo",  "ceremony","cheer"),
    (158, "night",  "medium",    "blank",       "hollowShock", "alarm",      "solo",  None,      "alarm"),
    (161, "night",  "close",     "hollowShock", "nervous",     "wakeAgain",  "solo",  None,      None),
    (164, "night",  "wide",      "nervous",     "hollowShock", "darkAgain",  "solo",  None,      "transition"),
    (168, "night",  "close",     "hollowShock", "nervous",     "cliffhanger", "solo", None,      "embers"),
]

SCENES = {
    "street": {
        "set": "fireStreet", "look": "DAY_SUN",
        "setParams": {"flames": False, "houses": {"lit": 0.08}},
        "lookOverrides": {"fog": {"color": "#c4d2ec", "density": 0.0028}},
        "shadow": {"focus": [-3, 0, -10], "extent": 48},
        "positions": {"pip": [-3.5, -2], "bapak": [1.5, -4], "dito": [1, -7]},
    },
    "study": {
        "set": "kitchen", "look": "INTERIOR_NEUTRAL",
        "setParams": {"chairs": []},
        "lookOverrides": {
            "lights": {"hemi": {"sky": "#e6ddd2", "ground": "#8a7a6a", "intensity": 1.9}, "key": {"color": "#fff0dc", "intensity": 1.8, "from": [0.5, 0.8, 0.7], "shadow": True}},
            "post": {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.25, "radius": 0.6, "threshold": 1.0}, "grade": {"saturation": 1, "contrast": 1, "lift": [0, 0, 0], "gain": [1.05, 1, 0.92], "gamma": 1, "vignette": 0}},
        },
        "shadow": {"focus": [-2, 3, -3], "extent": 28},
        "positions": {"pip": [-5.6, -2], "bapak": [2, -4], "dito": [3, -6]},
    },
    "plaza": {
        "set": "tabletPlaza", "look": "DAY_COOL", "setParams": {},
        "lookOverrides": {"fog": {"color": "#c4d2ec", "density": 0.0045}},
        "shadow": {"focus": [0, 0, -8], "extent": 55},
        "positions": {"pip": [-3, -2], "bapak": [1.2, -4], "dito": [4, -6]},
    },
    "kitchen": {
        "set": "kitchen", "look": "INTERIOR_NEUTRAL",
        "setParams": {"chairs": []},
        "lookOverrides": {
            "lights": {"hemi": {"sky": "#e6ddd2", "ground": "#8a7a6a", "intensity": 1.9}, "key": {"color": "#fff0dc", "intensity": 1.8, "from": [0.5, 0.8, 0.7], "shadow": True}},
            "post": {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.25, "radius": 0.6, "threshold": 1.0}, "grade": {"saturation": 1, "contrast": 1, "lift": [0, 0, 0], "gain": [1.05, 1, 0.92], "gamma": 1, "vignette": 0}},
        },
        "shadow": {"focus": [-1, 3, -4], "extent": 28},
        "positions": {"pip": [-2.5, -2], "bapak": [2, -4], "dito": [3, -6]},
    },
    "prep": {
        "set": "waterCourtyard", "look": "PEACH_HIGHKEY",
        "setParams": {"carpet": "#c8202a", "carpetTrim": "#f5eee2", "banner": "#c8202a", "emblem": "#f5eee2", "torches": False},
        "lookOverrides": {"post": {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.4, "radius": 0.9, "threshold": 0.92}, "grade": {"saturation": 0.92, "contrast": 1, "lift": [0, 0, 0], "gain": [1.04, 1, 0.95], "gamma": 1, "vignette": 0}}},
        "shadow": {"focus": [0, 0, -8], "extent": 55},
        "positions": {"pip": [-2, -4], "bapak": [2, -5], "dito": [2.5, -7]},
    },
    "main": {
        "set": "fireCourtyard", "look": "FIRE_WARM",
        "setParams": {"carpet": "#b91e2d", "carpetTrim": "#f5eee2", "banner": "#cf1f32", "emblem": "#f5eee2"},
        "lookOverrides": {"post": {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.32, "radius": 0.7, "threshold": 0.95}, "grade": {"saturation": 1.05, "contrast": 1, "lift": [0, 0, 0], "gain": [1.04, 0.99, 0.91], "gamma": 1, "vignette": 0.04}}},
        "shadow": {"focus": [0, 0, -8], "extent": 55},
        "positions": {"pip": [-1.6, -6], "bapak": [-3, -8], "dito": [1.8, -6]},
    },
    "night": {
        "set": "nightField", "look": "NIGHT_EMBER", "setParams": {"houses": {"lit": 0.06}},
        "lookOverrides": {
            "lights": {"hemi": {"sky": "#8590a8", "ground": "#34303d", "intensity": 1.25}, "key": {"color": "#ffd8c0", "intensity": 2.3, "from": [-0.35, 0.7, 0.8], "shadow": True}},
            "post": {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.6, "radius": 0.85, "threshold": 0.9}, "grade": {"saturation": 1.05, "contrast": 1, "lift": [0, 0, 0], "gain": [1.05, 0.97, 0.9], "gamma": 1, "vignette": 0}},
        },
        "shadow": {"focus": [0, 0, -14], "extent": 58},
        "positions": {"pip": [-1, -2], "bapak": [2, -4], "dito": [3, -6]},
    },
}

CUES = [p[0] for p in P]

def pair_actor(character: str, scene: dict, cue: int, endcue: int, face: str, face2: str | None, action: str | None, talk_range=None, pos=None, to=None):
    xy = pos or scene["positions"][character]
    a = {"character": character, "pos": xy, "faces": [{"f": 0, "v": face}]}
    if face2 and endcue - cue > 2:
        mid = max(cue + 1, min(endcue - 1, (cue + endcue - 1) // 2))
        a["faces"].append({"word": mid, "v": face2})
    if action:
        clip = {"clip": action, "at": -28} if action in ("runLeaning", "walk") else {"clip": action, "word": cue}
        a["clips"] = [clip]
    if talk_range:
        a["talk"] = talk_range
    if to:
        a["to"] = to
    return a

def lerp(a, b, t):
    return [a[i] + (b[i] - a[i]) * t for i in range(3)]

def camera_for(mode: str, focus: list[float], second: list[float] | None, push: float, whip=False, shake=None, track_to=None):
    x, z = focus[0], focus[1]
    if mode == "establish":
        target = [x, 3.8, z - 9]
        pos = [x + 5.0, 9.0, z + 24]
        push = 0.84
        fov = 47
    elif mode == "wide":
        target = [x, 3.9, z - 5]
        pos = [x + 4.0, 7.4, z + 21]
        push = 0.85
        fov = 47
    elif mode == "close":
        target = [x, 4.65, z]
        pos = [x + 1.0, 5.05, z + 8.2]
        push = 0.94
        fov = 42
    elif mode == "over":
        target = [second[0], 4.25, second[1]] if second else [x, 4.25, z]
        pos = [x - 4.2, 5.1, z + 7.5]
        push = 0.94
        fov = 44
    elif mode == "high":
        target = [x, 3.3, z - 3]
        pos = [x + 2.5, 11.5, z + 18]
        push = 0.87
        fov = 48
    elif mode == "flag":
        target = [1.8, 6.3, -11]
        pos = [6.3, 7.8, -2.8]
        push = 0.94
        fov = 41
    elif mode == "track" and track_to:
        target = [x, 4.2, z]
        pos = [x + 1.5, 6.0, z + 13]
        end_target = [track_to[0], 4.2, track_to[1]]
        end_pos = [track_to[0] + 1.5, 6.0, track_to[1] + 13]
        return {"fov": 46, "keys": [{"u": 0, "pos": pos, "target": target}, {"u": 1, "pos": end_pos, "target": end_target, "ease": "linear"}], **({"shake": shake} if shake else {})}
    else:
        if second:
            x = (x + second[0]) / 2
            z = (z + second[1]) / 2
        target = [x, 4.0, z - 0.7]
        pos = [x + 1.7, 5.7, z + 12.5]
        push = 0.86
        fov = 46
    end_pos = lerp(target, pos, push)
    if whip:
        from_pos = [pos[0] - 8.0, pos[1] + 1.0, pos[2] + 3.5]
        from_target = [target[0] - 8.0, target[1] + 0.6, target[2] - 1.0]
        keys = [
            {"f": -1, "pos": from_pos, "target": from_target},
            {"f": 4, "pos": pos, "target": target, "ease": "easeOutCubic"},
            {"u": 1, "pos": end_pos, "target": target, "ease": "linear"},
        ]
    else:
        keys = [{"u": 0, "pos": pos, "target": target}, {"u": 1, "pos": end_pos, "target": target, "ease": "linear"}]
    return {"fov": fov, "keys": keys, **({"shake": shake} if shake else {})}

def prop_effect(items):
    return {"type": "props", "items": items}

def flag_items(x=5.2, y=7.2, z=-12.5, scale=1.0):
    return [
        {"shape": "cyl", "pos": [x, 4.35 * scale, z], "size": [0.07 * scale, 8.7 * scale], "color": "#6d5138"},
        {"shape": "box", "pos": [x + 1.0 * scale, y + 0.38 * scale, z], "size": [2.0 * scale, 0.76 * scale, 0.07], "color": "#d51f32"},
        {"shape": "box", "pos": [x + 1.0 * scale, y - 0.38 * scale, z], "size": [2.0 * scale, 0.76 * scale, 0.07], "color": "#fff8ea"},
    ]

def phone_items(x=-1.2, y=2.7, z=-0.8, battery=True):
    items = [
        {"shape": "box", "pos": [x, y, z], "size": [0.78, 1.38, 0.13], "color": "#161b23", "rotZ": -8},
        {"shape": "box", "pos": [x, y + 0.02, z + 0.08], "size": [0.64, 1.16, 0.025], "color": "#223047", "rotZ": -8},
    ]
    if battery:
        items.append({"shape": "box", "pos": [x + 0.23, y + 0.42, z + 0.1], "size": [0.12, 0.06, 0.02], "color": "#e6443d", "glow": 0.55})
    return items

def crowd_for(kind: str, seed: int):
    if kind == "street":
        return [
            {"palette": "fire", "count": 20, "area": [-18, -40, -11, -7], "facing": 0, "cheer": 0.05, "spears": 0.12, "seed": seed, "mood": "calm", "walk": 0.16, "walkDir": 0, "bothWays": True, "speed": 0.06},
            {"palette": "fire", "count": 12, "area": [5, -36, 12, -9], "facing": 180, "cheer": 0.08, "spears": 0.08, "seed": seed + 1, "mood": "calm", "walk": 0.12, "walkDir": 180, "bothWays": True, "speed": 0.05},
        ]
    if kind == "plaza":
        return [{"palette": "fire", "count": 16, "area": [-15, -23, 15, -12], "facing": 0, "cheer": 0.08, "spears": 0.08, "seed": seed, "mood": "calm", "walk": 0.08, "walkDir": 0, "bothWays": True, "speed": 0.04}]
    if kind == "prep":
        return [
            {"palette": "water", "count": 18, "area": [-18, -25, -8, -11], "facing": 0, "cheer": 0.05, "spears": 0.14, "seed": seed, "mood": "calm", "walk": 0.12, "walkDir": 20, "bothWays": True, "speed": 0.05},
            {"palette": "fire", "count": 14, "area": [8, -26, 18, -12], "facing": 180, "cheer": 0.03, "spears": 0.10, "seed": seed + 1, "mood": "calm", "walk": 0.10, "walkDir": 160, "bothWays": True, "speed": 0.05},
        ]
    if kind == "panic":
        return [
            {"palette": "water", "count": 14, "area": [-18, -23, -8, -9], "facing": 0, "cheer": 0, "spears": 0, "seed": seed, "mood": "panic", "walk": 0.48, "walkDir": 45, "bothWays": True, "run": True, "speed": 0.12},
            {"palette": "fire", "count": 12, "area": [8, -23, 18, -9], "facing": 180, "cheer": 0, "spears": 0, "seed": seed + 1, "mood": "panic", "walk": 0.45, "walkDir": 140, "bothWays": True, "run": True, "speed": 0.12},
        ]
    if kind == "ceremony":
        return [{"palette": "fire", "count": 48, "area": [-21, -35, 21, -14], "facing": 0, "cheer": 0.62, "spears": 0.14, "seed": seed, "mood": "cheer", "walk": 0.08, "walkDir": 0, "bothWays": True, "speed": 0.04}]
    return []

# Spoken dialogue follows lips only when the scene depicts somebody actually talking. The rest is VO narration.
PIP_DIALOGUE = {47: [47, 54], 51: [47, 54], 63: [63, 66], 87: [87, 101], 89: [87, 101], 91: [87, 101], 93: [87, 101], 98: [87, 101], 155: [155, 157]}
FATHER_DIALOGUE = {55: [55, 62], 58: [55, 62], 60: [55, 62]}

shots = []
sound_marks = {
    0: [{"type": "whoosh_air", "at": 0}],
    4: [{"type": "bell_pop", "word": 12}],
    13: [{"type": "transition", "at": 0}],
    17: [{"type": "loading_soft", "at": 0, "gain": -4}, {"type": "clock_tick", "at": 6, "dur": 2.98, "gain": -4}, {"type": "money", "word": 20, "gain": -10}],
    21: [{"type": "pop_soft_in", "word": 23}],
    25: [{"type": "riser", "at": 0, "lead": 1.84}],
    33: [{"type": "camera_shutter", "word": 38}],
    51: [{"type": "whoosh_quick", "at": 0}],
    67: [{"type": "transition", "at": 0}],
    75: [{"type": "pop_soft", "at": 0}],
    79: [{"type": "transition", "at": 0}],
    83: [{"type": "loading_anim", "at": 0, "dur": 3.81, "gain": -4}],
    89: [{"type": "whoosh_short", "at": 0}],
    93: [{"type": "click", "word": 96}],
    106: [{"type": "pop_b", "at": 0}],
    127: [{"type": "riser_fear", "at": 0, "lead": 7.15}, {"type": "whoosh_air", "at": 0}],
    130: [{"type": "pop_c", "word": 135}],
    138: [{"type": "pop_soft_in", "at": 0}],
    142: [{"type": "transition", "at": 0}, {"type": "riser", "at": 0, "lead": 1.84}],
    147: [{"type": "riser_burst", "at": 0, "lead": 2.31}],
    153: [{"type": "whoosh_quick", "at": 0}],
    158: [{"type": "bell_pop", "at": 0}, {"type": "clock_tick", "at": 0, "dur": 2.98, "gain": -7}],
    164: [{"type": "transition", "at": 0}],
}

for i, row in enumerate(P):
    cue, scene_id, framing, face, face2, action, group, crowd, tag = row
    endcue = CUES[i + 1] if i + 1 < len(CUES) else len(words)
    scene = SCENES[scene_id]
    positions = scene["positions"]
    pip_pos = {
        67: [-4, -3], 69: [-1, -3], 71: [-1, -3], 75: [-1, -3],
        118: [-2, -4], 123: [1, -6], 127: [4, -8], 130: [6, -10],
        142: [-4, -13],
    }.get(cue, positions["pip"])
    pip_to = {67: [-1, -3], 118: [1, -6], 123: [4, -8], 127: [6, -10], 142: [-1.6, -6]}.get(cue)
    bapak_pos = {67: [2, -3], 69: [2, -3], 71: [2, -3], 75: [2, -3]}.get(cue, positions["bapak"])
    dito_pos = {142: [-1, -13]}.get(cue, positions["dito"])
    dito_to = [0, -6] if cue == 142 else None
    actors = []
    pip_talk = PIP_DIALOGUE.get(cue)
    pip_action = {
        "wake": "handUpQuick", "lookUp": "pointUp", "pointUp": "pointUp", "shrug": "shrugOut",
        "study": "pointUp", "phone": "handUpQuick", "phoneDown": "shrugOut", "lookAround": None,
        "wave": "wave", "handUp": "handUpQuick", "guide": "pointUp", "listen": None,
        "guideWalk": "walk", "stumble": "shrugOut", "arrive": None, "phoneUp": "handUpQuick",
        "phoneDead": "shrugOut", "keepTalking": "handUpQuick", "radioLook": None, "gust": "shrugOut",
        "runA": "runLeaning", "runB": "runLeaning", "runC": "runLeaning", "catch": "reachForward",
        "holdPaper": "reachForward", "paperDuo": "reachForward", "runToStage": "runLeaning",
        "ceremony": "pointUp", "cheer": "cheerLoop", "alarm": None, "wakeAgain": "shrugOut",
        "darkAgain": None, "cliffhanger": None,
    }.get(action)
    actors.append(pair_actor("pip", scene, cue, endcue, face, face2, pip_action, pip_talk, pos=pip_pos, to=pip_to))

    if group in ("pair", "dito"):
        char = "bapak" if group == "pair" else "dito"
        p2 = bapak_pos if char == "bapak" else dito_pos
        f0 = "dotSmile" if char == "bapak" else "blank"
        f1 = "worried" if char == "bapak" else "bigHappy"
        act2 = "pointUp" if (char == "bapak" and cue in (58, 60)) else ("reachForward" if char == "dito" and cue == 138 else ("runLeaning" if char == "dito" and cue == 142 else ("cheerLoop" if char == "dito" and cue in (147, 153) else None)))
        talk2 = FATHER_DIALOGUE.get(cue) if char == "bapak" else ([153, 154] if cue == 153 else None)
        actors.append(pair_actor(char, scene, cue, endcue, f0, f1, act2, talk2, pos=p2, to=dito_to if char == "dito" else None))

    # A supporting parent/guide stays in the shot for the dialogue and kitchen mistake.
    if group == "pair" and cue not in (55, 58, 60, 63, 67, 69, 71, 75, 98, 102, 106):
        actors = actors[:1]
    if cue in (98, 102, 106):
        # These beats specifically need the father to react to the fake broadcast.
        if not any(a["character"] == "bapak" for a in actors):
            actors.append(pair_actor("bapak", scene, cue, endcue, "worried", "dotSmile", None, None, pos=bapak_pos))
    if cue in (55, 58, 60, 63, 67, 69, 71, 75):
        # The father remains present through the route question and wrong-kitchen punchline.
        if not any(a["character"] == "bapak" for a in actors):
            actors.append(pair_actor("bapak", scene, cue, endcue, "worried", "worried", "pointUp" if cue in (58, 60) else None, FATHER_DIALOGUE.get(cue), pos=bapak_pos))
    if cue == 98 and not any(a["character"] == "bapak" for a in actors):
        actors.append(pair_actor("bapak", scene, cue, endcue, "worried", "dotSmile", None, None, pos=bapak_pos))

    focus = pip_pos
    second = None
    if group == "pair":
        second = bapak_pos
        if cue in (102, 106): focus = bapak_pos
    elif group == "dito":
        second = dito_pos
    track_to = pip_to
    shake = None
    if cue == 110:
        shake = [{"f0": 2, "f1": 26, "ampDeg": [0.16, 0.3], "mode": "random"}]
    elif cue == 127:
        shake = [{"f0": 2, "f1": 35, "ampDeg": [0.32, 0.42], "mode": "random"}]
    camera = camera_for(framing, focus, second, 0.86, whip=cue in (33, 110, 127, 147), shake=shake, track_to=track_to)

    shot = {
        "id": f"{i + 1:02d}_{cue:03d}_{action}", "cue": cue,
        "set": scene["set"], "setParams": scene["setParams"], "look": scene["look"],
        "actors": actors, "camera": camera, "shadow": scene["shadow"],
    }
    if scene.get("lookOverrides"):
        shot["lookOverrides"] = scene["lookOverrides"]
    if crowd:
        shot["crowds"] = crowd_for(crowd, 101 + cue)
    if tag in ("flags", "prepProps"):
        items = flag_items(x=7.0, y=6.9, z=-14.0, scale=0.8) if scene_id != "street" else flag_items(x=5.5, y=6.3, z=-16.0, scale=0.7)
        if tag == "prepProps":
            items += [
                {"shape": "box", "pos": [-3.6, 0.22, -5.0], "size": [1.25, 0.06, 0.82], "color": "#f4ead7", "rotY": 12, "rotZ": -3},
                {"shape": "box", "pos": [-2.7, 0.18, -5.7], "size": [0.95, 0.05, 0.72], "color": "#fff8ec", "rotY": -18, "rotZ": 4},
            ]
        shot["vfx"] = [prop_effect(items)]
    elif tag == "studyProps":
        shot["vfx"] = [prop_effect([
            {"shape": "box", "pos": [-6.4, 3.22, -3.0], "size": [1.25, 0.16, 0.9], "color": "#754238", "rotY": -8},
            {"shape": "box", "pos": [-6.4, 3.32, -3.0], "size": [1.06, 0.045, 0.74], "color": "#f4e8cf", "rotY": -8},
        ])]
    elif tag == "phone":
        px, pz = (-4.1, -1.4) if scene_id == "street" else (-1.3, -3.5)
        shot["vfx"] = [prop_effect(phone_items(x=px, y=3.55, z=pz))]
    elif tag == "deadPhone":
        shot["vfx"] = [prop_effect(phone_items(x=-1.3, y=3.55, z=-3.5, battery=False))]
    elif tag == "kitchen":
        shot["vfx"] = [prop_effect([
            {"shape": "cyl", "pos": [-6.4, 3.28, -3.0], "size": [0.62, 0.22], "color": "#7a5435"},
            {"shape": "box", "pos": [-6.0, 3.34, -2.6], "size": [0.58, 0.12, 0.42], "color": "#d9b778"},
        ]), {"type": "steam", "pos": [-6.4, 3.45, -3.0], "count": 8, "spread": 1.4, "rise": 2.8, "size": 1.6, "period": 95, "opacity": 0.2}]
    elif tag == "papers":
        froms = {110: [-6, 5, -7], 114: [-4, 5.5, -6], 118: [-2, 5.5, -8], 123: [2, 5.0, -10], 127: [0, 5.8, -9]}
        tos = {110: [6, 6, -16], 114: [7, 6, -14], 118: [8, 5.4, -17], 123: [9, 3.6, -18], 127: [10, 4, -18]}
        shot["vfx"] = [{"type": "paperFlutter", "count": 4 if cue < 127 else 3, "from": froms.get(cue, [-3, 5, -6]), "to": tos.get(cue, [8, 4, -16]), "duration": 52 if cue < 123 else 42, "spread": [1.3, 0.7, 1.2], "seed": cue + 19}]
    elif tag == "catch":
        shot["vfx"] = [{"type": "paperFlutter", "count": 1, "from": [5.0, 5.1, -10.8], "to": [6.2, 4.5, -11.8], "duration": 24, "spread": [0.15, 0.1, 0.15], "seed": cue + 19}]
    elif tag == "flag":
        shot["vfx"] = [prop_effect(flag_items(x=5.0, y=7.5, z=-12.5, scale=1.15))]
    elif tag == "alarm":
        shot["vfx"] = [prop_effect(phone_items(x=-0.7, y=2.2, z=-0.8, battery=True))]
    elif tag == "embers":
        shot["vfx"] = [{"type": "embers", "count": 110, "box": [22, 12, 20], "centre": [-1, 7, -8], "size": 0.12, "gain": 0.8, "wind": [0.4, 0.2]}]
    if tag == "cheer":
        shot["sound"] = "hit" if cue == 153 else "whoosh"
    elif cue in (33, 67, 127, 147, 158):
        shot["sound"] = "hit"
    if cue in (33, 110, 118, 147, 153):
        shot["motionBlur"] = "auto"
    if cue in sound_marks:
        shot["sfx"] = sound_marks[cue]
    shots.append(shot)

story = {
    "scale": 1,
    "title": "AKU TERBANGUN\nDI HARI PROKLAMASI...",
    "titleDurationFrames": 86,
    "fadeOutFrames": 15,
    "audio": "audio/hari-proklamasi-mix.wav",
    "names": ["Dito"],
    "sfx": ["Merdeka"],
    "endHoldFrames": 32,
    "shots": shots,
}
(ROOT / "story.json").write_text(json.dumps(story, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

# A compact cue audit makes later timing edits less error-prone.
report = ["cue  start   shot  set             beat", "---  ------  ----  --------------  ----------------"]
for i, (cue, scene_id, framing, *rest) in enumerate(P):
    report.append(f"{cue:03d}  {words[cue]['t']:6.2f}  {i + 1:4d}  {SCENES[scene_id]['set']:<14}  {rest[5]}")
(ROOT / "shot-cues.txt").write_text("\n".join(report) + "\n", encoding="utf-8")
print(f"Wrote {len(shots)} shots to {ROOT / 'story.json'} ({words[0]['t']:.2f}s start, {words[-1]['end']:.2f}s final word).")
