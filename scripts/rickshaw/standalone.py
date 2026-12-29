"""Package a single entry Vite build for an offline CPU demo."""
import base64
import json
from pathlib import Path
import re

dist = Path("dist")
html = (dist / "marine-drive.html").read_text()
css, = dist.glob("assets/*.css")
js, = dist.glob("assets/*.js")
data = {p.name.split("-")[0]: "data:image/webp;base64," + base64.b64encode(p.read_bytes()).decode()
        for p in dist.glob("assets/*-views.webp") if p.stem not in ("bike-views", "building-views")}
code, count = re.subn(r'[`"]/assets/[`"]\+(\w+)\+[`"]-views.webp[`"]',
                      lambda m: json.dumps(data) + "[" + m[1] + "]", js.read_text())
assert count == 1
code = code.replace('location.href=`/`','location.reload()').replace('</script',r'<\/script')
html = re.sub('<script type="module".*?</script>',lambda m:'<script type="module">'+code+'</script>',html)
html = re.sub('<link rel="stylesheet".*?>',lambda m:'<style>'+css.read_text()+'</style>',html)
html = html.replace('href="/"','href="./Rickshaw-V4.html"').replace('href="/sea-link-cinematic/"','hidden')
html += '<!--'+Path('node_modules/three/LICENSE').read_text()+'-->'
Path("Rickshaw-V4.html").write_text(html)
