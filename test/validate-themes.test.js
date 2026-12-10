'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const THEMES_DIR = path.join(__dirname, '..', 'themes');
const THEME_FILES = [
  'kurostack-seinen-ink-dark.json',
  'kurostack-shonen-pop-dark.json',
  'kurostack-screentone-night.json',
];

function parseHex(hex) {
  const clean = hex.replace('#', '');
  const rgbHex = clean.length === 8 ? clean.slice(0, 6) : clean;
  const r = parseInt(rgbHex.slice(0, 2), 16) / 255;
  const g = parseInt(rgbHex.slice(2, 4), 16) / 255;
  const b = parseInt(rgbHex.slice(4, 6), 16) / 255;
  return [r, g, b];
}

function linearize(c) {
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex) {
  const [r, g, b] = parseHex(hex).map(linearize);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fgHex, bgHex) {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const CORE_SYNTAX_NAMES = [
  'Comments',
  'Keywords and Control Flow',
  'Operators and Punctuation',
  'Strings',
  'Numbers, Booleans, and Constants',
  'Functions and Methods',
  'Types, Classes, and Interfaces',
  'Variables',
  'Parameters and Properties',
];

for (const file of THEME_FILES) {
  test(`${file}: valid schema, distinct syntax colors, and WCAG AA >= 4.5:1`, () => {
    const raw = fs.readFileSync(path.join(THEMES_DIR, file), 'utf8');
    const theme = JSON.parse(raw);

    assert.equal(theme.type, 'dark');
    assert.equal(theme.semanticHighlighting, true);
    assert.ok(theme.colors['focusBorder'], 'focusBorder must be defined');

    const editorBg = theme.colors['editor.background'];
    assert.ok(editorBg, 'editor.background must exist');

    const uiPairs = [
      ['editor.foreground', 'editor.background'],
      ['sideBar.foreground', 'sideBar.background'],
      ['tab.activeForeground', 'tab.activeBackground'],
      ['tab.inactiveForeground', 'tab.inactiveBackground'],
      ['statusBar.foreground', 'statusBar.background'],
      ['button.foreground', 'button.background'],
      ['badge.foreground', 'badge.background'],
      ['input.foreground', 'input.background'],
      ['input.placeholderForeground', 'input.background'],
    ];

    for (const [fgKey, bgKey] of uiPairs) {
      const fg = theme.colors[fgKey];
      const bg = theme.colors[bgKey];
      assert.ok(fg && bg, `Missing UI color key: ${fgKey} or ${bgKey}`);
      const ratio = contrastRatio(fg, bg);
      assert.ok(
        ratio >= 4.5,
        `${file} UI pair ${fgKey} (${fg}) on ${bgKey} (${bg}) contrast ${ratio.toFixed(2)} < 4.5`
      );
    }

    const tokenMap = new Map(theme.tokenColors.map((entry) => [entry.name, entry.settings.foreground]));
    const seenColors = new Set();

    for (const roleName of CORE_SYNTAX_NAMES) {
      const color = tokenMap.get(roleName);
      assert.ok(color, `${file} missing token role: ${roleName}`);
      assert.ok(
        !seenColors.has(color.toUpperCase()),
        `${file} duplicate syntax color ${color} for ${roleName}`
      );
      seenColors.add(color.toUpperCase());

      const ratio = contrastRatio(color, editorBg);
      assert.ok(
        ratio >= 4.5,
        `${file} syntax role "${roleName}" (${color}) on ${editorBg} contrast ${ratio.toFixed(2)} < 4.5`
      );
    }
  });
}
