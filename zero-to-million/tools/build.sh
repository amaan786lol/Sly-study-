#!/bin/bash
# Time, mix, render (3 workers) and join one part. usage: build.sh PART [PYTHON]
cd "$(dirname "$0")/.."; p=$1; node tools/timeline.mjs $p && ${2:-python3} tools/mix.py $p || exit 1
for k in 0 1 2; do node tools/render.cjs $p video $k 3 > out/r$p$k.log 2>&1 & done; wait
want=$(node -e "console.log(require('./out/part$p.json').shots.length)"); have=$(ls out/seg$p/*.mp4 | wc -l)
[ $want = $have ] || { echo "only $have of $want shots rendered"; tail -n3 out/r$p?.log; exit 1; }
tools/finish.sh $p
