import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import {mkdirSync,writeFileSync,copyFileSync} from 'node:fs';
mkdirSync('qa-output',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--no-sandbox']});
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,recordVideo:{dir:'qa-output',size:{width:390,height:844}}});
const page=await ctx.newPage(),video=page.video(),errors=[],samples=[];
page.on('pageerror',e=>errors.push('pageerror '+e.message));
page.on('console',m=>{if(m.type()==='error')errors.push('console '+m.text())});
const route=[[0,-20.4],[20.4,-20.4],[20.4,20.4],[-20.4,20.4],[-20.4,-20.4],[0,-20.4],[20.4,-20.4],[20.4,20.4],[-20.4,20.4],[-20.4,-20.4]];
const corners=[[20.4,20.4],[-20.4,20.4],[20.4,-20.4],[-20.4,-20.4]],minCorner=[Infinity,Infinity,Infinity,Infinity];
const held=new Set(),report={};
let goal=0,restarts=0,hiddenMax=0,outside=0,unseen=0,maxSim=0;
async function setKeys(keys){
 for(const k of [...held])if(!keys.includes(k)){await page.keyboard.up(k);held.delete(k)}
 for(const k of keys)if(!held.has(k)){await page.keyboard.down(k);held.add(k)}
}
let start=Date.now();
try{
 const res=await page.goto('http://127.0.0.1:5173/arcade/play.html?game=santa-mech&qa',{waitUntil:'domcontentloaded',timeout:40000});
 assert.equal(res.status(),200);
 await page.waitForFunction(()=>document.body.dataset.phase==='ready',{timeout:30000});
 await page.locator('#start').click();
 await page.waitForFunction(()=>document.body.dataset.phase==='playing',{timeout:20000});
 start=Date.now();
 while(Date.now()-start<60000){
  let m=await page.evaluate(()=>window.arcadeDiagnostics);
  if(m?.phase!=='playing'){
   if(m?.phase==='won'||m?.phase==='lost'||m?.phase==='paused'){
    restarts++;await setKeys([]);await page.locator('#start').click();
   }else{errors.push('Unexpected game phase '+String(m?.phase));break}
  }
  m=await page.evaluate(()=>window.arcadeDiagnostics);
  if(!m?.camera?.hero){errors.push('Camera telemetry absent');break}
  const cm=m.camera,h=cm.hero;
  if(goal<route.length-1&&Math.hypot(route[goal][0]-h.x,route[goal][1]-h.z)<1.45)goal++;
  const dx=route[goal][0]-h.x,dz=route[goal][1]-h.z;
  const move=Math.abs(dz)>.8?(dz<0?'KeyW':'KeyS'):Math.abs(dx)>.8?(dx>0?'KeyD':'KeyA'):null;
  await setKeys([move,h.health<45?'Space':null].filter(Boolean));
  outside+=cm.insideBounds?0:1;
  unseen+=cm.upperVisible?0:1;
  hiddenMax=Math.max(hiddenMax,cm.maxHiddenStreak);
  maxSim=Math.max(maxSim,m.elapsed||0);
  for(let i=0;i<4;i++)minCorner[i]=Math.min(minCorner[i],Math.hypot(h.x-corners[i][0],h.z-corners[i][1]));
  samples.push({wallSeconds:(Date.now()-start)/1000,gameSeconds:m.elapsed,position:[h.x,h.z],visible:cm.upperVisible,hiddenStreak:cm.hiddenStreak,inside:cm.insideBounds,goal,phase:m.phase});
  await page.waitForTimeout(135);
 }
 await setKeys([]);
 await page.screenshot({path:'qa-output/p0-camera-last-frame.png'});
}catch(e){errors.push('Recording error '+String(e))}
finally{
 await setKeys([]).catch(()=>{});
 await page.close().catch(()=>{});
 await ctx.close().catch(()=>{});
 const p=await video.path().catch(()=>null);
 if(p)copyFileSync(p,'qa-output/p0-camera-portrait.webm');
 await browser.close().catch(()=>{});
}
const realSeconds=(Date.now()-start)/1000;
Object.assign(report,{realSeconds,maxGameplaySeconds:maxSim,restarts,waypointIndex:goal,
 cornerDistances:minCorner.map(x=>+x.toFixed(2)),sampleCount:samples.length,
 outOfBoundsSamples:outside,upperBodyHiddenSamples:unseen,maxHiddenStreakSeconds:hiddenMax,
 viewport:'390x844 Chromium portrait emulated phone',physicalPhone:false,
 errors:errors.slice(0,15)});
report.checks={
 'recorded >= 60s':realSeconds>=59.5,
 'visited four corners':minCorner.every(x=>x<=1.5),
 'camera never escaped arena':outside===0,
 'upper body hidden <=0.2s':hiddenMax<=.2,
 '60s uninterrupted gameplay':restarts===0&&maxSim>=59.5,
 'no browser errors':errors.length===0
};
report.result=Object.values(report.checks).every(Boolean)?'PASS':'FAIL';
writeFileSync('qa-output/p0-camera-metrics.json',JSON.stringify(report,null,2));
writeFileSync('qa-output/p0-camera-path.json',JSON.stringify(samples));
console.log('SANTA_P0_CAMERA_REPORT '+JSON.stringify(report));
if(report.result!=='PASS')process.exitCode=1;
