#!/usr/bin/env python3
"""Build de producție (opțional): lipește CSS-ul și JS-ul din index.html în
dist/app.css + dist/app.js și generează dist/index.html cu doar 2 fișiere locale.

Sursa de adevăr pentru ordine este index.html (nu mai ții o listă separată).
Dacă ai esbuild instalat (npm i -D esbuild), fișierele sunt și minificate automat.

Folosire:  python3 tools/build.py
"""
import re, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
html = (ROOT / "index.html").read_text(encoding="utf-8")

css_tags = re.findall(r'<link rel="stylesheet" href="(css/[^"]+)">', html)
js_tags = re.findall(r'<script defer src="(js/[^"]+)"></script>', html)
if not css_tags or not js_tags:
    sys.exit("Nu am găsit fișierele locale în index.html")

if DIST.exists():
    shutil.rmtree(DIST)
DIST.mkdir()

def cat(files):
    return "\n".join((ROOT / f).read_text(encoding="utf-8") for f in files)

(DIST / "app.css").write_text(cat(css_tags), encoding="utf-8")
# ';' între fișiere: protecție dacă un fișier nu se termină cu punct și virgulă
(DIST / "app.js").write_text(";\n".join((ROOT / f).read_text(encoding="utf-8") for f in js_tags), encoding="utf-8")

esbuild = shutil.which("esbuild") or (ROOT / "node_modules/.bin/esbuild")
if esbuild and Path(str(esbuild)).exists():
    for name, kind in (("app.css", "css"), ("app.js", "js")):
        p = DIST / name
        subprocess.run([str(esbuild), str(p), "--minify", f"--loader={kind}", f"--outfile={p}", "--allow-overwrite"], check=True)
    print("minificat cu esbuild")

out = html
for t in css_tags:
    out = out.replace(f'<link rel="stylesheet" href="{t}">\n', "").replace(f'<link rel="stylesheet" href="{t}">', "")
for t in js_tags:
    out = out.replace(f'<script defer src="{t}"></script>\n', "").replace(f'<script defer src="{t}"></script>', "")
out = out.replace("</head>", '<link rel="stylesheet" href="app.css">\n</head>')
out = out.replace("</body>", '<script defer src="app.js"></script>\n</body>')
(DIST / "index.html").write_text(out, encoding="utf-8")
for extra in ("icon.png",):
    if (ROOT / extra).exists():
        shutil.copy(ROOT / extra, DIST / extra)
print("gata: dist/index.html, dist/app.css, dist/app.js")
