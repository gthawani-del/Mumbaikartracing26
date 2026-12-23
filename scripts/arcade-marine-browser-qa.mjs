import {createRequire} from 'node:module';
import {mkdir, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {strict as assert} from 'node:assert';
const require=createRequire(import.meta.url);
const {chromium:playwright}=require('playwright');
const base=process.env.QA_BASE||'http://127.0.0.1:4180';
const chromiumModule=process.env.QA_CHROMIUM_MODULE;
const chromium=chromiumModule?(await import(chromiumModule)).default:null;
const browser=await playwright.launch({headless:true,executablePath:chromium?await chromium.executablePath():process.env.QA_CHROMIUM_PATH,args:[...(chromium?.args||[]),'--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server','--no-sandbox']});
const ids=process.env.QA_IDS?.split(',')||['jet-ski','speedboat','submarine','surfing','air-hockey','bowling','endless-runner'];
const results=[];
const diag=p=>p.evaluate(()=>window.arcadeDiagnostics);
async function elapsed(p,delta){const before=(await diag(p)).elapsed;await p.waitForFunction(({before,delta})=>window.arcadeDiagnostics?.elapsed>=before+delta,{before,delta},{timeout:35000});}
async function open(page,id){
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 await page.goto(base+'/arcade/play.html?game='+id+'&qa=1');
 await page.waitForFunction(()=>window.arcadeDiagnostics?.phase==='ready',{},{timeout:30000});
 await page.locator('#start').click();
 await page.waitForFunction(()=>window.arcadeDiagnostics?.phase==='playing');
 const initial=await diag(page);assert.equal(initial.phase,'playing');
 return {errors,initial};
}
async function desktop(page,id){
 const {errors,initial}=await open(page,id);
 await page.keyboard.down('ArrowRight');await page.keyboard.down('ArrowUp');
 await elapsed(page,.45);
 const held=await diag(page);assert.ok(held.input.x>.9&&held.input.y>.9);
 await page.keyboard.up('ArrowRight');await page.keyboard.up('ArrowUp');
 if(id==='bowling'||id==='surfing'||id==='air-hockey'||id==='endless-runner'||id==='submarine'){
  await page.keyboard.down('Space');await elapsed(page,.2);assert.equal((await diag(page)).input.action,true);await page.keyboard.up('Space');
 }else{await page.keyboard.down('Shift');await elapsed(page,.2);assert.equal((await diag(page)).input.boost,true);await page.keyboard.up('Shift');}
 const moved=await diag(page);
 assert.ok(moved.elapsed>initial.elapsed&&moved.frames>0&&moved.drawCalls>0&&moved.triangles>0);
 if(id!=='bowling')assert.ok(moved.progress>initial.progress,id+' progress did not advance');
 const style=await page.addStyleTag({content:'.game-top,.hud-detail,#control-dock,.keyboard-guide{visibility:hidden!important}'});
 const png='/tmp/arcade-cover-'+id+'.png';await page.locator('#world canvas').screenshot({path:png});
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',png,'-vf','scale=480:-1','-quality','82','public/arcade-covers/'+id+'.webp']);
 await style.evaluate(el=>el.remove());
 await page.locator('#pause').click();
 const paused=await diag(page);assert.equal(paused.phase,'paused');
 await page.waitForTimeout(380);assert.equal((await diag(page)).elapsed,paused.elapsed);
 await page.locator('#start').click();await elapsed(page,.15);
 await page.locator('#retry').click();const reset=await diag(page);assert.equal(reset.phase,'playing');assert.ok(reset.elapsed<.3);
 assert.deepEqual(errors,[]);
 return {initial,held,moved,paused:paused.phase,reset:reset.phase,errors,cover:'public/arcade-covers/'+id+'.webp'};
}
async function mobile(page,id){
 const {errors,initial}=await open(page,id);
 const session=await page.context().newCDPSession(page);const box=await page.locator('#thumbpad').boundingBox();
 assert.ok(box&&box.width>=48&&box.height>=48);const x=box.x+box.width*.75,y=box.y+box.height*.20;
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
 await elapsed(page,.4);const touch=await diag(page);assert.ok(touch.input.x>.2&&touch.input.y>.2,id+' touch pad did not register');
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.equal((await diag(page)).input.x,0);
 const btn=page.locator('#action-buttons button').last();const b=await btn.boundingBox();const control=await btn.getAttribute('data-control');assert.ok(b&&b.width>=48&&b.height>=48);
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:2}]});
 await elapsed(page,.2);assert.equal((await diag(page)).input[control],true,id+' '+control+' did not register');
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.equal((await diag(page)).input[control],false);
 const moved=await diag(page);assert.ok(moved.elapsed>initial.elapsed&&moved.drawCalls>0);
 if(id!=='bowling')assert.ok(moved.progress>initial.progress);
 await page.locator('#pause').tap();const paused=await diag(page);assert.equal(paused.phase,'paused');
 await page.locator('#start').tap();await elapsed(page,.15);
 await page.locator('#retry').tap();const reset=await diag(page);assert.ok(reset.elapsed<.3&&reset.phase==='playing');
 await page.screenshot({path:'/tmp/arcade-mobile-'+id+'.png'});
 assert.deepEqual(errors,[]);
 return {touch,moved,paused:paused.phase,reset:reset.phase,button:control,thumbpad:[box.width,box.height],actionButton:[b.width,b.height],errors};
}
try{
 for(const id of ids){
  const row={id,desktop:null,mobile:null,status:'FAIL'};
  for(const [kind,func,options] of [['desktop',desktop,{viewport:{width:960,height:600}}],['mobile',mobile,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}]]){
   const context=await browser.newContext(options);const page=await context.newPage();
   try{row[kind]=await func(page,id);}catch(e){row[kind]={failure:String(e),diagnostics:await diag(page).catch(()=>null)};console.error(id,kind,e.message);}
   finally{await context.close();}
  }
  if(!row.desktop.failure&&!row.mobile.failure)row.status='PASS';results.push(row);console.log(id,row.status,JSON.stringify({desktop:row.desktop?.moved,mobile:row.mobile?.moved}));
 }
 await writeFile(process.env.QA_OUTPUT||'docs/arcade-marine-browser-qa.json',JSON.stringify({environment:'Headless Chromium + SwiftShader (software), synthetic browser keyboard and CDP touch; not a physical phone.',date:'2026-12-23',results},null,2)+'\n');
 if(results.some(r=>r.status!=='PASS'))process.exitCode=1;
}finally{await browser.close()}
