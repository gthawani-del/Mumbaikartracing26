from playwright.sync_api import sync_playwright
import subprocess,sys,json,time,atexit,os
from pathlib import Path
root=sys.argv[1];out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
server=subprocess.Popen([sys.executable,'-m','http.server','8766','--bind','127.0.0.1','--directory',root],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);atexit.register(server.terminate);time.sleep(.4)
base='http://127.0.0.1:8766';checks=[];errors=[]
def check(name,ok,detail=None):
 checks.append({'name':name,'pass':bool(ok),'detail':detail});print(name, bool(ok), detail,flush=True)
def state(page):return page.evaluate('window.__urban.state()')
def ready(page):page.wait_for_function('window.__urban?.ready',timeout=90000)
def advance(page,seconds): 
 start=state(page)['time'];page.wait_for_function(f'window.__urban.state().time >= {start+seconds} || window.__urban.state().phase !== "racing"',timeout=12000)
def dash(page):return page.evaluate('window.__urban.drawStats()')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-gpu-sandbox'])
 page=b.new_page(viewport={'width':960,'height':540},device_scale_factor=1,reduced_motion='reduce')
 page.on('pageerror',lambda e:errors.append(str(e)))
 req=[];page.on('request',lambda r:req.append(r.url));page.goto(base+'/')
 page.locator('#load-status').wait_for();page.wait_for_function("!document.body.classList.contains('intro')",timeout=30000)
 page.locator('button[data-race=kart]').first.click();check('Sea Link existing selection link',page.locator('#launch').get_attribute('href')=='/sea-link-cinematic/')
 page.locator('button[data-race=auto]').first.click();check('Marine Drive existing selection link',page.locator('#launch').get_attribute('href')=='/marine-drive.html?race=1')
 check('no scan fetched by lobby',not any('alley-' in x for x in req));page.screenshot(path=str(out/'01-lobby.png'))
 page.get_by_role('link',name='Urban Downhill').click();ready(page);check('lobby link opens playable game',page.url.endswith('/urban-downhill/'))
 check('desktop: CPU SwiftShader renderer','SwiftShader' in page.evaluate('window.__urban.renderer()'))
 page.locator('#start').click();page.keyboard.down('KeyW');advance(page,.9);page.keyboard.up('KeyW');s=state(page);check('desktop pedal advances',s['dist']>.3 and s['speed']>1,s)
 page.keyboard.down('KeyD');advance(page,.18);page.keyboard.up('KeyD');s2=state(page);check('desktop right steering produces lean',abs(s2['lean'])>.005,s2['lean'])
 page.keyboard.down('KeyS');advance(page,.65);page.keyboard.up('KeyS');s3=state(page);check('desktop brake reduces speed',s3['speed']<s2['speed'],[s2['speed'],s3['speed']])
 page.keyboard.press('KeyR');page.keyboard.down('KeyW');advance(page,.65);page.keyboard.up('KeyW');page.keyboard.down('Space');advance(page,.09);page.keyboard.up('Space');check('desktop hop becomes airborne',state(page)['airborne'],state(page))
 page.keyboard.press('KeyP');a=state(page);page.wait_for_timeout(450);check('desktop pause freezes',a['phase']=='paused' and state(page)['time']==a['time'])
 page.keyboard.press('KeyP');check('desktop resume',state(page)['phase']=='racing');page.keyboard.press('KeyR');check('desktop restart',state(page)['dist']<.1)
 page.keyboard.press('KeyC');page.wait_for_timeout(300);page.screenshot(path=str(out/'02-third-person.png'));page.keyboard.press('KeyC');page.wait_for_timeout(300)
 page.screenshot(path=str(out/'03-desktop.png'))
 page.locator('.lobby').click();check('return to lobby',page.url==base+'/');page.close()
 mobile=b.new_context(viewport={'width':844,'height':390},device_scale_factor=1,is_mobile=True,has_touch=True,reduced_motion='reduce')
 m=mobile.new_page();m.on('pageerror',lambda e:errors.append(str(e)));m.goto(base+'/');m.wait_for_function("!document.body.classList.contains('intro')",timeout=30000)
 m.screenshot(path=str(out/'04-mobile-lobby.png'));m.get_by_role('link',name='Urban Downhill').tap();ready(m);check('mobile lobby navigates to game',m.url.endswith('/urban-downhill/'))
 m.locator('#start').tap();m.wait_for_timeout(300);cdp=mobile.new_cdp_session(m)
 def pt(key,id):
  q=m.locator(f'[data-key="{key}"]').bounding_box();return {'x':q['x']+q['width']/2,'y':q['y']+q['height']/2,'id':id}
 def touch(kind,pts=[]):cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts})
 keys=[m.locator(f'[data-key="{key}"]') for key in ['KeyA','KeyD','Space','KeyS','KeyW']]
 check('landscape five touch targets visible and at least 44px',all(k.is_visible() and k.bounding_box()['width']>=44 and k.bounding_box()['height']>=44 for k in keys))
 t0=state(m);pedal=pt('KeyW',1);touch('touchStart',[pedal]);advance(m,.65);s=state(m);check('mobile touch pedal advances',s['dist']>t0['dist'] and s['speed']>1,s)
 right=pt('KeyD',2);touch('touchStart',[pedal,right]);advance(m,.18);q=state(m);check('mobile simultaneous pedal and steer',q['speed']>=s['speed'] and abs(q['lean'])>.005,q)
 touch('touchEnd',[pedal]);touch('touchEnd',[]);m.locator('#restart').tap();touch('touchStart',[pt('KeyW',8)]);advance(m,.8);touch('touchEnd',[]);pre=state(m);brake=pt('KeyS',3);touch('touchStart',[brake]);advance(m,.6);post=state(m);check('mobile brake reduces speed',post['speed']<pre['speed'],[pre['speed'],post['speed']]);touch('touchEnd',[])
 m.locator('#restart').tap();touch('touchStart',[pt('KeyW',5)]);advance(m,.6);touch('touchEnd',[]);touch('touchStart',[pt('Space',6)]);advance(m,.08);check('mobile hop becomes airborne',state(m)['airborne'],state(m));touch('touchEnd',[])
 m.locator('#pause').tap();pre=state(m);m.wait_for_timeout(350);check('mobile pause freezes',pre['phase']=='paused' and state(m)['time']==pre['time']);m.locator('#start').tap();m.locator('#restart').tap()
 m.locator('#cam').tap();m.wait_for_timeout(300);m.screenshot(path=str(out/'05-mobile-third.png'));m.locator('#cam').tap();m.wait_for_timeout(300)
 touch('touchStart',[pt('KeyW',7)]);advance(m,1.0);m.screenshot(path=str(out/'06-mobile-landscape.png'));touch('touchCancel',[])
 m.locator('#restart').tap();m.set_viewport_size({'width':390,'height':844});m.wait_for_timeout(500)
 check('portrait controls remain visible',all(k.is_visible() for k in keys));check('portrait orientation retains unzoomed viewport',m.evaluate('Math.abs(visualViewport.scale-1)<.02 && document.documentElement.scrollWidth===document.documentElement.clientWidth'),m.evaluate('({scale:visualViewport.scale,scroll:document.documentElement.scrollWidth,width:document.documentElement.clientWidth})'));m.screenshot(path=str(out/'07-mobile-portrait.png'))
 check('no browser page errors',not errors,errors);b.close()
result={'checks':checks,'passed':sum(c['pass'] for c in checks),'total':len(checks),'errors':errors,'note':'Chromium desktop and mobile touch emulation, no physical phone. CPU SwiftShader.'}
(out/'browser-check.json').write_text(json.dumps(result,indent=2))
sys.exit(0 if all(c['pass'] for c in checks) else 1)
