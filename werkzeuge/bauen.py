#!/usr/bin/env python3
"""Baut aus den Dateien in app/ eine einzelne HTML-Datei (für das Claude-Artefakt und zum Offline-Testen).
Aufruf:  python3 werkzeuge/bauen.py [ziel.html]   (Standard: ../index.html neben dem app-Ordner)"""
import sys, re, pathlib
APP = pathlib.Path(__file__).resolve().parent.parent
SKRIPTE = ['js/balance.js', 'js/daten.js', 'js/fans.js', 'js/engine.js', 'js/ui-fans.js', 'js/ui.js']

def bauen():
    html = (APP/'index.html').read_text(encoding='utf-8')
    css = (APP/'css/style.css').read_text(encoding='utf-8')
    js = ''.join((APP/s).read_text(encoding='utf-8') for s in SKRIPTE)
    html = html.replace('<link rel="stylesheet" href="css/style.css">\n', '<style>\n' + css + '</style>\n')
    block = re.search(r'<!-- SKRIPTE -->\n.*?<!-- /SKRIPTE -->\n', html, re.S)
    # Im Artefakt läuft alles in einem Block, damit nichts im globalen Namensraum landet
    return html[:block.start()] + '<script>\n{\n' + js + '}\n</script>\n' + html[block.end():]

if __name__ == '__main__':
    ziel = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else APP.parent/'index.html'
    ziel.write_text(bauen(), encoding='utf-8')
    print('gebaut:', ziel)
