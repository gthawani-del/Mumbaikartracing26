const {chromium}=require('playwright');
const {spawn,execFileSync}=require('child_process');
const fs=require('fs'),path=require('path'),{performance}=require('perf_hooks');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=process.env.QA_ROOT||__dirname,mode=process.argv[2]||'baseline',task=process.argv[3]||'bench',games=(process.env.GAMES||'formula,fighter-jet,speedboat,tank-combat,bowling').split(',');
const dir=path.join(root,mode),port=4192;
const out=path.join(root,'results',mode);fs.mkdirSync(out,{recursive:true});
const url=id=>'http://127.0.0.1:'+port+'/arcade/play.html?qa=1&game='+id+(process.env.QUALITY?'&quality='+encodeURIComponent(process.env.QUALITY):'');
function cpuTime(info){return info.processInfo.reduce((sum,p)=>sum+(p.cpuTime||0),0)}
async function drive(page,id,ms=6000){
 const key=page.keyboard;
 if(id==='bowling'){await key.down('ArrowRight');await sleep(170);await key.up('ArrowRight');await key.down('ArrowUp');await sleep(300);await key.up('ArrowUp');await key.press('Space');await sleep(ms-470)}
 else{await key.down('KeyW');if(id==='fighter-jet'||id==='tank-combat')await key.down('Space');await sleep(ms*.34);await key.down('KeyD');await sleep(430);await key.up('KeyD');await key.down('ShiftLeft');await sleep(ms*.38);await key.up('ShiftLeft');await sleep(Math.max(0,ms*.28-430));await key.up('KeyW');await key.up('Space')}
}
async function setup(browser,id,mobile=false){
 const ctx=await browser.newContext({viewport:mobile?(process.env.PORTRAIT?{width:390,height:844}:{width:844,height:390}):{width:960,height:540},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const t=performance.now();await page.goto(url(id),{waitUntil:'domcontentloaded',timeout:45000});await page.locator('#start:enabled').waitFor({timeout:45000});
 const ready=performance.now()-t;
 const gl=await page.evaluate(()=>{const c=document.querySelector('#world canvas'),g=c.getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)});
 const transfer=await page.evaluate(()=>performance.getEntriesByType('resource').reduce((s,e)=>s+e.transferSize,0));
 if(mobile)await page.locator('#start').tap();else await page.locator('#start').click();
 await page.waitForFunction(()=>window.arcadeDiagnostics?.phase==='playing',{},{timeout:10000});return {ctx,page,errors,ready,gl,transfer};
}
async function record(ctx,page,name,action){
 const d=path.join(out,name+'-frames');fs.mkdirSync(d,{recursive:true});
 const c=await ctx.newCDPSession(page),frames=[];let n=0;
 c.on('Page.screencastFrame',ev=>{const file=String(n++).padStart(5,'0')+'.jpg';fs.writeFileSync(path.join(d,file),Buffer.from(ev.data,'base64'));frames.push({file,t:ev.metadata.timestamp});c.send('Page.screencastFrameAck',{sessionId:ev.sessionId}).catch(()=>{})});
 await c.send('Page.startScreencast',{format:'jpeg',quality:78,maxWidth:960,maxHeight:540,everyNthFrame:1});
 const start=performance.now();await action();const wall=performance.now()-start;await c.send('Page.stopScreencast');await c.detach();
 if(frames.length<3)throw Error('insufficient actual browser frames: '+frames.length);
 const list=frames.map((f,i)=>'file '+f.file+'\nduration '+Math.max(.01,i+1<frames.length?frames[i+1].t-f.t:.05)).join('\n')+'\nfile '+frames.at(-1).file+'\n';fs.writeFileSync(path.join(d,'list.txt'),list);
 execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',path.join(d,'list.txt'),'-vf','fps=24,scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-threads','2','-preset','fast','-crf','20','-pix_fmt','yuv420p',path.join(out,name+'.mp4')],{timeout:60000});
 return {capturedFrames:frames.length,wallMs:Math.round(wall),sourceCadenceFPS:Math.round(frames.length*1000/wall*100)/100};
}
(async()=>{
 const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1','-d',dir],{stdio:'ignore'});let browser;
 try{
 for(let i=0;i<30;i++){try{if((await fetch('http://127.0.0.1:'+port+'/arcade/play.html')).ok)break}catch{}await sleep(200)}
 const sparticuz=process.env.CHROMIUM_EXECUTABLE?null:(await import('../node_modules/@sparticuz/chromium/build/index.js')).default;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||await sparticuz.executablePath(),args:[...(sparticuz?.args||['--no-sandbox','--disable-dev-shm-usage']),'--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server'],headless:true});
 const bcdp=await browser.newBrowserCDPSession(),result=[];
 for(const id of games){
  let s;
  try{
   s=await setup(browser,id,task==='mobile');const {ctx,page}=s;
   if(task==='bench'){
    const before=await page.evaluate(()=>window.arcadeDiagnostics),cpu0=cpuTime(await bcdp.send('SystemInfo.getProcessInfo')),t=performance.now();
    await drive(page,id,6000);
    const end=await page.evaluate(()=>window.arcadeDiagnostics),wall=(performance.now()-t)/1000,cpu1=cpuTime(await bcdp.send('SystemInfo.getProcessInfo'));
    let row={id,wallSeconds:+wall.toFixed(3),cpuSeconds:+(cpu1-cpu0).toFixed(3),cpuCorePercent:+((cpu1-cpu0)/wall*100).toFixed(1),fps:+((end.frames-before.frames)/wall).toFixed(2),simSeconds:+(end.elapsed-before.elapsed).toFixed(3),coldReadyMs:Math.round(s.ready),transferBytes:s.transfer,renderer:s.gl,...end,errors:s.errors};
    if(end.elapsed<=before.elapsed||s.errors.length)throw Error(JSON.stringify(row));result.push(row);
   }else if(task==='smoke'){
    await page.keyboard.down('KeyW');await page.keyboard.down('Space');await sleep(750);await page.keyboard.up('KeyW');await page.keyboard.up('Space');const end=await page.evaluate(()=>window.arcadeDiagnostics);if(end.elapsed<=0||s.errors.length)throw Error(JSON.stringify({end,errors:s.errors}));await page.locator('#pause').click();await page.waitForFunction(()=>window.arcadeDiagnostics.phase==='paused');await page.locator('#start').click();await page.waitForFunction(()=>window.arcadeDiagnostics.phase==='playing');result.push({id,...end,errors:s.errors});
   }else if(task==='video'){
    const rec=await record(ctx,page,id,()=>drive(page,id,6000));const end=await page.evaluate(()=>window.arcadeDiagnostics);result.push({id,...rec,...end,errors:s.errors});
   }else if(task==='mobile'){
    const c=await ctx.newCDPSession(page),pad=await page.locator('#thumbpad').boundingBox(),throttle=await page.locator('[data-control=throttle]').boundingBox(),boost=await page.locator('[data-control=boost]').boundingBox();
    if(!pad||!throttle||!boost)throw Error('mobile controls unavailable');
    const a={x:pad.x+pad.width*.23,y:pad.y+pad.height/2,id:0},b={x:throttle.x+throttle.width/2,y:throttle.y+throttle.height/2,id:1},d={x:boost.x+boost.width/2,y:boost.y+boost.height/2,id:2};
    const diag=[];const touch=async(type,pts)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
    const rec=await record(ctx,page,'mobile-'+id+(process.env.PORTRAIT?'-portrait':''),async()=>{
     await touch('touchStart',[a,b]);await sleep(2200);diag.push(await page.evaluate(()=>window.arcadeDiagnostics));
     await touch('touchMove',[{...a,x:pad.x+pad.width*.78},b]);await sleep(850);diag.push(await page.evaluate(()=>window.arcadeDiagnostics));
     await touch('touchStart',[{...a,x:pad.x+pad.width*.78},b,d]);await sleep(1600);diag.push(await page.evaluate(()=>window.arcadeDiagnostics));
     await touch('touchEnd',[]);await sleep(500);diag.push(await page.evaluate(()=>window.arcadeDiagnostics));
    });
    if(!(diag[0].input.x<-.4&&diag[0].input.y===1&&diag[1].input.x>.4&&diag[2].input.boost&&diag[3].input.x===0&&diag[3].input.y===0&&!diag[3].input.boost))throw Error('multi-touch mismatch '+JSON.stringify(diag));
    await touch('touchStart',[a,b]);await sleep(180);await touch('touchCancel',[]);await sleep(120);const cancelled=await page.evaluate(()=>window.arcadeDiagnostics.input);if(cancelled.x!==0||cancelled.y!==0)throw Error('touch cancel stuck: '+JSON.stringify(cancelled));
    await page.locator('#pause').tap();await page.locator('#handedness').check();await page.locator('#sensitivity').evaluate(el=>{el.value='1.2';el.dispatchEvent(new Event('input',{bubbles:true}))});await page.locator('#start').tap();const swapped=await page.locator('#thumbpad').boundingBox(),actions=await page.locator('#action-buttons').boundingBox();if(swapped.x<=actions.x)throw Error('left-handed position failed');const saved=await page.evaluate(()=>({handedness:localStorage.getItem('arcade-handedness'),sensitivity:localStorage.getItem('arcade-sensitivity')}));
    result.push({id,...rec,diag,cancelled,handednessSwapped:true,saved,errors:s.errors});await c.detach();
   }
   console.log(mode,task,id,JSON.stringify(result.at(-1)));
  }catch(e){result.push({id,error:e.message,errors:s?.errors});console.error(mode,task,id,e.message)}
  finally{await s?.ctx.close();fs.writeFileSync(path.join(out,task+(process.env.PORTRAIT?'-portrait':'')+'.json'),JSON.stringify(result,null,2))}
 }
 if(result.some(r=>r.error||r.errors?.length))process.exitCode=1;
 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
