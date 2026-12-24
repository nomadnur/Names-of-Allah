#!/bin/bash
# Build the upload package: only the files the live site needs. Usage: scripts/package.sh
set -euo pipefail
cd "$(dirname "$0")/.."
V=$(sed -n "s/^const CACHE_VERSION = '\(.*\)';/\1/p" sw.js)
grep -q "APP_VERSION = '$V'" js/config.js && grep -q "Beta · $V" index.html || { echo "Version mismatch: sw.js, js/config.js, index.html"; exit 1; }
OUT="dist/names-of-allah_${V}_$(date +%Y-%m-%d_%H%M)_UPLOAD"
mkdir -p "$OUT/names-of-allah/data"
rsync -a --exclude '.*' --exclude '*.backup*' index.html manifest.json sw.js css js assets "$OUT/names-of-allah/"
# English only for this release: leave the Malay fields out of the package (they stay in data/names.json)
python3 - "$OUT/names-of-allah/data/names.json" <<'PY'
import json, sys
names = json.load(open('data/names.json'))
names = [{k: v for k, v in n.items() if not k.endswith('_ms') and k != 'bahasa_meaning'} for n in names]
for n in names:  # internal check notes stay out of the public file
    n['field_status'] = {f: {'s': s['s']} for f, s in n['field_status'].items()}
json.dump(names, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1)
PY
python3 -c "import json,sys; d=json.load(open('data/situations.json')); [s.pop('removed_24_dec',None) for s in d['situations']]; json.dump(d,open(sys.argv[1],'w'),ensure_ascii=False,indent=1)" "$OUT/names-of-allah/data/situations.json"
rsync -a data/videos.json "$OUT/names-of-allah/data/"
mkdir -p "$OUT/names-of-allah/iterations"
rsync -a iterations/iterations.css "$OUT/names-of-allah/iterations/"
for f in iterations.js scheme.js; do if grep -rq "iterations/$f" index.html js; then rsync -a "iterations/$f" "$OUT/names-of-allah/iterations/"; fi; done
(cd "$OUT" && zip -qr "../$(basename "$OUT").zip" names-of-allah)
echo "$PWD/$OUT"
