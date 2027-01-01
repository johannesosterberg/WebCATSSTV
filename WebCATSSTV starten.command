#!/bin/zsh
# Doppelklick startet WebCATSSTV auf dem Mac.
cd "$(dirname "$0")" || exit 1
PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
exec python3 server.py
