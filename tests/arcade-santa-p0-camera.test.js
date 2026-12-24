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
