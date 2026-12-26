#!/usr/bin/env bash
# cut.sh <frames dir> <output>  — grade, titles and sound
D=$1; O=$2; i=(); f=""; for s in 1 2 3 4 5 6; do i+=(-framerate 24 -i "out/$D/$s/%04d.png"); f+="[$((s-1)):v]scale=1920:1080:flags=lanczos,setsar=1[v$s];"; done
i+=(-loop 1 -framerate 24 -t 10 -i out/t/mark.png -loop 1 -framerate 24 -t 10 -i out/t/name.png -loop 1 -framerate 24 -t 10 -i out/t/line.png -i out/sound.wav)
# glow from the highlights, gentle vignette, fine grain, then type on top
f+="[v1][v2][v3][v4][v5][v6]concat=n=6:v=1,format=gbrp,split[a][b];[b]curves=all='0/0 0.72/0 1/1',scale=480:-2,gblur=sigma=9,scale=1920:1080,format=gbrp[g];[a][g]blend=all_mode=screen:all_opacity=0.35,vignette=PI/6.5,fade=in:0:8,format=yuv444p,noise=alls=4:allf=t[m];"
f+="[6:v]format=rgba,fade=in:st=8.12:d=0.3:alpha=1[t1];[7:v]format=rgba,fade=in:st=8.25:d=0.35:alpha=1[t2];[8:v]format=rgba,fade=in:st=8.6:d=0.35:alpha=1[t3];"
f+="[m][t1]overlay=x='-40*pow(1-min(1,max(0,(t-8.12)/0.6)),3)':enable='gte(t,8)'[n1];[n1][t2]overlay=x='-60*pow(1-min(1,max(0,(t-8.25)/0.7)),3)':enable='gte(t,8)'[n2];[n2][t3]overlay=x='-40*pow(1-min(1,max(0,(t-8.6)/0.6)),3)':enable='gte(t,8)',fade=out:st=9.8:d=0.2[v]"
ffmpeg -y -loglevel error "${i[@]}" -filter_complex "$f" -map "[v]" -map 9:a -t 10 -r 24 -c:v libx264 -preset slow -crf ${3:-16} -threads 2 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -movflags +faststart "$O" && ffprobe -v error -show_entries format=duration,size -of compact "$O"
