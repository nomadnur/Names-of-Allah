#!/usr/bin/env python3
"""Attach a source and an honest status to every text field (Nur, 24 Dec 2026). No model is used here.

Status per field (names.json -> field_status[field].s):
  direct      our literal translation of an Arabic passage; passage found on the linked page
  quran       verse copied by script from the Saheeh International text
  hadith      Arabic matched to the hadith; the English is a booklet or dataset translation
  paraphrase  our wording; a second check found the linked Arabic quote supports it
  advice      practice advice written by us from a linked quote; the scholar does not say it himself
  verify      our wording; support is partial, missing or not checked
Also swaps description / belief / al-Jalil texts for the Amalan Harian release texts, which have quotes.
Report: project_docs/pwa/research/fixes/FIELD_AUDIT_2026-12-24.csv
"""
import csv, difflib, json, re, sys, unicodedata as u
from collections import Counter
from pathlib import Path
PWA = Path(__file__).resolve().parents[1]; A = Path.home() / 'Desktop/smart-projects/ikhlas/amalan-harian-ikhlas'
OV = A / 'data-build/review_overlay'; J = lambda p: json.loads(Path(p).read_text())
names = J(PWA / 'data/names.json'); rel = {int(i['id']): i['fields'] for i in J(A / 'app/public/data/names.release.json')['items']}
checked = J(OV / 'names_v2.json'); rewritten = J(OV / 'names_repeats_2026-12-24.json')['items']; newquote = J(OV / 'meaning_quotes_2026-12-24.json')['items']
nazm = J(OV / 'glm_2026-12-24.json')['nazm']; hadith = J(OV / 'names_hadith_2026-12-24.json')['items']; quotes = J(PWA / 'data-sources/quote_recheck_2026-12-24.json')
sahih = {f"{s['number']}:{a['numberInSurah']}": a['text'] for s in J(A / 'data-build/sources/quran/en.sahih.json')['data']['surahs'] for a in s['ayahs']}
CLAIM = ('Claude check 21 Dec', 'Neon check 21 Dec', 'Neon second check 21 Dec: apply', 'Two-model claim check passed')
FIELDS = {'meaning': 'english_meaning', 'description': 'description_en', 'aqeedah_belief': 'aqeedah_belief', 'al_jalil_commentary': 'al_jalil_commentary',
          'when_to_invoke': 'when_to_invoke', 'dua_usage': 'dua_usage', 'salah_usage': 'salah_usage', 'dhikr_usage': 'dhikr_usage_en'}
ADVICE = ('when_to_invoke', 'dua_usage', 'salah_usage', 'dhikr_usage')
HREF = {'82': 'Sahih Muslim 91', '83': "Jami' at-Tirmidhi 2799", '85': 'Sunan Abi Dawud 1488', '87': 'Sahih Muslim 2593', '88': 'Sahih Muslim 487', '89': 'Sunan Abi Dawud 4806',
        '90': 'Sahih al-Bukhari 5743', '91': 'Sahih Muslim 1015', '92': 'Sunan Abi Dawud 3451', '93': 'Sunan Abi Dawud 3451', '94': 'Sahih al-Bukhari 1120', '95': 'Sahih al-Bukhari 1120',
        '97': 'Sahih al-Bukhari 3116', '98': 'Sunan Abi Dawud 1495', '99': 'Sahih Muslim 2677'}
def piece(ref, a, b):
    """Copy the hadith's own Arabic from phrase a to phrase b. Matching ignores vowel marks; the copy keeps them."""
    t = J(PWA / f'data-sources/h_ara-{ref}.json')['hadiths'][0]['text']; idx = [i for i, c in enumerate(t) if not u.combining(c)]
    bare = lambda s: ''.join(c for c in s if not u.combining(c)); bt = ''.join(t[i] for i in idx)
    i = bt.index(bare(a)); j = bt.index(bare(b), i) + len(bare(b)); end = idx[j] if j < len(idx) else len(t)
    return re.sub(r'\s+', ' ', t[idx[i]:end]).strip()
def en_has(ref, s):
    assert s in J(PWA / f'data-sources/h_eng-{ref}.json')['hadiths'][0]['text'], s; return s
rows = []; n_swap = Counter()
def row(i, t, f, s, why='', src='', text=''): rows.append([i, t, f, s, why, src, text])
for x in names:
    i = x['index']; I = str(i); T = x['transliteration']; st = x['field_status'] = {}; vs = x['verified_sources'] = {}
    def put(f, s, why='', src='', text=''): st[f] = {'s': s, **({'why': why} if why else {})}; row(i, T, f, s, why, src, text)
    for f, k in FIELDS.items():
        key = f'{I}.{f}'; rv = rel[i].get(f) or {}; o = checked.get(key) or {}; q = quotes.get(key)
        if f in ('description', 'aqeedah_belief', 'al_jalil_commentary') and rv.get('en') and rv.get('status') != 'review_hold' and x.get(k) != rv['en']:
            x[k] = rv['en']; n_swap[f] += 1
        text = x.get(k) or ''
        if not text: row(i, T, f, 'EMPTY', 'held back: no safe text yet' if rv.get('status') == 'review_hold' else 'never written'); continue
        good = q and q['score'] >= .95 and not q['miss']
        if q: vs[f] = {'quote_ar': q['quote'], 'sources': [{a: s.get(a) for a in ('author', 'title', 'volume', 'page', 'url')} for s in q['sources']]}
        url = ' '.join(s['url'] or '' for s in q['sources']) if q else ''
        same = key in rewritten or difflib.SequenceMatcher(None, o.get('en') or '', text).ratio() >= .93
        ok = key in rewritten or str(o.get('check') or '').startswith(CLAIM) or (o.get('ds_support') == 'yes' and not (f == 'meaning' and I in newquote))
        if not q: put(f, 'verify', 'no source quote linked', '', text)
        elif not good: put(f, 'verify', 'quote not fully matched on the linked page', url, text)
        elif not same: put(f, 'verify', 'wording changed after the last check', url, text)
        elif not ok: put(f, 'verify', 'quote replaced 24 Dec, not rechecked' if f == 'meaning' and I in newquote else 'the quote supports only part of this text: ' + str(o.get('ds_reason') or '') if o.get('ds_support') == 'partly' else 'the check found no clear support: ' + str(o.get('ds_reason') or ''), url, text)
        elif f in ADVICE: put(f, 'advice', '', url, text)
        else: put(f, 'paraphrase', '', url, text)
    # literal translations
    for f in ('ghazali_insight', 'scholar_insight', 'linguistic_meaning'):
        v = x.get(f)
        if not v: continue
        src = x.get('ghazali_sources') if f == 'ghazali_insight' else v.get('sources')
        put(f, 'direct' if src else 'verify', '' if src else 'no source', ' '.join(s['url'] for s in src or []), v if isinstance(v, str) else v.get('translation_en'))
    # al-Biqa'i
    v = x.get('nazm_al_durar_insight')
    if v:
        g = nazm[I]; m = re.match(r'(\d+:\d+)', v.get('ayah') or '')
        if not g['show']: x['nazm_al_durar_insight'] = None; row(i, T, 'nazm_al_durar_insight', 'EMPTY', 'hidden: the linked page does not discuss this Name')
        else:
            if g['en_fixed']: v['note'] = g['en_fixed']
            v['quote_ar'] = g['quote']
            if m and m[1] == v['ayah'].strip(): v['ayah_translation'] = sahih[m[1]]
            put('nazm_al_durar_insight', 'verify' if g['en_fixed'] else 'paraphrase', 'text corrected 24 Dec from the page; needs a second check' if g['en_fixed'] else '', v['turath_url'], v['note'])
    # Qur'an
    if x.get('proof_quran'):
        if i == 37: x['proof_quran'] = 'Surah At-Taghaabun 64:17'
        if i == 30: x['proof_quran'] = 'Surah Ar-Rahman 55:1'
        ref = re.search(r'(\d+:\d+)$', x['proof_quran'].strip()).group(1); x['proof_text'] = sahih[ref]
        put('proof_quran', 'quran', '', 'https://quran.com/' + ref.replace(':', '/'), x['proof_text'])
    for r in x.get('secondary_quran_refs') or []: r['translation'] = sahih[r['verse_key']]; row(i, T, 'secondary_quran_ref ' + r['verse_key'], 'quran', '', 'https://quran.com/' + r['verse_key'].replace(':', '/'), r['translation'])
    # hadith
    if x.get('proof_hadith') or I in hadith:
        if I in hadith:
            h = hadith[I]; x.update(proof_hadith=HREF[I], proof_hadith_url=h['url'], proof_hadith_ar=h['ar'], proof_hadith_grade=h['grade'], proof_hadith_text=x['proof_text'])
        elif i == 84: x.update(proof_hadith='Sunan Abi Dawud 4955', proof_hadith_grade='Sahih', proof_hadith_ar=piece('abudawud-4955', 'إِنَّ اللَّهَ هُوَ', 'وَإِلَيْهِ الْحُكْمُ'), proof_hadith_text=en_has('abudawud-4955', 'Allah is the judge (al-Hakam), and to Him judgment belongs.'))
        elif i == 86: x.update(proof_hadith="Sunan an-Nasa'i 1045", proof_hadith_grade='Sahih', proof_hadith_ar=piece('nasai-1045', 'فَأَمَّا الرُّكُوعُ', 'فِيهِ الرَّبَّ'), proof_hadith_text=en_has('nasai-1045', 'As for bowing, glorify the Lord therein'))
        else: x['proof_hadith_text'] = x['proof_text']
        if i == 96: put('proof_hadith', 'verify', 'no primary source linked yet; the grading is quoted from a booklet', '', x['proof_hadith_text'])
        elif x.get('proof_hadith_grade') == "Da'if": put('proof_hadith', 'verify', "graded weak (da'if) by four graders", x['proof_hadith_url'], x['proof_hadith_text'])
        else: put('proof_hadith', 'hadith', '', x['proof_hadith_url'], x['proof_hadith_text'])
sit = J(PWA / 'data/situations.json'); by = {x['index']: x for x in names}
for s in sit['situations']:
    for l in s['names']: row(l['index'], by[l['index']]['transliteration'], 'situation ' + s['id'] + ': ' + s['title'], 'verify', 'link chosen by us; no scholar source', '', by[l['index']].get('when_to_invoke') or '')
if '--write' in sys.argv:
    (PWA / 'data/names.json').write_text(json.dumps(names, ensure_ascii=False, indent=2) + '\n')
    with open(PWA.parent / 'project_docs/pwa/research/fixes/FIELD_AUDIT_2026-12-24.csv', 'w', newline='', encoding='utf-8-sig') as fh:
        w = csv.writer(fh); w.writerow(['No.', 'Name', 'Field', 'Status', 'What is missing', 'Source link', 'Text in the app']); w.writerows(rows)
print('texts swapped', dict(n_swap)); c = {}
for r in rows: c.setdefault(r[2].split(' ')[0], Counter())[r[3]] += 1
for f, v in c.items(): print(f'{f:24}', dict(v))
print('ALL', Counter(r[3] for r in rows)); print(Counter(re.sub(':.*', '', r[4]) for r in rows if r[3] == 'verify')); print('empty', [(r[0], r[2], r[4]) for r in rows if r[3] == 'EMPTY' and 'held' in r[4]])
