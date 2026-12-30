"""septic_gaul.py - video01 gaul edition: how a septic tank works, TikTok style.
Job: script.txt (4 gaul lines) + words.json (Arena local aligner timings, voice-01).
Preview render settings come from job.env (FPS=15, RX=540 RY=960, SPP=6); frames are
upscaled to 1080x1920 before the kit captions/encode step (see README.md in this folder).

  python3 septic_gaul.py still 540 960 8 out_dir 1.0 8.0 15.0 24.0
  python3 septic_gaul.py anim 540 960 6 frames 1 428 2
Conventions from scene_template.py: cut face y=0, camera looks along +Y, ground z=0.
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from kitjob import FPS, OFFSET, WORDS, DUR
exec(open(os.path.join(HERE, 'explainer_kit.py'), encoding='utf8').read())
exec(open(os.path.join(HERE, 'scene_extras.py'), encoding='utf8').read())

# ---------------------------------------------------------------- cues (seconds, from words.json via T)
T_HOOK   = T('S01', 'POV');    T_SEPTIC = T('S01', 'septic');  T_PINTER = T('S01', 'pinter')
T_PADAT  = T('S02', 'padat');  T_NGENDAP = T('S02', 'ngendap'); T_CAIR = T('S02', 'cair')
T_RESP   = T('S02', 'resapan'); T_S02E = T('S02', end=True)
T_DISARING = T('S03', 'disaring'); T_AMAN = T('S03', 'aman'); T_RAPI = T('S03', 'rapi'); T_S03E = T('S03', end=True)
T_KAGET  = T('S04', 'kaget');  T_SEHAT = T('S04', 'sehat');    T_BENER = T('S04', 'bener'); T_END = T('S04', end=True)

M_house  = new_mat('house_wall', (0.88, 0.76, 0.58), 0.85)
M_sludge = new_mat('sludge', (0.36, 0.23, 0.12), 0.95)

# ---------------------------------------------------------------- set: soil cutaway (trench open at the front, y<1.8)
box('ENV_soil_back',   -30, 30, 1.8, 30, -30, 0, M_soil)
box('ENV_soil_bottom', -30, 30, 0.0, 1.8, -30, -2.35, M_soil)
box('ENV_soil_left',   -30, -2.4, 0.0, 1.8, -2.35, 0, M_soil)
box('ENV_soil_mid',     0.4, 1.15, 0.0, 1.8, -2.35, -0.35, M_soil)  # top at cap bottom: avoids coplanar z-fighting
box('ENV_soil_right',   3.65, 30, 0.0, 1.8, -2.35, 0, M_soil)
box('ENV_soil_cap',    -2.4, 3.65, 0.0, 1.8, -0.35, 0, M_soil)
box('ENV_lawn_back',   -30, 30, 1.8, 30, 0, 0.015, M_grass)
box('ENV_lawn_front',  -30, 30, 0.0, 1.8, 0, 0.015, M_grass)

# house (left, on the ground)
box('HOUSE_wall', -3.5, -2.7, 0.0, 2.2, 0.0, 2.4, M_house)
box('HOUSE_roof', -3.85, -2.35, -0.25, 2.55, 2.4, 2.62, M_wood)
box('HOUSE_window', -3.35, -2.95, -0.05, 0.01, 1.25, 1.95, M_ink)
box('HOUSE_door', -2.95, -2.55, -0.04, 0.01, 0.0, 1.7, M_wood)

# septic tank shell: open front (y=0), floor/walls/back + two baffles
box('TANK_floor', -2.4, 0.4, 0.0, 1.6, -2.35, -2.2, M_conc)
box('TANK_left',  -2.4, -2.25, 0.0, 1.6, -2.2, -0.35, M_conc)
box('TANK_right',  0.25, 0.4, 0.0, 1.6, -2.2, -0.35, M_conc)
box('TANK_back',  -2.25, 0.25, 1.45, 1.6, -2.2, -0.35, M_conc)
box('TANK_baffle1', -1.45, -1.3, 0.0, 1.6, -1.75, -0.35, M_conc)   # flow passes UNDER (bottom gap)
box('TANK_baffle2', -0.45, -0.3, 0.0, 1.6, -2.2, -1.05, M_conc)   # flow passes OVER (top gap)

# inlet pipe from the house (schematic, on the cut-face plane) + outlet to the resapan field
PIPE_IN = [(-2.95, -0.15, 0.55), (-2.95, -0.15, -0.9), (-2.45, -0.15, -1.15)]
extend(pipe('PIPE_inlet', PIPE_IN), T_HOOK + 0.15, T_SEPTIC + 0.2)
PIPE_OUT = [(0.4, -0.15, -1.0), (1.35, -0.15, -1.02)]
extend(pipe('PIPE_outlet', PIPE_OUT), T_CAIR + 1.0, T_RESP + 0.2)

# resapan (soakaway): gravel bed + three distribution pipes on the cut face
box('RESAPAN_gravel', 1.15, 3.65, 0.1, 1.6, -1.75, -0.85, M_gravel)
tube('PIPE_resapan1', [(1.35, -0.15, -1.02), (3.45, -0.15, -1.02)], 0.055, M_pvc)
tube('PIPE_resapan2', [(1.35, -0.15, -1.28), (3.45, -0.15, -1.28)], 0.055, M_pvc)
tube('PIPE_resapan3', [(1.35, -0.15, -1.54), (3.45, -0.15, -1.54)], 0.055, M_pvc)

# ---------------------------------------------------------------- liquids & sludge (level-clipped prisms)
M_water = water_material('water', (0.10, 0.55, 0.85), 0.62)
lvl = level_box('LVL_tank', -1.5)
water_body('WATER_tank', [(-2.25, -2.2), (-2.25, -0.4), (0.25, -0.4), (0.25, -2.2)], 0.02, 1.45, M_water, lvl)
level(lvl, [(0.0, -1.5), (T_CAIR, -1.38)])
lvl2 = level_box('LVL_sludge', -2.2)
water_body('SLUDGE_layer', [(-2.25, -2.2), (-2.25, -0.4), (-1.45, -0.4), (-1.45, -2.2)], 0.02, 1.45, M_sludge, lvl2)
level(lvl2, [(0.0, -2.2), (T_PADAT, -2.2), (T_NGENDAP + 1.8, -1.92)])

# falling solids chunks while "padat ngendap" is spoken
for i, x in enumerate((-2.02, -1.82, -1.62)):
    ch = sphere(f'SOLID_{i+1}', (x, 0.7, -1.0), 0.11, M_sludge)
    t0 = T_PADAT + 0.25 * i
    show(ch, t0)
    travel(ch, [(t0, (x, 0.7, -1.0)), (T_NGENDAP + 1.1 + 0.25 * i, (x, 0.7, -1.93))])

# flow dots along the water path: in -> under baffle1 -> out to the resapan
flow('FLOW_inlet', front(PIPE_IN), T_PINTER, T_NGENDAP + 1.5)
flow('FLOW_mid', [(-1.6, -0.1, -1.98), (-1.37, -0.1, -1.98), (-1.37, -0.1, -1.55), (-0.8, -0.1, -1.45)], T_CAIR, T_S03E)
flow('FLOW_outlet', [(0.1, -0.1, -1.15), (0.45, -0.1, -1.0), (1.35, -0.1, -1.02)], T_RESP, T_DISARING + 1.5)

# arrows: settling down (S02), percolation down through the soil (S03)
settle = arrow('ARROW_settle', (-1.85, -0.3, -0.85), (-1.85, -0.3, -1.75)); pop(settle, T_PADAT); pulse(settle, T_PADAT + 0.3, T_NGENDAP + 1.2, ip='BEZIER')
for i, x in enumerate((1.8, 2.5, 3.2)):
    dr = arrow(f'ARROW_drip{i+1}', (x, -0.3, -1.62), (x, -0.3, -2.22)); pop(dr, T_DISARING + 0.4 * i); pulse(dr, T_DISARING + 0.4 * i + 0.3, T_AMAN + 0.6, ip='BEZIER')

# ---------------------------------------------------------------- gaul tags (pop in on their cue, vanish before the next beat)
tag = label('TAG_septic', [('SEPTIC TANK', 0.34, M_white), ('PINTER!', 0.34, M_yellow)], pos=(-1.0, -0.38, 0.55), billboard=True)
pop(tag, T_PINTER + 0.1); vanish(tag, T_S02E - 0.2)
tag = label('TAG_padat', [('PADAT', 0.26, M_white), ('NGENDAP!', 0.26, M_yellow)], pos=(-1.85, -0.38, -0.5), billboard=True)
pop(tag, T_NGENDAP); vanish(tag, T_S03E - 0.2)
tag = label('TAG_cair', [('CAIRAN', 0.24, M_white), ('JALAN-JALAN', 0.24, M_yellow)], pos=(1.55, -0.38, -0.3), billboard=True)
pop(tag, T_CAIR + 0.3); vanish(tag, T_S03E - 0.2)
tag = label('TAG_saring', [('DISARING', 0.24, M_white), ('TANAH!', 0.24, M_yellow)], pos=(2.4, -0.38, -2.02), billboard=True)
pop(tag, T_DISARING); vanish(tag, T_SEHAT - 0.1)
tag = label('TAG_final', [('RUMAH SEHAT', 0.38, M_white), ('DARI SINI!', 0.38, M_yellow)], pos=(0.3, -0.38, 0.95), billboard=True)
pop(tag, T_SEHAT + 0.1)

# mascot + tree dressing
mascot, arm_l, arm_r = make_char('MASCOT', (3.55, -0.35, 0.012))
raise_arms((arm_l, arm_r), T_HOOK + 0.3, T_HOOK + 1.3)
raise_arms((arm_l, arm_r), T_SEHAT, T_SEHAT + 1.0)
tree(4.15, 1.3, 2.6)

# ---------------------------------------------------------------- camera
P_WIDE = orbit(88, 7, 15.0, (0.3, 0.4, 0.1))
shot(0.0, T_PADAT - 0.4, P_WIDE, cut=True)
shot(T_PADAT - 0.4, T_DISARING - 0.3, orbit(90, 6, 11.5, (-0.9, 0.6, -1.2)), mv=1.0)
shot(T_DISARING - 0.3, T_SEHAT - 0.2, orbit(90, 7, 12.5, (2.0, 0.6, -1.3)), mv=1.0)
shot(T_SEHAT - 0.2, DUR, orbit(88, 8, 14.0, (0.3, 0.4, 0.2)), mv=1.2)
if MODE == 'none':
    for nm, p in (('house top', (-3.1, 0, 2.6)), ('tank centre', (-1.0, 0, -1.3)), ('resapan', (2.4, 0, -1.3)),
                  ('mascot head', (3.55, -0.35, 1.7)), ('tag septic', (-1.0, -0.38, 0.55)), ('tag final', (0.3, -0.38, 0.95))):
        print(nm, 'on screen (x, y):', project(P_WIDE, p))
render_main()
