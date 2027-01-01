# Quellen und fremde Bestandteile

WebCATSSTV steht unter der [GNU General Public License 3](LICENSE) oder neuer. Programmiert hat es eine KI (Claude Code mit Claude Opus 5.6) nach Ideen und Tests von Johannes Osterberg, DN9ABC.

## Enthaltene fremde Daten und Tabellen

| Bestandteil | Herkunft | Lizenz | Wo |
|---|---|---|---|
| Befehle und Umrechnungen der Funkgeräte, SWR- und S-Meter-Stützwerte | [Hamlib](https://github.com/Hamlib/Hamlib), © Frank Singleton, Stephane Fillod, Nate Bargmann N0NB, Terry Embry, Michael Black W9MDB, Mikael Nousiainen OH3BHX, David Fannin KK6DF, Jeremy Miller KO4SSD, Juergen Rinas, Alessandro Zummo, J. Watson und weitere, für das FTX-1 © 2025 Terrell Deppe KJ5HST | LGPL 2.1 oder neuer, hier nach deren Abschnitt 3 unter der GPL weitergegeben | `src/gemeinsam/geraet-*.js` |

Der Programmcode für Bilderzeuger, Decoder, Übersetzer und Oberfläche ist für dieses Projekt neu geschrieben.

## Nachgeschlagen

- **SSTV:** JL Barber N7CXI, [„Proposal for SSTV Mode Specifications“](https://www.darc.de/fileadmin/filemounts/distrikte/q/ortsverbaende/01/images/SSTV/Dayton_Paper.pdf) („Dayton Paper“), Zeiten abgeglichen mit [colaclanth/sstv](https://github.com/colaclanth/sstv)
- **CAT-Befehle des FTX-1:** Yaesu, „FTX-1 CAT Operation Reference Manual“ (2507-B), ergänzt um Antworten eines echten Geräts
- **Andere Geräte:** CAT- und CI-V-Handbücher von Yaesu und Icom, Gerätedateien von [wfview](https://wfview.org/) für IC-705, IC-7610 und IC-7760
- **Frequenzen:** [Bandpläne der IARU Region 1](https://www.iaru-r1.org/reference/band-plans/), vereinfacht. In Deutschland gelten zusätzlich eigene Regeln.

## Nur zum Testen benutzt, nicht enthalten

Aufnahmen aus [PicoSSTV](https://github.com/dawsonjon/PicoSSTV), [libsstv](https://github.com/rimio/libsstv) und [sstv_decoder](https://github.com/davidhoness/sstv_decoder).

Die Motive in den Beispielbildern sind gezeichnet und zeigen keine echten Funkbilder.

Produktnamen gehören den jeweiligen Herstellern.
