#!/usr/bin/env python3
"""Startet WebCATSSTV auf diesem Computer: liefert den Ordner docs/ unter http://localhost:8740/ aus und öffnet Chrome oder Edge.
Von anderen Computern ist die Seite nicht erreichbar. Mit --still öffnet sich kein Browser."""
import os, pathlib, shutil, subprocess, sys, urllib.request, webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = 8740  # nicht ändern: Logbuch und Einstellungen hängen im Browser an dieser Adresse
URL = f'http://localhost:{PORT}/'
DOCS = pathlib.Path(__file__).resolve().parent / 'docs'


class Seite(SimpleHTTPRequestHandler):
    server_version = 'WebCATSSTV'
    sys_version = ''

    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(DOCS), **k)

    def send_head(self):
        # Nur Aufrufe dieser Adresse beantworten, damit keine fremde Webseite über einen eigenen Namen hierher gelangt
        if self.headers.get('Host') != f'localhost:{PORT}':
            self.send_error(404)
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *a):
        pass


def oeffne():
    if '--still' in sys.argv:
        return
    if sys.platform == 'darwin':
        for app in ('Google Chrome', 'Microsoft Edge', 'Chromium'):
            if subprocess.run(['open', '-a', app, URL], stderr=subprocess.DEVNULL).returncode == 0:
                return
    elif os.name == 'nt':
        for app in ('chrome', 'msedge'):
            if subprocess.run(['cmd', '/c', 'start', '', app, URL], stderr=subprocess.DEVNULL).returncode == 0:
                return
    else:
        for app in ('google-chrome', 'chromium', 'chromium-browser', 'microsoft-edge'):
            if shutil.which(app):
                subprocess.Popen([app, URL], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                return
    print('Chrome oder Edge nicht gefunden. WebCATSSTV braucht einen dieser Browser. Adresse: ' + URL)
    webbrowser.open(URL)


def laeuft_schon():
    try:
        with urllib.request.urlopen(URL, timeout=2) as r:
            return r.headers.get('Server', '').startswith('WebCATSSTV')
    except OSError:
        return False


if __name__ == '__main__':
    if not (DOCS / 'index.html').is_file():
        sys.exit('docs/index.html fehlt. Bitte zuerst build.py ausführen.')
    # Auf Windows ließe sich der Port sonst doppelt belegen
    ThreadingHTTPServer.allow_reuse_address = os.name != 'nt'
    try:
        s = ThreadingHTTPServer(('127.0.0.1', PORT), Seite)
    except OSError:
        if laeuft_schon():
            print('WebCATSSTV läuft schon, ich öffne nur die Seite.')
            oeffne()
            sys.exit()
        sys.exit(f'Der Port {PORT} ist belegt. Schließe das Programm, das ihn benutzt, und starte WebCATSSTV noch einmal.')
    print(f'WebCATSSTV läuft unter {URL}\nDieses Fenster offen lassen. Zum Beenden Fenster schließen.', flush=True)
    oeffne()
    try:
        s.serve_forever()
    except KeyboardInterrupt:
        pass
