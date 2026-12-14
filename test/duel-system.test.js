'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { EventEmitter } = require('node:events');

const {
  THEME_PALETTES,
  SFX_POOLS,
  resolveThemePalette,
  pickSfx,
  extractFileTag,
  classifyDocumentChange,
} = require('../src/themePalettes');
const {
  EXPLORER_BADGES,
  pickExplorerBadge,
  ExplorerBadgeProvider,
} = require('../src/explorerBadgeProvider');
const {
  ALLOWED_POSITIONS,
  normalizePosition,
  normalizeSidebarSide,
  serializeOverlayPayload,
  buildOverlayArgs,
  FloatingOverlayController,
} = require('../src/floatingOverlay');
const {
  MARKER_START,
  MARKER_END,
  generateMangaUiCss,
  findWorkbenchHtml,
  isWorkbenchPatched,
  isPermissionError,
  buildElevatedOpsScript,
  enableWorkbenchUiCss,
  enableWorkbenchUiCssElevated,
  disableWorkbenchUiCss,
  disableWorkbenchUiCssElevated,
  restoreWorkbenchBackup,
  restoreWorkbenchBackupElevated,
} = require('../src/mangaCssGenerator');

const SPRITES_DIR = path.join(__dirname, '..', 'assets', 'sprites');
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  assert.ok(buf.length >= 24, `PNG file too small: ${filePath}`);
  assert.ok(buf.subarray(0, 8).equals(PNG_SIGNATURE), `Invalid PNG signature: ${filePath}`);
  assert.equal(buf.toString('ascii', 12, 16), 'IHDR', `Missing IHDR chunk: ${filePath}`);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

test('exported 48x48 Aseprite PNG spritesheets exist with valid headers and exact dimensions', () => {
  const expected = [
    ['kuro-samurai.png', 672, 48],
    ['kage-samurai.png', 672, 48],
    ['kuro-awakened.png', 672, 48],
    ['kage-awakened.png', 672, 48],
    ['kuro-stage3.png', 672, 48],
    ['kage-stage3.png', 672, 48],
    ['manga-vfx.png', 576, 48],
  ];

  for (const [filename, expectedW, expectedH] of expected) {
    const absPath = path.join(SPRITES_DIR, filename);
    assert.ok(fs.existsSync(absPath), `Missing exported sprite sheet: ${absPath}`);
    const dims = readPngDimensions(absPath);
    assert.equal(dims.width, expectedW, `${filename} width mismatch`);
    assert.equal(dims.height, expectedH, `${filename} height mismatch`);
  }
});

test('package.json removes docked views and configures floating overlay commands', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  assert.equal(pkg.icon, 'assets/icon.png', 'Extension icon must be wired in package.json');
  const iconAbsPath = path.join(__dirname, '..', pkg.icon);
  assert.ok(fs.existsSync(iconAbsPath), 'Missing assets/icon.png');
  const iconDims = readPngDimensions(iconAbsPath);
  assert.equal(iconDims.width, 256);
  assert.equal(iconDims.height, 256);
  assert.equal(pkg.contributes.views, undefined, 'Docked contributes.views must be removed');
  assert.ok(pkg.contributes.configuration.properties['kurostackManga.overlay.enabled']);
  assert.equal(pkg.contributes.configuration.properties['kurostackManga.overlay.position'].default, 'top-bar');
  assert.ok(pkg.contributes.configuration.properties['kurostackManga.overlay.uiMotion']);
  assert.ok(pkg.contributes.configuration.properties['kurostackManga.uiAnimations.focusDimming']);
  const cmdIds = pkg.contributes.commands.map((c) => c.command);
  assert.ok(cmdIds.includes('kurostackManga.toggleOverlay'));
  assert.ok(cmdIds.includes('kurostackManga.moveOverlay'));
  assert.ok(cmdIds.includes('kurostackManga.triggerAwakening'));
  assert.ok(cmdIds.includes('kurostackManga.triggerFinalForm'));
  assert.ok(cmdIds.includes('kurostackManga.setupUiCss'));
});

test('themePalettes resolves themes, file tags, SFX pools, and significant edit classification', () => {
  for (const themeName of Object.keys(THEME_PALETTES)) {
    const p = resolveThemePalette(themeName);
    assert.ok(p.fill && p.secondary && p.bg && p.surface && p.btnFg);
  }
  assert.deepEqual(
    resolveThemePalette('Unknown Theme'),
    THEME_PALETTES['KuroStack: Seinen Ink Dark']
  );

  assert.equal(extractFileTag('src/app.py'), '.PY');
  assert.equal(extractFileTag('index.js'), '.JS');
  assert.equal(extractFileTag('Makefile'), '');

  for (const kind of ['file', 'terminal', 'save', 'paste', 'delete', 'clash', 'awaken', 'finalForm']) {
    const sfx = pickSfx(kind, () => 0);
    assert.equal(sfx, SFX_POOLS[kind][0]);
  }

  assert.equal(
    classifyDocumentChange({
      contentChanges: [{ text: 'x', rangeLength: 0, range: { start: { line: 0 }, end: { line: 0 } } }],
    }),
    null
  );
  assert.equal(
    classifyDocumentChange({
      contentChanges: [{ text: 'a\nb', rangeLength: 0, range: { start: { line: 0 }, end: { line: 0 } } }],
    }),
    'paste'
  );
  assert.equal(
    classifyDocumentChange({
      contentChanges: [{ text: '', rangeLength: 24, range: { start: { line: 1 }, end: { line: 3 } } }],
    }),
    'delete'
  );
});

test('ExplorerBadgeProvider flashes <=2 char Katakana badges and cleans up cleanly', () => {
  for (const pool of Object.values(EXPLORER_BADGES)) {
    for (const badge of pool) {
      assert.ok(badge.length >= 1 && badge.length <= 2, `Badge exceeds 2 chars: ${badge}`);
    }
  }
  assert.equal(pickExplorerBadge('save', () => 0), EXPLORER_BADGES.save[0]);

  const fired = [];
  let emitterDisposed = false;
  const mockVscode = {
    EventEmitter: class MockEmitter {
      constructor() {
        this.event = () => {};
      }
      fire(arg) {
        fired.push(arg);
      }
      dispose() {
        emitterDisposed = true;
      }
    },
    ThemeColor: class MockThemeColor {
      constructor(id) {
        this.id = id;
      }
    },
    FileDecoration: class MockFileDecoration {
      constructor(badge, tooltip, color) {
        this.badge = badge;
        this.tooltip = tooltip;
        this.color = color;
      }
    },
  };

  const provider = new ExplorerBadgeProvider({
    vscodeApi: mockVscode,
    enabled: true,
    durationMs: 1000,
  });

  const uri = {
    toString() {
      return 'file:///workspace/app.js';
    },
  };

  assert.equal(provider.flash(uri, 'file', () => 0), true);
  assert.equal(provider.activeCount, 1);
  assert.equal(fired.length, 1);

  const dec = provider.provideFileDecoration(uri);
  assert.equal(dec.badge, EXPLORER_BADGES.file[0]);
  assert.equal(dec.propagate, false);
  assert.equal(dec.color.id, 'kurostackManga.explorerSfxForeground');

  provider.dispose();
  assert.equal(provider.activeCount, 0);
  assert.equal(emitterDisposed, true);
});

test('FloatingOverlayController spawns Windows WPF process, streams JSON events, and handles non-Windows safely', () => {
  assert.equal(normalizePosition('top-bar'), 'top-bar');
  assert.equal(normalizePosition('invalid-pos'), 'top-bar');
  assert.equal(ALLOWED_POSITIONS.length, 4);
  assert.equal(normalizeSidebarSide('right'), 'right');
  assert.equal(normalizeSidebarSide('left'), 'left');
  assert.equal(normalizeSidebarSide('unknown'), 'left');

  const args = buildOverlayArgs({
    scriptPath: 'C:\\ext\\overlay\\kurostack-overlay.ps1',
    spritesDir: 'C:\\ext\\assets\\sprites',
    position: 'bottom-right',
    sidebarSide: 'right',
    palette: THEME_PALETTES['KuroStack: Shonen Pop Dark'],
  });
  assert.ok(args.includes('-STA'));
  assert.equal(args.includes('-WindowStyle'), false);
  assert.ok(args.includes('bottom-right'));
  assert.ok(args.includes('-SidebarSide'));
  assert.equal(args[args.indexOf('-SidebarSide') + 1], 'right');
  assert.ok(args.includes('#00E5FF'));

  const nonWin = new FloatingOverlayController({
    extensionPath: '/ext',
    themeName: 'KuroStack: Seinen Ink Dark',
    platform: 'linux',
  });
  assert.equal(nonWin.isSupported, false);
  assert.equal(nonWin.start(), false);

  const writes = [];
  const logs = [];
  let ended = false;
  let spawnedCmd = '';
  const fakeChild = new EventEmitter();
  fakeChild.killed = false;
  fakeChild.stdout = new EventEmitter();
  fakeChild.stderr = new EventEmitter();
  fakeChild.stdin = {
    writable: true,
    write(chunk) {
      writes.push(chunk);
    },
    end() {
      ended = true;
    },
  };
  fakeChild.kill = () => {
    fakeChild.killed = true;
  };

  const winCtrl = new FloatingOverlayController({
    extensionPath: 'C:\\ext',
    themeName: 'KuroStack: Seinen Ink Dark',
    position: 'explorer-bottom',
    platform: 'win32',
    onLog: (line) => logs.push(line),
    spawnFn(cmd) {
      spawnedCmd = cmd;
      return fakeChild;
    },
  });

  assert.equal(winCtrl.start(), true);
  assert.equal(spawnedCmd, 'powershell.exe');
  assert.equal(winCtrl.isRunning, true);

  fakeChild.stdout.emit('data', Buffer.from('READY frames=14,14,12\n'));
  fakeChild.stderr.emit('data', Buffer.from('warn: test\n'));
  assert.deepEqual(logs, ['READY frames=14,14,12', '[stderr] warn: test']);

  assert.equal(winCtrl.notifyAction('file', 'カチッ!', '.JS'), true);
  assert.equal(winCtrl.updateTheme('KuroStack: Screentone Night'), true);
  assert.equal(winCtrl.updatePosition('top-bar'), true);
  assert.equal(winCtrl.updateFocus(false), true);
  assert.equal(winCtrl.updateFocus(true), true);
  assert.equal(winCtrl.updateUiMotion(false), true);
  assert.equal(winCtrl.updateUiMotion(true), true);
  assert.equal(winCtrl.updateSidebarSide('right'), true);
  assert.equal(winCtrl.chargeCombo(1), true);

  const parsed = writes.map((line) => JSON.parse(line.trim()));
  assert.deepEqual(parsed[0], { type: 'action', kind: 'file', sfx: 'カチッ!', tag: '.JS' });
  assert.equal(parsed[1].type, 'theme');
  assert.equal(parsed[1].fill, '#7EE081');
  assert.deepEqual(parsed[2], { type: 'position', position: 'top-bar' });
  assert.deepEqual(parsed[3], { type: 'focus', focused: false });
  assert.deepEqual(parsed[4], { type: 'focus', focused: true });
  assert.deepEqual(parsed[5], { type: 'uiMotion', enabled: false });
  assert.deepEqual(parsed[6], { type: 'uiMotion', enabled: true });
  assert.deepEqual(parsed[7], { type: 'sidebarSide', side: 'right' });
  assert.deepEqual(parsed[8], { type: 'charge', amount: 1 });

  const encodedKatakana = serializeOverlayPayload({ type: 'action', sfx: 'カチッ!' });
  assert.match(encodedKatakana, /^[\x00-\x7F]+$/);
  assert.equal(JSON.parse(encodedKatakana).sfx, 'カチッ!');

  const overlayPs1 = fs.readFileSync(
    path.join(__dirname, '..', 'overlay', 'kurostack-overlay.ps1'),
    'utf8'
  );
  assert.ok(overlayPs1.includes('KuroStackStdin'));
  assert.ok(overlayPs1.includes('OpenStandardInput'));
  assert.ok(overlayPs1.includes('UTF8Encoding'));
  assert.equal(overlayPs1.includes('Console.ReadLine()'), false);
  assert.equal(overlayPs1.includes('ReadLineAsync'), false);
  for (const fnName of [
    'Spawn-Sparks',
    'Spawn-Dust',
    'Spawn-Afterimage',
    'Spawn-SlashLine',
    'Spawn-TabSweep',
    'Spawn-CornerSpeedlines',
    'Spawn-ShockwaveRing',
    'Spawn-BorderPulse',
    'Spawn-AmbientEmber',
    'Spawn-EnergyWave',
    'Spawn-BeamClash',
    'Spawn-LightningBolt',
    'Spawn-JudgementSlashes',
    'Spawn-EnergyPillar',
    'Spawn-OrbVolley',
    'Start-Awakening',
    'Start-Stage3',
  ]) {
    assert.ok(overlayPs1.includes(fnName), `Missing VFX helper ${fnName}`);
  }
  for (const moveName of [
    'kuro_rush_kage_parry',
    'kage_aerial_cleave',
    'iaijutsu_cross',
    'flurry_exchange',
    'kage_blitz_kuro_counter',
    'heavy_clash',
    'twin_blade_cyclone',
    'counter_parry_finisher',
    'crimson_getsuga_barrage',
    'bankai_beam_clash',
    'raijin_thunder_drop',
    'asura_raijin_judgement',
    'susanoo_raijin_domain',
    'oni_odachi_cataclysm',
    'raijin_taiko_barrage',
    'celestial_eclipse_finisher',
  ]) {
    assert.ok(overlayPs1.includes(moveName), `Missing combat move ${moveName}`);
  }

  winCtrl.dispose();
  assert.equal(ended, true);
  assert.equal(winCtrl.isRunning, false);
});

test('overlay and extension track sidebar side and top/right burst placement', () => {
  const overlayPs1 = fs.readFileSync(
    path.join(__dirname, '..', 'overlay', 'kurostack-overlay.ps1'),
    'utf8'
  );
  const extensionJs = fs.readFileSync(
    path.join(__dirname, '..', 'src', 'extension.js'),
    'utf8'
  );

  assert.ok(overlayPs1.includes('$SidebarSide'));
  assert.ok(overlayPs1.includes('$type -eq "sidebarSide"'));
  assert.ok(overlayPs1.includes('$type -eq "charge"'));
  assert.ok(overlayPs1.includes('Add-CombatCharge'));
  assert.ok(overlayPs1.includes('$inRightSidebar'));
  assert.ok(overlayPs1.includes('$state.DuelY + $state.ArenaH'));
  assert.ok(extensionJs.includes('workbench.sideBar.location'));
  assert.ok(extensionJs.includes('chargeCombo'));
});

test('mangaCssGenerator builds theme-synced UI CSS with focus dimming and reduced-motion support', () => {
  for (const [themeName, palette] of Object.entries(THEME_PALETTES)) {
    const css = generateMangaUiCss({ themeName, focusDimming: false });
    assert.ok(css.includes(palette.fill), `${themeName} accent missing`);
    assert.ok(css.includes('.quick-input-widget'));
    assert.ok(css.includes('.tabs-container > .tab'));
    assert.ok(css.includes('.monaco-list-row'));
    assert.ok(css.includes('kurostackSheen'));
    assert.ok(css.includes('kurostackIconPop'));
    assert.ok(css.includes('kurostackToastIn'));
    assert.ok(css.includes('kurostackFindIn'));
    assert.ok(css.includes('kurostackPanelRise'));
    assert.ok(css.includes('.monaco-editor .cursor'));
    assert.ok(css.includes('transition: left 65ms ease-out, top 65ms ease-out !important'));
    assert.ok(css.includes('z-index: 10'));
    assert.ok(css.includes('pointer-events: none'));
    assert.ok(css.includes('.part.activitybar'));
    assert.ok(css.includes('.monaco-tl-twistie'));
    assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'));
    assert.equal(css.includes('Focus Dimming'), false);
  }

  const dimmedCss = generateMangaUiCss({
    themeName: 'KuroStack: Shonen Pop Dark',
    focusDimming: true,
  });
  assert.ok(dimmedCss.includes('Focus Dimming'));
  assert.ok(dimmedCss.includes('opacity: 0.78'));

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'kurostack-wb-'));
  try {
    const wbDir = path.join(tmpRoot, 'out', 'vs', 'code', 'electron-sandbox', 'workbench');
    fs.mkdirSync(wbDir, { recursive: true });
    const htmlPath = path.join(wbDir, 'workbench.esm.html');
    const originalHtml = '<!doctype html><html><head><!-- OTHER-EXT --><title>IDE</title>\n</head><body></body></html>';
    fs.writeFileSync(htmlPath, originalHtml, 'utf8');

    assert.equal(findWorkbenchHtml(tmpRoot), htmlPath);
    assert.equal(isWorkbenchPatched(tmpRoot), false);

    const enabledRes = enableWorkbenchUiCss(tmpRoot, {
      themeName: 'KuroStack: Seinen Ink Dark',
      focusDimming: false,
    });
    assert.equal(enabledRes.htmlPath, htmlPath);
    assert.equal(fs.readFileSync(enabledRes.backupPath, 'utf8'), originalHtml);
    assert.equal(isWorkbenchPatched(tmpRoot), true);
    const patchedFirst = fs.readFileSync(htmlPath, 'utf8');
    assert.ok(patchedFirst.includes('<style id="kurostack-manga-ui">'));
    assert.ok(patchedFirst.includes('<!-- OTHER-EXT -->'));
    assert.ok(patchedFirst.indexOf(MARKER_END) < patchedFirst.indexOf('</head>'));

    // Re-applying with a new theme stays idempotent and keeps the clean original backup.
    enableWorkbenchUiCss(tmpRoot, {
      themeName: 'KuroStack: Shonen Pop Dark',
      focusDimming: true,
    });
    const patchedSecond = fs.readFileSync(htmlPath, 'utf8');
    assert.equal(patchedSecond.split(MARKER_START).length - 1, 1);
    assert.ok(patchedSecond.includes('#00E5FF'));
    assert.equal(fs.readFileSync(enabledRes.backupPath, 'utf8'), originalHtml);

    const disabledRes = disableWorkbenchUiCss(tmpRoot);
    assert.equal(disabledRes.changed, true);
    assert.equal(isWorkbenchPatched(tmpRoot), false);
    assert.equal(fs.readFileSync(htmlPath, 'utf8'), originalHtml);

    enableWorkbenchUiCss(tmpRoot, { themeName: 'KuroStack: Screentone Night' });
    const restoredRes = restoreWorkbenchBackup(tmpRoot);
    assert.equal(restoredRes.restoredFromBackup, true);
    assert.equal(fs.readFileSync(htmlPath, 'utf8'), originalHtml);
    assert.equal(fs.existsSync(enabledRes.backupPath), false);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('mangaCssGenerator elevated UAC fallback builds valid scripts and cleans staging files', async () => {
  assert.equal(isPermissionError({ code: 'EPERM' }), true);
  assert.equal(isPermissionError({ code: 'EACCES' }), true);
  assert.equal(isPermissionError({ code: 'ENOENT' }), false);

  const psScript = buildElevatedOpsScript([
    { kind: 'copy', from: "C:\\tmp\\a'b.html", to: 'C:\\Program Files\\Antigravity\\workbench.html' },
    { kind: 'remove', target: "C:\\tmp\\old'file.bak" },
  ]);
  assert.ok(psScript.includes("Copy-Item -LiteralPath 'C:\\tmp\\a''b.html'"));
  assert.ok(psScript.includes("Remove-Item -LiteralPath 'C:\\tmp\\old''file.bak'"));

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'kurostack-uac-test-'));
  try {
    const wbDir = path.join(tmpRoot, 'out', 'vs', 'code', 'electron-sandbox', 'workbench');
    fs.mkdirSync(wbDir, { recursive: true });
    const htmlPath = path.join(wbDir, 'workbench.esm.html');
    const originalHtml = '<!doctype html><html><head><title>IDE</title></head><body></body></html>';
    fs.writeFileSync(htmlPath, originalHtml, 'utf8');

    const seenArgs = [];
    const execElevatedMock = (_cmd, args) => {
      seenArgs.push(args);
      const child = new EventEmitter();
      const match = /-File','([^']+)'/.exec(args.join(' '));
      assert.ok(match, 'Expected -File path in Start-Process arguments');
      const generatedPsPath = match[1].replace(/''/g, "'");
      const scriptText = fs.readFileSync(generatedPsPath, 'utf8');
      for (const line of scriptText.split(/\r?\n/)) {
        const cp = /^Copy-Item -LiteralPath '(.+)' -Destination '(.+)' -Force$/.exec(line);
        if (cp) {
          fs.copyFileSync(cp[1].replace(/''/g, "'"), cp[2].replace(/''/g, "'"));
          continue;
        }
        const rm = /^if \(Test-Path -LiteralPath '(.+)'\) \{ Remove-Item/.exec(line);
        if (rm) {
          fs.rmSync(rm[1].replace(/''/g, "'"), { force: true });
        }
      }
      queueMicrotask(() => child.emit('close', 0));
      return child;
    };

    const res = await enableWorkbenchUiCssElevated(
      tmpRoot,
      { themeName: 'KuroStack: Shonen Pop Dark' },
      { spawnFn: execElevatedMock }
    );
    assert.equal(res.htmlPath, htmlPath);
    assert.ok(seenArgs[0].some((a) => a.includes('-Verb RunAs')));
    assert.equal(isWorkbenchPatched(tmpRoot), true);
    assert.equal(fs.readFileSync(res.backupPath, 'utf8'), originalHtml);

    await disableWorkbenchUiCssElevated(tmpRoot, { spawnFn: execElevatedMock });
    assert.equal(isWorkbenchPatched(tmpRoot), false);
    assert.equal(fs.readFileSync(htmlPath, 'utf8'), originalHtml);

    await enableWorkbenchUiCssElevated(tmpRoot, { themeName: 'KuroStack: Seinen Ink Dark' }, { spawnFn: execElevatedMock });
    const restored = await restoreWorkbenchBackupElevated(tmpRoot, { spawnFn: execElevatedMock });
    assert.equal(restored.restoredFromBackup, true);
    assert.equal(fs.existsSync(res.backupPath), false);
    assert.equal(fs.readFileSync(htmlPath, 'utf8'), originalHtml);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('README links existing valid GIF demos with zero em or en dashes', () => {
  const readmePath = path.join(__dirname, '..', 'README.md');
  const readme = fs.readFileSync(readmePath, 'utf8');
  assert.equal(readme.includes('\u2014'), false, 'README must not contain em dashes');
  assert.equal(readme.includes('\u2013'), false, 'README must not contain en dashes');

  const gifLinks = [...readme.matchAll(/assets\/media\/[A-Za-z0-9._-]+\.gif/g)].map((m) => m[0]);
  assert.equal(gifLinks.length, 12, 'Expected 12 feature GIF demos linked in README.md');

  for (const relPath of gifLinks) {
    const absPath = path.join(__dirname, '..', relPath);
    assert.ok(fs.existsSync(absPath), `Missing GIF file: ${absPath}`);
    const buf = fs.readFileSync(absPath);
    assert.ok(buf.length > 1024, `GIF too small: ${relPath}`);
    const header = buf.subarray(0, 6).toString('ascii');
    assert.ok(header === 'GIF89a' || header === 'GIF87a', `Invalid GIF header in ${relPath}: ${header}`);
  }

  const recordScript = fs.readFileSync(
    path.join(__dirname, '..', 'scripts', 'verify-and-record-ui-css.py'),
    'utf8'
  );
  assert.ok(recordScript.includes('<svg'), 'Expected inline SVG icons in verify-and-record-ui-css.py');
  for (const placeholder of ['>EXP<', '>SRC<', '>GIT<', '>EXT<']) {
    assert.equal(recordScript.includes(placeholder), false, `Found leftover text placeholder ${placeholder}`);
  }
});
