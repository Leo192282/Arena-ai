#!/usr/bin/env python3
"""Worker Canvas 2D CPU (Skia) untuk Lite3D. Tidak memakai Chromium/WebGL."""
from __future__ import annotations

import base64
import ctypes
import json
import math
import os
import re
import subprocess
import sys
import traceback
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1]
SKILL = PROJECT.parents[1] / '.claude' / 'skills' / 'creative-aldi-stickman-animation'
STUBS = PROJECT / '.tools' / 'skia-raster'

try:
    ctypes.CDLL('libEGL.so.1')
    ctypes.CDLL('libGL.so.1')
except OSError:
    if not os.environ.get('PC_LAPTOP_RASTER_LIBS'):
        subprocess.run([str(PROJECT / 'tools' / 'build_skia_raster.sh')], check=True)
        env = os.environ.copy()
        env['PC_LAPTOP_RASTER_LIBS'] = '1'
        env['LD_LIBRARY_PATH'] = str(STUBS) + (':' + env['LD_LIBRARY_PATH'] if env.get('LD_LIBRARY_PATH') else '')
        os.execve(sys.executable, [sys.executable, str(Path(__file__).resolve()), *sys.argv[1:]], env)

import skia  # noqa: E402
from PIL import ImageColor  # noqa: E402

FONT = skia.Typeface.MakeFromFile(str(SKILL / 'assets' / 'fonts' / 'Poppins-Bold.ttf'))
if not FONT:
    raise RuntimeError('Font Poppins-Bold.ttf tidak ditemukan')

DEFAULT = dict(fillStyle='#000000', strokeStyle='#000000', globalAlpha=1.0, lineWidth=1.0, lineCap='butt', lineJoin='miter', miterLimit=10.0, font='10px sans-serif', textAlign='start', textBaseline='alphabetic', globalCompositeOperation='source-over', shadowColor='rgba(0,0,0,0)', shadowBlur=0.0, shadowOffsetX=0.0, shadowOffsetY=0.0)
BLEND = {'source-over':skia.BlendMode.kSrcOver, 'lighter':skia.BlendMode.kPlus, 'multiply':skia.BlendMode.kMultiply, 'screen':skia.BlendMode.kScreen, 'destination-out':skia.BlendMode.kDstOut, 'destination-in':skia.BlendMode.kDstIn, 'source-atop':skia.BlendMode.kSrcATop, 'destination-over':skia.BlendMode.kDstOver, 'copy':skia.BlendMode.kSrc, 'xor':skia.BlendMode.kXor}
CAP = {'butt':skia.Paint.kButt_Cap,'round':skia.Paint.kRound_Cap,'square':skia.Paint.kSquare_Cap}
JOIN = {'miter':skia.Paint.kMiter_Join,'round':skia.Paint.kRound_Join,'bevel':skia.Paint.kBevel_Join}
FONTS = {}
MEASURE = {}
GRADIENTS = {}
SURFACES = {}


def color(value):
    if isinstance(value, (list, tuple)):
        a = value[3] if len(value)>3 else 1
        return tuple(float(x)/255 for x in value[:3]) + (float(a),)
    if not isinstance(value, str): return (0,0,0,1)
    v=value.strip().lower()
    if v in ('transparent','none'): return (0,0,0,0)
    if v.startswith('#'):
        h=v[1:]
        if len(h) in (3,4): h=''.join(x*2 for x in h)
        if len(h) in (6,8):
            return tuple(int(h[i:i+2],16)/255 for i in (0,2,4)) + (int(h[6:8],16)/255 if len(h)==8 else 1,)
    m=re.match(r'rgba?\(\s*([^)]*)\)',v)
    if m:
        parts=[x.strip() for x in m.group(1).split(',')]
        if len(parts)>=3:
            rgb=[float(x[:-1])*255/100 if x.endswith('%') else float(x) for x in parts[:3]]
            return tuple(max(0,min(255,x))/255 for x in rgb)+(float(parts[3]) if len(parts)>3 else 1,)
    try:
        rgb=ImageColor.getrgb(v)
        return tuple(x/255 for x in rgb[:3])+(rgb[3]/255 if len(rgb)>3 else 1)
    except (ValueError,TypeError): return (0,0,0,1)


def rgba(value):
    r,g,b,a=color(value)
    return skia.Color4f(r,g,b,max(0,min(1,a)))


def rgba_int(value):
    r,g,b,a=color(value)
    return skia.ColorSetARGB(round(max(0,min(1,a))*255),round(r*255),round(g*255),round(b*255))


def font_for(style):
    m=re.search(r'(\d*\.?\d+)\s*px',str(style))
    size=float(m.group(1)) if m else 10.0
    size=max(.01,size)
    if size not in FONTS:
        f=skia.Font(FONT,size)
        f.setSubpixel(True); f.setLinearMetrics(True); f.setEdging(skia.Font.kAntiAlias)
        FONTS[size]=f
    return FONTS[size]


def point(x,y): return skia.Point(x,y)

def rect(x,y,w,h): return skia.Rect.MakeLTRB(min(x,x+w),min(y,y+h),max(x,x+w),max(y,y+h))

def affine(a,b,c,d,e,f): return skia.Matrix.MakeAll(a,c,e,b,d,f,0,0,1)


def matrix_for_gradient(ctx, grad):
    if not grad['matrix']: return None
    inv=skia.Matrix()
    if not ctx.getTotalMatrix().invert(inv): return grad['matrix']
    return skia.Matrix.Concat(inv,grad['matrix'])


class Surface:
    def __init__(self, ident):
        self.id=ident; self.surface=None; self.canvas=None; self.width=0; self.height=0
        self.reset()
    def reset(self):
        self.props=DEFAULT.copy(); self.stack=[]; self.path=skia.Path(); self.current=False
    def resize(self,w,h):
        w=max(0,int(w)); h=max(0,int(h))
        if (w,h)==(self.width,self.height) and self.surface: return
        self.width=w; self.height=h; self.surface=None; self.canvas=None; self.reset()
        if w and h:
            self.surface=skia.Surface.MakeRasterN32Premul(w,h)
            if not self.surface: raise RuntimeError(f'Canvas {w}x{h} tidak bisa dibuat')
            self.canvas=self.surface.getCanvas(); self.canvas.clear(skia.ColorTRANSPARENT)
    def save(self):
        self.stack.append(self.props.copy()); self.canvas.save()
    def restore(self):
        if self.stack:
            self.props=self.stack.pop(); self.canvas.restore()
    def paint(self,style='fill',ignore_shadow=False):
        p=skia.Paint(); p.setAntiAlias(True); p.setStyle(skia.Paint.kFill_Style if style=='fill' else skia.Paint.kStroke_Style)
        p.setBlendMode(BLEND.get(self.props['globalCompositeOperation'],skia.BlendMode.kSrcOver))
        value=self.props['fillStyle' if style=='fill' else 'strokeStyle']
        if isinstance(value,dict) and 'gradient' in value:
            grad=value.get('object') or GRADIENTS.get(value['gradient'])
            if grad:
                shader=grad['shader'](matrix_for_gradient(self.canvas,grad))
                p.setShader(shader); p.setAlphaf(max(0,min(1,self.props['globalAlpha'])))
            else: p.setColor4f(skia.Color4f(0,0,0,0))
        else:
            r,g,b,a=color(value); p.setColor4f(skia.Color4f(r,g,b,a*max(0,min(1,self.props['globalAlpha']))))
        if style=='stroke':
            p.setStrokeWidth(max(.001,float(self.props['lineWidth']))); p.setStrokeCap(CAP.get(self.props['lineCap'],skia.Paint.kButt_Cap)); p.setStrokeJoin(JOIN.get(self.props['lineJoin'],skia.Paint.kMiter_Join)); p.setStrokeMiter(float(self.props['miterLimit']))
        shadow=self.props['shadowColor']; blur=float(self.props['shadowBlur']); sc=color(shadow)[3]
        if not ignore_shadow and blur>0 and sc>0:
            sigma=blur/2
            p.setImageFilter(skia.ImageFilters.DropShadow(float(self.props['shadowOffsetX']),float(self.props['shadowOffsetY']),sigma,sigma,rgba_int(shadow)))
        return p
    def path_rule(self,rule):
        if rule=='evenodd': self.path.setFillType(skia.PathFillType.kEvenOdd)
        else: self.path.setFillType(skia.PathFillType.kWinding)
    def arc(self,args,ellipse=False):
        if ellipse:
            x,y,rx,ry,rot,start,end,ccw=args[:8] if len(args)>=8 else [*args,False]
        else:
            x,y,r,start,end,ccw=args[:6] if len(args)>=6 else [*args,False]; rx=ry=r; rot=0
        if rx<0 or ry<0: return
        tau=math.tau
        delta=end-start
        if not ccw and delta<0: delta=(delta%tau)
        if ccw and delta>0: delta=-((-delta)%tau)
        if abs(end-start)>=tau: delta=-tau if ccw else tau
        if abs(delta)<1e-10: return
        def pt(a):
            xx=rx*math.cos(a); yy=ry*math.sin(a); c=math.cos(rot); s=math.sin(rot)
            return (x+xx*c-yy*s,y+xx*s+yy*c)
        def tangent(a):
            xx=-rx*math.sin(a); yy=ry*math.cos(a); c=math.cos(rot); s=math.sin(rot)
            return (xx*c-yy*s,xx*s+yy*c)
        sx,sy=pt(start)
        if self.current: self.path.lineTo(sx,sy)
        else: self.path.moveTo(sx,sy)
        n=max(1,math.ceil(abs(delta)/(math.pi/2)))
        step=delta/n
        for i in range(n):
            a=start+i*step; b=a+step; k=4/3*math.tan(step/4)
            p0=pt(a); p3=pt(b); d0=tangent(a); d1=tangent(b)
            self.path.cubicTo(p0[0]+k*d0[0],p0[1]+k*d0[1],p3[0]-k*d1[0],p3[1]-k*d1[1],p3[0],p3[1])
        self.current=True
    def text(self,text,x,y,stroke=False,max_width=None):
        f=font_for(self.props['font']); width=f.measureText(str(text))
        align=self.props['textAlign']; x=x-(width/2 if align=='center' else width if align in ('right','end') else 0)
        baseline=self.props['textBaseline']; m=f.getMetrics(); a=m.fAscent; d=m.fDescent
        if baseline=='middle': y-= (a+d)/2
        elif baseline=='top': y-=a
        elif baseline=='bottom': y-=d
        elif baseline=='hanging': y-=a*.8
        if max_width is not None and max_width>0 and width>max_width:
            self.canvas.save(); self.canvas.translate(x,y); self.canvas.scale(max_width/width,1); x=0; y=0
            self.canvas.drawString(str(text),x,y,f,self.paint('stroke' if stroke else 'fill')); self.canvas.restore()
        else: self.canvas.drawString(str(text),x,y,f,self.paint('stroke' if stroke else 'fill'))
    def command(self,method,args):
        if method=='resize': self.resize(*args); return
        if method=='set':
            value=args[1]
            if isinstance(value,dict) and 'gradient' in value and value['gradient'] in GRADIENTS:
                value={'gradient':value['gradient'],'object':GRADIENTS[value['gradient']]}
            self.props[args[0]]=value; return
        if method=='gradient':
            gid,kind,coords,stops=args
            stops=sorted(stops,key=lambda p:p[0]); stops=[(max(0,min(1,float(p))),c) for p,c in stops]
            if not stops: stops=[(0,'transparent'),(1,'transparent')]
            if len(stops)==1: stops=[stops[0],(1,stops[0][1])]
            # Skia requires strictly increasing positions.
            out=[]
            for pos,c in stops:
                if out and pos<=out[-1][0]: pos=min(1,out[-1][0]+1e-6)
                out.append((pos,c))
            colors=[rgba_int(c) for _,c in out]; positions=[p for p,_ in out]
            mat=self.canvas.getTotalMatrix()
            if kind=='linear':
                x0,y0,x1,y1=coords
                fn=lambda m: skia.GradientShader.MakeLinear([point(x0,y0),point(x1,y1)],colors,positions,skia.TileMode.kClamp,0,m)
            else:
                x0,y0,r0,x1,y1,r1=coords
                if r0<=0: fn=lambda m: skia.GradientShader.MakeRadial(point(x1,y1),max(.0001,r1),colors,positions,skia.TileMode.kClamp,0,m)
                else: fn=lambda m: skia.GradientShader.MakeTwoPointConical(point(x0,y0),r0,point(x1,y1),r1,colors,positions,skia.TileMode.kClamp,0,m)
            GRADIENTS[gid]={'shader':fn,'matrix':mat}; return
        if not self.canvas: return
        c=self.canvas
        if method=='save': self.save()
        elif method=='restore': self.restore()
        elif method=='beginPath': self.path=skia.Path(); self.current=False
        elif method=='moveTo': self.path.moveTo(*args); self.current=True
        elif method=='lineTo': self.path.lineTo(*args); self.current=True
        elif method=='quadraticCurveTo': self.path.quadTo(*args); self.current=True
        elif method=='bezierCurveTo': self.path.cubicTo(*args); self.current=True
        elif method=='closePath': self.path.close(); self.current=True
        elif method=='rect': self.path.addRect(rect(*args)); self.current=True
        elif method=='roundRect':
            x,y,w,h,r=args[:5]; r=r[0] if isinstance(r,list) and r else r if not isinstance(r,list) else 0; r=max(0,min(float(r),abs(w)/2,abs(h)/2)); self.path.addRRect(skia.RRect.MakeRectXY(rect(x,y,w,h),r,r)); self.current=True
        elif method=='arc': self.arc(args)
        elif method=='ellipse': self.arc(args,True)
        elif method=='arcTo': self.path.arcTo(*args); self.current=True
        elif method=='fill': self.path_rule(args[0] if args and isinstance(args[0],str) else 'nonzero'); c.drawPath(self.path,self.paint())
        elif method=='stroke': c.drawPath(self.path,self.paint('stroke'))
        elif method=='clip': self.path_rule(args[0] if args and isinstance(args[0],str) else 'nonzero'); c.clipPath(self.path,skia.ClipOp.kIntersect,True)
        elif method=='fillRect': c.drawRect(rect(*args),self.paint())
        elif method=='strokeRect': c.drawRect(rect(*args),self.paint('stroke'))
        elif method=='clearRect':
            p=skia.Paint(); p.setBlendMode(skia.BlendMode.kClear); c.drawRect(rect(*args),p)
        elif method=='translate': c.translate(*args)
        elif method=='scale': c.scale(*args)
        elif method=='rotate': c.rotate(args[0]*180/math.pi)
        elif method=='transform': c.concat(affine(*args))
        elif method=='setTransform': c.setMatrix(affine(*args))
        elif method=='fillText': self.text(args[0],args[1],args[2],False,args[3] if len(args)>3 else None)
        elif method=='strokeText': self.text(args[0],args[1],args[2],True,args[3] if len(args)>3 else None)
        elif method=='drawImage':
            source=SURFACES.get(args[0]); rest=args[1:]
            if not source or not source.surface: return
            img=source.surface.makeImageSnapshot(); sw=source.width; sh=source.height
            if len(rest)==2: sx=sy=0; dw=sw; dh=sh; dx,dy=rest
            elif len(rest)==4: sx=sy=0; dx,dy,dw,dh=rest
            elif len(rest)==8: sx,sy,sw,sh,dx,dy,dw,dh=rest
            else: return
            p=skia.Paint(); p.setAlphaf(max(0,min(1,self.props['globalAlpha']))); p.setBlendMode(BLEND.get(self.props['globalCompositeOperation'],skia.BlendMode.kSrcOver)); p.setAntiAlias(True)
            c.drawImageRect(img,rect(sx,sy,sw,sh),rect(dx,dy,dw,dh),skia.SamplingOptions(skia.FilterMode.kLinear,skia.MipmapMode.kNone),p,skia.Canvas.kStrict_SrcRectConstraint)
        else: raise ValueError(f'Canvas method tidak dikenal: {method}')


def process(req):
    op=req.get('op')
    if op=='measure':
        key=(req.get('font',''),req.get('text',''))
        if key not in MEASURE: MEASURE[key]=font_for(key[0]).measureText(key[1])
        return {'ok':True,'width':MEASURE[key]}
    if op=='frame':
        for ident,method,args in req.get('commands',[]):
            if ident not in SURFACES: SURFACES[ident]=Surface(ident)
            SURFACES[ident].command(method,args)
        ident=req.get('canvas'); s=SURFACES.get(ident)
        if not s or not s.surface: return {'ok':True,'width':0,'height':0}
        path=req.get('path'); fmt=req.get('format','png'); quality=int(req.get('quality',95)); out=None
        if path or req.get('base64'):
            img=s.surface.makeImageSnapshot(); fmt_enum=skia.EncodedImageFormat.kJPEG if fmt=='jpeg' else skia.EncodedImageFormat.kPNG
            data=img.encodeToData(fmt_enum,quality)
            if not data: raise RuntimeError('Skia gagal mengenkode frame')
            if path:
                p=Path(path); p.parent.mkdir(parents=True,exist_ok=True); p.write_bytes(data.bytes())
            if req.get('base64'): out=base64.b64encode(data.bytes()).decode()
        # Hanya ID sementara; state yang masih memakai gradient menyimpan referensi shader.
        GRADIENTS.clear()
        return {'ok':True,'width':s.width,'height':s.height,'bytes':Path(path).stat().st_size if path else None,**({'base64':out} if out is not None else {})}
    if op=='quit': return {'ok':True,'quit':True}
    raise ValueError(f'Operasi worker tidak dikenal: {op}')


def main():
    for raw in sys.stdin.buffer:
        try:
            req=json.loads(raw); result=process(req)
        except Exception as e:
            result={'ok':False,'error':str(e),'trace':traceback.format_exc()}
        sys.stdout.write(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n'); sys.stdout.flush()
        if result.get('quit'): break

if __name__=='__main__': main()
