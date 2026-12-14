'use strict';

const path = require('node:path');

const THEME_PALETTES = {
  'KuroStack: Seinen Ink Dark': {
    fill: '#FF3B5C',
    secondary: '#FFD166',
    ink: '#0B0B0E',
    paper: '#F2F2F7',
    bg: '#14141A',
    surface: '#1E1E28',
    border: '#2D2D3A',
    btnFg: '#0B0B0E',
  },
  'KuroStack: Shonen Pop Dark': {
    fill: '#00E5FF',
    secondary: '#FFE600',
    ink: '#090B18',
    paper: '#F5F7FF',
    bg: '#12162C',
    surface: '#1B2142',
    border: '#26305A',
    btnFg: '#090B18',
  },
  'KuroStack: Screentone Night': {
    fill: '#7EE081',
    secondary: '#FF8C61',
    ink: '#101513',
    paper: '#ECF2EE',
    bg: '#19211E',
    surface: '#222D28',
    border: '#2C3B35',
    btnFg: '#101513',
  },
};

const DEFAULT_PALETTE = THEME_PALETTES['KuroStack: Seinen Ink Dark'];

const SFX_POOLS = {
  file: ['カチッ!', 'シュッ!', 'パチッ!'],
  terminal: ['ゴゴゴ!', 'バチッ!', 'ジャキン!'],
  save: ['ドン!!', 'バシッ!', '必殺!'],
  paste: ['ドドド!', 'バーン!'],
  delete: ['ズバッ!', 'ザクッ!'],
  clash: ['ガキン!', 'キィン!', 'シュッ!'],
  awaken: ['覚醒!!', '卍解!!', 'ゴゴゴ!!'],
  finalForm: ['極限!!', '神域!!', '天翔!!'],
};

function resolveThemePalette(themeName) {
  if (typeof themeName === 'string' && THEME_PALETTES[themeName]) {
    return THEME_PALETTES[themeName];
  }
  return DEFAULT_PALETTE;
}

function pickSfx(kind, rng = Math.random) {
  const pool = SFX_POOLS[kind] || SFX_POOLS.clash;
  const idx = Math.min(pool.length - 1, Math.max(0, Math.floor(rng() * pool.length)));
  return pool[idx];
}

function extractFileTag(fileName) {
  if (typeof fileName !== 'string' || fileName.trim() === '') return '';
  const ext = path.extname(fileName).toUpperCase();
  if (!ext || ext.length > 6) return '';
  return ext;
}

/**
 * Classifies significant document edits (multi-line/large paste or line/block delete)
 * while ignoring single-character typing and single-character backspaces.
 */
function classifyDocumentChange(event) {
  const changes = event && Array.isArray(event.contentChanges) ? event.contentChanges : [];
  if (changes.length === 0) return null;

  for (const ch of changes) {
    const text = typeof ch.text === 'string' ? ch.text : '';
    const rangeLen = Number(ch.rangeLength) || 0;
    const startLine = ch.range && ch.range.start ? ch.range.start.line : 0;
    const endLine = ch.range && ch.range.end ? ch.range.end.line : startLine;

    if (text.includes('\n') || text.length >= 12) {
      return 'paste';
    }
    if (endLine > startLine || (text === '' && rangeLen >= 16)) {
      return 'delete';
    }
  }

  return null;
}

module.exports = {
  THEME_PALETTES,
  DEFAULT_PALETTE,
  SFX_POOLS,
  resolveThemePalette,
  pickSfx,
  extractFileTag,
  classifyDocumentChange,
};
