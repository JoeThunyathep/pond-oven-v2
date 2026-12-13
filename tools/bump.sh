#!/bin/bash
# tools/bump.sh 20261214r22 : the cache version is one string everywhere (a mix would load modules twice)
set -e; cd "$(dirname "$0")/.."; OLD=$(grep -o '20[0-9]*r[0-9]*' js/config.js | head -1)
grep -rl "$OLD" index.html privacy.html js css | xargs perl -pi -e "s/$OLD/$1/g"; echo "$OLD -> $1"; grep -rhoE "\?v=20[0-9]+r[0-9]+" index.html js css privacy.html | sort | uniq -c
