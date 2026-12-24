import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGame} from '../arcade/games/santa-mech.js';
import {createRobotCombat} from '../arcade/robot-combat/simulation.js';
import {santaMechConfig} from '../arcade/robot-combat/config.js';
test('P0 camera: centre spawn and face nearest active enemy',()=>{
 const state=createRobotCombat(santaMechConfig,()=>.5).getState();
 assert.equal(state.hero.x,0);
 assert.equal(state.hero.z,0,'z=13 makes the camera spawn beyond the wall');
 const enemies=state.enemies.filter(e=>e.active);
 const near=enemies.reduce((a,b)=>Math.hypot(a.x,a.z)<Math.hypot(b.x,b.z)?a:b);
 assert.ok(Math.abs(state.hero.heading-Math.atan2(near.x,-near.z))<.025);
});
test('P0 camera: spawn view stays inside arena at portrait viewport',()=>{
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,390/844,.08,100);
 const game=createGame({scene,camera,emit(){},rng:()=>.5});
 game.step(0,{x:0,y:0});
 const bound=santaMechConfig.halfSize-.7;
 assert.ok(Math.abs(camera.position.x)<=bound,'escaped on X');
 assert.ok(Math.abs(camera.position.z)<=bound,'escaped on Z');
 game.dispose();
});

test('P0 camera: spherecast pulls camera before an obstructing wall',async()=>{
 const {createChaseCamera}=await import('../arcade/robot-combat/camera.js');
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,390/844,.08,100);
 const wall=new THREE.Mesh(new THREE.BoxGeometry(12,5,.6),new THREE.MeshStandardMaterial());
 wall.position.set(0,2.3,4);wall.name='test-wall';wall.userData.cameraBlocker=true;scene.add(wall);
 const rig=createChaseCamera({scene,camera,halfSize:22});
 const metric=rig.update({x:0,z:0},0);
 assert.ok(metric.blocker,'spherecast must identify blocking geometry');
 assert.ok(metric.safeDistance<4.5,'camera must pull inside obstruction');
 assert.ok(camera.position.z<4,'no camera through wall');
 assert.ok(metric.insideBounds);
 rig.dispose();
});
test('P0 camera: corners stay within perimeter and short obstruction fades then restores',async()=>{
 const {createChaseCamera}=await import('../arcade/robot-combat/camera.js');
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,390/844,.08,100);
 const wall=new THREE.Mesh(new THREE.BoxGeometry(10,5,.5),new THREE.MeshStandardMaterial({color:'grey'}));
 wall.position.set(0,2,1.6);wall.userData.cameraBlocker=true;scene.add(wall);
 const oldMaterial=wall.material;
 const rig=createChaseCamera({scene,camera,halfSize:22});
 const close=rig.update({x:0,z:0},0);
 assert.ok(close.distance<2.5,'clipped camera must pull in close');
 assert.ok(camera.position.y>=4,'short-range camera should raise');
 assert.ok(close.faded>0,'near occluder should become transparent');
 rig.dispose();
 assert.equal(wall.material,oldMaterial,'materials restore when camera goes away');
 for(const [x,z] of [[20.95,20.95],[-20.95,20.95],[20.95,-20.95],[-20.95,-20.95]]){
  const testScene=new THREE.Scene(),view=new THREE.PerspectiveCamera(55,390/844,.08,100);
  const follow=createChaseCamera({scene:testScene,camera:view,halfSize:22});
  const m=follow.update({x,z},0);
  assert.ok(m.insideBounds,'escaped at corner '+x+','+z);
  follow.dispose();
 }
});

test('P0 spawn movement: centre is not inside a prop collider',()=>{
 const sim=createRobotCombat(santaMechConfig,()=>.5);
 let state=sim.getState();
 assert.equal(state.hero.z,0);
 for(let k=0;k<30;k++)state=sim.step(1/60,{x:0,y:1,action:false,boost:false,brake:false});
 assert.ok(state.hero.z< -1.0,'holding forward must move Santa at least 1 metre from centre, not pin him to z=.58');
});

test('P0 portrait: upper torso stays on screen during full north wall traverse',async()=>{
 const {buildWorkshop}=await import('../arcade/robot-combat/workshop.js');
 const {createChaseCamera}=await import('../arcade/robot-combat/camera.js');
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,390/844,.08,100);
 buildWorkshop(scene,santaMechConfig);
 const rig=createChaseCamera({scene,camera,halfSize:santaMechConfig.halfSize});
 for(const x of [20,12,0,-12,-20]){
  const m=rig.update({x,z:19.63},0);
  assert.equal(m.upperVisible,true,'upper torso left portrait screen at north-wall x='+x);
 }
 rig.dispose();
});


test('P0 regression: near-wall camera must not become extreme face close-up',async()=>{
 const {buildWorkshop}=await import('../arcade/robot-combat/workshop.js');
 const {createChaseCamera}=await import('../arcade/robot-combat/camera.js');
 const points=[
  [0,0],[0,20.4],[20.4,20.4],[-20.4,20.4],
  [20.4,-20.4],[-20.4,-20.4],[19.5,15.5],[-19.5,-15.5],
  [20.4,0],[-20.4,0],[0,-20.4]
 ];
 for(const [x,z] of points){
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,390/844,.08,100);
  buildWorkshop(scene,santaMechConfig);
  const rig=createChaseCamera({scene,camera,halfSize:santaMechConfig.halfSize});
  let metrics;
  for(let i=0;i<36;i++)metrics=rig.update({x,z},1/60);
  const torso=new THREE.Vector3(x,2.05,z).project(camera);
  const head=new THREE.Vector3(x,3.05,z).project(camera);
  assert.ok(metrics.insideBounds,'camera escaped at '+x+','+z);
  assert.ok(metrics.distance>=3.5,'extreme camera closeup at '+x+','+z+' distance='+metrics.distance);
  assert.ok(head.y>-0.92&&head.y<.92,'head out of portrait at '+x+','+z+' screenY='+head.y);
  assert.ok(torso.y>-0.88&&torso.y<.88,'upper torso out of portrait at '+x+','+z);
  rig.dispose();
 }
});
