from playwright.sync_api import sync_playwright
import subprocess,time,sys,atexit,json,os
s=subprocess.Popen([sys.executable,'-m','http.server','8767','--bind','127.0.0.1','--directory',sys.argv[1]],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);atexit.register(s.terminate);time.sleep(.4)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':640,'height':360});page.goto('http://127.0.0.1:8767/urban-downhill/?capture=1');page.wait_for_function('window.__urban?.ready',timeout=90000);page.evaluate("window.__urban.setTier('performance')");page.locator('#start').click()
 page.evaluate('window.__urban.step(120,true)');pre=page.evaluate('window.__urban.state()')
 page.locator('#cam').focus();page.keyboard.press('Enter');post=page.evaluate('window.__urban.state()');focusok=post['time']==pre['time'];print('camera Enter keeps elapsed time:',focusok,pre['time'],post['time'],flush=True)
 page.keyboard.press('KeyR');page.keyboard.press('KeyP');page.keyboard.down('KeyW');page.keyboard.press('KeyP');page.evaluate('window.__urban.step(60,false)');s1=page.evaluate('window.__urban.state()');page.keyboard.up('KeyW');page.keyboard.press('KeyR');page.evaluate('window.__urban.step(60,false)');s2=page.evaluate('window.__urban.state()');pauseok=abs(s1['speed']-s2['speed'])<.001;print('resume clears paused pedal:',pauseok,s1['speed'],s2['speed'],flush=True)
 b.close()
print(json.dumps({'focused_enter':focusok,'resume_clears_paused_pedal':pauseok}));sys.exit(0 if focusok and pauseok else 1)
