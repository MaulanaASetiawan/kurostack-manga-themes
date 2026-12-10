'use strict';

const THEME_PALETTES = {
  'KuroStack: Seinen Ink Dark': {
    fill: '#FF3B5C',
    secondary: '#FFD166',
    ink: '#0B0B0E',
    paper: '#F2F2F7',
  },
  'KuroStack: Shonen Pop Dark': {
    fill: '#00E5FF',
    secondary: '#FFE600',
    ink: '#090B18',
    paper: '#F5F7FF',
  },
  'KuroStack: Screentone Night': {
    fill: '#7EE081',
    secondary: '#FF8C61',
    ink: '#101513',
    paper: '#ECF2EE',
  },
};

const DEFAULT_PALETTE = THEME_PALETTES['KuroStack: Seinen Ink Dark'];

const SFX_POOLS = {
  click: ['カチッ!', 'パチッ!', 'シュッ!', 'ポン!'],
  save: ['ドン!!', 'バシッ!!', 'キラーン!'],
  paste: ['ドドド!', 'バーン!', 'ゴゴゴ!'],
  delete: ['ズバッ!', 'ザクッ!', 'シュバッ!'],
};

function resolveThemePalette(themeName) {
  if (typeof themeName === 'string' && THEME_PALETTES[themeName]) {
    return THEME_PALETTES[themeName];
  }
  return DEFAULT_PALETTE;
}

function pickSfx(kind, rng = Math.random) {
  const pool = SFX_POOLS[kind] || SFX_POOLS.click;
  const idx = Math.min(pool.length - 1, Math.max(0, Math.floor(rng() * pool.length)));
  return pool[idx];
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildFlourish(kind, palette) {
  if (kind === 'save') {
    return `
      <polygon points="75,4 85,22 108,10 100,30 128,24 106,42 132,52 104,54 118,74 92,62 84,82 72,62 50,76 56,56 26,62 48,44 20,34 48,30 34,12 60,24"
        fill="${palette.secondary}" fill-opacity="0.28" stroke="${palette.secondary}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M12 18L30 28M138 16L118 28M10 66L30 56M140 66L118 54" stroke="${palette.paper}" stroke-width="2.4" stroke-linecap="round"/>
    `;
  }
  if (kind === 'paste') {
    return `
      <g fill="${palette.secondary}" fill-opacity="0.55">
        <circle cx="24" cy="22" r="3"/><circle cx="34" cy="18" r="2.2"/><circle cx="124" cy="20" r="3"/>
        <circle cx="132" cy="30" r="2.2"/><circle cx="22" cy="58" r="2.4"/><circle cx="128" cy="58" r="2.8"/>
      </g>
      <polygon points="18,42 36,24 118,18 134,42 114,64 34,62" fill="${palette.fill}" fill-opacity="0.22" stroke="${palette.paper}" stroke-width="1.8" stroke-linejoin="round"/>
    `;
  }
  if (kind === 'delete') {
    return `
      <path d="M18 66L134 14" stroke="${palette.paper}" stroke-width="5" stroke-linecap="round" stroke-opacity="0.9"/>
      <path d="M22 64L130 16" stroke="${palette.fill}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M40 20L52 28M96 58L110 66" stroke="${palette.secondary}" stroke-width="2.2" stroke-linecap="round"/>
    `;
  }
  return `
    <path d="M26 22L36 30M124 20L114 30M24 58L35 50M126 58L115 50M75 8L75 18"
      stroke="${palette.secondary}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="75" cy="42" r="22" fill="none" stroke="${palette.paper}" stroke-opacity="0.35" stroke-width="1.6" stroke-dasharray="5 4"/>
  `;
}

function buildVfxSvg({
  text,
  kind = 'click',
  palette = DEFAULT_PALETTE,
  durationMs = 550,
  scale = 1.0,
  seq = 1,
}) {
  const safeScale = Math.min(1.8, Math.max(0.6, Number(scale) || 1.0));
  const safeDuration = Math.min(1500, Math.max(250, Number(durationMs) || 550));
  const width = Math.round(150 * safeScale);
  const height = Math.round(80 * safeScale);
  const tilt = kind === 'delete' ? -10 : kind === 'save' ? -6 : -4;
  const fontSize = kind === 'save' ? 27 : 23;
  const textColor = kind === 'save' ? palette.secondary : palette.paper;
  const accentColor = kind === 'click' ? palette.fill : palette.secondary;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 80" width="${width}" height="${height}">
  <!-- kurostack:${seq} -->
  <style>
    .ks-stage {
      transform-origin: 75px 42px;
      animation: ksPop ${safeDuration}ms cubic-bezier(0.18, 0.9, 0.28, 1) forwards;
    }
    @keyframes ksPop {
      0% { opacity: 0; transform: translateY(8px) scale(0.45) rotate(${tilt - 6}deg); }
      22% { opacity: 1; transform: translateY(-2px) scale(1.12) rotate(${tilt + 3}deg); }
      42% { opacity: 1; transform: translateY(-4px) scale(0.98) rotate(${tilt}deg); }
      100% { opacity: 0; transform: translateY(-18px) scale(1.04) rotate(${tilt}deg); }
    }
    @media (prefers-reduced-motion: reduce) {
      .ks-stage {
        animation: ksFade ${safeDuration}ms ease-out forwards;
      }
      @keyframes ksFade {
        0% { opacity: 0.95; }
        100% { opacity: 0; }
      }
    }
  </style>
  <g class="ks-stage">
    ${buildFlourish(kind, palette)}
    <text x="77" y="51" text-anchor="middle" font-family="'Yu Gothic UI', 'Meiryo', 'Hiragino Kaku Gothic ProN', sans-serif" font-weight="900" font-size="${fontSize}" fill="${palette.ink}" stroke="${palette.ink}" stroke-width="6" stroke-linejoin="round">${escapeXml(text)}</text>
    <text x="75" y="49" text-anchor="middle" font-family="'Yu Gothic UI', 'Meiryo', 'Hiragino Kaku Gothic ProN', sans-serif" font-weight="900" font-size="${fontSize}" fill="${textColor}" stroke="${accentColor}" stroke-width="1.2" paint-order="stroke fill">${escapeXml(text)}</text>
  </g>
</svg>`;
}

function toDataUri(svg) {
  return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
}

module.exports = {
  THEME_PALETTES,
  DEFAULT_PALETTE,
  SFX_POOLS,
  resolveThemePalette,
  pickSfx,
  buildVfxSvg,
  toDataUri,
};
