import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGame as aerial} from '../arcade/games/aerial.js';
import {createGame as arena} from '../arcade/games/arena.js';
const idle={x:0,y:0,action:false,boost:false,brake:false};
const types=[[aerial,'fighter-jet'],[aerial,'space-shooter'],[aerial,'drone-race'],[aerial,'helicopter-rescue'],[arena,'tank-combat'],[arena,'robot-combat'],[arena,'demolition-derby'],[arena,'hovercraft-combat']];
function make(create,id){
 let seed=231; const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(65,1.66,.1,500);
 const game=create({scene,camera,emit(){},rng(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}},{id});
 return {scene,camera,game};
}
for(const [create,id] of types){
 test(id+' initialization and bounded HUD on sustained input',()=>{
   const {scene,camera,game}=make(create,id);
   const first=game.step(0,idle);
   assert.equal(first.status,'playing');
   assert.ok(scene.children.length>=4);
   let hud=first;
   for(let i=0;i<360;i++){
     hud=game.step(1/60,{...idle,x:i<180?0.5:-.5,y:.25,action:true,boost:i%180<60});
     assert.ok(Number.isFinite(hud.score));
     assert.ok(hud.progress>=0&&hud.progress<=1);
     assert.ok(['playing','won','lost'].includes(hud.status));
     assert.ok(Number.isFinite(camera.position.x+camera.position.y+camera.position.z));
   }
   assert.notEqual(hud.secondary,first.secondary,'active session advances');
   game.dispose?.();
 });
 test(id+' terminates and resets to playing',()=>{
   const {game}=make(create,id);
   let h=game.step(0,idle);
   for(let i=0;i<60*200&&h.status==='playing';i++) h=game.step(1/60,idle);
   assert.notEqual(h.status,'playing','finite session');
   assert.equal(make(create,id).game.step(0,idle).status,'playing');
 });
}
test('aerial and arena layouts have distinct geometry',()=>{
 const signatures=types.map(([c,id])=>{const {scene}=make(c,id);let meshes=0,verts=0;scene.traverse(o=>{if(o.isMesh){meshes++;verts+=o.geometry.attributes.position.count}});return meshes+':'+verts});
 assert.equal(new Set(signatures).size,8);
});
const ctl=(x=0,y=0,action=false,boost=false,brake=false)=>({x,y,action,boost,brake});
const unit=v=>Math.max(-1,Math.min(1,v));
function named(scene,name){const found=[];scene.traverse(o=>{if(o.name===name&&o.visible)found.push(o)});return found}
for(const id of ['fighter-jet','space-shooter']){
 test(id+' awards a hit when firing into the first advancing target',()=>{
  const {game}=make(aerial,id);let h;
  for(let i=0;i<180;i++)h=game.step(1/60,ctl(0,0,true));
  assert.ok(h.score>=100,'player shot intercepts first center target');
 });
}
test('drone pilot can complete the actual gate course',()=>{
 const {game,scene}=make(aerial,'drone-race');let h=game.step(0,idle);
 const p=scene.getObjectByName('player');assert.ok(p);
 for(let k=0;k<60*65&&h.status==='playing';k++){
  const g=named(scene,'gate').sort((a,b)=>b.position.z-a.position.z)[0];if(!g)break;
  h=game.step(1/60,ctl(unit((g.position.x-p.position.x)*.35),unit((g.position.y-p.position.y)*.55),false,false,true));
 }
 assert.equal(h.status,'won');assert.ok(h.score>=700);
});
test('helicopter pilot can hoist all rescue boats',()=>{
 const {game,scene}=make(aerial,'helicopter-rescue');let h=game.step(0,idle);
 const p=scene.getObjectByName('player');assert.ok(p);
 for(let k=0;k<60*120&&h.status==='playing';k++){
  const g=named(scene,'rescue-zone').sort((a,b)=>a.position.distanceTo(p.position)-b.position.distanceTo(p.position))[0];if(!g)break;
  const x=g.position.x-p.position.x,z=g.position.z-p.position.z,near=Math.hypot(x,z)<2.0;
  h=game.step(1/60,near?ctl(0,0,true,false,true):ctl(unit(x*.22),unit(-z*.22)));
 }
 assert.equal(h.status,'won');assert.equal(h.score,1000);
});
for(const id of ['tank-combat','robot-combat','demolition-derby','hovercraft-combat']){
 test(id+' rewards a player-initiated attack or ram',()=>{
  const {game,scene}=make(arena,id);let h=game.step(0,idle);
  const p=scene.getObjectByName('player');assert.ok(p); 
  for(let k=0;k<60*25&&h.status==='playing'&&h.score===0;k++){
   const rival=named(scene,'rival').sort((a,b)=>a.position.distanceTo(p.position)-b.position.distanceTo(p.position))[0];if(!rival)break;
   const x=rival.position.x-p.position.x,z=rival.position.z-p.position.z,d=Math.hypot(x,z);
   const desired=Math.atan2(x,-z),turn=((desired+p.rotation.y+Math.PI*3)%(2*Math.PI))-Math.PI;
   const melee=id==='robot-combat'||id==='demolition-derby';
   h=game.step(1/60,ctl(unit(turn*2.2),Math.abs(turn)<.8&&(melee||d>11)?1:0,true,melee,false));
  }
  assert.ok(h.score>0,'player input damages a rival');
 });
}
