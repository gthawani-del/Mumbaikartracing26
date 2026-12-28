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
    sheet = Image.new("RGBA", (8 * 320, 6 * 320))
    for i in range(48):
        data = page.evaluate("t=>draw(t)", i / 47)
        tile = Image.open(BytesIO(base64.b64decode(data))).resize(
            (320, 320), Image.Resampling.LANCZOS
        )
        sheet.paste(tile, (i % 8 * 320, i // 8 * 320))
    browser.close()
    server.shutdown()
    sheet.save(target, quality=92, method=4)
