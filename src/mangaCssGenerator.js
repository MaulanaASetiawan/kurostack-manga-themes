'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { resolveThemePalette } = require('./themePalettes');

/**
 * Converts a local filesystem path to a standard file:/// URI string.
 */
function toFileUri(filePath) {
  return pathToFileURL(path.resolve(filePath)).href;
}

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
 * Generates and saves kurostack-manga-ui.css inside targetDir.
 */
function writeMangaUiCss(targetDir, { themeName, focusDimming = false } = {}) {
  fs.mkdirSync(targetDir, { recursive: true });
  const cssPath = path.join(targetDir, 'kurostack-manga-ui.css');
  const css = generateMangaUiCss({ themeName, focusDimming });
  fs.writeFileSync(cssPath, css, 'utf8');
  return {
    cssPath,
    cssUri: toFileUri(cssPath),
  };
}

module.exports = {
  toFileUri,
  generateMangaUiCss,
  writeMangaUiCss,
};
