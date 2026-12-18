import bpy, math, json, os, sys
from mathutils import Vector
from pathlib import Path

ROOT=Path(__file__).resolve().parent; os.chdir(ROOT)
timeline=json.loads(Path('build/timeline.json').read_text(encoding='utf-8'))
sc=timeline['scenes']; fps=30
F=lambda t:max(1,round(t*fps)+1)
start=lambda i:F(sc[i]['start'])
at=lambda i,p:F(sc[i]['start']+sc[i]['duration']*p)
end=lambda i:F(sc[i]['end'])
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
try: scene.render.engine='BLENDER_EEVEE_NEXT'
except TypeError: scene.render.engine='BLENDER_EEVEE'
if hasattr(scene,'eevee'): scene.eevee.taa_render_samples=24
scene.render.resolution_x=1080; scene.render.resolution_y=1920; scene.render.resolution_percentage=100
scene.render.fps=30; scene.frame_start=1; scene.frame_end=F(timeline['duration'])
scene.render.image_settings.file_format='FFMPEG'; scene.render.ffmpeg.format='MPEG4'; scene.render.ffmpeg.codec='H264'
scene.render.filepath='//video_only.mp4'
try: scene.view_settings.view_transform='AgX'
except TypeError:
    try: scene.view_settings.view_transform='Filmic'
    except TypeError: pass
world=bpy.data.worlds.new('Night'); world.use_nodes=True; scene.world=world
world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.004,.002,.014,1)
world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.3
try:
    scene.use_nodes=True; nodes=scene.node_tree.nodes; nodes.clear()
    render=nodes.new('CompositorNodeRLayers'); glare=nodes.new('CompositorNodeGlare'); glare.glare_type='FOG_GLOW'; glare.quality='HIGH'; glare.threshold=1.2
    comp=nodes.new('CompositorNodeComposite'); scene.node_tree.links.new(render.outputs['Image'],glare.inputs['Image']); scene.node_tree.links.new(glare.outputs['Image'],comp.inputs['Image'])
except Exception as e: print('Glare skipped:',e)

def set_bsdf(node,names,val):
    for name in names:
        if name in node.inputs: node.inputs[name].default_value=val; return

def material(name,color,metal=0,emission=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True; b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*color,1); b.inputs['Roughness'].default_value=.32; b.inputs['Metallic'].default_value=metal
    set_bsdf(b,['Coat Weight','Coat'],.35); set_bsdf(b,['Specular IOR Level','Specular'],.45)
    set_bsdf(b,['Emission Color','Emission'],(*color,1)); set_bsdf(b,['Emission Strength'],emission)
    return m

def empty(name,loc=(0,0,0),parent=None):
    o=bpy.data.objects.new(name,None); scene.collection.objects.link(o); o.parent=parent; o.location=loc; return o

def smooth(o):
    if o.type=='MESH':
        o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
        m=o.modifiers.new('Soft edges','BEVEL'); m.width=.045; m.segments=2
        n=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL'); n.keep_sharp=True

def cube(name,loc,scale,mat,parent=None,bevel=True):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.name=name; o.parent=parent; o.location=loc; o.dimensions=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if mat:o.data.materials.append(mat)
    if bevel:smooth(o)
    return o

def cyl(name,loc,r,depth,mat,parent=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=depth); o=bpy.context.object; o.name=name; o.parent=parent; o.location=loc
    o.data.materials.append(mat); smooth(o); return o

def key(o,path,f,val,interp='BEZIER'):
    setattr(o,path,val); o.keyframe_insert(data_path=path,frame=f)
    try:
        for curve in o.animation_data.action.fcurves:
            for kp in curve.keyframe_points:
                if abs(kp.co.x-f)<.01: kp.interpolation=interp
    except (AttributeError,TypeError): pass

def skey(socket,f,val,interp='BEZIER'):
    socket.default_value=val; socket.keyframe_insert(data_path='default_value',frame=f)

def light(name,loc,energy,color,size=5,kind='AREA'):
    d=bpy.data.lights.new(name,kind); d.energy=energy; d.color=color
    if kind=='AREA': d.shape='DISK'; d.size=size
    o=bpy.data.objects.new(name,d); scene.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector((0,14,0))-o.location).to_track_quat('-Z','Y').to_euler(); return o

def pose(o,f,loc=None,rot=None,scale=None,interp='BEZIER'):
    if loc is not None:key(o,'location',f,loc,interp)
    if rot is not None:key(o,'rotation_euler',f,rot,interp)
    if scale is not None:key(o,'scale',f,scale,interp)

def anim_run(c,f0,f1,slow=False):
    step=14 if slow else 8
    for f in range(f0,f1+1,step):
        s=math.sin((f-f0)*math.pi/step); sign=(-1)**((f-f0)//step)
        for k,side in enumerate((-1,1)):
            a=.65*side*sign; pose(c.arms[k],f,rot=(a,0,.15*side)); pose(c.elbows[k],f,rot=(-.4-max(0,a)*.45,0,0))
            pose(c.legs[k],f,rot=(-a,0,0)); pose(c.knees[k],f,rot=(max(.12,a*.7),0,0))

def squash(c,f):
    pose(c.root,f-3,scale=(1,1,1)); pose(c.root,f,scale=(1.16,1.16,.78)); pose(c.root,f+7,scale=(1,1,1),interp='BACK')

yellow=material('Budi yellow',(0.96,.68,.04)); blue=material('Budi blue',(.025,.16,.8)); green=material('Budi green',(.06,.65,.18)); skin=material('Riko skin',(1,.79,.33)); black=material('Black',(.01,.01,.015)); red=material('Red',(.72,.025,.035)); gold=material('Gold',(1,.59,.015),.78); white=material('White',(.98,.99,1)); sweat=material('Sweat',(.03,.5,1),emission=.3); cyan=material('Cyan',(.02,.8,.92)); gray=material('Hammer',(.13,.16,.2),.5); cream=material('Room cream',(.75,.66,.5)); sofa=material('Sofa',(.65,.025,.035)); neon=material('Lens red',(.8,.005,.01),emission=3)

class RobloxCharacter:
    def __init__(self,name,skin,shirt,pants,riko=False):
        self.root=empty(name); self.pelvis=empty(name+' pelvis',(0,0,.83),self.root)
        cube(name+' hips',(0,0,0),(.64,.34,.25),pants,self.pelvis)
        self.torso=empty(name+' torso',(0,0,.16),self.pelvis); cube(name+' body',(0,0,.37),(.8,.38,.7),shirt,self.torso)
        self.head=empty(name+' head',(0,0,.83),self.torso); cyl(name+' head mesh',(0,0,.3),.34,.6,skin,self.head)
        self.arms=[]; self.elbows=[]; self.legs=[]; self.knees=[]
        for side in (-1,1):
            a=empty(name+' shoulder',(.5*side,0,.65),self.torso); self.arms.append(a); cube('upper arm',(0,0,-.2),(.22,.25,.44),shirt,a)
            elbow=empty('elbow',(0,0,-.42),a); self.elbows.append(elbow); cube('forearm',(0,0,-.18),(.19,.22,.36),skin,elbow)
            leg=empty(name+' hip',(.2*side,0,-.09),self.pelvis); self.legs.append(leg); cube('thigh',(0,0,-.2),(.29,.33,.43),pants,leg)
            knee=empty('knee',(0,0,-.4),leg); self.knees.append(knee); cube('shin',(0,0,-.18),(.27,.31,.38),pants,knee)
            cube('eye',(side*.13,-.329,.36),(.075,.022,.13),black,self.head); cube('catchlight',(side*.13-.015,-.346,.39),(.022,.012,.025),white,self.head)
            brow=cube('brow',(side*.13,-.326,.48),(.13,.025,.025),black,self.head); brow.rotation_euler[1]=side*.1
        self.mouths={}
        for expr in ('happy','panic','derp','oof'):
            group=empty(name+' '+expr,(0,0,0),self.head); self.mouths[expr]=group
            if expr=='happy': cube('smile',(0,-.34,.17),(.22,.02,.035),black,group)
            elif expr=='panic': cube('open mouth',(0,-.34,.18),(.13,.02,.15),black,group)
            elif expr=='derp': cube('uneven mouth',(.035,-.34,.17),(.17,.02,.04),black,group)
            else:
                cube('oof mouth',(0,-.35,.17),(.14,.02,.06),black,group)
                for side in (-1,1):
                    for a in (-.7,.7):
                        x=cube('X eye',(side*.13,-.36,.36),(.16,.02,.025),black,group); x.rotation_euler[1]=a
        self.drop=cube('sweat',(.27,-.35,.4),(.055,.025,.11),sweat,self.head)
        if riko:
            cube('tie',(0,-.205,.39),(.1,.025,.39),red,self.torso)
            cube('gold crown',(0,0,.64),(.65,.59,.16),gold,self.head)
            for x in (-.23,0,.23): cube('crown peak',(x,0,.77),(.12,.57,.2),gold,self.head)
            cube('sunglasses',(0,-.36,.37),(.57,.04,.16),black,self.head); cube('red lens strip',(0,-.39,.37),(.52,.025,.025),neon,self.head)
    def expression(self,f,name):
        for k,o in self.mouths.items():key(o,'scale',f,(1,1,1) if k==name else (.001,.001,.001),interp='CONSTANT')
        key(self.drop,'scale',f,(1,1,1) if name=='panic' else (.001,.001,.001),interp='CONSTANT')

# Procedural lava-to-carpet floor.
floor=bpy.data.materials.new('LavaFloor'); floor.use_nodes=True; nt=floor.node_tree; nt.nodes.clear()
out=nt.nodes.new('ShaderNodeOutputMaterial'); mix=nt.nodes.new('ShaderNodeMixShader'); nt.links.new(mix.outputs[0],out.inputs['Surface'])
noise=nt.nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value=4; ramp=nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color=(.15,.006,0,1); ramp.color_ramp.elements[1].color=(1,.24,.003,1)
nt.links.new(noise.outputs['Fac'],ramp.inputs[0]); lava=nt.nodes.new('ShaderNodeEmission'); lava.inputs['Strength'].default_value=3.5; nt.links.new(ramp.outputs['Color'],lava.inputs['Color']); nt.links.new(lava.outputs[0],mix.inputs[1])
checker=nt.nodes.new('ShaderNodeTexChecker'); checker.inputs['Color1'].default_value=(.025,.11,.3,1); checker.inputs['Color2'].default_value=(.7,.62,.45,1); checker.inputs['Scale'].default_value=12
carpet=nt.nodes.new('ShaderNodeBsdfPrincipled'); carpet.inputs['Roughness'].default_value=.9; nt.links.new(checker.outputs['Color'],carpet.inputs['Base Color']); nt.links.new(carpet.outputs[0],mix.inputs[2]); skey(mix.inputs[0],at(5,.42),0); skey(mix.inputs[0],at(5,.53),1)
cube('LavaFloor',(0,14,-.3),(18,36,.2),floor,bevel=False)
for name,y,sy in [('Start',0,3),('Finish',25,4)]:cube(name,(0,y,.02),(4,sy,.45),gray)
for y in (4,6,8):cube('Slippery block',(0,y,.12),(1.7,1.2,.35),cyan)
for y in (12,15):
    cube('hammer platform',(0,y,.0),(2.2,2,.35),gray)
    pivot=empty('Hammer pivot',(0,y,4.3)); cube('Hammer shaft',(0,0,-1.45),(.18,.18,2.9),gray,pivot); cube('Hammer head',(0,0,-3),(2.1,.65,.65),red,pivot)
    for f in range(start(2),end(2)+16,8): pose(pivot,f,rot=(0,math.sin((f-start(2))*.13)*.85,0))
cube('Narrow bridge',(0,20,.12),(.35,4,.22),gold)
chest=empty('Chest',(0,25,.25)); cube('Chest body',(0,0,.37),(1.25,.8,.75),gold,chest); lid=empty('Lid hinge',(0,.4,.75),chest); cube('Chest lid',(0,-.4,.12),(1.3,.82,.25),gold,lid)
pose(lid,start(4),rot=(0,0,0)); pose(lid,at(4,.68),rot=(-1.25,0,0),interp='BACK')
remote=cube('Remote',(0,24.9,1.14),(.23,.48,.09),black)
for i,mat in enumerate((red,green,cyan,white)):cube('Remote button',(-.06+(i%2)*.12,24.8+(i//2)*.14,1.2),(.045,.045,.025),mat)
light('Chest glow',(0,25,1.6),90,(1,.7,.05),kind='POINT')
text=bpy.data.curves.new('Gift title','FONT'); text.body='HADIAH RAHASIA!'; text.align_x='CENTER'; text.size=.35; text.extrude=.012
obj=bpy.data.objects.new('Gift sign',text); scene.collection.objects.link(obj); obj.location=(0,25.8,2.15); obj.rotation_euler=(math.pi/2,0,0); obj.data.materials.append(gold)
room=[]
room.append(cube('back wall',(0,30,4),(18,.3,8),cream)); room.append(cube('left wall',(-9,20,4),(.3,20,8),cream)); room.append(cube('sofa base',(3,27,.65),(3,1.5,.75),sofa)); room.append(cube('sofa back',(3,27.65,1.25),(3,.4,1.5),sofa)); room.append(cube('table',(2,24.3,.55),(1.6,1,.2),cream))
for o in room:
    key(o,'hide_render',1,True,interp='CONSTANT'); key(o,'hide_render',at(5,.5),False,interp='CONSTANT')
light('warm key',(-5,5,9),1600,(1,.72,.42),6); light('rim',(5,18,7),1400,(.1,.4,1),5)
top=light('room light',(0,26,8),0,(1,.93,.8),8); skey(top.data.inputs['Strength'],at(5,.42),0) if top.data.use_nodes else None
key(top.data,'energy',1,0); key(top.data,'energy',at(5,.53),1800)
budi=RobloxCharacter('Budi',yellow,blue,green); riko=RobloxCharacter('Riko',skin,black,gray,True)
for o in [riko.root]:key(o,'hide_render',1,True,interp='CONSTANT'); key(o,'hide_render',start(6),False,interp='CONSTANT')
# Blender parent visibility does not propagate to rendered children: key each descendant too.
for o in list(bpy.data.objects):
    p=o.parent
    while p:
        if p==riko.root:
            key(o,'hide_render',1,True,interp='CONSTANT'); key(o,'hide_render',start(6),False,interp='CONSTANT'); break
        p=p.parent
pose(riko.root,start(6),loc=(3,27,1.3),rot=(math.pi/2,0,-.3)); riko.expression(1,'happy'); riko.expression(start(6),'happy')
for f in range(start(7),end(7),12):pose(riko.arms[1],f,rot=(0,0,.6+.35*math.sin(f*.2)))
# Character action and facial cuts.
for i,expr in enumerate(('happy','panic','panic','panic','happy','derp','derp','derp','oof')): budi.expression(start(i),expr)
for i,y in enumerate((0,2,10,18,24,25,25,25,25)):pose(budi.root,start(i),loc=(0,y,.25),interp='CONSTANT')
pose(budi.root,at(0,.55),loc=(0,0,1.2)); pose(budi.root,end(0),loc=(0,0,.25),interp='BOUNCE')
pose(budi.root,at(1,.7),loc=(.35,7,.35),rot=(0,0,math.radians(35))); pose(budi.root,end(1),loc=(0,9,.25),rot=(0,0,0),interp='BACK'); anim_run(budi,start(1),end(1)); squash(budi,at(1,.72))
pose(budi.root,at(2,.35),loc=(0,12,.08),scale=(1,1,.67)); pose(budi.root,at(2,.65),loc=(0,15,1.25),scale=(1,1,1)); pose(budi.root,end(2),loc=(0,17,.25),interp='BOUNCE'); anim_run(budi,start(2),end(2))
pose(budi.root,end(3),loc=(0,22,.25)); anim_run(budi,start(3),end(3),True)
for side,a in zip((-1,1),budi.arms):pose(a,start(3),rot=(0,0,side*1.4))
pose(budi.root,at(4,.45),loc=(0,24,1.1)); pose(budi.root,at(4,.62),loc=(0,24,.25),interp='BOUNCE'); squash(budi,at(4,.62))
pose(budi.arms[1],at(5,.35),rot=(-1.4,0,-.4)); pose(remote,at(5,.38),loc=(.55,24,1.55))
pose(budi.root,start(8),loc=(0,25,.25),rot=(0,0,0),interp='CONSTANT'); pose(budi.root,at(8,.7),loc=(0,25,.25),rot=(math.pi/2,0,0),interp='BOUNCE')
# One tracked camera; location and target cut at scene boundaries.
camdata=bpy.data.cameras.new('MainCamera'); cam=bpy.data.objects.new('MainCamera',camdata); scene.collection.objects.link(cam); scene.camera=cam; camdata.lens=32
focus=empty('CamTarget',(0,0,1)); track=cam.constraints.new('TRACK_TO'); track.target=focus; track.track_axis='TRACK_NEGATIVE_Z'; track.up_axis='UP_Y'
shots=[((4,-7,3.5),(0,0,1.1)),((5,-2,3.4),(0,4,1)),((5,7,4),(0,12,1.5)),((4,14,3.6),(0,20,1)),((4,20,3.2),(0,25,1.1)),((4,20,3.2),(0,25,1.1)),((7,21,3.6),(3,27,1.3)),((6,22,3.2),(3,27,1.3)),((4,20,3.5),(0,25,1))]
for i,(loc,target) in enumerate(shots):
    pose(cam,start(i),loc=loc,interp='CONSTANT'); pose(focus,start(i),loc=target,interp='CONSTANT')
    endloc=(loc[0]-.8,loc[1]+1.4,loc[2]+.25); endtarget=(target[0],target[1]+(.8 if i in (1,2,3) else 0),target[2]); pose(cam,end(i),loc=endloc); pose(focus,end(i),loc=endtarget)
scene.frame_set(1); Path('build').mkdir(exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'build/budi_obby.blend'))
if '--preview' in sys.argv:
    scene.render.resolution_x=360; scene.render.resolution_y=640; scene.render.resolution_percentage=100
    if hasattr(scene,'eevee'): scene.eevee.taa_render_samples=4
    if hasattr(scene.render,'use_motion_blur'): scene.render.use_motion_blur=False
    scene.render.image_settings.file_format='PNG'; Path('out').mkdir(exist_ok=True)
    for frame,path in [(at(0,.35),'out/c1.png'),(at(6,.45),'out/c2.png')]:
        scene.frame_set(frame); scene.render.filepath=str(ROOT/path); bpy.ops.render.render(write_still=True)
