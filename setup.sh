#!/bin/bash
# One-time setup: checks Node, Python and ffmpeg, installs the kit's packages, and makes .env.
# Safe to run again. Nothing is installed outside this folder.
set -uo pipefail
cd "$(dirname "$0")"

fail=0
say() { printf '%s\n' "$*"; }
need() { command -v "$1" >/dev/null 2>&1; }

say "== Claude Story Shorts setup =="

if need node; then
  major=$(node -p 'process.versions.node.split(".")[0]')
  if [ "$major" -ge 20 ]; then say "ok    Node $(node -v)"; else say "MISS  Node 20 or newer (found $(node -v)): https://nodejs.org"; fail=1; fi
else
  say "MISS  Node.js 20 or newer: https://nodejs.org (pick the LTS installer)"; fail=1
fi

PYTHON=""
for p in python3.12 python3.11 python3.13 python3.10 python3; do
  if need "$p" && "$p" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)' 2>/dev/null; then PYTHON=$p; break; fi
done
if [ -n "$PYTHON" ]; then say "ok    $($PYTHON --version)"; else say "MISS  Python 3.10 or newer: https://www.python.org/downloads/"; fail=1; fi

if need ffmpeg; then say "ok    ffmpeg"; else say "MISS  ffmpeg: on a Mac run 'brew install ffmpeg' (https://brew.sh), else https://ffmpeg.org/download.html"; fail=1; fi

if [ "$fail" = 1 ]; then say ""; say "Install what is marked MISS, then run ./setup.sh again."; exit 1; fi

say ""; say "-- installing the video packages (npm install; a few minutes the first time)"
npm install --no-fund --no-audit || { say "npm install failed: read the lines above"; exit 1; }

say ""; say "-- installing the Python tools into .venv"
[ -x .venv/bin/python ] || "$PYTHON" -m venv .venv || { say "could not make .venv"; exit 1; }
.venv/bin/python -m pip install --quiet --upgrade pip
.venv/bin/python -m pip install --quiet -r requirements.txt || { say "pip install failed: read the lines above"; exit 1; }

if [ ! -f .env ]; then cp .env.example .env; say ""; say "-- made .env: open it and paste your ElevenLabs API key after ELEVENLABS_API_KEY="; fi

say ""; say "-- checking"
./ricks setup
status=$?
say ""
if [ "$status" = 0 ]; then
  say "Ready. Try the example:   ./ricks render 21_upside_down_cannon test"
  say "Or open Claude Code here (type: claude) and run:   /make-short <your story idea>"
else
  say "Almost there: fix the MISS lines above (usually the key in .env), then run ./ricks setup."
fi
exit "$status"
