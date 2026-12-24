#!/usr/bin/env python3
"""Apply the reviewed results of the Gemini Neon + DeepSeek field check (24 Dec 2026). Run once, after apply_sources.

Inputs: research/field_check_2026-12-24/ (replies, decisions.json). Every change was reviewed before it was applied.
No scholar has checked any of this. Practice texts keep a 'requires verification' label whatever the models said.
"""
import contextlib, csv, io, json, re, sys, unicodedata as u
from collections import Counter
from pathlib import Path
PWA = Path(__file__).resolve().parents[1]; FC = PWA.parent / 'research/field_check_2026-12-24'; sys.path.insert(0, str(FC))
with contextlib.redirect_stdout(io.StringIO()):
    from compare import A, B
D = json.loads((FC / 'decisions.json').read_text()); names = json.loads((PWA / 'data/names.json').read_text()); N = {x['index']: x for x in names}
KEY = {'meaning': 'english_meaning', 'description': 'description_en', 'dhikr_usage': 'dhikr_usage_en'}
PRACTICE = ('when_to_invoke', 'dua_usage', 'salah_usage', 'dhikr_usage'); W = lambda t: ' ' + ' '.join(re.findall(r'[\u0621-\u064A]+', ''.join(c for c in t if not u.combining(c) and c != 'ـ').translate(str.maketrans('أإآ', 'ااا')))) + ' '
for k, d in D['edits'].items():
    n, f = k.split('.'); x = N[int(n)]; x[KEY.get(f, f)] = d['en']; was = x['field_status'][f]['s']
    x['field_status'][f] = {'s': 'advice' if f in PRACTICE else 'paraphrase', 'check': f"corrected 24 Dec ({d['by']}), then passed a DeepSeek support check"}
    if f == 'dhikr_usage': x['dhikr_usage'] = d['en']; x['dhikr_usage_ms'] = ''
for k, d in D['new'].items():
    n, f = k.split('.'); x = N[int(n)]; vs = x['verified_sources']
    src = next(g for g in ('meaning', 'description', 'aqeedah_belief') if g in vs and W(d['quote_ar']) in W(vs[g]['quote_ar']))
    x[KEY.get(f, f)] = d['en']; vs[f] = {'quote_ar': d['quote_ar'], 'sources': vs[src]['sources']}; x['field_status'][f] = {'s': 'advice', 'check': 'new text 24 Dec (Gemini Neon), passed a DeepSeek support check'}
    if f == 'dhikr_usage': x['dhikr_usage'] = d['en']
up = Counter()
for x in names:
    for f, s in x['field_status'].items():
        k = f"{x['index']}.{f}"
        if s['s'] == 'verify' and k not in D['edits'] and A.get(k, {}).get('verdict') == 'ok' and B.get(k, {}).get('verdict') == 'ok' and s.get('why') != 'no source quote linked':
            x['field_status'][f] = {'s': 'advice' if f in PRACTICE else 'paraphrase', 'check': 'passed two model checks 24 Dec (Gemini Neon, DeepSeek)'}; up[f] += 1
    if x.get('al_jalil_commentary'): x['al_jalil_commentary'] = re.sub(r'\b[Tt]he author (states|notes|explains)', r'Al-Jalil \1', x['al_jalil_commentary'])
print('edits', len(D['edits']), 'new', len(D['new']), 'raised after two checks', dict(up))
sit = json.loads((PWA / 'data/situations.json').read_text()); DROP = {('S01', 76), ('S01', 25), ('S10', 18), ('S03', 48), ('S05', 50), ('S07', 4), ('S16', 97)}
for s in sit['situations']:
    out = [l for l in s['names'] if (s['id'], l['index']) in DROP]; s['names'] = [l for l in s['names'] if l not in out]
    if out: s['removed_24_dec'] = out
(PWA / 'data/situations.json').write_text(json.dumps(sit, ensure_ascii=False, indent=2) + '\n'); (PWA / 'data/names.json').write_text(json.dumps(names, ensure_ascii=False, indent=2) + '\n')
# the list for the reviewer
LABEL = {'quran': "Qur'an verse, copied by script", 'hadith': 'Hadith, Arabic matched by script', 'direct': 'Direct translation', 'paraphrase': 'Paraphrased from this source', 'advice': 'Our advice, requires verification', 'verify': 'Paraphrased, requires verification'}
rows = []; T = {'proof_quran': 'proof_text', 'proof_hadith': 'proof_hadith_text'}
for x in names:
    vs = x['verified_sources']
    for f in ('meaning', 'description', 'aqeedah_belief', *PRACTICE, 'al_jalil_commentary', 'ghazali_insight', 'scholar_insight', 'linguistic_meaning', 'nazm_al_durar_insight', 'proof_quran', 'proof_hadith'):
        s = x['field_status'].get(f); v = x.get(T.get(f, KEY.get(f, f)))
        if isinstance(v, dict): v, src, q = v.get('translation_en') or v.get('note'), v.get('sources') or [{'url': v.get('turath_url')}], v.get('excerpt_ar') or v.get('quote_ar')
        elif f == 'ghazali_insight': src, q = x.get('ghazali_sources') or [], x.get('ghazali_excerpt_ar')
        elif f == 'proof_quran': src, q = [{'url': 'https://quran.com/' + x['proof_quran'].split()[-1].replace(':', '/')}] if v and x.get('proof_quran') else [], ''
        elif f == 'proof_hadith': src, q = [{'url': x.get('proof_hadith_url')}], x.get('proof_hadith_ar')
        else: src, q = vs.get(f, {}).get('sources', []), vs.get(f, {}).get('quote_ar', '')
        if s and v: rows.append([x['index'], x['transliteration'], f, LABEL[s['s']], s.get('why', ''), s.get('check', ''), v, q or '', ' '.join(y.get('url') or '' for y in src)])
        elif f in KEY or f in PRACTICE or f in ('aqeedah_belief', 'al_jalil_commentary'): rows.append([x['index'], x['transliteration'], f, 'EMPTY', 'hidden in the app: no safe text yet' , '', '', '', ''])
for s in sit['situations']:
    for l in s['names']: rows.append([l['index'], N[l['index']]['transliteration'], f"situation: {s['title']}", 'Link chosen by us, requires verification', '', '', N[l['index']].get('when_to_invoke') or '', '', ''])
with open(PWA.parent / 'project_docs/pwa/research/fixes/FIELD_AUDIT_2026-12-24.csv', 'w', newline='', encoding='utf-8-sig') as fh:
    w = csv.writer(fh); w.writerow(['No.', 'Name', 'Field', 'Status', 'What is missing', 'Last check', 'Text in the app', 'Arabic source text', 'Source link']); w.writerows(rows)
t = {}
for r in rows: t.setdefault(r[2].split(':')[0], Counter())[r[3]] += 1
for f, c in t.items(): print(f'{f:24}', dict(c))
print(len(rows), Counter(r[3] for r in rows)); print('EMPTY', [(r[0], r[2]) for r in rows if r[3] == 'EMPTY'])
