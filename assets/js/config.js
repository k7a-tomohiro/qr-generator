/*
 * Config — named colors, color palettes and default settings.
 * Design presets are in presets.js.
 */
(function(){
'use strict';
const QRG = window.QRG = window.QRG || {};

/* Named colors used by DEFAULTS and the presets */
const COLORS = {
  INK:    '#1f2430',
  BLUE:   '#1d4ed8',
  PINK:   '#be185d',
  GREEN:  '#047857',
  ORANGE: '#c2410c',
  PURPLE: '#6d28d9',
  NAVY:   '#1e3a8a',
  TEAL:   '#0e7490',
};
const C = COLORS;

/* Palettes for the "Palette (random)" fill. Each has exactly 4 colors (pal0–pal3). */
const PALETTES = {
  vivid:  ['#1d4ed8', '#be185d', '#047857', '#c2410c'],
  pastel: ['#93c5fd', '#f9a8d4', '#6ee7b7', '#fcd34d'],   // for dark backgrounds
  mono:   ['#111111', '#3a3a3a', '#555555', '#262626'],
};
const pal = key => ({pal0: PALETTES[key][0], pal1: PALETTES[key][1], pal2: PALETTES[key][2], pal3: PALETTES[key][3]});

/* Every setting and its initial value. The settings file (export / import) uses the same keys. */
const DEFAULTS = {
  // Content
  text: 'https://example.com/',
  ecc: 'H',                     // error correction: L / M / Q / H
  // Dots
  moduleShape: 'square',        // square / rounded / dot / tile / diamond / hline / vline / blob
  roundness: 0.5,
  dotScale: 0.86,
  blobNeck: 0.7,
  blobWobble: 0.6,
  // Finder patterns
  eyeOuter: 'square',           // square / rounded / circle / leaf
  eyeInner: 'square',           // square / rounded / circle / leaf / diamond
  eyeFollow: false,             // true = same fill as the dots
  eyeOuterColor: C.INK,
  eyeInnerColor: C.INK,
  // Color
  colorMode: 'solid',           // solid / gradient / palette
  fg: C.INK,
  g1: C.BLUE,
  g2: C.PINK,
  gradType: 'linear',           // linear / radial
  gradAngle: 135,
  ...pal('vivid'),
  seed: 1,                      // palette shuffle
  bg: '#ffffff',
  transparent: false,
  bgRadius: 0,
  margin: 4,                    // quiet zone, in modules
  // Logo
  logo: 'none',                 // custom (uploaded image) / none
  showZone: false,
  logoSize: 0.18,               // longer side of the logo, as a share of the code width
  plate: 'rounded',             // none / square / rounded / circle
  plateFill: 'none',            // none / bg / custom
  plateColor: '#ffffff',
  logoPad: 1,
  excavate: true,               // remove dots behind the logo
  // Frame (only when the user picks one; presets never set these)
  frame: 'none',                // none, or a style in render/frame.js STYLES
  frameText: '',                // empty = the translated "Scan me" (frame.defaultText)
  frameColor: '#111827',
  frameTextColor: '#ffffff',
  frameIcon: true,              // small scan icon next to the text (some styles never show it)
  frameFont: 'sans',            // a key of render/frame.js FONTS
  // Export
  exportSize: 1024,
  exportFormat: 'png',          // png / jpeg / webp / svg
  filename: 'qr-code',
};

/* Settings that presets leave untouched ("Reset" keeps only the content) */
const KEEP_KEYS = ['text', 'ecc', 'exportSize', 'exportFormat', 'filename', 'seed', 'showZone', 'logo',
  'frame', 'frameText', 'frameColor', 'frameTextColor', 'frameIcon', 'frameFont'];

QRG.config = {
  id: 'generic-qr',        // localStorage prefix and settings-file signature
  overlayColor: '#db2777', // preview-only guides
  COLORS, PALETTES, DEFAULTS, KEEP_KEYS, pal,
  PRESETS: [],             // filled by presets.js
};
})();
