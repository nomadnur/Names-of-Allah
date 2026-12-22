/**
 * Beta feedback: rating 1-5, tags and an optional comment, sent to a Google Sheet.
 * Same method as Amalan Harian, but its own Sheet and its own storage keys.
 *
 * Where it goes: a Google Apps Script web app (feedback/apps_script.gs) that adds one row per feedback.
 * Set FEEDBACK_ENDPOINT in js/config.js. Until then, feedback waits on this phone (queue)
 * and is sent when an endpoint exists and the phone is online.
 *
 * Privacy: no name, email or account id is sent. A random visit id groups one visit.
 */

import { APP_VERSION, FEEDBACK_ENDPOINT } from './config.js';

const QUEUE_KEY = 'noa_feedback_queue_v1';
const VISIT_KEY = 'noa_feedback_visit';

const lang = () => (localStorage.getItem('language') === 'ms' ? 'ms' : 'en');
const L = (ms, en) => (lang() === 'ms' ? ms : en);

const TAGS = [
  { id: 'helpful', ms: 'Bermanfaat', en: 'Helpful' },
  { id: 'unclear', ms: 'Kurang jelas', en: 'Unclear' },
  { id: 'error', ms: 'Ada kesilapan kandungan', en: 'Content mistake' },
  { id: 'confusing', ms: 'Sukar digunakan', en: 'Hard to use' },
  { id: 'bug', ms: 'Masalah teknikal', en: 'Technical problem' },
  { id: 'idea', ms: 'Cadangan', en: 'Idea' },
];

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* storage blocked */ }
}
function newId() {
  try { return crypto.randomUUID(); } catch (_) { return `${Date.now()}-${Math.random().toString(36).slice(2)}`; }
}
function visitId() {
  try {
    let v = sessionStorage.getItem(VISIT_KEY);
    if (!v) { v = newId(); sessionStorage.setItem(VISIT_KEY, v); }
    return v;
  } catch (_) {
    return 'unknown';
  }
}
function platform() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

export function pendingCount() {
  return read(QUEUE_KEY, []).length;
}

let flushing = false;
/** Send everything in the queue. Safe to call often. */
export async function flushFeedback() {
  if (!FEEDBACK_ENDPOINT || flushing || !navigator.onLine) return;
  flushing = true;
  try {
    const sent = new Set();
    for (const p of read(QUEUE_KEY, [])) {
      try {
        // text/plain + no-cors: no CORS preflight, which Apps Script cannot answer.
        // The reply cannot be read, so a finished request counts as sent. The Sheet skips repeated ids.
        await fetch(FEEDBACK_ENDPOINT, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(p),
        });
        sent.add(p.id);
      } catch (_) { /* keep it for the next try */ }
    }
    write(QUEUE_KEY, read(QUEUE_KEY, []).filter((p) => !sent.has(p.id)));
  } finally {
    flushing = false;
  }
}

function submit(input, context) {
  const payload = {
    ...input,
    comment: input.comment.trim().slice(0, 1000),
    id: newId(),
    ts: new Date().toISOString(),
    lang: lang(),
    platform: platform(),
    build: APP_VERSION,
    visit: visitId(),
    context,
  };
  write(QUEUE_KEY, [...read(QUEUE_KEY, []), payload]);
  void flushFeedback();
}

/* ---------------- UI ---------------- */

let getContext = () => ({});
let sheet = null;
let lastFocus = null;

function buildSheet() {
  const el = document.createElement('div');
  el.className = 'beta-sheet';
  el.id = 'feedbackSheet';
  el.hidden = true;
  el.innerHTML = `
    <div class="beta-sheet-overlay" data-fb-close></div>
    <div class="beta-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="fbTitle">
      <div class="beta-sheet-head">
        <h2 id="fbTitle" class="beta-sheet-title"></h2>
        <button type="button" class="btn-icon" data-fb-close aria-label="Close">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="beta-sheet-body" data-fb-form>
        <p class="beta-sheet-about" data-fb-about></p>
        <div class="fb-stars" role="radiogroup" data-fb-stars></div>
        <div class="fb-stars-ends" aria-hidden="true"><span data-fb-low></span><span data-fb-high></span></div>
        <p class="beta-label" data-fb-tags-label></p>
        <div class="fb-tags" data-fb-tags></div>
        <label class="beta-label" for="fbComment" data-fb-comment-label></label>
        <textarea id="fbComment" class="beta-input" rows="3" maxlength="1000"></textarea>
        <p class="beta-hint" data-fb-privacy></p>
        <button type="button" class="beta-btn" data-fb-send disabled></button>
        <p class="beta-hint" data-fb-need></p>
      </div>
      <div class="beta-sheet-body" data-fb-done hidden>
        <p class="beta-sheet-about" data-fb-thanks></p>
        <button type="button" class="beta-btn" data-fb-close data-fb-close-label></button>
      </div>
    </div>`;
  document.body.appendChild(el);

  el.querySelectorAll('[data-fb-close]').forEach((b) => b.addEventListener('click', closeSheet));
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
  return el;
}

function describe(ctx) {
  if (ctx.nameId) return L(`Nama #${ctx.nameId}`, `Name #${ctx.nameId}`) + (ctx.nameLabel ? ` · ${ctx.nameLabel}` : '');
  return ctx.viewLabel || ctx.view || '';
}

export function openFeedback() {
  if (!sheet) sheet = buildSheet();
  const ctx = getContext() || {};
  let rating = null;
  const tags = new Set();

  const $ = (s) => sheet.querySelector(s);
  $('#fbTitle').textContent = L('Maklum balas', 'Feedback');
  $('[data-fb-about]').textContent = L(
    `Ini versi beta. Maklum balas anda membantu kami menambah baik aplikasi. Tentang: ${describe(ctx)}`,
    `This is a beta. Your feedback helps us improve the app. About: ${describe(ctx)}`
  );
  $('[data-fb-low]').textContent = L('Sangat teruk', 'Very bad');
  $('[data-fb-high]').textContent = L('Sangat baik', 'Very good');
  $('[data-fb-tags-label]').textContent = L('Pilih jika berkaitan (pilihan)', 'Pick any that apply (optional)');
  $('[data-fb-comment-label]').textContent = L('Komen (pilihan)', 'Comment (optional)');
  $('[data-fb-privacy]').textContent = L(
    'Jangan tulis nama, e-mel atau nombor telefon.',
    'Please do not type your name, email or phone number.'
  );
  $('[data-fb-thanks]').textContent = L(
    'Terima kasih. Maklum balas anda telah disimpan.',
    'Thank you. Your feedback is saved.'
  ) + (FEEDBACK_ENDPOINT ? '' : L(' Ia akan dihantar kemudian.', ' It will be sent later.'));
  $('[data-fb-close-label]').textContent = L('Tutup', 'Close');
  $('#fbComment').value = '';
  $('[data-fb-form]').hidden = false;
  $('[data-fb-done]').hidden = true;

  const send = $('[data-fb-send]');
  const need = $('[data-fb-need]');
  const refresh = () => {
    const ok = rating !== null || tags.has('error');
    send.disabled = !ok;
    need.textContent = ok ? '' : L('Pilih bintang untuk menghantar.', 'Choose a star to send.');
  };
  send.textContent = L('Hantar maklum balas', 'Send feedback');

  const stars = $('[data-fb-stars]');
  stars.setAttribute('aria-label', L('Penilaian', 'Rating'));
  stars.innerHTML = [1, 2, 3, 4, 5].map((n) => `
    <button type="button" class="fb-star" role="radio" aria-checked="false" data-n="${n}"
      aria-label="${L(`${n} daripada 5`, `${n} out of 5`)}">
      <svg width="30" height="30" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
    </button>`).join('');
  stars.querySelectorAll('.fb-star').forEach((b) => b.addEventListener('click', () => {
    rating = Number(b.dataset.n);
    stars.querySelectorAll('.fb-star').forEach((s) => {
      const on = Number(s.dataset.n) <= rating;
      s.classList.toggle('on', on);
      s.setAttribute('aria-checked', String(Number(s.dataset.n) === rating));
    });
    refresh();
  }));

  const tagBox = $('[data-fb-tags]');
  tagBox.innerHTML = TAGS.map((t) => `<button type="button" class="fb-tag" aria-pressed="false" data-tag="${t.id}">${L(t.ms, t.en)}</button>`).join('');
  tagBox.querySelectorAll('.fb-tag').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.tag;
    if (tags.has(id)) tags.delete(id); else tags.add(id);
    b.setAttribute('aria-pressed', String(tags.has(id)));
    refresh();
  }));

  send.onclick = () => {
    if (send.disabled) return;
    submit({ rating, tags: [...tags], comment: $('#fbComment').value }, ctx);
    $('[data-fb-form]').hidden = true;
    $('[data-fb-done]').hidden = false;
    $('[data-fb-done] .beta-btn').focus();
  };
  refresh();

  lastFocus = document.activeElement;
  sheet.hidden = false;
  document.body.classList.add('beta-sheet-open');
  stars.querySelector('.fb-star')?.focus();
}

function closeSheet() {
  if (!sheet) return;
  sheet.hidden = true;
  document.body.classList.remove('beta-sheet-open');
  lastFocus?.focus?.();
}

/**
 * Show the feedback button on every screen.
 * @param {() => object} contextFn returns { view, viewLabel, nameId, nameLabel, layout }
 */
export function initFeedback(contextFn) {
  if (typeof contextFn === 'function') getContext = contextFn;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'fb-fab';
  btn.id = 'feedbackFab';
  btn.setAttribute('aria-label', L('Beri maklum balas', 'Give feedback'));
  btn.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
    <span>${L('Maklum balas', 'Feedback')}</span>`;
  btn.addEventListener('click', openFeedback);
  document.body.appendChild(btn);

  void flushFeedback();
  window.addEventListener('online', () => void flushFeedback());
}
