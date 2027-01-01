@echo off
rem Doppelklick startet WebCATSSTV unter Windows. Braucht Python 3 von python.org.
cd /d "%~dp0"
py -3 server.py || python server.py
pause
