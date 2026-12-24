import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createRobotCombat} from '../robot-combat/simulation.js';
import {santaMechConfig} from '../robot-combat/config.js';
import {createMechVisual} from '../robot-combat/characters.js';
import {buildWorkshop} from '../robot-combat/workshop.js';
import {createCombatEffects} from '../robot-combat/effects.js';
import {createChaseCamera} from '../robot-combat/camera.js';
import {createTargetIndicators} from '../robot-combat/target-indicators.js';

// A real Blender 5.3.1 GLB is used if present; the procedural prototype is an error fallback.
function loadBlenderSanta(view,alive){
 if(typeof window==='undefined'||typeof document==='undefined')return;
 new GLTFLoader().load('/assets/santa-mech/santa-mech.glb?v=20261224',({scene:model})=>{
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  if(!alive())return;
  // Rig-compatible split orientation. Exported leg pivots remain untouched.
  const importedRoot=model.getObjectByName('SantaMechRoot');
  if(importedRoot){
   const upper=new THREE.Group();upper.name='santa-imported-aiming-torso';
   importedRoot.add(upper);
   // Preserve model-local transformations using attach(). Do not remodel assets.
   for(const child of [...importedRoot.children]){
    if(child===upper||/^leg_[LR]$/.test(child.name)||child.name==='pelvis')continue;
    upper.attach(child);
   }
   view.setFacing=(travel,aim)=>{
    view.group.rotation.y=travel;
    upper.rotation.y=Math.atan2(Math.sin(aim-travel),Math.cos(aim-travel));
   };
  }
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
 const chase=createChaseCamera({scene,camera,halfSize:cfg.halfSize});
 const indicators=createTargetIndicators({scene,camera});
 let alive=true;
 const santa=createMechVisual({santa:true});
 santa.group.name='player';scene.add(santa.group);
 loadBlenderSanta(santa,()=>alive);
 const rivals=cfg.spawns.map((s,i)=>{
  const v=createMechVisual({accent:s.kind==='sentry'?0xe29d39:0xb14c55});
  v.group.name='rival';v.group.userData.id=i;scene.add(v.group);return v;
 });
 const shadowTexture=makeContactShadow();
 const shadowGeometry=new THREE.PlaneGeometry(3.4,2.4);
 const shadowMaterial=new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,side:THREE.DoubleSide});
 const shadows=[santa,...rivals].map(()=>{
  const shadow=new THREE.Mesh(shadowGeometry,shadowMaterial);
  shadow.rotation.x=-Math.PI/2;shadow.position.y=.035;scene.add(shadow);return shadow;
 });
 const effects=createCombatEffects(scene,{lowPower:typeof window!=='undefined'&&
  (matchMedia('(pointer:coarse)').matches||window.innerWidth<680)});
 let time=0,flash=0,shake=0;
  function step(dt,input={}){
  // Input remains screen-relative even when the collision-safe chase camera
  // orbits around the hero. The deterministic simulation accepts world axes.
  camera.updateMatrixWorld(true);
  const forward=new THREE.Vector3();
  camera.getWorldDirection(forward);forward.y=0;
  if(forward.lengthSq()<.00001)forward.set(0,0,-1);
  forward.normalize();
  const ix=Number(input.x)||0,iy=Number(input.y)||0;
  const wx=(-forward.z)*ix+forward.x*iy;
  const wz=forward.x*ix+forward.z*iy;
  const s=sim.step(dt,{...input,x:wx,y:-wz});time+=dt;
  let velocity=Math.hypot(Number(input.x)||0,Number(input.y)||0);
  santa.group.position.set(s.hero.x,0,s.hero.z);
  shadows[0].position.set(s.hero.x,.035,s.hero.z);
  santa.setFacing(s.moveHeading,s.hero.heading);
  for(const e of s.events){
   emit(e.type);
   effects.onEvent(e,s);
   if(e.type==='shot')flash=.095;
   if(e.type==='damage')shake=.20;
  }
  flash=Math.max(0,flash-dt);shake=Math.max(0,shake-dt);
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
  effects.update(dt,s);
  const nearEnemies=s.enemies.filter(e=>e.active&&!e.dead&&
   Math.hypot(e.x-s.hero.x,e.z-s.hero.z)<=12).length;
  chase.update(s.hero,dt,{nearEnemies});
  indicators.update(s);
  // Tiny rotational impact only: moving the camera would break wall clearance.
  if(shake>0)camera.rotation.z+=(rng()-.5)*shake*.008;
  const snow=s.pulseCooldown>0?'SNOW '+Math.ceil(s.pulseCooldown)+'s':'SNOW READY';
  const message=s.status==='won'?'Workshop secured. Santa wins!':s.status==='lost'?'Workshop breached. Try again.':'SPACE / FIRE · SHIFT / DASH · B / SNOW PULSE';
  return {
   score:s.score,status:s.status,progress:s.progress,
   primary:'ROBOTS '+s.kills+'/'+s.total,
   secondary:'ARMOUR '+Math.ceil(s.hero.health)+'% · '+Math.ceil(Math.max(0,cfg.duration-s.elapsed))+'s · '+snow,
   message
  };
 }
 return {step,effectsMetrics:effects.metrics,
  controlMetrics:()=>({targetId:sim.getState().targetId,moveHeading:sim.getState().moveHeading,...indicators.metrics()}),
  cameraMetrics:()=>({...chase.metrics(),hero:sim.getState().hero}),
  dispose(){
  alive=false;chase.dispose();effects.dispose();indicators.dispose();
  shadowTexture.dispose();shadowGeometry.dispose();shadowMaterial.dispose();
 }};
}
