#!/usr/bin/env node
/** Opens all 99 Names in a browser. Fails if any text has neither a linked source nor an "Inferred" label.
 *  Usage: node scripts/check_references.mjs <base-url> [screenshot-folder] */
import { createRequire } from 'node:module';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
const require = createRequire(import.meta.url);
let chromium; for (const p of ['playwright', '/Users/nurfurlong/.npm-global/lib/node_modules/playwright', '/usr/local/lib/node_modules/playwright']) { try { chromium = require(p).chromium; break; } catch { /* next */ } }
const [base, shots] = process.argv.slice(2);
// Use the newest installed headless browser when Playwright's own version is missing
const cache = `${homedir()}/Library/Caches/ms-playwright`;
const exe = existsSync(chromium.executablePath()) ? undefined : readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse()
  .flatMap((d) => readdirSync(`${cache}/${d}`).map((s) => `${cache}/${d}/${s}/chrome-headless-shell`)).find(existsSync);
const browser = await chromium.launch({ executablePath: exe }); const problems = []; const count = {};
const errors = [];
async function worker(ids) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/ytimg|youtube|googleapis|gstatic|quran\.com|alquran/, (r) => r.abort());
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base); await page.waitForTimeout(800);
  for (const i of ids) {
    await page.evaluate((n) => { document.querySelectorAll('.modal').forEach((m) => m.remove()); const b = document.createElement('button'); b.dataset.openName = n; document.body.append(b); b.click(); b.remove(); }, String(i));
    await page.waitForSelector(`.modal[data-name-index="${i}"] .section-source`, { timeout: 8000 }).catch(() => problems.push(`${i}: did not open`));
    const r = await page.evaluate(() => {
      const m = [...document.querySelectorAll('.modal')].pop(); const out = { bad: [], n: {} };
      if (!m) return out;
      const ref = (el) => ({ link: !!el.querySelector('a[href^="https://"]'), tag: el.querySelector('.status-tag')?.textContent || '' });
      m.querySelectorAll('.section-source').forEach((s) => {
        const { link, tag } = ref(s); const f = s.dataset.refField;
        if (!tag) out.bad.push(`${f}: no label`);
        if (!link && !tag.startsWith('Inferred')) out.bad.push(`${f}: no link, label "${tag}"`);
        if (/Source: (Source|undefined|null)|undefined|null/.test(s.textContent)) out.bad.push(`${f}: source has no name`);
        if (link && !s.querySelector('.source-quote')) out.bad.push(`${f}: no source text`);
        out.n[tag] = (out.n[tag] || 0) + 1;
      });
      m.querySelectorAll('.source-passage').forEach((p) => { out.n['linked passages'] = (out.n['linked passages'] || 0) + 1; if (!p.querySelector('a[href^="https://"]') || !p.querySelector('[lang="ar"]')?.textContent.trim() || !p.querySelector('.source-quote-en')) out.bad.push(`passage incomplete: ${p.textContent.trim().slice(0, 40)}`); });
      m.querySelectorAll('.detail-section > .section-content').forEach((p) => { if (!p.parentElement.querySelector('.section-source')) out.bad.push(`no reference block: ${p.textContent.slice(0, 50)}`); });
      const panels = [...m.querySelectorAll('.scholarly-insights-section [role="tabpanel"], .scholarly-insights-section .scholar-panel')];
      panels.forEach((p) => { const { link, tag } = ref(p); if (!tag || !link) out.bad.push(`scholar panel: link ${link}, label "${tag}"`); out.n[`panel ${tag}`] = (out.n[`panel ${tag}`] || 0) + 1; });
      m.querySelectorAll('.detail-section > blockquote.proof-text').forEach((b) => { if (!b.querySelector('a[href^="https://"]') && !/Inferred/.test(b.textContent)) out.bad.push('evidence without link or label'); });
      return out;
    });
    r.bad.forEach((b) => problems.push(`${i}: ${b}`)); Object.entries(r.n).forEach(([k, v]) => { count[k] = (count[k] || 0) + v; });
    if (shots && [21, 41, 86, 96].includes(i)) { await page.evaluate(() => document.querySelectorAll('.source-quote').forEach((d) => { d.open = true; })); await page.locator('.modal .modal-body').last().screenshot({ path: `${shots}/name-${i}.png` }); }
  }
  await ctx.close();
}
const all = Array.from({ length: 99 }, (_, k) => k + 1);
await Promise.all([0, 1, 2].map((w) => worker(all.filter((i) => i % 3 === w))));
console.log(count); console.log('page errors', errors.length, errors.slice(0, 3)); console.log('problems', problems.length); problems.slice(0, 40).forEach((p) => console.log(' ', p));
await browser.close(); process.exit(problems.length || errors.length ? 1 : 0);
