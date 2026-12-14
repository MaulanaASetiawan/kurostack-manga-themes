'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ICONS_DIR = path.join(__dirname, '..', 'icons');
const SVG_DIR = path.join(ICONS_DIR, 'svg');

const INK = '#08080C';
const RIM = '#F2F2F7';

function svgWrap(inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">\n${inner.trim()}\n</svg>\n`;
}

function buildFolderSvg({ body, rim, accent, open = false, kanji = '', hint = '' }) {
  const flap = open
    ? `<path d="M1.6 10.2H20.2L22.2 19.4H3.6L1.6 10.2Z" fill="${body}" stroke="${accent}" stroke-opacity="0.72" stroke-width="1.3" stroke-linejoin="round"/>
  <path d="M3.0 11.4H19.2" stroke="${RIM}" stroke-opacity="0.4" stroke-width="0.9"/>`
    : `<path d="M2.2 8.2H20.4V19.4H2.2V8.2Z" fill="${body}" stroke="${rim}" stroke-width="1.3" stroke-linejoin="round"/>
  <path d="M3.4 9.4H19.2" stroke="${RIM}" stroke-opacity="0.38" stroke-width="0.9"/>`;

  const leftHint = !open && hint ? hint : '';
  const hanko = kanji
    ? `<rect x="12.8" y="11.0" width="8.0" height="8.0" rx="1.2" fill="${accent}" stroke="${INK}" stroke-width="1.15"/>
  <text x="16.8" y="17.1" text-anchor="middle" font-family="Yu Gothic UI, Meiryo, sans-serif" font-weight="900" font-size="5.6" fill="${INK}">${kanji}</text>`
    : `<rect x="4.5" y="11.2" width="5.5" height="2.0" rx="0.6" fill="${accent}" stroke="${INK}" stroke-width="0.8"/>`;

  return svgWrap(`
  <path d="M4.2 6.2H10.6L12.6 8.2H21.8V20.8H4.2V6.2Z" fill="${INK}"/>
  <path d="M2.2 4.6H9.2L11.2 7.2H20.4V19.4H2.2V4.6Z" fill="${accent}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
  ${flap}
  ${leftHint}
  ${hanko}`);
}

const FOLDER_SPECS = [
  { id: 'folder', body: '#191B26', rim: '#3A3F56', accent: '#FF3B5C', kanji: '' },
  {
    id: 'folder-src',
    body: '#1A2030',
    rim: '#3D4663',
    accent: '#5CE1E6',
    kanji: '&#x6e90;',
    hint: '<path d="M4.6 15.8L7.5 14.3L4.6 12.8" stroke="#5CE1E6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  },
  {
    id: 'folder-components',
    body: '#211B30',
    rim: '#4A3E69',
    accent: '#C4B5FD',
    kanji: '&#x7d44;',
    hint: '<rect x="4.5" y="12.4" width="4.4" height="4.4" rx="0.8" fill="none" stroke="#C4B5FD" stroke-width="1.3"/>',
  },
  {
    id: 'folder-test',
    body: '#162621',
    rim: '#2F574A',
    accent: '#6EE7B7',
    kanji: '&#x8a66;',
    hint: '<path d="M4.5 14.8L6.1 16.5L8.8 13.0" stroke="#6EE7B7" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  },
  {
    id: 'folder-assets',
    body: '#261F1A',
    rim: '#574636',
    accent: '#FFD166',
    kanji: '&#x753b;',
    hint: '<path d="M4.5 16.8L6.7 14.0L8.5 15.9L10.0 14.6L11.6 16.8Z" fill="#FFD166" opacity="0.9"/>',
  },
  {
    id: 'folder-config',
    body: '#291D20',
    rim: '#5C3C42',
    accent: '#FFA94D',
    kanji: '&#x8a2d;',
    hint: '<circle cx="6.7" cy="14.7" r="2.0" fill="none" stroke="#FFA94D" stroke-width="1.4"/>',
  },
  {
    id: 'folder-docs',
    body: '#17232D',
    rim: '#365269',
    accent: '#73D4F8',
    kanji: '&#x66f8;',
    hint: '<path d="M4.5 13.2H9.0M4.5 15.8H7.8" stroke="#73D4F8" stroke-width="1.4" stroke-linecap="round"/>',
  },
  {
    id: 'folder-scripts',
    body: '#281720',
    rim: '#5E3245',
    accent: '#FF5C7A',
    kanji: '&#x8853;',
    hint: '<path d="M5.0 12.6L8.2 14.6L5.0 16.6Z" fill="#FF5C7A"/>',
  },
  {
    id: 'folder-node',
    body: '#19241B',
    rim: '#38573F',
    accent: '#82DFA9',
    kanji: '&#x7bb1;',
    hint: '<polygon points="6.8,12.2 9.0,13.5 9.0,16.0 6.8,17.3 4.6,16.0 4.6,13.5" fill="none" stroke="#82DFA9" stroke-width="1.2"/>',
  },
  {
    id: 'folder-themes',
    body: '#261720',
    rim: '#5D2E42',
    accent: '#FF3B5C',
    kanji: '&#x5f69;',
    hint: '<circle cx="6.6" cy="14.8" r="2.0" fill="#FF3B5C" opacity="0.88"/>',
  },
  {
    id: 'folder-api',
    body: '#152527',
    rim: '#2D585C',
    accent: '#2DD4BF',
    kanji: '&#x901a;',
    hint: '<path d="M4.5 14.6H9.2M7.6 12.8L9.6 14.6L7.6 16.4" stroke="#2DD4BF" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  },
  {
    id: 'folder-styles',
    body: '#241B2F',
    rim: '#4E396A',
    accent: '#C084FC',
    kanji: '&#x88c5;',
    hint: '<path d="M4.5 16.4L8.6 12.3" stroke="#C084FC" stroke-width="1.6" stroke-linecap="round"/>',
  },
  {
    id: 'folder-pages',
    body: '#291922',
    rim: '#5E3349',
    accent: '#FB7185',
    kanji: '&#x9801;',
    hint: '<rect x="4.5" y="12.6" width="5.2" height="4.0" rx="0.6" fill="none" stroke="#FB7185" stroke-width="1.3"/>',
  },
  {
    id: 'folder-utils',
    body: '#272017',
    rim: '#5A472D',
    accent: '#FBBF24',
    kanji: '&#x5177;',
    hint: '<path d="M4.6 16.4L8.6 12.4M4.6 12.4L8.6 16.4" stroke="#FBBF24" stroke-width="1.4" stroke-linecap="round"/>',
  },
  {
    id: 'folder-hooks',
    body: '#162330',
    rim: '#2E506E',
    accent: '#38BDF8',
    kanji: '&#x9264;',
    hint: '<path d="M6.8 12.3V15.4A1.5 1.5 0 0 1 4.4 16.1" stroke="#38BDF8" stroke-width="1.4" stroke-linecap="round" fill="none"/>',
  },
  {
    id: 'folder-types',
    body: '#15252C',
    rim: '#2E5566',
    accent: '#67E8F9',
    kanji: '&#x578b;',
    hint: '<polygon points="6.8,12.2 9.2,16.8 4.4,16.8" fill="none" stroke="#67E8F9" stroke-width="1.3" stroke-linejoin="round"/>',
  },
  {
    id: 'folder-db',
    body: '#271E14',
    rim: '#5C4326',
    accent: '#F59E0B',
    kanji: '&#x8535;',
    hint: '<ellipse cx="6.8" cy="13.5" rx="2.3" ry="1.0" fill="none" stroke="#F59E0B" stroke-width="1.2"/>',
  },
  {
    id: 'folder-dist',
    body: '#1C2029',
    rim: '#444D61',
    accent: '#94A3B8',
    kanji: '&#x51fa;',
    hint: '<path d="M6.8 16.5V12.5M5.1 14.0L6.8 12.2L8.5 14.0" stroke="#94A3B8" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  },
  {
    id: 'folder-git',
    body: '#28171D',
    rim: '#5F2E3E',
    accent: '#FF3B5C',
    kanji: '&#x679d;',
    hint: '<circle cx="5.4" cy="13.2" r="1.0" fill="#FF3B5C"/><circle cx="5.4" cy="16.4" r="1.0" fill="#FFD166"/>',
  },
  {
    id: 'folder-i18n',
    body: '#17261D',
    rim: '#305B41',
    accent: '#4ADE80',
    kanji: '&#x8a9e;',
    hint: '<circle cx="6.7" cy="14.7" r="2.1" fill="none" stroke="#4ADE80" stroke-width="1.2"/>',
  },
];

// Full-bleed standalone Manga Ink vector logos (no outer document frame on language/tool files)
const FILE_SPECS = [
  {
    id: 'file-default',
    body: `
      <path d="M6.2 3.8H15.2L19.8 8.4V21.5H6.2V3.8Z" fill="${INK}"/>
      <path d="M4.2 2.2H13.8L18.4 6.8V20.0H4.2V2.2Z" fill="#181A24" stroke="#464C66" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M13.8 2.2V6.8H18.4Z" fill="#9DA7B8" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M7.2 10.6H15.2M7.2 13.6H15.2M7.2 16.6H12.4" stroke="#D7DCE6" stroke-width="1.6" stroke-linecap="round"/>`,
  },
  {
    id: 'file-js',
    body: `
      <rect x="4.0" y="4.0" width="18.0" height="18.0" rx="2.6" fill="${INK}"/>
      <rect x="2.2" y="2.2" width="18.0" height="18.0" rx="2.6" fill="#FFD166" stroke="${INK}" stroke-width="1.4"/>
      <path d="M3.8 3.8H18.6" stroke="#FFF4CC" stroke-opacity="0.7" stroke-width="1"/>
      <text x="12.2" y="16.6" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="900" font-size="9.6" letter-spacing="-0.4" fill="${INK}">JS</text>`,
  },
  {
    id: 'file-ts',
    body: `
      <rect x="4.0" y="4.0" width="18.0" height="18.0" rx="2.6" fill="${INK}"/>
      <rect x="2.2" y="2.2" width="18.0" height="18.0" rx="2.6" fill="#5CE1E6" stroke="${INK}" stroke-width="1.4"/>
      <path d="M3.8 3.8H18.6" stroke="#DDFBFF" stroke-opacity="0.75" stroke-width="1"/>
      <text x="12.2" y="16.6" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="900" font-size="9.6" letter-spacing="-0.4" fill="${INK}">TS</text>`,
  },
  {
    id: 'file-react',
    body: `
      <g transform="translate(12 12)" stroke="#5CE1E6" stroke-width="1.5" fill="none">
        <ellipse rx="9.4" ry="3.7"/>
        <ellipse rx="9.4" ry="3.7" transform="rotate(60)"/>
        <ellipse rx="9.4" ry="3.7" transform="rotate(120)"/>
      </g>
      <circle cx="12" cy="12" r="2.25" fill="#5CE1E6" stroke="${INK}" stroke-width="0.9"/>`,
  },
  {
    id: 'file-react-ts',
    body: `
      <g transform="translate(12 12)" stroke="#38BDF8" stroke-width="1.5" fill="none">
        <ellipse rx="9.4" ry="3.7"/>
        <ellipse rx="9.4" ry="3.7" transform="rotate(60)"/>
        <ellipse rx="9.4" ry="3.7" transform="rotate(120)"/>
      </g>
      <circle cx="12" cy="12" r="2.5" fill="#FFD166" stroke="${INK}" stroke-width="1.0"/>`,
  },
  {
    id: 'file-vue',
    body: `
      <polygon points="2.2,4.2 8.2,4.2 12.0,10.8 15.8,4.2 21.8,4.2 12.0,20.8" fill="#42D392" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <polygon points="6.4,4.2 9.8,4.2 12.0,8.2 14.2,4.2 17.6,4.2 12.0,14.2" fill="#24485E" stroke="${INK}" stroke-width="1.0" stroke-linejoin="round"/>`,
  },
  {
    id: 'file-svelte',
    body: `
      <path d="M16.2 4.0C14.1 2.7 11.2 3.1 9.4 4.8L6.1 7.9C4.7 9.3 4.6 11.4 5.9 12.8C6.3 13.2 6.8 13.5 7.4 13.7C6.6 15.1 6.8 16.9 8.0 18.2C9.5 19.7 12.3 20.1 14.6 18.6L17.9 15.5C19.3 14.1 19.4 12.0 18.1 10.6C17.7 10.2 17.2 9.9 16.6 9.7C17.4 8.3 17.2 6.5 16.0 5.2Z" fill="#FF5C35" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M14.4 6.6C13.3 5.9 11.8 6.1 10.8 7.0L8.7 9.0C8.0 9.6 8.0 10.6 8.7 11.2C9.3 11.8 10.6 11.9 11.8 11.4L13.3 10.8C14.2 10.4 15.0 10.9 15.3 11.7C15.5 12.4 15.2 13.2 14.5 13.9L12.4 15.9C11.4 16.8 10.0 16.9 9.0 16.2" stroke="#F2F2F7" stroke-width="1.7" stroke-linecap="round" fill="none"/>`,
  },
  {
    id: 'file-astro',
    body: `
      <path d="M9.0 16.8L5.4 18.2L9.4 4.2H14.6L18.6 18.2L15.0 16.8L12.0 8.8Z" fill="#F2F2F7" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>
      <path d="M9.6 17.5C10.2 19.6 11.2 20.8 12.0 21.4C12.8 20.8 13.8 19.6 14.4 17.5C13.0 18.2 11.0 18.2 9.6 17.5Z" fill="#FF5C7A" stroke="${INK}" stroke-width="0.9"/>`,
  },
  {
    id: 'file-angular',
    body: `
      <polygon points="12.0,2.4 20.6,5.6 19.0,17.2 12.0,21.4 5.0,17.2 3.4,5.6" fill="#FF3B5C" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M8.0 16.6L12.0 6.8L16.0 16.6M9.6 13.6H14.4" stroke="#F2F2F7" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  },
  {
    id: 'file-next',
    body: `
      <circle cx="12.0" cy="12.0" r="9.4" fill="#141622" stroke="#5CE1E6" stroke-width="1.6"/>
      <path d="M8.0 16.2V7.8L17.4 19.2" stroke="#F2F2F7" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M15.8 7.8V13.2" stroke="#F2F2F7" stroke-width="2.1" stroke-linecap="round"/>`,
  },
  {
    id: 'file-vite',
    body: `
      <polygon points="3.0,4.6 12.0,20.8 21.0,4.6 12.0,7.2" fill="#A78BFA" fill-opacity="0.35" stroke="#5CE1E6" stroke-width="1.6" stroke-linejoin="round"/>
      <polygon points="13.4,3.2 8.0,12.6 12.2,12.6 10.4,19.8 16.4,10.2 12.2,10.2" fill="#FFD166" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>`,
  },
  {
    id: 'file-tailwind',
    body: `
      <path d="M12.0 5.4C8.8 5.4 6.8 7.0 6.0 10.2C7.2 8.6 8.6 8.0 10.2 8.4C11.2 8.6 11.9 9.3 12.6 10.1C13.8 11.3 15.2 12.6 18.0 12.6C21.2 12.6 23.2 11.0 24.0 7.8C22.8 9.4 21.4 10.0 19.8 9.6C18.8 9.4 18.1 8.7 17.4 7.9C16.2 6.7 14.8 5.4 12.0 5.4Z" transform="translate(-3 0)" fill="#38BDF8" stroke="${INK}" stroke-width="0.9"/>
      <path d="M6.0 12.4C2.8 12.4 0.8 14.0 0.0 17.2C1.2 15.6 2.6 15.0 4.2 15.4C5.2 15.6 5.9 16.3 6.6 17.1C7.8 18.3 9.2 19.6 12.0 19.6C15.2 19.6 17.2 18.0 18.0 14.8C16.8 16.4 15.4 17.0 13.8 16.6C12.8 16.4 12.1 15.7 11.4 14.9C10.2 13.7 8.8 12.4 6.0 12.4Z" transform="translate(3 0)" fill="#5CE1E6" stroke="${INK}" stroke-width="0.9"/>`,
  },
  {
    id: 'file-py',
    body: `
      <path fill-rule="evenodd" d="M11.8 2.4C8.1 2.4 7.5 4.0 7.5 5.6V7.7H12.2V8.5H5.9C4.0 8.5 3.1 10.0 3.1 12.7C3.1 15.5 4.2 16.7 5.9 16.7H7.4V14.4C7.4 12.3 8.8 11.1 11.2 11.1H15.0C16.2 11.1 17.2 10.2 17.2 8.8V5.9C17.2 4.5 16.1 2.4 11.8 2.4ZM9.3 4.0A0.95 0.95 0 1 1 9.3 5.9A0.95 0.95 0 1 1 9.3 4.0Z" fill="#73D4F8" stroke="${INK}" stroke-width="0.9" stroke-linejoin="round"/>
      <path fill-rule="evenodd" d="M12.2 21.6C15.9 21.6 16.5 20.0 16.5 18.4V16.3H11.8V15.5H18.1C20.0 15.5 20.9 14.0 20.9 11.3C20.9 8.5 19.8 7.3 18.1 7.3H16.6V9.6C16.6 11.7 15.2 12.9 12.8 12.9H9.0C7.8 12.9 6.8 13.8 6.8 15.2V18.1C6.8 19.5 7.9 21.6 12.2 21.6ZM14.7 20.0A0.95 0.95 0 1 1 14.7 18.1A0.95 0.95 0 1 1 14.7 20.0Z" fill="#FFD166" stroke="${INK}" stroke-width="0.9" stroke-linejoin="round"/>`,
  },
  {
    id: 'file-html',
    body: `
      <path d="M8.6 7.0L3.0 12.0L8.6 17.0M15.4 7.0L21.0 12.0L15.4 17.0" stroke="#FF5C7A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M13.5 5.4L10.5 18.6" stroke="#FFD166" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  {
    id: 'file-css',
    body: `
      <path d="M9.6 3.5L7.0 20.5M16.8 3.5L14.2 20.5M4.5 9.0H20.0M3.6 15.0H19.1" stroke="#C4B5FD" stroke-width="2.4" stroke-linecap="round"/>`,
  },
  {
    id: 'file-sass',
    body: `
      <circle cx="12.0" cy="12.0" r="9.0" fill="#2A1725" stroke="#F472B6" stroke-width="1.5"/>
      <path d="M15.6 8.2C14.8 7.2 13.1 6.8 11.4 7.2C9.5 7.7 8.4 9.0 8.8 10.2C9.2 11.4 11.0 11.7 12.8 12.2C14.6 12.7 15.8 13.5 15.4 15.0C14.9 16.6 12.7 17.4 10.4 16.9C8.9 16.6 7.9 15.8 7.4 14.9" stroke="#F472B6" stroke-width="2.2" stroke-linecap="round" fill="none"/>`,
  },
  {
    id: 'file-json',
    body: `
      <path d="M9.0 4.0C6.6 4.0 6.2 5.4 6.2 7.5V9.5C6.2 11.0 5.0 12.0 3.6 12.0C5.0 12.0 6.2 13.0 6.2 14.5V16.5C6.2 18.6 6.6 20.0 9.0 20.0" stroke="#FFE64D" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <path d="M15.0 4.0C17.4 4.0 17.8 5.4 17.8 7.5V9.5C17.8 11.0 19.0 12.0 20.4 12.0C19.0 12.0 17.8 13.0 17.8 14.5V16.5C17.8 18.6 17.4 20.0 15.0 20.0" stroke="#FFE64D" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <circle cx="12.0" cy="12.0" r="1.7" fill="#FF3B5C"/>`,
  },
  {
    id: 'file-md',
    body: `
      <rect x="2.2" y="4.5" width="19.6" height="15.0" rx="2.4" fill="#181A24" stroke="#E5E7EB" stroke-width="1.6"/>
      <path d="M5.4 15.6V8.4L8.6 12.0L11.8 8.4V15.6" stroke="#F2F2F7" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M16.5 8.5V15.2M14.2 13.0L16.5 15.6L18.8 13.0" stroke="#F2F2F7" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <circle cx="19.2" cy="6.8" r="1.4" fill="#FF3B5C"/>`,
  },
  {
    id: 'file-yaml',
    body: `
      <circle cx="5.2" cy="6.4" r="1.8" fill="#FF3B5C"/>
      <rect x="8.8" y="5.1" width="11.6" height="2.6" rx="1.2" fill="#FFA94D"/>
      <circle cx="8.4" cy="12.0" r="1.8" fill="#FFD166"/>
      <rect x="12.0" y="10.7" width="9.2" height="2.6" rx="1.2" fill="#FFA94D"/>
      <circle cx="5.2" cy="17.6" r="1.8" fill="#5CE1E6"/>
      <rect x="8.8" y="16.3" width="10.4" height="2.6" rx="1.2" fill="#FFA94D"/>`,
  },
  {
    id: 'file-xml',
    body: `
      <path d="M7.6 7.4L2.6 12.0L7.6 16.6M16.4 7.4L21.4 12.0L16.4 16.6" stroke="#FFA94D" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M9.6 9.0L14.4 15.0M14.4 9.0L9.6 15.0" stroke="#F2F2F7" stroke-width="2.0" stroke-linecap="round"/>`,
  },
  {
    id: 'file-shell',
    body: `
      <rect x="2.2" y="3.8" width="19.6" height="16.4" rx="2.6" fill="#111918" stroke="#6EE7B7" stroke-width="1.6"/>
      <path d="M6.4 8.6L10.8 12.0L6.4 15.4" stroke="#6EE7B7" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M12.2 15.4H17.6" stroke="#FFD166" stroke-width="2.3" stroke-linecap="round"/>`,
  },
  {
    id: 'file-rust',
    body: `
      <circle cx="12" cy="12" r="7.5" fill="none" stroke="#F4AC6A" stroke-width="2.4" stroke-dasharray="2.4 2.1"/>
      <circle cx="12" cy="12" r="5.6" fill="#1D1714" stroke="#F4AC6A" stroke-width="1.6"/>
      <text x="12" y="15.3" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="900" font-size="9.5" fill="#F2F2F7">R</text>`,
  },
  {
    id: 'file-go',
    body: `
      <path d="M2.2 9.4H6.4M1.5 12.2H5.2M2.6 15.0H6.0" stroke="#5CE1E6" stroke-width="1.6" stroke-linecap="round"/>
      <text x="14.2" y="15.8" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="900" font-size="10.6" letter-spacing="-0.6" fill="#5CE1E6">GO</text>`,
  },
  {
    id: 'file-java',
    body: `
      <path d="M9.6 6.6C8.8 5.2 10.8 4.4 9.9 2.8M13.6 6.6C12.8 5.2 14.8 4.4 13.9 2.8" stroke="#FFD166" stroke-width="1.6" stroke-linecap="round" fill="none"/>
      <path d="M5.6 9.0H16.2V14.2C16.2 17.0 14.0 18.8 10.9 18.8C7.8 18.8 5.6 17.0 5.6 14.2V9.0Z" fill="#FF6B8B" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M16.2 10.2H18.2C19.5 10.2 20.2 11.0 20.2 12.2C20.2 13.4 19.5 14.2 18.2 14.2H16.2" stroke="#FF6B8B" stroke-width="1.8" fill="none"/>
      <path d="M4.2 20.4H17.6" stroke="#73D4F8" stroke-width="2.0" stroke-linecap="round"/>`,
  },
  {
    id: 'file-cpp',
    body: `
      <polygon points="10.2,3.4 17.2,7.4 17.2,16.6 10.2,20.6 3.2,16.6 3.2,7.4" fill="#182238" stroke="#7FB3FF" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M13.0 9.6A3.6 3.6 0 1 0 13.0 14.4" stroke="#F2F2F7" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <path d="M16.4 10.4V13.6M14.8 12.0H18.0M20.2 10.4V13.6M18.6 12.0H21.8" stroke="#5CE1E6" stroke-width="1.7" stroke-linecap="round"/>`,
  },
  {
    id: 'file-csharp',
    body: `
      <polygon points="10.6,3.4 17.6,7.4 17.6,16.6 10.6,20.6 3.6,16.6 3.6,7.4" fill="#231936" stroke="#A78BFA" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M13.4 9.6A3.6 3.6 0 1 0 13.4 14.4" stroke="#F2F2F7" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <path d="M17.2 9.4L16.4 14.6M19.8 9.4L19.0 14.6M15.4 11.0H21.0M15.0 13.0H20.6" stroke="#FFD166" stroke-width="1.4" stroke-linecap="round"/>`,
  },
  {
    id: 'file-php',
    body: `
      <ellipse cx="12.0" cy="12.0" rx="10.0" ry="6.4" fill="#21233D" stroke="#8B95F6" stroke-width="1.7"/>
      <text x="12.0" y="14.5" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="900" font-size="7.4" letter-spacing="-0.2" fill="#F2F2F7">PHP</text>`,
  },
  {
    id: 'file-ruby',
    body: `
      <polygon points="6.6,4.2 17.4,4.2 21.2,9.2 12.0,20.4 2.8,9.2" fill="#FF3B5C" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <polygon points="8.4,4.2 15.6,4.2 16.8,9.2 12.0,19.4 7.2,9.2" fill="#FF6B8B" opacity="0.55"/>
      <path d="M3.2 9.2H20.8M8.4 4.2L7.2 9.2M15.6 4.2L16.8 9.2" stroke="#FFE2E8" stroke-opacity="0.7" stroke-width="1.1"/>`,
  },
  {
    id: 'file-kotlin',
    body: `
      <polygon points="3.6,3.6 20.4,3.6 12.0,12.0 20.4,20.4 3.6,20.4" fill="#A78BFA" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <polygon points="3.6,3.6 12.8,3.6 3.6,12.8" fill="#5CE1E6"/>
      <polygon points="3.6,20.4 12.0,12.0 20.4,20.4" fill="#FF6B8B"/>`,
  },
  {
    id: 'file-swift',
    body: `
      <rect x="2.6" y="2.6" width="18.8" height="18.8" rx="4.6" fill="#2A1715" stroke="#FF6B4A" stroke-width="1.5"/>
      <path d="M16.8 14.8C18.0 11.4 16.2 7.2 12.8 5.6C14.3 8.0 14.1 10.6 12.6 12.2C10.8 10.4 8.2 8.2 6.0 6.8C8.0 9.4 9.8 11.6 11.0 13.0C9.0 12.4 7.0 11.2 5.4 9.6C7.0 13.0 10.4 15.6 14.4 15.6C16.0 15.6 17.4 16.4 18.6 17.6C18.2 16.4 17.6 15.4 16.8 14.8Z" fill="#FF6B4A"/>`,
  },
  {
    id: 'file-dart',
    body: `
      <polygon points="6.2,6.2 15.2,3.4 20.6,8.8 17.6,18.2 9.4,20.6 3.8,14.8" fill="#38BDF8" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <polygon points="6.2,6.2 17.6,18.2 9.4,20.6 3.8,14.8" fill="#0EA5E9"/>
      <polygon points="6.2,6.2 15.2,3.4 17.6,8.8" fill="#5CE1E6"/>`,
  },
  {
    id: 'file-lua',
    body: `
      <circle cx="11.2" cy="12.8" r="7.4" fill="#243566" stroke="#60A5FA" stroke-width="1.7"/>
      <circle cx="13.6" cy="10.4" r="2.2" fill="#F2F2F7"/>
      <circle cx="19.0" cy="5.0" r="2.1" fill="#60A5FA" stroke="${INK}" stroke-width="0.9"/>`,
  },
  {
    id: 'file-graphql',
    body: `
      <polygon points="12.0,3.4 19.4,7.7 19.4,16.3 12.0,20.6 4.6,16.3 4.6,7.7" fill="none" stroke="#F472B6" stroke-width="1.5" stroke-linejoin="round"/>
      <polygon points="12.0,3.4 19.4,16.3 4.6,16.3" fill="none" stroke="#F472B6" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="12.0" cy="3.4" r="1.6" fill="#F472B6"/><circle cx="19.4" cy="7.7" r="1.6" fill="#F472B6"/>
      <circle cx="19.4" cy="16.3" r="1.6" fill="#F472B6"/><circle cx="12.0" cy="20.6" r="1.6" fill="#F472B6"/>
      <circle cx="4.6" cy="16.3" r="1.6" fill="#F472B6"/><circle cx="4.6" cy="7.7" r="1.6" fill="#F472B6"/>`,
  },
  {
    id: 'file-prisma',
    body: `
      <polygon points="12.6,2.8 20.6,16.8 11.4,21.0 3.6,15.8" fill="#172A36" stroke="#5CE1E6" stroke-width="1.6" stroke-linejoin="round"/>
      <polygon points="12.6,2.8 20.6,16.8 11.4,21.0" fill="#5CE1E6" fill-opacity="0.28"/>
      <path d="M12.6 2.8L11.4 21.0" stroke="#5CE1E6" stroke-width="1.6"/>`,
  },
  {
    id: 'file-sql',
    body: `
      <path d="M4.8 6.4V17.6C4.8 19.6 8.0 21.0 12.0 21.0C16.0 21.0 19.2 19.6 19.2 17.6V6.4" fill="#272116" stroke="#EBC275" stroke-width="1.8"/>
      <ellipse cx="12.0" cy="6.4" rx="7.2" ry="2.7" fill="#EBC275" stroke="${INK}" stroke-width="1.1"/>
      <path d="M4.8 11.8C4.8 13.5 8.0 14.8 12.0 14.8C16.0 14.8 19.2 13.5 19.2 11.8" stroke="#EBC275" stroke-width="1.6" fill="none"/>`,
  },
  {
    id: 'file-docker',
    body: `
      <rect x="6.5" y="6.8" width="3.0" height="2.8" rx="0.4" fill="#5CE1E6"/>
      <rect x="10.1" y="6.8" width="3.0" height="2.8" rx="0.4" fill="#5CE1E6"/>
      <rect x="13.7" y="6.8" width="3.0" height="2.8" rx="0.4" fill="#FFD166"/>
      <rect x="10.1" y="3.4" width="3.0" height="2.8" rx="0.4" fill="#5CE1E6"/>
      <path d="M3.0 11.2H17.6C18.4 9.8 19.6 9.4 20.6 9.8C20.2 11.0 20.6 12.0 21.8 12.5C20.8 13.8 19.2 14.2 18.2 14.0C16.8 18.2 13.4 20.0 9.4 20.0C5.2 20.0 3.0 16.8 3.0 11.2Z" fill="#38BDF8" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <circle cx="7.0" cy="15.0" r="0.9" fill="${INK}"/>`,
  },
  {
    id: 'file-git',
    body: `
      <path d="M7.2 4.8V19.2M7.2 9.4C7.2 9.4 16.6 9.2 16.6 13.8" stroke="#FF3B5C" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <circle cx="7.2" cy="5.0" r="2.6" fill="#FF3B5C" stroke="${INK}" stroke-width="1.0"/>
      <circle cx="7.2" cy="19.0" r="2.6" fill="#FF3B5C" stroke="${INK}" stroke-width="1.0"/>
      <circle cx="16.6" cy="14.2" r="2.6" fill="#FFD166" stroke="${INK}" stroke-width="1.0"/>`,
  },
  {
    id: 'file-env',
    body: `
      <path d="M7.6 10.6V7.8A4.4 4.4 0 0 1 16.4 7.8V10.6" stroke="#82DFA9" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <rect x="4.6" y="10.4" width="14.8" height="10.8" rx="2.4" fill="#82DFA9" stroke="${INK}" stroke-width="1.3"/>
      <circle cx="12.0" cy="14.8" r="1.6" fill="${INK}"/>
      <path d="M12.0 15.8V18.4" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  {
    id: 'file-pkg',
    body: `
      <polygon points="12.0,2.6 20.4,7.2 12.0,11.8 3.6,7.2" fill="#FFD166" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <polygon points="3.6,7.2 12.0,11.8 12.0,21.2 3.6,16.6" fill="#FF4D6D" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <polygon points="20.4,7.2 12.0,11.8 12.0,21.2 20.4,16.6" fill="#C92A4C" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M7.8 4.9L16.2 9.5" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>`,
  },
  {
    id: 'file-lock',
    body: `
      <path d="M8.0 10.8V7.8A4.0 4.0 0 0 1 16.0 7.8V10.8" stroke="#F59E0B" stroke-width="2.3" stroke-linecap="round" fill="none"/>
      <rect x="4.8" y="10.6" width="14.4" height="10.2" rx="2.2" fill="#2A2013" stroke="#F59E0B" stroke-width="1.7"/>
      <circle cx="12.0" cy="14.8" r="1.5" fill="#F59E0B"/>
      <path d="M12.0 16.0V18.3" stroke="#F59E0B" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  {
    id: 'file-config',
    body: `
      <circle cx="12.0" cy="12.0" r="8.2" fill="none" stroke="#FFA94D" stroke-width="2.6" stroke-dasharray="2.5 2.0"/>
      <circle cx="12.0" cy="12.0" r="5.8" fill="#261B14" stroke="#FFA94D" stroke-width="1.6"/>
      <circle cx="12.0" cy="12.0" r="2.3" fill="#FFD166"/>`,
  },
  {
    id: 'file-test',
    body: `
      <path d="M8.8 4.2H15.2M10.0 4.2V9.2L5.2 17.4C4.5 18.6 5.4 20.0 6.8 20.0H17.2C18.6 20.0 19.5 18.6 18.8 17.4L14.0 9.2V4.2" fill="#13251F" stroke="#6EE7B7" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M7.0 15.2H17.0L18.4 17.8C18.8 18.6 18.2 19.6 17.2 19.6H6.8C5.8 19.6 5.2 18.6 5.6 17.8Z" fill="#6EE7B7"/>
      <circle cx="10.6" cy="17.2" r="0.9" fill="${INK}"/><circle cx="13.8" cy="16.8" r="0.8" fill="${INK}"/>`,
  },
  {
    id: 'file-image',
    body: `
      <rect x="2.6" y="4.2" width="18.8" height="15.6" rx="2.4" fill="#23192B" stroke="#F472B6" stroke-width="1.7"/>
      <circle cx="8.0" cy="9.2" r="2.1" fill="#FFD166"/>
      <path d="M4.6 17.6L9.4 11.8L13.0 15.6L15.8 12.8L19.6 17.6Z" fill="#F472B6"/>`,
  },
  {
    id: 'file-svg',
    body: `
      <path d="M4.4 17.4C4.4 9.6 19.6 14.4 19.6 6.6" stroke="#FFD166" stroke-width="2.0" fill="none"/>
      <path d="M4.4 6.6H19.6" stroke="#FF5C7A" stroke-width="1.3" stroke-dasharray="2 2"/>
      <rect x="2.8" y="15.8" width="3.4" height="3.4" fill="#5CE1E6" stroke="${INK}" stroke-width="1.0"/>
      <rect x="17.8" y="5.0" width="3.4" height="3.4" fill="#5CE1E6" stroke="${INK}" stroke-width="1.0"/>
      <circle cx="12.0" cy="12.0" r="2.1" fill="#FF3B5C" stroke="${INK}" stroke-width="0.9"/>`,
  },
  {
    id: 'file-csv',
    body: `
      <rect x="2.8" y="3.8" width="18.4" height="16.4" rx="2.2" fill="#14231E" stroke="#6EE7B7" stroke-width="1.6"/>
      <path d="M2.8 9.2H21.2M2.8 14.6H21.2M9.2 3.8V20.2M15.2 3.8V20.2" stroke="#6EE7B7" stroke-width="1.4"/>`,
  },
  {
    id: 'file-pdf',
    body: `
      <rect x="2.2" y="5.4" width="19.6" height="13.2" rx="2.6" fill="#FF3B5C" stroke="${INK}" stroke-width="1.3"/>
      <text x="12.0" y="14.7" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="900" font-size="7.6" fill="#F2F2F7">PDF</text>`,
  },
  {
    id: 'file-audio',
    body: `
      <path d="M9.6 16.6V5.8L18.8 4.0V14.6" stroke="#5CE1E6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <circle cx="7.4" cy="17.2" r="3.0" fill="#5CE1E6" stroke="${INK}" stroke-width="1.1"/>
      <circle cx="16.6" cy="15.2" r="3.0" fill="#FFD166" stroke="${INK}" stroke-width="1.1"/>`,
  },
  {
    id: 'file-video',
    body: `
      <rect x="2.6" y="4.4" width="18.8" height="15.2" rx="2.6" fill="#211A30" stroke="#C4B5FD" stroke-width="1.7"/>
      <polygon points="9.8,8.4 16.4,12.0 9.8,15.6" fill="#C4B5FD" stroke="${INK}" stroke-width="1.0" stroke-linejoin="round"/>`,
  },
  {
    id: 'file-zip',
    body: `
      <rect x="4.0" y="3.2" width="16.0" height="17.6" rx="2.4" fill="#261F14" stroke="#FFD166" stroke-width="1.6"/>
      <path d="M10.4 4.8H13.6V6.8H10.4ZM10.4 8.4H13.6V10.4H10.4Z" fill="#FFD166"/>
      <rect x="9.6" y="12.2" width="4.8" height="5.4" rx="1.0" fill="#FFD166" stroke="${INK}" stroke-width="1.0"/>
      <circle cx="12.0" cy="15.4" r="0.9" fill="${INK}"/>`,
  },
  {
    id: 'file-font',
    body: `
      <text x="12.0" y="15.6" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="11.6" fill="#F2F2F7">Aa</text>
      <path d="M4.2 18.8H19.8" stroke="#FF3B5C" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  {
    id: 'file-log',
    body: `
      <circle cx="4.8" cy="6.6" r="1.7" fill="#6EE7B7"/>
      <rect x="8.2" y="5.4" width="12.6" height="2.4" rx="1.1" fill="#94A3B8"/>
      <circle cx="4.8" cy="12.0" r="1.7" fill="#FFD166"/>
      <rect x="8.2" y="10.8" width="11.2" height="2.4" rx="1.1" fill="#94A3B8"/>
      <circle cx="4.8" cy="17.4" r="1.7" fill="#FF3B5C"/>
      <rect x="8.2" y="16.2" width="12.6" height="2.4" rx="1.1" fill="#94A3B8"/>`,
  },
  {
    id: 'file-license',
    body: `
      <polygon points="12.0,2.2 14.2,4.2 17.2,3.6 18.0,6.4 20.6,7.6 19.6,10.4 21.0,13.0 18.6,14.6 18.4,17.6 15.5,18.0 13.8,20.4 12.0,19.0 10.2,20.4 8.5,18.0 5.6,17.6 5.4,14.6 3.0,13.0 4.4,10.4 3.4,7.6 6.0,6.4 6.8,3.6 9.8,4.2" fill="#FFD166" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <circle cx="12.0" cy="11.2" r="4.6" fill="#FF3B5C" stroke="${INK}" stroke-width="1.1"/>
      <path d="M9.8 11.2L11.4 12.8L14.4 9.5" stroke="#F2F2F7" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  },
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
    fs.writeFileSync(path.join(SVG_DIR, svgFile), svgWrap(file.body), 'utf8');
    iconDefinitions[file.id] = { iconPath: `./svg/${svgFile}` };
  }

  const folderNames = {
    src: 'folder-src',
    source: 'folder-src',
    lib: 'folder-src',
    components: 'folder-components',
    component: 'folder-components',
    ui: 'folder-components',
    views: 'folder-components',
    widgets: 'folder-components',
    test: 'folder-test',
    tests: 'folder-test',
    __tests__: 'folder-test',
    spec: 'folder-test',
    e2e: 'folder-test',
    assets: 'folder-assets',
    images: 'folder-assets',
    img: 'folder-assets',
    icons: 'folder-assets',
    media: 'folder-assets',
    public: 'folder-assets',
    static: 'folder-assets',
    config: 'folder-config',
    configs: 'folder-config',
    settings: 'folder-config',
    '.vscode': 'folder-config',
    '.github': 'folder-config',
    docs: 'folder-docs',
    doc: 'folder-docs',
    documentation: 'folder-docs',
    scripts: 'folder-scripts',
    script: 'folder-scripts',
    bin: 'folder-scripts',
    overlay: 'folder-scripts',
    themes: 'folder-themes',
    theme: 'folder-themes',
    node_modules: 'folder-node',
    vendor: 'folder-node',
    packages: 'folder-node',
    api: 'folder-api',
    routes: 'folder-api',
    controllers: 'folder-api',
    server: 'folder-api',
    backend: 'folder-api',
    styles: 'folder-styles',
    style: 'folder-styles',
    css: 'folder-styles',
    scss: 'folder-styles',
    sass: 'folder-styles',
    pages: 'folder-pages',
    app: 'folder-pages',
    screens: 'folder-pages',
    layouts: 'folder-pages',
    utils: 'folder-utils',
    util: 'folder-utils',
    helpers: 'folder-utils',
    shared: 'folder-utils',
    common: 'folder-utils',
    core: 'folder-utils',
    hooks: 'folder-hooks',
    store: 'folder-hooks',
    stores: 'folder-hooks',
    state: 'folder-hooks',
    context: 'folder-hooks',
    services: 'folder-hooks',
    types: 'folder-types',
    models: 'folder-types',
    schemas: 'folder-types',
    interfaces: 'folder-types',
    entities: 'folder-types',
    db: 'folder-db',
    database: 'folder-db',
    prisma: 'folder-db',
    migrations: 'folder-db',
    supabase: 'folder-db',
    sql: 'folder-db',
    dist: 'folder-dist',
    build: 'folder-dist',
    out: 'folder-dist',
    '.next': 'folder-dist',
    target: 'folder-dist',
    coverage: 'folder-dist',
    '.git': 'folder-git',
    '.husky': 'folder-git',
    '.gitlab': 'folder-git',
    locales: 'folder-i18n',
    i18n: 'folder-i18n',
    lang: 'folder-i18n',
    translations: 'folder-i18n',
  };

  const folderNamesExpanded = Object.fromEntries(
    Object.entries(folderNames).map(([name, id]) => [name, `${id}-open`])
  );

  const manifest = {
    iconDefinitions,
    file: 'file-default',
    folder: 'folder',
    folderExpanded: 'folder-open',
    rootFolder: 'folder',
    rootFolderExpanded: 'folder-open',
    folderNames,
    folderNamesExpanded,
    fileExtensions: {
      js: 'file-js',
      mjs: 'file-js',
      cjs: 'file-js',
      ts: 'file-ts',
      mts: 'file-ts',
      cts: 'file-ts',
      'd.ts': 'file-ts',
      jsx: 'file-react',
      tsx: 'file-react-ts',
      vue: 'file-vue',
      svelte: 'file-svelte',
      astro: 'file-astro',
      'test.js': 'file-test',
      'test.ts': 'file-test',
      'test.jsx': 'file-test',
      'test.tsx': 'file-test',
      'spec.js': 'file-test',
      'spec.ts': 'file-test',
      'spec.jsx': 'file-test',
      'spec.tsx': 'file-test',
      py: 'file-py',
      pyw: 'file-py',
      ipynb: 'file-py',
      html: 'file-html',
      htm: 'file-html',
      css: 'file-css',
      scss: 'file-sass',
      sass: 'file-sass',
      less: 'file-sass',
      json: 'file-json',
      jsonc: 'file-json',
      json5: 'file-json',
      md: 'file-md',
      mdx: 'file-md',
      yml: 'file-yaml',
      yaml: 'file-yaml',
      toml: 'file-yaml',
      ini: 'file-config',
      conf: 'file-config',
      xml: 'file-xml',
      plist: 'file-xml',
      xhtml: 'file-xml',
      xsd: 'file-xml',
      sh: 'file-shell',
      bash: 'file-shell',
      zsh: 'file-shell',
      fish: 'file-shell',
      ps1: 'file-shell',
      bat: 'file-shell',
      cmd: 'file-shell',
      rs: 'file-rust',
      go: 'file-go',
      java: 'file-java',
      jar: 'file-java',
      c: 'file-cpp',
      h: 'file-cpp',
      cpp: 'file-cpp',
      hpp: 'file-cpp',
      cc: 'file-cpp',
      cs: 'file-csharp',
      csproj: 'file-csharp',
      sln: 'file-csharp',
      php: 'file-php',
      rb: 'file-ruby',
      erb: 'file-ruby',
      kt: 'file-kotlin',
      kts: 'file-kotlin',
      swift: 'file-swift',
      dart: 'file-dart',
      lua: 'file-lua',
      gql: 'file-graphql',
      graphql: 'file-graphql',
      prisma: 'file-prisma',
      sql: 'file-sql',
      sqlite: 'file-sql',
      db: 'file-sql',
      svg: 'file-svg',
      png: 'file-image',
      jpg: 'file-image',
      jpeg: 'file-image',
      gif: 'file-image',
      webp: 'file-image',
      ico: 'file-image',
      bmp: 'file-image',
      aseprite: 'file-image',
      csv: 'file-csv',
      tsv: 'file-csv',
      xls: 'file-csv',
      xlsx: 'file-csv',
      pdf: 'file-pdf',
      mp3: 'file-audio',
      wav: 'file-audio',
      ogg: 'file-audio',
      flac: 'file-audio',
      m4a: 'file-audio',
      mp4: 'file-video',
      mov: 'file-video',
      webm: 'file-video',
      mkv: 'file-video',
      avi: 'file-video',
      zip: 'file-zip',
      tar: 'file-zip',
      gz: 'file-zip',
      '7z': 'file-zip',
      rar: 'file-zip',
      vsix: 'file-zip',
      ttf: 'file-font',
      otf: 'file-font',
      woff: 'file-font',
      woff2: 'file-font',
      log: 'file-log',
      txt: 'file-log',
      lock: 'file-lock',
    },
    fileNames: {
      'package.json': 'file-pkg',
      'package-lock.json': 'file-lock',
      'pnpm-lock.yaml': 'file-lock',
      'yarn.lock': 'file-lock',
      'bun.lock': 'file-lock',
      'bun.lockb': 'file-lock',
      'cargo.lock': 'file-lock',
      'poetry.lock': 'file-lock',
      'gemfile.lock': 'file-lock',
      dockerfile: 'file-docker',
      'docker-compose.yml': 'file-docker',
      'docker-compose.yaml': 'file-docker',
      '.dockerignore': 'file-docker',
      '.gitignore': 'file-git',
      '.gitattributes': 'file-git',
      '.gitmodules': 'file-git',
      '.vscodeignore': 'file-git',
      '.env': 'file-env',
      '.env.local': 'file-env',
      '.env.example': 'file-env',
      '.env.development': 'file-env',
      '.env.production': 'file-env',
      'tailwind.config.js': 'file-tailwind',
      'tailwind.config.ts': 'file-tailwind',
      'tailwind.config.cjs': 'file-tailwind',
      'tailwind.config.mjs': 'file-tailwind',
      'next.config.js': 'file-next',
      'next.config.mjs': 'file-next',
      'next.config.ts': 'file-next',
      'vite.config.js': 'file-vite',
      'vite.config.ts': 'file-vite',
      'vite.config.mjs': 'file-vite',
      'angular.json': 'file-angular',
      '.angular.json': 'file-angular',
      'tsconfig.json': 'file-config',
      'jsconfig.json': 'file-config',
      '.eslintrc': 'file-config',
      '.eslintrc.json': 'file-config',
      '.eslintrc.js': 'file-config',
      'eslint.config.js': 'file-config',
      'eslint.config.mjs': 'file-config',
      '.prettierrc': 'file-config',
      '.prettierrc.json': 'file-config',
      'prettier.config.js': 'file-config',
      '.editorconfig': 'file-config',
      '.npmrc': 'file-config',
      '.nvmrc': 'file-config',
      'oxlint.json': 'file-config',
      '.oxlintrc.json': 'file-config',
      makefile: 'file-config',
      'cmakelists.txt': 'file-config',
      'cargo.toml': 'file-config',
      'pyproject.toml': 'file-config',
      'go.mod': 'file-config',
      'go.sum': 'file-config',
      gemfile: 'file-ruby',
      'pubspec.yaml': 'file-dart',
      'readme.md': 'file-md',
      license: 'file-license',
      'license.md': 'file-license',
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
