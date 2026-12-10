'use strict';

const {
  resolveThemePalette,
  pickSfx,
  buildVfxSvg,
  toDataUri,
} = require('./svgFactory');

const DEFAULT_CONFIG = {
  enabled: true,
  onClick: true,
  onSave: true,
  onPaste: true,
  onDelete: true,
  cooldownMs: 180,
  durationMs: 550,
  scale: 1.0,
};

function clamp(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeConfig(raw = {}) {
  return {
    enabled: raw.enabled !== false,
    onClick: raw.onClick !== false,
    onSave: raw.onSave !== false,
    onPaste: raw.onPaste !== false,
    onDelete: raw.onDelete !== false,
    cooldownMs: clamp(raw.cooldownMs, 50, 2000, DEFAULT_CONFIG.cooldownMs),
    durationMs: clamp(raw.durationMs, 250, 1500, DEFAULT_CONFIG.durationMs),
    scale: clamp(raw.scale, 0.6, 1.8, DEFAULT_CONFIG.scale),
  };
}

/**
 * Classifies significant editor changes (multi-line/large paste or line/block delete)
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

const TRIGGER_FLAG = {
  click: 'onClick',
  save: 'onSave',
  paste: 'onPaste',
  delete: 'onDelete',
};

class VfxEngine {
  constructor({ vscodeApi, config, themeName, maxActive = 6, nowFn = Date.now, rngFn = Math.random }) {
    this.vscode = vscodeApi;
    this.config = normalizeConfig(config);
    this.palette = resolveThemePalette(themeName);
    this.maxActive = maxActive;
    this.nowFn = nowFn;
    this.rngFn = rngFn;
    this.lastTriggerMs = 0;
    this.seq = 0;
    this.activeItems = [];
  }

  get activeCount() {
    return this.activeItems.length;
  }

  updateConfig(nextConfig) {
    this.config = normalizeConfig(nextConfig);
    if (!this.config.enabled) {
      this.disposeAll();
    }
  }

  updateTheme(themeName) {
    this.palette = resolveThemePalette(themeName);
  }

  trigger(editor, kind = 'click') {
    if (!this.config.enabled || !editor || !editor.selection) {
      return false;
    }

    const flag = TRIGGER_FLAG[kind];
    if (flag && !this.config[flag]) {
      return false;
    }

    const now = this.nowFn();
    // Save actions bypass click/edit cooldown so Ctrl+S right after clicking always fires.
    if (kind !== 'save' && now - this.lastTriggerMs < this.config.cooldownMs) {
      return false;
    }
    this.lastTriggerMs = now;

    if (this.activeItems.length >= this.maxActive) {
      const oldest = this.activeItems.shift();
      this._cleanupItem(oldest);
    }

    this.seq += 1;
    const text = pickSfx(kind, this.rngFn);
    const svg = buildVfxSvg({
      text,
      kind,
      palette: this.palette,
      durationMs: this.config.durationMs,
      scale: this.config.scale,
      seq: this.seq,
    });
    const dataUri = toDataUri(svg);

    const pos = editor.selection.active;
    const widthPx = Math.round(150 * this.config.scale);
    const heightPx = Math.round(80 * this.config.scale);
    // Avoid top-edge clipping when cursor is on line 0 or 1.
    const topCss = pos.line <= 1 ? '1.35em' : '-2.4em';

    const decorationType = this.vscode.window.createTextEditorDecorationType({
      textDecoration: 'none; position: relative;',
      rangeBehavior: this.vscode.DecorationRangeBehavior.ClosedClosed,
      before: {
        contentText: '',
        textDecoration:
          `none; position: absolute; pointer-events: none; z-index: 99; ` +
          `top: ${topCss}; left: 0.2em; width: ${widthPx}px; height: ${heightPx}px; ` +
          `background-repeat: no-repeat; background-size: contain; ` +
          `background-image: url("${dataUri}");`,
      },
    });

    const range = new this.vscode.Range(pos, pos);
    editor.setDecorations(decorationType, [range]);

    const item = { decorationType, timer: null };
    item.timer = setTimeout(() => {
      this.activeItems = this.activeItems.filter((entry) => entry !== item);
      this._cleanupItem(item);
    }, this.config.durationMs + 80);

    if (typeof item.timer.unref === 'function') {
      item.timer.unref();
    }

    this.activeItems.push(item);
    return true;
  }

  _cleanupItem(item) {
    if (!item) return;
    if (item.timer) {
      clearTimeout(item.timer);
      item.timer = null;
    }
    try {
      item.decorationType.dispose();
    } catch {
      // Ignore dispose errors if editor already closed.
    }
  }

  disposeAll() {
    const items = this.activeItems.splice(0, this.activeItems.length);
    for (const item of items) {
      this._cleanupItem(item);
    }
  }
}

module.exports = {
  DEFAULT_CONFIG,
  normalizeConfig,
  classifyDocumentChange,
  VfxEngine,
};
