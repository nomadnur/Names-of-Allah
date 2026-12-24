#!/usr/bin/env python3
"""Copy the Arabic spelling of all 99 Names from the Amalan Harian release (24 Dec 2026).

25 Names here had a missing or misplaced shadda (e.g. #14 Al-Jabbaar, #32 Ar-Razzaaq).
Stops if any base letter differs: only vowel marks may change. No Arabic is typed by hand.
Also updates the same words where index.html has them written in. Run once.
"""
import json, unicodedata as u
from pathlib import Path
PWA = Path(__file__).resolve().parents[1]
REL = Path.home() / 'Desktop/smart-projects/ikhlas/amalan-harian-ikhlas/app/public/data/names.release.json'
rel = {int(i['id']): i['arabic'] for i in json.loads(REL.read_text())['items']}
bare = lambda s: ''.join(c for c in s if not u.combining(c))
f = PWA / 'data/names.json'; names = json.loads(f.read_text())
h = PWA / 'index.html'; html = h.read_text(); n = m = 0
for x in names:
    old, new = x['arabic'], rel[x['index']]
    assert bare(old) == bare(new), (x['index'], old, new)
    if old == new: continue
    n += 1; x['arabic'] = new
    if x['index'] != 1:
        m += html.count(f'>{old}<'); html = html.replace(f'>{old}<', f'>{new}<')
f.write_text(json.dumps(names, ensure_ascii=False, indent=2) + '\n'); h.write_text(html)
print(n, 'names updated;', m, 'places in index.html')
