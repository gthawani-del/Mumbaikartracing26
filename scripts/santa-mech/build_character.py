"""Deterministic Santa Mech character production, Blender 5.3.1, CPU-only.
Outputs a game GLB, an editable .blend source, and a Cycles preview.
The model is a hard-surface prototype with articulated pivots, NOT a skinned face rig.
"""
import bpy, math, os, sys, random
from mathutils import Vector

SEED=1224
random.seed(SEED)
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
output=os.path.abspath(args[0] if args else "output/santa-mech")
os.makedirs(output,exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for mat in list(bpy.data.materials): bpy.data.materials.remove(mat)

def material(name, rgb, metal=.0, rough=.5, emission=None, subsurface=0.0, grit=False):
    mat=bpy.data.materials.new(name);mat.diffuse_color=(*rgb,1)
    mat.use_nodes=True
    bsdf=mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=(*rgb,1)
    bsdf.inputs['Metallic'].default_value=metal
    bsdf.inputs['Roughness'].default_value=rough
    if subsurface:
        sock=bsdf.inputs.get('Subsurface Weight')
        if sock:sock.default_value=subsurface
    if emission:
        bsdf.inputs['Emission Color'].default_value=(*emission,1)
        bsdf.inputs['Emission Strength'].default_value=2.5
    if grit:
        noise=mat.node_tree.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=185
        bump=mat.node_tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.13
        bump.inputs['Distance'].default_value=.004
        mat.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
        mat.node_tree.links.new(bump.outputs['Normal'],bsdf.inputs['Normal'])
    return mat
red=material('Santa | lacquered crimson alloy',(.53,.025,.047),.76,.28,grit=True)
red_dark=material('Santa | oxblood plates',(.24,.014,.027),.73,.34,grit=True)
steel=material('Santa | brushed silver metal',(.56,.66,.72),.84,.30,grit=True)
steel_dark=material('Santa | graphite joints',(.035,.058,.079),.81,.45,grit=True)
black=material('Santa | rubber armour gasket',(.018,.022,.027),.10,.86)
gold=material('Santa | warm anodised titanium',(.72,.39,.12),.76,.32)
white=material('Santa | frosted ceramic',(.76,.84,.87),.28,.49,grit=True)
fur=material('Santa | layered offwhite fibres',(.86,.88,.85),.0,.88)
skin=material('Santa | human skin',(.77,.42,.31),.0,.6,subsurface=.15,grit=True)
lip=material('Santa | lip skin',(.50,.22,.20),.0,.78)
eyecolor=material('Santa | eyes',(.018,.026,.032),.1,.24)
glow=material('Santa | amber emissive core',(.94,.39,.048),.25,.22,emission=(1.0,.28,.025))
blue=material('Santa | pale cooling light',(.32,.75,.93),.2,.29,emission=(.07,.55,1))
leather=material('Santa | dark saddle leather',(.13,.065,.041),.0,.73,grit=True)

def empty(name, loc, parent=None):
    o=bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(o);o.location=loc
    if parent:
        bpy.context.view_layer.update();matrix=o.matrix_world.copy();o.parent=parent;o.matrix_world=matrix
    return o
root=empty("SantaMechRoot",(0,0,0))
def attach(o,parent):
    bpy.context.view_layer.update()
    wm=o.matrix_world.copy()
    o.parent=parent;o.matrix_world=wm
    return o
def bevel_mesh(o, size=.04):
    if size:
        b=o.modifiers.new("Machined edge bevel","BEVEL");b.width=size;b.segments=2
        b.affect='EDGES' if hasattr(b,'affect') else None
        # Weighted normals produce harder machined panel highlights.
        try:o.modifiers.new("Corner weighted normals","WEIGHTED_NORMAL")
        except:pass
    return o
def box(name,loc,dims,mat,parent=root,bevel=.025):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    o=bpy.context.object;o.name=name;o.dimensions=dims
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat);bevel_mesh(o,bevel)
    attach(o,parent);return o
def sphere(name,loc,scales,mat,parent=root,segments=20,rings=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,radius=1,location=loc)
    o=bpy.context.object;o.name=name;o.scale=scales;o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=True
    attach(o,parent);return o
def cyl(name,loc,r,depth,mat,parent=root,rot=(0,0,0),vertices=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=depth,location=loc,rotation=rot)
    o=bpy.context.object;o.name=name;o.data.materials.append(mat);bevel_mesh(o,.013)
    attach(o,parent);return o
def cone(name,loc,r1,r2,depth,mat,parent=root,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cone_add(vertices=16,radius1=r1,radius2=r2,depth=depth,location=loc,rotation=rot)
    o=bpy.context.object;o.name=name;o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=True
    attach(o,parent);return o
def ring(name,loc,r,minor,mat,parent=root,rot=(math.pi/2,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_segments=28,minor_segments=8,location=loc,
        major_radius=r,minor_radius=minor,rotation=rot)
    o=bpy.context.object;o.name=name;o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=True
    attach(o,parent);return o
# Torso: separate plates and gasket lines to read convincingly in reflections.
box('pelvis', (0,.04,1.11),(.83,.64,.43),steel_dark,bevel=.09)
box('torso core',(0,0,1.83),(1.13,.72,.99),steel_dark,bevel=.08)
box('front crimson armour',(0,-.395,1.78),(1.18,.13,.80),red,bevel=.07)
box('upper chest ridge',(0,-.43,2.18),(1.05,.18,.19),red_dark,bevel=.04)
box('breastplate polished silver',(0,-.47,2.11),(.94,.055,.085),steel,bevel=.012)
for x in (-.58,.58):
    box('side armour panel', (x,-.03,1.77),(.20,.72,.66),red,bevel=.05)
    box('rib gasket',(x*.80,-.47,1.43),(.07,.045,.33),black,bevel=.009)
    box('underarm actuator',(x*.83,.06,1.62),(.13,.27,.64),gold,bevel=.03)
box('Santa belt', (0,-.38,1.22),(1.02,.26,.14),leather,bevel=.022)
box('metal buckle', (0,-.49,1.22),(.32,.08,.21),gold,bevel=.025)
box('buckle inset', (0,-.535,1.22),(.20,.015,.11),black,bevel=.015)
for x in [-.43,.43]:
    box('belt utility module',(x,-.37,1.19),(.17,.22,.18),steel,bevel=.02)
# Battery / energy core, facing front of suit (-Y)
ring('reactor retention ring',(0,-.49,1.83),.28,.05,steel)
ring('reactor amber anodised ring',(0,-.555,1.83),.22,.041,gold)
cyl('reactor illuminated lens',(0,-.60,1.83),.145,.05,glow,rot=(math.pi/2,0,0),vertices=28)
ring('reactor fine detail',(0,-.645,1.83),.115,.013,white)
for t in range(12):
    angle=t*math.tau/12
    x,z=math.cos(angle)*.325,1.83+math.sin(angle)*.325
    box('reactor locking tooth',(x,-.513,z),(.035,.07,.065),steel,bevel=.007)
# Fur collar, wrapped around torso but avoid face obstruction.
for i in range(18):
    a=i*math.tau/18
    sphere('separate fur collar tuft',(.61*math.cos(a),.37*math.sin(a),2.30),
           (.13,.125,.10),fur,segments=12,rings=8)
# Neck, human head and expression. Head is deliberately identifiable at distance.
cyl('neck hydraulic post',(0,.04,2.44),.24,.21,steel_dark)
sphere('Santa human face',(0,-.12,2.63),(.38,.31,.37),skin)
sphere('Santa left ear',(-.36,-.11,2.62),(.10,.09,.15),skin)
sphere('Santa right ear',(.36,-.11,2.62),(.10,.09,.15),skin)
sphere('nose',(0,-.415,2.58),(.12,.13,.115),skin,segments=16,rings=12)
sphere('chin under beard',(0,-.31,2.39),(.24,.15,.14),skin)
for x in (-.17,.17):
    sphere('white eye sclera',(x,-.404,2.69),(.112,.044,.062),white)
    sphere('eyeball',(x,-.447,2.687),(.033,.012,.039),eyecolor)
    sphere('eyebrow',(x,-.397,2.79),(.13,.055,.045),fur)
    sphere('moustache curl',(x*.72,-.45,2.48),(.18,.10,.07),fur)
box('mouth recess',(0,-.429,2.43),(.15,.018,.035),lip,bevel=.015)
# Layered stylized beard: credible volume, not a white painted cone.
for row in range(3):
    n=9-2*row
    for i in range(n):
        xx=(i-(n-1)/2)*.105
        zz=2.42-row*.102 - abs(xx)*.30
        yy=-.40+row*.065+abs(xx)*.11
        sphere('beard soft strand',(xx,yy,zz),(.08,.105,.18-row*.025),fur,segments=10,rings=8)
for x in (-.25,.25):
    sphere('sideburn fluffy layer',(x,-.255,2.47),(.15,.13,.26),fur)
# Santa helmet hat: brim, slouched fabric, white pompom.
cone('Santa red hat',(0,.015,3.025),.35,.12,.44,red)
ring('white hat cuff',(0,.013,2.84),.34,.077,fur,rot=(0,0,0))
sphere('hat bent tip',(.21,.10,3.28),(.18,.18,.16),red)
sphere('hat white pompom',(.32,.15,3.28),(.142,.14,.14),fur)
# Mechanical exhaust + backpack; decorative cooling, not flight.
box('rear power backpack',(0,.49,1.83),(.78,.34,.94),steel_dark,bevel=.07)
for x in (-.29,.29):
    cyl('exhaust chimney',(x,.72,1.93),.16,.62,steel_dark,rot=(math.pi/2,0,0))
    ring('exhaust trim',(x,1.06,1.93),.155,.028,gold)
    cyl('reactor vent light',(x,1.065,1.93),.105,.05,glow,rot=(math.pi/2,0,0))
# Torso plate snowflake, kept geometric rather than as a texture.
for sign in (-1,1):
    x=sign*.80
    box('shoulder pauldron mount',(x,0,2.24),(.31,.56,.32),steel_dark,bevel=.05)
    box('shoulder primary plate',(x*1.12,-.115,2.28),(.58,.66,.33),red,bevel=.11)
    for k in range(6):
        t=k*math.tau/6
        xx=x*1.12+math.cos(t)*.105
        zz=2.3+math.sin(t)*.105
        line=box('snowflake engraved inlay',(xx,-.46,zz),(.028,.02,.15),white,bevel=.005)
        line.rotation_euler[1]=t
# Mechanical limbs with standard pivot empties exported to GLB.
for sign,side in ((-1,'L'),(1,'R')):
    shoulder=empty('arm_'+side,(sign*.84,.015,2.18),root)
    sphere('shoulder bearing',(sign*.84,.04,2.18),(.21,.24,.22),steel_dark,shoulder)
    box('upper arm armour',(sign*.87,.04,1.87),(.43,.47,.58),red,shoulder,bevel=.07)
    box('shoulder accent',(sign*.87,-.25,2.0),(.35,.10,.12),white,shoulder,bevel=.015)
    cyl('elbow joint',(sign*.87,0,1.58),.165,.43,steel_dark,shoulder,rot=(math.pi/2,0,0))
    box('forearm mechanism',(sign*.87,0,1.29),(.30,.34,.47),steel_dark,shoulder,bevel=.045)
    box('gauntlet',(sign*.87,-.05,1.35),(.49,.49,.47),red,shoulder,bevel=.065)
    ring('fur cuff',(sign*.87,-.05,1.07),.18,.09,fur,shoulder,rot=(0,0,0))
    box('mechanical palm',(sign*.87,-.09,.965),(.31,.25,.18),steel_dark,shoulder,bevel=.035)
    for k in range(3):
        x=sign*.87+(k-1)*.075
        box('finger phalanx',(x,-.23,.89),(.065,.12,.24),steel,shoulder,bevel=.016)
    thigh=empty('leg_'+side,(sign*.40,0,1.10),root)
    sphere('hip rotary knuckle',(sign*.40,0,1.08),(.21,.24,.23),steel_dark,thigh)
    box('thigh actuator',(sign*.41,.02,.84),(.31,.35,.51),steel_dark,thigh,bevel=.038)
    box('red upper leg plate',(sign*.41,-.21,.85),(.48,.14,.47),red,thigh,bevel=.07)
    cyl('kneecap joint',(sign*.41,-.04,.59),.18,.40,steel,thigh,rot=(math.pi/2,0,0))
    box('shin casing',(sign*.42,.0,.37),(.47,.48,.43),red,thigh,bevel=.085)
    box('shin white trim',(sign*.42,-.28,.39),(.37,.11,.16),white,thigh,bevel=.03)
    box('ankle bearing',(sign*.42,.03,.17),(.24,.31,.16),steel_dark,thigh,bevel=.035)
    box('boot armour',(sign*.42,-.22,.12),(.56,.80,.25),steel_dark,thigh,bevel=.075)
    box('boot toe cap',(sign*.42,-.55,.145),(.53,.32,.17),red,thigh,bevel=.045)
    for k in range(5):
        box('boot rubber tread',(sign*.42,-.51+k*.16,.021),(.56,.065,.043),black,thigh,bevel=.007)
# Gatling weapon mounted on right forearm, position and attachment exported as named socket.
weapon=empty('socket_weapon_R',(.88,-.45,1.37),root)
attach(weapon,bpy.data.objects['arm_R'])
box('Gatling receiver',(.90,-.68,1.34),(.47,.73,.41),steel_dark,weapon,bevel=.065)
cyl('rotating barrel cage',(.90,-1.21,1.34),.23,.43,steel_dark,weapon,rot=(math.pi/2,0,0))
for i in range(6):
    t=i*math.tau/6
    xx=.9+math.cos(t)*.155; zz=1.34+math.sin(t)*.155
    cyl('barrel '+str(i),(xx,-1.59,zz),.037,.81,steel,weapon,rot=(math.pi/2,0,0),vertices=12)
ring('muzzle silver ring',(.9,-1.99,1.34),.21,.032,gold,weapon)
empty('socket_muzzle',(.90,-2.035,1.34),weapon)
# Cohesive manufacturing seams.
for k in range(5):
    z=1.54+k*.095
    box('suit sternum ventilation grille',(0,-.50,z),(.19,.03,.018),black,bevel=.006)
# Reduce draw calls by consolidating meshes by material inside each controllable group.
bpy.context.view_layer.update()
sections=[root,bpy.data.objects['arm_L'],bpy.data.objects['arm_R'],
          bpy.data.objects['leg_L'],bpy.data.objects['leg_R'],
          bpy.data.objects['socket_weapon_R']]
for section in sections:
    groups={}
    for o in list(section.children):
        if o.type=='MESH' and len(o.data.materials):
            groups.setdefault(o.data.materials[0].name,[]).append(o)
    for matname,objects in groups.items():
        if len(objects)<2:continue
        bpy.ops.object.select_all(action='DESELECT')
        for ob in objects:ob.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        try:bpy.ops.object.join()
        except Exception as exc:print('Optional merge skipped:',matname,str(exc))
bpy.context.view_layer.update()
# Save all scene geometry in edit-ready .blend, plus a separate export of model nodes.
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(output,'santa-mech-source.blend'))
bpy.ops.object.select_all(action='DESELECT')
root.select_set(True)
for o in root.children_recursive:o.select_set(True)
bpy.context.view_layer.objects.active=root
bpy.ops.export_scene.gltf(filepath=os.path.join(output,'santa-mech.glb'),
                          export_format='GLB',use_selection=True,
                          export_animations=False,export_apply=True)
# Preview render: Cycles CPU, fixed lighting, 18 samples, denoised.
bpy.ops.object.select_all(action='DESELECT')
preview_floor=box('render only wet workshop plinth',(0,0,-.10),(8,8,.18),steel_dark,parent=None,bevel=.05)
def area_light(name,loc,power,size,color):
    data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size;data.color=color
    obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj);obj.location=loc
    direction=Vector((0,0,1.55))-obj.location
    obj.rotation_euler=direction.to_track_quat('-Z','Y').to_euler()
area_light('warm studio key',(3,-4,6.0),1050,5.5,(1.0,.73,.57))
area_light('cool blue rim',(-4,2,4.6),1300,3.8,(.44,.74,1.0))
area_light('chest fill',(0,-3,2.7),220,2.8,(1.0,.78,.65))
data=bpy.data.cameras.new('Studio Camera');cam=bpy.data.objects.new('Studio Camera',data)
bpy.context.collection.objects.link(cam);cam.location=(5.1,-7.6,4.0)
direction=Vector((0,-.1,1.64))-cam.location
cam.rotation_euler=direction.to_track_quat('-Z','Y').to_euler()
data.type='ORTHO';data.ortho_scale=5.3
scene=bpy.context.scene;scene.camera=cam
world=bpy.data.worlds.new('Dark steel workshop atmosphere');scene.world=world;world.use_nodes=True
background=world.node_tree.nodes.get('Background')
background.inputs['Color'].default_value=(.025,.041,.065,1)
background.inputs['Strength'].default_value=.50
# CC0 photographic HDRI is for offline Cycles lighting only. Never bundle it into runtime.
hdri_path=os.environ.get('SANTA_HDRI_PATH','')
if hdri_path and os.path.isfile(hdri_path):
    env=world.node_tree.nodes.new('ShaderNodeTexEnvironment')
    env.image=bpy.data.images.load(hdri_path,check_existing=True)
    env.image.colorspace_settings.name='Linear Rec.709'
    world.node_tree.links.new(env.outputs['Color'],background.inputs['Color'])
    background.inputs['Strength'].default_value=.45
    print('SANTA_PHOTOGRAPHIC_HDRI',hdri_path)
else:
    print('SANTA_HDRI_NOT_PRESENT: fallback studio lighting')
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=18
scene.cycles.use_denoising=True
scene.render.resolution_x=960;scene.render.resolution_y=600;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.filepath=os.path.join(output,'santa-mech-cycles.png')
scene.render.film_transparent=False
bpy.ops.render.render(write_still=True)
print("SANTA_MECH_ASSETS",[(f,os.path.getsize(os.path.join(output,f))) for f in os.listdir(output)])
