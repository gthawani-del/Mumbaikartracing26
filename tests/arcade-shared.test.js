import test from 'node:test';
import assert from 'node:assert/strict';
import { catalog, gameById, gameHref } from '../arcade/catalog.js';
import { createInput, createStepper } from '../arcade/controls.js';
test('catalogue has 20 unique games and five families, each with a playable route',()=>{
  assert.equal(catalog.length,20); assert.equal(new Set(catalog.map(g=>g.id)).size,20);
  assert.equal(new Set(catalog.map(g=>g.family)).size,5);
  for(const g of catalog) assert.equal(gameById(g.id),g);
  assert.equal(gameById('missing'),undefined);
  assert.equal(gameHref(gameById('mumbai-street')),'/marine-drive.html?race=1');
  assert.equal(gameHref(gameById('kart-racing')),'/sea-link-cinematic/');
  assert.equal(gameHref(gameById('downhill-cycling')),'/urban-downhill/');
  assert.equal(gameHref(gameById('neon-bike')),'/arcade/play.html?game=neon-bike');
});
test('keyboard and pointer input combine, release and reset without sticking',()=>{
  const i=createInput(); i.key('ArrowLeft',true); i.key('KeyW',true);
  assert.deepEqual(i.read(),{x:-1,y:1,action:false,boost:false,brake:false});
  i.axis(.6,-.5); i.key('ArrowLeft',false); i.key('KeyW',false);
  i.button('action',true); i.key('ShiftLeft',true);
  assert.deepEqual(i.read(),{x:.6,y:-.5,action:true,boost:true,brake:false});
  i.button('action',false);i.reset();
  assert.deepEqual(i.read(),{x:0,y:0,action:false,boost:false,brake:false});
});
test('gamepad deadzone, keyboard precedence and out-of-range protection',()=>{
  const i=createInput();i.axis(2,-3);assert.equal(i.read().x,1);assert.equal(i.read().y,-1);
  i.reset();assert.equal(i.read({axes:[.03,.04],buttons:[]}).x,0);
  assert.equal(i.read({axes:[.8,-.6],buttons:[]}).y,.6);
  i.key('KeyA',true);assert.equal(i.read({axes:[.8,-.6],buttons:[]}).x,-1);
});
test('fixed simulation is reproducible and capped after tab stall',()=>{
  const t=createStepper(); let steps=0;
  for(let i=0;i<30;i++)t.advance(1/30,()=>steps++);
  assert.equal(steps,60);let caught=0;t.advance(3,()=>caught++);assert.ok(caught<=6);
  t.reset();assert.equal(t.advance(0,()=>{}),0);
});
test('a fast action tap between frames is latched for exactly one simulation step',()=>{
 const i=createInput();i.button('action',true);i.button('action',false);assert.equal(i.read().action,true);i.consume();assert.equal(i.read().action,false);
 i.key('Space',true);i.key('Space',false);assert.equal(i.read().action,true);i.consume();assert.equal(i.read().action,false);
});
test('independent throttle supports simultaneous steering, braking, and release',()=>{
 const i=createInput();i.axis(-.7,0);i.button('throttle',true);
 assert.equal(i.read().x,-.7);assert.equal(i.read().y,1);
 i.button('brake',true);assert.equal(i.read().brake,true);
 i.button('throttle',false);assert.equal(i.read().y,0);
 i.button('throttle',true);i.reset();assert.equal(i.read().y,0);
});
test('adjustable analog response keeps center dead zone and full edge range',async()=>{
 const {shapeStick}=await import('../arcade/controls.js');
 assert.deepEqual(shapeStick(.03,.02,1),[0,0]);assert.deepEqual(shapeStick(1,0,.65),[1,0]);
 assert.ok(shapeStick(.5,0,1.4)[0]>shapeStick(.5,0,.65)[0]);
});
