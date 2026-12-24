import * as THREE from 'three';

// Static-world spherecast chase camera. Collision markers live on existing
// workshop meshes, not on new art or physics-only invisible walls.
const margin=.82;
const worldOffset=new THREE.Vector3(3.2,3.9,9.7);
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
 let distance=null,hidden=0,maxHidden=0,lastHit=null,lastSafe=0,lastClear=true;
 const ray=new THREE.Ray();
 function hitBetween(start,end,spread=radius){
  const delta=new THREE.Vector3().subVectors(end,start);
  const maxLength=delta.length();
  if(maxLength<.001)return null;
  const d=delta.multiplyScalar(1/maxLength);
  ray.set(start,d);
  let closest=null;
  for(const o of blockers){
   if(!o.mesh.visible)continue;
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
 function update(hero,dt=1/60){
  const seconds=Math.max(0,Math.min(1/15,Number.isFinite(dt)?dt:0));
  origin.set(hero.x,1.65,hero.z);
  desired.copy(origin).add(worldOffset);
  desired.x=THREE.MathUtils.clamp(desired.x,-edge,edge);
  desired.z=THREE.MathUtils.clamp(desired.z,-edge,edge);
  direction.subVectors(desired,origin);
  const requested=direction.length();
  direction.multiplyScalar(1/Math.max(.001,requested));
  const hit=hitBetween(origin,desired);
  const safe=hit?Math.max(.85,Math.min(requested,hit.distance-hitBuffer)):requested;
  if(distance===null||seconds===0)distance=safe;
  else if(safe<distance)distance=safe; // collision is immediate, never clips
  else distance+= (safe-distance)*(1-Math.exp(-3.2*seconds)); // slow out
  distance=Math.min(distance,safe);
  camera.position.copy(origin).addScaledVector(direction,distance);
  camera.position.x=THREE.MathUtils.clamp(camera.position.x,-edge,edge);
  camera.position.z=THREE.MathUtils.clamp(camera.position.z,-edge,edge);
  if(distance<2.5){
   // Over-shoulder closeup and a partial blocker fade avoid blind camera.
   raised.copy(camera.position);
   raised.y=Math.max(raised.y,origin.y+2.35);
   camera.position.copy(raised);
   restoreFade();
   fadeBlocker(hit?.mesh);
  }else restoreFade();
  // The aiming point must follow boom compression: the old fixed 4.3 m
  // look-ahead pushed Santa out of the portrait viewport beside the north wall.
  // In compressed wall/corner views, centre the upper torso; restore
  // forward space only as the camera clears 6.5 m behind the character.
  const lookAhead=THREE.MathUtils.clamp(distance-6.5,0,4.3);
  camera.lookAt(hero.x,2.05,hero.z-lookAhead);
  camera.updateMatrixWorld(true);
  const upper=new THREE.Vector3(hero.x,2.1,hero.z);
  const projected=upper.clone().project(camera);
  const inScreen=Math.abs(projected.x)<.98&&Math.abs(projected.y)<.98&&projected.z>-1&&projected.z<1;
  const los=hitBetween(camera.position,upper,0);
  // Collision check excludes enemy and character geometry. We only care
  // about static workshop geometry obstructing Santa's chest/upper body.
  const blocked=Boolean(los&&los.distance<camera.position.distanceTo(upper)-.04&&!fading.has(los.mesh));
  const visible=inScreen&&!blocked;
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
   position:{x:camera.position.x,y:camera.position.y,z:camera.position.z}};
 }
 function dispose(){restoreFade()}
 return {update,metrics,dispose};
}
