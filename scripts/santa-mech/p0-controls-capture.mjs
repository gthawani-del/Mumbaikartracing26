import {chromium} from 'playwright';
import {strict as assert} from 'node:assert/strict';
import {mkdirSync,writeFileSync,copyFileSync} from 'node:fs';

mkdirSync('qa-output',{recursive:true});
const browser=await chromium.launch({headless:true,args:[
 '--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader','--no-sandbox'
]});
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,
 recordVideo:{dir:'qa-output',size:{width:390,height:844}}});
const page=await ctx.newPage(),video=page.video(),samples=[],errors=[],checks={};
page.on('pageerror',e=>errors.push('page: '+e.message));
page.on('console',e=>{if(e.type()==='error')errors.push('console: '+e.text())});
let started=Date.now(),restarts=0,maxSim=0,multiTouch={};
const held=new Set(),screenshotSeconds=[1,10,25,40,58];
async function keyset(keys){
 for(const old of [...held])if(!keys.includes(old)){await page.keyboard.up(old);held.delete(old)}
 for(const k of keys)if(!held.has(k)){await page.keyboard.down(k);held.add(k)}
}
let cdp=null;
try{
 const response=await page.goto('http://127.0.0.1:5173/arcade/play.html?game=santa-mech&qa',{timeout:40000,waitUntil:'domcontentloaded'});
 assert.equal(response.status(),200);
 await page.waitForFunction(()=>document.body.dataset.phase==='ready',{timeout:45000});
 await page.locator('#start').click();
 await page.waitForFunction(()=>document.body.dataset.phase==='playing',{timeout:20000});
 started=Date.now();
 cdp=await ctx.newCDPSession(page);
 // Genuine CDP simultaneous two-touch press, both fingers held at once.
 const locations=await page.evaluate(()=>{
  const rect=s=>{const r=document.querySelector(s)?.getBoundingClientRect();
   if(!r)throw Error('Missing '+s);
   return {x:r.x+r.width/2,y:r.y+r.height/2,width:r.width,height:r.height}};
  return {pad:rect('#thumbpad'),fire:rect('[data-control="action"]')};
 });
 const p=locations.pad,fire=locations.fire;
 const tp=[{x:p.x+Math.min(25,p.width*.21),y:p.y-Math.min(25,p.height*.21),id:1},
           {x:fire.x,y:fire.y,id:2}];
 const heroStart=await page.evaluate(()=>window.arcadeDiagnostics?.camera?.hero);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:tp});
 await page.waitForTimeout(900);
 const raw=await page.evaluate(()=>window.arcadeDiagnostics);
 multiTouch={
  axes:[raw?.input?.x,raw?.input?.y],heldAction:raw?.input?.action,
  heroMoved:heroStart&&raw?.camera?.hero?Math.hypot(raw.camera.hero.x-heroStart.x,raw.camera.hero.z-heroStart.z):0,
  targetId:raw?.controls?.targetId??null,ring:raw?.controls?.ringVisible??false
 };
 checks['two touches held simultaneously']=Boolean(raw?.input?.action&&Math.hypot(raw?.input?.x||0,raw?.input?.y||0)>.2);
 checks['actual movement while holding fire']=(multiTouch.heroMoved||0)>.06;
 await page.screenshot({path:'qa-output/p0-controls-two-fingers.png'});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await page.waitForTimeout(250);
 // Continue with a real recording, using held controls to traverse and fight.
 const directions=['KeyW','KeyA','KeyS','KeyD','KeyW','KeyD','KeyS','KeyA','KeyW'];
 while(Date.now()-started<60000){
  let d=await page.evaluate(()=>window.arcadeDiagnostics);
  if(!d){errors.push('Missing QA diagnostics');break}
  if(d.phase!=='playing'){
   if(['won','lost','paused'].includes(d.phase)){
    restarts++;await keyset([]);
    await page.locator('#start').click();
    await page.waitForFunction(()=>document.body.dataset.phase==='playing',{timeout:12000});
    d=await page.evaluate(()=>window.arcadeDiagnostics);
   }else{errors.push('Unexpected game phase '+d.phase);break}
  }
  const wallSeconds=(Date.now()-started)/1000,idx=Math.min(directions.length-1,Math.floor(wallSeconds/7));
  const keys=[directions[idx],...(idx%3===2?[]:['Space'])];
  await keyset(keys);
  if(d.camera?.hero){
   samples.push({wallSeconds:+wallSeconds.toFixed(2),simulationSeconds:d.elapsed,
    cameraInBounds:d.camera.insideBounds,upperBodyVisible:d.camera.upperVisible,
    hiddenStreak:d.camera.hiddenStreak,
    hero:d.camera.hero,target:d.controls?.targetId??null,
    ring:!!d.controls?.ringVisible,offscreenArrows:d.controls?.indicatorCount??0,
    input:d.input,score:d.score});
  }
  maxSim=Math.max(maxSim,d.elapsed||0);
  for(let i=screenshotSeconds.length-1;i>=0;i--)if(wallSeconds>=screenshotSeconds[i]){
    await page.screenshot({path:'qa-output/p0-controls-'+screenshotSeconds[i]+'s.png'});
    screenshotSeconds.splice(i,1);
  }
  await page.waitForTimeout(150);
 }
 await keyset([]);
 await page.screenshot({path:'qa-output/p0-controls-final.png'});
}catch(e){errors.push('capture: '+String(e))}
finally{
 await keyset([]).catch(()=>{});
 if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}).catch(()=>{});
 await page.close().catch(()=>{});
 await ctx.close().catch(()=>{});
 const path=await video.path().catch(()=>null);
 if(path)copyFileSync(path,'qa-output/p0-controls-portrait.webm');
 await browser.close().catch(()=>{});
}
const realSeconds=(Date.now()-started)/1000;
const locked=samples.filter(s=>Number.isInteger(s.target)).length;
const rings=samples.filter(s=>s.ring).length;
const offscreen=samples.filter(s=>s.offscreenArrows>0).length;
checks['portrait recording 60 seconds']=realSeconds>=59.5;
checks['visible target ring during enemy lock']=locked>0&&rings>0;
checks['offscreen arrows actually appeared']=offscreen>0;
checks['camera always in arena']=samples.length>50&&samples.every(s=>s.cameraInBounds);
checks['upper body never hidden >0.2s']=samples.length>50&&samples.every(s=>s.hiddenStreak<=.2);
checks['60 uninterrupted simulated gameplay seconds']=restarts===0&&maxSim>=59.5;
checks['browser console clean']=errors.length===0;
const report={
 checks,result:Object.values(checks).every(Boolean)?'PASS':'FAIL',
 viewport:'390x844 portrait Chromium mobile viewport, SwiftShader CPU',
 realSeconds:+realSeconds.toFixed(2),maxContinuousSimulationSeconds:+maxSim.toFixed(2),
 restarts,samples:samples.length,targetLockedSamples:locked,ringSamples:rings,offscreenArrowSamples:offscreen,
 multiTouch,physicalDevice:false,errors:errors.slice(0,15)
};
writeFileSync('qa-output/p0-controls-report.json',JSON.stringify(report,null,2)+'\n');
writeFileSync('qa-output/p0-controls-path.json',JSON.stringify(samples));
console.log('SANTA_P0_CONTROLS_REPORT '+JSON.stringify(report));
if(report.result==='FAIL')process.exitCode=1;
