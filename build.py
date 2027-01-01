#!/usr/bin/env python3
"""Setzt WebCATSSTV zu einer einzigen HTML-Datei zusammen: src/app.html -> docs/index.html (GitHub Pages und server.py liefern den Ordner aus).

Marken im Quelltext:  /*@@datei@@*/ in CSS und JavaScript, <!--@@datei@@--> in HTML. Der Pfad gilt ab src/. Dateien dürfen wieder Marken enthalten.
"""
import base64, pathlib, re, shutil, sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC, DOCS = ROOT / 'src', ROOT / 'docs'
# Adresse des Quelltexts für die Fußzeile. Leer: kein Link. Nach dem Hochladen: 'https://github.com/johannesosterberg/WebCATSSTV'
REPO = 'https://github.com/johannesosterberg/WebCATSSTV'
MARKE = re.compile(r'/\*@@([\w./-]+)@@\*/|<!--@@([\w./-]+)@@-->')


def lies(name, kette=()):
    if name in kette:
        sys.exit(f'{name} bindet sich selbst ein')
    p = SRC / name
    if not p.is_file():
        sys.exit(f'src/{name} fehlt (verlangt von {kette[-1] if kette else "build.py"})')
    if p.suffix == '.gz':
        return base64.b64encode(p.read_bytes()).decode()
    text = p.read_text(encoding='utf-8')
    return MARKE.sub(lambda m: lies(m[1] or m[2], (*kette, name)), text.rstrip('\n') if kette else text)


if __name__ == '__main__':
    s = lies('app.html')
    s = s.replace('<!--quelltext-->', f'<li><b>Quelltext:</b> <a href="{REPO}" target="_blank" rel="noopener">{REPO.split("//")[-1]}</a></li>' if REPO else '')
    DOCS.mkdir(exist_ok=True)
    (DOCS / 'index.html').write_text(s, encoding='utf-8')
    (DOCS / '.nojekyll').touch()
    shutil.copyfile(ROOT / 'LICENSE', DOCS / 'LICENSE.txt')
    print(f'docs/index.html  {len(s.encode()) / 1000:.0f} kB')
