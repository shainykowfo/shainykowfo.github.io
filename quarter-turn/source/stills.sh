#!/usr/bin/env bash
# stills.sh "<shots>" <samples> <scale> <tag>
B=~/DevTools/blender/blender-5.3.1-windows-x64/blender.exe
for s in $1; do "$B" -b -P scene.py -- --shot $s --still ${5:-0.5} --samples $2 --scale $3 --tag "$4" 2>&1 | grep -E "STILL|Error|error|Traceback|line " | grep -v HIP; done
