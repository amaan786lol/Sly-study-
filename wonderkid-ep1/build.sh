#!/bin/bash
# ./build.sh <python with numpy+soundfile>  -> out/wonderkid_ep1.mp4
set -e; PY=${1:-python3}; export OUT=${OUT:-out}; mkdir -p $OUT
$PY build_timeline.py
$PY audio.py $OUT/mix.wav & A=$!; node render.js video & V=$!; wait $A; wait $V
ffmpeg -y -v error -i $OUT/video.mp4 -i $OUT/mix.wav -af loudnorm=I=-15:TP=-1.5:LRA=14 -ar 48000 -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart $OUT/wonderkid_ep1.mp4
