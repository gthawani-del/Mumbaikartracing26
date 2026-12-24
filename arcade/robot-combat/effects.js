import * as THREE from 'three';

// Reusable CPU-light, allocation-capped robot combat effects.
// All VFX are presentation-only; damage, collision and timing stay in simulation.js.
const COLOR={sparks:new THREE.Color(0xffa54e),ice:new THREE.Color(0xb8efff),smoke:new THREE.Color(0x82939e)};
const axisY=new THREE.Vector3(0,1,0);
const axisZ=new THREE.Vector3(0,0,1);
const dummy=new THREE.Object3D();
const between=(rng,a,b)=>a+(b-a)*rng();

function makeParticlePool(scene,{max,size,color,opacity=1,gravity=0,drag=0,additive=false}){
 const positions=new Float32Array(max*3),colors=new Float32Array(max*3);
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
 geometry.setAttribute('color',new THREE.BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage));
 geometry.setDrawRange(0,0);
 const material=new THREE.PointsMaterial({
  size,sizeAttenuation:true,vertexColors:true,transparent:true,opacity,
  depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending
 });
 const points=new THREE.Points(geometry,material);
 points.frustumCulled=false;points.name='combat-vfx-particles';scene.add(points);
 const active=[];
 return {
  spawn(x,y,z,vx,vy,vz,life=.5){
   if(active.length>=max)return false;
   active.push({x,y,z,vx,vy,vz,life,maxLife:life});return true;
  },
  update(dt){
   let out=0;
   for(let i=0;i<active.length;i++){
    const p=active[i];p.life-=dt;if(p.life<=0)continue;
    const dragFactor=Math.max(0,1-drag*dt);
    p.vx*=dragFactor;p.vz*=dragFactor;
    p.vy=(p.vy+gravity*dt)*dragFactor;
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    active[out]=p;
    const fade=Math.min(1,p.life/Math.max(.001,p.maxLife));
    const idx=out*3;
    positions[idx]=p.x;positions[idx+1]=p.y;positions[idx+2]=p.z;
    colors[idx]=color.r*fade;colors[idx+1]=color.g*fade;colors[idx+2]=color.b*fade;
    out++;
   }
   active.length=out;geometry.setDrawRange(0,out);
   geometry.attributes.position.needsUpdate=true;
   geometry.attributes.color.needsUpdate=true;
  },
  count:()=>active.length,
  dispose(){scene.remove(points);geometry.dispose();material.dispose();active.length=0}
 };
}
function makeRingPool(scene,color,max=6){
 const geom=new THREE.RingGeometry(.96,1.04,44);
 const pool=Array.from({length:max},()=>{
  const mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});
  const mesh=new THREE.Mesh(geom,mat);
  mesh.rotation.x=-Math.PI/2;mesh.visible=false;mesh.name='combat-vfx-shockwave';
  scene.add(mesh);return {mesh,age:0,life:0,maxRadius:1};
 });
 return {
  emit(x,z,{life=.6,radius=4.5}={}){
   const p=pool.find(p=>p.life<=0)||pool.reduce((a,b)=>a.life<b.life?a:b);
   p.age=0;p.life=life;p.maxRadius=radius;
   p.mesh.visible=true;p.mesh.position.set(x,.10,z);p.mesh.scale.setScalar(.35);
  },
  update(dt){for(const p of pool){
   if(p.life<=0)continue;
   p.age+=dt;
   const t=Math.min(1,p.age/p.life);
   p.mesh.scale.setScalar(.35+(p.maxRadius-.35)*t);
   p.mesh.material.opacity=(1-t)*.75;
   if(t>=1){p.mesh.visible=false;p.life=0}
  }},
  count:()=>pool.filter(p=>p.life>0).length,
  dispose(){for(const p of pool){scene.remove(p.mesh);p.mesh.material.dispose()}geom.dispose()}
 };
}
export function createCombatEffects(scene,{rng=Math.random,lowPower=false}={}){
 const spark=makeParticlePool(scene,{max:lowPower?64:160,size:.23,color:COLOR.sparks,gravity:-6,drag:1.2,additive:true});
 const frost=makeParticlePool(scene,{max:lowPower?85:190,size:.21,color:COLOR.ice,gravity:-.15,drag:.24,additive:true});
 const steam=makeParticlePool(scene,{max:lowPower?24:50,size:.52,color:COLOR.smoke,opacity:.20,drag:.25});
 const shock=makeRingPool(scene,0xffa24d,5);
 const snowRing=makeRingPool(scene,0x9feeff,3);
 const flashMat=new THREE.MeshBasicMaterial({color:0xffd0a0,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
 const flashGeom=new THREE.ConeGeometry(.25,.85,7);
 const muzzle=new THREE.Mesh(flashGeom,flashMat);muzzle.name='combat-vfx-muzzle';muzzle.visible=false;scene.add(muzzle);
 const flashLight=new THREE.PointLight(0xff9b52,0,4,2);scene.add(flashLight);
 const tracerGeom=new THREE.SphereGeometry(1,7,4);
 const tracerMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.90,blending:THREE.AdditiveBlending,depthWrite:false});
 const tracer=new THREE.InstancedMesh(tracerGeom,tracerMat,lowPower?18:42);
 tracer.name='combat-vfx-tracers';tracer.instanceMatrix.setUsage(THREE.DynamicDrawUsage);tracer.count=0;tracer.frustumCulled=false;scene.add(tracer);
 const frostRingGeom=new THREE.RingGeometry(.82,.95,28);
 const frostRingMat=new THREE.MeshBasicMaterial({color:0x9bdfff,transparent:true,opacity:.60,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
 const iceMarkers=new THREE.InstancedMesh(frostRingGeom,frostRingMat,16);
 iceMarkers.name='combat-vfx-frozen-enemies';iceMarkers.count=0;iceMarkers.frustumCulled=false;scene.add(iceMarkers);
 let muzzleTimer=0,heading=0,ambientTimer=0,disposed=false;
 const amber=new THREE.Color(0xffb54e),enemyRed=new THREE.Color(0xff4945);
 const direction=new THREE.Vector3(),rotation=new THREE.Quaternion();
 const ambience=[[-18,-15],[18,-15],[-18,15],[18,15]];
 function blast(x,z,num=16,power=1){
  for(let i=0;i<num;i++){
   const a=between(rng,0,Math.PI*2),v=between(rng,1.8,5.8)*power;
   spark.spawn(x,between(rng,.8,2.3),z,Math.cos(a)*v,between(rng,1.8,4.8),Math.sin(a)*v,between(rng,.22,.60));
  }
 }
 function snow(x,z,num=36){
  for(let i=0;i<num;i++){
   const a=between(rng,0,Math.PI*2),v=between(rng,1.8,9);
   frost.spawn(x,between(rng,.6,2.0),z,Math.cos(a)*v,between(rng,1.0,4.5),Math.sin(a)*v,between(rng,.38,1.05));
  }
 }
 function onEvent(event,state){
  if(disposed)return;
  const {x=0,z=0,type}=event;
  if(type==='shot'){
   muzzleTimer=.11;
   heading=state.hero.heading;
   blast(x+Math.sin(heading)*1.45,z-Math.cos(heading)*1.45,3,.28);
  }else if(type==='enemy-shot'){blast(x,z,3,.3)}
  else if(type==='hit')blast(x,z,7,.6);
  else if(type==='destroy'){blast(x,z,26,1.1);shock.emit(x,z,{life:.45,radius:3.2})}
  else if(type==='damage'){blast(x,z,8,.6)}
  else if(type==='dash'){blast(x,z,9,.55)}
  else if(type==='snow'){snowRing.emit(x,z,{life:.78,radius:5.5});snow(x,z)}
  else if(type==='spawn'){shock.emit(x,z,{life:.65,radius:1.8})}
  else if(type==='won'){snow(x,z,45)}
 }
 function update(dt,state){
  if(disposed)return;
  dt=Math.max(0,Math.min(.05,Number(dt)||0));
  spark.update(dt);frost.update(dt);
  // Sparse industrial vent steam, no fullscreen fog shader or expensive postprocessing.
  ambientTimer+=dt;
  if(ambientTimer>.28){
   ambientTimer-=.28;
   const spot=ambience[Math.floor(rng()*ambience.length)%ambience.length];
   steam.spawn(spot[0]+between(rng,-.4,.4),1.4,spot[1]+between(rng,-.4,.4),
     between(rng,-.2,.2),between(rng,.25,.8),between(rng,-.2,.2),between(rng,1.7,2.6));
  }
  steam.update(dt);shock.update(dt);snowRing.update(dt);
  muzzleTimer=Math.max(0,muzzleTimer-dt);
  muzzle.visible=muzzleTimer>0;
  flashLight.intensity=muzzle.visible?(lowPower?0:6*muzzleTimer/.11):0;
  if(muzzle.visible){
   heading=state.hero.heading;
   const dirX=Math.sin(heading),dirZ=-Math.cos(heading),rightX=Math.cos(heading),rightZ=Math.sin(heading);
   const x=state.hero.x+dirX*1.25+rightX*.80,z=state.hero.z+dirZ*1.25+rightZ*.80;
   muzzle.position.set(x,1.55,z);
   direction.set(dirX,0,dirZ);
   rotation.setFromUnitVectors(axisY,direction);
   muzzle.quaternion.copy(rotation);
   muzzle.scale.setScalar(.65+muzzleTimer/.11*.75);
   flashMat.opacity=muzzleTimer/.11*.86;
   flashLight.position.copy(muzzle.position);
  }
  let n=0;
  for(const s of state.shots){
   if(n>=tracer.instanceMatrix.count)break;
   direction.set(s.vx,0,s.vz).normalize();
   rotation.setFromUnitVectors(axisZ,direction);
   dummy.position.set(s.x,s.team==='player'?1.50:1.20,s.z);
   dummy.quaternion.copy(rotation);dummy.scale.set(.09,.09,.45);
   dummy.updateMatrix();tracer.setMatrixAt(n,dummy.matrix);
   tracer.setColorAt(n,s.team==='player'?amber:enemyRed);n++;
  }
  tracer.count=n;tracer.instanceMatrix.needsUpdate=true;
  if(tracer.instanceColor)tracer.instanceColor.needsUpdate=true;
  let frozen=0;
  for(const enemy of state.enemies){
   if(!enemy.active||enemy.dead||enemy.frozen<=0||frozen>=iceMarkers.instanceMatrix.count)continue;
   dummy.position.set(enemy.x,.08,enemy.z);
   dummy.quaternion.setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2);
   dummy.scale.setScalar(1+.10*Math.sin(state.elapsed*11+enemy.id));
   dummy.updateMatrix();iceMarkers.setMatrixAt(frozen++,dummy.matrix);
  }
  iceMarkers.count=frozen;iceMarkers.instanceMatrix.needsUpdate=true;
 }
 function metrics(){return {
  activeSparks:spark.count(),activeIce:frost.count(),activeSteam:steam.count(),
  shockwaves:shock.count(),snowRings:snowRing.count(),tracers:tracer.count,
  frozenMarkers:iceMarkers.count,flash:muzzle.visible,
  particleCapacity:lowPower?64+85+24:160+190+50
 }}
 function dispose(){
  if(disposed)return;
  disposed=true;
  spark.dispose();frost.dispose();steam.dispose();shock.dispose();snowRing.dispose();
  scene.remove(muzzle,flashLight,tracer,iceMarkers);
  flashGeom.dispose();flashMat.dispose();
  tracerGeom.dispose();tracerMat.dispose();
  frostRingGeom.dispose();frostRingMat.dispose();
 }
 return {onEvent,update,metrics,dispose};
}
