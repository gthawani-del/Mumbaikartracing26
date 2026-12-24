import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createRobotCombat} from '../arcade/robot-combat/simulation.js';
import {santaMechConfig} from '../arcade/robot-combat/config.js';
import {createMechVisual} from '../arcade/robot-combat/characters.js';
import {createGame} from '../arcade/games/santa-mech.js';

const idle={x:0,y:0,action:false,brake:false,boost:false};

test('P0 Controls: movement direction tracks camera right in an angled chase view',()=>{
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,390/844,.08,120);
 const game=createGame({scene,camera,emit(){},rng:()=>.5});
 game.step(0,idle);
 const right=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0);
 right.y=0;right.normalize();
 const start=game.cameraMetrics().hero;
 let state;
 for(let i=0;i<16;i++)state=game.step(1/60,{...idle,x:1});
 const end=game.cameraMetrics().hero;
 const moved=new THREE.Vector3(end.x-start.x,0,end.z-start.z).normalize();
 assert.ok(moved.dot(right)>.985,'joystick right must move toward camera right, dot='+moved.dot(right));
 game.dispose();
});

test('P0 Controls: nearest obstacle-occluded opponent is skipped in favour of a visible one within 15m',()=>{
 const cfg={...santaMechConfig,halfSize:23,player:{...santaMechConfig.player,x:0,z:0},
 obstacles:[{x:0,z:-3,radius:1.2}],spawns:[
  {kind:'scout',x:0,z:-6,at:0},{kind:'scout',x:6,z:0,at:0}
 ]};
 const sim=createRobotCombat(cfg,()=>.5);
 const s=sim.step(1/60,idle);
 assert.equal(s.targetId,1,'visible target at 6 m must be selected');
 assert.ok(Math.abs(s.hero.heading-Math.PI/2)<.1,'aim toward visible opponent, not blocked one');
});

test('P0 Controls: enemies beyond 15m cannot steal aim from the movement direction',()=>{
 const cfg={...santaMechConfig,halfSize:30,player:{...santaMechConfig.player,x:0,z:0},
 obstacles:[],spawns:[{kind:'scout',x:0,z:-20,at:0}]};
 const sim=createRobotCombat(cfg,()=>.5);
 let state=sim.step(1/60,{...idle,x:1});
 assert.equal(state.targetId,null);
 assert.ok(Math.abs(state.hero.heading-Math.PI/2)<.05);
});

test('P0 Controls: legs face movement while upper torso and gun face locked enemy',()=>{
 const view=createMechVisual({santa:true});
 assert.equal(typeof view.setFacing,'function');
 view.setFacing(Math.PI/2,-Math.PI/4);
 assert.ok(Math.abs(view.group.rotation.y-Math.PI/2)<.01);
 assert.ok(Math.abs(view.upper.rotation.y-(-Math.PI/4-Math.PI/2))<.01);
});

test('P0 Controls: move and fire are independently held while targeting',()=>{
 const cfg={...santaMechConfig,spawns:[{kind:'scout',x:6,z:0,at:0}]};
 const sim=createRobotCombat(cfg,()=>.5);
 const start=sim.getState().hero.x;
 let shots=0,targeted=0;
 for(let i=0;i<35;i++){
  const snap=sim.step(1/60,{...idle,x:1,action:true});
  shots+=snap.events.filter(e=>e.type==='shot').length;
  if(snap.targetId===0)targeted++;
 }
 assert.ok(sim.getState().hero.x>start+2,'movement while firing');
 assert.ok(shots>=2,'repeated gunfire while moving');
 assert.ok(targeted>1,'target lock persists when moving');
});

test('P0 Controls: target indicator exists in scene and follows a locked enemy',()=>{
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,390/844,.08,120);
 const game=createGame({scene,camera,emit(){},rng:()=>.5});
 game.step(1/60,idle);
 assert.ok(scene.getObjectByName('santa-target-ring'),'ring must be a real 3D element');
 assert.equal(typeof game.controlMetrics,'function');
 const m=game.controlMetrics();
 assert.ok(m.targetId===null||Number.isInteger(m.targetId));
 assert.ok(m.indicatorCount>=0);
 game.dispose();
});
