"""Run after npm run build. Requires Python Playwright and Chromium."""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

width, height = map(int, sys.argv[1:3])
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=os.getenv("DIST", "dist"))
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROME"), args=["--disable-gpu"])
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=width < height)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""window.samples=[];
    window.refresh=[];
    function watch(){refresh.push(performance.now());requestAnimationFrame(watch)}
    requestAnimationFrame(watch);
    const ctx=CanvasRenderingContext2D.prototype, fill=ctx.fillRect, draw=ctx.drawImage;
    ctx.fillRect=function(...a){
      if(this.canvas.parentElement?.id==="game" && !a[0] && !a[1] && a[2]===this.canvas.width)
        samples.push([performance.now(),0,this.canvas.width]);
      return fill.apply(this,a);
    };
    ctx.drawImage=function(...a){
      if(samples.length && this.canvas.parentElement?.id==="game" &&
        ((a.length===9 && a[0].width===2272 && a[0].height===1080) ||
         (a.length===5 && a[0].width===320))) samples.at(-1)[1]=1;
      return draw.apply(this,a);
    }""")
    page.goto(f"http://127.0.0.1:{server.server_port}/marine-drive.html?race=1")
    page.wait_for_function("document.querySelector('#loading').textContent.includes('ready')")
    page.click("#start")
    page.wait_for_function("!document.querySelector('#strip').hidden")
    page.keyboard.down("ArrowUp")
    page.evaluate("""samples=[]; setInterval(()=>{
      const b=document.querySelector('#swap');if(!b.disabled && b.offsetWidth)b.click()
    },100)""")
    page.wait_for_function("document.querySelector('#overlay-label').textContent==='CHEQUERED FLAG'", timeout=150000)
    data, refresh = page.evaluate("[samples,refresh]")
    browser.close()
    assert not errors, errors
    duration = data[-1][0]-data[0][0]
    seconds = [0]*int(duration//1000)
    callbacks = [0]*len(seconds)
    for t in refresh:
        pos = int((t-data[0][0])//1000)
        if 0 <= pos < len(seconds):
            callbacks[pos] += 1
    switches = []
    for i,(t,fold,w) in enumerate(data):
        pos = int((t-data[0][0])//1000)
        if pos < len(seconds):
            seconds[pos] += 1
        if fold and not data[i-1][1]:
            start = i
        if not fold and data[i-1][1]:
            switches.append(round(1000*(i-start)/(t-data[start][0]),2))
    print(json.dumps(dict(width=width,callbacks=callbacks,seconds=seconds,switches=switches,
                          average=round(1000*(len(data)-1)/duration,2),
                          duration=duration/1000)))
    assert len(switches)==6
