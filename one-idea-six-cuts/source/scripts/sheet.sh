#!/usr/bin/env bash
# contact sheet from stills: scripts/sheet.sh <prefix> <cols>
cd "$(dirname "$0")/../out/still" && ls -v $1-*.png > /tmp/l.txt; n=$(wc -l < /tmp/l.txt); args=(); while read -r f; do args+=(-i "$f"); done < /tmp/l.txt
c=$2; r=$(( (n + c - 1) / c )); f=""; for ((i=0;i<n;i++)); do f+="[$i:v]pad=iw+8:ih+8:4:4:gray[p$i];"; done; for ((i=0;i<n;i++)); do f+="[p$i]"; done
ffmpeg -y -loglevel error "${args[@]}" -filter_complex "${f}concat=n=$n:v=1,tile=${c}x${r}" -frames:v 1 ../$1.png
