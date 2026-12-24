#!/bin/bash
# Join rendered segments with the mixed audio. usage: finish.sh PART
set -e; cd "$(dirname "$0")/.."; p=$1; for f in out/seg$p/*.mp4; do echo "file 'seg$p/$(basename $f)'"; done > out/list$p.txt
ffmpeg -y -v error -f concat -safe 0 -i out/list$p.txt -i out/part$p.wav -map 0:v -map 1:a -c:v copy -af "volume=7.5dB,aresample=192000,alimiter=limit=0.72:attack=2:release=60:level=false,aresample=48000" -ar 48000 -c:a aac -b:a 192k -movflags +faststart out/ZeroToAMillion_Ep1_Part$p.mp4
ffprobe -v error -show_entries stream=codec_type,duration,nb_frames -of csv=p=0 out/ZeroToAMillion_Ep1_Part$p.mp4; ls -lh out/*Part$p.mp4
