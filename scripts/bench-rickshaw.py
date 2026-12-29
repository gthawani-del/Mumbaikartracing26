"""Run after npm run build. Requires Python Playwright and Chromium."""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

width, height = map(int, sys.argv[1:3])
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=os.getenv("DIST", "dist"))
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    args = ["--disable-gpu"]
    if os.getenv("SINGLE_PROCESS") == "1":
        args.extend(["--single-process", "--no-zygote", "--disable-software-rasterizer"])
    if os.getenv("RASTER_THREADS"):
        args.append("--num-raster-threads=" + str(int(os.environ["RASTER_THREADS"])))
    browser = p.chromium.launch(executable_path=os.getenv("CHROME"), args=args)
    video = os.getenv("VIDEO")
    capture = os.getenv("CAPTURE")
    options = dict(viewport=dict(width=width,height=height),has_touch=width<height)
    mobile = os.getenv("MOBILE") == "1"
    if mobile:
        options.update(is_mobile=True, has_touch=True, device_scale_factor=2)
    if video:
        options.update(record_video_dir=os.path.dirname(os.path.abspath(video)),
                       record_video_size=options["viewport"])
    context = browser.new_context(**options)
    page = context.new_page()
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
        ((a.length===9 && a[0].width===2688 && a[0].height===2704 && a[2]<7*208) ||
         (a.length===5 && a[0].width===320))) samples.at(-1)[1]=1;
      return draw.apply(this,a);
    }""")
    page.goto(f"http://127.0.0.1:{server.server_port}/marine-drive.html?race=1")
    page.wait_for_function("document.querySelector('#loading').textContent.includes('ready')")
    if capture:
        from rickshaw_capture import Capture
        recorder = Capture(page, capture)
    if mobile:
        assert page.evaluate("matchMedia('(pointer: coarse)').matches && devicePixelRatio===2")
        page.tap("#start")
    else:
        page.click("#start")
    page.wait_for_function("!document.querySelector('#strip').hidden")
    if mobile:
        page.evaluate("samples=[]")
        for _ in range(6):
            page.tap("#swap", timeout=35000)
            page.wait_for_function("document.querySelector('#swap').disabled")
    else:
        page.keyboard.down("ArrowUp")
        page.evaluate("""samples=[]; setInterval(()=>{
          const b=document.querySelector('#swap');if(!b.disabled && b.offsetWidth)b.click()
        },100)""")
    page.evaluate("""() => new Promise((done, fail) => {
        const label = document.querySelector('#overlay-label');
        const observer = new MutationObserver(() => {
            if(label.textContent !== 'CHEQUERED FLAG') return;
            observer.disconnect();
            clearTimeout(timer);
            done();
        });
        const timer = setTimeout(() => fail(Error('Race timed out')),150000);
        observer.observe(label, {childList:true, characterData:true, subtree:true});
    })""")
    data, refresh = page.evaluate("[samples,refresh]")
    if os.getenv("TIMINGS"):
        with open(os.environ["TIMINGS"],"w",encoding="utf-8") as fp:
            json.dump(dict(draws=data,refresh=refresh),fp)
    if video or capture:
        page.wait_for_timeout(1800)
    if capture:
        recorder.stop()
    context.close()
    if video:
        page.video.save_as(video)
        page.video.delete()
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
    # Also check overlapping one-second windows, including the last partial bucket.
    end = 0
    counts = []
    for i, (t, _, _) in enumerate(data):
        if t+1000 > data[-1][0]:
            break
        while end < len(data) and data[end][0] < t+1000:
            end += 1
        counts.append(end-i)
    print(json.dumps(dict(width=width,mobile=mobile,recorded=bool(video or capture),raster_threads=os.getenv("RASTER_THREADS"),rolling_min=min(counts),rolling_max=max(counts),
                          max_gap_ms=round(max(b[0]-a[0] for a,b in zip(data,data[1:])),2),
                          widths=sorted(set(r[2] for r in data)),callbacks=callbacks,seconds=seconds,switches=switches,
                          average=round(1000*(len(data)-1)/duration,2),
                          duration=duration/1000)))
    assert len(switches)==6
    assert min(seconds) >= 25 and max(seconds) <= 30
    assert min(counts) >= 25 and max(counts) <= 30
    assert min(switches) >= 25 and max(switches) <= 30
