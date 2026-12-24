import * as THREE from 'three';

// Static-world spherecast chase camera. Collision markers live on existing
// workshop meshes, not on new art or physics-only invisible walls.
const margin=.82;
// Only camera distance/FOV changes. Santa and every enemy mesh stay 1:1.
const closeOffset=new THREE.Vector3(2.3,3.15,6.55);
const crowdOffset=new THREE.Vector3(3.3,4.25,10.4);
const worldOffset=new THREE.Vector3();
const radius=.42,hitBuffer=.30;
const origin=new THREE.Vector3(),desired=new THREE.Vector3(),direction=new THREE.Vector3();
const result=new THREE.Vector3(),raised=new THREE.Vector3();
const unit=new THREE.Vector3(1,1,1);
export function createChaseCamera({scene,camera,halfSize}){
 scene.updateMatrixWorld(true);
 const blockers=[];
 scene.traverse(o=>{
  if(!o.isMesh||!o.userData.cameraBlocker)return;
  blockers.push({mesh:o,box:new THREE.Box3().setFromObject(o).expandByScalar(radius)});
 });
 const fading=new Map();
 const edge=halfSize-margin;
 let distance=null,hidden=0,maxHidden=0,lastHit=null,lastSafe=0,lastClear=true,orbitAngle=null;
 let crowdWeight=0,nearbyCount=0,lastCharacterFraction=0,lastFeetY=0,lastHeadY=0;
 const ray=new THREE.Ray();
 function hitBetween(start,end,spread=radius){
  const delta=new THREE.Vector3().subVectors(end,start);
  const maxLength=delta.length();
  if(maxLength<.001)return null;
  const d=delta.multiplyScalar(1/maxLength);
  ray.set(start,d);
  let closest=null;
  for(const o of blockers){
   if(!o.mesh.visible||o.box.containsPoint(start))continue;
   // AABB spherecast through a Minkowski expansion. Actual visual geometry
   // stays untouched; the conservative radius prevents near-plane clipping.
   const box=spread===radius?o.box:o.box.clone().expandByScalar(spread-radius);
   if(!ray.intersectBox(box,result))continue;
   const t=result.distanceTo(start);
   if(t>=.001&&t<=maxLength&&(closest===null||t<closest.distance))
    closest={mesh:o.mesh,distance:t};
  }
  return closest;
 }
 function restoreFade(){
  for(const [mesh,source] of fading){
   const current=mesh.material;
   mesh.material=source;
   if(Array.isArray(current))current.forEach(m=>m?.dispose?.());
   else current?.dispose?.();
  }
  fading.clear();
 }
 function fadeBlocker(mesh){
  if(!mesh||fading.has(mesh))return;
  const original=mesh.material;
  const fadeMat=m=>{
   const copy=m.clone();
   copy.transparent=true;copy.opacity=.13;copy.depthWrite=false;
   return copy;
  };
  mesh.material=Array.isArray(original)?original.map(fadeMat):fadeMat(original);
  fading.set(mesh,original);
 }
 function update(hero,dt=1/60,{nearEnemies=0}={}){
  const seconds=Math.max(0,Math.min(1/15,Number.isFinite(dt)?dt:0));
  nearbyCount=Math.max(0,Number(nearEnemies)||0);
  const targetCrowd=nearbyCount>=3?1:0;
  crowdWeight+=(targetCrowd-crowdWeight)*(seconds===0?1:1-Math.exp(-2.6*seconds));
  worldOffset.copy(closeOffset).lerp(crowdOffset,crowdWeight);
  camera.fov=THREE.MathUtils.lerp(54,61,crowdWeight);
  camera.updateProjectionMatrix();
  origin.set(hero.x,1.65,hero.z);
  const preferredAngle=Math.atan2(worldOffset.x,worldOffset.z);
  const horizontal=Math.hypot(worldOffset.x,worldOffset.z);
  const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  // Follow the user-approved spherecast. The camera cannot solve a corner by
  // clamping its original endpoint: that collapses horizontal separation and
  // pushes Santa's face through the portrait camera.
  const sample=(angle)=>{
   const offsetX=Math.sin(angle)*horizontal,offsetZ=Math.cos(angle)*horizontal;
   const full=origin.clone().add(new THREE.Vector3(offsetX,worldOffset.y,offsetZ));
   let t=1;
   for(const [o,v] of [['x',offsetX],['z',offsetZ]]){
    if(v>.0001&&full[o]>edge)t=Math.min(t,(edge-origin[o])/v);
    if(v<-.0001&&full[o]<-edge)t=Math.min(t,(-edge-origin[o])/v);
   }
   t=THREE.MathUtils.clamp(t,0,1);
   const to=origin.clone().lerp(full,t);
   const len=to.distanceTo(origin);
   const blocker=hitBetween(origin,to);
   const safeDistance=blocker?Math.max(.85,Math.min(len,blocker.distance-hitBuffer)):len;
   return {angle,to,blocker,safeDistance,length:len};
  };
  const base=sample(preferredAngle);
  let selected=base;
  // Only orbit when the usual view is genuinely cramped near the perimeter.
  // Keep the original fixed over-shoulder choice in open play and in the
  // explicit close-obstruction test (fast pull-in + fade).
  const nearPerimeter=Math.abs(hero.x)>halfSize-8||Math.abs(hero.z)>halfSize-8;
  if(nearPerimeter&&base.safeDistance<7.5){
   let bestScore=base.safeDistance;
   for(let i=0;i<24;i++){
    const angle=preferredAngle+(i+1)*Math.PI/12;
    const option=sample(angle);
    const angleCost=Math.abs(angleDelta(angle,preferredAngle));
    const changeCost=orbitAngle===null?0:Math.abs(angleDelta(angle,orbitAngle));
    const score=option.safeDistance-angleCost*.58-changeCost*.14;
    if(score>bestScore+.08){bestScore=score;selected=option}
   }
  }
  orbitAngle=selected.angle;
  desired.copy(selected.to);
  direction.subVectors(desired,origin);
  const requested=Math.max(.001,direction.length());
  direction.multiplyScalar(1/requested);
  const hit=selected.blocker;
  const safe=selected.safeDistance;
  if(distance===null||seconds===0)distance=safe;
  else if(safe<distance)distance=safe; // fast in: keep every frame safe
  else {
   // Slow out unless an emergency orbit released a dangerous face closeup.
   const rate=distance<3.5&&safe>5.5?18:3.2;
   distance+=(safe-distance)*(1-Math.exp(-rate*seconds));
  }
  distance=Math.min(distance,safe);
  camera.position.copy(origin).addScaledVector(direction,distance);
  camera.position.x=THREE.MathUtils.clamp(camera.position.x,-edge,edge);
  camera.position.z=THREE.MathUtils.clamp(camera.position.z,-edge,edge);
  restoreFade();
  if(distance<2.5){
   // Requirement: raise and fade blockers when a genuinely tight approach
   // cannot be avoided by the camera orbit.
   raised.copy(camera.position);
   raised.y=Math.max(raised.y,origin.y+2.35);
   camera.position.copy(raised);
   fadeBlocker(hit?.mesh);
  }
  // Static props already enclosing Santa must be faded instead of treated
  // as an infinitely-close obstacle (their existing geometry is unchanged).
  for(const o of blockers)if(o.box.containsPoint(origin))fadeBlocker(o.mesh);
  // The aiming point must follow boom compression: the old fixed 4.3 m
  // look-ahead pushed Santa out of the portrait viewport beside the north wall.
  // In compressed wall/corner views, centre the upper torso; restore
  // forward space only as the camera clears 6.5 m behind the character.
  const lookAhead=Math.abs(angleDelta(selected.angle,preferredAngle))>.25?0:THREE.MathUtils.clamp(distance-6.5,0,4.3);
  camera.lookAt(hero.x,2.05,hero.z-lookAhead);
  camera.updateMatrixWorld(true);
  const upper=new THREE.Vector3(hero.x,2.1,hero.z);
  const head=new THREE.Vector3(hero.x,3.05,hero.z);
  const shoulders=new THREE.Vector3(hero.x,1.65,hero.z);
  const projected=upper.clone().project(camera);
  const headProjected=head.clone().project(camera),shoulderProjected=shoulders.clone().project(camera);
  const inScreen=[projected,headProjected,shoulderProjected].every(p=>
   Math.abs(p.x)<.93&&Math.abs(p.y)<.93&&p.z>-1&&p.z<1);
  const torsoHeight=Math.abs(headProjected.y-shoulderProjected.y);
  const los=hitBetween(camera.position,upper,0);
  const blocked=Boolean(los&&los.distance<camera.position.distanceTo(upper)-.04&&!fading.has(los.mesh));
  if(blocked)fadeBlocker(los.mesh);
  // A single torso point was incorrectly reported visible when a 2m-wide
  // close-up filled the whole phone. Check the projected upper-body bounds.
  const visible=inScreen&&torsoHeight<1.55;
  // Nominal character height is sampled for framing; do not modify meshes.
  const footScreen=new THREE.Vector3(hero.x,.05,hero.z).project(camera);
  const crownScreen=new THREE.Vector3(hero.x,3.25,hero.z).project(camera);
  lastCharacterFraction=(crownScreen.y-footScreen.y)/2;
  lastFeetY=(1-footScreen.y)/2;
  lastHeadY=(1-crownScreen.y)/2;
  hidden=visible?0:hidden+seconds;maxHidden=Math.max(maxHidden,hidden);
  lastHit=hit?.mesh?.name??null;
  lastSafe=safe;
  lastClear=visible;
  return metrics();
 }
 function metrics(){
  return {distance:distance??0,insideBounds:Math.abs(camera.position.x)<=edge+.001&&Math.abs(camera.position.z)<=edge+.001,
   upperVisible:lastClear,hiddenStreak:hidden,maxHiddenStreak:maxHidden,blocker:lastHit,
   spherecastRadius:radius,safeDistance:lastSafe,blockers:blockers.length,faded:fading.size,
   characterFraction:lastCharacterFraction,feetY:lastFeetY,headY:lastHeadY,
   fov:camera.fov,nearEnemies:nearbyCount,crowdWeight,
   position:{x:camera.position.x,y:camera.position.y,z:camera.position.z}};
 }
 function dispose(){restoreFade()}
 return {update,metrics,dispose};
}
