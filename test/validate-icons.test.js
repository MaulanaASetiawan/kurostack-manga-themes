'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ICONS_DIR = path.join(__dirname, '..', 'icons');
const MANIFEST_PATH = path.join(ICONS_DIR, 'manga-ink-icons.json');

test('manga-ink-icons.json references existing valid SVGs for all entries', () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const defs = manifest.iconDefinitions;
  assert.ok(defs && Object.keys(defs).length > 0, 'iconDefinitions must not be empty');

  for (const [id, def] of Object.entries(defs)) {
    assert.ok(def.iconPath, `${id} missing iconPath`);
    const absPath = path.resolve(ICONS_DIR, def.iconPath);
    assert.ok(fs.existsSync(absPath), `Missing SVG file for ${id}: ${absPath}`);
    const svg = fs.readFileSync(absPath, 'utf8');
    assert.ok(svg.includes('<svg') && svg.includes('</svg>'), `Invalid SVG markup in ${def.iconPath}`);
  }

  const singleRefs = ['file', 'folder', 'folderExpanded', 'rootFolder', 'rootFolderExpanded'];
  for (const key of singleRefs) {
    assert.ok(defs[manifest[key]], `${key} references unknown icon id: ${manifest[key]}`);
  }

  const mapRefs = ['folderNames', 'folderNamesExpanded', 'fileExtensions', 'fileNames'];
  for (const mapKey of mapRefs) {
    const mapping = manifest[mapKey] || {};
    for (const [name, iconId] of Object.entries(mapping)) {
      assert.ok(defs[iconId], `${mapKey}["${name}"] references unknown icon id: ${iconId}`);
    }
  }
});
