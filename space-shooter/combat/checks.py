from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=1280,height=720),has_touch=True)
 p.on('pageerror',lambda e:print(e,flush=True))
 p.add_init_script('window.requestAnimationFrame=f=>window.frame=f')
 p.goto('file://'+os.path.dirname(os.path.abspath(__file__))+'/index.html',timeout=120000)
 p.keyboard.press('Enter')
 p.keyboard.down('t');p.keyboard.down('Space')
 print(p.evaluate("""()=>{let out=[];for(let i=0;i<1200&&state==='active';i++){advance(.1);if(i%30===0)out.push([t,wave,points,hull,shield,charge,selected?.range].map(Math.round))}return [out,state,points,ctx.state]}"""),flush=True)
 assert p.evaluate("state==='lost' && ctx.state==='running'")
 p.keyboard.up('t');p.keyboard.press('r');p.keyboard.down('t')
 print(p.evaluate("""()=>{let low=100,hold=true;for(let i=0;i<1200&&state==='active';i++){
 if(charge<10)hold=false;if(charge>64)hold=true;
 keys.Space=hold&&locked(selected);advance(.1);low=Math.min(low,hull)
 }return [state,t,points,hull,shield,low,selected?.range,charge]}"""),flush=True)
 assert p.evaluate("state==='won' && wave===3 && hull>0")
 p.keyboard.up('t');p.keyboard.up('Space');p.keyboard.press('r')
 print(p.evaluate("""()=>{for(let i=0;i<1600&&state==='active';i++)advance(.1);return [state,t,points,hull]}"""),flush=True)
 assert p.evaluate("state==='lost' && hull===0")
 p.touchscreen.tap(640,480)
 print(p.evaluate('()=>[state,wave,points,hull,shield,charge]'))
 p.keyboard.press('p');assert p.evaluate('paused');p.keyboard.press('p')
 p.evaluate("frame(10);frame(100)")
 assert p.evaluate('!paused&&gl.getError()===0&&t>0')
 c=p.context.new_cdp_session(p)
 def touch(mode,points):
  c.send('Input.dispatchTouchEvent',dict(type='touch'+mode,touchPoints=[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(points)]))
 touch('Start',[(83,415)]);touch('Start',[(83,415),(1170,393)])
 print('touch',p.evaluate('()=>{advance(.2);return [track,fire,points]}'))
 assert p.evaluate('track&&fire&&points>0')
 touch('End',[])
 p.evaluate('window.dispatchEvent(new Event("blur"))')
 assert p.evaluate('paused&&pointers.size===0')
 print('blur OK')
 # Round-trip the pause and input states before testing isolated mechanics.
 p.keyboard.press('p')
 p.keyboard.press('r')
 print('geometry',p.evaluate('()=>{visibility(16/9);localField();return [count,visibleCount,nearCount,field.length]}'))
 assert p.evaluate("""()=>{
  const r=field[0];eye.set(r.slice(0,3));speed=0;advance(.01);
  return shield===76&&Math.hypot(eye[0]-r[0],eye[1]-r[1],eye[2]-r[2])>r[3];
 }""")
 p.keyboard.press('r')
 assert p.evaluate("""()=>{
  charge=40;shield=10;drops.push({p:[0,0,1],life:1});advance(.01);
  return points===50&&shield>=19&&charge>=55&&drops.length===0;
 }""")
 p.keyboard.down('Shift')
 assert p.evaluate("()=>{advance(.2);return velocity()===54&&charge<55}")
 p.keyboard.up('Shift')
 p.keyboard.press('r')
 p.mouse.move(300,250);p.mouse.down();p.mouse.move(400,218)
 assert p.evaluate('()=>{advance(.1);return yaw>0&&pitch>0}')
 p.mouse.up()
 assert p.evaluate('pointers.size===0')
 p.keyboard.down('q')
 assert p.evaluate('()=>{advance(.1);return roll<0}')
 p.keyboard.up('q')
 p.keyboard.press('r');p.keyboard.down('ArrowUp')
 p.evaluate("advance(.1)");p.keyboard.up('ArrowUp')
 assert p.evaluate('speed>4')
 p.keyboard.down('ArrowDown')
 assert p.evaluate("()=>{advance(.2);return speed<4}")
 p.keyboard.up('ArrowDown')
 print("motion collision salvage OK",flush=True)
 p.evaluate("window.ext=gl.getExtension('WEBGL_lose_context');window.ext.loseContext()")
 p.wait_for_function("paused&&gl.isContextLost()",polling=100)
 with p.expect_navigation(timeout=90000):
  p.evaluate("window.ext.restoreContext()")
 p.evaluate("frame(10)")
 assert p.evaluate("state==='ready'&&!gl.isContextLost()&&gl.getError()===0")
 print('context reset OK')
