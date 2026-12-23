import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGame as marine} from '../arcade/games/marine.js';
import {createGame as casual} from '../arcade/games/casual.js';
const neutral={x:0,y:0,action:false,boost:false,brake:false};
const fixture=(factory,id)=>{
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(55,1,.1,300);
  let seed=17; const rng=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const events=[];
  const game=factory({scene,camera,rng,emit:e=>events.push(e)},{id});
  return {game,scene,camera,events,step:(input=neutral,dt=1/60)=>game.step(dt,{...neutral,...input})};
};
const drive=(f,seconds,input={})=>{let state;for(let i=0;i<seconds*60;i++){state=f.step(input);if(state.status!=='playing')break;}return state};
for(const [factory,ids] of [[marine,['jet-ski','speedboat','submarine','surfing']],[casual,['air-hockey','bowling','endless-runner']]]) for(const id of ids){
  test(id+' has a rendered player, responds to input and produces a finite session',()=>{
    const f=fixture(factory,id);
    const a=f.step({},0);
    assert.equal(a.status,'playing');assert.equal(a.progress,0);assert.ok(f.scene.getObjectByName('player'));
    const p=f.scene.getObjectByName('player'), start=p.position.x;
    drive(f,.7,{x:1,y:1});
    assert.ok(p.position.x>start,id+' should respond to right steering');
    let end;for(let i=0;i<130*60;i++){end=f.step({y:1,action:(i%80===0),boost:true});if(end.status!=='playing')break;}
    assert.ok(['won','lost'].includes(end.status),id+' must reach an outcome');
    assert.ok(end.progress>=0&&end.progress<=1);
    const replay=fixture(factory,id).step({},0);
    assert.equal(replay.score,0);assert.equal(replay.status,'playing');assert.equal(replay.progress,0);
  });
}
test('speedboat boost increases progress; brake slows',()=>{
  const a=fixture(marine,'speedboat'), b=fixture(marine,'speedboat'), c=fixture(marine,'speedboat');
  assert.ok(drive(a,3,{y:1,boost:true}).progress>drive(b,3,{y:1}).progress);
  assert.ok(drive(c,3,{y:1,brake:true}).progress<drive(fixture(marine,'speedboat'),3,{y:1}).progress);
});
test('submarine dive/rise changes vertical position',()=>{
 const f=fixture(marine,'submarine'); f.step({},0);const p=f.scene.getObjectByName('player');const a=p.position.y;
 drive(f,.8,{y:1});assert.ok(p.position.y<a);drive(f,1.6,{y:-1});assert.ok(p.position.y>a);
});
test('surfing trick action adds stock score on wave',()=>{
 const f=fixture(marine,'surfing');let s;
 for(let i=0;i<540;i++){s=f.step({action:true,y:1});if(s.score>0)break;}
 assert.ok(s.score>0);
});
test('bowling rolls on action and advances frames',()=>{
 const f=fixture(casual,'bowling');let s=f.step({},0);
 f.step({action:true});
 s=drive(f,8,{});
 assert.ok(s.progress>0);assert.ok(f.events.length>0);
});
test('runner jump raises player and race progress advances',()=>{
 const f=fixture(casual,'endless-runner');const p=f.scene.getObjectByName('player');f.step({},0);const a=p.position.y;
 f.step({action:true});drive(f,.15,{y:1});assert.ok(p.position.y>a);
 assert.ok(f.step().progress>0);
});
test('speedboat is a timed sprint, unlike the leisurely buoy slalom',()=>{
 const boat=fixture(marine,'speedboat'), ski=fixture(marine,'jet-ski');
 const first=boat.step({},0);assert.match(first.secondary,/sec/);
 const a=drive(boat,40,{});
 assert.equal(a.status,'lost');assert.match(a.message,/time/i);
 const b=drive(ski,36,{brake:true});assert.equal(b.status,'playing');
});
test('air hockey permits a skillful input-only victory',()=>{
 const f=fixture(casual,'air-hockey');const p=f.scene.getObjectByName('player'),puck=f.scene.getObjectByName('puck'),opp=f.scene.getObjectByName('opponent');
 const limit=(n)=>Math.max(-1,Math.min(1,n));let state;
 for(let i=0;i<65*60+10;i++){
  const goal=opp.position.x>=0?-1.55:1.55, slope=(goal-puck.position.x)/Math.max(8,puck.position.z+10);
  const tx=puck.position.x-slope*.95,tz=Math.max(1.25,Math.min(9,puck.position.z+.65));
  state=f.step({x:limit((tx-p.position.x)*3),y:limit((p.position.z-tz)*3),action:i%15===0});
  if(state.status!=='playing')break;
 }
 assert.equal(state.status,'won');assert.ok(state.score>0);
});
for(const id of ['jet-ski','speedboat','submarine','surfing'])test(id+' route is beatable by steering toward visible objectives',()=>{
 const f=fixture(marine,id),p=f.scene.getObjectByName('player');const limit=n=>Math.max(-1,Math.min(1,n));let s;
 for(let i=0;i<90*60;i++){
  const target=f.scene.children.filter(o=>o.isGroup&&o!==p&&o.visible&&o.position.z<=.8&&o.children.some(c=>c.geometry?.type==='TorusGeometry')).sort((a,b)=>b.position.z-a.position.z)[0];
  const x=target?limit((target.position.x-p.position.x)*1.5):0;
  const y=id==='submarine'&&target?limit((p.position.y-target.position.y)*1.5):1;
  s=f.step({x,y,action:true,boost:true});
  if(s.status!=='playing')break;
 }
 assert.equal(s.status,'won');assert.ok(s.score>0);assert.equal(s.progress,1);
});
test('bowling straight, powered shots can clear the round',()=>{
 const f=fixture(casual,'bowling');let s;
 for(let i=0;i<110*60;i++){s=f.step({y:1,action:i%160===0});if(s.status!=='playing')break}
 assert.equal(s.status,'won');assert.ok(s.score>=26);
});
test('runner route can be completed by steering around visible barriers',()=>{
 const f=fixture(casual,'endless-runner');const p=f.scene.getObjectByName('player');let s;
 for(let i=0;i<5000;i++){
  const b=f.scene.children.filter(o=>o.isGroup&&o!==p&&o.visible&&o.position.z<1&&o.children[0]?.geometry?.parameters?.width===2.6).sort((a,b)=>b.position.z-a.position.z)[0];
  const target=b&&Math.abs(p.position.x-b.position.x)<2?(b.position.x===0?-4.6:0):p.position.x;
  const x=Math.max(-1,Math.min(1,(target-p.position.x)*2));
  s=f.step({x,y:1,action:b&&b.position.z<-4&&b.position.z>-5});
  if(s.status!=='playing')break;
 }
 assert.equal(s.status,'won');assert.equal(s.progress,1);
});
