#!/bin/bash
# run inside an episode folder: ../wonderkid-ep1/build.sh <python with numpy+soundfile> [shot names to re-render]  -> $OUT/$(basename "$PWD" | tr - _).mp4
# Finished shots are cached in $OUT/seg; new voice timings re-render on their own, drawing changes need the shot named (or delete seg).
set -e; PY=${1:-python3}; shift || true; export OUT=${OUT:-out}; mkdir -p $OUT
E=$(dirname "$(realpath "$0")"); $PY $E/build_timeline.py
$PY $E/audio.py $OUT/mix.wav & A=$!; node $E/render.js video "$@" & V=$!; wait $A; wait $V
ffmpeg -y -v error -i $OUT/video.mp4 -i $OUT/mix.wav -af loudnorm=I=-15:TP=-1.5:LRA=14,aresample=48000,alimiter=limit=0.79:level=false -ar 48000 -c:v copy -c:a aac -b:a 160k -shortest -movflags +faststart $OUT/$(basename "$PWD" | tr - _).mp4
