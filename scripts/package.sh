#!/bin/bash
# Build the upload package: only the files the live site needs. Usage: scripts/package.sh
set -euo pipefail
cd "$(dirname "$0")/.."
V=$(sed -n "s/^const CACHE_VERSION = '\(.*\)';/\1/p" sw.js)
grep -q "APP_VERSION = '$V'" js/config.js && grep -q "Beta · $V" index.html || { echo "Version mismatch: sw.js, js/config.js, index.html"; exit 1; }
OUT="dist/names-of-allah_${V}_$(date +%Y-%m-%d_%H%M)_UPLOAD"
mkdir -p "$OUT/names-of-allah/data"
rsync -a --exclude '.*' --exclude '*.backup*' index.html manifest.json sw.js css js assets "$OUT/names-of-allah/"
python3 scripts/split_data.py
rsync -a data/app "$OUT/names-of-allah/data/"
python3 - "$OUT/names-of-allah/data" <<'PY'
import json, sys
put = lambda f, d: json.dump(d, open(f'{sys.argv[1]}/{f}', 'w'), ensure_ascii=False, separators=(',', ':'))
d = json.load(open('data/situations.json')); [s.pop('removed_24_dec', None) for s in d['situations']]; put('situations.json', d)
put('videos.json', json.load(open('data/videos.json')))
PY
mkdir -p "$OUT/names-of-allah/iterations"
rsync -a iterations/iterations.css "$OUT/names-of-allah/iterations/"
for f in iterations.js scheme.js; do if grep -rq "iterations/$f" index.html js; then rsync -a "iterations/$f" "$OUT/names-of-allah/iterations/"; fi; done
(cd "$OUT" && zip -qr "../$(basename "$OUT").zip" names-of-allah)
echo "$PWD/$OUT"
