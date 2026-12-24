import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createChaseCamera} from '../arcade/robot-combat/camera.js';
import {buildWorkshop} from '../arcade/robot-combat/workshop.js';
import {santaMechConfig as cfg} from '../arcade/robot-combat/config.js';
import {createGame} from '../arcade/games/santa-mech.js';

const hero={x:0,z:0};
function rig(){
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(55,390/844,.08,120);
 buildWorkshop(scene,cfg);
 return {scene,camera,follow:createChaseCamera({scene,camera,halfSize:cfg.halfSize})};
}
function silhouette(camera,hero){
 camera.updateMatrixWorld(true);
 const head=new THREE.Vector3(hero.x,3.25,hero.z).project(camera);
 const feet=new THREE.Vector3(hero.x,.05,hero.z).project(camera);
 return {height:(feet.y-head.y)/2,feetY:(1-feet.y)/2,headY:(1-head.y)/2};
}

test('P0 Scale RED: open play frames the existing 3D Santa at 32-42% portrait height',()=>{
 const {camera,follow}=rig();
 let result;
 for(let k=0;k<120;k++)result=follow.update(hero,1/60,{nearEnemies:0});
 const shot=silhouette(camera,hero);
 assert.ok(shot.height>=.32&&shot.height<=.42,'open-screen fraction '+shot.height.toFixed(3));
 assert.ok(shot.feetY>=.64&&shot.feetY<=.95,'feet must remain lower third: '+shot.feetY);
 assert.equal(result.insideBounds,true);
 follow.dispose();
});

test('P0 Scale RED: crowd of 3 pulls back smoothly to 20-25% portrait height without changing geometry',()=>{
 const {camera,follow}=rig();
 for(let k=0;k<100;k++)follow.update(hero,1/60,{nearEnemies:0});
 const open=silhouette(camera,hero);
 let soon=follow.update(hero,1/60,{nearEnemies:3});
 const early=silhouette(camera,hero);
 for(let k=0;k<180;k++)soon=follow.update(hero,1/60,{nearEnemies:3});
 const crowded=silhouette(camera,hero);
 assert.ok(crowded.height>=.20&&crowded.height<=.27,'crowded fraction '+crowded.height.toFixed(3));
 assert.ok(crowded.height<open.height-.09,'crowded must show more arena');
 assert.ok(early.height>crowded.height,'pullback must ease, not snap');
 assert.equal(soon.insideBounds,true);
 follow.dispose();
});

test('P0 Scale RED: existing workbench visuals match shrunk collider and stay below Santa knee',()=>{
 const {scene,follow}=rig();
 const benches=scene.children.filter(o=>o.name==='workbench');
 assert.equal(benches.length,cfg.obstacles.length,'one code-sized existing prop per collider');
 for(const [i,b] of benches.entries()){
  const box=new THREE.Box3().setFromObject(b);
  assert.ok(box.max.y<=1.06,'workbench height '+box.max.y.toFixed(3));
  const footprint=2.82*b.scale.x;
  const needed=footprint/Math.SQRT2+.06;
  assert.ok(cfg.obstacles[i].radius>=needed-.01,'workbench collider under-covers visual');
  assert.ok(cfg.obstacles[i].radius<1.5,'collider oversized for shin-height prop');
 }
 follow.dispose();
});

test('P0 Scale RED: Santa and enemy mesh scales are unchanged',()=>{
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,390/844,.08,200);
 const game=createGame({scene,camera,emit(){},rng:()=>.5});
 const santa=scene.getObjectByName('player');
 const enemies=scene.children.filter(o=>o.name==='rival');
 assert.equal(santa.scale.x,1);
 assert.equal(santa.scale.y,1);
 assert.equal(santa.scale.z,1);
 assert.equal(enemies.length,cfg.spawns.length);
 for(const enemy of enemies)assert.deepEqual(enemy.scale.toArray(),[1,1,1]);
 game.dispose();
});
