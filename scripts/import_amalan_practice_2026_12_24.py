#!/usr/bin/env python3
"""Bring Amalan Harian's four practice fields into this app (Nur, 24 Dec 2026).

Nur approved this on 24 Dec 2026. It replaces his 22 Dec rule for these four fields only:
when_to_invoke, dua_usage, salah_usage, dhikr_usage.

- 88 texts were rewritten from each Name's own quote and checked by a second model. They get a source line.
- The others come from the Amalan release as they are. They get NO source line.
- Fields held for scholar review (review_hold) stay hidden.
- No scholar has reviewed any of these texts.

Usage: python3 scripts/import_amalan_practice_2026_12_24.py [--write]
"""
import json
import sys
from pathlib import Path

PWA = Path(__file__).resolve().parents[1]
AMALAN = Path.home() / 'Desktop/smart-projects/ikhlas/amalan-harian-ikhlas'
NAMES = PWA / 'data/names.json'
REPORT = PWA.parent / 'project_docs/pwa/research/fixes/AMALAN_PRACTICE_IMPORT_2026-12-24.json'
FIELDS = {'when_to_invoke': ('when_to_invoke', None), 'dua_usage': ('dua_usage', None),
          'salah_usage': ('salah_usage', None), 'dhikr_usage': ('dhikr_usage_en', 'dhikr_usage_ms')}

release = {int(i['id']): i for i in json.loads((AMALAN / 'app/public/data/names.release.json').read_text())['items']}
rewritten = json.loads((AMALAN / 'data-build/review_overlay/names_repeats_2026-12-24.json').read_text())['items']
names = json.loads(NAMES.read_text())
report = {'rewritten': [], 'replaced': [], 'filled': [], 'hidden': [], 'no_release_text': []}

for name in names:
    i = name['index']
    verified = name.setdefault('verified_sources', {})
    for field, (en, ms) in FIELDS.items():
        key = f'{i}.{field}'
        rv = release[i]['fields'].get(field) or {}
        before = name.get(en) or ''
        if rv.get('status') == 'review_hold':
            name[en] = ''
            if ms:
                name[ms] = ''
            verified.pop(field, None)
            report['hidden'].append(key)
            continue
        if not rv.get('en'):
            report['no_release_text'].append(key)
            continue
        new = rv['en']
        name[en] = new
        if ms and rv.get('ms'):
            name[ms] = rv['ms']
        if key in rewritten:
            r = rewritten[key]
            assert r['en'] == new, f'{key}: release and overlay differ'
            s = r['sources'][0]
            verified[field] = {'tier': 'A-claim', 'author': s['author'], 'title': s['title'],
                               'url': s['url'], 'passage_id': '', 'quote_ar': r['quote_ar']}
            report['rewritten'].append(key)
        elif new != before:
            verified.pop(field, None)
            report['replaced' if before else 'filled'].append(key)
    # The old combined field is Malay in some rows and English in others: the app reads the split fields.
    name['dhikr_usage'] = name.get('dhikr_usage_en') or ''

report['summary'] = {k: len(v) for k, v in report.items()}
print(json.dumps(report['summary'], indent=1))
print('hidden', report['hidden'], '\nno release text', report['no_release_text'])
if '--write' in sys.argv:
    NAMES.write_text(json.dumps(names, ensure_ascii=False, indent=2) + '\n')
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=1) + '\n')
    print('written')
