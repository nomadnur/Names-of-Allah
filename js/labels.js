/**
 * One place that says what each text is and where it came from.
 * Rule (Nur, 25 Dec 2026): any text without an explicit reference is labelled "Inferred, pending review".
 * A text with no recorded status is treated as inferred, so nothing can appear unlabelled.
 */
import { getScholar, getBook } from './scholars.js';

export const STATUS_TEXT = {
  direct: 'Direct translation',
  paraphrase: 'Paraphrased from this source',
  advice: 'Inferred from this source. Pending review',
  verify: 'Inferred. Pending review',
  inferred: 'Inferred. Pending review',
};

export const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** The status of one field of one Name: direct, paraphrase, advice, verify or inferred. */
export function statusOf(name, field) {
  const s = name?.field_status?.[field]?.s;
  return STATUS_TEXT[s] ? s : 'inferred';
}

export function tagHTML(status) {
  const s = STATUS_TEXT[status] ? status : 'inferred';
  return `<span class="status-tag status-${s}">${STATUS_TEXT[s]}</span>`;
}

/** Short label for places with no room for the source (home page, flashcards, shared text). */
export function shortLabel(name, field) {
  const s = statusOf(name, field);
  return s === 'paraphrase' || s === 'direct' ? 'Source inside' : 'Inferred. Pending review';
}

export function shortTagHTML(name, field) {
  return `<span class="status-tag status-${statusOf(name, field)}">${shortLabel(name, field)}</span>`;
}

const sourceLink = (src) => {
  const page = src.page ? `, ${src.volume ? `vol. ${src.volume}, ` : ''}p. ${src.page}` : '';
  const book = getBook({ title: src.title, author: src.author });
  return `<a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">${esc(getScholar(src.author)?.name || src.author || 'Source')}, <em>${esc(book?.tr || src.title)}</em>${page}</a>`;
};

/** Passages: each one shows its Arabic, our literal English, and its own link to the page it is on. */
function passagesHTML(passages) {
  const one = (p) => `<div class="source-passage">
      <p lang="ar" dir="rtl">${esc(p.ar)}</p>
      ${p.en ? `<p class="source-quote-en">${esc(p.en)}</p>` : ''}
      <p class="source-passage-link">${sourceLink(p)} ↗</p>
    </div>`;
  return `<details class="source-quote"><summary>Show the source text</summary>${passages.map(one).join('')}
    <p class="translation-credit">English translations of these passages are ours. Pending review.</p></details>`;
}

/** The Arabic words the text rests on, and their English translation when there is one. */
export function quoteHTML(quote, translation, passages) {
  if (passages?.length) return passagesHTML(passages);
  if (!quote) return '';
  return `<details class="source-quote"><summary>Show the source text</summary>
    <p lang="ar" dir="rtl">${esc(quote)}</p>
    ${translation ? `<p class="source-quote-en">${esc(translation)}</p>` : ''}</details>`;
}

// The English text shown for each field, to find the verses and hadiths it mentions
const FIELD_TEXT = { meaning: 'english_meaning', description: 'description_en', dhikr_usage: 'dhikr_usage_en' };

/** Links for every Qur'an verse and Bukhari or Muslim hadith that a text mentions by number. */
export function citedHTML(text) {
  const links = new Map();
  for (const [, s, a] of String(text || '').matchAll(/\b(\d{1,3}):(\d{1,3})\b/g)) if (+s >= 1 && +s <= 114) links.set(`Qur'an ${s}:${a}`, `https://quran.com/${s}/${a}`);
  for (const [, book, n] of String(text || '').matchAll(/Sahih (al-Bukhari|Muslim) (\d+)/g)) links.set(`Sahih ${book} ${n}`, `https://sunnah.com/${book === 'Muslim' ? 'muslim' : 'bukhari'}:${n}`);
  if (!links.size) return '';
  return `<p class="source-line">Mentioned here: ${[...links].map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`).join(' · ')}</p>`;
}

/** Label, linked source and source text for one field. */
export function referenceHTML(name, field) {
  const v = name.verified_sources?.[field];
  const list = (v?.sources || []).filter((s) => /^https:\/\//.test(s.url || ''));
  const status = list.length ? statusOf(name, field) : 'inferred';
  return `<div class="section-source" data-ref-field="${field}">${tagHTML(status)}${list.length ? `<p class="source-line">Source: ${list.map(sourceLink).join('; ')}</p>` : ''}${citedHTML(name[FIELD_TEXT[field] || field])}${quoteHTML(v?.quote_ar, v?.quote_en, v?.passages)}</div>`;
}
