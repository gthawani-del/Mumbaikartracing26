import * as T from 'three';
import {createInput} from './input.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
import wallDetail from './assets/wall-diff.jpg';import asphaltDetail from './assets/asphalt-diff.jpg';import alley from './assets/alley.glb';import hdrURL from './assets/sunset.hdr';
import {newRace,tick,bot,state,LENGTH,START,END,DT,h,center,boundaries,terrain} from './course.js';
const q=new URLSearchParams(location.search),type='alley',grade=.16,light='pbr',capture=q.has('capture');
const $=s=>document.getElementById(s);
const width=()=>document.documentElement.clientWidth,height=()=>document.documentElement.clientHeight;
const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:capture,powerPreference:'low-power'});renderer.setSize(width(),height(),false);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;$('view').appendChild(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0xb3c0c8);scene.fog=new T.FogExp2(0xd8bd9f,.008);
const camera=new T.PerspectiveCamera(64,width()/height(),.06,180);
const tl=new T.TextureLoader();
async function texture(url,normal=false){let t=await tl.loadAsync(url);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(!normal)t.colorSpace=T.SRGBColorSpace;return t}
const [wd,ad]=await Promise.all([texture(wallDetail),texture(asphaltDetail)]);
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(alley);const scan=gltf.scene,sourceMats=[];let triangles=0;
scan.traverse(o=>{if(o.isMesh){triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;sourceMats.push([o,o.material]);if(light==='pbr'){const orig=o.material;if(orig.map)orig.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());o.material=new T.MeshStandardMaterial({map:orig.map,side:T.DoubleSide,roughness:.93,metalness:0,color:0xffffff,emissive:0xffffff,emissiveMap:orig.map,emissiveIntensity:.28});o.material.onBeforeCompile=sh=>{
 sh.uniforms.wallDetail={value:wd};sh.uniforms.asphaltDetail={value:ad};
 sh.vertexShader='varying vec3 scanWorld; varying vec3 scanNorm;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nscanWorld=(modelMatrix*vec4(transformed,1.)).xyz; scanNorm=normalize(mat3(modelMatrix)*objectNormal);');
 sh.fragmentShader='varying vec3 scanWorld; varying vec3 scanNorm; uniform sampler2D wallDetail; uniform sampler2D asphaltDetail;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec3 aw=pow(abs(normalize(scanNorm)),vec3(5.));aw/=max(.00001,aw.x+aw.y+aw.z);
 vec3 tx=texture2D(wallDetail,scanWorld.zy*.72).rgb;vec3 tz=texture2D(wallDetail,scanWorld.xy*.72).rgb;
 vec3 ty=texture2D(asphaltDetail,scanWorld.xz*.72).rgb;
 vec3 detail=aw.x*tx+aw.y*ty+aw.z*tz;
 float micro=dot(detail,vec3(.2126,.7152,.0722));
 // Photographic albedo is the principal texture; secondary CC0 mapped detail is only microcontrast.
 diffuseColor.rgb*=clamp(.88+micro*.55,.78,1.18);
 `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.05*(micro-.45),.72,1.);');
 };o.material.customProgramCacheKey=()=> 'scan-triplanar-detail-v1';}o.castShadow=true;o.receiveShadow=true;}});
const root=new T.Group();scene.add(root);root.add(scan);root.matrixAutoUpdate=false;root.matrix.set(1,0,0,0,0,1,grade,8.2,0,0,1,0,0,0,0,1);root.updateMatrixWorld(true);
const env=await new RGBELoader().loadAsync(hdrURL);env.mapping=T.EquirectangularReflectionMapping;scene.environment=env;scene.environmentIntensity=.55;
const hemi=new T.HemisphereLight(0xdde9ff,0x9d876d,1.0),sun=new T.DirectionalLight(0xffc38b,2.8);scene.add(hemi,sun,sun.target);sun.position.set(-8,30,36);sun.target.position.set(0,3,0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-26;sun.shadow.camera.right=26;sun.shadow.camera.top=26;sun.shadow.camera.bottom=-26;sun.shadow.camera.near=.3;sun.shadow.camera.far=100;sun.shadow.normalBias=.055;sun.shadow.bias=-.0001;
const sky=new T.Mesh(new T.SphereGeometry(150,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color('#6d94b3')},low:{value:new T.Color('#e4c7a5')}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform vec3 top;uniform vec3 low;void main(){vec3 d=normalize(p);float t=smoothstep(-.06,.62,d.y);float glow=pow(max(0.,dot(d,normalize(vec3(-.65,.32,.6)))),22.);gl_FragColor=vec4(mix(low,top,t)+vec3(.13,.07,.025)*glow,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));scene.add(sky);
let cubeReady=false;
const probeTarget=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});const probe=new T.CubeCamera(.1,100,probeTarget);probe.position.set(0,4,0);scene.add(probe);renderer.shadowMap.needsUpdate=true;probe.update(renderer,scene);cubeReady=true;
// The source scans already contain baked photographic lighting. Probe is used on the
// small original metal course guide at the edge, avoiding glossy masonry.
const metal=new T.MeshStandardMaterial({color:0x877b69,metalness:.68,roughness:.48,envMap:probeTarget.texture,envMapIntensity:.6});
const guide=new T.Group();scene.add(guide);
for(let z of [START,END]){const [left,right]=boundaries(z);for(let x of [left-.14,right+.14]){const m=new T.MeshStandardMaterial({color:0xc9a62d,metalness:.25,roughness:.6,envMap:probeTarget.texture});let g=new T.Mesh(new T.CylinderGeometry(.035,.045,.65,12),m);g.position.set(x,h(z)+.325,z);guide.add(g)}}
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));const ao=new GTAOPass(scene,camera,width(),height());ao.blendIntensity=.40;ao.updateGtaoMaterial({radius:.42,thickness:.25,samples:12,distanceFallOff:1});ao.updatePdMaterial({samples:12,radius:4,rings:2});composer.addPass(ao);composer.addPass(new UnrealBloomPass(new T.Vector2(width(),height()),.10,.32,1.35));composer.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vUv;uniform sampler2D tDiffuse;void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,1.025)*vec3(1.018,1.,.982);gl_FragColor=vec4(max(c,0.),1.);}'}));composer.addPass(new OutputPass());const fxaa=new ShaderPass(FXAAShader);fxaa.uniforms.resolution.value.set(1/width(),1/height());composer.addPass(fxaa);
const V=(x,y,z)=>new T.Vector3(x,y,z);
const axis=V(0,1,0),qQuat=new T.Quaternion();
const mat=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.82,...opts});
const rubber=mat(0x14171b),metalBike=mat(0x273037,{roughness:.32,metalness:.75,envMap:probeTarget.texture}),chrome=mat(0x9fa9ad,{roughness:.26,metalness:.8,envMap:probeTarget.texture}),frameMat=mat(0xbb3f25,{metalness:.5,roughness:.38,envMap:probeTarget.texture});
function mesh(g,m,parent=scene){const o=new T.Mesh(g,m);parent.add(o);return o}
function tube(parent,a,b,rr,m,seg=8){let d=b.clone().sub(a);let o=mesh(new T.CylinderGeometry(rr,rr,d.length(),seg),m,parent);o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(axis,d.normalize());return o}
function sphere(parent,position,sx,sy,sz,m){const o=mesh(new T.SphereGeometry(1,12,8),m,parent);o.position.copy(position);o.scale.set(sx,sy,sz);return o}
function boxLocal(parent,x,y,z,w,hh,d,m){let o=mesh(new T.BoxGeometry(w,hh,d),m,parent);o.position.set(x,y,z);return o}
const bike=new T.Group();scene.add(bike);const spinWheels=[],front=new T.Group();bike.add(front);front.position.set(0,.37,-.59);
function wheel(parent,x,y,z){let w=new T.Group();w.position.set(x,y,z);parent.add(w);const tire=mesh(new T.TorusGeometry(.342,.042,10,36),rubber,w);tire.rotation.y=Math.PI/2;let rim=mesh(new T.TorusGeometry(.30,.012,6,32),chrome,w);rim.rotation.y=Math.PI/2;
 for(let i=0;i<12;i++){let a=i*Math.PI/6;const outer=V(0,.30*Math.cos(a),.30*Math.sin(a));tube(w,V(.022,0,0),outer,.004,chrome,4)}
 tube(w,V(-.065,0,0),V(.065,0,0),.034,metalBike);spinWheels.push(w);return w}
wheel(front,0,0,0);wheel(bike,0,.37,.58);
const head=V(0,.98,-.38),crank=V(0,.48,.1),seat=V(0,.94,.31);
for(let [a,b,d] of [[head,seat,.038],[head,crank,.047],[seat,crank,.036],[seat,V(0,.37,.58),.024],[crank,V(0,.37,.58),.024]])tube(bike,a,b,d,frameMat);
tube(bike,seat,V(0,1.08,.33),.02,chrome);boxLocal(bike,0,1.09,.31,.18,.055,.29,rubber);
const steerAssembly=new T.Group();bike.add(steerAssembly);steerAssembly.position.copy(head);
for(let s of [-1,1]){tube(steerAssembly,V(s*.072,-.10,-.008),V(s*.076,-.57,-.21),.026,metalBike);tube(steerAssembly,V(s*.073,-.10,-.008),V(s*.075,-.35,-.125),.019,chrome)}
tube(steerAssembly,V(0,0,0),V(0,.16,-.09),.033,metalBike);
tube(steerAssembly,V(-.14,.15,-.08),V(.14,.15,-.08),.024,metalBike);
for(let s of [-1,1]){
 tube(steerAssembly,V(s*.14,.15,-.08),V(s*.38,.19,-.055),.024,metalBike);
 tube(steerAssembly,V(s*.27,.177,-.06),V(s*.40,.19,-.055),.033,rubber);
 tube(steerAssembly,V(s*.23,.14,-.095),V(s*.36,.13,-.16),.012,chrome);
 // Gloved hands, original procedural volumes.
 sphere(steerAssembly,V(s*.34,.205,-.047),.075,.042,.063,mat(0x1b2329)); 
}
const cockpit=new T.Group();scene.add(cockpit);const sleeve=mat(0x34434a),glove=mat(0x25272a,{roughness:.76}),arms=[];
for(let side of [-1,1]){
 const arm=mesh(new T.CylinderGeometry(.042,.053,1,12),sleeve,cockpit);arms.push({side,arm});
 const cable=new T.CatmullRomCurve3([V(side*.31,1.13,-.53),V(side*.16,1.01,-.65),V(side*.10,.88,-.57),V(side*.075,.65,-.55)]);
 mesh(new T.TubeGeometry(cable,12,.006,5,false),rubber,bike);
}
const rider=new T.Group();bike.add(rider);
const suit=mat(0x243f47),pants=mat(0x1c272c),helmet=mat(0xd9d2ba,{roughness:.5});
const torso=sphere(rider,V(0,1.31,.055),.235,.32,.15,suit);torso.rotation.x=-.47;
sphere(rider,V(0,1.66,-.12),.14,.17,.155,helmet);sphere(rider,V(0,1.65,-.245),.122,.07,.052,metalBike);
for(let s of [-1,1]){
 tube(rider,V(s*.18,1.49,-.02),V(s*.31,1.29,-.27),.06,suit);tube(rider,V(s*.31,1.29,-.27),V(s*.34,1.17,-.43),.047,suit);
 tube(rider,V(s*.12,1.11,.2),V(s*.16,.73,-.02),.081,pants);tube(rider,V(s*.16,.73,-.02),V(s*.13,.48,.18),.059,pants);
 boxLocal(rider,s*.13,.46,.14,.12,.08,.24,rubber);
}

let r=newRace(),cameraMode=0,tier=capture?'quality':'performance',controls=createInput(),acc=0,last=0,frameCount=0,lastRender=0,drawStats={},angle=0;
const pairs=sourceMats.map(([o,low])=>[o,o.material,low]);
const renderRatio=()=>tier==='performance'?Math.min(.72,900/width(),540/height()):1;
function setTier(t){tier=t;let fast=t==='performance';for(let [o,high,low] of pairs)o.material=fast?low:high;renderer.shadowMap.enabled=!fast;scene.environment=fast?null:env;renderer.setPixelRatio(renderRatio());renderer.setSize(width(),height(),false);$('quality').textContent=fast?'Performance':'Quality';if(!fast){composer.setSize(width(),height());fxaa.uniforms.resolution.value.set(1/width(),1/height());renderer.shadowMap.needsUpdate=true;} }
renderer.info.autoReset=false;
const input = () => controls.read();
function start(){r=newRace();r.phase='racing';$('overlay').hidden=true;controls.clear();acc=0}
function show(title,msg,button){$('heading').textContent=title;$('message').textContent=msg;$('start').textContent=button;$('overlay').hidden=false}
function stop(){if(r.phase==='racing'){r.phase='paused';controls.clear();show('Paused','Resume when ready.','Resume')}else if(r.phase==='paused'){controls.clear();acc=0;r.phase='racing';$('overlay').hidden=true}}
$('start').onclick=()=>r.phase==='paused'?stop():start();$('restart').onclick=start;$('pause').onclick=stop;$('cam').onclick=()=>cameraMode=1-cameraMode;$('quality').onclick=()=>setTier(tier==='quality'?'performance':'quality');
window.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();controls.key(e.code,true);if(e.repeat)return;if(e.code==='KeyC')cameraMode=1-cameraMode;if(e.code==='KeyR')start();if(e.code==='KeyP'||e.code==='Escape')stop();if(e.code==='Enter'&&!e.target.closest?.('button,a')&&r.phase!=='racing'){e.preventDefault();r.phase==='paused'?stop():start()}});
window.addEventListener('keyup',e=>controls.key(e.code,false));window.addEventListener('blur',()=>{controls.clear()});
document.querySelectorAll('[data-key]').forEach(button => {
  button.addEventListener('pointerdown', event => {event.preventDefault();button.setPointerCapture(event.pointerId);controls.pointer(event.pointerId,button.dataset.key);});
  for(const name of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(name,event=>controls.release(event.pointerId));
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){controls.clear();if(r.phase==='racing')stop();}});
addEventListener('resize',()=>{camera.aspect=width()/height();camera.updateProjectionMatrix();renderer.setPixelRatio(renderRatio());renderer.setSize(width(),height(),false);composer.setSize(width(),height());fxaa.uniforms.resolution.value.set(1/width(),1/height())});
function draw(dt=0){let b=r.b,z=b.z;const slope=h(z-.5)-h(z+.5);bike.position.set(b.x,b.y,b.z);bike.rotation.set(0,-b.heading,0);bike.rotateX(Math.atan(slope)*.8);bike.rotateZ(-b.lean*.85);steerAssembly.rotation.y=-b.steer;front.rotation.y=-b.steer;angle-=b.v*dt/.342;spinWheels.forEach(w=>w.rotation.x=angle);
 rider.visible=cameraMode===1;cockpit.visible=cameraMode===0;const fwd=V(Math.sin(b.heading),0,-Math.cos(b.heading));const focal=V(b.x,b.y+1.43,b.z);
 if(cameraMode===0){camera.position.copy(focal).addScaledVector(fwd,-.23);camera.position.y+=.20;const aim=focal.clone().addScaledVector(fwd,9);aim.y+=slope*6-.28;camera.up.set(Math.sin(-b.lean*.32),Math.cos(-b.lean*.32),0);camera.lookAt(aim)}
 else{camera.up.set(0,1,0);camera.position.copy(focal).addScaledVector(fwd,-2.8);camera.position.y+=.75;camera.lookAt(focal.clone().addScaledVector(fwd,5))}
 camera.updateMatrixWorld(true);bike.updateMatrixWorld(true);for(const {side,arm} of arms){const hand=steerAssembly.localToWorld(V(side*.34,.19,-.05));const from=camera.localToWorld(V(side*.52,-.64,-.12));const delta=hand.clone().sub(from);arm.position.copy(from).lerp(hand,.5);arm.scale.y=delta.length();arm.quaternion.setFromUnitVectors(axis,delta.normalize())}
 const s=state(r);$('speed').textContent=String(Math.round(b.v*3.6)).padStart(2,'0');$('timer').textContent=r.time.toFixed(2)+' s';$('progress').style.width=(s.dist/LENGTH*100)+'%';$('location').textContent=s.dist.toFixed(1)+' / '+LENGTH.toFixed(1)+' m';$('status').textContent=b.airborne?'AIRBORNE':r.phase==='racing'?'Checkpoint '+r.checkpoint+'/3':r.phase.toUpperCase();
 if(r.phase==='finished'&&$('overlay').hidden)show('Finish',r.finishTime.toFixed(2)+' seconds · '+Math.round(r.peak*3.6)+' km/h top speed','Ride again');
 if(r.phase==='crashed'&&$('overlay').hidden)show('Ride stopped','Course boundary or traction loss: '+b.crashed+'.','Retry');
 const t=performance.now();renderer.info.reset();if(tier==='quality')composer.render();else renderer.render(scene,camera);lastRender=performance.now()-t;frameCount++;drawStats={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,frames:frameCount,lastRenderMs:lastRender};
}
function loop(t){let dt=last?Math.min((t-last)/1000,.25):0;last=t;if(r.phase==='racing'){acc+=dt;while(acc>=DT){tick(r,input());acc-=DT}}draw(dt);requestAnimationFrame(loop)}
setTier(tier);$('start').disabled=false;show('Urban Descent — Scan Trial','30 m scanned alley time trial. Steer carefully, brake and pedal.','Start run');draw();
window.__urban={ready:true,start,step(n=10,automated=true){if(r.phase==='ready')start();for(let i=0;i<n;i++)tick(r,automated?bot(r):input());draw(n*DT);return state(r)},state:()=>state(r),drawStats:()=>drawStats,setCamera:i=>{cameraMode=i;draw()},setTier,image:()=>renderer.domElement.toDataURL('image/png'),renderer:()=>{let g=renderer.getContext(),d=g.getExtension('WEBGL_debug_renderer_info');return d?g.getParameter(d.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)},pipeline:()=>({sourceTriangles:triangles,grade,cubeReady,gtao:true,qualityMode:tier})};
if(!capture)requestAnimationFrame(loop);
