"""Placeholder 3D karakter, disederhanakan dari referensi; tanpa animasi."""
import bpy, math, bmesh
from mathutils import Vector

CHARACTERS = [
 ('C01_Raka','male','dark','black','black','skin','cross'),
 ('C02_Luna','female','blonde','white','white','skin','bear'),
 ('C03_Kael','male','dark','black','black','skin','redhorn'),
 ('C04_Mika','female','brown','pink','white','skin','headphones'),
 ('C05_Zane','male','whitehair','white','black','skin','shades'),
 ('C06_Penjaga','male','dark','black','black','shadow','guard'),
 ('C07_Nana','female','pinkhair','white','white','skin','cat'),
 ('C08_Dimas','male','dark','gray','black','skin','star'),
 ('C09_Noel','male','dark','black','black','skin','bluehorn'),
 ('C10_Bibi','female','blonde','cream','cream','skin','bear'),
]
PALETTE={
 'skin':(.68,.45,.32,1), 'shadow':(.004,.005,.008,1), 'dark':(.012,.014,.02,1),
 'black':(.014,.018,.025,1),'white':(.85,.86,.85,1),'whitehair':(.83,.85,.86,1),
 'gray':(.44,.45,.47,1),'pink':(.85,.42,.57,1),'pinkhair':(.88,.53,.65,1),
 'blonde':(.74,.61,.44,1),'brown':(.20,.105,.07,1),'cream':(.80,.73,.61,1),
 'red':(.75,.012,.014,1),'blue':(.015,.24,.8,1),'gold':(.70,.42,.09,1),
 'eye':(.012,.013,.02,1),'iris':(.02,.37,.85,1),'teddy':(.42,.21,.10,1),
 'blonde_hi':(.94,.78,.57,1),'pinkhair_hi':(1,.71,.79,1),
 'brown_hi':(.39,.22,.15,1),'dark_hi':(.075,.085,.11,1),'whitehair_hi':(1,1,1,1),
}
COLLECTION='SCHOOL_CHARACTERS_PROCEDURAL'

def material(name,color,emission=0):
    mat=bpy.data.materials.get(name)
    if mat is None: mat=bpy.data.materials.new(name)
    mat.diffuse_color=color; mat.use_nodes=True
    bsdf=mat.node_tree.nodes.get('Principled BSDF'); bsdf.inputs['Base Color'].default_value=color
    bsdf.inputs['Roughness'].default_value=.38
    for key in ('Coat Weight','Coat'):
        if key in bsdf.inputs: bsdf.inputs[key].default_value=.18; break
    if emission:
        for key in ('Emission Color','Emission'):
            if key in bsdf.inputs: bsdf.inputs[key].default_value=color; break
        if 'Emission Strength' in bsdf.inputs: bsdf.inputs['Emission Strength'].default_value=emission
    return mat
M={k:material('HS_CHAR_'+k,v) for k,v in PALETTE.items()}
M['glow']=material('EyeGlow',(1,1,1,1),1)

def cube_mesh(name, dimensions):
    x,y,z=(d/2 for d in dimensions)
    vertices=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    faces=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    mesh=bpy.data.meshes.new(name+'Mesh'); mesh.from_pydata(vertices,[],faces);mesh.update()
    # Bake bevel into geometry: rounded Roblox-like edges without changing roots.
    if min(dimensions) >= .10:
        bm=bmesh.new();bm.from_mesh(mesh)
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(.035,min(dimensions)*.16),segments=3,affect='EDGES')
        bm.to_mesh(mesh);bm.free();mesh.update()
    return mesh

def head_mesh(name,dimensions):
    # Roblox-style rounded cylindrical head rather than a voxel cube.
    rx,ry,depth=dimensions[0]/2,dimensions[1]/2,dimensions[2]
    segments=24;vertices=[]
    for z in (-depth/2,depth/2):
        for i in range(segments):
            a=2*math.pi*i/segments;vertices.append((rx*math.cos(a),ry*math.sin(a),z))
    faces=[tuple(reversed(range(segments))),tuple(range(segments,2*segments))]
    faces.extend((i,(i+1)%segments,(i+1)%segments+segments,i+segments) for i in range(segments))
    mesh=bpy.data.meshes.new(name+'Mesh');mesh.from_pydata(vertices,[],faces);mesh.update()
    bm=bmesh.new();bm.from_mesh(mesh)
    boundary=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<.001]
    bmesh.ops.bevel(bm,geom=boundary,offset=.028,segments=3,affect='EDGES')
    bm.to_mesh(mesh);bm.free();mesh.update()
    for poly in mesh.polygons: poly.use_smooth=abs(poly.normal.z)<.95
    return mesh

def star(col,parent,name,center,radius,mat):
    verts=[]
    for i in range(10):
        r=radius if i%2==0 else radius*.42;a=math.pi/2+i*math.pi/5
        verts.append((r*math.cos(a),0,r*math.sin(a)))
    mesh=bpy.data.meshes.new(name+'Mesh');mesh.from_pydata(verts,[],[tuple(range(10))]);mesh.update()
    obj=bpy.data.objects.new(name,mesh);col.objects.link(obj);obj.parent=parent;obj.location=center;mesh.materials.append(M[mat]);return obj

def part(col,parent,name,loc,dim,mat,rotation=None):
    mesh=head_mesh(name,dim) if name.endswith('_Head') else cube_mesh(name,dim)
    o=bpy.data.objects.new(name,mesh);col.objects.link(o);o.parent=parent;o.location=loc;o.data.materials.append(M[mat])
    if rotation:o.rotation_euler=rotation
    return o

def wedge(col,parent,name,loc,scale,mat,rotation=0):
    # Tapered tufts/horns; shapes are deterministic, not randomly scattered.
    x,y,z=(v/2 for v in scale)
    verts=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(0,0,z)]
    faces=[(0,3,2,1),(0,1,4),(1,2,4),(2,3,4),(3,0,4)]
    mesh=bpy.data.meshes.new(name+'Mesh');mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);col.objects.link(o);o.parent=parent;o.location=loc;o.rotation_euler[1]=rotation;o.data.materials.append(M[mat]);return o

def hair_ribbon(col,parent,name,side,index,color,back=False):
    # Thin sculpted, gently wavy locks; coordinates deterministic and centred on the head.
    steps=8; verts=[];faces=[]
    for j in range(steps+1):
        t=j/steps; z=1.67-.78*t
        x=side*(.19+.017*index+.025*math.sin(t*math.pi*2+index*.7))
        y=(-.254 if back else .19)+.018*math.sin(t*math.pi*3+index*.6)
        w=.013*(1-.30*t)
        verts.extend([(x-w,y,z),(x+w,y,z)])
        if j: q=2*(j-1);faces.append((q,q+1,q+3,q+2))
    mesh=bpy.data.meshes.new(name+'Mesh');mesh.from_pydata(verts,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);col.objects.link(obj);obj.parent=parent;mesh.materials.append(M[color])
    return obj

def compound(col,parent,name,loc,boxes):
    # Satu mesh agar hide_render menyembunyikan seluruh prop sekaligus.
    vertices=[];faces=[];mat_indices=[]; names=[]
    for center,dim,mat in boxes:
        if mat not in names:names.append(mat)
        x,y,z=(v/2 for v in dim);cx,cy,cz=center;off=len(vertices)
        vertices += [(cx+dx,cy+dy,cz+dz) for dx,dy,dz in [(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]]
        faces += [tuple(off+i for i in f) for f in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]]
        mat_indices += [names.index(mat)]*6
    mesh=bpy.data.meshes.new(name+'Mesh');mesh.from_pydata(vertices,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);col.objects.link(obj);obj.parent=parent;obj.location=loc
    for n in names:mesh.materials.append(M[n])
    for poly,idx in zip(mesh.polygons,mat_indices):poly.material_index=idx
    return obj

def teddy(col,root,name,position):
    boxes=[((0,0,0),(.20,.12,.24),'teddy'),((0,0,.19),(.18,.13,.17),'teddy'),
       ((-.075,0,.30),(.06,.1,.06),'teddy'),((.075,0,.30),(.06,.1,.06),'teddy'),
       ((-.135,0,.025),(.075,.10,.17),'teddy'),((.135,0,.025),(.075,.1,.17),'teddy'),
       ((-.045,.07,.20),(.025,.015,.025),'eye'),((.045,.07,.20),(.025,.015,.025),'eye'),
       ((0,.075,.16),(.045,.02,.03),'cream')]
    return compound(col,root,name,position,boxes)

def create_character(col,spec):
    name,gender,hair,shirt,pants,skin,style=spec
    root=bpy.data.objects.new(name,None);col.objects.link(root);root.empty_display_type='PLAIN_AXES'
    for side in (-1,1):
        part(col,root,name+'_Leg',(side*.17,0,.31),(.31,.36,.62),pants)
        part(col,root,name+'_Shoe',(side*.17,.035,.055),(.32,.42,.11),'white' if pants=='white' else 'black')
        part(col,root,name+'_Arm',(side*.43,0,.91),(.20,.32,.57),shirt)
        part(col,root,name+'_Hand',(side*.43,0,.59),(.19,.29,.12),skin)
    part(col,root,name+'_Torso',(0,0,.93),(.65,.37,.64),shirt)
    part(col,root,name+'_Head',(0,0,1.47),(.42,.38,.43),skin)
    for side in (-1,1):
        part(col,root,name+'_Eye',(side*.09,.196,1.51),(.045,.018,.065),'glow' if style=='guard' else ('iris' if name=='C10_Bibi' else 'eye'))
        if style!='guard':part(col,root,name+'_EyeLight',(side*.09-.01,.207,1.53),(.013,.008,.014),'white')
    if style not in ('guard','redhorn','bluehorn'):
        part(col,root,name+'_Mouth',(0,.197,1.40),(.09,.012,.015),'eye')
    # Rambut memanjang untuk karakter perempuan, rambut berujung runcing untuk laki-laki.
    part(col,root,name+'_HairCap',(0,-.015,1.69),(.47,.42,.13),hair)
    if gender=='female':
        part(col,root,name+'_HairBack',(0,-.185,1.31),(.48,.14,.73),hair)
        for side in (-1,1):
            part(col,root,name+'_HairSide',(side*.24,.02,1.34),(.12,.24,.68),hair)
            for i in range(4):
                highlight=hair+'_hi' if i%2==0 else hair
                hair_ribbon(col,root,name+'_FrontLock',side,i,highlight)
                hair_ribbon(col,root,name+'_BackLock',side,i,highlight,back=True)
    else:
        for i in range(5): wedge(col,root,name+'_HairSpikes',(-.20+i*.10,.02,1.77),(.13,.28,.22),hair,rotation=(i-2)*.11)
        for i in range(3): wedge(col,root,name+'_Fringe',(-.14+i*.14,.20,1.675),(.16,.045,.09),hair,rotation=(i-1)*.17)
    # Layered clothing details give the 3D shapes readable, individual silhouettes.
    part(col,root,name+'_Waistband',(0,.195,.68),(.60,.024,.055),'black' if pants=='black' else 'cream')
    for side in (-1,1):
        part(col,root,name+'_Cuff',(side*.43,.01,.70),(.205,.325,.065),shirt)
        if pants=='black':
            part(col,root,name+'_TrouserSeam',(side*.17,.19,.30),(.025,.018,.46),'gray')
    if style in ('redhorn','bluehorn'):
        color='red' if style=='redhorn' else 'blue'
        part(col,root,name+'_Mask',(0,.205,1.40),(.40,.05,.16),'black')
        for side in (-1,1):
            wedge(col,root,name+'_Horn',(side*.20,-.01,1.84),(.13,.14,.39),color,rotation=side*.3)
            part(col,root,name+'_JacketMark',(side*.18,.192,.94),(.035,.015,.48),color,rotation=(0,side*.4,0))
    if style in ('bear','cat'):
        color='white' if style=='bear' else 'pink'
        part(col,root,name+'_Hat',(0,0,1.76),(.52,.46,.16),color)
        for side in (-1,1):
            if style=='bear':part(col,root,name+'_BearEar',(side*.20,0,1.88),(.15,.16,.13),'white')
            else:wedge(col,root,name+'_CatEar',(side*.20,0,1.91),(.14,.15,.26),'pink')
    if style=='headphones' or style=='cat':
        for side in (-1,1):part(col,root,name+'_Headphone',(side*.27,0,1.55),(.10,.27,.26),'white')
        part(col,root,name+'_HeadphoneBand',(0,0,1.76),(.60,.08,.06),'white')
    if style=='headphones':
        for side in (-1,1):
            part(col,root,name+'_HairBow',(side*.14,.19,1.72),(.13,.04,.10),'pink',rotation=(0,side*.3,0))
        part(col,root,name+'_Bow',(0,.21,1.07),(.22,.03,.08),'white')
        part(col,root,name+'_BowTie',(0,.23,1.07),(.05,.04,.10),'pink')
    if style=='bear':
        for side in (-1,1):part(col,root,name+'_HatEye',(side*.065,.236,1.79),(.022,.018,.022),'eye')
        part(col,root,name+'_HatNose',(0,.239,1.76),(.04,.02,.03),'eye')
    if style=='cross':
        for side in (-1,1):part(col,root,name+'_Glasses',(side*.10,.22,1.52),(.17,.028,.09),'black')
        part(col,root,name+'_GlassesBridge',(0,.22,1.52),(.08,.028,.025),'black')
        part(col,root,name+'_CrossV',(0,.198,1.06),(.035,.025,.23),'white')
        part(col,root,name+'_CrossH',(0,.201,1.10),(.13,.025,.035),'white')
    if style=='star':
        star(col,root,name+'_Star',(0,.197,1.03),.095,'black')
    if style=='shades':
        compound(col,root,'C05_Sunglasses',(0,.215,1.52),[((-.10,0,0),(.16,.04,.08),'black'),((.10,0,0),(.16,.04,.08),'black'),((0,0,0),(.08,.04,.025),'black')])
    if style=='guard':
        part(col,root,name+'_Cap',(0,0,1.76),(.52,.47,.14),'black')
        part(col,root,name+'_CapBrim',(0,.24,1.71),(.55,.18,.035),'black')
        teddy(col,root,'Teddy_Prop',(0,.55,1.1))
    if name=='C10_Bibi':
        part(col,root,name+'_Bag',(0,-.23,1.00),(.32,.12,.33),'cream')
        teddy(col,root,'C10_Teddy',(0,.40,1.12))
    return root

def fill_light(col,name,loc,energy,aim):
    data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.color=(.55,.68,1);data.shape='DISK';data.size=7
    o=bpy.data.objects.new(name,data);col.objects.link(o);o.location=loc
    target=Vector(aim);o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()

def main():
    collisions=[n for n,*_ in CHARACTERS if bpy.data.objects.get(n)]
    if bpy.data.collections.get(COLLECTION) or collisions or any(bpy.data.objects.get(n) for n in ('Teddy_Prop','C10_Teddy','C05_Sunglasses')):
        raise RuntimeError('Objek karakter/prop sudah ada; tidak akan ditimpa: '+str(collisions))
    col=bpy.data.collections.new(COLLECTION);bpy.context.scene.collection.children.link(col)
    for spec in CHARACTERS:create_character(col,spec)
    # Floor gets a restrained reflective finish; no character motion or timing changes.
    for name in ('MAT_HS_Floor','MAT_HS_Yard'):
        mat=bpy.data.materials.get(name)
        if mat and mat.use_nodes:
            bsdf=mat.node_tree.nodes.get('Principled BSDF')
            if bsdf:
                bsdf.inputs['Roughness'].default_value=.27
                bsdf.inputs['Metallic'].default_value=.12
    for y in (5,15,25):
        for side in (-1,1):
            part(col,None,'LIGHT_FIXTURE', (side*4.5,y,3.43),(.34,1.0,.055),'white')
    fill_light(col,'LIGHT_Halaman_Fill',(-4.7,-14,4.5),2100,(0,-8,1))
    fill_light(col,'LIGHT_Lorong_Fill_A',(-4.7,3.0,3.3),1200,(0,8,1))
    fill_light(col,'LIGHT_Lorong_Fill_B',(4.7,16,3.3),1200,(0,12,1))
    fill_light(col,'LIGHT_Akhir_Fill',(4.7,24,3.4),1050,(0,20,1))
    print('Dibuat 10 avatar prosedural dan prop yang diperlukan; tidak ada keyframe baru.')
if __name__=='__main__':main()
