#!/usr/bin/env python3
"""Split data/names.json (the source file) into small files the app loads. Run after any content change.

data/app/names.json   the list, search and flashcards (loads first)
data/app/<n>.json     everything else for one Name (loads when that Name is opened)
data/app/gems.json    al-Biqa'i notes for the Qur'an Gems page
English only: Malay fields and internal check notes stay in the source file.
"""
import json, shutil
from pathlib import Path
R = Path(__file__).resolve().parents[1]; O = R / 'data/app'
names = json.loads((R / 'data/names.json').read_text()); videos = json.loads((R / 'data/videos.json').read_text())['videos']
CORE = ('index', 'arabic', 'transliteration', 'english_meaning', 'source_type', 'proof_quran', 'proof_hadith', 'when_to_invoke', 'aqeedah_belief')
SKIP = ('bahasa_meaning', 'dhikr_usage')
shutil.rmtree(O, ignore_errors=True); O.mkdir(parents=True)
put = lambda f, d: (O / f).write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
core, gems = [], {}
for n in names:
    i = n['index']; n = {k: v for k, v in n.items() if v not in (None, '', [], {}) and not k.endswith('_ms') and k not in SKIP}
    n['field_status'] = {f: {'s': s['s']} for f, s in n['field_status'].items()}
    mine = [v for v in videos if i in v['names']]
    core.append({**{k: n[k] for k in CORE if k in n}, 'video_count': len(mine)})
    put(f'{i}.json', {**{k: v for k, v in n.items() if k not in CORE}, 'videos': mine})
    if n.get('nazm_al_durar_insight'): gems[i] = {k: v for k, v in n['nazm_al_durar_insight'].items() if k != 'quote_ar'}
put('names.json', core); put('gems.json', gems)
z = [p.stat().st_size for p in O.glob('[0-9]*.json')]
print('first file', (O / 'names.json').stat().st_size, '| gems', (O / 'gems.json').stat().st_size, '| one Name: average', sum(z) // len(z), 'largest', max(z), '| files', len(list(O.iterdir())))
