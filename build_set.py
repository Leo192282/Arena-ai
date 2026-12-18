import bpy

# Lingkungan saja: tidak membuat, mengubah, atau menghapus karakter/prop.
OWNER = 'hantu_sekolah_set_v1'
COLLECTION = 'SET_HANTU_SEKOLAH'
WORLD = 'WORLD_HantuSekolah'
MATERIALS = {
    'MAT_HS_Floor': (0.18, 0.21, 0.25, 1),
    'MAT_HS_Yard': (0.10, 0.13, 0.15, 1),
    'MAT_HS_Wall': (0.36, 0.40, 0.42, 1),
    'MAT_HS_Ceiling': (0.28, 0.31, 0.34, 1),
    'MAT_HS_Door': (0.18, 0.22, 0.25, 1),
    'MAT_HS_Metal': (0.36, 0.40, 0.43, 1),
    'MAT_HS_Gate': (0.08, 0.10, 0.12, 1),
}
OBJECT_NAMES = [
    'FLOOR_LORONG', 'FLOOR_HALAMAN', 'WALL_L', 'WALL_R', 'CEILING_LORONG',
    'GATE_L', 'GATE_R', 'GATE_TOP', 'LIGHT_Lorong',
] + [f'DOOR_{i:02d}' for i in range(1, 7)] + [f'DOOR_HANDLE_{i:02d}' for i in range(1, 7)]


def is_owned(item):
    return item is not None and item.get('hs_owner') == OWNER


def preflight():
    """Jangan menimpa objek, data, atau collection milik scene pengguna."""
    collection = bpy.data.collections.get(COLLECTION)
    if collection and not is_owned(collection):
        raise RuntimeError(f'Collection {COLLECTION} sudah ada dan bukan milik script ini.')
    if collection:
        foreign = [o.name for o in collection.objects if not is_owned(o)]
        if foreign:
            raise RuntimeError(f'Pindahkan objek lain dari {COLLECTION}: {foreign}')
    for name in OBJECT_NAMES:
        o = bpy.data.objects.get(name)
        if o and not is_owned(o):
            raise RuntimeError(f'Objek {name} sudah ada dan bukan milik script ini.')
    for name in MATERIALS:
        m = bpy.data.materials.get(name)
        if m and not is_owned(m):
            raise RuntimeError(f'Material {name} sudah ada dan bukan milik script ini.')
    w = bpy.data.worlds.get(WORLD)
    if w and not is_owned(w):
        raise RuntimeError(f'World {WORLD} sudah ada dan bukan milik script ini.')
    light = bpy.data.lights.get('LIGHT_Lorong')
    if light and not is_owned(light):
        raise RuntimeError('Data light LIGHT_Lorong sudah ada dan bukan milik script ini.')


def clear_owned_objects():
    for name in OBJECT_NAMES:
        obj = bpy.data.objects.get(name)
        if not is_owned(obj):
            continue
        data = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        if data and data.users == 0:
            if isinstance(data, bpy.types.Mesh):
                bpy.data.meshes.remove(data)
            elif isinstance(data, bpy.types.Light):
                bpy.data.lights.remove(data)


def get_collection(scene):
    collection = bpy.data.collections.get(COLLECTION)
    if not collection:
        collection = bpy.data.collections.new(COLLECTION)
        collection['hs_owner'] = OWNER
    if collection.name not in scene.collection.children:
        scene.collection.children.link(collection)
    return collection


def get_material(name, color):
    mat = bpy.data.materials.get(name)
    if not mat:
        mat = bpy.data.materials.new(name)
        mat['hs_owner'] = OWNER
    mat.diffuse_color = color
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Base Color'].default_value = color
        bsdf.inputs['Roughness'].default_value = 0.8
    return mat


def box(collection, name, center, dimensions, material):
    # Vertices langsung dalam ukuran akhir; tidak perlu mengubah transform objek lain.
    x, y, z = (value / 2 for value in dimensions)
    vertices = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z),
                (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
             (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    mesh = bpy.data.meshes.new(name + '_Mesh')
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    obj['hs_owner'] = OWNER
    obj.location = center
    obj.data.materials.append(material)
    collection.objects.link(obj)
    return obj


def setup_world(scene):
    world = bpy.data.worlds.get(WORLD)
    if not world:
        world = bpy.data.worlds.new(WORLD)
        world['hs_owner'] = OWNER
    world.use_nodes = True
    background = world.node_tree.nodes.get('Background')
    if background:
        background.inputs['Color'].default_value = (0.008, 0.012, 0.035, 1)
        background.inputs['Strength'].default_value = 0.15
    scene.world = world


def setup_bloom(scene):
    # Eevee lama punya use_bloom; Eevee baru memakai compositor FOG_GLOW.
    eevee = getattr(scene, 'eevee', None)
    if eevee is not None and hasattr(eevee, 'use_bloom'):
        eevee.use_bloom = True
        print('[OK] Bloom Eevee aktif')
        return
    if hasattr(scene, 'compositing_node_group'):
        # Blender 5: compositor adalah node group tersendiri.
        tree = scene.compositing_node_group
        if tree is None:
            tree = bpy.data.node_groups.new('COMPOSITOR_HantuSekolah', 'CompositorNodeTree')
            tree['hs_owner'] = OWNER
            scene.compositing_node_group = tree
        if hasattr(scene.render, 'use_compositing'):
            scene.render.use_compositing = True
        outputs = [item for item in tree.interface.items_tree
                   if item.item_type == 'SOCKET' and item.in_out == 'OUTPUT' and item.name == 'Image']
        if not outputs:
            tree.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
        output_type, output_node = 'GROUP_OUTPUT', 'NodeGroupOutput'
    else:
        scene.use_nodes = True
        tree = scene.node_tree
        output_type, output_node = 'COMPOSITE', 'CompositorNodeComposite'
    nodes, links = tree.nodes, tree.links
    output = next((n for n in nodes if n.type == output_type and getattr(n, 'is_active_output', False)), None)
    if output is None:
        output = next((n for n in nodes if n.type == output_type), None)
    if output is None:
        output = nodes.new(output_node)
    glare = nodes.get('SET_HANTU_GLOW')
    if glare and not is_owned(glare):
        raise RuntimeError('Node SET_HANTU_GLOW sudah ada dan bukan milik script ini.')
    if not glare:
        glare = nodes.new('CompositorNodeGlare')
        glare.name = 'SET_HANTU_GLOW'
        glare['hs_owner'] = OWNER
        if 'Type' in glare.inputs:
            glare.inputs['Type'].default_value = 'Fog Glow'
        else:
            glare.glare_type = 'FOG_GLOW'
        if 'Threshold' in glare.inputs:
            glare.inputs['Threshold'].default_value = 1.0
        elif hasattr(glare, 'threshold'):
            glare.threshold = 1.0
    image = output.inputs['Image']
    source = image.links[0].from_socket if image.links else None
    if source is not None and source.node == glare:
        print('[OK] Bloom compositor sudah aktif')
        return
    if source is None:
        layers = next((n for n in nodes if n.type == 'R_LAYERS'), None)
        if layers is None:
            layers = nodes.new('CompositorNodeRLayers')
        source = layers.outputs['Image']
    for link in list(image.links):
        links.remove(link)
    for link in list(glare.inputs['Image'].links):
        links.remove(link)
    links.new(source, glare.inputs['Image'])
    links.new(glare.outputs['Image'], image)
    print('[OK] Bloom compositor aktif')


def build_set():
    preflight()
    scene = bpy.context.scene
    try:
        scene.render.engine = 'BLENDER_EEVEE_NEXT'
    except TypeError:
        scene.render.engine = 'BLENDER_EEVEE'
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0
    clear_owned_objects()
    collection = get_collection(scene)
    mats = {name: get_material(name, color) for name, color in MATERIALS.items()}
    floor, yard = mats['MAT_HS_Floor'], mats['MAT_HS_Yard']
    wall, ceiling = mats['MAT_HS_Wall'], mats['MAT_HS_Ceiling']
    door, metal, gate = mats['MAT_HS_Door'], mats['MAT_HS_Metal'], mats['MAT_HS_Gate']

    # Permukaan atas lantai berada di z=0, tidak menutup jalur berjalan.
    box(collection, 'FLOOR_LORONG', (0, 15, -0.1), (10, 30, 0.2), floor)
    box(collection, 'FLOOR_HALAMAN', (0, -6, -0.1), (14, 12, 0.2), yard)
    box(collection, 'WALL_L', (-5, 15, 1.75), (0.2, 30, 3.5), wall)
    box(collection, 'WALL_R', (5, 15, 1.75), (0.2, 30, 3.5), wall)
    box(collection, 'CEILING_LORONG', (0, 15, 3.55), (10.2, 30, 0.1), ceiling)

    # Panel pintu rata di sisi dalam dinding; semuanya di luar |x| <= 4.3.
    for side_index, side in enumerate((-1, 1)):
        for index, y in enumerate((5, 15, 25), 1):
            number = side_index * 3 + index
            box(collection, f'DOOR_{number:02d}', (side * 4.86, y, 1.15), (0.08, 1.5, 2.3), door)
            box(collection, f'DOOR_HANDLE_{number:02d}', (side * 4.80, y + 0.49, 1.05), (0.04, 0.12, 0.06), metal)

    # Pilar di luar jalur; balok di atas kepala sehingga lintasan tetap kosong.
    for name, x in (('GATE_L', -5.5), ('GATE_R', 5.5)):
        box(collection, name, (x, -3, 1.7), (0.3, 0.3, 3.4), gate)
    box(collection, 'GATE_TOP', (0, -3, 3.25), (11.3, 0.3, 0.3), gate)

    light_data = bpy.data.lights.new('LIGHT_Lorong', type='POINT')
    light_data['hs_owner'] = OWNER
    light_data.energy = 800
    light_data.color = (0.55, 0.72, 1.0)
    light_obj = bpy.data.objects.new('LIGHT_Lorong', light_data)
    light_obj['hs_owner'] = OWNER
    light_obj.location = (0, 15, 3)
    collection.objects.link(light_obj)
    setup_world(scene)
    setup_bloom(scene)
    print('[OK] Set dibangun: 2 lantai, 2 dinding, plafon, 6 pintu, gerbang, dan LIGHT_Lorong.')
    print('[INFO] Objek karakter dan prop tidak diubah. Simpan scene sebagai .blend secara manual.')


if __name__ == '__main__':
    build_set()
