#!/usr/bin/env python3
"""Baut aus den Dateien in app/ eine einzelne HTML-Datei (für das Claude-Artefakt und zum Offline-Testen).
Aufruf:  python3 werkzeuge/bauen.py [ziel.html]   (Standard: ../index.html neben dem app-Ordner)"""
import sys, re, base64, pathlib
APP = pathlib.Path(__file__).resolve().parent.parent

def bauen():
    html = (APP/'index.html').read_text(encoding='utf-8')
    html = re.sub(r'(css/style\.css)\?v=\w+', r'\1', html)
    html = re.sub(r'<!-- APP -->\n.*?<!-- /APP -->\n', '', html, flags=re.S) # installieren lässt sich nur die Seite im Netz
    css = (APP/'css/style.css').read_text(encoding='utf-8')
    skripte = re.findall(r'<script src="([^"?]+)[^"]*"', html) # Reihenfolge steht nur in index.html
    # Schriften und Symbol einbetten, die Einzeldatei hat keine Nachbardateien
    b64 = lambda p: base64.b64encode((APP/p).read_bytes()).decode()
    css = re.sub(r'url\(\.\./(fonts/[^)]+)\)', lambda m: f'url(data:font/woff2;base64,{b64(m[1])})', css)
    html = html.replace('href="icon.svg"', f'href="data:image/svg+xml;base64,{b64("icon.svg")}"')
    js = ''.join((APP/s).read_text(encoding='utf-8') for s in skripte)
    html = html.replace('<link rel="stylesheet" href="css/style.css">\n', '<style>\n' + css + '</style>\n')
    block = re.search(r'<!-- SKRIPTE -->\n.*?<!-- /SKRIPTE -->\n', html, re.S)
    # Im Artefakt läuft alles in einem Block, damit nichts im globalen Namensraum landet
    return html[:block.start()] + '<script>\n{\n' + js + '}\n</script>\n' + html[block.end():]

if __name__ == '__main__':
    ziel = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else APP.parent/'index.html'
    ziel.write_text(bauen(), encoding='utf-8')
    print('gebaut:', ziel)
