#!/usr/bin/env python3
"""Hängt an Skripte und Stil in index.html eine Kennung aus ihrem Inhalt, damit nach einem Update keine alten Dateien aus dem Zwischenspeicher kommen.
Aufruf vor jeder Veröffentlichung:  python3 werkzeuge/version.py   (nur prüfen: --pruefen)"""
import sys, re, hashlib, pathlib
APP = pathlib.Path(__file__).resolve().parent.parent
SEITE = APP/'index.html'

def kennung(m):
    return f'{m[1]}{m[2]}?v={hashlib.sha256((APP/m[2]).read_bytes()).hexdigest()[:10]}"'

alt = SEITE.read_text(encoding='utf-8')
neu = re.sub(r'((?:src|href)=")((?:js|css)/[^"?]+)(?:\?v=\w+)?"', kennung, alt)
if '--pruefen' in sys.argv:
    print('aktuell' if alt == neu else 'veraltet, bitte werkzeuge/version.py aufrufen')
    sys.exit(alt != neu)
SEITE.write_text(neu, encoding='utf-8')
print('Kennungen aktualisiert' if alt != neu else 'Kennungen waren aktuell')
