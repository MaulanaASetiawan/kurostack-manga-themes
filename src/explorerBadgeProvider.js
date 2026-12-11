'use strict';

const EXPLORER_BADGES = {
  file: ['シュ', 'パチ', 'カチ'],
  save: ['ドン', 'バシ'],
  paste: ['ドド', 'ゴゴ'],
  delete: ['ズバ', 'ザク'],
};

function pickExplorerBadge(kind, rng = Math.random) {
  const pool = EXPLORER_BADGES[kind] || EXPLORER_BADGES.file;
  const idx = Math.min(pool.length - 1, Math.max(0, Math.floor(rng() * pool.length)));
  return pool[idx].slice(0, 2);
}

class ExplorerBadgeProvider {
  constructor({ vscodeApi, enabled = true, durationMs = 1000 }) {
    this.vscode = vscodeApi;
    this.enabled = Boolean(enabled);
    this.durationMs = Math.max(300, Number(durationMs) || 1000);
    this._emitter = new vscodeApi.EventEmitter();
    this.onDidChangeFileDecorations = this._emitter.event;
    this.activeBadges = new Map();
  }

  get activeCount() {
    return this.activeBadges.size;
  }

  updateEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.clearAll();
    }
  }

  flash(uri, kind = 'file', rng = Math.random) {
    if (!this.enabled || !uri || typeof uri.toString !== 'function') {
      return false;
    }

    const key = uri.toString();
    const prev = this.activeBadges.get(key);
    if (prev && prev.timer) {
      clearTimeout(prev.timer);
    }

    const badge = pickExplorerBadge(kind, rng);
    const timer = setTimeout(() => {
      const current = this.activeBadges.get(key);
      if (current && current.timer === timer) {
        this.activeBadges.delete(key);
        this._emitter.fire(uri);
      }
    }, this.durationMs);

    if (typeof timer.unref === 'function') {
      timer.unref();
    }

    this.activeBadges.set(key, {
      uri,
      badge,
      tooltip: `KuroStack SFX: ${badge}`,
      timer,
    });
    this._emitter.fire(uri);
    return true;
  }

  provideFileDecoration(uri) {
    if (!this.enabled || !uri || typeof uri.toString !== 'function') {
      return undefined;
    }
    const entry = this.activeBadges.get(uri.toString());
    if (!entry) return undefined;

    const dec = new this.vscode.FileDecoration(
      entry.badge,
      entry.tooltip,
      new this.vscode.ThemeColor('kurostackManga.explorerSfxForeground')
    );
    dec.propagate = false;
    return dec;
  }

  clearAll() {
    const uris = [];
    for (const entry of this.activeBadges.values()) {
      if (entry.timer) clearTimeout(entry.timer);
      uris.push(entry.uri);
    }
    this.activeBadges.clear();
    if (uris.length > 0) {
      this._emitter.fire(uris);
    }
  }

  dispose() {
    this.clearAll();
    this._emitter.dispose();
  }
}

module.exports = {
  EXPLORER_BADGES,
  pickExplorerBadge,
  ExplorerBadgeProvider,
};
