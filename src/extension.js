'use strict';

const vscode = require('vscode');
const { VfxEngine, classifyDocumentChange } = require('./vfxEngine');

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

let engine = null;
let previewTimer = null;

function readVfxConfig() {
  const cfg = vscode.workspace.getConfiguration('kurostackManga.vfx');
  return {
    enabled: cfg.get('enabled', true),
    onClick: cfg.get('onClick', true),
    onSave: cfg.get('onSave', true),
    onPaste: cfg.get('onPaste', true),
    onDelete: cfg.get('onDelete', true),
    cooldownMs: cfg.get('cooldownMs', 180),
    durationMs: cfg.get('durationMs', 550),
    scale: cfg.get('scale', 1.0),
  };
}

function readActiveTheme() {
  return vscode.workspace.getConfiguration('workbench').get('colorTheme', 'KuroStack: Seinen Ink Dark');
}

function activate(context) {
  engine = new VfxEngine({
    vscodeApi: vscode,
    config: readVfxConfig(),
    themeName: readActiveTheme(),
  });

  const selectionSub = vscode.window.onDidChangeTextEditorSelection((event) => {
    if (event.kind === vscode.TextEditorSelectionChangeKind.Mouse) {
      engine.trigger(event.textEditor, 'click');
    }
  });

  const saveSub = vscode.workspace.onDidSaveTextDocument((doc) => {
    const editor = vscode.window.activeTextEditor;
    if (editor && editor.document === doc) {
      engine.trigger(editor, 'save');
    }
  });

  const changeSub = vscode.workspace.onDidChangeTextDocument((event) => {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document !== event.document) return;
    const kind = classifyDocumentChange(event);
    if (kind) {
      engine.trigger(editor, kind);
    }
  });

  const configSub = vscode.workspace.onDidChangeConfiguration((event) => {
    if (event.affectsConfiguration('kurostackManga.vfx')) {
      engine.updateConfig(readVfxConfig());
    }
    if (event.affectsConfiguration('workbench.colorTheme')) {
      engine.updateTheme(readActiveTheme());
    }
  });

  const toggleCmd = vscode.commands.registerCommand('kurostackManga.toggleVfx', async () => {
    const cfg = vscode.workspace.getConfiguration('kurostackManga.vfx');
    const nextEnabled = !cfg.get('enabled', true);
    await cfg.update('enabled', nextEnabled, vscode.ConfigurationTarget.Global);
    engine.updateConfig({ ...readVfxConfig(), enabled: nextEnabled });
    vscode.window.setStatusBarMessage(
      `KuroStack Comic VFX: ${nextEnabled ? 'ON' : 'OFF'}`,
      2500
    );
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
    await editorCfg.update('cursorBlinking', 'solid', vscode.ConfigurationTarget.Global);

    engine.updateTheme(picked.label);
    vscode.window.showInformationMessage(
      `${picked.label} dan Manga Ink Icons aktif. Font menggunakan fallback otomatis jika JetBrains Mono / Cascadia Code / Fira Code belum terpasang di OS.`
    );
  });

  const previewCmd = vscode.commands.registerCommand('kurostackManga.previewVfx', () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showInformationMessage('Buka file kode di editor terlebih dahulu untuk preview Comic VFX.');
      return;
    }

    if (previewTimer) {
      clearTimeout(previewTimer);
      previewTimer = null;
    }

    engine.trigger(editor, 'click');
    previewTimer = setTimeout(() => {
      previewTimer = null;
      const current = vscode.window.activeTextEditor;
      if (current) {
        engine.trigger(current, 'save');
      }
    }, 450);
    if (typeof previewTimer.unref === 'function') {
      previewTimer.unref();
    }
  });

  context.subscriptions.push(
    selectionSub,
    saveSub,
    changeSub,
    configSub,
    toggleCmd,
    applyPresetCmd,
    previewCmd,
    { dispose: () => deactivate() }
  );
}

function deactivate() {
  if (previewTimer) {
    clearTimeout(previewTimer);
    previewTimer = null;
  }
  if (engine) {
    engine.disposeAll();
  }
}

module.exports = {
  activate,
  deactivate,
};
