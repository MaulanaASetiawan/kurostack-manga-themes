'use strict';

const vscode = require('vscode');
const { pickSfx, extractFileTag, classifyDocumentChange } = require('./themePalettes');
const { ExplorerBadgeProvider } = require('./explorerBadgeProvider');
const { FloatingOverlayController } = require('./floatingOverlay');
const {
  isWorkbenchPatched,
  isPermissionError,
  enableWorkbenchUiCss,
  enableWorkbenchUiCssElevated,
  disableWorkbenchUiCss,
  disableWorkbenchUiCssElevated,
  restoreWorkbenchBackup,
  restoreWorkbenchBackupElevated,
} = require('./mangaCssGenerator');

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
  { label: 'Top Toolbar (Default)', value: 'top-bar', description: 'Ruang kosong atas dekat Title Bar' },
  { label: 'Explorer Bottom (Auto Side)', value: 'explorer-bottom', description: 'Ruang kosong bawah Explorer (otomatis ikut kiri/kanan)' },
  { label: 'Bottom Right', value: 'bottom-right', description: 'Pojok kanan bawah di atas Status Bar' },
  { label: 'Bottom Center', value: 'bottom-center', description: 'Tengah bawah di atas panel' },
];

let floatingOverlay = null;
let explorerBadgeProvider = null;
let statusBarItem = null;
let statusTimer = null;
let lastFileUri = '';
let lastTriggerMs = 0;
let typingHits = 0;
let lastChargeMs = 0;

function readOverlayConfig() {
  const cfg = vscode.workspace.getConfiguration('kurostackManga.overlay');
  return {
    enabled: cfg.get('enabled', true),
    position: cfg.get('position', 'top-bar'),
    statusBarSfx: cfg.get('statusBarSfx', true),
    explorerBadge: cfg.get('explorerBadge', true),
    uiMotion: cfg.get('uiMotion', true),
  };
}

function readActiveTheme() {
  return vscode.workspace.getConfiguration('workbench').get('colorTheme', 'KuroStack: Seinen Ink Dark');
}

function readSidebarLocation() {
  return vscode.workspace.getConfiguration('workbench').get('sideBar.location', 'left');
}

function refreshPatchedUiCss() {
  try {
    const appRoot = vscode.env.appRoot;
    if (!isWorkbenchPatched(appRoot)) return false;
    const uiCfg = vscode.workspace.getConfiguration('kurostackManga.uiAnimations');
    enableWorkbenchUiCss(appRoot, {
      themeName: readActiveTheme(),
      focusDimming: Boolean(uiCfg.get('focusDimming', false)),
    });
    return true;
  } catch {
    return false;
  }
}

async function promptReload(message) {
  const action = await vscode.window.showInformationMessage(message, 'Reload Window');
  if (action === 'Reload Window') {
    await vscode.commands.executeCommand('workbench.action.reloadWindow');
  }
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
  if (kind !== 'save' && kind !== 'clash' && kind !== 'awaken' && kind !== 'finalForm' && kind !== 'file' && now - lastTriggerMs < 160) {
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
  const initialSidebarSide = readSidebarLocation();
  if (vscode.window.activeTextEditor && vscode.window.activeTextEditor.document) {
    lastFileUri = vscode.window.activeTextEditor.document.uri.toString();
  }

  const outputChannel = vscode.window.createOutputChannel('KuroStack Manga');

  floatingOverlay = new FloatingOverlayController({
    extensionPath: context.extensionPath,
    themeName: initialTheme,
    position: initialCfg.position,
    sidebarSide: initialSidebarSide,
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
    } else if (event.contentChanges && event.contentChanges.length > 0) {
      typingHits += 1;
      const now = Date.now();
      if (typingHits >= 12 && now - lastChargeMs >= 1800) {
        typingHits = 0;
        lastChargeMs = now;
        if (readOverlayConfig().enabled && floatingOverlay) {
          floatingOverlay.chargeCombo(1);
        }
      }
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
    if (event.affectsConfiguration('workbench.sideBar.location')) {
      if (floatingOverlay) floatingOverlay.updateSidebarSide(readSidebarLocation());
    }
    if (event.affectsConfiguration('workbench.colorTheme')) {
      const nextTheme = readActiveTheme();
      if (floatingOverlay) floatingOverlay.updateTheme(nextTheme);
      refreshPatchedUiCss();
    }
    if (event.affectsConfiguration('kurostackManga.uiAnimations')) {
      refreshPatchedUiCss();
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

  const awakenCmd = vscode.commands.registerCommand('kurostackManga.triggerAwakening', () => {
    fireMangaEvent('awaken', { tag: 'BANKAI' });
  });

  const finalFormCmd = vscode.commands.registerCommand('kurostackManga.triggerFinalForm', () => {
    fireMangaEvent('finalForm', { tag: 'STAGE 3' });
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
    refreshPatchedUiCss();
    vscode.window.showInformationMessage(
      `${picked.label}, Manga Ink Icons, dan animasi caret/scrolling mulus aktif. Font memakai fallback otomatis jika JetBrains Mono / Cascadia Code / Fira Code belum terpasang di OS.`
    );
  });

  const setupUiCssCmd = vscode.commands.registerCommand('kurostackManga.setupUiCss', async () => {
    const appRoot = vscode.env.appRoot;
    const active = isWorkbenchPatched(appRoot);
    const picks = [
      {
        id: 'enable',
        label: `$(zap) ${active ? 'Update / Re-apply' : 'Enable'} Manga UI Animations (Built-in)`,
        description: 'Langsung pasang animasi CSS tema aktif tanpa Custom UI Style',
      },
      {
        id: 'disable',
        label: '$(circle-slash) Disable Manga UI Animations',
        description: 'Hapus blok CSS KuroStack dari workbench HTML',
      },
      {
        id: 'restore',
        label: '$(history) Restore Original Workbench Backup',
        description: 'Kembalikan file workbench HTML asli dari backup (.kurostack.bak)',
      },
      {
        id: 'native',
        label: '$(sparkle) Smooth Caret & Scrolling Only (No Patch)',
        description: 'Aktifkan animasi editor bawaan tanpa menyentuh file instalasi IDE',
      },
    ];

    const choice = await vscode.window.showQuickPick(picks, {
      title: 'KuroStack Manga UI Animations (Built-in)',
      placeHolder: 'Pilih tindakan untuk animasi UI KuroStack',
    });
    if (!choice) return;

    if (choice.id === 'native') {
      await applyNativeSmoothMotion();
      vscode.window.showInformationMessage(
        'KuroStack Smooth Caret & Scrolling bawaan IDE sudah diaktifkan.'
      );
      return;
    }

    try {
      const runWithElevationFallback = async (directFn, elevatedFn) => {
        try {
          return directFn();
        } catch (err) {
          if (process.platform === 'win32' && isPermissionError(err)) {
            const pick = await vscode.window.showWarningMessage(
              'Folder instalasi IDE dilindungi Windows (Program Files). Jalankan dengan izin Administrator (UAC) sekarang?',
              'Run as Administrator (UAC)'
            );
            if (pick !== 'Run as Administrator (UAC)') return null;
            return await elevatedFn();
          }
          throw err;
        }
      };

      if (choice.id === 'enable') {
        await applyNativeSmoothMotion();
        const uiCfg = vscode.workspace.getConfiguration('kurostackManga.uiAnimations');
        const opts = {
          themeName: readActiveTheme(),
          focusDimming: Boolean(uiCfg.get('focusDimming', false)),
        };
        const res = await runWithElevationFallback(
          () => enableWorkbenchUiCss(appRoot, opts),
          () => enableWorkbenchUiCssElevated(appRoot, opts)
        );
        if (!res) return;
        await promptReload(
          "KuroStack Manga UI Animations aktif di workbench. Reload/Restart IDE untuk menerapkan. Jika muncul banner 'installation appears to be corrupt', klik ikon gear lalu Don't Show Again."
        );
      } else if (choice.id === 'disable') {
        const res = await runWithElevationFallback(
          () => disableWorkbenchUiCss(appRoot),
          () => disableWorkbenchUiCssElevated(appRoot)
        );
        if (!res) return;
        if (res.changed) {
          await promptReload('KuroStack Manga UI Animations dinonaktifkan. Reload IDE untuk melihat perubahan.');
        } else {
          vscode.window.showInformationMessage('KuroStack Manga UI Animations sedang tidak aktif di workbench.');
        }
      } else if (choice.id === 'restore') {
        const res = await runWithElevationFallback(
          () => restoreWorkbenchBackup(appRoot),
          () => restoreWorkbenchBackupElevated(appRoot)
        );
        if (!res) return;
        await promptReload(
          res.restoredFromBackup
            ? 'File workbench HTML asli berhasil dipulihkan dari backup. Reload IDE untuk menerapkan.'
            : 'Blok CSS KuroStack dihapus (backup .kurostack.bak tidak ditemukan). Reload IDE untuk menerapkan.'
        );
      }
    } catch (err) {
      const msg = isPermissionError(err)
        ? 'Izin tulis ke folder instalasi IDE ditolak (EACCES/EPERM). Jalankan IDE sebagai Administrator sekali untuk Enable/Disable/Restore.'
        : err && err.message
          ? err.message
          : String(err);
      vscode.window.showErrorMessage(`KuroStack Manga UI Animator gagal: ${msg}`);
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
    awakenCmd,
    finalFormCmd,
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
