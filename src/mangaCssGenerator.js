'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { resolveThemePalette } = require('./themePalettes');

const MARKER_START = '<!-- KUROSTACK-MANGA-UI-START -->';
const MARKER_END = '<!-- KUROSTACK-MANGA-UI-END -->';
const WORKBENCH_CANDIDATES = [
  path.join('out', 'vs', 'code', 'electron-sandbox', 'workbench', 'workbench.esm.html'),
  path.join('out', 'vs', 'code', 'electron-sandbox', 'workbench', 'workbench.html'),
  path.join('out', 'vs', 'code', 'electron-browser', 'workbench', 'workbench.esm.html'),
  path.join('out', 'vs', 'code', 'electron-browser', 'workbench', 'workbench.html'),
];

/**
 * Builds the theme-synced KuroStack Manga UI CSS stylesheet for IDE workbench chrome.
 */
function generateMangaUiCss({ themeName, focusDimming = false } = {}) {
  const palette = resolveThemePalette(themeName);
  const focusRule = focusDimming
    ? `
/* Focus Dimming */
.monaco-workbench .part.editor > .content .editor-group-container:not(.active) {
  opacity: 0.78;
  transition: opacity 200ms ease;
}
`
    : '';

  return `/* KuroStack Manga UI Animations - Generated for ${themeName || 'KuroStack: Seinen Ink Dark'} */
:root {
  --ks-accent: ${palette.fill};
  --ks-secondary: ${palette.secondary};
  --ks-ink: ${palette.ink};
  --ks-paper: ${palette.paper};
  --ks-surface: ${palette.surface};
  --ks-border: ${palette.border};
  --ks-ease: cubic-bezier(0.2, 0.9, 0.3, 1.05);
}

@keyframes kurostackPaletteIn {
  0% {
    opacity: 0;
    transform: translateY(-10px) scale(0.97);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes kurostackTabIn {
  0% {
    opacity: 0;
    transform: translateY(-6px) scaleX(0.94);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scaleX(1);
  }
}

@keyframes kurostackPopIn {
  0% {
    opacity: 0;
    transform: scale(0.94) translateY(-3px);
  }
  100% {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

@keyframes kurostackSheen {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

@keyframes kurostackIconPop {
  0% {
    transform: scale(0.84);
  }
  60% {
    transform: scale(1.14);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes kurostackToastIn {
  0% {
    opacity: 0;
    transform: translateX(22px) scale(0.96);
  }
  100% {
    opacity: 1;
    transform: translateX(0) scale(1);
  }
}

@keyframes kurostackFindIn {
  0% {
    opacity: 0;
    transform: translateY(-10px) scaleY(0.9);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scaleY(1);
  }
}

@keyframes kurostackPanelRise {
  0% {
    opacity: 0;
    transform: translateY(8px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 1. Command Palette */
.quick-input-widget {
  animation: kurostackPaletteIn 180ms var(--ks-ease);
  border-top: 2px solid var(--ks-accent) !important;
  box-shadow: 4px 4px 0 var(--ks-ink), 0 14px 36px rgba(0, 0, 0, 0.55) !important;
}

/* 2. Editor Tabs & Flowing Katana-Sheen Underline */
.monaco-workbench .part.editor > .content .editor-group-container > .title .tabs-container > .tab {
  position: relative;
  animation: kurostackTabIn 160ms var(--ks-ease);
  transition: transform 140ms var(--ks-ease), background-color 140ms ease, color 140ms ease;
}

.monaco-workbench .part.editor > .content .editor-group-container > .title .tabs-container > .tab .tab-actions .action-label {
  transition: transform 130ms var(--ks-ease), color 130ms ease;
}

.monaco-workbench .part.editor > .content .editor-group-container > .title .tabs-container > .tab .tab-actions .action-label:hover {
  transform: scale(1.18);
  color: var(--ks-accent) !important;
}

.monaco-workbench .part.editor > .content .editor-group-container > .title .tabs-container > .tab.active::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  z-index: 10;
  pointer-events: none;
  background: linear-gradient(90deg, var(--ks-accent), var(--ks-secondary), var(--ks-paper), var(--ks-accent));
  background-size: 220% 100%;
  animation: kurostackTabIn 180ms var(--ks-ease), kurostackSheen 3.2s linear infinite;
}

/* 3. Explorer, Sidebar List Items & Smooth Chevron Twist */
.monaco-list-row {
  transition: transform 130ms var(--ks-ease), background-color 120ms ease, box-shadow 130ms ease;
}

.monaco-list-row:hover,
.monaco-list-row.focused,
.monaco-list-row.selected {
  transform: translateX(4px);
}

.monaco-list-row.focused,
.monaco-list-row.selected {
  box-shadow: inset 3px 0 0 var(--ks-accent);
}

.monaco-tl-twistie {
  transition: transform 150ms var(--ks-ease), color 150ms ease;
}

.monaco-list-row:hover .monaco-tl-twistie {
  color: var(--ks-accent) !important;
}

/* 4. Smooth Mode Layout Transitions */
.monaco-workbench .part.sidebar,
.monaco-workbench .part.auxiliarybar,
.monaco-workbench .part.panel,
.monaco-split-view2 > .monaco-scrollable-element > .split-view-container > .split-view-view {
  transition: width 160ms var(--ks-ease), height 160ms var(--ks-ease), left 160ms var(--ks-ease), top 160ms var(--ks-ease);
}

/* 5. Hover Tooltips, Autocomplete Suggest & Context Menus */
.monaco-hover,
.suggest-widget,
.context-view .monaco-menu-container {
  animation: kurostackPopIn 140ms var(--ks-ease);
  border-top: 2px solid var(--ks-accent) !important;
  box-shadow: 3px 3px 0 var(--ks-ink), 0 8px 24px rgba(0, 0, 0, 0.45) !important;
}

/* 6. Scrollbar Slider Smooth Reveal */
.monaco-scrollable-element > .scrollbar > .slider {
  transition: opacity 160ms ease, background-color 140ms ease, transform 140ms ease;
}

/* 7. Activity Bar Icon Bounce & Active Ink Indicator */
.monaco-workbench .part.activitybar > .content .monaco-action-bar .action-item {
  transition: transform 140ms var(--ks-ease), filter 160ms ease;
  will-change: transform;
}

.monaco-workbench .part.activitybar > .content .monaco-action-bar .action-item:hover {
  transform: scale(1.12);
  filter: drop-shadow(0 0 6px var(--ks-accent));
}

.monaco-workbench .part.activitybar > .content .monaco-action-bar .action-item.checked .active-item-indicator,
.monaco-workbench .part.activitybar > .content .monaco-action-bar .action-item.checked .action-label {
  animation: kurostackIconPop 220ms var(--ks-ease);
}

/* 8. Gliding Manga Ink Cursor */
.monaco-editor .cursor {
  transition: left 65ms ease-out, top 65ms ease-out !important;
  box-shadow: 0 0 8px var(--ks-accent);
}

/* 9. Notification Toasts & Dialog Modals */
.notifications-toasts .notification-toast,
.monaco-dialog-box {
  animation: kurostackToastIn 180ms var(--ks-ease);
  border-left: 3px solid var(--ks-accent) !important;
  box-shadow: 4px 4px 0 var(--ks-ink), 0 12px 28px rgba(0, 0, 0, 0.5) !important;
}

/* 10. Find/Replace Bar Slide-Down & Focused Input Glow */
.monaco-editor .find-widget.visible {
  animation: kurostackFindIn 160ms var(--ks-ease);
  border-bottom: 2px solid var(--ks-accent) !important;
}

.monaco-inputbox.synthetic-focus {
  box-shadow: 0 0 0 1px var(--ks-accent), 0 0 8px var(--ks-accent) !important;
  transition: box-shadow 140ms ease;
}

/* 11. Bottom Panel Reveal, Command Center & Status Bar Micro-Motion */
.monaco-workbench .part.panel .composite.viewlet {
  animation: kurostackPanelRise 170ms var(--ks-ease);
}

.monaco-workbench .part.titlebar .command-center .action-label {
  transition: transform 130ms var(--ks-ease), border-color 140ms ease, box-shadow 140ms ease;
}

.monaco-workbench .part.titlebar .command-center .action-label:hover {
  border-color: var(--ks-accent) !important;
  box-shadow: 0 0 8px var(--ks-accent);
}

.monaco-workbench .part.statusbar .statusbar-item {
  transition: transform 120ms var(--ks-ease), background-color 120ms ease;
}

.monaco-workbench .part.statusbar .statusbar-item:hover {
  transform: translateY(-1px);
}
${focusRule}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
  }
}
`;
}

/**
 * Locates the active IDE workbench HTML file under appRoot.
 */
function findWorkbenchHtml(appRoot) {
  if (!appRoot) return null;
  for (const rel of WORKBENCH_CANDIDATES) {
    const candidate = path.join(appRoot, rel);
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

/**
 * Removes only the KuroStack style block from workbench HTML, preserving other edits.
 */
function stripInjectedBlock(html) {
  const start = html.indexOf(MARKER_START);
  if (start === -1) return html;
  const end = html.indexOf(MARKER_END, start);
  if (end === -1) return html;
  const cutStart = start > 0 && html[start - 1] === '\n' ? start - 1 : start;
  return html.slice(0, cutStart) + html.slice(end + MARKER_END.length);
}

/**
 * Returns true if the IDE workbench HTML currently contains the KuroStack block.
 */
function isWorkbenchPatched(appRoot) {
  const htmlPath = findWorkbenchHtml(appRoot);
  if (!htmlPath) return false;
  const html = fs.readFileSync(htmlPath, 'utf8');
  return html.includes(MARKER_START) && html.includes(MARKER_END);
}

function requireWorkbenchHtml(appRoot) {
  const htmlPath = findWorkbenchHtml(appRoot);
  if (!htmlPath) {
    throw new Error('File workbench HTML IDE tidak ditemukan di appRoot.');
  }
  return htmlPath;
}

function psSingleQuote(str) {
  return String(str).replace(/'/g, "''");
}

function isPermissionError(err) {
  return Boolean(err && (err.code === 'EACCES' || err.code === 'EPERM'));
}

function buildElevatedOpsScript(ops) {
  const lines = ["$ErrorActionPreference = 'Stop'"];
  for (const op of ops) {
    if (op.kind === 'copy') {
      lines.push(
        `Copy-Item -LiteralPath '${psSingleQuote(op.from)}' -Destination '${psSingleQuote(op.to)}' -Force`
      );
    } else if (op.kind === 'remove') {
      const target = psSingleQuote(op.target);
      lines.push(`if (Test-Path -LiteralPath '${target}') { Remove-Item -LiteralPath '${target}' -Force }`);
    }
  }
  return `${lines.join('\n')}\n`;
}

async function runElevatedPowerShellOps(ops, { spawnFn = spawn } = {}) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kurostack-uac-'));
  const scriptPath = path.join(tmpDir, 'apply-workbench.ps1');
  fs.writeFileSync(scriptPath, buildElevatedOpsScript(ops), 'utf8');

  try {
    await new Promise((resolve, reject) => {
      const args = [
        '-NoProfile',
        '-Command',
        `$p = Start-Process powershell.exe -Verb RunAs -Wait -PassThru -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','${psSingleQuote(scriptPath)}'; exit $p.ExitCode`,
      ];
      const child = spawnFn('powershell.exe', args, { stdio: 'ignore', windowsHide: true });
      child.on('error', reject);
      child.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`Izin Administrator (UAC) dibatalkan atau gagal (exit code ${code}).`));
        }
      });
    });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function planWorkbenchEnable(appRoot, { themeName, focusDimming = false } = {}) {
  const htmlPath = requireWorkbenchHtml(appRoot);
  const clean = stripInjectedBlock(fs.readFileSync(htmlPath, 'utf8'));
  let anchor = clean.lastIndexOf('</head>');
  if (anchor === -1) anchor = clean.lastIndexOf('</html>');
  if (anchor === -1) {
    throw new Error('Format workbench HTML tidak dikenali.');
  }

  const backupPath = `${htmlPath}.kurostack.bak`;
  const needsBackup = !fs.existsSync(backupPath);
  const safeCss = generateMangaUiCss({ themeName, focusDimming }).replace(/<\/style/gi, '<\\/style');
  const block = `\n${MARKER_START}\n<style id="kurostack-manga-ui">\n${safeCss}</style>\n${MARKER_END}`;
  return {
    htmlPath,
    backupPath,
    needsBackup,
    clean,
    updated: clean.slice(0, anchor) + block + clean.slice(anchor),
  };
}

function planWorkbenchDisable(appRoot) {
  const htmlPath = requireWorkbenchHtml(appRoot);
  const raw = fs.readFileSync(htmlPath, 'utf8');
  const cleaned = stripInjectedBlock(raw);
  return { htmlPath, changed: cleaned !== raw, cleaned };
}

/**
 * Injects theme-synced KuroStack UI CSS directly into workbench HTML with backup.
 */
// shortcut: does not patch product.json checksums, upgrade if users want the corrupt-installation notice hidden automatically
function enableWorkbenchUiCss(appRoot, { themeName, focusDimming = false } = {}) {
  const plan = planWorkbenchEnable(appRoot, { themeName, focusDimming });
  if (plan.needsBackup) {
    fs.writeFileSync(plan.backupPath, plan.clean, 'utf8');
  }
  fs.writeFileSync(plan.htmlPath, plan.updated, 'utf8');
  return { htmlPath: plan.htmlPath, backupPath: plan.backupPath };
}

async function enableWorkbenchUiCssElevated(appRoot, { themeName, focusDimming = false } = {}, opts = {}) {
  const plan = planWorkbenchEnable(appRoot, { themeName, focusDimming });
  const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kurostack-stage-'));
  try {
    const ops = [];
    if (plan.needsBackup) {
      const tmpBackup = path.join(stageDir, 'workbench.bak');
      fs.writeFileSync(tmpBackup, plan.clean, 'utf8');
      ops.push({ kind: 'copy', from: tmpBackup, to: plan.backupPath });
    }
    const tmpPatched = path.join(stageDir, 'workbench.patched.html');
    fs.writeFileSync(tmpPatched, plan.updated, 'utf8');
    ops.push({ kind: 'copy', from: tmpPatched, to: plan.htmlPath });

    await runElevatedPowerShellOps(ops, opts);
    return { htmlPath: plan.htmlPath, backupPath: plan.backupPath };
  } finally {
    fs.rmSync(stageDir, { recursive: true, force: true });
  }
}

/**
 * Strips the KuroStack style block from workbench HTML without removing backup.
 */
function disableWorkbenchUiCss(appRoot) {
  const plan = planWorkbenchDisable(appRoot);
  if (plan.changed) {
    fs.writeFileSync(plan.htmlPath, plan.cleaned, 'utf8');
  }
  return { htmlPath: plan.htmlPath, changed: plan.changed };
}

async function disableWorkbenchUiCssElevated(appRoot, opts = {}) {
  const plan = planWorkbenchDisable(appRoot);
  if (!plan.changed) {
    return { htmlPath: plan.htmlPath, changed: false };
  }
  const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kurostack-stage-'));
  try {
    const tmpCleaned = path.join(stageDir, 'workbench.clean.html');
    fs.writeFileSync(tmpCleaned, plan.cleaned, 'utf8');
    await runElevatedPowerShellOps([{ kind: 'copy', from: tmpCleaned, to: plan.htmlPath }], opts);
    return { htmlPath: plan.htmlPath, changed: true };
  } finally {
    fs.rmSync(stageDir, { recursive: true, force: true });
  }
}

/**
 * Restores the original workbench HTML from backup (or strips the block if absent).
 */
function restoreWorkbenchBackup(appRoot) {
  const htmlPath = requireWorkbenchHtml(appRoot);
  const backupPath = `${htmlPath}.kurostack.bak`;
  if (fs.existsSync(backupPath)) {
    fs.copyFileSync(backupPath, htmlPath);
    fs.unlinkSync(backupPath);
    return { htmlPath, restoredFromBackup: true };
  }
  disableWorkbenchUiCss(appRoot);
  return { htmlPath, restoredFromBackup: false };
}

async function restoreWorkbenchBackupElevated(appRoot, opts = {}) {
  const htmlPath = requireWorkbenchHtml(appRoot);
  const backupPath = `${htmlPath}.kurostack.bak`;
  if (fs.existsSync(backupPath)) {
    await runElevatedPowerShellOps(
      [
        { kind: 'copy', from: backupPath, to: htmlPath },
        { kind: 'remove', target: backupPath },
      ],
      opts
    );
    return { htmlPath, restoredFromBackup: true };
  }
  await disableWorkbenchUiCssElevated(appRoot, opts);
  return { htmlPath, restoredFromBackup: false };
}

module.exports = {
  MARKER_START,
  MARKER_END,
  WORKBENCH_CANDIDATES,
  generateMangaUiCss,
  findWorkbenchHtml,
  stripInjectedBlock,
  isWorkbenchPatched,
  isPermissionError,
  buildElevatedOpsScript,
  enableWorkbenchUiCss,
  enableWorkbenchUiCssElevated,
  disableWorkbenchUiCss,
  disableWorkbenchUiCssElevated,
  restoreWorkbenchBackup,
  restoreWorkbenchBackupElevated,
};
