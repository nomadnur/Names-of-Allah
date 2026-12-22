#!/usr/bin/env python3
"""Bring Amalan Harian's most-checked Names content into this app (Nur, 22 Dec 2026).

Rule: copy a field ONLY when the 21 Dec audit checked it strongly. Everything else keeps today's text.

Copied (text from Amalan's final release, names.release.json):
  - Tier A: basis 'sourced' (traced to a named classical passage; Arabic quote script-checked)
            AND the second model fully supports it (ds_support 'yes').
  - Tier A-claim: rewritten or trimmed after a claim-by-claim check on 21 Dec
            (Claude check / Neon check / Neon second check / two-model claim check).
  - Proof verses fixed by script from the Qur'an text (names_source_fixes.json -> proof_verse).
  - Arabic vowel marks fixed by script from the Qur'an word (arabic_from_quran / arabic_from_review).
Hidden (set empty, so the app does not show it):
  - Fields Amalan holds for scholar review (status review_hold). Exception: the meaning line stays.
Not copied:
  - Tier B ('suggested' basis, or only partly supported): today's text stays.
  - Ghazali and scholar insights: this app already has the 14 Dec literal translations with sources.
  - Zikir and hadith content: not related to this app.

Usage: python3 scripts/import_amalan_verified.py [--write]
"""
import json
import sys
from pathlib import Path

PWA = Path(__file__).resolve().parents[1]
AMALAN = Path.home() / 'Desktop/smart-projects/ikhlas/amalan-harian-ikhlas'
RELEASE = AMALAN / 'app/public/data/names.release.json'
OVERLAY = AMALAN / 'data-build/review_overlay/names_v2.json'
FIXES = AMALAN / 'data-build/review_overlay/names_source_fixes.json'
NAMES = PWA / 'data/names.json'
REPORT = PWA.parent / 'project_docs/pwa/research/fixes/AMALAN_IMPORT_2026-12-22.json'

# Amalan field -> (PWA English key, PWA BM key or None)
FIELD_MAP = {
    'meaning': ('english_meaning', 'bahasa_meaning'),
    'description': ('description_en', 'description_ms'),
    'aqeedah_belief': ('aqeedah_belief', None),
    'al_jalil_commentary': ('al_jalil_commentary', None),
    'when_to_invoke': ('when_to_invoke', None),
    'dua_usage': ('dua_usage', None),
    'salah_usage': ('salah_usage', None),
    'dhikr_usage': ('dhikr_usage_en', 'dhikr_usage_ms'),
}
CLAIM_CHECKS = ('Claude check 21 Dec', 'Neon check 21 Dec', 'Neon second check 21 Dec', 'Two-model claim check passed')


def tier(row):
    if row.get('hold'):
        return 'held'
    claim = str(row.get('check', '')).startswith(CLAIM_CHECKS)
    if row.get('basis') == 'sourced' and (row.get('ds_support') == 'yes' or claim):
        return 'A'
    if claim:
        return 'A-claim'
    return 'B'


def main(write):
    release = {it['id']: it for it in json.loads(RELEASE.read_text())['items']}
    overlay = json.loads(OVERLAY.read_text())
    overlay.pop('_about', None)
    fixes = json.loads(FIXES.read_text())
    names = json.loads(NAMES.read_text())

    report = {'source': {'release': str(RELEASE), 'built_at': json.loads(RELEASE.read_text()).get('built_at')},
              'copied': [], 'hidden': [], 'kept_meaning_held': [], 'proof_fixed': [], 'arabic_fixed': []}

    for name in names:
        nid = str(name['index'])
        rel = release[nid]
        verified = name.get('verified_sources', {})

        for field, (en_key, ms_key) in FIELD_MAP.items():
            row = overlay.get(f'{nid}.{field}')
            rv = rel['fields'].get(field)
            if not row or not isinstance(rv, dict):
                continue
            t = tier(row)
            if rv.get('status') == 'review_hold' or t == 'held':
                if field == 'meaning':
                    report['kept_meaning_held'].append(nid)
                    continue
                name[en_key] = ''
                if ms_key:
                    name[ms_key] = ''
                verified.pop(field, None)
                report['hidden'].append({'id': int(nid), 'field': field, 'reason': rv.get('hold_reason', '')})
                continue
            if t not in ('A', 'A-claim') or not rv.get('en'):
                continue
            before = name.get(en_key)
            name[en_key] = rv['en']
            if ms_key and rv.get('ms'):
                name[ms_key] = rv['ms']
            src = row.get('source') or {}
            verified[field] = {
                'tier': t,
                'author': src.get('author', ''),
                'title': src.get('title', ''),
                'url': src.get('url', ''),
                'passage_id': row.get('pid', ''),
                'quote_ar': row.get('quote_ar', ''),
            }
            report['copied'].append({'id': int(nid), 'field': field, 'tier': t, 'changed': before != rv['en']})

        if nid in fixes.get('proof_verse', {}):
            for f in ('proof_quran', 'proof_text'):
                v = rel['fields'].get(f)
                if isinstance(v, dict) and v.get('en') and v.get('status') != 'review_hold':
                    name[f] = v['en']
            report['proof_fixed'].append({'id': int(nid), 'verse': fixes['proof_verse'][nid]})

        if nid in fixes.get('arabic_from_quran', {}) or nid in fixes.get('arabic_from_review', {}):
            if name['arabic'] != rel['arabic']:
                report['arabic_fixed'].append({'id': int(nid), 'old': name['arabic'], 'new': rel['arabic']})
                name['arabic'] = rel['arabic']

        if verified:
            name['verified_sources'] = verified

    summary = {
        'copied_fields': len(report['copied']),
        'copied_text_changed': sum(1 for c in report['copied'] if c['changed']),
        'hidden_fields': len(report['hidden']),
        'proof_fixed': len(report['proof_fixed']),
        'arabic_fixed': len(report['arabic_fixed']),
    }
    by_field = {}
    for c in report['copied']:
        by_field[c['field']] = by_field.get(c['field'], 0) + 1
    summary['copied_by_field'] = by_field
    report['summary'] = summary
    print(json.dumps(summary, ensure_ascii=False, indent=1))
    print('hidden:', [f"#{h['id']} {h['field']}" for h in report['hidden']])
    print('meaning kept although held:', report['kept_meaning_held'])

    if write:
        NAMES.write_text(json.dumps(names, ensure_ascii=False, indent=2) + '\n')
        REPORT.parent.mkdir(parents=True, exist_ok=True)
        REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=1) + '\n')
        print('written:', NAMES, REPORT)


if __name__ == '__main__':
    main('--write' in sys.argv)
