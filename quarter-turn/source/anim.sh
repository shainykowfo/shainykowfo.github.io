#!/usr/bin/env bash
# anim.sh "<shots>" <samples> <scale> <out dir> [size]  — resumes where it stopped
B=~/DevTools/blender/blender-5.3.1-windows-x64/blender.exe
for s in $1; do "$B" -b -P scene.py -- --shot $s --samples $2 --scale $3 --out $4 --size ${5:-1920x1080} 2>&1 | grep -E "FRAME|Error|Traceback" | grep -v HIP; done; echo ANIM-END
