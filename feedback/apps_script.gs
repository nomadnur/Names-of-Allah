/**
 * Names of Allah beta feedback -> Google Sheet. Own Sheet, not shared with Amalan Harian.
 *
 * Setup (about 5 minutes):
 * 1. Create a Google Sheet, e.g. "Names of Allah - beta feedback".
 * 2. Extensions -> Apps Script. Paste this file. Save.
 * 3. Deploy -> New deployment -> type "Web app". Execute as: Me. Who has access: Anyone.
 * 4. Copy the web app URL (ends in /exec).
 * 5. Put it in pwa/js/config.js -> FEEDBACK_ENDPOINT. Bump the version and upload.
 *
 * Each feedback is one row. A repeated id (a resend) is skipped.
 * The app sends no name, email or account id. Comments are free text: read them before sharing.
 */
const SHEET = 'feedback';
const HEADERS = ['received_at', 'id', 'ts', 'rating', 'tags', 'comment', 'view', 'name_id', 'name',
  'layout', 'lang', 'platform', 'build', 'visit'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName(SHEET);
    if (!sh) {
      sh = ss.insertSheet(SHEET);
      sh.appendRow(HEADERS);
      sh.setFrozenRows(1);
    }
    const last = sh.getLastRow();
    if (last > 1) {
      const ids = sh.getRange(2, 2, last - 1, 1).getValues().map(r => r[0]);
      if (ids.indexOf(d.id) !== -1) return ContentService.createTextOutput('dup');
    }
    const c = d.context || {};
    const rating = Number(d.rating);
    // A leading = + - @ would run as a formula in Sheets: prefix with '
    const safe = (v, n) => String(v == null ? '' : v).slice(0, n || 200).replace(/^([=+\-@])/, "'$1");
    sh.appendRow([
      new Date(), safe(d.id), safe(d.ts),
      rating >= 1 && rating <= 5 ? rating : '',
      (d.tags || []).map(String).join(', '),
      safe(d.comment, 1000),
      safe(c.view), c.nameId ? Number(c.nameId) : '', safe(c.nameLabel), safe(c.layout),
      safe(d.lang), safe(d.platform), safe(d.build), safe(d.visit),
    ]);
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}
