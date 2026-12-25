/* ==========================================================================
   FinHub Brand Inline Vector SVG & Canvas Drawing Registry
   Zero-CORS, Zero-External-CDN inline vector marks for Top 50 Global Brands
   (100% covers Revenue Top 15 + Top 30 + Iconic Luxury/Tech/Auto champions)
   Includes Anti-Collision Dual-Theme Tile Palettes (Gallery White / Obsidian Dark)
   ========================================================================== */
(function () {
  'use strict';

  // Top 15 & Core Anti-Collision Dual-Theme Palettes matching reference benchmarks
  // light: [gradStart, gradEnd, textColor, iconColor]
  // dark:  [gradStart, gradEnd, textColor, iconColor, accentGlow?]
  const TILE_PALETTES = {
    walmart:    { light: ['#0B78D8', '#005EB8', '#FFFFFF', '#FFFFFF'], dark: ['#0959A8', '#053A75', '#FFFFFF', '#FFFFFF'] },
    amazon:     { light: ['#FA9900', '#DF7D00', '#FFFFFF', '#FFFFFF'], dark: ['#BA6900', '#874800', '#FFFFFF', '#FFFFFF'] },
    aramco:     { light: ['#04914A', '#006E35', '#FFFFFF', '#FFFFFF'], dark: ['#037A3E', '#025229', '#FFFFFF', '#FFFFFF'] },
    apple:      { light: ['#23262D', '#0D0F13', '#FFFFFF', '#FFFFFF'], dark: ['#2D323C', '#14171E', '#FFFFFF', '#FFFFFF'] },
    berkshire:  { light: ['#313D89', '#212966', '#FFFFFF', '#FFFFFF'], dark: ['#333A7C', '#1D2254', '#FFFFFF', '#FFFFFF'] },
    google:     { light: ['#4A8AF4', '#2F6CE0', '#FFFFFF', '#FFFFFF'], dark: ['#2E64C7', '#1B4496', '#FFFFFF', '#FFFFFF'] },
    volkswagen: { light: ['#10356B', '#081F44', '#FFFFFF', '#FFFFFF'], dark: ['#0E2A57', '#071836', '#FFFFFF', '#FFFFFF'] },
    exxonmobil: { light: ['#E32132', '#BD1222', '#FFFFFF', '#FFFFFF'], dark: ['#B81324', '#7E0916', '#FFFFFF', '#FFFFFF'] },
    toyota:     { light: ['#3A3D42', '#222428', '#FFFFFF', '#FFFFFF'], dark: ['#26292E', '#181A1F', '#FFFFFF', '#FFFFFF', 'rgba(185,28,44,0.34)'] },
    shell:      { light: ['#FDD017', '#EEB900', '#1A1C20', '#D4221A'], dark: ['#C98C00', '#8D5E00', '#FFFFFF', '#181A1F'] },
    costco:     { light: ['#E22040', '#BA122E', '#FFFFFF', '#FFFFFF'], dark: ['#154F96', '#0C3266', '#FFFFFF', '#FFFFFF'] },
    microsoft:  { light: ['#0FA3EF', '#007EC7', '#FFFFFF', '#FFFFFF'], dark: ['#0082C8', '#005A91', '#FFFFFF', '#FFFFFF'] },
    samsung:    { light: ['#1933B8', '#0E1F82', '#FFFFFF', '#FFFFFF'], dark: ['#14289A', '#0A1663', '#FFFFFF', '#FFFFFF'] },
    allianz:    { light: ['#346496', '#214770', '#FFFFFF', '#FFFFFF'], dark: ['#234F7C', '#143354', '#FFFFFF', '#FFFFFF'] },
    jpmorgan:   { light: ['#243447', '#131D2A', '#FFFFFF', '#FFFFFF'], dark: ['#1F2937', '#11161F', '#FFFFFF', '#FFFFFF'] },

    nvidia:     { light: ['#7CC200', '#5E9600', '#FFFFFF', '#FFFFFF'], dark: ['#598D00', '#385B00', '#FFFFFF', '#FFFFFF'] },
    meta:       { light: ['#0B74F0', '#0553B8', '#FFFFFF', '#FFFFFF'], dark: ['#0955B5', '#05367A', '#FFFFFF', '#FFFFFF'] },
    tsmc:       { light: ['#D61635', '#A50C25', '#FFFFFF', '#FFFFFF'], dark: ['#A61129', '#6F0819', '#FFFFFF', '#FFFFFF'] },
    huawei:     { light: ['#DA0D31', '#AA0622', '#FFFFFF', '#FFFFFF'], dark: ['#A80A25', '#6E0516', '#FFFFFF', '#FFFFFF'] },
    tesla:      { light: ['#D81111', '#A60808', '#FFFFFF', '#FFFFFF'], dark: ['#A60E0E', '#6D0707', '#FFFFFF', '#FFFFFF'] },
    byd:        { light: ['#E61722', '#B50C15', '#FFFFFF', '#FFFFFF'], dark: ['#B0111A', '#730910', '#FFFFFF', '#FFFFFF'] },
    hermes:     { light: ['#F57828', '#D95B10', '#FFFFFF', '#FFFFFF'], dark: ['#C25410', '#8A3808', '#FFFFFF', '#FFFFFF'] },
    lvmh:       { light: ['#262320', '#11100E', '#FFFFFF', '#FFFFFF'], dark: ['#25221F', '#12100E', '#FFFFFF', '#FFFFFF'] },
    rolex:      { light: ['#067246', '#004E2E', '#FFFFFF', '#FFFFFF'], dark: ['#055A37', '#023821', '#FFFFFF', '#FFFFFF'] },
    starbucks:  { light: ['#007C53', '#005A3B', '#FFFFFF', '#FFFFFF'], dark: ['#006140', '#003E28', '#FFFFFF', '#FFFFFF'] },
    cocacola:   { light: ['#F40B14', '#C40008', '#FFFFFF', '#FFFFFF'], dark: ['#BE080F', '#7F0308', '#FFFFFF', '#FFFFFF'] },
    mcdonalds:  { light: ['#DF2F20', '#B31C10', '#FFFFFF', '#FFC72C'], dark: ['#B02115', '#76120A', '#FFFFFF', '#FFC72C'] },
    tencent:    { light: ['#0AC866', '#059B4D', '#FFFFFF', '#FFFFFF'], dark: ['#079A4E', '#046B35', '#FFFFFF', '#FFFFFF'] },
    alibaba:    { light: ['#FF740A', '#DC5700', '#FFFFFF', '#FFFFFF'], dark: ['#C95500', '#8D3900', '#FFFFFF', '#FFFFFF'] },
    bytedance:  { light: ['#1E2233', '#10121C', '#FFFFFF', '#FFFFFF'], dark: ['#1E2438', '#0F131F', '#FFFFFF', '#FFFFFF'] },
    moutai:     { light: ['#B82020', '#871212', '#FFFFFF', '#FFFFFF'], dark: ['#8F1818', '#5E0E0E', '#FFFFFF', '#FFFFFF'] },
    sgcc:       { light: ['#007A6E', '#00564D', '#FFFFFF', '#FFFFFF'], dark: ['#006359', '#003F39', '#FFFFFF', '#FFFFFF'] },
    sinopec:    { light: ['#D81430', '#A30A21', '#FFFFFF', '#FFFFFF'], dark: ['#A60F24', '#6E0716', '#FFFFFF', '#FFFFFF'] },
    cnpc:       { light: ['#EA580C', '#C2410C', '#FFFFFF', '#FFFFFF'], dark: ['#B44108', '#7C2B05', '#FFFFFF', '#FFFFFF'] },
    unitedhealth:{ light: ['#0B388C', '#06225C', '#FFFFFF', '#FFFFFF'], dark: ['#0E3378', '#071E4B', '#FFFFFF', '#FFFFFF'] },
    cscec:      { light: ['#0068C2', '#00498C', '#FFFFFF', '#FFFFFF'], dark: ['#00529A', '#003466', '#FFFFFF', '#FFFFFF'] },
    icbc:       { light: ['#C80B18', '#920610', '#FFFFFF', '#FFFFFF'], dark: ['#9A0812', '#65040A', '#FFFFFF', '#FFFFFF'] },
    pingan:     { light: ['#F05D0A', '#C44500', '#FFFFFF', '#FFFFFF'], dark: ['#BC4606', '#822E02', '#FFFFFF', '#FFFFFF'] },
    chinamobile:{ light: ['#0090E0', '#006AAB', '#FFFFFF', '#FFFFFF'], dark: ['#006FA8', '#004A73', '#FFFFFF', '#FFFFFF'] },
    xiaomi:     { light: ['#FF6F0A', '#DE5600', '#FFFFFF', '#FFFFFF'], dark: ['#C95406', '#8C3802', '#FFFFFF', '#FFFFFF'] },
    midea:      { light: ['#009DE6', '#0074AD', '#FFFFFF', '#FFFFFF'], dark: ['#0076AD', '#004F78', '#FFFFFF', '#FFFFFF'] },
    cosco:      { light: ['#0A4AA8', '#052F72', '#FFFFFF', '#FFFFFF'], dark: ['#0B3B84', '#062456', '#FFFFFF', '#FFFFFF'] },
    nextera:    { light: ['#0082BA', '#005B85', '#FFFFFF', '#FFFFFF'], dark: ['#00638E', '#00405E', '#FFFFFF', '#FFFFFF'] },
    iberdrola:  { light: ['#439643', '#2B6E2B', '#FFFFFF', '#FFFFFF'], dark: ['#307230', '#1D4D1D', '#FFFFFF', '#FFFFFF'] },
    ntt:        { light: ['#0074C9', '#00518F', '#FFFFFF', '#FFFFFF'], dark: ['#005A9C', '#003A68', '#FFFFFF', '#FFFFFF'] }
  };

  function adjustHex(hex, factor) {
    const clean = String(hex || '#1F2937').replace('#', '');
    if (clean.length !== 6) return hex || '#1F2937';
    const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
    const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
    const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
    return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
  }

  function getTilePalette(brand, mode) {
    const isDark = mode === 'dark';
    const preset = brand && TILE_PALETTES[brand.id];
    if (preset) {
      const p = isDark ? preset.dark : preset.light;
      return { gradStart: p[0], gradEnd: p[1], textColor: p[2], iconColor: p[3], accentGlow: p[4] || null };
    }
    const base = (brand && brand.brandColor) || '#1F2937';
    if (isDark) {
      return { gradStart: adjustHex(base, 0.80), gradEnd: adjustHex(base, 0.56), textColor: '#FFFFFF', iconColor: '#FFFFFF', accentGlow: null };
    }
    const fg = (brand && brand.textColor) || '#FFFFFF';
    return { gradStart: adjustHex(base, 1.06), gradEnd: adjustHex(base, 0.88), textColor: fg, iconColor: fg, accentGlow: null };
  }

  // Inline SVG definitions for DOM rendering (fill="currentColor", zero CORS)
  // Plus aspect ratio hint (`wide: true` for wordmarks so Treemap caps maxWidth <= tileWidth * 0.55)
  const SVG_REGISTRY = {
    walmart: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="currentColor"><rect x="28.5" y="4" width="7" height="17" rx="3.5"/><rect x="28.5" y="43" width="7" height="17" rx="3.5"/><rect x="28.5" y="4" width="7" height="17" rx="3.5" transform="rotate(60 32 32)"/><rect x="28.5" y="43" width="7" height="17" rx="3.5" transform="rotate(60 32 32)"/><rect x="28.5" y="4" width="7" height="17" rx="3.5" transform="rotate(120 32 32)"/><rect x="28.5" y="43" width="7" height="17" rx="3.5" transform="rotate(120 32 32)"/></g>'
    },
    amazon: {
      viewBox: '0 0 96 56', wide: true,
      svg: '<g fill="currentColor"><path d="M56 35.5c-11.2 8.2-27.6 12.6-41.7 12.6-19.7 0-37.5-7.3-50.9-19.4-1-.9-.1-2.2 1.1-1.5 14.5 8.5 32.5 13.6 51 13.6 12.5 0 26.3-2.6 38.9-8 1.9-.8 3.5 1.3 1.6 2.7z" transform="translate(32,0) scale(0.95)"/><path d="M84 31c-1.5-2-10-1-13.8-.5-1.2.2-1.4-.9-.3-1.6 6.7-4.8 17.8-3.4 19.1-1.8 1.3 1.6-.4 12.7-6.6 18-.9.8-1.9.4-1.4-.7 1.4-3.6 4.5-11.4 3-13.4z"/><path d="M49 27.5c0 2.7.1 4.9-1.2 7.3-1.1 2-2.9 3.2-4.8 3.2-2.7 0-4.2-2-4.2-5 0-5.9 5.3-7 10.2-7v1.5zm6.9 16.8c-.5.4-1.1.5-1.6.2-2.3-1.9-2.7-2.8-4-4.6-3.8 3.9-6.5 5-11.4 5-5.8 0-10.3-3.6-10.3-10.8 0-5.6 3-9.5 7.4-11.3 3.8-1.7 9-2 13-2.4v-.9c0-1.7.1-3.7-.9-5.1-.8-1.3-2.5-1.8-4-1.8-2.7 0-5.1 1.4-5.7 4.3-.1.6-.6 1.2-1.2 1.3l-6.7-.7c-.6-.1-1.2-.6-1-1.5 1.6-8.4 9.1-10.9 15.9-10.9 3.5 0 8 .9 10.7 3.6 3.5 3.3 3.2 7.6 3.2 12.4v11.2c0 3.4 1.4 4.8 2.7 6.6.5.7.6 1.5-.1 2l-6 5z" transform="translate(-8,-6) scale(0.72)"/></g>'
    },
    aramco: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="currentColor">' + [0,30,60,90,120,150,180,210,240,270,300,330].map((a) => {
        const rad = (a * Math.PI) / 180;
        return [8,14,20,26].map((r, ri) => `<circle cx="${(32 + Math.cos(rad) * r).toFixed(1)}" cy="${(32 + Math.sin(rad) * r).toFixed(1)}" r="${(2.6 - ri * 0.45).toFixed(2)}"/>`).join('');
      }).join('') + '<circle cx="32" cy="32" r="4.5"/></g>'
    },
    apple: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<path fill="currentColor" d="M47.8 34.4c-.1-6.5 5.3-9.6 5.5-9.8-3-4.4-7.7-5-9.3-5.1-4-.4-7.8 2.3-9.8 2.3-2 0-5.1-2.3-8.4-2.2-4.3.1-8.3 2.5-10.5 6.4-4.5 7.8-1.2 19.3 3.2 25.6 2.1 3.1 4.7 6.5 8 6.4 3.2-.1 4.5-2.1 8.4-2.1 3.9 0 5 2.1 8.4 2 3.5-.1 5.7-3.1 7.8-6.2 2.5-3.6 3.5-7.1 3.5-7.3-.1-.1-6.7-2.6-6.8-10zM41.3 15.2c1.8-2.2 3-5.2 2.7-8.2-2.6.1-5.8 1.7-7.6 3.9-1.6 1.9-3.1 5-2.7 7.9 2.9.2 5.8-1.5 7.6-3.6z"/>'
    },
    berkshire: {
      viewBox: '0 0 92 48', wide: true,
      svg: '<text x="2" y="39" fill="currentColor" font-family="Georgia, Times New Roman, serif" font-weight="700" font-size="44" letter-spacing="-1">BH</text>'
    },
    google: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<path fill="currentColor" d="M58 32.6c0-2-.2-3.9-.5-5.7H32v11.1h14.6c-.6 3.4-2.6 6.4-5.5 8.3v6.9h8.9c5.2-4.8 8-11.9 8-20.6zM32 59c7.3 0 13.4-2.4 17.9-6.6l-8.9-6.9c-2.4 1.6-5.5 2.6-9 2.6-6.9 0-12.8-4.7-14.9-11H8v7.1C12.5 53.1 21.5 59 32 59zM17.1 37.1c-.5-1.6-.8-3.3-.8-5.1s.3-3.5.8-5.1v-7.1H8C6.1 23.6 5 27.7 5 32s1.1 8.4 3 12.2l9.1-7.1zM32 15.9c4 0 7.5 1.4 10.3 4.1l7.7-7.7C45.4 7.9 39.3 5 32 5 21.5 5 12.5 10.9 8 19.8l9.1 7.1c2.1-6.3 8-11 14.9-11z"/>'
    },
    volkswagen: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<path fill="currentColor" d="M32 4C16.5 4 4 16.5 4 32s12.5 28 28 28 28-12.5 28-28S47.5 4 32 4zm0 4.5c13 0 23.5 10.5 23.5 23.5 0 4.6-1.3 8.9-3.6 12.5L40.4 21.8h-4.7L32 29.9l-3.7-8.1h-4.7L12.1 44.5C9.8 40.9 8.5 36.6 8.5 32 8.5 19 19 8.5 32 8.5zm-4.1 6.2h8.2L32 23.8l-4.1-9.1zM32 36.5l5.9 13.1c-1.9.6-3.9.9-5.9.9s-4-.3-5.9-.9L32 36.5zm-9.4 11.4L16 33.4l5.6-12.1 8.2 17.9-7.2 8.7zm18.8 0-7.2-8.7 8.2-17.9L48 33.4l-6.6 14.5z"/>'
    },
    exxonmobil: {
      viewBox: '0 0 132 44', wide: true,
      svg: '<text x="2" y="33" fill="currentColor" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="33" letter-spacing="-1">Exxon</text>'
    },
    toyota: {
      viewBox: '0 0 80 54', wide: true,
      svg: '<g fill="none" stroke="currentColor" stroke-width="4.2"><ellipse cx="40" cy="27" rx="34" ry="22"/><ellipse cx="40" cy="28" rx="9" ry="19"/><ellipse cx="40" cy="18" rx="22" ry="7.2"/></g>'
    },
    shell: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<path fill="currentColor" d="M32 6C17 6 6 17.2 6 31.4c0 9.1 5.1 16.5 13 20.6l2.4 6h21.2l2.4-6c7.9-4.1 13-11.5 13-20.6C58 17.2 47 6 32 6zm0 5.5c1.8 0 3.3 1.4 3.3 3.2L33.5 46h-3L28.7 14.7c0-1.8 1.5-3.2 3.3-3.2zm-10.5 2.4c1.6-.6 3.4.3 3.9 1.9l4.1 30.2h-2.8l-7.2-28.4c-.5-1.6.4-3.2 2-3.7zm21 0c1.6.5 2.5 2.1 2 3.7L37.3 46h-2.8l4.1-30.2c.5-1.6 2.3-2.5 3.9-1.9zm-29 6.7c1.3-1.1 3.2-.9 4.2.4l7.6 25h-2.7l-9.6-21.3c-.9-1.4-.7-3.1.5-4.1zm37 0c1.2 1 1.4 2.7.5 4.1L41.4 46h-2.7l7.6-25c1-1.3 2.9-1.5 4.2-.4z"/>'
    },
    costco: {
      viewBox: '0 0 144 42', wide: true,
      svg: '<text x="4" y="33" fill="currentColor" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-style="italic" font-size="33" letter-spacing="-1">COSTCO</text>'
    },
    microsoft: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="currentColor"><rect x="6" y="6" width="24" height="24"/><rect x="34" y="6" width="24" height="24"/><rect x="6" y="34" width="24" height="24"/><rect x="34" y="34" width="24" height="24"/></g>'
    },
    samsung: {
      viewBox: '0 0 156 38', wide: true,
      svg: '<text x="2" y="29" fill="currentColor" font-family="Arial Black, Helvetica, sans-serif" font-weight="900" font-size="27" letter-spacing="1.5">SAMSUNG</text>'
    },
    allianz: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="currentColor"><path d="M32 4C16.5 4 4 16.5 4 32s12.5 28 28 28 28-12.5 28-28S47.5 4 32 4zm0 5.5c12.4 0 22.5 10.1 22.5 22.5S44.4 54.5 32 54.5 9.5 44.4 9.5 32 19.6 9.5 32 9.5z"/><rect x="19" y="22" width="6.2" height="24" rx="1.5"/><rect x="28.9" y="16" width="6.2" height="30" rx="1.5"/><rect x="38.8" y="22" width="6.2" height="24" rx="1.5"/></g>'
    },
    jpmorgan: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="currentColor"><polygon points="22,6 44,6 44,18 28,18"/><polygon points="58,22 58,44 46,44 46,28"/><polygon points="42,58 20,58 20,46 36,46"/><polygon points="6,42 6,20 18,20 18,36"/></g>'
    },
    nvidia: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<path fill="currentColor" d="M26 17c9.5-.7 18.8 4.4 24 13-5.2 9.4-14.8 14.3-24 12.6V37c5.7.9 11.4-1.7 14.7-7-3.4-4.7-9-7.1-14.7-6.3V17zm0-9c14.6-1 28.6 6.8 36 22-7.6 15.8-22 23.6-36 21.8V45c10.5 1.4 21-4.1 26.8-15C47.2 19.5 36.7 13.9 26 15V8zM4 30c4.8-9.2 12.4-15.6 22-17.8v6.9C19.6 21.1 14.2 25.3 10.8 30c3.5 5 9 8.9 15.2 10.2v6.6C16.2 45 8.7 39.2 4 30z"/>'
    },
    meta: {
      viewBox: '0 0 80 52', wide: true,
      svg: '<path fill="none" stroke="currentColor" stroke-width="6.5" stroke-linecap="round" d="M20 39c-7.5 0-12-6.5-12-13.5C8 17 14.5 11 21 11c7.5 0 13.5 8 19 16.5C45.5 36 51.5 41 59 41c7.5 0 13-6 13-14.5S66 11 59 11c-7.2 0-13 6.2-19 15.2C34 35.2 27.5 39 20 39z"/>'
    },
    tsmc: {
      viewBox: '0 0 76 52', wide: true,
      svg: '<g fill="currentColor"><ellipse cx="38" cy="26" rx="33" ry="21" fill="none" stroke="currentColor" stroke-width="3.5"/><text x="38" y="33" text-anchor="middle" font-family="Arial Black, sans-serif" font-weight="900" font-size="20">tsmc</text></g>'
    },
    huawei: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="currentColor">' + [-52,-36,-20,-7,7,20,36,52].map((a) => `<ellipse cx="32" cy="24" rx="4.2" ry="15" transform="rotate(${a} 32 46)"/>`).join('') + '</g>'
    },
    tesla: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<path fill="currentColor" d="M8 15c15-5.5 33-5.5 48 0l-2.6 5.2c-6.5-2.2-13.6-3.2-21.4-3.2s-14.9 1-21.4 3.2L8 15zm5 8.5c6-2 12.2-2.9 19-2.9s13 .9 19 2.9l-2.2 4.3c-4.8-1.4-9.8-2-13-2L32 58l-3.8-32.2c-3.2 0-8.2.6-13 2L13 23.5z"/>'
    },
    byd: {
      viewBox: '0 0 100 40', wide: true,
      svg: '<text x="4" y="32" fill="currentColor" font-family="Arial Black, sans-serif" font-weight="900" font-size="34" letter-spacing="4">BYD</text>'
    },
    mercedes: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="none" stroke="currentColor" stroke-width="3.6"><circle cx="32" cy="32" r="26"/><path fill="currentColor" stroke="none" d="M32 7l4.2 21.8L54 44.5 32 35.6 10 44.5l17.8-15.7z"/></g>'
    },
    bmw: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="currentColor"><path d="M32 4a28 28 0 1 0 0 56 28 28 0 0 0 0-56zm0 6a22 22 0 1 1 0 44 22 22 0 0 1 0-44z"/><path d="M32 14v18H14a18 18 0 0 1 18-18zm0 18h18a18 18 0 0 1-18 18V32z"/></g>'
    },
    nike: {
      viewBox: '0 0 88 40', wide: true,
      svg: '<path fill="currentColor" d="M22.5 34.8c-6.8 2.8-14.2 2.4-17.2-2.2-2.6-4.1-.4-11.2 6.8-18.8-2.4 5.5-2.9 10.6.4 13.1 3.1 2.4 9.2 1.8 17.5-.7L84 9.5 22.5 34.8z"/>'
    },
    adidas: {
      viewBox: '0 0 76 52', wide: true,
      svg: '<g fill="currentColor"><polygon points="6,46 18,46 12,34 1,40"/><polygon points="24,46 37,46 25,22 14,28"/><polygon points="43,46 57,46 39,10 28,16"/></g>'
    },
    starbucks: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="currentColor"><path d="M32 4a28 28 0 1 0 0 56 28 28 0 0 0 0-56zm0 6a22 22 0 1 1 0 44 22 22 0 0 1 0-44z"/><polygon points="32,14 35,23 44,23 36.8,28.5 39.5,37.5 32,32 24.5,37.5 27.2,28.5 20,23 29,23"/><rect x="20" y="42" width="24" height="4" rx="2"/></g>'
    },
    mcdonalds: {
      viewBox: '0 0 72 56', wide: false,
      svg: '<path fill="none" stroke="currentColor" stroke-width="7.5" stroke-linecap="round" d="M10 50C10 18 22 8 28 8s8 12 8 34c0-22 2-34 8-34s18 10 18 42"/>'
    },
    cocacola: {
      viewBox: '0 0 140 44', wide: true,
      svg: '<text x="2" y="34" fill="currentColor" font-family="Georgia, Brush Script MT, serif" font-style="italic" font-weight="700" font-size="33">Coca-Cola</text>'
    },
    hermes: {
      viewBox: '0 0 128 42', wide: true,
      svg: '<text x="2" y="32" fill="currentColor" font-family="Georgia, Times New Roman, serif" font-weight="700" font-size="28" letter-spacing="3">HERMÈS</text>'
    },
    lvmh: {
      viewBox: '0 0 124 42', wide: true,
      svg: '<text x="2" y="33" fill="currentColor" font-family="Georgia, Times New Roman, serif" font-weight="700" font-size="33" letter-spacing="3">LVMH</text>'
    },
    chanel: {
      viewBox: '0 0 72 52', wide: false,
      svg: '<g fill="none" stroke="currentColor" stroke-width="6.5"><path d="M38 14a15 15 0 1 0 0 24"/><path d="M34 14a15 15 0 1 1 0 24"/></g>'
    },
    rolex: {
      viewBox: '0 0 64 56', wide: false,
      svg: '<path fill="currentColor" d="M10 22l8 22h28l8-22-11 10-5-16-6 14-6-14-5 16-11-10zm6 26h32v4H16v-4z"/><circle cx="10" cy="18" r="3" fill="currentColor"/><circle cx="21" cy="13" r="3" fill="currentColor"/><circle cx="32" cy="10" r="3.2" fill="currentColor"/><circle cx="43" cy="13" r="3" fill="currentColor"/><circle cx="54" cy="18" r="3" fill="currentColor"/>'
    },
    visa: {
      viewBox: '0 0 110 40', wide: true,
      svg: '<text x="2" y="33" fill="currentColor" font-family="Arial Black, sans-serif" font-style="italic" font-weight="900" font-size="34" letter-spacing="1">VISA</text>'
    },
    mastercard: {
      viewBox: '0 0 80 50', wide: true,
      svg: '<g fill="currentColor"><circle cx="28" cy="25" r="19" fill-opacity="0.92"/><circle cx="52" cy="25" r="19" fill-opacity="0.62"/></g>'
    },
    spotify: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="32" cy="32" r="26" stroke-width="4"/><path d="M18 25c10-3 20-2 29 3" stroke-width="4.5"/><path d="M20 34c8-2.2 16-1.4 24 2.5" stroke-width="4"/><path d="M22 43c6.5-1.5 13-1 19 2" stroke-width="3.5"/></g>'
    },
    netflix: {
      viewBox: '0 0 48 64', wide: false,
      svg: '<g fill="currentColor"><rect x="8" y="6" width="10" height="52"/><rect x="30" y="6" width="10" height="52"/><polygon points="8,6 18,6 40,58 30,58"/></g>'
    },
    tencent: {
      viewBox: '0 0 138 40', wide: true,
      svg: '<text x="2" y="30" fill="currentColor" font-family="Arial Black, sans-serif" font-style="italic" font-weight="900" font-size="27">Tencent</text>'
    },
    alibaba: {
      viewBox: '0 0 132 40', wide: true,
      svg: '<text x="2" y="31" fill="currentColor" font-family="Arial Black, sans-serif" font-weight="900" font-size="28">Alibaba</text>'
    },
    bytedance: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="currentColor"><rect x="10" y="16" width="7.5" height="32" rx="2"/><rect x="22" y="24" width="7.5" height="22" rx="2"/><rect x="34" y="12" width="7.5" height="28" rx="2"/><rect x="46" y="18" width="7.5" height="32" rx="2"/></g>'
    },
    sony: {
      viewBox: '0 0 120 40', wide: true,
      svg: '<text x="2" y="31" fill="currentColor" font-family="Georgia, Times New Roman, serif" font-weight="700" font-size="32" letter-spacing="4">SONY</text>'
    },
    asml: {
      viewBox: '0 0 120 40', wide: true,
      svg: '<text x="2" y="32" fill="currentColor" font-family="Arial Black, sans-serif" font-weight="900" font-size="32" letter-spacing="2">ASML</text>'
    },
    catl: {
      viewBox: '0 0 116 40', wide: true,
      svg: '<text x="2" y="32" fill="currentColor" font-family="Arial Black, sans-serif" font-weight="900" font-size="32" letter-spacing="2">CATL</text>'
    },
    moutai: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="none" stroke="currentColor" stroke-width="4.2"><circle cx="32" cy="32" r="24"/><path d="M16 32c5-12 13-12 16 0s11 12 16 0" stroke-linecap="round"/><circle cx="32" cy="32" r="4" fill="currentColor"/></g>'
    },
    sgcc: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="none" stroke="currentColor" stroke-width="3.6"><circle cx="32" cy="32" r="25"/><ellipse cx="32" cy="32" rx="12" ry="25"/><line x1="7" y1="32" x2="57" y2="32"/><line x1="12" y1="20" x2="52" y2="20"/><line x1="12" y1="44" x2="52" y2="44"/></g>'
    },
    sinopec: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="currentColor"><path d="M32 6a26 26 0 1 0 0 52 26 26 0 0 0 0-52zm0 6a20 20 0 1 1 0 40 20 20 0 0 1 0-40z"/><circle cx="32" cy="24" r="9"/><rect x="14" y="37" width="36" height="5.5" rx="2"/></g>'
    },
    cnpc: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="currentColor">' + [0,36,72,108,144,180,216,252,288,324].map((a) => `<ellipse cx="32" cy="14" rx="4.6" ry="10" transform="rotate(${a} 32 32)"/>`).join('') + '<circle cx="32" cy="32" r="9"/></g>'
    },
    unitedhealth: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="currentColor"><path d="M14 10h9v26c0 6.5 3.8 10.5 9 10.5s9-4 9-10.5V10h9v26c0 12-7.5 19.5-18 19.5S14 48 14 36V10z"/><rect x="27" y="10" width="10" height="22" rx="3"/></g>'
    },
    cscec: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="none" stroke="currentColor" stroke-width="5.2"><rect x="10" y="10" width="44" height="44" rx="4"/><line x1="32" y1="10" x2="32" y2="54"/><line x1="10" y1="32" x2="54" y2="32"/><rect x="23" y="23" width="18" height="18" fill="currentColor" stroke="none"/></g>'
    },
    icbc: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="currentColor"><path d="M32 5a27 27 0 1 0 0 54 27 27 0 0 0 0-54zm0 6.5a20.5 20.5 0 1 1 0 41 20.5 20.5 0 0 1 0-41z"/><rect x="19" y="21" width="26" height="5.5"/><rect x="19" y="37.5" width="26" height="5.5"/><rect x="29" y="24" width="6" height="16"/></g>'
    },
    pingan: {
      viewBox: '0 0 120 40', wide: true,
      svg: '<text x="2" y="31" fill="currentColor" font-family="Arial Black, sans-serif" font-weight="900" font-size="27">PINGAN</text>'
    },
    chinamobile: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"><circle cx="32" cy="32" r="24"/><path d="M16 28c6-7 12-7 16 0s10 7 16 0"/><path d="M16 38c6-7 12-7 16 0s10 7 16 0"/></g>'
    },
    xiaomi: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="currentColor"><path d="M10 16h24c6 0 10 4 10 10v22h-8V27c0-2.5-1.5-4-4-4H18v25h-8V16z"/><rect x="22" y="28" width="8" height="20"/><rect x="48" y="16" width="8" height="32"/></g>'
    },
    midea: {
      viewBox: '0 0 112 40', wide: true,
      svg: '<text x="2" y="32" fill="currentColor" font-family="Arial, sans-serif" font-style="italic" font-weight="800" font-size="33">Midea</text>'
    },
    cosco: {
      viewBox: '0 0 116 40', wide: true,
      svg: '<text x="2" y="32" fill="currentColor" font-family="Arial Black, sans-serif" font-weight="900" font-size="31">COSCO</text>'
    },
    nextera: {
      viewBox: '0 0 126 40', wide: true,
      svg: '<text x="2" y="31" fill="currentColor" font-family="Arial Black, sans-serif" font-weight="800" font-size="27">NextEra</text>'
    },
    iberdrola: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<g fill="currentColor"><path d="M32 8c10 10 14 22 6 34-6 8-16 8-20 0-4-10 2-24 14-34z"/><path d="M48 16c6 8 6 20-2 28-4 4-9 4-12 1 6-8 10-18 14-29z" fill-opacity="0.72"/></g>'
    },
    ntt: {
      viewBox: '0 0 64 64', wide: false,
      svg: '<path fill="none" stroke="currentColor" stroke-width="4.5" d="M12 34c0-13 9-22 20-22s20 9 20 20c0 10-7 18-17 18-8 0-14-6-14-13 0-6 5-11 11-11 5 0 9 4 9 8"/>'
    }
  };

  function getSvgMarkup(brandId, sizePx, maxW) {
    const rec = SVG_REGISTRY[brandId];
    if (!rec) return null;
    const vb = rec.viewBox.split(' ').map(Number);
    const ratio = (vb[2] || 64) / (vb[3] || 64);
    let h = sizePx || 32;
    let w = h * ratio;
    if (maxW && w > maxW) {
      w = maxW;
      h = w / ratio;
    }
    return `<svg viewBox="${rec.viewBox}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" style="display:block;overflow:visible;" aria-hidden="true">${rec.svg}</svg>`;
  }

  // Synchronous high-precision Canvas vector renderer (zero CORS, zero async flicker, 60fps ready!)
  function drawBrandVectorOnCanvas(ctx, brand, x, y, targetH, maxW, color, opts) {
    const o = opts || {};
    const id = brand && brand.id;
    const isWatermark = Boolean(o.watermark);
    const col = color || '#FFFFFF';
    ctx.save();
    ctx.fillStyle = col;
    ctx.strokeStyle = col;

    // Normalize width/height to targetH and clamp to maxW
    const rec = SVG_REGISTRY[id];
    const vb = rec ? rec.viewBox.split(' ').map(Number) : [0, 0, 64, 64];
    const ratio = (vb[2] || 64) / (vb[3] || 64);
    let h = targetH;
    let w = h * ratio;
    if (maxW && w > maxW) {
      w = maxW;
      h = w / ratio;
    }

    const sx = w / (vb[2] || 64);
    const sy = h / (vb[3] || 64);
    ctx.translate(x, y);

    if (id === 'walmart') {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      const rLen = h * 0.27;
      const rWid = h * 0.11;
      const rOff = h * 0.16;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(-rWid / 2, -(rOff + rLen), rWid, rLen, rWid / 2) : ctx.rect(-rWid / 2, -(rOff + rLen), rWid, rLen);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      ctx.restore();
      return { w, h };
    }

    if (id === 'amazon') {
      if (o.withLetterA || isWatermark) {
        ctx.font = `900 ${Math.round(h * 0.72)}px "Arial", "Inter", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('a', w * 0.48, h * 0.68);
        ctx.textAlign = 'left';
      }
      // Smile arc
      ctx.lineWidth = Math.max(2.2, h * 0.085);
      ctx.lineCap = 'round';
      ctx.beginPath();
      const smileY = (o.withLetterA || isWatermark) ? h * 0.74 : h * 0.42;
      ctx.moveTo(w * 0.08, smileY);
      ctx.quadraticCurveTo(w * 0.48, smileY + h * 0.30, w * 0.86, smileY - h * 0.02);
      ctx.stroke();
      // Arrowhead tip
      ctx.beginPath();
      ctx.moveTo(w * 0.79, smileY - h * 0.09);
      ctx.lineTo(w * 0.90, smileY - h * 0.04);
      ctx.lineTo(w * 0.85, smileY + h * 0.12);
      ctx.stroke();
      ctx.restore();
      return { w, h };
    }

    if (id === 'aramco') {
      const cx = w / 2, cy = h / 2;
      const rays = 14;
      for (let i = 0; i < rays; i++) {
        const ang = (i / rays) * Math.PI * 2 - 0.3;
        for (let ri = 0; ri < 5; ri++) {
          const dist = h * (0.11 + ri * 0.095);
          const dr = Math.max(0.9, h * (0.042 - ri * 0.0065));
          ctx.beginPath();
          ctx.arc(cx + Math.cos(ang + ri * 0.05) * dist, cy + Math.sin(ang + ri * 0.05) * dist, dr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.beginPath();
      ctx.arc(cx, cy, h * 0.075, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return { w, h };
    }

    if (id === 'apple' && typeof Path2D !== 'undefined') {
      ctx.scale(sx, sy);
      const p = new Path2D('M47.8 34.4c-.1-6.5 5.3-9.6 5.5-9.8-3-4.4-7.7-5-9.3-5.1-4-.4-7.8 2.3-9.8 2.3-2 0-5.1-2.3-8.4-2.2-4.3.1-8.3 2.5-10.5 6.4-4.5 7.8-1.2 19.3 3.2 25.6 2.1 3.1 4.7 6.5 8 6.4 3.2-.1 4.5-2.1 8.4-2.1 3.9 0 5 2.1 8.4 2 3.5-.1 5.7-3.1 7.8-6.2 2.5-3.6 3.5-7.1 3.5-7.3-.1-.1-6.7-2.6-6.8-10zM41.3 15.2c1.8-2.2 3-5.2 2.7-8.2-2.6.1-5.8 1.7-7.6 3.9-1.6 1.9-3.1 5-2.7 7.9 2.9.2 5.8-1.5 7.6-3.6z');
      ctx.fill(p);
      ctx.restore();
      return { w, h };
    }

    if (id === 'berkshire') {
      ctx.font = `700 ${Math.round(h * 0.92)}px "Georgia", "Times New Roman", serif`;
      ctx.textBaseline = 'top';
      ctx.fillText('BH', 0, 0);
      ctx.textBaseline = 'alphabetic';
      ctx.restore();
      return { w, h };
    }

    if (id === 'google') {
      const cx = w / 2, cy = h / 2, rad = h * 0.38;
      ctx.lineWidth = Math.max(3, h * 0.18);
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.arc(cx, cy, rad, -Math.PI * 0.22, Math.PI * 1.95, true);
      ctx.stroke();
      ctx.fillRect(cx, cy - ctx.lineWidth * 0.5, rad + ctx.lineWidth * 0.45, ctx.lineWidth);
      ctx.restore();
      return { w, h };
    }

    if (id === 'volkswagen') {
      const cx = w / 2, cy = h / 2, rad = h * 0.45;
      ctx.lineWidth = Math.max(2, h * 0.075);
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
      // Upper V
      ctx.beginPath();
      ctx.moveTo(cx - rad * 0.34, cy - rad * 0.85);
      ctx.lineTo(cx, cy - rad * 0.06);
      ctx.lineTo(cx + rad * 0.34, cy - rad * 0.85);
      ctx.stroke();
      // Lower W
      ctx.beginPath();
      ctx.moveTo(cx - rad * 0.72, cy - rad * 0.45);
      ctx.lineTo(cx - rad * 0.30, cy + rad * 0.72);
      ctx.lineTo(cx, cy + rad * 0.05);
      ctx.lineTo(cx + rad * 0.30, cy + rad * 0.72);
      ctx.lineTo(cx + rad * 0.72, cy - rad * 0.45);
      ctx.stroke();
      ctx.restore();
      return { w, h };
    }

    if (id === 'exxonmobil') {
      ctx.font = `900 ${Math.round(h * 0.84)}px "Arial", "Helvetica", sans-serif`;
      ctx.textBaseline = 'top';
      ctx.fillText(isWatermark ? 'Exxon' : 'Exxon', 0, h * 0.06);
      ctx.textBaseline = 'alphabetic';
      ctx.restore();
      return { w, h };
    }

    if (id === 'toyota') {
      const cx = w / 2, cy = h / 2;
      ctx.lineWidth = Math.max(2, h * 0.075);
      ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.44, h * 0.41, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.03, w * 0.115, h * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, cy - h * 0.16, w * 0.28, h * 0.13, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      return { w, h };
    }

    if (id === 'shell') {
      const cx = w / 2, cy = h * 0.86;
      const rad = h * 0.74;
      ctx.lineWidth = Math.max(1.8, h * 0.06);
      ctx.beginPath();
      ctx.arc(cx, h * 0.50, h * 0.42, Math.PI * 0.92, Math.PI * 2.08);
      ctx.lineTo(cx + w * 0.20, h * 0.92);
      ctx.lineTo(cx - w * 0.20, h * 0.92);
      ctx.closePath();
      if (!isWatermark && o.shellFill) {
        ctx.fillStyle = o.shellFill;
        ctx.fill();
      }
      ctx.strokeStyle = col;
      ctx.stroke();
      for (let i = -3; i <= 3; i++) {
        const ang = -Math.PI / 2 + i * 0.27;
        ctx.beginPath();
        ctx.moveTo(cx + i * w * 0.035, cy);
        ctx.lineTo(cx + Math.cos(ang) * rad * 0.56, h * 0.50 + Math.sin(ang) * h * 0.41);
        ctx.stroke();
      }
      ctx.restore();
      return { w, h };
    }

    if (id === 'costco') {
      ctx.font = `italic 900 ${Math.round(h * 0.84)}px "Arial Black", "Impact", sans-serif`;
      ctx.textBaseline = 'top';
      ctx.fillText('COSTCO', 0, 0);
      if (isWatermark) {
        ctx.font = `800 ${Math.round(h * 0.30)}px "Arial", sans-serif`;
        ctx.fillText('WHOLESALE', w * 0.12, h * 0.88);
      }
      ctx.textBaseline = 'alphabetic';
      ctx.restore();
      return { w, h };
    }

    if (id === 'microsoft') {
      const gap = Math.max(2, h * 0.075);
      const sq = (h - gap) / 2;
      ctx.fillRect(0, 0, sq, sq);
      ctx.fillRect(sq + gap, 0, sq, sq);
      ctx.fillRect(0, sq + gap, sq, sq);
      ctx.fillRect(sq + gap, sq + gap, sq, sq);
      ctx.restore();
      return { w: h, h };
    }

    if (id === 'samsung') {
      ctx.font = `900 ${Math.round(h * 0.82)}px "Arial Black", "Helvetica", sans-serif`;
      ctx.textBaseline = 'top';
      ctx.fillText('SAMSUNG', 0, h * 0.06);
      ctx.textBaseline = 'alphabetic';
      ctx.restore();
      return { w, h };
    }

    if (id === 'allianz') {
      const cx = w / 2, cy = h / 2, rad = h * 0.44;
      ctx.lineWidth = Math.max(2.2, h * 0.085);
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      const bw = h * 0.105;
      ctx.fillRect(cx - bw * 1.9, cy - h * 0.14, bw, h * 0.38);
      ctx.fillRect(cx - bw * 0.5, cy - h * 0.24, bw, h * 0.48);
      ctx.fillRect(cx + bw * 0.9, cy - h * 0.14, bw, h * 0.38);
      ctx.restore();
      return { w, h };
    }

    if (id === 'jpmorgan') {
      ctx.scale(sx, sy);
      const polys = [
        [[22,6],[44,6],[44,18],[28,18]],
        [[58,22],[58,44],[46,44],[46,28]],
        [[42,58],[20,58],[20,46],[36,46]],
        [[6,42],[6,20],[18,20],[18,36]]
      ];
      polys.forEach((pts) => {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
      return { w, h };
    }

    if (id === 'nike' && typeof Path2D !== 'undefined') {
      ctx.scale(sx, sy);
      ctx.fill(new Path2D('M22.5 34.8c-6.8 2.8-14.2 2.4-17.2-2.2-2.6-4.1-.4-11.2 6.8-18.8-2.4 5.5-2.9 10.6.4 13.1 3.1 2.4 9.2 1.8 17.5-.7L84 9.5 22.5 34.8z'));
      ctx.restore();
      return { w, h };
    }

    if (id === 'tesla' && typeof Path2D !== 'undefined') {
      ctx.scale(sx, sy);
      ctx.fill(new Path2D('M8 15c15-5.5 33-5.5 48 0l-2.6 5.2c-6.5-2.2-13.6-3.2-21.4-3.2s-14.9 1-21.4 3.2L8 15zm5 8.5c6-2 12.2-2.9 19-2.9s13 .9 19 2.9l-2.2 4.3c-4.8-1.4-9.8-2-13-2L32 58l-3.8-32.2c-3.2 0-8.2.6-13 2L13 23.5z'));
      ctx.restore();
      return { w, h };
    }

    if (id === 'nvidia' && typeof Path2D !== 'undefined') {
      ctx.scale(sx, sy);
      ctx.fill(new Path2D('M26 17c9.5-.7 18.8 4.4 24 13-5.2 9.4-14.8 14.3-24 12.6V37c5.7.9 11.4-1.7 14.7-7-3.4-4.7-9-7.1-14.7-6.3V17zm0-9c14.6-1 28.6 6.8 36 22-7.6 15.8-22 23.6-36 21.8V45c10.5 1.4 21-4.1 26.8-15C47.2 19.5 36.7 13.9 26 15V8zM4 30c4.8-9.2 12.4-15.6 22-17.8v6.9C19.6 21.1 14.2 25.3 10.8 30c3.5 5 9 8.9 15.2 10.2v6.6C16.2 45 8.7 39.2 4 30z'));
      ctx.restore();
      return { w, h };
    }

    if (id === 'sgcc') {
      const cx = w / 2, cy = h / 2, rad = h * 0.44;
      ctx.lineWidth = Math.max(2, h * 0.068);
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, cy, rad * 0.48, rad, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - rad, cy); ctx.lineTo(cx + rad, cy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - rad * 0.85, cy - rad * 0.48); ctx.lineTo(cx + rad * 0.85, cy - rad * 0.48); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - rad * 0.85, cy + rad * 0.48); ctx.lineTo(cx + rad * 0.85, cy + rad * 0.48); ctx.stroke();
      ctx.restore();
      return { w, h };
    }

    if (id === 'sinopec') {
      const cx = w / 2, cy = h / 2, rad = h * 0.44;
      ctx.lineWidth = Math.max(2.2, h * 0.085);
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy - h * 0.10, h * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(cx - rad * 0.68, cy + h * 0.12, rad * 1.36, h * 0.10);
      ctx.restore();
      return { w, h };
    }

    if (id === 'cnpc') {
      const cx = w / 2, cy = h / 2;
      for (let i = 0; i < 10; i++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((i * Math.PI * 2) / 10);
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.28, h * 0.075, h * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(cx, cy, h * 0.14, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return { w, h };
    }

    if (id === 'unitedhealth') {
      ctx.lineWidth = Math.max(2.4, h * 0.12);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(w * 0.24, h * 0.16);
      ctx.lineTo(w * 0.24, h * 0.56);
      ctx.arc(w * 0.50, h * 0.56, w * 0.26, Math.PI, 0, true);
      ctx.lineTo(w * 0.76, h * 0.16);
      ctx.stroke();
      ctx.fillRect(w * 0.43, h * 0.16, w * 0.14, h * 0.36);
      ctx.restore();
      return { w, h };
    }

    if (id === 'cscec') {
      const pad = h * 0.14, side = h - pad * 2;
      ctx.lineWidth = Math.max(2.2, h * 0.08);
      ctx.strokeRect(pad, pad, side, side);
      ctx.beginPath();
      ctx.moveTo(w / 2, pad); ctx.lineTo(w / 2, h - pad);
      ctx.moveTo(pad, h / 2); ctx.lineTo(w - pad, h / 2);
      ctx.stroke();
      ctx.fillRect(w * 0.36, h * 0.36, w * 0.28, h * 0.28);
      ctx.restore();
      return { w, h };
    }

    if (id === 'icbc') {
      const cx = w / 2, cy = h / 2, rad = h * 0.44;
      ctx.lineWidth = Math.max(2.2, h * 0.09);
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.fillRect(cx - rad * 0.48, cy - rad * 0.36, rad * 0.96, h * 0.09);
      ctx.fillRect(cx - rad * 0.48, cy + rad * 0.22, rad * 0.96, h * 0.09);
      ctx.fillRect(cx - h * 0.05, cy - rad * 0.28, h * 0.10, rad * 0.54);
      ctx.restore();
      return { w, h };
    }

    if (id === 'xiaomi') {
      ctx.scale(sx, sy);
      ctx.fillRect(10, 16, 8, 32);
      ctx.fillRect(10, 16, 26, 7);
      ctx.fillRect(36, 22, 8, 26);
      ctx.fillRect(22, 28, 8, 20);
      ctx.fillRect(48, 16, 8, 32);
      ctx.restore();
      return { w, h };
    }

    // Crisp typographic wordmark for remaining registered/general brands (no ugly box!)
    const wordMap = {
      byd: 'BYD', hermes: 'HERMÈS', lvmh: 'LVMH', visa: 'VISA', sony: 'SONY', asml: 'ASML',
      catl: 'CATL', tencent: 'Tencent', alibaba: 'Alibaba', cocacola: 'Coca-Cola', tsmc: 'tsmc',
      chanel: 'CC', rolex: 'ROLEX', meta: 'Meta', huawei: 'HUAWEI', disney: 'Disney', lego: 'LEGO',
      pingan: 'PINGAN', midea: 'Midea', cosco: 'COSCO', nextera: 'NextEra', chinamobile: 'CMCC', ntt: 'NTT', iberdrola: 'Iberdrola'
    };
    const label = wordMap[id] || String((brand && brand.en) || '').replace(/\(.*?\)/g, '').trim().split(/\s+/)[0] || 'B';
    const isSerif = ['hermes', 'lvmh', 'sony', 'rolex', 'cocacola'].includes(id);
    ctx.font = `${isSerif ? '700' : '900'} ${Math.round(h * 0.72)}px ${isSerif ? '"Georgia", serif' : '"Inter", "Arial Black", sans-serif'}`;
    ctx.textBaseline = 'top';
    let drawLabel = label;
    if (maxW) {
      while (drawLabel.length > 2 && ctx.measureText(drawLabel).width > maxW) drawLabel = drawLabel.slice(0, -1);
    }
    ctx.fillText(drawLabel, 0, h * 0.1);
    ctx.textBaseline = 'alphabetic';
    const actualW = ctx.measureText(drawLabel).width;
    ctx.restore();
    return { w: Math.min(maxW || actualW, actualW), h };
  }

  window.FinHubBrandSvgRegistry = {
    TILE_PALETTES,
    SVG_REGISTRY,
    hasInlineMark(brandId) {
      return Boolean(SVG_REGISTRY[brandId]);
    },
    getTilePalette,
    getSvgMarkup,
    drawBrandVectorOnCanvas
  };
})();
