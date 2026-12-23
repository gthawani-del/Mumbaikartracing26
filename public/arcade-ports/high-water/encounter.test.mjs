import test from 'node:test';
import assert from 'node:assert/strict';
import {newEncounter,advance,turn} from './encounter.mjs';
for(const fourth of [false,true])test(fourth?'fourth click brings it back':'waiting lets it pass',()=>{
 const s=newEncounter(),echoes=[];const tick=dt=>advance(s,dt,()=>echoes.push(s.time));
 turn(s);turn(s);tick(.31);turn(s);tick(.79);turn(s);
 assert.deepEqual(s.reply.map((x,i)=>Math.round((x-s.reply[0])*100)),[0,31,110]);
 while(s.phase==='listen')tick(.01);
 assert.equal(echoes.length,3);assert.equal(s.phase,'choice');
 if(fourth)turn(s);
 for(let i=0;i<900;i++)tick(.01);
 assert.equal(s.phase,fourth?'found':'safe');turn(s);assert.equal(s.phase,'turn');assert.equal(s.taps.length,0);
});
