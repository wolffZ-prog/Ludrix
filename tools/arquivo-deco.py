#!/usr/bin/env python3
"""Gera os SVGs decorativos (linhas finas deslocadas + barras diagonais) da face Arquivo
e grava como data-URI em src/renderer/themes/arquivo/deco.css (escuro e claro)."""
import urllib.parse, pathlib

def deco(stroke, sop, bar, bop, scan, seed=4):
    lines = ''.join(f'<path d="M-100 {y}H1400"/>' for y in range(0, 800, 7))
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice">'
           f'<defs><filter id="w" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="turbulence" baseFrequency=".004 .02" numOctaves="2" seed="{seed}"/>'
           f'<feDisplacementMap in="SourceGraphic" scale="60"/></filter>'
           f'<pattern id="s" width="1" height="4" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="{scan}"/></pattern></defs>'
           f'<g filter="url(#w)" opacity="{sop}" stroke="{stroke}" stroke-width=".6" fill="none">{lines}</g>'
           f'<rect width="1280" height="800" fill="url(#s)"/>'
           f'<g fill="{bar}" opacity="{bop}"><path d="M60 560h120l-110 110h-70v-40z"/><path d="M230 560h150l-200 200h-150z"/>'
           f'<path d="M430 560h60l-200 200h-60z"/><path d="M540 560h150l-200 200h-150z"/><path d="M60 470h50l-50 50z"/></g></svg>')
    return 'url("data:image/svg+xml,' + urllib.parse.quote(svg, safe="=:/ '();,.-%") .replace("'", '%27') + '")'

dark = deco('#dfe3e8', '.16', '#5a5f66', '.85', 'rgba(255,255,255,.07)')
light = deco('#15181d', '.11', '#9aa0a8', '.55', 'rgba(0,0,0,.04)')
root = pathlib.Path(__file__).resolve().parents[1] / 'src/renderer/themes/arquivo'
DARK = """:root{
  --bg:#1a1d22;
  --bg2:#22262c;
  --panel:#1f2329;
  --card:#262a31;
  --card2:#2d3239;
  --line:rgba(255,255,255,.1);
  --line2:rgba(255,255,255,.22);
  --text:#eef0f3;
  --muted:#c7ccd4;
  --muted2:#8a919c;
  --green:#8fd3a0;
  --green2:#5fb374;
  --red:#ff7a6e;
  --amber:#ffb347;
  --shadow:0 24px 60px -30px rgba(0,0,0,.8);
  --glow1:transparent;
  --glow2:transparent;
  --glow3:transparent;
  --ph-from:#262a31;
  --ph-to:#1c1f25;
  --img-fade:rgba(26,29,34,.95);
  --logo-bg:#eef0f3;
  --mono:#eef0f3;
  --mono2:#c7ccd4;
  color-scheme:dark;
  --arq-deco:%s;
}
"""
LIGHT = """:root{
  --bg:#e9e6e1;
  --bg2:#f3f1ed;
  --panel:#f6f4f0;
  --card:#ffffff;
  --card2:#efece7;
  --line:rgba(21,24,29,.12);
  --line2:rgba(21,24,29,.26);
  --text:#15181d;
  --muted:#3c424b;
  --muted2:#6a717c;
  --green:#1f8a52;
  --green2:#166b3f;
  --red:#c8382c;
  --amber:#9a6200;
  --shadow:0 24px 60px -30px rgba(20,24,30,.35);
  --glow1:transparent;
  --glow2:transparent;
  --glow3:transparent;
  --ph-from:#efece7;
  --ph-to:#e2ded8;
  --img-fade:rgba(233,230,225,.95);
  --logo-bg:#15181d;
  --mono:#15181d;
  --mono2:#3c424b;
  color-scheme:light;
  --arq-deco:%s;
}
"""
(root/'dark.css').write_text(DARK % dark, encoding='utf8')
(root/'light.css').write_text(LIGHT % light, encoding='utf8')
print('ok', (root/'dark.css').stat().st_size, (root/'light.css').stat().st_size)
