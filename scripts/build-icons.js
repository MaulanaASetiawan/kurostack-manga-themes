'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ICONS_DIR = path.join(__dirname, '..', 'icons');
const SVG_DIR = path.join(ICONS_DIR, 'svg');

const INK = '#0B0B0E';
const RIM = '#F2F2F7';

function buildFolderSvg({ fill, accent, open = false, badge = '' }) {
  const flap = open
    ? `<path d="M2 10.5H20.5L22.5 19.5H4L2 10.5Z" fill="${fill}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`
    : `<path d="M2.5 8.5H20.5V19.5H2.5V8.5Z" fill="${fill}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;

  const badgeEl = badge
    ? `<rect x="11.5" y="12.5" width="9.5" height="6.5" rx="1" fill="${accent}" stroke="${INK}" stroke-width="1.3"/><text x="16.25" y="17.5" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="4.8" fill="${INK}">${badge}</text>`
    : `<rect x="4.5" y="11" width="5" height="2" fill="${accent}" stroke="${INK}" stroke-width="0.9"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">
  <path d="M4.5 6.5H11L13 8.5H22V21H4.5V6.5Z" fill="${INK}"/>
  <path d="M2.5 5H9.5L11.5 7.5H20.5V19.5H2.5V5Z" fill="${accent}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
  ${flap}
  <path d="M3.5 9.5H19.5" stroke="${RIM}" stroke-opacity="0.45" stroke-width="1"/>
  ${badgeEl}
</svg>
`;
}

function buildFileSvg({ fill, inkText, label, glyph = '' }) {
  const bodyContent = glyph
    ? glyph
    : `<text x="11.5" y="16.8" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="${label.length >= 3 ? '5.4' : '6.6'}" letter-spacing="-0.3" fill="${inkText}">${label}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">
  <path d="M6.5 4H15.5L20 8.5V21.5H6.5V4Z" fill="${INK}"/>
  <path d="M4.5 2.5H14L18.5 7V20H4.5V2.5Z" fill="${fill}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M14 2.5V7H18.5Z" fill="${RIM}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M6 4.2H12.8" stroke="${RIM}" stroke-opacity="0.5" stroke-width="1"/>
  ${bodyContent}
</svg>
`;
}

const FOLDER_SPECS = [
  { id: 'folder', fill: '#2B2D3A', accent: '#FF3B5C', badge: '' },
  { id: 'folder-src', fill: '#262B3A', accent: '#5CE1E6', badge: 'SRC' },
  { id: 'folder-components', fill: '#2D253B', accent: '#C4B5FD', badge: 'UI' },
  { id: 'folder-test', fill: '#1F312B', accent: '#6EE7B7', badge: 'TST' },
  { id: 'folder-assets', fill: '#362A1F', accent: '#FFD166', badge: 'IMG' },
  { id: 'folder-config', fill: '#33242D', accent: '#FFA94D', badge: 'CFG' },
  { id: 'folder-docs', fill: '#232F38', accent: '#73D4F8', badge: 'DOC' },
  { id: 'folder-scripts', fill: '#352229', accent: '#FF5C7A', badge: 'RUN' },
  { id: 'folder-node', fill: '#243025', accent: '#82DFA9', badge: 'PKG' },
];

const FILE_SPECS = [
  { id: 'file-default', fill: '#D8DCE8', inkText: '#0B0B0E', label: 'DOC', glyph: '<path d="M7.5 11H15.5M7.5 14H15.5M7.5 17H12.5" stroke="#0B0B0E" stroke-width="1.8" stroke-linecap="square"/>' },
  { id: 'file-js', fill: '#FFD166', inkText: '#0B0B0E', label: 'JS' },
  { id: 'file-ts', fill: '#5CE1E6', inkText: '#0B0B0E', label: 'TS' },
  { id: 'file-react', fill: '#40F0FF', inkText: '#0B0B0E', label: 'JSX' },
  { id: 'file-py', fill: '#73D4F8', inkText: '#0B0B0E', label: 'PY' },
  { id: 'file-html', fill: '#FF5C7A', inkText: '#FFFFFF', label: 'HTM' },
  { id: 'file-css', fill: '#C4B5FD', inkText: '#0B0B0E', label: 'CSS' },
  { id: 'file-json', fill: '#FFE64D', inkText: '#0B0B0E', label: '{}' },
  { id: 'file-md', fill: '#F2F2F7', inkText: '#0B0B0E', label: 'MD' },
  { id: 'file-yaml', fill: '#FFA94D', inkText: '#0B0B0E', label: 'YML' },
  { id: 'file-shell', fill: '#6EE7B7', inkText: '#0B0B0E', label: 'SH' },
  { id: 'file-rust', fill: '#F4AC6A', inkText: '#0B0B0E', label: 'RS' },
  { id: 'file-go', fill: '#5CE1E6', inkText: '#0B0B0E', label: 'GO' },
  { id: 'file-java', fill: '#FF6B8B', inkText: '#FFFFFF', label: 'JV' },
  { id: 'file-cpp', fill: '#9EB2D0', inkText: '#0B0B0E', label: 'C++' },
  { id: 'file-sql', fill: '#EBC275', inkText: '#0B0B0E', label: 'SQL' },
  { id: 'file-docker', fill: '#6ECFF6', inkText: '#0B0B0E', label: 'DCK' },
  { id: 'file-git', fill: '#FF3B5C', inkText: '#FFFFFF', label: 'GIT' },
  { id: 'file-env', fill: '#82DFA9', inkText: '#0B0B0E', label: 'ENV' },
  { id: 'file-pkg', fill: '#FF4D6D', inkText: '#FFFFFF', label: 'NPM' },
  { id: 'file-image', fill: '#F472B6', inkText: '#0B0B0E', label: 'IMG' },
];

function buildIconManifest() {
  const iconDefinitions = {};

  for (const folder of FOLDER_SPECS) {
    const closedFile = `${folder.id}.svg`;
    const openFile = `${folder.id}-open.svg`;
    fs.writeFileSync(path.join(SVG_DIR, closedFile), buildFolderSvg({ ...folder, open: false }), 'utf8');
    fs.writeFileSync(path.join(SVG_DIR, openFile), buildFolderSvg({ ...folder, open: true }), 'utf8');
    iconDefinitions[folder.id] = { iconPath: `./svg/${closedFile}` };
    iconDefinitions[`${folder.id}-open`] = { iconPath: `./svg/${openFile}` };
  }

  for (const file of FILE_SPECS) {
    const svgFile = `${file.id}.svg`;
    fs.writeFileSync(path.join(SVG_DIR, svgFile), buildFileSvg(file), 'utf8');
    iconDefinitions[file.id] = { iconPath: `./svg/${svgFile}` };
  }

  const manifest = {
    iconDefinitions,
    file: 'file-default',
    folder: 'folder',
    folderExpanded: 'folder-open',
    rootFolder: 'folder',
    rootFolderExpanded: 'folder-open',
    folderNames: {
      src: 'folder-src',
      source: 'folder-src',
      lib: 'folder-src',
      components: 'folder-components',
      ui: 'folder-components',
      views: 'folder-components',
      test: 'folder-test',
      tests: 'folder-test',
      __tests__: 'folder-test',
      spec: 'folder-test',
      assets: 'folder-assets',
      images: 'folder-assets',
      icons: 'folder-assets',
      public: 'folder-assets',
      config: 'folder-config',
      '.vscode': 'folder-config',
      docs: 'folder-docs',
      doc: 'folder-docs',
      scripts: 'folder-scripts',
      bin: 'folder-scripts',
      node_modules: 'folder-node',
    },
    folderNamesExpanded: {
      src: 'folder-src-open',
      source: 'folder-src-open',
      lib: 'folder-src-open',
      components: 'folder-components-open',
      ui: 'folder-components-open',
      views: 'folder-components-open',
      test: 'folder-test-open',
      tests: 'folder-test-open',
      __tests__: 'folder-test-open',
      spec: 'folder-test-open',
      assets: 'folder-assets-open',
      images: 'folder-assets-open',
      icons: 'folder-assets-open',
      public: 'folder-assets-open',
      config: 'folder-config-open',
      '.vscode': 'folder-config-open',
      docs: 'folder-docs-open',
      doc: 'folder-docs-open',
      scripts: 'folder-scripts-open',
      bin: 'folder-scripts-open',
      node_modules: 'folder-node-open',
    },
    fileExtensions: {
      js: 'file-js',
      mjs: 'file-js',
      cjs: 'file-js',
      ts: 'file-ts',
      mts: 'file-ts',
      cts: 'file-ts',
      'd.ts': 'file-ts',
      jsx: 'file-react',
      tsx: 'file-react',
      py: 'file-py',
      pyw: 'file-py',
      html: 'file-html',
      htm: 'file-html',
      css: 'file-css',
      scss: 'file-css',
      less: 'file-css',
      json: 'file-json',
      jsonc: 'file-json',
      md: 'file-md',
      mdx: 'file-md',
      yml: 'file-yaml',
      yaml: 'file-yaml',
      toml: 'file-yaml',
      sh: 'file-shell',
      bash: 'file-shell',
      zsh: 'file-shell',
      ps1: 'file-shell',
      bat: 'file-shell',
      cmd: 'file-shell',
      rs: 'file-rust',
      go: 'file-go',
      java: 'file-java',
      c: 'file-cpp',
      h: 'file-cpp',
      cpp: 'file-cpp',
      hpp: 'file-cpp',
      cc: 'file-cpp',
      sql: 'file-sql',
      png: 'file-image',
      jpg: 'file-image',
      jpeg: 'file-image',
      gif: 'file-image',
      webp: 'file-image',
      svg: 'file-image',
      ico: 'file-image',
    },
    fileNames: {
      'package.json': 'file-pkg',
      'package-lock.json': 'file-pkg',
      'pnpm-lock.yaml': 'file-pkg',
      'yarn.lock': 'file-pkg',
      dockerfile: 'file-docker',
      'docker-compose.yml': 'file-docker',
      'docker-compose.yaml': 'file-docker',
      '.gitignore': 'file-git',
      '.gitattributes': 'file-git',
      '.gitmodules': 'file-git',
      '.env': 'file-env',
      '.env.local': 'file-env',
      '.env.example': 'file-env',
      '.env.development': 'file-env',
      '.env.production': 'file-env',
      'tsconfig.json': 'file-json',
      'jsconfig.json': 'file-json',
      '.eslintrc.json': 'file-json',
      '.prettierrc': 'file-json',
      'readme.md': 'file-md',
    },
  };

  fs.writeFileSync(path.join(ICONS_DIR, 'manga-ink-icons.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(`Generated ${Object.keys(iconDefinitions).length} SVG icons and manga-ink-icons.json`);
}

function main() {
  fs.mkdirSync(SVG_DIR, { recursive: true });
  buildIconManifest();
}

main();
