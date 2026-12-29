"""Compare V3.2 and the candidate at matched simulation times, outside FPS testing."""
import hashlib
import http.server
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch(args=["--disable-gpu"])
    for w, h in [(960,540),(540,960)]:
        results = []
        for folder in ("check-cf832be8c8f68b6cb97d6624c4d459315187ecd6","check-HEAD"):
            page = browser.new_page(viewport=dict(width=w,height=h),has_touch=w<h)
            page.route("**/assets/*", lambda route: route.fulfill(path=str(Path(folder)/"assets"/route.request.url.split("/")[-1])))
            page.add_init_script("""window.time=100;performance.now=()=>time;
            window.requestAnimationFrame=f=>window.tick=f;
            window.run=n=>{for(let i=0;i<n;i++){time+=40;tick(time)}};
            let seed=1;Math.random=()=>((seed=seed*16807%2147483647)/2147483647)""")
            page.goto(f"http://127.0.0.1:{server.server_port}/{folder}/marine-drive.html?race=1")
            page.wait_for_function("document.querySelector('#loading').textContent.includes('ready')",polling=100)
            page.evaluate('run(1);document.querySelector("#start").click();run(92)')
            page.keyboard.down('ArrowUp')
            frames = []
            for n in [50,50,8,14,14,30]:
                if n == 8:
                    assert page.is_enabled('#swap')
                    page.evaluate('document.querySelector("#swap").click()')
                page.evaluate('n=>run(n)',n)
                frames.append(hashlib.sha256(page.evaluate("document.querySelector('#game canvas').toDataURL()").encode()).hexdigest())
            assert len(set(frames)) == 6
            results.append(frames)
            page.close()
        print(w, h, "matching frames", sum(a==b for a,b in zip(*results)))
        assert results[0] == results[1]
    browser.close()
