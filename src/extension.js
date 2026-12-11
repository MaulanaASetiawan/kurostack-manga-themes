'use strict';

const vscode = require('vscode');
const { pickSfx, extractFileTag, classifyDocumentChange } = require('./themePalettes');
const { ExplorerBadgeProvider } = require('./explorerBadgeProvider');
const { FloatingOverlayController } = require('./floatingOverlay');
const { writeMangaUiCss } = require('./mangaCssGenerator');

const THEME_CHOICES = [
  {
    label: 'KuroStack: Seinen Ink Dark',
    description: 'Tinta gelap pekat (#0F0F13) dengan aksen crimson dan emas',
  },
  {
    label: 'KuroStack: Shonen Pop Dark',
    description: 'Indigo malam (#0D1021) dengan aksen kuning listrik dan cyan neon',
  },
  {
    label: 'KuroStack: Screentone Night',
    description: 'Hijau-arang malam (#141A18) dengan aksen matcha sage dan persimmon hangat',
  },
];

const POSITION_CHOICES = [
  { label: 'Explorer Bottom (Left)', value: 'explorer-bottom', description: 'Ruang kosong bawah Explorer' },
  { label: 'Bottom Right', value: 'bottom-right', description: 'Pojok kanan bawah di atas Status Bar' },
  { label: 'Bottom Center', value: 'bottom-center', description: 'Tengah bawah di atas panel' },
  { label: 'Top Toolbar', value: 'top-bar', description: 'Ruang kosong atas dekat Title Bar' },
];

let floatingOverlay = null;
let explorerBadgeProvider = null;
let statusBarItem = null;
let statusTimer = null;
let lastFileUri = '';
let lastTriggerMs = 0;

function readOverlayConfig() {
  const cfg = vscode.workspace.getConfiguration('kurostackManga.overlay');
  return {
    enabled: cfg.get('enabled', true),
    position: cfg.get('position', 'explorer-bottom'),
    statusBarSfx: cfg.get('statusBarSfx', true),
    explorerBadge: cfg.get('explorerBadge', true),
    uiMotion: cfg.get('uiMotion', true),
  };
}

function readActiveTheme() {
  return vscode.workspace.getConfiguration('workbench').get('colorTheme', 'KuroStack: Seinen Ink Dark');
}

function syncGeneratedUiCss(context) {
  if (!context || !context.globalStorageUri || !context.globalStorageUri.fsPath) {
    return null;
  }
  const themeName = readActiveTheme();
  const uiCfg = vscode.workspace.getConfiguration('kurostackManga.uiAnimations');
  const focusDimming = Boolean(uiCfg.get('focusDimming', false));
  return writeMangaUiCss(context.globalStorageUri.fsPath, { themeName, focusDimming });
}

async function applyNativeSmoothMotion() {
  const editorCfg = vscode.workspace.getConfiguration('editor');
  const workbenchCfg = vscode.workspace.getConfiguration('workbench');
  const terminalCfg = vscode.workspace.getConfiguration('terminal.integrated');
  await editorCfg.update('cursorSmoothCaretAnimation', 'on', vscode.ConfigurationTarget.Global);
  await editorCfg.update('cursorBlinking', 'smooth', vscode.ConfigurationTarget.Global);
  await editorCfg.update('smoothScrolling', true, vscode.ConfigurationTarget.Global);
  await workbenchCfg.update('list.smoothScrolling', true, vscode.ConfigurationTarget.Global);
  await terminalCfg.update('smoothScrolling', true, vscode.ConfigurationTarget.Global);
}

function setRestingStatusBar(enabled) {
  if (!statusBarItem) return;
  statusBarItem.text = enabled ? '$(flame) KuroStack' : '$(mute) KuroStack';
}

function fireMangaEvent(kind, { uri = null, tag = '' } = {}) {
  const cfg = readOverlayConfig();
  if (!cfg.enabled) return;

  const now = Date.now();
  if (kind !== 'save' && kind !== 'clash' && kind !== 'file' && now - lastTriggerMs < 160) {
    return;
  }
  lastTriggerMs = now;

  const sfx = pickSfx(kind);
  if (floatingOverlay) {
    floatingOverlay.notifyAction(kind, sfx, tag);
  }

  if (
    cfg.explorerBadge &&
    explorerBadgeProvider &&
    uri &&
    (kind === 'file' || kind === 'save' || kind === 'paste' || kind === 'delete')
  ) {
    explorerBadgeProvider.flash(uri, kind);
  }

  if (cfg.statusBarSfx && statusBarItem) {
    if (statusTimer) {
      clearTimeout(statusTimer);
      statusTimer = null;
    }
    statusBarItem.text = `$(sparkle) ${sfx}${tag ? ' ' + tag : ''}`;
    statusTimer = setTimeout(() => {
      statusTimer = null;
      setRestingStatusBar(readOverlayConfig().enabled);
    }, 1300);
    if (typeof statusTimer.unref === 'function') {
      statusTimer.unref();
    }
  }
}

async function appendCssImportSetting(section, key, cssUri) {
  const cfg = vscode.workspace.getConfiguration(section);
  const current = cfg.get(key, []);
  const filtered = (Array.isArray(current) ? current : []).filter(
    (u) => typeof u === 'string' && !u.includes('kurostack-manga-ui.css')
  );
  filtered.push(cssUri);
  await cfg.update(key, filtered, vscode.ConfigurationTarget.Global);
}

async function toggleOverlayEnabled() {
  const cfg = vscode.workspace.getConfiguration('kurostackManga.overlay');
  const nextEnabled = !cfg.get('enabled', true);
  await cfg.update('enabled', nextEnabled, vscode.ConfigurationTarget.Global);
  if (floatingOverlay) floatingOverlay.updateEnabled(nextEnabled);
  if (explorerBadgeProvider) {
    explorerBadgeProvider.updateEnabled(nextEnabled && cfg.get('explorerBadge', true));
  }
  setRestingStatusBar(nextEnabled);
  vscode.window.setStatusBarMessage(
    `KuroStack Floating Overlay & SFX: ${nextEnabled ? 'ON' : 'OFF'}`,
    2500
  );
}

function activate(context) {
  const initialCfg = readOverlayConfig();
  const initialTheme = readActiveTheme();
  if (vscode.window.activeTextEditor && vscode.window.activeTextEditor.document) {
    lastFileUri = vscode.window.activeTextEditor.document.uri.toString();
  }

  const outputChannel = vscode.window.createOutputChannel('KuroStack Manga');

  floatingOverlay = new FloatingOverlayController({
    extensionPath: context.extensionPath,
    themeName: initialTheme,
    position: initialCfg.position,
    enabled: initialCfg.enabled,
    onLog: (line) => outputChannel.appendLine(line),
  });
  if (initialCfg.enabled) {
    floatingOverlay.start();
    if (!initialCfg.uiMotion) {
      floatingOverlay.updateUiMotion(false);
    }
    if (vscode.window.state && vscode.window.state.focused === false) {
      floatingOverlay.updateFocus(false);
    }
  }
  try {
    syncGeneratedUiCss(context);
  } catch {
    // Ignore pre-generation failure in restricted hosts.
  }

  explorerBadgeProvider = new ExplorerBadgeProvider({
    vscodeApi: vscode,
    enabled: initialCfg.enabled && initialCfg.explorerBadge,
    durationMs: 1000,
  });

  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 95);
  statusBarItem.command = 'kurostackManga.toggleOverlay';
  statusBarItem.tooltip = 'KuroStack Floating Manga Overlay & SFX (Klik untuk toggle ON/OFF)';
  setRestingStatusBar(initialCfg.enabled);
  statusBarItem.show();

  const explorerBadgeSub = vscode.window.registerFileDecorationProvider(explorerBadgeProvider);

  // Triggers when opening or switching files (.js, .py, etc.), never when typing/clicking inside code.
  const editorSwitchSub = vscode.window.onDidChangeActiveTextEditor((editor) => {
    if (!editor || !editor.document) return;
    const nextUri = editor.document.uri.toString();
    if (nextUri !== lastFileUri) {
      lastFileUri = nextUri;
      const tag = extractFileTag(editor.document.fileName);
      fireMangaEvent('file', { uri: editor.document.uri, tag });
    }
  });

  const openTermSub = vscode.window.onDidOpenTerminal(() => {
    fireMangaEvent('terminal', { tag: 'TERM' });
  });
  const activeTermSub = vscode.window.onDidChangeActiveTerminal((terminal) => {
    if (terminal) {
      fireMangaEvent('terminal', { tag: 'TERM' });
    }
  });

  const saveSub = vscode.workspace.onDidSaveTextDocument((doc) => {
    fireMangaEvent('save', { uri: doc ? doc.uri : null, tag: 'SAVE' });
  });

  const changeSub = vscode.workspace.onDidChangeTextDocument((event) => {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document !== event.document) return;
    const kind = classifyDocumentChange(event);
    if (kind) {
      fireMangaEvent(kind, {
        uri: event.document.uri,
        tag: kind === 'paste' ? 'PASTE' : 'CUT',
      });
    }
  });

  const configSub = vscode.workspace.onDidChangeConfiguration((event) => {
    if (event.affectsConfiguration('kurostackManga.overlay')) {
      const nextCfg = readOverlayConfig();
      if (floatingOverlay) {
        floatingOverlay.updatePosition(nextCfg.position);
        floatingOverlay.updateEnabled(nextCfg.enabled);
        floatingOverlay.updateUiMotion(nextCfg.uiMotion);
      }
      if (explorerBadgeProvider) {
        explorerBadgeProvider.updateEnabled(nextCfg.enabled && nextCfg.explorerBadge);
      }
      setRestingStatusBar(nextCfg.enabled);
    }
    if (event.affectsConfiguration('workbench.colorTheme')) {
      const nextTheme = readActiveTheme();
      if (floatingOverlay) floatingOverlay.updateTheme(nextTheme);
      try {
        syncGeneratedUiCss(context);
      } catch {
        // Ignore CSS refresh error.
      }
    }
    if (event.affectsConfiguration('kurostackManga.uiAnimations')) {
      try {
        syncGeneratedUiCss(context);
      } catch {
        // Ignore CSS refresh error.
      }
    }
  });

  const windowStateSub = vscode.window.onDidChangeWindowState((windowState) => {
    if (floatingOverlay) {
      floatingOverlay.updateFocus(Boolean(windowState && windowState.focused));
    }
  });

  const toggleCmd = vscode.commands.registerCommand('kurostackManga.toggleOverlay', toggleOverlayEnabled);

  const moveCmd = vscode.commands.registerCommand('kurostackManga.moveOverlay', async () => {
    const picked = await vscode.window.showQuickPick(POSITION_CHOICES, {
      title: 'KuroStack Floating Overlay Position',
      placeHolder: 'Pilih ruang kosong tempat duel samurai melayang',
    });
    if (!picked) return;
    const cfg = vscode.workspace.getConfiguration('kurostackManga.overlay');
    await cfg.update('position', picked.value, vscode.ConfigurationTarget.Global);
    if (floatingOverlay) {
      floatingOverlay.updatePosition(picked.value);
    }
  });

  const clashCmd = vscode.commands.registerCommand('kurostackManga.triggerClash', () => {
    fireMangaEvent('clash', { tag: 'CLASH' });
  });

  const applyPresetCmd = vscode.commands.registerCommand('kurostackManga.applyPreset', async () => {
    const picked = await vscode.window.showQuickPick(THEME_CHOICES, {
      title: 'KuroStack Manga Preset',
      placeHolder: 'Pilih varian tema dark manga untuk diterapkan bersama ikon & preset font',
    });
    if (!picked) return;

    const workbenchCfg = vscode.workspace.getConfiguration('workbench');
    const editorCfg = vscode.workspace.getConfiguration('editor');

    await workbenchCfg.update('colorTheme', picked.label, vscode.ConfigurationTarget.Global);
    await workbenchCfg.update('iconTheme', 'kurostack-manga-ink-icons', vscode.ConfigurationTarget.Global);
    await editorCfg.update(
      'fontFamily',
      "'JetBrains Mono', 'Cascadia Code', 'Fira Code', Consolas, monospace",
      vscode.ConfigurationTarget.Global
    );
    await editorCfg.update('fontLigatures', true, vscode.ConfigurationTarget.Global);
    await editorCfg.update('bracketPairColorization.enabled', true, vscode.ConfigurationTarget.Global);
    await applyNativeSmoothMotion();

    if (floatingOverlay) floatingOverlay.updateTheme(picked.label);
    try {
      syncGeneratedUiCss(context);
    } catch {
      // Ignore CSS refresh error.
    }
    vscode.window.showInformationMessage(
      `${picked.label}, Manga Ink Icons, dan animasi caret/scrolling mulus aktif. Font memakai fallback otomatis jika JetBrains Mono / Cascadia Code / Fira Code belum terpasang di OS.`
    );
  });

  const setupUiCssCmd = vscode.commands.registerCommand('kurostackManga.setupUiCss', async () => {
    const generated = syncGeneratedUiCss(context);
    if (!generated) {
      vscode.window.showErrorMessage('Gagal membuat stylesheet KuroStack Manga UI CSS.');
      return;
    }

    const customUiExt = vscode.extensions.getExtension('subframe7536.custom-ui-style');
    const customCssExt = vscode.extensions.getExtension('be5invis.vscode-custom-css');
    const picks = [
      {
        id: 'native',
        label: '$(sparkle) Aktifkan Smooth Caret & Scrolling Bawaan',
        description: 'Zero ekstra ekstensi, langsung aktif sekarang',
      },
      {
        id: 'custom-ui-style',
        label: '$(paintcan) Hubungkan ke Custom UI Style (DOM Chrome CSS)',
        description: customUiExt
          ? 'Terpasang: otomatis isi custom-ui-style.external.imports'
          : 'Salin file URI & panduan pasang subframe7536.custom-ui-style',
      },
    ];
    if (customCssExt) {
      picks.push({
        id: 'custom-css-loader',
        label: '$(plug) Hubungkan ke Custom CSS and JS Loader',
        description: 'Terpasang: otomatis isi vscode_custom_css.imports',
      });
    }
    picks.push(
      {
        id: 'copy',
        label: '$(clippy) Salin URI Stylesheet (file:///)',
        description: generated.cssUri,
      },
      {
        id: 'open',
        label: '$(file-code) Buka File kurostack-manga-ui.css',
        description: generated.cssPath,
      }
    );

    const choice = await vscode.window.showQuickPick(picks, {
      title: 'KuroStack Manga UI Animations (Style vscode-animations)',
      placeHolder: 'Pilih metode animasi UI bertema KuroStack',
    });
    if (!choice) return;

    if (choice.id === 'native') {
      await applyNativeSmoothMotion();
      vscode.window.showInformationMessage(
        'KuroStack Smooth Caret & Scrolling bawaan IDE sudah diaktifkan.'
      );
      return;
    }

    if (choice.id === 'custom-ui-style') {
      if (!customUiExt) {
        await vscode.env.clipboard.writeText(generated.cssUri);
        vscode.window.showInformationMessage(
          `Ekstensi "subframe7536.custom-ui-style" belum terpasang. URI CSS sudah disalin (${generated.cssUri}); pasang ekstensi Custom UI Style terlebih dulu lalu jalankan perintah ini lagi.`
        );
        return;
      }
      await appendCssImportSetting('custom-ui-style', 'external.imports', generated.cssUri);
      vscode.window.showInformationMessage(
        'KuroStack Manga UI CSS ditambahkan ke Custom UI Style. Jalankan "Custom UI Style: Reload" (atau Reload Window) untuk menerapkan animasi DOM.'
      );
      return;
    }

    if (choice.id === 'custom-css-loader') {
      await appendCssImportSetting('vscode_custom_css', 'imports', generated.cssUri);
      vscode.window.showInformationMessage(
        'KuroStack Manga UI CSS ditambahkan ke Custom CSS and JS Loader. Jalankan "Reload Custom CSS and JS" untuk menerapkan.'
      );
      return;
    }

    if (choice.id === 'copy') {
      await vscode.env.clipboard.writeText(generated.cssUri);
      vscode.window.showInformationMessage(`URI disalin: ${generated.cssUri}`);
      return;
    }

    if (choice.id === 'open') {
      const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(generated.cssPath));
      await vscode.window.showTextDocument(doc);
    }
  });

  context.subscriptions.push(
    outputChannel,
    statusBarItem,
    explorerBadgeSub,
    editorSwitchSub,
    openTermSub,
    activeTermSub,
    saveSub,
    changeSub,
    configSub,
    windowStateSub,
    toggleCmd,
    moveCmd,
    clashCmd,
    applyPresetCmd,
    setupUiCssCmd,
    { dispose: () => deactivate() }
  );
}

function deactivate() {
  if (statusTimer) {
    clearTimeout(statusTimer);
    statusTimer = null;
  }
  if (floatingOverlay) {
    floatingOverlay.dispose();
  }
  if (explorerBadgeProvider) {
    explorerBadgeProvider.dispose();
  }
}

module.exports = {
  activate,
  deactivate,
};
