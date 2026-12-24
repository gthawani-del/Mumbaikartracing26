import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createRobotCombat} from '../arcade/robot-combat/simulation.js';
import {santaMechConfig} from '../arcade/robot-combat/config.js';
import {createGame} from '../arcade/games/santa-mech.js';
const idle={x:0,y:0,action:false,boost:false,brake:false};
const simple={
 duration:10,halfSize:20,player:{x:0,z:4,health:100,speed:5,radius:.8},
 enemies:{scout:{health:55,speed:0,radius:.8,preferredDistance:0,ranged:false}},
 obstacles:[],spawns:[{kind:'scout',x:0,z:-1,at:0}]
};
test('robot combat starts finite, responds to motion, and respects arena boundary',()=>{
 const s=createRobotCombat(santaMechConfig,()=>.5);
 assert.equal(s.step(0,idle).enemies.filter(x=>x.active).length,2);
 for(let i=0;i<400;i++)s.step(1/60,{...idle,x:1,y:-1});
 const state=s.getState();
 assert.ok(state.hero.x<=santaMechConfig.halfSize);
 assert.ok(state.hero.z<=santaMechConfig.halfSize);
 assert.ok(Number.isFinite(state.score));
 assert.ok(state.elapsed>6);
});
test('player-fired projectiles can win a deterministic complete combat round',()=>{
 const s=createRobotCombat(simple,()=>.5);let state=s.step(0,idle);
 for(let i=0;i<60*5&&state.status==='playing';i++)state=s.step(1/60,{...idle,action:true});
 assert.equal(state.status,'won');assert.equal(state.kills,1);
 assert.ok(state.score>=150);assert.equal(state.progress,1);
 assert.equal(s.step(1,idle).status,'won','terminal outcome is frozen');
});
test('snow pulse freezes nearby enemies and has a cooldown',()=>{
 const s=createRobotCombat({...simple,spawns:[{kind:'scout',x:1,z:2,at:0}]},()=>.5);
 const state=s.step(1/60,{...idle,brake:true});
 assert.ok(state.pulseCooldown>7);
 assert.ok(state.enemies[0].frozen>2);
 assert.ok(state.enemies[0].hp<55);
});
test('the same combat core supports a non-Santa robot configuration',()=>{
 const alternate={...simple,player:{...simple.player,health:50},duration:.2};
 const s=createRobotCombat(alternate,()=>.5);
 for(let i=0;i<60;i++)s.step(1/60,idle);
 assert.equal(s.getState().status,'lost');
 assert.equal(s.getState().hero.health,50);
});
test('Santa renderer follows arcade contract without a browser or paid assets',()=>{
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,1.5,.1,100);
 const game=createGame({scene,camera,emit(){},rng:()=>.5});
 const start=game.step(0,idle);
 assert.equal(start.status,'playing');assert.ok(scene.getObjectByName('player'));
 assert.equal(scene.children.filter(o=>o.name==='rival').length,6);
 const next=game.step(1/60,{...idle,y:1,action:true});
 assert.ok(next.secondary.includes('ARMOUR'));
 assert.ok(camera.position.length()>1);
 assert.ok(next.progress>=0&&next.progress<=1);
 game.dispose();
});

test('Santa effects: real events trigger bounded reusable visual pools',()=>{
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,1.5,.1,200);
 const game=createGame({scene,camera,emit(){},rng:()=>.5});
 const start=game.effectsMetrics();
 assert.equal(start.tracers,0);
 assert.equal(start.flash,false);
 let state;
 for(let k=0;k<12;k++)state=game.step(1/60,{...idle,action:true});
 const effect=game.effectsMetrics();
 assert.ok(effect.tracers>=0&&effect.tracers<=42);
 assert.ok(effect.activeSparks>0,'muzzle sparks must be spawned by firing');
 assert.ok(effect.activeSparks<=160,'sparks remain capped');
 assert.equal(state.status,'playing');
 game.step(1/60,{...idle,brake:true});
 const snow=game.effectsMetrics();
 assert.ok(snow.snowRings>0,'snow weapon creates a visible expanding ring');
 assert.ok(snow.activeIce>0,'snow weapon emits ice crystals');
 assert.ok(snow.activeIce<=190);
 game.dispose();
 assert.equal(scene.getObjectByName('combat-vfx-particles'),undefined);
 assert.equal(scene.getObjectByName('combat-vfx-tracers'),undefined);
});

test('Workshop overhead machinery never intersects the third-person camera height',()=>{
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,1.6,.1,200);
 createGame({scene,camera,emit(){},rng:()=>.5});
 const beams=[];
 scene.traverse(o=>{if(o.name==='workshop-overhead')beams.push(o)});
 assert.ok(beams.length>=8);
 assert.ok(beams.every(o=>o.position.y>8),'all overhead beams must clear the 5.5m chase camera');
});
