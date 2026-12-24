import * as THREE from 'three';

// Gameplay-only overlay. It is not part of combat physics or character assets.
export function createTargetIndicators({scene,camera}){
 const ringGeometry=new THREE.RingGeometry(.66,.83,32);
 const ringMaterial=new THREE.MeshBasicMaterial({
  color:0xb3efff,transparent:true,opacity:.86,depthWrite:false,side:THREE.DoubleSide
 });
 const ring=new THREE.Mesh(ringGeometry,ringMaterial);
 ring.name='santa-target-ring';ring.rotation.x=-Math.PI/2;ring.position.y=.09;
 ring.visible=false;scene.add(ring);
 let count=0,targetId=null;
 const world=typeof document!=='undefined'?document.getElementById('world'):null;
 const overlay=world?document.createElement('div'):null;
 const arrows=[];
 if(overlay){
  overlay.className='santa-enemy-guides';
  overlay.style.cssText='position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2';
  for(let i=0;i<8;i++){
   const arrow=document.createElement('div');
   arrow.className='santa-enemy-arrow';
   arrow.textContent='▲';
   arrow.style.cssText='position:absolute;display:none;color:#f1c7a6;font:bold 24px system-ui;line-height:1;text-shadow:0 2px 8px #000;pointer-events:none';
   overlay.append(arrow);arrows.push(arrow);
  }
  world.append(overlay);
 }
 const coords=new THREE.Vector3();
 function update(state){
  targetId=state.targetId??null;
  const target=state.enemies.find(e=>e.id===targetId&&e.active&&!e.dead);
  ring.visible=Boolean(target);
  if(target)ring.position.set(target.x,.09,target.z);
  count=0;
  if(!overlay)return;
  const w=overlay.clientWidth,h=overlay.clientHeight;
  if(w<20||h<20)return;
  camera.updateMatrixWorld(true);
  for(const enemy of state.enemies){
   if(!enemy.active||enemy.dead||enemy.id===targetId||count>=arrows.length)continue;
   coords.set(enemy.x,1.7,enemy.z).project(camera);
   if(coords.z>=-1&&coords.z<=1&&Math.abs(coords.x)<.82&&Math.abs(coords.y)<.78)continue;
   let x=coords.x,y=coords.y;
   if(coords.z>1){x=-x;y=-y}
   const magnitude=Math.max(Math.abs(x)/.82,Math.abs(y)/.78,.001);
   x=Math.max(-.82,Math.min(.82,x/magnitude));
   y=Math.max(-.78,Math.min(.78,y/magnitude));
   const px=Math.max(23,Math.min(w-23,(x+1)*w/2));
   const py=Math.max(115,Math.min(h-115,(1-y)*h/2));
   const arrow=arrows[count++];
   arrow.style.display='block';arrow.style.left=px+'px';arrow.style.top=py+'px';
   arrow.style.transform='translate(-50%,-50%) rotate('+(Math.atan2(x,y)*180/Math.PI)+'deg)';
  }
  for(let i=count;i<arrows.length;i++)arrows[i].style.display='none';
 }
 function metrics(){return {indicatorCount:count,ringVisible:ring.visible,arrowCapacity:arrows.length}}
 function dispose(){scene.remove(ring);ringGeometry.dispose();ringMaterial.dispose();overlay?.remove()}
 return {update,metrics,dispose};
}
