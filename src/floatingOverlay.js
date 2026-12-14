'use strict';

const path = require('node:path');
const { spawn } = require('node:child_process');
const { resolveThemePalette, pickSfx } = require('./themePalettes');

const ALLOWED_POSITIONS = [
  'explorer-bottom',
  'bottom-right',
  'bottom-center',
  'top-bar',
];

function normalizePosition(pos) {
  return ALLOWED_POSITIONS.includes(pos) ? pos : 'top-bar';
}

function normalizeSidebarSide(side) {
  return side === 'right' ? 'right' : 'left';
}

function serializeOverlayPayload(payload) {
  return JSON.stringify(payload).replace(/[\u007F-\uFFFF]/g, (ch) => {
    return `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`;
  });
}

function buildOverlayArgs({ scriptPath, spritesDir, position, sidebarSide = 'left', palette }) {
  return [
    '-NoProfile',
    '-ExecutionPolicy',
    'Bypass',
    '-STA',
    '-File',
    scriptPath,
    '-SpritesDir',
    spritesDir,
    '-Position',
    normalizePosition(position),
    '-SidebarSide',
    normalizeSidebarSide(sidebarSide),
    '-Fill',
    palette.fill,
    '-Secondary',
    palette.secondary,
    '-Ink',
    palette.ink,
    '-Paper',
    palette.paper,
  ];
}

class FloatingOverlayController {
  constructor({
    extensionPath,
    themeName,
    position = 'top-bar',
    sidebarSide = 'left',
    enabled = true,
    platform = process.platform,
    spawnFn = spawn,
    onLog = null,
  }) {
    this.extensionPath = extensionPath;
    this.palette = resolveThemePalette(themeName);
    this.position = normalizePosition(position);
    this.sidebarSide = normalizeSidebarSide(sidebarSide);
    this.enabled = Boolean(enabled);
    this.platform = platform;
    this.spawnFn = spawnFn;
    this.onLog = typeof onLog === 'function' ? onLog : null;
    this.child = null;
    this.disposed = false;
  }

  get isSupported() {
    return this.platform === 'win32';
  }

  get isRunning() {
    return Boolean(this.child && !this.child.killed);
  }

  start() {
    if (this.disposed || !this.enabled || !this.isSupported || this.isRunning) {
      return false;
    }

    const scriptPath = path.join(this.extensionPath, 'overlay', 'kurostack-overlay.ps1');
    const spritesDir = path.join(this.extensionPath, 'assets', 'sprites');
    const args = buildOverlayArgs({
      scriptPath,
      spritesDir,
      position: this.position,
      sidebarSide: this.sidebarSide,
      palette: this.palette,
    });

    try {
      const child = this.spawnFn('powershell.exe', args, {
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      });

      this._pipeLogs(child.stdout, '');
      this._pipeLogs(child.stderr, '[stderr] ');

      child.on('exit', (code) => {
        if (this.onLog && code !== 0 && code !== null) {
          this.onLog(`[overlay exited code=${code}]`);
        }
        if (this.child === child) {
          this.child = null;
        }
      });

      child.on('error', (err) => {
        if (this.onLog && err && err.message) {
          this.onLog(`[overlay spawn error] ${err.message}`);
        }
        if (this.child === child) {
          this.child = null;
        }
      });

      this.child = child;
      return true;
    } catch {
      this.child = null;
      return false;
    }
  }

  _pipeLogs(stream, prefix) {
    if (!stream || typeof stream.on !== 'function' || !this.onLog) return;
    stream.on('data', (chunk) => {
      const lines = String(chunk).split(/\r?\n/);
      for (const raw of lines) {
        const line = raw.trim();
        if (line) {
          this.onLog(prefix ? `${prefix}${line}` : line);
        }
      }
    });
  }

  send(payload) {
    if (!this.isRunning || !this.child.stdin || !this.child.stdin.writable) {
      return false;
    }
    try {
      this.child.stdin.write(`${serializeOverlayPayload(payload)}\n`);
      return true;
    } catch {
      return false;
    }
  }

  notifyAction(kind, sfxText, tag = '') {
    if (!this.enabled || !this.isSupported) return false;
    if (!this.isRunning) {
      this.start();
    }
    return this.send({
      type: 'action',
      kind,
      sfx: sfxText || pickSfx(kind),
      tag,
    });
  }

  chargeCombo(amount = 1) {
    if (!this.enabled || !this.isSupported) return false;
    if (!this.isRunning) {
      this.start();
    }
    return this.send({
      type: 'charge',
      amount: Math.max(1, Number(amount) || 1),
    });
  }

  updateTheme(themeName) {
    this.palette = resolveThemePalette(themeName);
    return this.send({
      type: 'theme',
      fill: this.palette.fill,
      secondary: this.palette.secondary,
      ink: this.palette.ink,
      paper: this.palette.paper,
    });
  }

  updatePosition(position) {
    this.position = normalizePosition(position);
    return this.send({
      type: 'position',
      position: this.position,
    });
  }

  updateSidebarSide(side) {
    this.sidebarSide = normalizeSidebarSide(side);
    return this.send({
      type: 'sidebarSide',
      side: this.sidebarSide,
    });
  }

  updateFocus(focused) {
    return this.send({
      type: 'focus',
      focused: Boolean(focused),
    });
  }

  updateUiMotion(enabled) {
    return this.send({
      type: 'uiMotion',
      enabled: Boolean(enabled),
    });
  }

  updateEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.enabled) {
      return this.start();
    }
    return this.stop();
  }

  stop() {
    if (!this.child) return false;
    const child = this.child;
    this.child = null;
    try {
      if (child.stdin && child.stdin.writable) {
        child.stdin.write('{"type":"quit"}\n');
        child.stdin.end();
      }
    } catch {
      // Ignore pipe close errors during shutdown.
    }
    const killTimer = setTimeout(() => {
      try {
        if (!child.killed) child.kill();
      } catch {
        // Ignore already-exited child.
      }
    }, 350);
    if (typeof killTimer.unref === 'function') {
      killTimer.unref();
    }
    return true;
  }

  dispose() {
    this.disposed = true;
    this.stop();
  }
}

module.exports = {
  ALLOWED_POSITIONS,
  normalizePosition,
  normalizeSidebarSide,
  serializeOverlayPayload,
  buildOverlayArgs,
  FloatingOverlayController,
};
