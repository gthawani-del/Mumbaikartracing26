import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGame as race} from '../arcade/games/racing.js';
import {createGame as air} from '../arcade/games/aerial.js';
const idle={x:0,y:0,action:false,boost:false,brake:false};
function make(create,id) {
  let seed=17;
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(60,1.66,.1,600);
  const game=create({scene,camera,rng:()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32),emit(){}},{id});
  game.step(0,idle);return {scene,camera,game};
}
function surfaces(root) {
  const result=[];root.traverse(o=>{if(o.isMesh)result.push(o)});return result;
}
for (const id of ['formula','neon-bike']) {
  test(id+' has textured circuit, curved vehicle body and usable PBR finishes',()=>{
    const {scene}=make(race,id);
    const track=scene.getObjectByName('circuit-surface');
    assert.ok(track?.material.map?.isDataTexture);
    assert.ok(track.geometry.getAttribute('uv').count>500);
    const player=scene.getObjectByName('player');
    assert.ok(player);
    const parts=surfaces(player);
    assert.ok(parts.some(o=>o.geometry.getAttribute('position').count>=350));
    assert.ok(parts.some(o=>o.material.isMeshStandardMaterial&&o.material.roughness<.33&&o.material.metalness>.3));
    assert.ok(parts.length<=30,'keep vehicle draw calls CPU-friendly');
  });
}
test('fighter scene uses a swept, smooth PBR aircraft and textured uneven terrain',()=>{
 const {scene}=make(air,'fighter-jet');
 const craft=scene.getObjectByName('player');
 const parts=surfaces(craft);
 assert.ok(parts.some(o=>o.geometry.attributes.position.count>350));
 assert.ok(parts.some(o=>o.material.isMeshStandardMaterial&&o.material.roughness<.3&&o.material.metalness>.5));
 const terrain=scene.getObjectByName('flight-terrain');
 assert.ok(terrain?.material.map?.isDataTexture);
 const p=terrain.geometry.getAttribute('position');
 let lo=Infinity,hi=-Infinity;for(let i=0;i<p.count;i++){lo=Math.min(lo,p.getY(i));hi=Math.max(hi,p.getY(i))}
 assert.ok(hi-lo>.1,'terrain is non-planar');
 assert.ok(parts.length<=14,'aircraft reused across eleven rivals, so keep draw calls bounded');
});
