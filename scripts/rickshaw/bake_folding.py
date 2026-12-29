"""Regenerate the CPU transformation sheet from local assets with Chromium."""
import base64
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
import os
from pathlib import Path
from threading import Thread

from PIL import Image
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
target = root / "public/assets/fold-views.webp"
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(
        executable_path=os.environ.get("CHROMIUM"),
        args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    )
    page = browser.new_page(viewport={"width": 448, "height": 448})
    page.goto(f"http://127.0.0.1:{server.server_port}/scripts/rickshaw/folding.html")
    page.wait_for_function("!!window.draw")
    count = page.evaluate("window.count")
    sheet = Image.new("RGBA", (12 * 256, 13 * 256))
    preview = Image.new("RGB", (4 * 256, 3 * 256), "#545960")
    picks = [0,10,16,22,29,35,42,49,55,62,71,83]
    assert count == 156
    for i in range(count):
        data = page.evaluate("i=>draw(i)", i)
        tile = Image.open(BytesIO(base64.b64decode(data))).convert("RGBA").resize(
            (256, 256), Image.Resampling.LANCZOS
        )
        sheet.paste(tile, (i % 12 * 256, i // 12 * 256))
        if i in picks:
            j = picks.index(i)
            preview.paste(tile,(j%4*256,j//4*256),tile)
    browser.close()
    server.shutdown()
    preview.save("joints.jpg",quality=94)
    sheet.save(target, quality=89, method=4)
