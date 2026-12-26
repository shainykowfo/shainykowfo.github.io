"""Title layers for the end card, set in the brand fonts, as transparent PNGs."""
import json, subprocess, tempfile, os
from pathlib import Path
R = Path(__file__).resolve().parent; C = json.loads((R / "brand/quarter-turn.json").read_text())["colors"]
MARK = f'<svg width="118" height="118" viewBox="-50 -50 100 100"><circle r="44" fill="none" stroke="{C["paper"]}" stroke-width="9"/><path d="M0 -44A44 44 0 0 1 44 0" fill="none" stroke="{C["red"]}" stroke-width="9"/><g transform="rotate(135)"><rect x="-13" y="-13" width="26" height="26" fill="{C["paper"]}"/></g></svg>'
L = {"mark": f'<div style="top:262px">{MARK}</div>', "name": '<div class="n" style="top:412px">Quarter<br>Turn</div>', "line": "<div class='l' style='top:690px'>We'll get it straight.</div><div class='s' style='top:764px'>Fictional brand. Rendered in Blender from code.</div>"}
for k, h in L.items():
    p = R / f"out/t/{k}.html"; p.write_text(f'''<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;800&family=Unbounded:wght@900&display=block" rel="stylesheet"><style>html,body{{margin:0;background:transparent;width:1920px;height:1080px;overflow:hidden}}div{{position:absolute;left:150px;color:{C["paper"]}}}.n{{font:900 118px/1.04 Unbounded;letter-spacing:-.035em}}.l{{font:800 46px Archivo;color:{C["yellow"]}}}.s{{font:500 25px Archivo;opacity:.72}}</style>{h}''', encoding="utf8")
    subprocess.run([r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", "--headless=new", "--disable-gpu", "--no-first-run", f"--user-data-dir={tempfile.gettempdir()}\\qt-edge", "--default-background-color=00000000", "--window-size=1920,1080", "--virtual-time-budget=8000", f"--screenshot={R / f'out/t/{k}.png'}", p.as_uri()], capture_output=True, timeout=60)
    print(k, (R / f"out/t/{k}.png").exists())
