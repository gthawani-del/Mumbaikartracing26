import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import {mkdirSync,writeFileSync,copyFileSync} from 'node:fs';

mkdirSync('qa-output',{recursive:true});
const browser=await chromium.launch({headless:true,args:[
 '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
 '--enable-webgl','--no-sandbox'
]});
const context=await browser.newContext({
 viewport:{width:390,height:844},deviceScaleFactor:1,
 isMobile:true,hasTouch:true,
 recordVideo:{dir:'qa-output',size:{width:390,height:844}}
});
const page=await context.newPage(),video=page.video();
const errors=[],samples=[],screenshotAt=[1,15,30,45,58],route=[
 [0,-10],[-9,-9],[-18,-18],[18,-18],[18,18],[-18,18],
 [-18,-18],[0,0],[15,10],[-15,10],[0,-10]
];
page.on('pageerror',e=>errors.push('pageerror: '+e.message));
page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())});
const held=new Set();
async function drive(keys){
 for(const key of [...held])if(!keys.includes(key)){await page.keyboard.up(key);held.delete(key)}
 for(const key of keys)if(!held.has(key)){await page.keyboard.down(key);held.add(key)}
}
let start=Date.now(),goal=0,restarts=0,continuity=0,gameHigh=0,highContinuous=0,nearCameraCount=0;
try{
 const response=await page.goto('http://127.0.0.1:5173/arcade/play.html?game=santa-mech&qa',{
  waitUntil:'domcontentloaded',timeout:40000
 });
 assert.equal(response.status(),200);
 await page.waitForFunction(()=>document.body.dataset.phase==='ready',{timeout:40000});
 await page.locator('#start').click();
 await page.waitForFunction(()=>document.body.dataset.phase==='playing',{timeout:20000});
 start=Date.now();
 while(Date.now()-start<60000){
  let diagnostic=await page.evaluate(()=>window.arcadeDiagnostics);
  if(diagnostic?.phase!=='playing'){
   if(['lost','won','paused'].includes(diagnostic?.phase)){
    restarts++;continuity=0;await drive([]);
    await page.locator('#start').click();
    await page.waitForFunction(()=>document.body.dataset.phase==='playing',{timeout:8000});
   }else{errors.push('Unexpected phase '+String(diagnostic?.phase));break}
  }
  diagnostic=await page.evaluate(()=>window.arcadeDiagnostics);
  const seconds=(Date.now()-start)/1000,cam=diagnostic?.camera;
  if(!cam?.hero){errors.push('Missing camera telemetry');break}
  const player=cam.hero;
  if(goal<route.length-1&&Math.hypot(player.x-route[goal][0],player.z-route[goal][1])<1.4)goal++;
  const dx=route[goal][0]-player.x,dz=route[goal][1]-player.z;
  const key=Math.abs(dz)>.75?(dz<0?'KeyW':'KeyS'):
   Math.abs(dx)>.75?(dx>0?'KeyD':'KeyA'):null;
  const keys=key?[key]:[];
  // Only fire in danger. Preserve the original combat simulation and controls.
  if(player.health<40)keys.push('Space');
  await drive(keys);
  const open=Math.abs(player.x)<13&&Math.abs(player.z)<13&&cam.nearEnemies<3&&cam.distance>4;
  const sample={
   videoSeconds:+seconds.toFixed(2),gameSeconds:diagnostic.elapsed??0,
   open,crowded:cam.nearEnemies>=3,withinBounds:cam.insideBounds,
   upperBodyVisible:cam.upperVisible,hiddenStreak:cam.hiddenStreak,
   fraction:cam.characterFraction,feetY:cam.feetY,headY:cam.headY,
   crowdWeight:cam.crowdWeight,nearEnemies:cam.nearEnemies,
   fov:cam.fov,distance:cam.distance,player:[player.x,player.z],
   phase:diagnostic.phase,goal
  };
  if(cam.distance<2.5)nearCameraCount++;
  samples.push(sample);
  continuity=Math.max(continuity,diagnostic.elapsed||0);
  gameHigh=Math.max(gameHigh,diagnostic.elapsed||0);
  highContinuous=Math.max(highContinuous,continuity);
  for(let i=screenshotAt.length-1;i>=0;i--)if(seconds>=screenshotAt[i]){
   await page.screenshot({path:'qa-output/p0-scale-'+screenshotAt[i]+'s.png'});
   screenshotAt.splice(i,1);
  }
  await page.waitForTimeout(130);
 }
 await drive([]);
 await page.screenshot({path:'qa-output/p0-scale-final.png'});
}catch(e){errors.push('capture: '+String(e))}
finally{
 await drive([]).catch(()=>{});
 await page.close().catch(()=>{});await context.close().catch(()=>{});
 const path=await video.path().catch(()=>null);
 if(path)copyFileSync(path,'qa-output/p0-scale-recording.webm');
 await browser.close().catch(()=>{});
}
const realDuration=(Date.now()-start)/1000;
const openSamples=samples.filter(x=>x.open&&x.fraction>0&&x.videoSeconds>1.5);
const crowdSamples=samples.filter(x=>x.crowdWeight>.85);
const fractional=openSamples.map(x=>x.fraction).sort((a,b)=>a-b);
const feet=openSamples.map(x=>x.feetY).sort((a,b)=>a-b);
const median=values=>values.length?+values[Math.floor(values.length/2)].toFixed(3):null;
const openInRange=openSamples.filter(x=>x.fraction>=.32&&x.fraction<=.42).length;
const crowdInRange=crowdSamples.filter(x=>x.fraction>=.20&&x.fraction<=.27).length;
const checks={
 'portrait 390x844 video >=60s':realDuration>=59.5,
 'open Santa 32-42%':openSamples.length>=10&&openInRange/openSamples.length>=.90,
 'open feet lower third':openSamples.length>=10&&feet.filter(x=>x>=.64&&x<=.95).length/openSamples.length>=.9,
 'crowded 20-25% on actual gameplay':crowdSamples.length>=8&&crowdInRange/crowdSamples.length>=.90,
 'camera stays inside arena':samples.length>100&&samples.every(x=>x.withinBounds),
 'upper body never hidden over 0.2s':samples.length>100&&samples.every(x=>x.hiddenStreak<=.2),
 '60s uninterrupted simulated game time':restarts===0&&highContinuous>=59.5,
 'no browser errors':errors.length===0
};
const report={result:Object.values(checks).every(Boolean)?'PASS':'FAIL',checks,
 viewport:'390x844 mobile emulation via Chromium SwiftShader',
 physicalPhone:false,
 realDuration:+realDuration.toFixed(2),
 highContinuousGameSeconds:+highContinuous.toFixed(2),
 restarts,waypointIndex:goal,observations:samples.length,
 openSamples:openSamples.length,openFractionMedian:median(fractional),
 openFractionInTargetPct:openSamples.length?Math.round(openInRange/openSamples.length*100):null,
 openFeetMedian:median(feet),
 crowdedObservations:crowdSamples.length,
 crowdedFractionTargetPct:crowdSamples.length?Math.round(crowdInRange/crowdSamples.length*100):null,
 nearCameraCount,errors:errors.slice(0,20),
 note:'This is a real browser recording, not a physical phone performance test. Open and crowd checks are measured with camera projections, not object-detection proof.'
};
writeFileSync('qa-output/p0-scale-results.json',JSON.stringify(report,null,2));
writeFileSync('qa-output/p0-scale-telemetry.json',JSON.stringify(samples));
console.log('SANTA_P0_SCALE_REPORT '+JSON.stringify(report));
if(report.result==='FAIL')process.exitCode=1;
