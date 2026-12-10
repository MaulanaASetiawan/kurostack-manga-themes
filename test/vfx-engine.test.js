'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  THEME_PALETTES,
  SFX_POOLS,
  resolveThemePalette,
  pickSfx,
  buildVfxSvg,
  toDataUri,
} = require('../src/svgFactory');
const { classifyDocumentChange, VfxEngine } = require('../src/vfxEngine');

function createMockVscode() {
  const created = [];
  return {
    created,
    DecorationRangeBehavior: { ClosedClosed: 1 },
    Range: class MockRange {
      constructor(start, end) {
        this.start = start;
        this.end = end;
      }
    },
    window: {
      createTextEditorDecorationType(options) {
        const dec = {
          options,
          disposed: false,
          dispose() {
            this.disposed = true;
          },
        };
        created.push(dec);
        return dec;
      },
    },
  };
}

function createMockEditor(line = 5, character = 2) {
  const calls = [];
  return {
    calls,
    selection: { active: { line, character } },
    setDecorations(decType, ranges) {
      calls.push({ decType, ranges });
    },
  };
}

test('svgFactory produces valid base64 SVG data URI with theme palette, reduced-motion, and unique seq', () => {
  const palette = resolveThemePalette('KuroStack: Shonen Pop Dark');
  assert.deepEqual(palette, THEME_PALETTES['KuroStack: Shonen Pop Dark']);

  const text = pickSfx('save', () => 0);
  assert.equal(text, SFX_POOLS.save[0]);

  const svg1 = buildVfxSvg({ text, kind: 'save', palette, durationMs: 550, scale: 1.0, seq: 1 });
  const svg2 = buildVfxSvg({ text, kind: 'save', palette, durationMs: 550, scale: 1.0, seq: 2 });

  assert.ok(svg1.includes(text));
  assert.ok(svg1.includes(palette.secondary));
  assert.ok(svg1.includes('prefers-reduced-motion: reduce'));
  assert.ok(svg1.includes('<!-- kurostack:1 -->'));
  assert.ok(svg2.includes('<!-- kurostack:2 -->'));
  assert.notEqual(toDataUri(svg1), toDataUri(svg2));
});

test('classifyDocumentChange ignores single-char typing and detects paste/delete', () => {
  assert.equal(
    classifyDocumentChange({
      contentChanges: [{ text: 'a', rangeLength: 0, range: { start: { line: 0 }, end: { line: 0 } } }],
    }),
    null
  );

  assert.equal(
    classifyDocumentChange({
      contentChanges: [{ text: '', rangeLength: 1, range: { start: { line: 0 }, end: { line: 0 } } }],
    }),
    null
  );

  assert.equal(
    classifyDocumentChange({
      contentChanges: [{ text: 'const x = 1;\nconst y = 2;', rangeLength: 0, range: { start: { line: 1 }, end: { line: 1 } } }],
    }),
    'paste'
  );

  assert.equal(
    classifyDocumentChange({
      contentChanges: [{ text: '', rangeLength: 20, range: { start: { line: 2 }, end: { line: 4 } } }],
    }),
    'delete'
  );
});

test('VfxEngine enforces cooldown, save bypass, maxActive eviction, line-0 offset, and disposeAll', () => {
  let now = 1000;
  const mockVscode = createMockVscode();
  const engine = new VfxEngine({
    vscodeApi: mockVscode,
    config: { enabled: true, cooldownMs: 180, durationMs: 500, scale: 1.0 },
    themeName: 'KuroStack: Seinen Ink Dark',
    maxActive: 2,
    nowFn: () => now,
    rngFn: () => 0,
  });

  const topEditor = createMockEditor(0, 0);
  assert.equal(engine.trigger(topEditor, 'click'), true);
  assert.ok(mockVscode.created[0].options.before.textDecoration.includes('top: 1.35em'));

  // Blocked by cooldown
  now += 50;
  assert.equal(engine.trigger(topEditor, 'click'), false);

  // Save bypasses click cooldown
  assert.equal(engine.trigger(topEditor, 'save'), true);
  assert.equal(engine.activeCount, 2);

  // Advance past cooldown and test line > 1 offset + maxActive eviction
  now += 300;
  const bodyEditor = createMockEditor(10, 4);
  assert.equal(engine.trigger(bodyEditor, 'paste'), true);
  assert.equal(engine.activeCount, 2);
  assert.equal(mockVscode.created[0].disposed, true);
  assert.ok(mockVscode.created[2].options.before.textDecoration.includes('top: -2.4em'));

  engine.disposeAll();
  assert.equal(engine.activeCount, 0);
  assert.equal(mockVscode.created[1].disposed, true);
  assert.equal(mockVscode.created[2].disposed, true);
});
