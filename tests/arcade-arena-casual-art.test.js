import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGame as arena} from '../arcade/games/arena.js';
import {createGame as casual} from '../arcade/games/casual.js';

const idle={x:0,y:0,action:false,boost:false,brake:false};
function make(create,id) {
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(52,1.8,.08,800);
  const game=create({scene,camera,emit(){},rng:()=>.56},{id});
  game.step(0,idle);
  return {scene,camera,game};
}
function named(scene,name) {
  const matches=[];scene.traverse(o=>{if(o.name===name)matches.push(o)});return matches;
}
function metrics(scene) {
  let meshes=0,triangles=0;
  scene.traverse(o=>{if(o.isMesh){meshes++;const g=o.geometry;triangles+=(g.index?.count||g.attributes.position.count)/3}});
  return {meshes,triangles};
}
test('tank combat uses rough mapped ground, sculpted hull/track structure and contact shadows within CPU geometry budget',()=>{
  const {scene,game}=make(arena,'tank-combat');
  const p=scene.getObjectByName('player');
  const ground=scene.getObjectByName('arena-ground');
  assert.ok(ground?.material.map?.isDataTexture);
  assert.ok(ground.material.bumpMap?.isDataTexture);
  for(const name of ['armored-hull','road-track','turret-armor','contact-shadow'])assert.ok(p.getObjectByName(name),name);
  const {meshes,triangles}=metrics(scene);assert.ok(meshes<220);assert.ok(triangles<70000);
  const z=p.position.z;for(let i=0;i<60;i++)game.step(1/60,{...idle,y:1});assert.ok(p.position.z<z);
});
test('tenpin studio has mapped maple lane, lathed pin silhouettes, marble ball, and independent contact shadow',()=>{
  const {scene,game,camera}=make(casual,'bowling');
  const lane=scene.getObjectByName('maple-lane'),ball=scene.getObjectByName('player');
  assert.ok(lane?.material.map?.isDataTexture);
  assert.ok(lane.material.bumpMap?.isDataTexture);
  assert.ok(ball?.material.map?.isDataTexture);
  assert.equal(named(scene,'pin-profile').length,10);
  assert.ok(named(scene,'pin-profile').every(o=>o.geometry.type==='LatheGeometry'));
  const shadow=scene.getObjectByName('bowling-ball-shadow');assert.ok(shadow?.material.map?.isDataTexture);
  game.step(1/60,{...idle,action:true});
  for(let i=0;i<45;i++)game.step(1/60,idle);
  assert.equal(shadow.position.z,ball.position.z);
  assert.ok(Number.isFinite(camera.position.z));
  const {meshes,triangles}=metrics(scene);assert.ok(meshes<210);assert.ok(triangles<55000);
});
