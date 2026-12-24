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
   m.core.prop_set("Age_Old",.78)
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
  bsdf.inputs["Subsurface Weight"].default_value=.16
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
   bump.inputs["Strength"].default_value=.28
   bump.inputs["Distance"].default_value=.00075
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
 red=material("Santa red velvet",(.38,.018,.032))
 def hair(name,amount,mat,root_z,span_z,len_max):
  random.seed(1224+amount)
  curve=bpy.data.curves.new(name,"CURVE")
  curve.dimensions="3D";curve.bevel_depth=.00065;curve.bevel_resolution=1
  for k in range(amount):
   x=random.uniform(-.094,.094)
   z=root_z+random.uniform(-span_z,span_z)
   spl=curve.splines.new("POLY");spl.points.add(4)
   fall=len_max*random.uniform(.65,1.3)
   for i,p in enumerate(spl.points):
    t=i/4
    p.co=(x+math.sin(t*4+k*.43)*.008*t,-.083-.025*t,z-fall*t,1)
    p.radius=max(.1,1-.84*t)
  obj=bpy.data.objects.new(name,curve);bpy.context.collection.objects.link(obj)
  obj.data.materials.append(mat)
 hair("Santa wispy beard",1800,grey,1.545,.032,.14)
 hair("Santa white beard highlights",650,white,1.546,.030,.15)
 hair("Santa white moustache",350,white,1.582,.008,.035)
 def ellipsoid(name,loc,scale,mat):
  bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=16,location=loc)
  obj=bpy.context.object;obj.name=name;obj.scale=scale
  obj.data.materials.append(mat)
  for p in obj.data.polygons:p.use_smooth=True
 ellipsoid("Santa hat", (0,.016,1.759),(.102,.108,.077),red)
 ellipsoid("Santa fur rim",(0,-.012,1.714),(.11,.105,.023),white)
 ellipsoid("Santa hat folded end",(.088,.018,1.81),(.055,.055,.045),red)
 ellipsoid("Santa pompom",(.13,.02,1.827),(.03,.03,.03),white)
 def area(name,pos,power,size,rgb):
  dat=bpy.data.lights.new(name,"AREA");dat.energy=power;dat.shape="DISK";dat.size=size;dat.color=rgb
  obj=bpy.data.objects.new(name,dat);bpy.context.collection.objects.link(obj);obj.location=pos
  obj.rotation_euler=(Vector((0,-.03,1.63))-obj.location).to_track_quat("-Z","Y").to_euler()
 area("warm key",(.44,-.55,2.1),180,.85,(1,.83,.73))
 area("cool fill",(-.43,.03,1.9),225,.9,(.66,.78,1))
 area("eye catchlight",(-.10,-.54,1.77),70,.35,(1,1,1))
 w=bpy.data.worlds.new("Neutral portrait studio");w.use_nodes=True
 w.node_tree.nodes.get("Background").inputs["Color"].default_value=(.055,.065,.079,1)
 w.node_tree.nodes.get("Background").inputs["Strength"].default_value=.45
 sc=bpy.context.scene;sc.world=w;sc.render.engine="CYCLES";sc.cycles.device="CPU"
 sc.cycles.samples=48;sc.cycles.use_denoising=True
 sc.view_settings.exposure=-1.15
 sc.render.resolution_x=720;sc.render.resolution_y=720;sc.render.resolution_percentage=100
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
