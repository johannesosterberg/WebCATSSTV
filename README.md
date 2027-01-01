# WebCATSSTV

[English version](README.en.md)

SSTV im Browser: Bilder über Funk empfangen, selbst gestalten und senden. SSTV steht für „Slow Scan Television“, ein Bild braucht je nach Verfahren etwa eine halbe bis fünf Minuten. WebCATSSTV steuert dabei das Funkgerät über USB. Es unterstützt 24 Geräte mit eingebauter USB-Soundkarte von **Yaesu, Icom, Kenwood und Elecraft**. Die Steuerung wurde an einem echten Gerät bisher nur mit dem Yaesu FTX-1 benutzt, für alle anderen sind Rückmeldungen willkommen.

**[WebCATSSTV im Browser öffnen](https://johannesosterberg.github.io/WebCATSSTV/)** (Google Chrome oder Microsoft Edge auf einem Computer)

![WebCATSSTV mit einem Bild, das gerade ankommt, und dem eigenen Bild, Beispieldaten](bilder/sstv.png)

<sub>Das Bild zeigt Beispieldaten mit einem nachgebildeten Funkgerät.</sub>

## Was es kann

- **Bilder empfangen:** Die App erkennt Anfang und Verfahren von selbst und zeigt das Bild Zeile für Zeile. Wer zu spät einschaltet, bekommt den Rest des Bildes.
- **Schräge Bilder richtet sie gerade,** wenn die Uhren von Sender und Empfänger nicht genau gleich laufen.
- **Kein Verrutschen mitten im Bild:** In Chrome und Edge liest die App den Ton direkt im Takt des Funkgeräts. So entstehen keine kurzen Lücken, die den Rest des Bildes verschieben.
- **Eigene Bilder gestalten:** Foto wählen, Ausschnitt schieben, Text oben und unten. Vorlagen für CQ, Antwort und 73 füllen die Texte aus.
- **Antworten mit einem Klick:** Das empfangene Bild kommt klein in dein Bild, das Verfahren stellt sich passend ein.
- **Verfahren:** Martin 1 und 2, Scottie 1, 2 und DX, Robot 36 und 72, PD50 bis PD290
- **Bänder:** 80, 40, 20, 15 und 10 m, 2 m und 70 cm mit den üblichen SSTV-Frequenzen. Dazu die Frequenz der ISS, dort nur zum Empfangen.
- **Bildersammlung und Logbuch** bleiben im Browser gespeichert, das Logbuch speichert und lädt ADIF-Dateien.
- **Ton pegelt sich selbst ein**, Leistung und SWR stehen beim Senden neben dem Band.
- Oberfläche auf Deutsch und Englisch

Noch nicht dabei: Schwarzweiß-Verfahren, digitales SSTV (HamDRM) und das Korrigieren einzelner Bilder von Hand.

## Starten

Es gibt nichts zu installieren:

1. Öffne **[https://johannesosterberg.github.io/WebCATSSTV/](https://johannesosterberg.github.io/WebCATSSTV/)** in **Google Chrome oder Microsoft Edge** auf einem Computer. Safari und Firefox können keine seriellen Geräte ansprechen.
2. Verbinde das Funkgerät per USB mit dem Computer, wähle es oben aus und klicke auf „Verbinden“.
3. Klicke auf „Empfang starten“ und erlaube das Mikrofon mit „Bei jedem Besuch zulassen“. Gemeint ist damit der Ton des Funkgeräts. „Funkgerät einrichten“ erklärt den Rest.

GitHub liefert nur die Seite aus, danach läuft alles auf deinem Computer. Bilder, Logbuch und Einstellungen bleiben in deinem Browser. Ins Internet geht die App nur, wenn du dein Feld per Standort ermitteln lässt. Dann fragt der Browser seinen Standortdienst.

### Ohne Internet: vom eigenen Computer starten

Praktisch zum Beispiel für den Betrieb unterwegs. Dafür brauchst du zusätzlich **Python 3**.

1. Lade das Projekt herunter (grüner Knopf „Code“, dann „Download ZIP“) und entpacke es.
2. Starte es:
   - **Mac:** Doppelklick auf `WebCATSSTV starten.command`. Beim ersten Mal blockiert macOS die Datei, weil sie aus dem Internet stammt. Gib sie unter Systemeinstellungen → Datenschutz & Sicherheit frei.
   - **Windows:** Doppelklick auf `WebCATSSTV starten.bat` (nicht getestet).
   - **Linux oder von Hand:** `python3 server.py` (unter Linux nicht getestet).
3. Der Browser öffnet `http://localhost:8740/`.

**Warum braucht es dafür einen Server?** Ein Doppelklick auf die HTML-Datei reicht nicht. Bei Dateien von der Festplatte (`file://`) merkt sich Chrome die Mikrofon-Erlaubnis nicht und gibt deshalb auch die Tonausgänge nicht frei. Ohne Tonausgang kann WebCATSSTV nicht senden. Eine Webseite bekommt dauerhaft Zugriff auf Ton und USB, aber nur unter einer sicheren Adresse: `https://` wie bei der Online-Fassung oder `http://localhost` auf dem eigenen Computer. Genau dafür ist `server.py` da. Es liefert nur diese Seite aus und ist von anderen Computern nicht erreichbar.

Der Browser speichert Bilder, Logbuch und Einstellungen getrennt für jede Adresse. Die Online-Fassung und die Fassung auf deinem Computer haben also jeweils eigene Bilder und ein eigenes Logbuch. Zum Umziehen des Logbuchs klickst du in der einen auf „ADIF speichern“ und in der anderen auf „ADIF laden“. Doppelte QSOs erkennt die App.

## Funkgeräte

Aufgenommen sind nur Geräte mit eingebauter USB-Soundkarte.

| Hersteller | Geräte | Stand |
|---|---|---|
| Yaesu | FTX-1 | Steuerung am echten Gerät benutzt |
| Yaesu | FT-710, FT-991, FT-991A, FTDX10, FTDX101D, FTDX101MP | **ungetestet** |
| Icom | IC-705, IC-7100, IC-7300, IC-7300MK2, IC-7410, IC-7600, IC-7610, IC-7760, IC-7850/7851, IC-905, IC-9100, IC-9700 | **ungetestet** |
| Kenwood | TS-590S, TS-590SG, TS-890S, TS-990S | **ungetestet** |
| Elecraft | K4 | **ungetestet** |

**FTX-1:** Verbinden, Einstellen und Tonübertragung sind in den Schwester-Apps am echten Gerät benutzt. Ob ein ganzes SSTV-Bild darüber sauber hin- und herkommt, ist noch nicht bestätigt.

**QMX und QMX+ fehlen hier:** Sie messen die Tonhöhe und senden sie als Träger. Ob das bei den schnell wechselnden Tönen eines Bildes klappt, ist nicht geklärt.

„Ungetestet“ heißt: Die Befehle stammen aus Handbüchern und aus [Hamlib](https://github.com/Hamlib/Hamlib) und wurden nur mit nachgebildeten Geräten geprüft. Beginne mit Empfang und probiere das Senden zuerst mit wenig Leistung an einer Kunstantenne.

**Du hast eines dieser Geräte?** Eine Rückmeldung hilft sehr, auch wenn alles klappt. Öffne dafür ein „Issue“ mit der Vorlage „Funkgerät getestet“.

## Sicherheit beim Senden

- Gesendet wird erst, wenn „Senden freigeben“ angehakt ist. Ein Bandwechsel nimmt den Haken wieder heraus.
- Ein Bild sendet mehrere Minuten ohne Pause mit voller eingestellter Leistung. Stelle die Leistung so ein, dass dein Funkgerät das verträgt.
- Jede Sendung hat ein Zeitlimit. Antwortet das Funkgerät nicht mehr oder ist das SWR zu hoch, bricht die App ab.
- Außerhalb der Amateurfunkbänder, auf 30 m und in den Satellitenbereichen von 10 m, 2 m und 70 cm sendet die App nicht.
- Steht dein Rufzeichen nicht im Bild, fragt sie vorher nach.
- Bleib beim Senden am Gerät. Ob du auf einer Frequenz senden darfst, hängt von deiner Genehmigung ab.

## Für Entwickler

Kein Framework, keine Pakete. `python3 build.py` setzt alles zu einer einzigen HTML-Datei zusammen.

```
src/app.html             die Seite selbst, bindet alles andere ein
src/sstv-oberflaeche.js  Ablauf, Bildbearbeitung, Bildersammlung, Logbuch und Bedienung
src/sstv-decoder.js      Töne in Bilder umwandeln und umgekehrt
src/englisch.txt         englische Texte
src/gemeinsam/           Funkgeräte, Verbindung, Lautsprecher, Symbole, Sprache
docs/                    fertige Seite, von build.py erzeugt, nicht von Hand ändern
test/                    Gerätetest mit nachgebildeten Funkgeräten
server.py                liefert docs/ auf diesem Computer aus
```

- **Testen:** `test/geraetetest.html` in Chrome öffnen. Die Seite prüft alle Geräte außer dem FTX-1 und sendet nichts.
- **Neues Gerät:** Tabelle in `src/gemeinsam/geraete-tabelle.js` ergänzen, Nachbau in `test/nachgebildete-geraete.js` dazu. Innen spricht die App die CAT-Sprache des FTX-1, die Dateien `geraet-yaesu.js`, `geraet-icom.js` und `geraet-kenwood.js` übersetzen.
- **Sprache:** Die Oberfläche ist deutsch geschrieben. Die englischen Texte stehen in den Dateien `englisch.txt`, je Zeile `deutsch => englisch`.
- **Online-Fassung:** GitHub Pages liefert den Ordner `docs/` aus dem Branch `main` aus. In einer eigenen Kopie des Projekts schaltest du das unter Settings → Pages ein.

## Lizenz und Haftung

[GNU General Public License 3](LICENSE) oder neuer. © 2026–2027 Johannes Osterberg, DN9ABC. Alle Quellen stehen in [QUELLEN.md](QUELLEN.md).

Nutzung auf eigene Gefahr. Ich hafte nicht für Schäden, die durch die Nutzung entstehen, zum Beispiel an Funkgerät, Endstufe, Antenne oder Computer. Das gilt nicht bei Vorsatz oder grober Fahrlässigkeit und nicht, soweit das Gesetz eine Haftung zwingend vorschreibt.

Idee und Test: Johannes Osterberg, DN9ABC. Programmiert mit Claude Code (Claude Opus 5.6). Privates Projekt ohne Verbindung zu den Herstellern.

Vom selben Autor: [WebCATFT8](https://github.com/johannesosterberg/WebCATFT8), [WebCATJS8](https://github.com/johannesosterberg/WebCATJS8), [WebCATBandplan](https://github.com/johannesosterberg/WebCATBandplan) und [WebCATFTX1Memory](https://github.com/johannesosterberg/WebCATFTX1Memory).
