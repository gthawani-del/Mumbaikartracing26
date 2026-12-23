import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGame} from '../arcade/games/racing.js';
const idle = {x:0,y:0,action:false,boost:false,brake:false};
function make(id) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60,1,.1,600), events=[];
  let n=17;
  const game=createGame({scene,camera,emit:e=>events.push(e),rng:()=>((n=Math.imul(n,1664525)+1013904223>>>0)/2**32)},{id});
  return {scene,camera,game,events};
}
function advance(game, seconds, input) {
  let state;
  for (let k=0;k<seconds*60;k++) state=game.step(1/60,{...idle,...input});
  return state;
}
for (const id of ['neon-bike','formula']) {
  test(id+' starts stationary, accepts steering and throttle, completes a real race and freezes terminal outcome',()=>{
    const {game,scene,camera}=make(id);
    const start=game.step(0,idle);
    assert.equal(start.status,'playing'); assert.equal(start.progress,0);
    assert.ok(scene.children.length>10);
    assert.equal(advance(game,1,idle).progress,0);
    const moved=advance(game,3,{x:.5,y:1,boost:true});
    assert.ok(moved.progress>0); assert.equal(moved.status,'playing');
    assert.notEqual(camera.position.length(),0);
    const end=advance(game,60,{y:1,boost:true,action:true});
    assert.ok(['won','lost'].includes(end.status)); assert.ok(end.progress>.95);
    assert.equal(game.step(1,idle).status,end.status);
    assert.equal(game.step(0,idle).progress,end.progress);
  });
}
test('formula brake measurably reduces progress and shows racing-specific status',()=>{
  const a=make('formula').game,b=make('formula').game;
  advance(a,4,{y:1}); advance(b,4,{y:1});
  const brake=advance(a,2,{y:1,brake:true});
  const throttle=advance(b,2,{y:1});
  assert.ok(brake.progress<throttle.progress); assert.match(brake.secondary,/P\d/);
});
test('neon bike action visibly launches a pulse and consumes energy',()=>{
  const {game,events}=make('neon-bike');
  game.step(0,idle);
  const start=advance(game,1,{y:1});
  const fired=game.step(1/60,{...idle,y:1,action:true});
  assert.ok(events.includes('action')); assert.match(fired.secondary,/ENERGY/i);
  assert.notEqual(fired.secondary,start.secondary);
});
test('right input moves player right on the actual camera projection',()=>{
 const a=make('formula'), b=make('formula');
 advance(a.game,1,{y:1}); advance(b.game,1,{y:1,x:1});
 function playerScreenX({scene,camera}){
   camera.updateMatrixWorld(true);
   const player=scene.children.find(o=>o.isGroup);
   return player.position.clone().project(camera).x;
 }
 assert.ok(playerScreenX(b)>playerScreenX(a),'positive x should move the vehicle right on screen');
});
