import sys,json,time,subprocess,atexit,os
from pathlib import Path
from playwright.sync_api import sync_playwright
url,out,root=sys.argv[1:4];result={}
server=subprocess.Popen([sys.executable,'-m','http.server','8765','--bind','127.0.0.1','--directory',root],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
atexit.register(server.terminate);time.sleep(.5)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-gpu-sandbox'])
 page=b.new_page(viewport={'width':640,'height':360},device_scale_factor=1)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 t=time.perf_counter();page.goto(url);page.wait_for_function('window.__urban?.ready',timeout=90000);result['ready_ms']=round((time.perf_counter()-t)*1000)
 result['renderer']=page.evaluate('window.__urban.renderer()')
 page.locator('#start').click();page.keyboard.down('KeyW');page.wait_for_timeout(4000);page.keyboard.up('KeyW')
 runs=[]
 for k in range(3):
  page.keyboard.press('KeyR');page.keyboard.down('KeyW')
  d=page.evaluate('''()=>new Promise(resolve=>{let start=performance.now(),last=start,frame=window.__urban.drawStats().frames,intervals=[];function next(t){intervals.push(t-last);last=t;if(t-start>=3500){const elapsed=t-start,draw=window.__urban.drawStats();resolve({elapsed_ms:elapsed,frames:draw.frames-frame,fps:(draw.frames-frame)*1000/elapsed,median_ms:intervals.sort((a,b)=>a-b)[Math.floor(intervals.length/2)],draw,state:window.__urban.state()})}else requestAnimationFrame(next)}requestAnimationFrame(next)})''')
  page.keyboard.up('KeyW');runs.append(d)
 result['runs']=runs;result['mean_fps']=sum(r['fps'] for r in runs)/len(runs);result['errors']=errors
 page.screenshot(path=out+'.png');b.close()
Path(out+'.json').write_text(json.dumps(result,indent=2));print(json.dumps(result))
