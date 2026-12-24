import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import {mkdirSync,writeFileSync} from 'node:fs';

mkdirSync('qa-output',{recursive:true});
const browser=await chromium.launch({headless:true,args:[
 '--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--no-sandbox',
 '--enable-unsafe-swiftshader','--disable-gpu-sandbox'
]});
const checks=[];
try{
 for(const target of [
  {id:'desktop',viewport:{width:1280,height:720},mobile:false},
  {id:'mobile-landscape',viewport:{width:932,height:430},mobile:true}
 ]){
  const context=await browser.newContext({
   viewport:target.viewport,deviceScaleFactor:1,
   hasTouch:target.mobile,isMobile:target.mobile
  });
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const response=await page.goto('http://127.0.0.1:5173/arcade/play.html?game=santa-mech&qa',{waitUntil:'domcontentloaded',timeout:40000});
  assert.equal(response.status(),200);
  await page.waitForFunction(()=>document.body.dataset.phase==='ready',{timeout:40000});
  await page.locator('#start').click();
  await page.waitForFunction(()=>document.body.dataset.phase==='playing',{timeout:20000});
  // Verify held input is actually reaching the game, not merely sent by Playwright.
  await page.keyboard.down('Space');
  await page.keyboard.down('KeyW');
  await page.waitForFunction(()=>window.arcadeDiagnostics?.input?.action===true,{timeout:12000});
  let during;
  try{
   await page.waitForFunction(()=>window.arcadeDiagnostics?.effects?.activeSparks>0,{timeout:15000});
   during=await page.evaluate(()=>window.arcadeDiagnostics);
  }catch(e){
   console.error('SANTA_FIRE_DIAGNOSTICS',JSON.stringify(await page.evaluate(()=>window.arcadeDiagnostics)));
   throw e;
  }
  assert.ok(during?.effects,'VFX telemetry unavailable');
  assert.ok(during.drawCalls>0&&during.triangles>0,'No 3D draw');
  await page.screenshot({path:'qa-output/santa-effects-'+target.id+'.png'});
  await page.keyboard.up('Space');
  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyB');
  let after;
  try{
   await page.waitForFunction(()=>window.arcadeDiagnostics?.effects?.activeIce>0,{timeout:12000});
   after=await page.evaluate(()=>window.arcadeDiagnostics);
  }catch(e){
   console.error('SANTA_SNOW_DIAGNOSTICS',JSON.stringify(await page.evaluate(()=>window.arcadeDiagnostics)));
   throw e;
  }
  await page.screenshot({path:'qa-output/santa-snow-'+target.id+'.png'});
  await page.keyboard.up('KeyB');
  assert.ok(after.effects.snowRings>0,'Snow ring never emitted');
  assert.equal(errors.length,0,'Browser errors: '+errors.join('; '));
  checks.push({target:target.id,viewport:target.viewport,status:'PASS',
   frames:after.frames,p50Ms:after.p50Ms,p95Ms:after.p95Ms,
   drawCalls:after.drawCalls,triangles:after.triangles,
   peakVisibleSparks:during.effects.activeSparks,snowParticles:after.effects.activeIce,
   source:'headless Chromium SwiftShader; not a physical mobile performance measurement'});
  await context.close();
 }
 writeFileSync('qa-output/santa-effects-results.json',JSON.stringify(checks,null,2)+'\n');
 console.log('SANTA_EFFECTS_BROWSER_PASS',JSON.stringify(checks));
}finally{await browser.close()}
