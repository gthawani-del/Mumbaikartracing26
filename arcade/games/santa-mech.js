import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createRobotCombat} from '../robot-combat/simulation.js';
import {santaMechConfig} from '../robot-combat/config.js';
import {createMechVisual} from '../robot-combat/characters.js';
import {buildWorkshop} from '../robot-combat/workshop.js';

// A real Blender 5.3.1 GLB is used if present; the procedural prototype is an error fallback.
function loadBlenderSanta(view,alive){
 if(typeof window==='undefined'||typeof document==='undefined')return;
 new GLTFLoader().load('/assets/santa-mech/santa-mech.glb?v=20261224',({scene:model})=>{
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  if(!alive())return;
  const old=[...view.group.children];
  view.group.clear();
  view.group.add(model);
  const armL=model.getObjectByName('arm_L'),armR=model.getObjectByName('arm_R');
  const legL=model.getObjectByName('leg_L'),legR=model.getObjectByName('leg_R');
  view.animate=(time,speed,firing)=>{
   const gait=Math.sin(time*9)*Math.min(.55,speed/14);
   if(legL)legL.rotation.x=gait;
   if(legR)legR.rotation.x=-gait;
   if(armL)armL.rotation.x=-gait*.36;
   if(armR)armR.rotation.x=-.17+(firing?Math.sin(time*40)*.06:0);
  };
  const disposed=new Set();
  for(const child of old)child.traverse(o=>{
   for(const m of [o.geometry,...(Array.isArray(o.material)?o.material:[o.material])]){
    if(m&&!disposed.has(m)){disposed.add(m);m.dispose?.()}
   }
  });
 },undefined,error=>console.warn('Santa GLB not available; using fallback model',error));
}
function makeContactShadow(){
 const n=64,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const r=((x+.5-n/2)/(n/2))**2+((y+.5-n/2)/(n/2))**2,i=(y*n+x)*4;
  data[i]=5;data[i+1]=10;data[i+2]=16;data[i+3]=Math.round(145*Math.max(0,1-r)**2);
 }
 const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);t.needsUpdate=true;return t;
}
// Compatible with the existing Arcade runtime {step,dispose} contract.
// Simulation, art and arena configurations can be reused independently.
export function createGame({scene,camera,emit,rng}){
 const cfg=santaMechConfig, sim=createRobotCombat(cfg,rng);
 buildWorkshop(scene,cfg);
 let alive=true;
 const santa=createMechVisual({santa:true});
 santa.group.name='player';scene.add(santa.group);
 loadBlenderSanta(santa,()=>alive);
 const rivals=cfg.spawns.map((s,i)=>{
  const v=createMechVisual({accent:s.kind==='sentry'?0xe29d39:0xb14c55});
  v.group.name='rival';v.group.userData.id=i;scene.add(v.group);return v;
 });
 const bulletGeometry=new THREE.SphereGeometry(.145,8,6);
 const playerShotMaterial=new THREE.MeshBasicMaterial({color:0xffc46c});
 const enemyShotMaterial=new THREE.MeshBasicMaterial({color:0xff5150});
 const shadowTexture=makeContactShadow();
 const shadowGeometry=new THREE.PlaneGeometry(3.4,2.4);
 const shadowMaterial=new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,side:THREE.DoubleSide});
 const shadows=[santa,...rivals].map(()=>{
  const shadow=new THREE.Mesh(shadowGeometry,shadowMaterial);
  shadow.rotation.x=-Math.PI/2;shadow.position.y=.035;scene.add(shadow);return shadow;
 });
 const bullets=new Map();
 const pulseMaterial=new THREE.MeshBasicMaterial({color:0x97eafd,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide});
 const pulse=new THREE.Mesh(new THREE.RingGeometry(.95,1.07,44),pulseMaterial);
 pulse.rotation.x=-Math.PI/2;pulse.visible=false;scene.add(pulse);
 const sparks=[];
 const sparkGeometry=new THREE.OctahedronGeometry(.12,0);
 const sparkMaterial=new THREE.MeshBasicMaterial({color:0xffc077});
 let time=0,flash=0,pulseTime=0,shake=0;
 function updateBullets(shots){
  const active=new Set();
  for(const s of shots){
   active.add(s.id);
   let b=bullets.get(s.id);
   if(!b){b=new THREE.Mesh(bulletGeometry,s.team==='player'?playerShotMaterial:enemyShotMaterial);bullets.set(s.id,b);scene.add(b)}
   b.position.set(s.x, s.team==='player'?1.5:1.2,s.z);
  }
  for(const [key,b] of bullets)if(!active.has(key)){scene.remove(b);bullets.delete(key)}
 }
 function hitSparks(x,z){
  if(sparks.length>14)return;
  const spark=new THREE.Mesh(sparkGeometry,sparkMaterial);spark.position.set(x,1.35,z);
  spark.scale.setScalar(.8);scene.add(spark);sparks.push({mesh:spark,life:.24,dx:(rng()-.5)*4,dz:(rng()-.5)*4});
 }
 function step(dt,input={}){
  const s=sim.step(dt,input);time+=dt;
  let velocity=Math.hypot(Number(input.x)||0,Number(input.y)||0);
  santa.group.position.set(s.hero.x,0,s.hero.z);
  shadows[0].position.set(s.hero.x,.035,s.hero.z);
  santa.group.rotation.y=-s.hero.heading;
  for(const e of s.events){
   emit(e.type);
   if(e.type==='shot')flash=.075;
   if(e.type==='snow')pulseTime=.55;
   if(e.type==='damage')shake=.24;
   if(e.type==='hit'||e.type==='destroy')hitSparks(e.x,e.z);
  }
  flash=Math.max(0,flash-dt);pulseTime=Math.max(0,pulseTime-dt);shake=Math.max(0,shake-dt);
  santa.animate(time,velocity*7.5,flash>0,s.hero.health<30);
  for(const e of s.enemies){
   const v=rivals[e.id];v.group.visible=e.active&&!e.dead;
   if(!v.group.visible){shadows[e.id+1].visible=false;continue}
   v.group.position.set(e.x,0,e.z);v.group.rotation.y=-e.heading;
   shadows[e.id+1].visible=true;shadows[e.id+1].position.set(e.x,.035,e.z);
   v.animate(time+e.id*.27,e.frozen>0?0:2.5,false,false);
   if(e.frozen>0)v.group.rotation.z=Math.sin(time*9)*.035;
   else v.group.rotation.z=0;
  }
  updateBullets(s.shots);
  pulse.visible=pulseTime>0;
  if(pulse.visible){
   const t=1-pulseTime/.55;
   pulse.position.set(s.hero.x,.07,s.hero.z);
   pulse.scale.setScalar(1+t*5);
   pulseMaterial.opacity=(1-t)*.55;
  }
  for(let i=sparks.length-1;i>=0;i--){
   const p=sparks[i];p.life-=dt;p.mesh.position.x+=p.dx*dt;p.mesh.position.y+=1.7*dt;p.mesh.position.z+=p.dz*dt;
   p.mesh.scale.setScalar(Math.max(0,p.life/.24));
   if(p.life<=0){scene.remove(p.mesh);sparks.splice(i,1)}
  }
  const cameraTarget=new THREE.Vector3(s.hero.x+3.2,5.5,s.hero.z+9.7);
  camera.position.lerp(cameraTarget,dt===0?1:1-Math.exp(-5*dt));
  if(shake>0)camera.position.x+=(rng()-.5)*shake*.5;
  camera.lookAt(s.hero.x,1.55,s.hero.z-5);
  camera.fov=55;camera.updateProjectionMatrix();
  const snow=s.pulseCooldown>0?'SNOW '+Math.ceil(s.pulseCooldown)+'s':'SNOW READY';
  const message=s.status==='won'?'Workshop secured. Santa wins!':s.status==='lost'?'Workshop breached. Try again.':'SPACE / FIRE · SHIFT / DASH · B / SNOW PULSE';
  return {
   score:s.score,status:s.status,progress:s.progress,
   primary:'ROBOTS '+s.kills+'/'+s.total,
   secondary:'ARMOUR '+Math.ceil(s.hero.health)+'% · '+Math.ceil(Math.max(0,cfg.duration-s.elapsed))+'s · '+snow,
   message
  };
 }
 return {step,dispose(){alive=false;bullets.clear();sparks.length=0}};
}
