#!/bin/sh
# Arma public/soundtrack-linkedin-wrapup.mp3 desde la canción completa, a -14 LUFS
set -e
cd "$(dirname "$0")/../.."
SRC="${1:-source/digital-motions.wav}"
OUT="${2:-public/soundtrack-linkedin-wrapup.mp3}"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
uv run -q --no-project --python 3.12 --with soundfile --with scipy python scripts/audio/cut.py "$SRC" "$TMP/mix.wav"
LUFS=$(ffmpeg -hide_banner -i "$TMP/mix.wav" -af ebur128=peak=true -f null - 2>&1 | awk '/I:/{v=$2} END{print v}')
GAIN=$(awk "BEGIN{print -14-($LUFS)}")
ffmpeg -v error -y -i "$TMP/mix.wav" -af "volume=${GAIN}dB,alimiter=limit=0.89:level=false:attack=2:release=60" -ar 48000 -c:a libmp3lame -b:a 320k -map_metadata -1 "$OUT"
