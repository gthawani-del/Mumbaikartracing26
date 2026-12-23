import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGame} from '../arcade/games/marine.js';

function fixture(id){
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(52,1,.08,800);
 let n=17;const rng=()=>((n=(1664525*n+1013904223)>>>0)/4294967296);
 const game=createGame({scene,camera,rng},{id});
 game.step(0,{});
 return {scene,camera,game};
}
test('surface ocean has a Fresnel reflection model and a time-dependent analytical wake',()=>{
 for(const id of ['speedboat','jet-ski','surfing']){
  const {scene,game}=fixture(id),water=scene.getObjectByName('procedural-ocean');
  assert.ok(water?.material.isShaderMaterial);
  assert.match(water.material.fragmentShader,/fresnel/i);
  assert.ok(water.material.uniforms.uCraft);
  assert.ok(water.material.uniforms.uWake);
  game.step(.1,{x:1,y:1});
  assert.ok(water.material.uniforms.t.value>0);
  assert.ok(water.material.uniforms.uCraft.value.x>0);
  assert.ok(water.material.uniforms.uWake.value>0);
 }
});
test('speedboat has independent shaped hull, finish, helm and deck fixtures',()=>{
 const {scene}=fixture('speedboat');
 const craft=scene.getObjectByName('player');
 const hull=craft.getObjectByName('marine-v-hull');
 assert.ok(hull?.geometry.isBufferGeometry);
 assert.ok(hull.geometry.attributes.normal);
 assert.ok(hull.geometry.attributes.position.count>=60);
 assert.ok(craft.getObjectByName('marine-windscreen'));
 assert.ok(craft.getObjectByName('marine-helm'));
 assert.ok(craft.getObjectByName('marine-swim-platform'));
 assert.ok(craft.getObjectByName('marine-deck'));
 assert.ok(craft.children.some(x=>x.material?.isMeshPhysicalMaterial));
});
test('visual additions do not increase gameplay drawables beyond a practical cap',()=>{
 for(const id of ['speedboat','jet-ski','surfing','submarine']){
  const {scene}=fixture(id);
  let meshes=0,triangles=0;
  scene.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});
  assert.ok(meshes<240,`${id}: ${meshes} meshes`);
  assert.ok(triangles<160000,`${id}: ${triangles} triangles`);
 }
});
