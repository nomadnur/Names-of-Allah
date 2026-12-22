/**
 * Optional sign-in + sync. Same method as Amalan Harian, own Firebase project.
 *
 * - Email + password sign-in (Firebase Auth).
 * - Saved data in Firestore at users/{uid}: { favorites, progress, updatedAt }.
 * - On sign-in, phone data and account data are MERGED, never erased.
 * - The app works fully without an account. With no Firebase config, the button is hidden.
 *
 * Firebase loads from the gstatic CDN only when needed (no build step).
 */

import { FIREBASE_CONFIG, FIREBASE_SDK } from './config.js';

const FAV_KEY = 'favorites';
const PROG_KEY = 'namesOfAllah_progress';
const SIGNED_IN_HINT = 'noa_signed_in';
const RELOAD_GUARD = 'noa_sync_reloaded';

const lang = () => (localStorage.getItem('language') === 'ms' ? 'ms' : 'en');
const L = (ms, en) => (lang() === 'ms' ? ms : en);

export const isAccountConfigured = () => Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);

let fb = null; // { auth, db, authMod, fsMod }
async function loadFirebase() {
  if (fb) return fb;
  const [appMod, authMod, fsMod] = await Promise.all([
    import(`${FIREBASE_SDK}/firebase-app.js`),
    import(`${FIREBASE_SDK}/firebase-auth.js`),
    import(`${FIREBASE_SDK}/firebase-firestore.js`),
  ]);
  const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(FIREBASE_CONFIG);
  fb = { auth: authMod.getAuth(app), db: fsMod.getFirestore(app), authMod, fsMod };
  return fb;
}

/* ---------------- merge (pure, tested in scripts/test_account_merge.mjs) ---------------- */

function readJSON(key, fallback) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (_) { return fallback; }
}

const later = (a, b) => ((a || '') >= (b || '') ? a : b);

/** One Name's progress: keep the record with more practice; ties go to the later review. */
function pickName(a, b) {
  if (!a) return b;
  if (!b) return a;
  const ta = a.totalAttempts || 0;
  const tb = b.totalAttempts || 0;
  if (ta !== tb) return ta > tb ? a : b;
  return (a.lastReviewed || '') >= (b.lastReviewed || '') ? a : b;
}

export function mergeProgress(local, remote) {
  if (!remote) return local;
  if (!local) return remote;
  const names = {};
  const keys = new Set([...Object.keys(local.names || {}), ...Object.keys(remote.names || {})]);
  keys.forEach((k) => { names[k] = pickName(local.names?.[k], remote.names?.[k]); });
  const ls = local.stats || {};
  const rs = remote.stats || {};
  const list = Object.values(names);
  return {
    ...remote,
    ...local,
    names,
    stats: {
      ...rs,
      ...ls,
      totalLearned: list.filter((n) => n && n.status === 'learning').length,
      totalMastered: list.filter((n) => n && n.status === 'mastered').length,
      currentStreak: (ls.lastPracticeDate || '') >= (rs.lastPracticeDate || '') ? (ls.currentStreak || 0) : (rs.currentStreak || 0),
      longestStreak: Math.max(ls.longestStreak || 0, rs.longestStreak || 0),
      lastPracticeDate: later(ls.lastPracticeDate, rs.lastPracticeDate) || null,
      totalSessions: Math.max(ls.totalSessions || 0, rs.totalSessions || 0),
      totalReviews: Math.max(ls.totalReviews || 0, rs.totalReviews || 0),
    },
    version: 1,
  };
}

export function mergeFavorites(local = [], remote = []) {
  return [...new Set([...(local || []), ...(remote || [])].map(Number))].filter((n) => n >= 1 && n <= 99).sort((a, b) => a - b);
}

/* ---------------- sync ---------------- */

let currentUser = null;
let saveTimer = null;
let syncing = false;

async function saveRemote() {
  if (!currentUser || !fb) return;
  const { db, fsMod } = fb;
  await fsMod.setDoc(
    fsMod.doc(db, 'users', currentUser.uid),
    { favorites: readJSON(FAV_KEY, []), progress: readJSON(PROG_KEY, null), updatedAt: fsMod.serverTimestamp() },
    { merge: true }
  );
}

function scheduleSave() {
  if (!currentUser || syncing) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveRemote().catch(() => undefined); }, 1200);
}

/** Watch the two keys the app writes, so every change is saved to the account. */
function watchLocalChanges() {
  const original = Storage.prototype.setItem;
  if (original.__noaWrapped) return;
  const wrapped = function (key, value) {
    original.call(this, key, value);
    if (this === window.localStorage && (key === FAV_KEY || key === PROG_KEY)) scheduleSave();
  };
  wrapped.__noaWrapped = true;
  Storage.prototype.setItem = wrapped;
}

async function syncOnSignIn(user) {
  const { db, fsMod } = fb;
  syncing = true;
  try {
    const snap = await fsMod.getDoc(fsMod.doc(db, 'users', user.uid));
    const remote = snap.exists() ? snap.data() : {};
    const localFav = readJSON(FAV_KEY, []);
    const localProg = readJSON(PROG_KEY, null);
    const fav = mergeFavorites(localFav, remote.favorites);
    const prog = mergeProgress(localProg, remote.progress || null);
    const changed = JSON.stringify(fav) !== JSON.stringify(localFav) || JSON.stringify(prog) !== JSON.stringify(localProg);
    if (changed) {
      localStorage.setItem(FAV_KEY, JSON.stringify(fav));
      if (prog) localStorage.setItem(PROG_KEY, JSON.stringify(prog));
    }
    syncing = false;
    await saveRemote();
    // The app reads saved data at start. Reload once so every screen shows the merged data.
    if (changed && !sessionStorage.getItem(RELOAD_GUARD)) {
      sessionStorage.setItem(RELOAD_GUARD, '1');
      location.reload();
    }
  } finally {
    syncing = false;
  }
}

/* ---------------- UI ---------------- */

let sheet = null;
let headerBtn = null;

function authError(code) {
  switch (code) {
    case 'auth/invalid-email': return L('Alamat e-mel tidak sah.', 'Invalid email address.');
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found': return L('E-mel atau kata laluan salah.', 'Incorrect email or password.');
    case 'auth/email-already-in-use': return L('E-mel ini sudah didaftarkan. Sila log masuk.', 'This email is already registered. Please sign in.');
    case 'auth/weak-password': return L('Kata laluan mesti sekurang-kurangnya 6 aksara.', 'Password must be at least 6 characters.');
    case 'auth/too-many-requests': return L('Terlalu banyak percubaan. Cuba sebentar lagi.', 'Too many attempts. Please try again shortly.');
    case 'auth/network-request-failed': return L('Tiada sambungan internet.', 'No internet connection.');
    default: return L('Tidak dapat log masuk sekarang. Cuba lagi.', 'Could not sign in right now. Please try again.');
  }
}

function render() {
  const body = sheet.querySelector('[data-acc-body]');
  sheet.querySelector('#accTitle').textContent = L('Akaun', 'Account');
  if (currentUser) {
    body.innerHTML = `
      <p class="beta-label">${L('Log masuk sebagai', 'Signed in as')}</p>
      <p class="acc-email"></p>
      <p class="beta-hint">${L('Kegemaran dan kemajuan hafalan anda disimpan dalam akaun ini.', 'Your favourites and memorisation progress are saved to this account.')}</p>
      <button type="button" class="beta-btn beta-btn-quiet" data-acc-signout>${L('Log keluar', 'Sign out')}</button>`;
    body.querySelector('.acc-email').textContent = currentUser.email || '';
    body.querySelector('[data-acc-signout]').addEventListener('click', async () => {
      await fb.authMod.signOut(fb.auth);
    });
    return;
  }
  let mode = 'signin';
  body.innerHTML = `
    <ul class="acc-points">
      <li>${L('Pilihan sahaja. Aplikasi berfungsi tanpa akaun.', 'Optional. The app works without an account.')}</li>
      <li>${L('Simpan kegemaran dan kemajuan hafalan, dan gunakannya pada telefon lain.', 'Keep your favourites and memorisation progress, and use them on another phone.')}</li>
      <li>${L('Data pada telefon ini digabungkan, bukan dipadam.', 'Data on this phone is merged, not erased.')}</li>
    </ul>
    <div class="acc-modes" role="tablist">
      <button type="button" role="tab" class="fb-tag" data-mode="signin" aria-selected="true">${L('Log masuk', 'Sign in')}</button>
      <button type="button" role="tab" class="fb-tag" data-mode="signup" aria-selected="false">${L('Daftar baru', 'Create account')}</button>
    </div>
    <form data-acc-form novalidate>
      <label class="beta-label" for="accEmail">${L('E-mel', 'Email')}</label>
      <input id="accEmail" class="beta-input" type="email" autocomplete="email" required>
      <label class="beta-label" for="accPass">${L('Kata laluan', 'Password')}</label>
      <input id="accPass" class="beta-input" type="password" autocomplete="current-password" minlength="6" required>
      <p class="acc-msg" role="alert" data-acc-msg></p>
      <button type="submit" class="beta-btn" data-acc-submit>${L('Log masuk', 'Sign in')}</button>
      <button type="button" class="acc-link" data-acc-reset>${L('Lupa kata laluan?', 'Forgot password?')}</button>
    </form>`;
  const msg = body.querySelector('[data-acc-msg]');
  const submitBtn = body.querySelector('[data-acc-submit]');
  const email = body.querySelector('#accEmail');
  const pass = body.querySelector('#accPass');
  body.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    mode = b.dataset.mode;
    body.querySelectorAll('[data-mode]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    submitBtn.textContent = mode === 'signup' ? L('Daftar & simpan', 'Create account & save') : L('Log masuk', 'Sign in');
    pass.autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
    msg.textContent = '';
  }));
  body.querySelector('[data-acc-form]').addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = '';
    submitBtn.disabled = true;
    submitBtn.textContent = L('Sila tunggu…', 'Please wait…');
    try {
      const { auth, authMod } = await loadFirebase();
      if (mode === 'signup') await authMod.createUserWithEmailAndPassword(auth, email.value.trim(), pass.value);
      else await authMod.signInWithEmailAndPassword(auth, email.value.trim(), pass.value);
    } catch (err) {
      msg.textContent = authError(err && err.code);
      submitBtn.disabled = false;
      submitBtn.textContent = mode === 'signup' ? L('Daftar & simpan', 'Create account & save') : L('Log masuk', 'Sign in');
    }
  });
  body.querySelector('[data-acc-reset]').addEventListener('click', async () => {
    if (!email.value.trim()) { msg.textContent = L('Masukkan e-mel anda dahulu.', 'Enter your email first.'); return; }
    try {
      const { auth, authMod } = await loadFirebase();
      await authMod.sendPasswordResetEmail(auth, email.value.trim());
      msg.textContent = L('Pautan tetapan semula telah dihantar ke e-mel anda.', 'A reset link was sent to your email.');
    } catch (err) {
      msg.textContent = authError(err && err.code);
    }
  });
}

function buildSheet() {
  const el = document.createElement('div');
  el.className = 'beta-sheet';
  el.id = 'accountSheet';
  el.hidden = true;
  el.innerHTML = `
    <div class="beta-sheet-overlay" data-acc-close></div>
    <div class="beta-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="accTitle">
      <div class="beta-sheet-head">
        <h2 id="accTitle" class="beta-sheet-title"></h2>
        <button type="button" class="btn-icon" data-acc-close aria-label="Close">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="beta-sheet-body" data-acc-body></div>
    </div>`;
  document.body.appendChild(el);
  el.querySelectorAll('[data-acc-close]').forEach((b) => b.addEventListener('click', closeAccount));
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAccount(); });
  return el;
}

export async function openAccount() {
  if (!sheet) sheet = buildSheet();
  render();
  sheet.hidden = false;
  document.body.classList.add('beta-sheet-open');
  sheet.querySelector('input, [data-acc-signout]')?.focus();
  try { await loadFirebase(); } catch (_) { /* offline: the form shows an error on submit */ }
}

function closeAccount() {
  if (!sheet) return;
  sheet.hidden = true;
  document.body.classList.remove('beta-sheet-open');
  headerBtn?.focus();
}

function updateHeaderButton() {
  if (!headerBtn) return;
  headerBtn.classList.toggle('is-signed-in', Boolean(currentUser));
  headerBtn.setAttribute('aria-label', currentUser ? L('Akaun (log masuk)', 'Account (signed in)') : L('Log masuk', 'Sign in'));
}

let authStarted = null;
function startAuth() {
  if (!authStarted) authStarted = listenAuth().catch((e) => { authStarted = null; throw e; });
  return authStarted;
}

async function listenAuth() {
  const { auth, authMod } = await loadFirebase();
  authMod.onAuthStateChanged(auth, (user) => {
    const wasSignedIn = Boolean(currentUser);
    currentUser = user || null;
    try { if (user) localStorage.setItem(SIGNED_IN_HINT, '1'); else localStorage.removeItem(SIGNED_IN_HINT); } catch (_) { /* ignore */ }
    updateHeaderButton();
    if (sheet && !sheet.hidden) render();
    if (user && !wasSignedIn) syncOnSignIn(user).catch(() => undefined);
  });
}

/** Add the account button to the header. Does nothing if Firebase is not set up. */
export function initAccount() {
  headerBtn = document.getElementById('accountToggle');
  if (!isAccountConfigured()) {
    if (headerBtn) headerBtn.hidden = true;
    return;
  }
  if (headerBtn) {
    headerBtn.hidden = false;
    headerBtn.addEventListener('click', () => { openAccount(); startAuth().catch(() => undefined); });
  }
  watchLocalChanges();
  updateHeaderButton();
  // Only load Firebase at start for people who signed in before (keeps first load light and offline-safe).
  let hint = null;
  try { hint = localStorage.getItem(SIGNED_IN_HINT); } catch (_) { /* ignore */ }
  if (hint && navigator.onLine) startAuth().catch(() => undefined);
}
