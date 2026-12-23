#!/bin/bash
# render_all.sh timeline.json audio.wav out.mp4 [w h] : renders 12 segments, 4 at a time, resumable, then joins + muxes
set -e; TL=$1; AU=$2; OUT=$3; W=${4:-1280}; H=${5:-720}; D=${OUT%.mp4}_seg; mkdir -p $D; cd "$(dirname "$0")"
N=$(node -p "Math.round(JSON.parse(require('fs').readFileSync('$TL')).dur*24)"); K=12
for i in $(seq 0 $((K-1))); do printf "%02d %d %d\n" $i $((N*i/K)) $((N*(i+1)/K)); done |
 xargs -P 4 -L 1 bash -c '[ -f '$D'/$0.mp4 ] || node render.mjs '$TL' '$D'/$0.mp4 $1 $2 '$W' '$H
for f in $D/??.mp4; do echo "file '$f'"; done > $D/list.txt
ffmpeg -v error -y -f concat -safe 0 -i $D/list.txt -i $AU -map 0:v -map 1:a -c:v copy -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k -movflags +faststart $OUT; echo ALLDONE $OUT
