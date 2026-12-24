import os,sys,math,json,random,traceback
from pathlib import Path
from mathutils import Vector
import bpy,addon_utils
a=sys.argv[sys.argv.index("--")+1:]
src,out=Path(a[0]).resolve(),Path(a[1]).resolve()
out.mkdir(parents=True,exist_ok=True)
assert src.is_file() and src.stat().st_size>1_000_000
assert "license: CC0" in (src.parent/"config.yaml").read_text()
report={"blender":bpy.app.version_string,"base":"Vitruvian","license":"CC0","renders":[],"status":"STARTED"}
try:
 addon_utils.modules_refresh()
 addon_utils.enable("CharMorph",default_set=False,persistent=True)
 report["addon_imported"]=addon_utils.check("CharMorph")[1]
 assert report["addon_imported"],"CharMorph add-on failed to import"
 bpy.ops.wm.open_mainfile(filepath=str(src))
 addon_utils.enable("CharMorph",default_set=False,persistent=True)
 report["addon_post_open"]=addon_utils.check("CharMorph")[1]
 assert report["addon_post_open"],"CharMorph add-on unloaded after opening blend"
 face=bpy.data.objects.get("cm_vitruvian")
 assert face and face.type=="MESH","Missing actual Vitruvian mesh"
 report["vertices"]=len(face.data.vertices)
 report["polygons"]=len(face.data.polygons)
 assert report["vertices"]>25000
 report["shape_keys"]=list(face.data.shape_keys.key_blocks.keys()) if face.data.shape_keys else []
 report["age_morph_applied"]=False
 # Apply the actual Vitruvian morph data through CharMorph's non-UI morpher.
 # Fallback remains the original CC0 mesh if this API is incompatible with 5.3.
 try:
  from CharMorph.common import manager
  for sel in bpy.context.selected_objects:sel.select_set(False)
  face.select_set(True)
  bpy.context.view_layer.objects.active=face
  manager.create_charmorphs(face)
  m=manager.morpher
  available={x.name for x in m.core.morphs_l2 if x.name}
  report["available_morph_count"]=len(available)
  if "Age_Old" in available:
   m.core.prop_set("Age_Old",1.0)
   if "Gender_Male" in available:m.core.prop_set("Gender_Male",.85)
   m.update()
   report["age_morph_applied"]=True
  else:report["age_morph_error"]="Age_Old morph unavailable"
 except Exception as morph_error:
  report["age_morph_error"]=repr(morph_error)
 missing=[]
 for im in bpy.data.images:
  if im.source=="FILE" and im.filepath and not im.packed_file and not os.path.isfile(bpy.path.abspath(im.filepath)):
   missing.append(im.name)
 report["missing_textures"]=missing[:30]
 # The char.blend contains the mesh but not an automatically activated texture
 # shader. Bind CC0 Vitruvian 4K face UDIM tile 1001 explicitly.
 tex_root=src.parent/"textures"/"4K"
 required=["skin_light_col.1001.exr","skin_cavity_rough_coat.1001.exr","age_skin_disp.1001.exr","skin_disp.1001.exr"]
 missing_sources=[name for name in required if not (tex_root/name).is_file()]
 if missing_sources:raise RuntimeError("Real CC0 4K face textures missing: "+str(missing_sources))
 def load_img(name,non_color=False):
  im=bpy.data.images.load(str(tex_root/name),check_existing=True)
  if non_color:im.colorspace_settings.name="Non-Color"
  return im
 def skin_mat(name,face_tex=False):
  mat=bpy.data.materials.new(name);mat.use_nodes=True
  nodes=mat.node_tree.nodes;nodes.clear()
  output=nodes.new("ShaderNodeOutputMaterial")
  bsdf=nodes.new("ShaderNodeBsdfPrincipled")
  bsdf.inputs["Base Color"].default_value=(.65,.34,.26,1)
  bsdf.inputs["Roughness"].default_value=.51
  bsdf.inputs["Subsurface Weight"].default_value=.075
  mat.node_tree.links.new(bsdf.outputs["BSDF"],output.inputs["Surface"])
  if face_tex:
   color=nodes.new("ShaderNodeTexImage")
   color.image=load_img("skin_light_col.1001.exr")
   mat.node_tree.links.new(color.outputs["Color"],bsdf.inputs["Base Color"])
   rough=nodes.new("ShaderNodeTexImage")
   rough.image=load_img("skin_cavity_rough_coat.1001.exr",True)
   mat.node_tree.links.new(rough.outputs["Color"],bsdf.inputs["Roughness"])
   age=nodes.new("ShaderNodeTexImage")
   age.image=load_img("age_skin_disp.1001.exr",True)
   pores=nodes.new("ShaderNodeTexImage")
   pores.image=load_img("skin_disp.1001.exr",True)
   combine=nodes.new("ShaderNodeMixRGB");combine.blend_type="MIX"
   combine.inputs[0].default_value=.58
   mat.node_tree.links.new(pores.outputs["Color"],combine.inputs[1])
   mat.node_tree.links.new(age.outputs["Color"],combine.inputs[2])
   bump=nodes.new("ShaderNodeBump")
   bump.inputs["Strength"].default_value=.45
   bump.inputs["Distance"].default_value=.00135
   mat.node_tree.links.new(combine.outputs["Color"],bump.inputs["Height"])
   mat.node_tree.links.new(bump.outputs["Normal"],bsdf.inputs["Normal"])
  return mat
 skin=skin_mat("Vitruvian CC0 photographed aged human skin",True)
 body=skin_mat("Vitruvian supporting skin base",False)
 def eye_mat(name,color,rough):
  m=bpy.data.materials.new(name);m.use_nodes=True
  p=m.node_tree.nodes.get("Principled BSDF")
  p.inputs["Base Color"].default_value=(*color,1)
  p.inputs["Roughness"].default_value=rough
  return m
 sclera=eye_mat("Sclera off-white",(.76,.75,.69),.22)
 iris=eye_mat("Iris brown",(.24,.105,.050),.19)
 mouth=eye_mat("Human mouth",(.37,.105,.112),.50)
 me=face.data
 me.materials.clear()
 for material in (skin,body,sclera,iris,mouth):me.materials.append(material)
 uv=me.uv_layers.get("VitruvianUV_UDIM") or me.uv_layers.active
 assert uv,"Vitruvian UV map missing"
 me.uv_layers.active=uv
 face_count=0;tile_counts={}
 for poly in me.polygons:
  u,v=uv.data[poly.loop_indices[0]].uv
  tile=1001+int(math.floor(u))+10*int(math.floor(v))
  tile_counts[tile]=tile_counts.get(tile,0)+1
  if tile==1001:poly.material_index=0;face_count+=1
  elif tile==1005:poly.material_index=2
  elif tile==1007:poly.material_index=3
  elif tile in (1006,1008):poly.material_index=4
  else:poly.material_index=1
 report["face_texture_polygons"]=face_count
 report["uv_tile_polygon_counts"]=tile_counts
 report["real_face_texture_files"]=required
 assert face_count>1000,"Vitruvian face UV tile 1001 was not mapped"

 for ob in bpy.context.scene.objects:
  if ob!=face and ob.type in ("MESH","CURVE","LIGHT","CAMERA","FONT"):ob.hide_render=True
 face.hide_render=False
 def material(name,rgb):
  m=bpy.data.materials.new(name);m.use_nodes=True
  p=m.node_tree.nodes.get("Principled BSDF")
  p.inputs["Base Color"].default_value=(*rgb,1)
  p.inputs["Roughness"].default_value=.78
  return m
 white=material("Santa soft silver beard",(.78,.79,.76))
 grey=material("Santa beard silver shadow",(.47,.51,.53))
 red=material("Santa red velvet",(.20,.003,.009))

 # V5: surface-rooted, true-strand facial hair (no opaque undercoat shell).
 # The CharMorph mesh is the emitting surface. Root rays sample the actual
 # aged Vitruvian jaw and cheek geometry, so nothing floats in front of it.
 from mathutils.bvhtree import BVHTree
 deps=bpy.context.evaluated_depsgraph_get()
 bvh=BVHTree.FromObject(face,deps)
 report["hair_method"]="Cycles facial hair curves anchored via BVH raycasts onto aged human mesh"
 def ray_face(x,z):
  # From camera side (-Y) toward rear, test first skin contact.
  pt,nrm,tri,dist=bvh.ray_cast(Vector((x,-.33,z)),Vector((0,1,0)),.70)
  if pt is None:return None
  root=face.matrix_world @ pt
  if root.y>.13:return None
  return root
 def hair_mat(name,rgb):
  m=bpy.data.materials.new(name);m.use_nodes=True
  nd=m.node_tree.nodes;nd.clear()
  output=nd.new("ShaderNodeOutputMaterial")
  try:
   shader=nd.new("ShaderNodeBsdfHairPrincipled")
   shader.parametrization="COLOR"
   shader.inputs["Color"].default_value=(*rgb,1)
   shader.inputs["Roughness"].default_value=.42
   m.node_tree.links.new(shader.outputs[0],output.inputs["Surface"])
  except Exception:
   nd.clear();output=nd.new("ShaderNodeOutputMaterial")
   shader=nd.new("ShaderNodeBsdfPrincipled")
   shader.inputs["Base Color"].default_value=(*rgb,1)
   shader.inputs["Roughness"].default_value=.75
   m.node_tree.links.new(shader.outputs[0],output.inputs["Surface"])
  return m
 charcoal=hair_mat("Santa strand roots silver-gray",(.30,.33,.34))
 silver=hair_mat("Santa strands silver",(.57,.61,.61))
 bright=hair_mat("Santa strands snow",(.78,.81,.81))
 def strand_groom(name,count,material,kind):
  random.seed(count+1224)
  curves=bpy.data.curves.new(name,"CURVE")
  curves.dimensions="3D";curves.resolution_u=2
  curves.bevel_depth=.00036 if kind=="beard" else .00027
  curves.bevel_resolution=1
  accepted=0;attempt=0
  while accepted<count and attempt<count*10:
   attempt+=1
   if kind=="beard":
    x=random.uniform(-.116,.116)
    z=random.uniform(1.435,1.568)
    # Preserve exposed lip and philtrum. Sideburns ascend cheeks.
    if z>1.522 and abs(x)<.033:continue
    if z<1.475 and abs(x)>.085:continue
    if abs(x)>.101 and z<1.50:continue
   elif kind=="moustache":
    x=(-1 if random.random()<.5 else 1)*random.uniform(.015,.068)
    z=random.uniform(1.553,1.591)
   elif kind=="brow":
    x=(-1 if random.random()<.5 else 1)*random.uniform(.026,.064)
    z=random.uniform(1.665,1.686)
   else: # white temple hair under the cap.
    x=(-1 if random.random()<.5 else 1)*random.uniform(.085,.113)
    z=random.uniform(1.637,1.709)
   p=ray_face(x,z)
   if p is None:continue
   if kind=="beard":
    sideways=abs(x)/.116
    length=random.uniform(.065,.175)*(1-.55*sideways)
    # Cheek fibres bend inward and down; chin fibres are longer.
    xend=p.x*(1-.11)+random.uniform(-.010,.010)
    zdelta=-length
    ydelta=-random.uniform(.018,.052)*(1-.3*sideways)
   elif kind=="moustache":
    length=random.uniform(.017,.048)
    xend=p.x+math.copysign(length*.9,p.x)
    zdelta=-length*random.uniform(.12,.46)
    ydelta=-.009
   elif kind=="brow":
    length=random.uniform(.008,.022)
    xend=p.x+math.copysign(length*.65,p.x)
    zdelta=length*.12
    ydelta=-.003
   else:
    length=random.uniform(.025,.073)
    xend=p.x+math.copysign(length*.14,p.x)
    zdelta=-length
    ydelta=random.uniform(-.005,.005)
   curve=curves.splines.new("POLY")
   curve.points.add(5)
   phase=random.uniform(0,math.tau)
   for i,q in enumerate(curve.points):
    f=i/5
    wiggle=math.sin(f*math.tau*2+phase)*(.0038 if kind=="beard" else .0016)*f
    co=Vector((p.x+(xend-p.x)*f+wiggle,
               p.y-.002+ydelta*f-.004*math.sin(math.pi*f),
               p.z+zdelta*f+.0018*f*math.sin(8*f+phase)))
    q.co=(*co,1.0)
    q.radius=max(.03,1-.94*f)
   accepted+=1
  obj=bpy.data.objects.new(name,curves)
  bpy.context.collection.objects.link(obj)
  obj.data.materials.append(material)
  report["groom_"+kind+"_attempts"]=attempt
  report["groom_"+kind+"_accepted"]=accepted
  if kind!="temple" and accepted<count*.65:raise RuntimeError("Too few hair roots on mesh: "+kind)
  return accepted
 n0=strand_groom("Undertone beard strands",10500,charcoal,"beard")
 n1=strand_groom("Silver beard strands",13200,silver,"beard")
 n2=strand_groom("Fine bright beard hairs",6500,bright,"beard")
 nm=strand_groom("Separately combed moustache",1600,bright,"moustache")
 nb=strand_groom("Eyebrow hairs",900,silver,"brow")
 nt=strand_groom("Side temple hair",1400,silver,"temple")
 report["hair_strands"]=n0+n1+n2+nm+nb+nt
 report["beard_solid_shell"]=False
 report["hair_styles"]=["beard","moustache","brow","temple"]
 # Soft-fabric cap with asymmetrical fold, made from an actual surface mesh.
 red=material("Santa wine-red fabric",(.08,.004,.008))
 def cap():
  verts=[];polys=[];n=40
  rings=[(1.726,.108,.0),(1.762,.104,-.004),(1.801,.091,.014),
         (1.839,.060,.047),(1.855,.033,.078),(1.840,.011,.109)]
  for z,r,xoff in rings:
   for k in range(n):
    t=math.tau*k/n
    verts.append((xoff+r*math.cos(t),r*.94*math.sin(t),z))
  for j in range(len(rings)-1):
   for k in range(n):
    i=j*n+k; nxt=j*n+(k+1)%n
    polys.append((i,nxt,nxt+n,i+n))
  me=bpy.data.meshes.new("Santa wool cap")
  me.from_pydata(verts,[],polys);me.update()
  hat=bpy.data.objects.new("Santa slouched red hat",me)
  bpy.context.collection.objects.link(hat);hat.data.materials.append(red)
  for p in me.polygons:p.use_smooth=True
  bevel=hat.modifiers.new("Soft fabric thickness","SOLIDIFY");bevel.thickness=.003
 cap()
 def oval(name,position,scale,mat):
  bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=position)
  ob=bpy.context.object;ob.name=name;ob.scale=scale
  ob.data.materials.append(mat)
  for poly in ob.data.polygons:poly.use_smooth=True
 wool=material("Santa wool soft grey-white",(.59,.61,.61))
 eye_dark=material("Brown iris and pupil",(.025,.016,.008))
 oval("Wool-trim slender rim",(0,-.001,1.723),(.108,.103,.011),wool)
 oval("Wool pompom",(.118,.002,1.837),(.018,.018,.018),wool)
 for side in (-1,1):
  oval("Visible dark iris",(side*.0335,-.071,1.6344),(.0059,.0011,.0059),eye_dark)
  oval("Santa neck armour detail",(side*.178,.031,1.352),(.10,.12,.047),red)
 def area(name,pos,power,size,rgb):
  dat=bpy.data.lights.new(name,"AREA");dat.energy=power;dat.shape="DISK";dat.size=size;dat.color=rgb
  obj=bpy.data.objects.new(name,dat);bpy.context.collection.objects.link(obj);obj.location=pos
  obj.rotation_euler=(Vector((0,-.03,1.63))-obj.location).to_track_quat("-Z","Y").to_euler()
 area("warm key",(.44,-.55,2.1),100,.85,(1,.82,.72))
 area("cool fill",(-.43,.03,1.9),90,.9,(.64,.77,1))
 area("eye catchlight",(-.10,-.54,1.77),35,.35,(1,1,1))
 w=bpy.data.worlds.new("Neutral portrait studio");w.use_nodes=True
 w.node_tree.nodes.get("Background").inputs["Color"].default_value=(.055,.065,.079,1)
 w.node_tree.nodes.get("Background").inputs["Strength"].default_value=.45
 sc=bpy.context.scene;sc.world=w;sc.render.engine="CYCLES";sc.cycles.device="CPU"
 sc.cycles.samples=26;sc.cycles.use_denoising=True
 sc.view_settings.exposure=-.95
 sc.render.resolution_x=768;sc.render.resolution_y=768;sc.render.resolution_percentage=100
 sc.render.image_settings.file_format="PNG";sc.view_settings.view_transform="AgX"
 c=bpy.data.cameras.new("Face study 85mm equivalent")
 ob=bpy.data.objects.new("Face study camera",c);bpy.context.collection.objects.link(ob)
 sc.camera=ob;c.type="ORTHO";c.ortho_scale=.52
 target=Vector((0,-.028,1.64))
 for name,xyz in [("front",(0,-.85,1.69)),("profile",(.81,-.02,1.68)),("three-quarter",(.56,-.60,1.69))]:
  ob.location=xyz;ob.rotation_euler=(target-ob.location).to_track_quat("-Z","Y").to_euler()
  path=out/("santa-"+name+".png");sc.render.filepath=str(path)
  bpy.ops.render.render(write_still=True)
  assert path.is_file()
  report["renders"].append({"view":name,"bytes":path.stat().st_size,"file":path.name})
 bpy.ops.wm.save_as_mainfile(filepath=str(out/"santa-vitruvian-study.blend"))
 report["blend_bytes"]=(out/"santa-vitruvian-study.blend").stat().st_size
 report["status"]="CHARMORPH_FACE_RENDERED"
except Exception as e:
 report["status"]="FAILED";report["error"]=repr(e);report["trace"]=traceback.format_exc()[-2000:]
 raise
finally:
 (out/"audit.json").write_text(json.dumps(report,indent=2))
 print("CHARMORPH_FACE_REPORT",json.dumps(report))
