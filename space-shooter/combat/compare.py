import sys,os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-precise-memory-info'])
 p=b.new_page(viewport=dict(width=1280,height=720))
 p.on('pageerror',lambda e:print('ERROR',e,flush=True))
 p.goto(Path(sys.argv[1]).resolve().as_uri(),timeout=120000)
 print('Chromium',b.version,flush=True)
 print('ready ms',p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(performance.now()))))"),flush=True)
 for mode in ['combat']:
  p.evaluate('''async()=>{
   const c=document.querySelector('canvas'),gl=c.getContext('webgl2');
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
   for(let i=0;i<12||c.width>704&&i<400;i++)await new Promise(requestAnimationFrame);
  }''')
  print('warm',p.evaluate('performance.now()'),flush=True)
  p.keyboard.press('r')
  p.keyboard.down('t');p.keyboard.down('Space')
  print(mode,p.evaluate("""async duration=>{
   const c=document.querySelector('canvas'),gl=c.getContext('webgl2'),widths=new Set(),d=[];
   const frame=()=>new Promise(requestAnimationFrame);
   let s=await frame(),last=s;
   while(last-s<duration||d.length<50){const v=await frame();d.push(v-last);last=v;widths.add(c.width)}
   d.sort((a,b)=>a-b);
   return {fps:1000*d.length/(last-s),frames:d.length,ms:last-s,median:d[d.length>>1],p95:d[Math.floor(d.length*.95)],widths:[...widths],heap:performance.memory.usedJSHeapSize,error:gl.getError()}
  }""",15000),flush=True)
  p.keyboard.up('t');p.keyboard.up('Space')
