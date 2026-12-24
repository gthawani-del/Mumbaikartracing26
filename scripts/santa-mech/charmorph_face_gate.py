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

 # V4: create a continuous tapered beard surface, replacing opaque spheres.
 # Face is the original morphed Vitruvian. Hair remains editable curve geometry.
 silver_dark=material("Santa silver beard root",(.32,.34,.36))
 silver_mid=material("Santa silver beard middle",(.53,.55,.54))
 silver_tip=material("Santa silver hair highlights",(.80,.80,.76))
 red=material("Santa muted crimson wool textile",(.105,.002,.006))
 black=material("Santa dark eyes",(.012,.013,.018))
 clear=material("Santa soft catchlight",(.90,.92,.94))
 armour=material("Santa mech deep graphite metal",(.06,.095,.123))
 warm_metal=material("Santa mechanical copper metal",(.35,.20,.12))
 root_z=[1.561,1.538,1.505,1.472,1.438,1.403,1.367]
 widths=[.067,.090,.105,.112,.103,.073,.012]
 depths=[.025,.041,.050,.059,.064,.057,.021]
 coords=[];faces=[]
 segments=40
 for j,(z,w,d) in enumerate(zip(root_z,widths,depths)):
  for k in range(segments+1):
   u=2*k/segments-1
   x=w*u
   bulge=max(0,1-u*u)**.55
   y=-.047-d*bulge+.003*math.sin(7*u+j*1.4)
   coords.append((x,y,z-.022*(1-abs(u)) if j==0 else z))
 for j in range(len(root_z)-1):
  for k in range(segments):
   i=j*(segments+1)+k
   faces.append((i,i+1,i+1+(segments+1),i+(segments+1)))
 mesh=bpy.data.meshes.new("sculpted beard shell mesh")
 mesh.from_pydata(coords,[],faces);mesh.update()
 shape=bpy.data.objects.new("V4 tapered beard undercoat",mesh)
 bpy.context.collection.objects.link(shape)
 shape.data.materials.append(silver_dark)
 for poly in mesh.polygons:poly.use_smooth=True
 sol=shape.modifiers.new("Undercoat shell thickness","SOLIDIFY");sol.thickness=.042
 sub=shape.modifiers.new("Undercoat smooth curvature","SUBSURF");sub.levels=1;sub.render_levels=1
 # Curves use spline-based hair, not mesh cones. Each fibre follows the undercoat
 # surface and turns naturally toward the chin. No perfect repeated cylinders.
 def hair_group(name,count,material,mode):
  random.seed(1224+count)
  data=bpy.data.curves.new(name,"CURVE")
  data.dimensions="3D";data.resolution_u=3
  data.bevel_depth=.00019 if mode=="beard" else .00016
  data.bevel_resolution=1
  for k in range(count):
   if mode=="beard":
    j=random.randrange(0,len(root_z)-1)
    t=random.random()
    u=random.uniform(-.98,.98)
    z=root_z[j]*(1-t)+root_z[j+1]*t -(.022*(1-abs(u))*(1-t) if j==0 else 0)
    w=widths[j]*(1-t)+widths[j+1]*t
    d=depths[j]*(1-t)+depths[j+1]*t
    x=w*u
    y=-.049-d*max(0,1-u*u)**.55
    slen=random.uniform(.018,.067)*(1-.52*abs(u))
    dx=-x*.11+random.uniform(-.008,.008)
    direction=-1
   elif mode=="moustache":
    sg=-1 if k%2 else 1
    x=sg*random.uniform(.017,.071)
    z=random.uniform(1.558,1.585)
    y=-.102-random.uniform(0,.006)
    slen=random.uniform(.022,.054)
    dx=sg*slen*.68
    direction=-.25
   else:
    sg=-1 if k%2 else 1
    x=sg*random.uniform(.025,.061)
    z=random.uniform(1.666,1.684)
    y=-.070
    slen=random.uniform(.012,.030)
    dx=sg*slen*.65
    direction=.08
   path=data.splines.new("POLY");path.points.add(5)
   curl_phase=random.uniform(0,math.tau)
   for i,p in enumerate(path.points):
    f=i/5
    wave=.0018*math.sin(f*math.tau*1.8+curl_phase)*f
    px=x+dx*f+wave
    py=y-.006*f-.002*math.sin(math.pi*f)
    pz=z+direction*slen*f+.002*f*math.sin(f*9+curl_phase)
    p.co=(px,py,pz,1)
    p.radius=max(.05,1-.88*f)
  obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj)
  obj.data.materials.append(material)
  return count
 countA=hair_group("Beard root fibres",4700,silver_mid,"beard")
 countB=hair_group("White/silver flyaway beard fibres",1800,silver_tip,"beard")
 countM=hair_group("Separate curled moustache",640,silver_tip,"moustache")
 countE=hair_group("Individual eyebrow hairs",480,silver_mid,"brows")
 report["hair_strands"]=countA+countB+countM+countE
 report["beard_volume_thickness_m"]=.042
 report["groom_type"]="jaw-contact 3D beard volume with 7,620 editable hair strands"
 # A cloth hat with a slouched asymmetric crown and thin fur trim.
 def hat_mesh():
  r=[];ff=[];steps=32
  for j,(z,rad,shift) in enumerate([(1.735,.102,0),(1.768,.102,-.004),
                                    (1.801,.087,.014),(1.833,.062,.045),
                                    (1.851,.038,.071),(1.838,.016,.103)]):
   for k in range(steps):
    a=math.tau*k/steps
    r.append((shift+rad*math.cos(a),.004+rad*.98*math.sin(a),z))
  for j in range(5):
   for k in range(steps):
    i=j*steps+k;n=j*steps+(k+1)%steps
    ff.append((i,n,n+steps,i+steps))
  me=bpy.data.meshes.new("fabric Santa cap");me.from_pydata(r,[],ff);me.update()
  o=bpy.data.objects.new("Asymmetric soft fabric Santa cap",me)
  bpy.context.collection.objects.link(o);me.materials.append(red)
  for f in me.polygons:f.use_smooth=True
  mod=o.modifiers.new("Cap soft cloth thickness","SOLIDIFY");mod.thickness=.004
  return o
 hat_mesh()
 def ellipse(name,loc,scale,material):
  bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=loc)
  ob=bpy.context.object;ob.name=name;ob.scale=scale
  ob.data.materials.append(material)
  for p in ob.data.polygons:p.use_smooth=True
  return ob
 # Trims are narrow; they must not resemble large white spheres.
 ellipse("Santa hat soft wool brim",(0,-.002,1.729),(.103,.100,.013),silver_tip)
 ellipse("Santa hat pompom",(.117,.006,1.837),(.018,.019,.018),silver_tip)
 # Eye pupils project slightly in front of CC0 Vitruvian's eye surface.
 for sign in (-1,1):
  x=sign*.0335
  ellipse("Iris dark brown",(x,-.0704,1.6344),(.0058,.0015,.006),black)
  ellipse("Pupil",(x,-.0721,1.6345),(.0026,.0008,.0028),black)
  ellipse("Eye highlight",(x-.0016,-.0730,1.636),(.0010,.0005,.0012),clear)
 # Mechanical shoulder collar is a dark, understated frame, not giant spheres.
 ellipse("Recessed mechanical collar",(0,.07,1.433),(.12,.09,.026),armour)
 for side in (-1,1):
  ellipse("Red mechanical shoulder",(side*.175,.037,1.344),(.104,.11,.053),red)
  ellipse("Shoulder metal fitting",(side*.147,-.068,1.354),(.027,.021,.028),warm_metal)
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
 sc.cycles.samples=32;sc.cycles.use_denoising=True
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
