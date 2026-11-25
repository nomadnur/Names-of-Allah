#!/usr/bin/env node
/**
 * palette_contrast_check.mjs — WCAG contrast audit for the palette exploration
 * (iterations/palette.css). Run:  node iterations/palette_contrast_check.mjs
 *
 * Verifies the pairs the UI actually relies on, per direction x mode:
 *   body text, secondary text, tertiary labels, muted text, gold labels,
 *   primary buttons (white text), links (--color-primary), Arabic gold on dark,
 *   hero heading + eyebrow on the hero gradient's darkest/mid stops.
 * Exit code 1 if any CRITICAL pair fails.
 */

const L = (hex) => {
  let h = hex.replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [l1, l2] = [L(a), L(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};
// composite rgba over a base (for rgba token tints)
const over = (rgba, base) => {
  const m = rgba.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
  const [, r, g, b, a = 1] = m.map(Number);
  const mix = (c) => Math.round(c * a + L0(base) * (1 - a));
  // need raw channels of base, redo simply:
  const bb = base.replace('#', '');
  const ch = (i) => parseInt(bb.slice(i, i + 2), 16);
  const mix2 = (c, i) => Math.round(c * a + ch(i) * (1 - a));
  return '#' + [mix2(r, 0), mix2(g, 2), mix2(b, 4)].map((c) => c.toString(16).padStart(2, '0')).join('');
};
function L0() { return 0; } // placeholder, unused

const PALETTES = {
  current: {
    name: 'Current (baseline)',
    light: {
      bgPage: '#FDFCF9', bgCard: '#FFFFFF',
      textPrimary: '#1A1A1A', textSecondary: '#3A3A3A', textTertiary: '#6A6A6A', textMuted: '#6F6F6F',
      accentLabel: '#8F6F1C', btnBg: '#2A5F5C', link: '#1A5F4A', arabic: '#1C4644',
      heroMid: '#1C4644', heroGold: '#D9C291', goldBtn: '#C9A961',
    },
    dark: {
      bgPage: '#0F111A', bgCard: '#1D2130',
      textPrimary: '#F1EDE4', textSecondary: '#B4B8C8', textTertiary: '#948F88', textMuted: '#9090A0',
      accentLabel: '#D4B44A', btnBg: '#56A09A', link: '#5CB89A', arabic: '#C9A961',
      heroMid: '#134636', heroGold: '#D9C291',
      teal600Text: '#56A09A', goldBtn: '#C9A961',
    },
  },
  teal: {
    name: 'A — Dusk Teal (refined evolution)',
    light: {
      bgPage: '#FAF9F6', bgCard: '#FFFFFF',
      textPrimary: '#1B1A17', textSecondary: '#3C3A35', textTertiary: '#6A675F', textMuted: '#6A675F',
      accentLabel: '#8A6C3B', btnBg: '#2C6662', link: '#1E4D4A', arabic: '#1E4D4A',
      heroMid: '#1E4D4A', heroGold: '#D9C489', goldBtn: '#C6A962',
    },
    dark: {
      bgPage: '#0E1B1A', bgCard: '#142523',
      textPrimary: '#EEECE5', textSecondary: '#C9C6BE', textTertiary: '#98958C', textMuted: '#98958C',
      accentLabel: '#D9C489', btnBg: '#245854', link: '#7FBAB3', arabic: '#D9C489',
      heroMid: '#12403C', heroGold: '#D9C489',
      teal600Text: '#6BABA3', goldBtn: '#CBB078',
    },
  },
  emerald: {
    name: 'B — Emerald & Gold (Prophetic green)',
    light: {
      bgPage: '#FAFAF7', bgCard: '#FFFFFF',
      textPrimary: '#171B18', textSecondary: '#36403A', textTertiary: '#636D66', textMuted: '#636D66',
      accentLabel: '#8A6C3B', btnBg: '#1F6E4F', link: '#155440', arabic: '#155440',
      heroMid: '#155440', heroGold: '#D9C489', goldBtn: '#C6A962',
    },
    dark: {
      bgPage: '#0B1511', bgCard: '#112019',
      textPrimary: '#ECEFEA', textSecondary: '#C5CCC5', textTertiary: '#949B94', textMuted: '#949B94',
      accentLabel: '#D9C489', btnBg: '#1A5E43', link: '#74C39D', arabic: '#D9C489',
      heroMid: '#0E3A2A', heroGold: '#D9C489',
      teal600Text: '#60B18C', goldBtn: '#CBB078',
    },
  },
  lapis: {
    name: 'C — Lapis & Gold (manuscript illumination)',
    light: {
      bgPage: '#FAF9F6', bgCard: '#FFFFFF',
      textPrimary: '#191B21', textSecondary: '#383B47', textTertiary: '#66697A', textMuted: '#66697A',
      accentLabel: '#85683A', btnBg: '#36488D', link: '#2A3A6F', arabic: '#2A3A6F',
      heroMid: '#2A3A6F', heroGold: '#D5BC85', goldBtn: '#C2A45E',
    },
    dark: {
      bgPage: '#0E1220', bgCard: '#151B2C',
      textPrimary: '#EDEDF3', textSecondary: '#C7C9D4', textTertiary: '#9699A7', textMuted: '#9699A7',
      accentLabel: '#D5BC85', btnBg: '#2E3D77', link: '#8399D4', arabic: '#D5BC85',
      heroMid: '#15234E', heroGold: '#D5BC85',
      teal600Text: '#7D92CB', goldBtn: '#CBB379',
    },
  },
  saffron: {
    name: 'D — Warm Ink & Saffron (single accent)',
    light: {
      bgPage: '#FBF9F5', bgCard: '#FFFFFF',
      textPrimary: '#201E19', textSecondary: '#43403A', textTertiary: '#716D64', textMuted: '#716D64',
      accentLabel: '#8D6A31', btnBg: '#6A5026', link: '#6A5026', arabic: '#6A5026',
      heroMid: '#4C3A1D', heroGold: '#D8B668', goldBtn: '#C69E4B',
    },
    dark: {
      bgPage: '#141210', bgCard: '#1C1915',
      textPrimary: '#F0EDE5', textSecondary: '#CCC8BD', textTertiary: '#9C978A', textMuted: '#9C978A',
      accentLabel: '#D8B668', btnBg: '#8D6A31', link: '#D8B668', arabic: '#D8B668',
      heroMid: '#2E2415', heroGold: '#D8B668',
      teal600Text: '#D0AC5C', goldBtn: '#D8B668',
    },
  },
  burgundy: {
    name: 'E — Burgundy & Gold (Ottoman lacquer)',
    light: {
      bgPage: '#FAF8F6', bgCard: '#FFFFFF',
      textPrimary: '#1D1A19', textSecondary: '#403B39', textTertiary: '#6E6663', textMuted: '#6E6663',
      accentLabel: '#8A5F30', btnBg: '#6E2634', link: '#6B2834', arabic: '#6B2834',
      heroMid: '#511E29', heroGold: '#D9C489', goldBtn: '#C6A962',
    },
    dark: {
      bgPage: '#170F12', bgCard: '#221419',
      textPrimary: '#F2EBE8', textSecondary: '#D2C6C2', textTertiary: '#9E908C', textMuted: '#9E908C',
      accentLabel: '#DCC08C', btnBg: '#742B38', link: '#C98893', arabic: '#DCC08C',
      heroMid: '#3D141F', heroGold: '#D9C489',
      teal600Text: '#C98893', goldBtn: '#CBB078',
    },
  },
};

// [key, fg token, bg token, minimum, critical?]
const PAIRS = [
  ['body text',      'textPrimary',   'bgPage', 4.5, true],
  ['secondary text', 'textSecondary', 'bgCard', 4.5, true],
  ['tertiary label', 'textTertiary',  'bgPage', 4.5, true],
  ['muted text',     'textMuted',     'bgPage', 4.5, true],
  ['gold label',     'accentLabel',   'bgCard', 4.5, true],
  ['btn text (white)', 'WHITE',       'btnBg',  4.5, true],
  ['link / primary', 'link',          'bgPage', 4.5, true],
  ['arabic (large)', 'arabic',        'bgCard', 3.0, true],
  ['hero heading (white)', 'WHITE',   'heroMid', 4.5, true],
  ['hero eyebrow (gold)', 'heroGold', 'heroMid', 4.5, true],
  ['secondary-btn text (dark)', 'teal600Text', 'bgCard', 4.5, false],
  ['gold btn text (#162624)', 'INKBTN', 'goldBtn', 4.5, false],
];
const WHITE = '#FFFFFF';
const INKBTN = '#162624';
const has = (t, k) => (t[k] !== undefined);

let failures = 0;
for (const [key, pal] of Object.entries(PALETTES)) {
  for (const mode of ['light', 'dark']) {
    const t = pal[mode];
    console.log(`\n=== ${pal.name} — ${mode} ===`);
    for (const [label, fg, bg, min, crit] of PAIRS) {
      if (fg === 'teal600Text' && !has(t, 'teal600Text')) { continue; }
      const f = fg === 'WHITE' ? WHITE : fg === 'INKBTN' ? INKBTN : t[fg];
      const r = ratio(f, t[bg]);
      const ok = r >= min;
      if (!ok && crit && key !== 'current') failures++;
      console.log(
        `  ${ok ? 'PASS' : 'FAIL'}  ${label.padEnd(20)} ${f} on ${t[bg]}  ${r.toFixed(2)}:1  (min ${min})`
      );
    }
  }
}
console.log(`\n${failures === 0 ? 'ALL PROPOSED PALETTES PASS — current-baseline failures are informational (shipped defects)' : failures + ' CRITICAL FAILURES IN PROPOSED PALETTES'}`);
process.exit(failures === 0 ? 0 : 1);
