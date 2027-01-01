# WebCATSSTV

[Deutsche Fassung](README.md)

SSTV in your browser: receive pictures by radio, design your own and send them. SSTV stands for “slow scan television”, and a picture takes roughly half a minute to five minutes depending on the mode. WebCATSSTV controls the radio over USB. It supports 24 radios with a built-in USB sound card from **Yaesu, Icom, Kenwood and Elecraft**. So far radio control has only been used with a real Yaesu FTX-1, and feedback on all the others is welcome. The user interface is available in German and English.

**[Open WebCATSSTV in your browser](https://johannesosterberg.github.io/WebCATSSTV/)** (Google Chrome or Microsoft Edge on a computer)

![WebCATSSTV with a picture coming in and the user's own picture, sample data](bilder/sstv.png)

<sub>The picture shows sample data with a simulated radio.</sub>

## What it does

- **Receive pictures:** The app recognises the start and the mode by itself and shows the picture line by line. If you tune in late, you still get the rest of the picture.
- **Straightens slanted pictures** when the clocks of transmitter and receiver do not run at exactly the same speed.
- **No jumps in the middle of a picture:** in Chrome and Edge the app reads the audio directly at the radio’s own pace. This avoids short gaps that would shift the rest of the picture.
- **Design your own pictures:** choose a photo, move the crop, add text at the top and bottom. Templates for CQ, reply and 73 fill in the texts.
- **Reply with one click:** the received picture appears as an inset in yours, and the matching mode is selected.
- **Modes:** Martin 1 and 2, Scottie 1, 2 and DX, Robot 36 and 72, PD50 to PD290
- **Bands:** 80, 40, 20, 15 and 10 m, 2 m and 70 cm with the usual SSTV frequencies, plus the ISS frequency for receiving only.
- **Picture collection and logbook** stay stored in the browser, and the logbook saves and loads ADIF files.
- **Automatic audio level**, with power and SWR shown next to the band while transmitting
- German and English user interface

Not included yet: black and white modes, digital SSTV (HamDRM), and correcting single pictures by hand.

## Getting started

There is nothing to install:

1. Open **[https://johannesosterberg.github.io/WebCATSSTV/](https://johannesosterberg.github.io/WebCATSSTV/)** in **Google Chrome or Microsoft Edge** on a computer. Safari and Firefox cannot talk to serial devices.
2. Connect the radio to the computer over USB, select it at the top and click “Connect”.
3. Click “Start receiving” and allow the microphone on every visit. This is how the browser gets the audio from the radio.

GitHub only delivers the page, everything else runs on your computer. Pictures, logbook and settings stay in your browser. The app only goes online when you let it find your grid square by location. The browser then asks its location service.

### Without internet: start it from your own computer

Useful for portable operation, for example. You also need **Python 3**.

1. Download the project (green “Code” button, then “Download ZIP”) and unpack it.
2. Start it:
   - **Mac:** double-click `WebCATSSTV starten.command`. The first time, macOS blocks the file because it comes from the internet. Allow it in System Settings → Privacy & Security.
   - **Windows:** double-click `WebCATSSTV starten.bat` (not tested).
   - **Linux or by hand:** `python3 server.py` (not tested on Linux).
3. The browser opens `http://localhost:8740/`.

**Why does this need a server?** Double-clicking the HTML file is not enough. For files on your disk (`file://`), Chrome does not remember the microphone permission and therefore does not reveal the audio outputs either. Without an audio output, WebCATSSTV cannot transmit. A web page can get lasting access to audio and USB, but only at a secure address: `https://` as in the online version, or `http://localhost` on your own computer. That is what `server.py` is for. It only serves this page and cannot be reached from other computers.

The browser keeps pictures, logbook and settings separately for each address, so the online version and the version on your computer each have their own pictures and logbook. To move the logbook, click “Save ADIF” in one and “Load ADIF” in the other. The app recognises duplicate contacts.

## Radios

Only radios with a built-in USB sound card are included.

| Manufacturer | Radios | Status |
|---|---|---|
| Yaesu | FTX-1 | control used with a real radio |
| Yaesu | FT-710, FT-991, FT-991A, FTDX10, FTDX101D, FTDX101MP | **untested** |
| Icom | IC-705, IC-7100, IC-7300, IC-7300MK2, IC-7410, IC-7600, IC-7610, IC-7760, IC-7850/7851, IC-905, IC-9100, IC-9700 | **untested** |
| Kenwood | TS-590S, TS-590SG, TS-890S, TS-990S | **untested** |
| Elecraft | K4 | **untested** |

**FTX-1:** connecting, tuning and audio have been used with a real radio in the sister apps. Whether a complete SSTV picture gets through cleanly in both directions has not been confirmed yet.

**QMX and QMX+ are missing here:** they measure the pitch of the audio and transmit it as a carrier. Whether this works with the rapidly changing tones of a picture is an open question.

“Untested” means: the commands come from manuals and from [Hamlib](https://github.com/Hamlib/Hamlib) and were only checked against simulated radios. Start with receiving, and first try transmitting at low power into a dummy load.

**Do you own one of these radios?** Feedback helps a lot, even if everything works. Please open an issue with the template “Funkgerät getestet / Radio tested”.

## Transmit safety

- Nothing is transmitted until “Enable transmit” is ticked. Changing the band clears it again.
- A picture transmits for several minutes without a pause at the full power you have set. Choose a power level your radio can handle.
- Every transmission has a time limit. If the radio stops responding or the SWR is too high, the app stops.
- The app does not transmit outside the amateur bands, on 30 m, or in the satellite segments of 10 m, 2 m and 70 cm.
- If your callsign is not in the picture, it asks first.
- Stay at the radio while transmitting. Whether you may transmit on a frequency depends on your license.

## For developers

No framework, no packages. `python3 build.py` builds a single HTML file in `docs/`. Sources are in `src/`; the SSTV encoder and decoder are in `src/sstv-decoder.js`, radios and connection in `src/gemeinsam/`. Open `test/geraetetest.html` in Chrome to check the command translation for all radios except the FTX-1 against simulated radios. Code comments are in German.

## License and liability

[GNU General Public License 3](LICENSE) or later. © 2026–2027 Johannes Osterberg, DN9ABC. All sources are listed in [QUELLEN.md](QUELLEN.md) (German).

Use at your own risk. I am not liable for damage caused by using this software, for example to the radio, amplifier, antenna or computer. This does not apply in cases of intent or gross negligence, or where the law requires liability.

Idea and testing: Johannes Osterberg, DN9ABC. Programmed with Claude Code (Claude Opus 5.6). Private project, not connected with the manufacturers.

By the same author: [WebCATFT8](https://github.com/johannesosterberg/WebCATFT8), [WebCATJS8](https://github.com/johannesosterberg/WebCATJS8), [WebCATBandplan](https://github.com/johannesosterberg/WebCATBandplan) and [WebCATFTX1Memory](https://github.com/johannesosterberg/WebCATFTX1Memory).
