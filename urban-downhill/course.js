import {createBike,stepBike} from './physics/bike.js';
import {DT} from './physics/constants.js'; export {DT};
import profile from './profile.json' with {type:'json'};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const START=14.8,END=-14.8;
function row(z){let t=clamp(z-profile[0][0],0,profile.length-1.00001),i=Math.floor(t),f=t-i,a=profile[i],b=profile[i+1];return a.map((x,k)=>x+(b[k]-x)*f)}
export function center(z){let a=row(z);return (a[1]+a[2])*.5}
export function h(z){return row(z)[3]}
export function boundaries(z){let a=row(z);return [a[1]+.45,a[2]-.45]}
function lengthTo(z){let len=0;for(let p=START;p>z;){let n=Math.max(z,p-.1);len+=Math.hypot(p-n,center(p)-center(n),h(p)-h(n));p=n}return len}
export const LENGTH=lengthTo(END);
export const terrain={heightAt(x,z){return h(z)},surfaceAt(x,z){let [l,r]=boundaries(z);return {mu:.83,crr:.017,outOfBounds:x<l||x>r||z>START+1||z<END-1.5}}};
export function newRace(){const b=createBike({x:center(START),z:START,heading:Math.atan2(center(START-.3)-center(START),.3)},terrain);return {b,time:0,phase:'ready',checkpoint:0,peak:0,air:0,crashes:0,lastImpact:0,finishTime:null}}
export function tick(r,input){if(r.phase!=='racing')return;stepBike(r.b,{steer:clamp(input.steer||0,-1,1),brake:clamp(input.brake||0,0,1),throttle:!!input.throttle,jump:!!input.jump},terrain,[],DT);r.time+=DT;r.peak=Math.max(r.peak,r.b.v);if(r.b.airborne)r.air+=DT;if(r.b.landingImpact)r.lastImpact=r.b.landingImpact;if(r.b.crashed){r.phase='crashed';r.crashes++;return}while(r.checkpoint<3&&r.b.z<=START-(START-END)*(r.checkpoint+1)/3)r.checkpoint++;if(r.b.z<=END){r.phase='finished';r.finishTime=r.time}}
export function bot(r){let b=r.b,look=clamp(2.5+b.v*.28,2.5,5),z=b.z-look,target=center(z),desired=Math.atan2(target-b.x,look),err=Math.atan2(Math.sin(desired-b.heading),Math.cos(desired-b.heading)),aim=7.9;return {throttle:b.v<aim-.4,brake:b.v>aim+.25?clamp((b.v-aim)*.4,0,.75):0,steer:clamp(err*2.8,-.7,.7),jump:false}}
export function state(r){let b=r.b;return {phase:r.phase,time:r.time,dist:lengthTo(clamp(b.z,END,START)),z:b.z,x:b.x,y:b.y,speed:b.v,peak:r.peak,lean:b.lean,airborne:b.airborne,airTime:r.air,checkpoint:r.checkpoint,impact:r.lastImpact,crashes:r.crashes,reason:b.crashed,finishTime:r.finishTime}}
