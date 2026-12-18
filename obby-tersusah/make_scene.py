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
scene.render.image_settings.file_format='PNG'
scene.render.filepath='//frames/frame'
try: scene.view_settings.view_transform='AgX'
except TypeError:
    try: scene.view_settings.view_transform='Filmic'
    except TypeError: pass
world=bpy.data.worlds.new('Night'); world.use_nodes=True; scene.world=world
world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.004,.002,.014,1)
world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.8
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
        action=o.animation_data.action
        if hasattr(action,'fcurves'): curves=action.fcurves
        else: curves=action.layers[0].strips[0].channelbag(o.animation_data.action_slot).fcurves
        for curve in curves:
            if curve.data_path != path: continue
            for kp in curve.keyframe_points:
                if abs(kp.co.x-f)<.01: kp.interpolation=interp
    except (AttributeError,TypeError,IndexError): pass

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

def anim_run(c,f0,f1,slow=False,arms=True):
    # Opposed, smooth arm/leg swings; knees flex on the swing, not on the planted leg.
    period=40 if slow else 24
    for f in range(f0,f1+1,2):
        phase=2*math.pi*(f-f0)/period
        for k,side in enumerate((-1,1)):
            swing=math.sin(phase)*side
            if arms:
                pose(c.arms[k],f,rot=(-.46*swing-.12,0,.1*side),interp='LINEAR')
                pose(c.elbows[k],f,rot=(-.35-.2*max(0,swing),0,0),interp='LINEAR')
            pose(c.legs[k],f,rot=(.34*swing,0,0),interp='LINEAR')
            pose(c.knees[k],f,rot=(.04+.28*max(0,-swing),0,0),interp='LINEAR')

def squash(c,f):
    # Compress the torso only: scaling the root drove the feet through platforms.
    pose(c.torso,f-3,scale=(1,1,1)); pose(c.torso,f,scale=(1.08,1.08,.88)); pose(c.torso,f+7,scale=(1,1,1))

def jump(c,f0,f1,y0,y1,z0,z1,height):
    # Baked parabolic arcs keep the character above the gaps and platform tops.
    for f in range(f0,f1+1,2):
        t=(f-f0)/max(1,f1-f0)
        pose(c.root,f,loc=(0,y0+(y1-y0)*t,z0+(z1-z0)*t+height*4*t*(1-t)),interp='LINEAR')
    pose(c.root,f1,loc=(0,y1,z1),interp='LINEAR')
    anim_run(c,f0,f1)

yellow=material('Budi yellow',(0.96,.68,.04)); blue=material('Budi blue',(.025,.16,.8)); green=material('Budi green',(.06,.65,.18)); skin=material('Riko skin',(1,.79,.33)); black=material('Black',(.01,.01,.015)); red=material('Red',(.72,.025,.035)); gold=material('Gold',(1,.59,.015),.78); white=material('White',(.98,.99,1)); sweat=material('Sweat',(.03,.5,1),emission=.3); cyan=material('Cyan',(.02,.8,.92)); gray=material('Hammer',(.13,.16,.2),.5); cream=material('Room cream',(.75,.66,.5)); sofa=material('Sofa',(.65,.025,.035)); neon=material('Lens red',(.8,.005,.01),emission=3)

class RobloxCharacter:
    def __init__(self,name,skin,shirt,pants,riko=False):
        self.root=empty(name); self.pelvis=empty(name+' pelvis',(0,0,.83),self.root)
        cube(name+' hips',(0,0,0),(.64,.34,.25),pants,self.pelvis)
        self.torso=empty(name+' torso',(0,0,.105),self.pelvis); cube(name+' body',(0,0,.37),(.8,.38,.7),shirt,self.torso)
        self.head=empty(name+' head',(0,0,.73),self.torso); cyl(name+' head mesh',(0,0,.3),.34,.6,skin,self.head)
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
for y in (10,17.2):cube('Landing stone',(0,y,.02),(1.8,1.2,.35),gray)
for y in (12,15):
    cube('hammer platform',(0,y,.0),(2.2,2,.35),gray)
    pivot=empty('Hammer pivot',(0,y,4.3)); cube('Hammer shaft',(0,0,-1.45),(.18,.18,2.9),gray,pivot); cube('Hammer head',(0,0,-3),(2.1,.65,.65),red,pivot)
    pivot['hammer_y']=y
cube('Narrow bridge',(0,20,.12),(.72,4,.22),gold)
chest=empty('Chest',(0,25,.25)); cube('Chest body',(0,0,.37),(1.25,.8,.75),gold,chest); lid=empty('Lid hinge',(0,.4,.75),chest); cube('Chest lid',(0,-.4,.12),(1.3,.82,.25),gold,lid)
pose(lid,start(4),rot=(0,0,0)); pose(lid,at(4,.68),rot=(-1.25,0,0),interp='BACK')
remote=cube('Remote',(0,24.9,1.14),(.23,.48,.09),black)
for i,mat in enumerate((red,green,cyan,white)):cube('Remote button',(-.06+(i%2)*.12,-.1+(i//2)*.14,.06),(.045,.045,.025),mat,remote)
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
# A soft fill follows Budi; the distant room key alone left his face nearly black.
filldata=bpy.data.lights.new('Budi fill','AREA'); filldata.energy=500; filldata.shape='DISK'; filldata.size=4
fill=bpy.data.objects.new('Budi fill',filldata); scene.collection.objects.link(fill); fill.parent=budi.root; fill.location=(2,-3,4)
fill.rotation_euler=Vector((-2,3,-3)).to_track_quat('-Z','Y').to_euler()
for o in [riko.root]:key(o,'hide_render',1,True,interp='CONSTANT'); key(o,'hide_render',start(6),False,interp='CONSTANT')
# Blender parent visibility does not propagate to rendered children: key each descendant too.
for o in list(bpy.data.objects):
    p=o.parent
    while p:
        if p==riko.root:
            key(o,'hide_render',1,True,interp='CONSTANT'); key(o,'hide_render',start(6),False,interp='CONSTANT'); break
        p=p.parent
pose(riko.root,start(6),loc=(1.85,27,1.3),rot=(-math.pi/2,0,-math.pi/2)); riko.expression(1,'happy'); riko.expression(start(6),'happy')
for f in range(start(7),end(7),12):pose(riko.arms[1],f,rot=(0,0,.6+.35*math.sin(f*.2)))
# Character action and facial cuts.
for i,expr in enumerate(('happy','panic','panic','panic','happy','derp','derp','derp','oof')): budi.expression(start(i),expr)
# The face is modelled along -Y: turn 180 degrees before travelling in +Y.
pose(budi.root,start(0),loc=(0,0,.27),rot=(0,0,0),interp='LINEAR')
pose(budi.root,at(0,.5),loc=(0,0,.85)); pose(budi.root,at(0,.7),loc=(0,0,.27),interp='BOUNCE')
pose(budi.root,end(0)-8,rot=(0,0,0)); pose(budi.root,end(0),rot=(0,0,math.pi))
pose(budi.root,start(1),loc=(0,0,.27),rot=(0,0,math.pi))
jump(budi,at(1,.04),at(1,.30),0,4,.27,.32,.85)
jump(budi,at(1,.38),at(1,.58),4,6,.32,.32,.62)
jump(budi,at(1,.68),at(1,.88),6,8,.32,.32,.62)
pose(budi.root,at(1,.48),rot=(0,.27,math.pi)); pose(budi.root,at(1,.62),rot=(0,0,math.pi)); squash(budi,at(1,.58))
pose(budi.root,end(1),loc=(0,8,.32))
# The hammer section has safe landing stones; jumps clear the gaps.
pose(budi.root,start(2),loc=(0,10,.215),rot=(0,0,math.pi))
jump(budi,at(2,.08),at(2,.30),10,12,.215,.20,.55)
jump(budi,at(2,.40),at(2,.64),12,15,.20,.20,.85)
jump(budi,at(2,.74),at(2,.92),15,17.2,.20,.215,.55)
pose(budi.torso,at(2,.31),scale=(1,1,.83)); pose(budi.torso,at(2,.39),scale=(1,1,1))
# Use small mirrored strides on a bridge wide enough for both feet.
pose(budi.root,start(3),loc=(0,18.2,.25),rot=(0,0,math.pi),interp='LINEAR')
pose(budi.root,end(3),loc=(0,21.8,.25),interp='LINEAR'); anim_run(budi,start(3),end(3),True,arms=False)
for side,a in zip((-1,1),budi.arms):
    for f in range(start(3),end(3)+1,6): pose(a,f,rot=(.08*math.sin(f*.08),side*(1.0+.08*math.sin(f*.1)),0),interp='LINEAR')
pose(budi.root,start(4),loc=(0,21.8,.25),rot=(0,0,math.pi))
jump(budi,at(4,.08),at(4,.35),21.8,23.55,.25,.27,.62)
pose(budi.root,end(4),loc=(0,23.55,.27)); squash(budi,at(4,.35))
for i in (5,6,7): pose(budi.root,start(i),loc=(0,23.55,.27),rot=(0,0,math.pi))
pose(budi.arms[1],at(5,.35),rot=(-1.4,0,-.4)); pose(remote,at(5,.38),loc=(-.5,24.3,1.75))
# Fall sideways on the finish platform rather than through the chest.
pose(budi.root,start(8),loc=(-.6,23.55,.27),rot=(0,0,math.pi/2))
pose(budi.root,at(8,.70),loc=(-.6,23.55,.62),rot=(math.pi/2,0,math.pi/2),interp='BOUNCE')
# Keep hammer heads to the side while Budi occupies their swept path.
for hammer in (o for o in bpy.data.objects if 'hammer_y' in o):
    hy=hammer['hammer_y']
    for f in range(start(2),end(2)+1,3):
        scene.frame_set(f); y=budi.root.location.y; dist=abs(y-hy)
        blend=max(0,min(1,(2.3-dist)/.9)); swing=math.sin((f-start(2))*.08)*.8
        pose(hammer,f,rot=(0,swing*(1-blend)+1.15*blend,0),interp='LINEAR')
# One tracked camera; location and target cut at scene boundaries.
camdata=bpy.data.cameras.new('MainCamera'); cam=bpy.data.objects.new('MainCamera',camdata); scene.collection.objects.link(cam); scene.camera=cam; camdata.lens=29
focus=empty('CamTarget',(0,0,1)); track=cam.constraints.new('TRACK_TO'); track.target=focus; track.track_axis='TRACK_NEGATIVE_Z'; track.up_axis='UP_Y'
# The camera and target follow the root in moving shots, so jumps cannot leave frame.
for obj in (cam,focus):
    c=obj.constraints.new('COPY_LOCATION'); c.name='Follow Budi'; c.target=budi.root; c.use_offset=True
    c.influence=1; c.keyframe_insert(data_path='influence',frame=1)
    c.influence=1; c.keyframe_insert(data_path='influence',frame=start(4)-1)
    c.influence=0; c.keyframe_insert(data_path='influence',frame=start(4))
# Copy-location must precede track-to for camera orientation.
cam.constraints.move(len(cam.constraints)-1,0)
shots=[((2.8,-5,3.1),(0,0,1.1)),((3.4,5.3,3.0),(0,0,1.1)),((3.8,5.2,3.2),(0,0,1.1)),((3.2,5.0,3.0),(0,0,1.0)),((3.5,26.0,3.2),(0,22,1.0)),((3.2,20.1,2.9),(0,24,1.2)),((6,20.3,3.8),(3,27,1.3)),((6,20.3,3.8),(3,27,1.3)),((4.8,19.0,4.6),(.4,23.55,.9))]
for i,(loc,target) in enumerate(shots):
    pose(cam,start(i),loc=loc,interp='BEZIER'); pose(focus,start(i),loc=target,interp='BEZIER')
    pose(cam,end(i),loc=loc,interp='CONSTANT'); pose(focus,end(i),loc=target,interp='CONSTANT')
scene.frame_set(1); Path('build').mkdir(exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'build/budi_obby.blend'))
if '--preview' in sys.argv:
    scene.render.resolution_x=360; scene.render.resolution_y=640; scene.render.resolution_percentage=100
    if hasattr(scene,'eevee'): scene.eevee.taa_render_samples=4
    if hasattr(scene.render,'use_motion_blur'): scene.render.use_motion_blur=False
    scene.render.image_settings.file_format='PNG'; Path('out').mkdir(exist_ok=True)
    for frame,path in [(at(0,.35),'out/c1.png'),(at(6,.45),'out/c2.png'),(at(1,.2),'out/jump1.png'),(at(1,.5),'out/jump2.png'),(at(1,.8),'out/jump3.png'),(at(2,.24),'out/hammer1.png'),(at(2,.55),'out/hammer2.png'),(at(3,.5),'out/bridge.png'),(at(4,.6),'out/chest.png'),(at(8,.7),'out/fall.png')]:
        scene.frame_set(frame); scene.render.filepath=str(ROOT/path); bpy.ops.render.render(write_still=True)
    samples=[]
    for i,t in ((1,.2),(1,.3),(1,.5),(1,.6),(1,.8),(2,.55),(3,.25),(3,.5),(3,.75)):
        f=at(i,t); scene.frame_set(f)
        samples.append({'scene':i+1,'fraction':t,'frame':f,'root':list(budi.root.location),'heading':list(budi.root.rotation_euler),'arms':[list(a.rotation_euler) for a in budi.arms],'legs':[list(a.rotation_euler) for a in budi.legs]})
    Path('build/diagnostics.json').write_text(json.dumps(samples))
