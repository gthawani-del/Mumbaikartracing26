from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,os
with sync_playwright() as pw:
 wk=sys.argv[1]=='webkit'
 b=pw.webkit.launch(executable_path=pw.webkit.executable_path) if wk else pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 print(sys.argv[1],b.version,flush=True)
 p=b.new_page(viewport=dict(width=844,height=390),device_scale_factor=2,has_touch=True,is_mobile=True)
 errs=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(Path('index.html').resolve().as_uri(),timeout=120000)
 print('load',errs,p.evaluate("()=>document.querySelector('pre').textContent"),flush=True)
 assert not errs
 p.wait_for_timeout(1500)
 p.touchscreen.tap(420,270)
 p.wait_for_function('state==="active"&&t>.25')
 p.touchscreen.tap(720,28);assert p.evaluate("muted")
 p.touchscreen.tap(813,24);assert p.evaluate("paused")
 p.touchscreen.tap(430,230);assert not p.evaluate("paused")
 p.touchscreen.tap(46,184);assert p.evaluate("selected.id===1")
 p.touchscreen.tap(427,12)
 p.wait_for_timeout(2100)
 print('diagnostics',p.evaluate('stats.textContent'),flush=True)
 p.touchscreen.tap(427,12)
 p.screenshot(path=sys.argv[1]+'.png',timeout=60000)
 p.set_viewport_size(dict(width=390,height=844))
 p.wait_for_function('paused')
 p.set_viewport_size(dict(width=844,height=390))
 p.wait_for_timeout(450)
 p.touchscreen.tap(410,246)
 p.wait_for_function('!paused')
 print('restore',p.evaluate("()=>[t,gl.getError(),state]"),errs,flush=True)
 assert not errs
