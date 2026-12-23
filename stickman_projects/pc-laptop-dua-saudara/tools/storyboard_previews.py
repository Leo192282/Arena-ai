#!/usr/bin/env python3
"""Preview storyboard kode (Pillow), bukan render engine 3D/AI image generator."""
from __future__ import annotations

import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

PROJECT = Path(__file__).resolve().parents[1]
ROOT = PROJECT.parents[1]
OUT = PROJECT / 'previews'
FONT = ROOT / '.claude/skills/creative-aldi-stickman-animation/assets/fonts/Poppins-Bold.ttf'
W, H = 1080, 1920
INK = '#101827'
ORANGE = '#f97316'
BLUE = '#2563eb'
CYAN = '#42e8ff'
PALE = '#b9e9ff'
YELLOW = '#ffd34e'
WHITE = '#f8fafc'


def font(size):
    return ImageFont.truetype(str(FONT), int(size)) if FONT.exists() else ImageFont.load_default()


def gradient(top, bottom):
    im = Image.new('RGB', (W, H), top)
    d = ImageDraw.Draw(im)
    a = tuple(int(top[i:i+2], 16) for i in (1, 3, 5))
    b = tuple(int(bottom[i:i+2], 16) for i in (1, 3, 5))
    for y in range(H):
        k = y / (H - 1)
        d.line((0, y, W, y), fill=tuple(round(a[i] * (1-k) + b[i] * k) for i in range(3)))
    return im


def rr(d, box, radius, fill, outline=None, width=4):
    d.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def text(d, xy, value, size, fill=WHITE, anchor='mm', stroke=0):
    d.text(xy, value, font=font(size), fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill='#07111f')


def pill(d, x, y, value, color=WHITE, size=34, bg='#0b1728'):
    f = font(size)
    box = d.textbbox((0, 0), value, font=f)
    tw, th = box[2]-box[0], box[3]-box[1]
    rr(d, (x-tw/2-26, y-th/2-18, x+tw/2+26, y+th/2+18), 22, bg, '#28415d', 2)
    text(d, (x, y), value, size, color)


def floor(d, color='#17324a', horizon=1120):
    d.polygon([(0,horizon),(W,horizon),(W,H),(0,H)], fill=color)
    for i in range(-5, 7):
        x = W/2 + i*145
        d.line((W/2+(x-W/2)*.22,horizon,x,H), fill='#28445d', width=3)
    for y in (horizon+90,horizon+220,horizon+420,horizon+700):
        d.line((0,y,W,y), fill='#28445d', width=3)


def shadow(d, x, y, rx=150, ry=35):
    d.ellipse((x-rx,y-ry,x+rx,y+ry), fill=(0,0,0,65))


def stick(d, x, y, scale=1, color=ORANGE, hair='#111827', glasses=False, bag=False, pose='idle', label_text=None, female=False):
    def p(v): return int(v*scale)
    def line(points, fill=INK, width=12): d.line([(x+p(a),y+p(b)) for a,b in points], fill=fill, width=max(3,p(width)), joint='curve')
    shadow(d,x,y+p(18),p(78),p(18))
    line([(-28,-18),(-42,2),( -58,8)],width=12)
    line([(28,-18),(42,2),(58,8)],width=12)
    d.ellipse((x+p(-78),y+p(-2),x+p(-38),y+p(22)),fill=WHITE if bag else '#263244',outline=INK,width=p(5))
    d.ellipse((x+p(38),y+p(-2),x+p(78),y+p(22)),fill=WHITE if bag else '#263244',outline=INK,width=p(5))
    line([(0,-155),(0,-35)],width=14)
    if pose=='point': line([(0,-130),(62,-145),(95,-175)],width=12); line([(0,-130),(-55,-100),(-72,-65)],width=12)
    elif pose=='carry': line([(0,-130),(55,-95),(75,-60)],width=12); line([(0,-130),(-55,-95),(-75,-60)],width=12)
    elif pose=='wave': line([(0,-130),(65,-170),(78,-205)],width=12); line([(0,-130),(-55,-100),(-72,-65)],width=12)
    else: line([(0,-130),(55,-95),(65,-60)],width=12); line([(0,-130),(-55,-95),(-65,-60)],width=12)
    rr(d,(x+p(-48),y+p(-150),x+p(48),y+p(-45)),p(30),color,INK,p(6))
    d.polygon([(x+p(-28),y+p(-152)),(x+p(0),y+p(-180)),(x+p(28),y+p(-152))],fill=color,outline=INK,width=p(5))
    if bag:
        d.line((x+p(-35),y+p(-138),x+p(45),y+p(-47)),fill='#0b2546',width=p(13))
        rr(d,(x+p(17),y+p(-82),x+p(80),y+p(-15)),p(13),BLUE,INK,p(5))
        d.line((x+p(28),y+p(-58),x+p(68),y+p(-58)),fill='#8bd4ff',width=p(5))
    d.ellipse((x+p(-58),y+p(-245),x+p(58),y+p(-145)),fill='#fffaf1',outline=INK,width=p(6))
    d.arc((x+p(-60),y+p(-252),x+p(60),y+p(-175)),180,350,fill=hair,width=p(22))
    if female:
        d.arc((x+p(-70),y+p(-230),x+p(70),y+p(-120)),35,145,fill=hair,width=p(18))
    d.ellipse((x+p(-24),y+p(-207),x+p(-13),y+p(-194)),fill=INK)
    d.ellipse((x+p(13),y+p(-207),x+p(24),y+p(-194)),fill=INK)
    d.arc((x+p(-18),y+p(-184),x+p(18),y+p(-160)),0,170,fill=INK,width=p(5))
    if glasses:
        d.ellipse((x+p(-42),y+p(-218),x+p(-7),y+p(-182)),outline=INK,width=p(6))
        d.ellipse((x+p(7),y+p(-218),x+p(42),y+p(-182)),outline=INK,width=p(6))
        d.line((x+p(-7),y+p(-200),x+p(7),y+p(-200)),fill=INK,width=p(5))
    if label_text: pill(d,x,y+p(75),label_text,WHITE,28)


def desktop(d,x,y,scale=1,face=False,look=0):
    def p(v): return int(v*scale)
    shadow(d,x+p(25),y+p(28),p(190),p(35))
    d.polygon([(x+p(-190),y+p(-200)),(x+p(-92),y+p(-230)),(x+p(-92),y+p(0)),(x+p(-190),y+p(30))],fill='#263244',outline=INK,width=p(6))
    d.polygon([(x+p(-190),y+p(-200)),(x+p(-125),y+p(-220)),(x+p(-125),y+p(15)),(x+p(-190),y+p(30))],fill='#344155',outline=INK,width=p(4))
    rr(d,(x+p(-178),y+p(-105),x+p(-140),y+p(-70)),p(9),CYAN,INK,p(3))
    d.polygon([(x+p(-80),y+p(-260)),(x+p(155),y+p(-285)),(x+p(170),y+p(-75)),(x+p(-65),y+p(-50))],fill='#111827',outline=INK,width=p(6))
    d.polygon([(x+p(-60),y+p(-240)),(x+p(140),y+p(-260)),(x+p(152),y+p(-92)),(x+p(-48),y+p(-72))],fill='#153c68',outline='#60d9ff',width=p(4))
    d.polygon([(x+p(-50),y+p(-230)),(x+p(130),y+p(-248)),(x+p(140),y+p(-105)),(x+p(-40),y+p(-87))],fill='#72cfff')
    d.polygon([(x+p(-40),y+p(-180)),(x+p(135),y+p(-198)),(x+p(140),y+p(-105)),(x+p(-35),y+p(-87))],fill='#1b527f')
    if face:
        for ex in (-5,75):
            d.ellipse((x+p(ex-13),y+p(-170),x+p(ex+13),y+p(-140)),fill=WHITE)
            d.ellipse((x+p(ex-5+look*6),y+p(-163),x+p(ex+5+look*6),y+p(-151)),fill=INK)
        d.arc((x+p(8),y+p(-135),x+p(65),y+p(-103)),0,160,fill=WHITE,width=p(5))
    d.polygon([(x+p(20),y+p(-65)),(x+p(62),y+p(-70)),(x+p(65),y+p(-15)),(x+p(23),y+p(-10))],fill='#263244',outline=INK,width=p(4))
    d.polygon([(x+p(-10),y+p(-12)),(x+p(105),y+p(-20)),(x+p(125),y+p(5)),(x+p(6),y+p(14))],fill='#263244',outline=INK,width=p(4))
    d.polygon([(x+p(-25),y+p(20)),(x+p(130),y+p(6)),(x+p(155),y+p(48)),(x+p(-5),y+p(62))],fill='#111827',outline=INK,width=p(4))
    for r in range(3):
        for c in range(8): d.rectangle((x+p(-10+c*15),y+p(28+r*8),x+p(-1+c*15),y+p(32+r*8)),fill='#344155')
    d.ellipse((x+p(160),y+p(28),x+p(190),y+p(58)),fill='#111827',outline=INK,width=p(4))
    d.line((x+p(-110),y+p(18),x+p(-130),y+p(65),x+p(-20),y+p(72)),fill=INK,width=p(8))


def laptop(d,x,y,scale=1,face=False,look=0):
    def p(v): return int(v*scale)
    shadow(d,x,y+p(25),p(155),p(30))
    d.polygon([(x+p(-130),y+p(-200)),(x+p(105),y+p(-230)),(x+p(125),y+p(-35)),(x+p(-110),y+p(-10))],fill='#dce6ee',outline=INK,width=p(6))
    d.polygon([(x+p(-112),y+p(-182)),(x+p(92),y+p(-208)),(x+p(108),y+p(-51)),(x+p(-96),y+p(-28))],fill='#173c67',outline=CYAN,width=p(4))
    d.polygon([(x+p(-104),y+p(-174)),(x+p(85),y+p(-198)),(x+p(99),y+p(-65)),(x+p(-90),y+p(-40))],fill='#72cfff')
    d.polygon([(x+p(-95),y+p(-130)),(x+p(92),y+p(-150)),(x+p(99),y+p(-65)),(x+p(-88),y+p(-40))],fill='#1b527f')
    if face:
        for ex in (-48,42):
            d.ellipse((x+p(ex-12),y+p(-132),x+p(ex+12),y+p(-105)),fill=WHITE)
            d.ellipse((x+p(ex-5+look*6),y+p(-124),x+p(ex+5+look*6),y+p(-113)),fill=INK)
        d.arc((x+p(-28),y+p(-96),x+p(28),y+p(-68)),0,160,fill=WHITE,width=p(5))
    d.polygon([(x+p(-110),y+p(-10)),(x+p(125),y+p(-35)),(x+p(175),y+p(38)),(x+p(-75),y+p(65))],fill='#dce6ee',outline=INK,width=p(6))
    d.polygon([(x+p(-85),y+p(3)),(x+p(100),y+p(-14)),(x+p(132),y+p(24)),(x+p(-53),y+p(42))],fill='#9eafc2')
    for r in range(3):
        for c in range(8): d.polygon([(x+p(-72+c*18+r*5),y+p(7+r*8)),(x+p(-61+c*18+r*5),y+p(5+r*8)),(x+p(-56+c*18+r*5),y+p(11+r*8)),(x+p(-67+c*18+r*5),y+p(13+r*8))],fill='#e5edf5')
    d.ellipse((x+p(106),y+p(22),x+p(132),y+p(48)),fill=YELLOW,outline=INK,width=p(4))


def book(d,x,y,scale=1,open=False):
    def p(v): return int(v*scale)
    d.polygon([(x+p(-100),y+p(-20)),(x+p(0),y+p(-58)),(x+p(115),y+p(-18)),(x+p(15),y+p(22))],fill='#5d321d',outline=INK,width=p(6))
    d.polygon([(x+p(-88),y+p(-18)),(x+p(0),y+p(-48)),(x+p(102),y+p(-16)),(x+p(14),y+p(12))],fill='#f6e6bd')
    d.polygon([(x+p(-100),y+p(-20)),(x+p(0),y+p(-58)),(x+p(115),y+p(-18)),(x+p(15),y+p(22))],outline='#a66b36',width=p(8))
    d.line((x+p(-50),y+p(-20),x+p(20),y+p(-34),x+p(72),y+p(-18)),fill=CYAN,width=p(7))
    if open:
        d.ellipse((x+p(-125),y+p(-105),x+p(125),y+p(65)),outline=CYAN,width=p(8))


def eniac(d,x,y,scale=1,t=0):
    def p(v): return int(v*scale)
    for i in range(5):
        xx=x+p((i-2)*115)
        d.polygon([(xx+p(-50),y+p(-290)),(xx+p(12),y+p(-315)),(xx+p(12),y+p(35)),(xx+p(-50),y+p(60))],fill='#4f443a',outline=INK,width=p(5))
        d.polygon([(xx+p(-50),y+p(-290)),(xx+p(38),y+p(-285)),(xx+p(38),y+p(62)),(xx+p(-50),y+p(60))],fill='#6d5b46',outline=INK,width=p(5))
        rr(d,(xx+p(-42),y+p(-270),xx+p(30),y+p(45)),p(8),'#252b32',INK,p(4))
        for r in range(8):
            for c in range(4):
                on=math.sin(t*3+r*2+c+i)>.1
                d.ellipse((xx+p(-30+c*15),y+p(-250+r*33),xx+p(-23+c*15),y+p(-243+r*33)),fill='#ffd477' if on else '#66553e')
        for r in range(3): d.line((xx+p(-35),y+p(-220+r*95),xx+p(24),y+p(-220+r*95)),fill='#8d7758',width=p(3))
    for i in range(8): d.line((x+p(-250+i*65),y+p(70),x+p(-210+i*65),y+p(110),x+p(-150+i*65),y+p(115)),fill='#b66e43' if i%2 else '#2c91af',width=p(7))


def chip(d,x,y,scale=1,label_text='4004'):
    def p(v): return int(v*scale)
    for i in range(8):
        d.line((x+p(-80+i*23),y+p(-65),x+p(-80+i*23),y+p(-92)),fill='#c8d5e5',width=p(9))
        d.line((x+p(-80+i*23),y+p(65),x+p(-80+i*23),y+p(92)),fill='#c8d5e5',width=p(9))
    rr(d,(x+p(-100),y+p(-75),x+p(100),y+p(75)),p(18),'#111827',CYAN,p(5))
    text(d,(x,y),label_text,p(50),WHITE)


def base(scene,title,subtitle,sepia=False):
    im=gradient('#d4ae76' if sepia else '#10243e','#142b48' if sepia else '#071222')
    d=ImageDraw.Draw(im,'RGBA')
    floor(d,'#6b5038' if sepia else '#112d47',1120)
    text(d,(72,74),'PREVIEW STORYBOARD',28,CYAN,'lm')
    text(d,(72,130),title,62,WHITE,'lm',3)
    text(d,(72,205),subtitle,30,PALE,'lm')
    return im,d


def scene2(t):
    im,d=base('02','ADEGAN 2 • ENIAC','Transisi Buku Waktu ke 1945',True)
    pill(d,170,330,'1945',YELLOW,52,'#17283b')
    d.ellipse((105,470,430,875),outline=CYAN,width=13)
    d.ellipse((132,500,403,845),outline='#89f3ff',width=4)
    for i in range(7):
        a=t*1.5+i*.8; x=267+math.cos(a)*145; y=672+math.sin(a)*182
        d.ellipse((x-10,y-10,x+10,y+10),fill=CYAN)
    stick(d,270,1080,1.05,ORANGE,glasses=True,bag=True,pose='point')
    book(d,355,920,.78,True)
    eniac(d,675,850,1.05,t)
    stick(d,680,1150,.58,'#6b4d37',hair='#33251d')
    stick(d,925,1150,.58,'#6d7784',hair='#33251d',glasses=True)
    pill(d,665,1240,'JOHN MAUCHLY',WHITE,27)
    pill(d,865,1300,'J. PRESPER ECKERT',WHITE,27)
    colors=['#8d5b75','#5d7c95','#b57843','#6b8a61','#9a6b52','#6d5d91']
    for i,c in enumerate(colors): stick(d,470+i*82,1440,.32,c,hair='#2b2020',female=True)
    pill(d,540,1585,'6 PROGRAMMER ENIAC',CYAN,36)
    pill(d,540,1710,'SEBESAR RUANGAN',WHITE,48)
    return im


def scene6(t):
    im,d=base('06','ADEGAN 6 • KOMPONEN','Komponen dua layar: HDD ke SSD')
    d.line((540,330,540,1500),fill='#52718f',width=5)
    pill(d,270,335,'DEK',CYAN,38); pill(d,810,335,'LAP',PALE,38)
    desktop(d,255,740,.82,True,0); laptop(d,820,740,.82,True,0)
    for x in (245,815): chip(d,x,1040,.65,'CPU')
    if t<1.15:
        for x in (245,815):
            d.ellipse((x-75,1320,x+75,1450),fill='#8f9eaf',outline=INK,width=6)
            d.ellipse((x-48,1342,x+48,1428),fill='#dce8f1',outline='#52677d',width=5)
            d.line((x,1385,x+50,1405),fill='#263244',width=9)
        pill(d,540,1540,'HARD DISK',WHITE,42)
    else:
        for x in (245,815): chip(d,x,1380,.58,'SSD')
        pill(d,540,1540,'SSD',CYAN,46)
    d.line((390,1370,690,1370),fill=CYAN,width=8)
    d.polygon([(690,1370),(650,1348),(650,1392)],fill=CYAN)
    for i in range(3):
        q=(t*.45+i/3)%1; x=390+300*q
        d.ellipse((x-7,1363,x+7,1377),fill='#e4fcff')
    stick(d,540,1720,.58,ORANGE,glasses=True,bag=True,pose='point')
    pill(d,540,1830,'BANYAK ORANG',PALE,30)
    return im


def scene7(t):
    im,d=base('07','ADEGAN 7 • PC VS LAPTOP','Dek vs Lap • Leo penengah')
    d.line((540,330,540,1500),fill='#52718f',width=5)
    for i in range(3):
        y=400+((t*140+i*310)%900)
        d.ellipse((535,y,545,y+10),fill='#8aefff')
    pill(d,270,335,'DEK',CYAN,38); pill(d,810,335,'LAP',PALE,38)
    desktop(d,255,930,1.0,True,1 if t>1.1 else 0); laptop(d,820,930,1.0,True,-1 if t>1.1 else 0)
    stick(d,540,1250,.92,ORANGE,glasses=True,bag=True,pose='point')
    for x,col,mark in ((270,'#34d399','+'),(810,'#34d399','+')):
        rr(d,(x-175,1320,x+175,1430),28,'#0b2e29',col,5); text(d,(x,1375),mark+'  KELEBIHAN',31,col)
    for x,col,mark in ((270,'#fb7185','-'),(810,'#fb7185','-')):
        rr(d,(x-175,1470,x+175,1580),28,'#351d2c',col,5); text(d,(x,1525),mark+'  KEKURANGAN',31,col)
    pill(d,540,1710,'BEDANYA?',WHITE,48)
    return im


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for key, fn in [('s02_eniac',scene2),('s06_komponen',scene6),('s07_pc_vs_laptop',scene7)]:
        still=fn(1.25)
        still.save(OUT/f'{key}.png',optimize=True)
        frames=[]
        for i in range(18):
            frame=fn(i/8).resize((540,960),Image.Resampling.LANCZOS).convert('P',palette=Image.Palette.ADAPTIVE,colors=192)
            frames.append(frame)
        frames[0].save(OUT/f'{key}.gif',save_all=True,append_images=frames[1:],duration=125,loop=0,optimize=False,disposal=2)
        print(key, (OUT/f'{key}.png').stat().st_size, (OUT/f'{key}.gif').stat().st_size)


if __name__=='__main__': main()
