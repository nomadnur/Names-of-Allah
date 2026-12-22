/**
 * Who the scholars are and what their books are, in plain words.
 * Used wherever the app cites a scholar, so readers do not see only a one-word label.
 *
 * Sources for these facts:
 * - Death years (AH): sources/library/books.jsonl (the content session's source library).
 * - Al-Jalil's book details: sources/extracts/text/Al-Jalil_PROVENANCE.md (title page: Dar Tayba, Riyadh, 1428 AH, 1st ed. 2008).
 * - CE years and places: standard reference facts, added 22 Dec 2026. Content team: please check.
 */

export const SCHOLARS = {
  ghazali: {
    name: 'Imam Abu Hamid al-Ghazali',
    years: 'died 505 AH / 1111 CE',
    about: 'Scholar of Islamic law and belief from Tus in Persia.',
  },
  jalil: {
    name: "Shaykh 'Abd al-'Aziz ibn Nasir al-Jalil",
    years: 'contemporary scholar',
    about: 'Wrote a modern study of how each of Allah\u2019s Names shapes faith and behaviour.',
  },
  saadi: {
    name: "Shaykh 'Abd al-Rahman ibn Nasir as-Sa'di",
    years: 'died 1376 AH / 1956 CE',
    about: "Scholar and Qur'an commentator from Unayzah in Najd, Arabia.",
  },
  khattabi: {
    name: 'Imam Abu Sulayman al-Khattabi',
    years: 'died 388 AH / 998 CE',
    about: 'Early scholar of hadith and the Arabic language.',
  },
  zajjaj: {
    name: 'Abu Ishaq al-Zajjaj',
    years: 'died 311 AH / 923 CE',
    about: 'Arabic language scholar of Baghdad.',
  },
  zajjaji: {
    name: 'Abu al-Qasim al-Zajjaji',
    years: 'died 337 AH / 949 CE',
    about: 'Arabic language scholar and a student of al-Zajjaj.',
  },
  bayhaqi: {
    name: 'Imam Abu Bakr al-Bayhaqi',
    years: 'died 458 AH / 1066 CE',
    about: 'Hadith scholar from Khurasan.',
  },
  halimi: {
    name: "Imam Abu 'Abdillah al-Halimi",
    years: 'died 403 AH / 1012 CE',
    about: "Scholar of Islamic law and belief who lived in Bukhara.",
  },
  ibnqayyim: {
    name: 'Imam Ibn al-Qayyim al-Jawziyyah',
    years: 'died 751 AH / 1350 CE',
    about: 'Scholar of Damascus and student of Ibn Taymiyyah.',
  },
  ibnkathir: {
    name: "Imam Ibn Kathir",
    years: 'died 774 AH / 1373 CE',
    about: "Qur'an commentator and historian of Damascus.",
  },
  biqai: {
    name: "Imam Burhan al-Din al-Biqa'i",
    years: 'died 885 AH / 1480 CE',
    about: "Qur'an commentator who studied how verses and surahs connect.",
  },
  raghib: {
    name: 'al-Raghib al-Isfahani',
    years: 'died 502 AH / 1108 CE',
    about: "Scholar of the words of the Qur'an.",
  },
};

const ALIASES = {
  'al-ghazali': 'ghazali', ghazali: 'ghazali',
  'al-jalil': 'jalil', jalil: 'jalil', 'shaykh al-jalil': 'jalil',
  "as-sa'di": 'saadi', "al-sa'di": 'saadi',
  'al-khattabi': 'khattabi',
  'al-zajjaj': 'zajjaj',
  'al-zajjaji': 'zajjaji',
  'al-bayhaqi': 'bayhaqi',
  'al-halimi': 'halimi',
  'ibn al-qayyim': 'ibnqayyim',
  'ibn kathir': 'ibnkathir',
  "al-biqa'i": 'biqai',
  'al-raghib al-isfahani': 'raghib',
};

/** Books: English meaning of the title first, then the Arabic title in Latin letters. */
const BOOKS_BY_TURATH = {
  6465: { en: "The Highest Aim: Explaining the Meanings of Allah's Beautiful Names", tr: 'al-Maqsad al-Asna' },
  10090: { en: "Explanation of Allah's Beautiful Names (compiled from his writings by the editor)", tr: "Tafsir Asma' Allah al-Husna" },
  95700: { en: 'On Supplication (explains each Name used in dua)', tr: "Sha'n al-Du'a" },
  6468: { en: "Explanation of Allah's Beautiful Names", tr: "Tafsir Asma' Allah al-Husna" },
  14275: { en: "The Word Roots of Allah's Names", tr: "Ishtiqaq Asma' Allah" },
  9270: { en: 'The Names and Attributes of Allah', tr: "al-Asma' wa al-Sifat" },
  18567: { en: 'The Way: On the Branches of Faith', tr: "al-Minhaj fi Shu'ab al-Iman" },
  16422: { en: 'His long poem on belief (the Nuniyyah)', tr: 'al-Kafiyah al-Shafiyah' },
  199: { en: 'The Stages of the Wayfarers', tr: 'Madarij al-Salikin' },
  205: { en: 'Healing for the Sick (on divine decree)', tr: "Shifa' al-'Alil" },
  197: { en: 'Provision for the Hereafter (on the life of the Prophet \uFDFA)', tr: "Zad al-Ma'ad" },
  12003: { en: 'Remarkable Benefits', tr: "Bada'i' al-Fawa'id" },
  251: { en: 'The Path of the Two Migrations', tr: 'Tariq al-Hijratayn' },
  8473: { en: "Ibn Kathir's Explanation of the Qur'an", tr: 'Tafsir Ibn Kathir' },
  9098: { en: "Arranging the Pearls: How the Qur'an's Verses and Surahs Connect", tr: 'Nazm al-Durar' },
  23636: { en: "Dictionary of the Words of the Qur'an", tr: 'al-Mufradat' },
};

const BOOKS_BY_TITLE = {
  "wa lillahi al-asma' al-husna fa-d'uhu biha": {
    en: "To Allah Belong the Most Beautiful Names, So Call on Him by Them (Riyadh, 2008)",
    tr: "Wa lillahi al-asma' al-husna fa-d'uhu biha",
  },
  'al-maqsad al-asna': BOOKS_BY_TURATH[6465],
  "sha'n al-du'a": BOOKS_BY_TURATH[95700],
  "al-asma' wa al-sifat": BOOKS_BY_TURATH[9270],
  "ishtiqaq asma' allah": BOOKS_BY_TURATH[14275],
  "al-minhaj fi shu'ab al-iman": BOOKS_BY_TURATH[18567],
  "shifa' al-'alil": BOOKS_BY_TURATH[205],
};

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function scholarKey(author) {
  return ALIASES[String(author || '').trim().toLowerCase()] || null;
}

export function getScholar(author) {
  const key = scholarKey(author);
  return key ? SCHOLARS[key] : null;
}

/** Find a book by Turath id, or by its Latin title, plus the author for same-title books. */
export function getBook({ turathId, title, author } = {}) {
  if (turathId && BOOKS_BY_TURATH[turathId]) return BOOKS_BY_TURATH[turathId];
  const t = String(title || '').trim().toLowerCase();
  if (t === "tafsir asma' allah al-husna") {
    return scholarKey(author) === 'zajjaj' ? BOOKS_BY_TURATH[6468] : BOOKS_BY_TURATH[10090];
  }
  return BOOKS_BY_TITLE[t] || null;
}

/**
 * A clear reference block:
 *   Imam Abu Hamid al-Ghazali (died 505 AH / 1111 CE)
 *   Scholar of Islamic law and belief from Tus in Persia.
 *   Book: The Highest Aim … (al-Maqsad al-Asna), p. 38
 *
 * @param {object} o { author, title, turathId, url, page, kind: 'quote' | 'summary', status }
 */
export function citeHTML(o = {}) {
  const s = getScholar(o.author);
  const b = getBook(o);
  const who = s
    ? `<strong>${esc(s.name)}</strong> <span class="cite-years">(${esc(s.years)})</span>`
    : `<strong>${esc(o.author || 'Unknown scholar')}</strong>`;
  const about = s ? `<span class="cite-about">${esc(s.about)}</span>` : '';
  const bookText = b ? `<em>${esc(b.en)}</em> (${esc(b.tr)})` : (o.title ? `<em>${esc(o.title)}</em>` : '');
  const page = o.page ? `, ${esc(o.page)}` : '';
  const safeUrl = /^https:\/\//.test(o.url || '') ? o.url : '';
  const book = bookText
    ? `<span class="cite-book">Book: ${safeUrl ? `<a href="${esc(safeUrl)}" target="_blank" rel="noopener noreferrer">${bookText}</a>` : bookText}${page}</span>`
    : '';
  const kind = o.kind === 'summary'
    ? '<span class="cite-kind">Our summary of his explanation, not his exact words.</span>'
    : o.kind === 'quote'
      ? '<span class="cite-kind">Our translation of his words.</span>'
      : '';
  const status = o.status ? `<span class="cite-status">${esc(o.status)}</span>` : '';
  return `<div class="cite-card">${who}${about}${book}${kind}${status}</div>`;
}
