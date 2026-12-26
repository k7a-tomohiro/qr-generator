/*
 * Presets — the design presets shown under "Design presets".
 * How to add one: docs/adding-a-preset.md
 *
 * name : i18n key ("preset.*" in locales/*.js)
 * s    : settings that differ from DEFAULTS (config.js). Applying a preset first resets the style
 *        settings to DEFAULTS, then applies s.
 * Keep a dot / background contrast of 3:1 or more (the app warns below that).
 */
(function(){
'use strict';
const QRG = window.QRG = window.QRG || {};
const {COLORS: C, pal} = QRG.config;

QRG.config.PRESETS = [
  {name: 'preset.standard', s: {
    moduleShape: 'square',
    eyeOuter: 'square', eyeInner: 'square', eyeFollow: true,
    colorMode: 'solid', fg: C.INK,
    bg: '#ffffff', bgRadius: 0,
    plate: 'rounded',
  }},
  {name: 'preset.colorful', s: {
    moduleShape: 'rounded', roundness: 0.5,
    eyeOuter: 'rounded', eyeInner: 'rounded', eyeFollow: false, eyeOuterColor: C.INK, eyeInnerColor: C.BLUE,
    colorMode: 'palette', ...pal('vivid'),
    bg: '#ffffff', bgRadius: 0.06,
    plate: 'rounded',
  }},
  {name: 'preset.pixel', s: {
    moduleShape: 'tile', dotScale: 0.84, roundness: 0.08,
    eyeOuter: 'square', eyeInner: 'square', eyeFollow: true,
    colorMode: 'palette', ...pal('vivid'),
    bg: '#ffffff', bgRadius: 0,
    plate: 'square',
  }},
  {name: 'preset.dots', s: {
    moduleShape: 'dot', dotScale: 0.88,
    eyeOuter: 'circle', eyeInner: 'circle', eyeFollow: true,
    colorMode: 'solid', fg: C.NAVY,
    bg: '#ffffff', bgRadius: 0.2,
    plate: 'circle',
  }},
  {name: 'preset.gradient', s: {
    moduleShape: 'rounded', roundness: 0.5,
    eyeOuter: 'rounded', eyeInner: 'rounded', eyeFollow: true,
    colorMode: 'gradient', g1: C.BLUE, g2: C.PINK, gradType: 'linear', gradAngle: 135,
    bg: '#ffffff', bgRadius: 0.06,
    plate: 'rounded',
  }},
  {name: 'preset.leaf', s: {
    moduleShape: 'diamond', dotScale: 0.95,
    eyeOuter: 'leaf', eyeInner: 'leaf', eyeFollow: false, eyeOuterColor: C.INK, eyeInnerColor: C.ORANGE,
    colorMode: 'solid', fg: C.GREEN,
    bg: '#ffffff', bgRadius: 0.04,
    plate: 'circle',
  }},
  {name: 'preset.lines', s: {
    moduleShape: 'vline', dotScale: 0.78,
    eyeOuter: 'rounded', eyeInner: 'circle', eyeFollow: true,
    colorMode: 'gradient', g1: C.INK, g2: C.BLUE, gradType: 'radial',
    bg: '#ffffff', bgRadius: 0.06,
    plate: 'rounded',
  }},
  {name: 'preset.dark', s: {
    moduleShape: 'rounded', roundness: 0.35,
    eyeOuter: 'rounded', eyeInner: 'rounded', eyeFollow: false, eyeOuterColor: '#93c5fd', eyeInnerColor: '#f9a8d4',
    colorMode: 'solid', fg: '#ffffff',
    bg: '#14171f', bgRadius: 0.06,
    plate: 'rounded',
  }},
  {name: 'preset.navy', s: {
    moduleShape: 'rounded', roundness: 0.3,
    eyeOuter: 'rounded', eyeInner: 'rounded', eyeFollow: true,
    colorMode: 'solid', fg: C.NAVY,
    bg: '#ffffff', bgRadius: 0.04,
    plate: 'rounded',
  }},
  {name: 'preset.sunset', s: {
    moduleShape: 'dot', dotScale: 0.9,
    eyeOuter: 'circle', eyeInner: 'circle', eyeFollow: true,
    colorMode: 'gradient', g1: C.ORANGE, g2: C.PINK, gradType: 'linear', gradAngle: 45,
    bg: '#ffffff', bgRadius: 0.1,
    plate: 'circle',
  }},
  {name: 'preset.ocean', s: {
    moduleShape: 'rounded', roundness: 0.5,
    eyeOuter: 'leaf', eyeInner: 'circle', eyeFollow: true,
    colorMode: 'gradient', g1: C.TEAL, g2: C.NAVY, gradType: 'radial',
    bg: '#ffffff', bgRadius: 0.06,
    plate: 'circle',
  }},
  {name: 'preset.pop', s: {
    moduleShape: 'dot', dotScale: 0.92,
    eyeOuter: 'circle', eyeInner: 'circle', eyeFollow: true,
    colorMode: 'palette', ...pal('vivid'),
    bg: '#ffffff', bgRadius: 0.08,
    plate: 'circle',
  }},
  {name: 'preset.stripes', s: {
    moduleShape: 'hline', dotScale: 0.8,
    eyeOuter: 'rounded', eyeInner: 'rounded', eyeFollow: false, eyeOuterColor: C.INK, eyeInnerColor: C.INK,
    colorMode: 'palette', ...pal('vivid'),
    bg: '#ffffff', bgRadius: 0.06,
    plate: 'rounded',
  }},
  {name: 'preset.mono', s: {
    moduleShape: 'tile', dotScale: 0.9, roundness: 0.1,
    eyeOuter: 'square', eyeInner: 'rounded', eyeFollow: true,
    colorMode: 'solid', fg: '#333333',
    bg: '#ffffff', bgRadius: 0,
    plate: 'square',
  }},
  {name: 'preset.diamond', s: {
    moduleShape: 'diamond', dotScale: 1,
    eyeOuter: 'square', eyeInner: 'square', eyeFollow: true,
    colorMode: 'gradient', g1: C.PURPLE, g2: C.BLUE, gradType: 'linear', gradAngle: 90,
    bg: '#ffffff', bgRadius: 0.04,
    plate: 'rounded',
  }},
  {name: 'preset.neon', s: {
    moduleShape: 'dot', dotScale: 0.88,
    eyeOuter: 'circle', eyeInner: 'circle', eyeFollow: true,
    colorMode: 'palette', ...pal('pastel'),
    bg: '#0f1115', bgRadius: 0.08,
    plate: 'circle',
  }},
  {name: 'preset.amoeba', s: {
    moduleShape: 'blob', dotScale: 0.95, blobNeck: 0.72, blobWobble: 0.8,
    eyeOuter: 'circle', eyeInner: 'circle', eyeFollow: true,
    colorMode: 'gradient', g1: C.GREEN, g2: C.TEAL, gradType: 'linear', gradAngle: 135,
    bg: '#ffffff', bgRadius: 0.08,
    plate: 'circle',
  }},
  {name: 'preset.transparent', s: {
    moduleShape: 'rounded', roundness: 0.5,
    eyeOuter: 'rounded', eyeInner: 'circle', eyeFollow: true,
    colorMode: 'solid', fg: C.INK,
    transparent: true, bgRadius: 0,
    plate: 'none',
  }},
];
})();
