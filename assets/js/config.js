/*
 * Config — default settings, color palettes and design presets.
 * Preset names are i18n keys ("preset.*" in locales/*.js).
 */
(function(){
'use strict';
const QRG = window.QRG = window.QRG || {};

const PALETTES = {
  vivid:  ['#1d4ed8','#be185d','#047857','#c2410c'],
  pastel: ['#93c5fd','#f9a8d4','#6ee7b7','#fcd34d'],  // for dark backgrounds
  mono:   ['#111111','#3a3a3a','#555555','#262626'],
};
const pal = k => ({pal0:PALETTES[k][0], pal1:PALETTES[k][1], pal2:PALETTES[k][2], pal3:PALETTES[k][3]});
const INK = '#1f2430', BLUE = '#1d4ed8', PINK = '#be185d', GREEN = '#047857', ORANGE = '#c2410c', PURPLE = '#6d28d9', NAVY = '#1e3a8a';

const DEFAULTS = {
  text:'https://example.com/', ecc:'H',
  moduleShape:'square', roundness:0.5, dotScale:0.86, blobNeck:0.7, blobWobble:0.6,
  eyeOuter:'square', eyeInner:'square', eyeFollow:false,
  eyeOuterColor:INK, eyeInnerColor:INK,
  colorMode:'solid', fg:INK, g1:BLUE, g2:PINK, gradType:'linear', gradAngle:135,
  ...pal('vivid'), seed:1,
  bg:'#ffffff', transparent:false, bgRadius:0, margin:4,
  logo:'none', showZone:false, logoSize:0.18, plate:'rounded', plateFill:'none', plateColor:'#ffffff', logoPad:1, excavate:true,
  exportSize:1024, exportFormat:'png', filename:'qr-code',
};

// Settings that presets and "Reset" leave untouched
const KEEP_KEYS = ['text','ecc','exportSize','exportFormat','filename','seed','showZone','logo'];

const PRESETS = [
  {name:'preset.standard', s:{moduleShape:'square',eyeOuter:'square',eyeInner:'square',colorMode:'solid',fg:INK,eyeFollow:true,bg:'#ffffff',plate:'rounded',bgRadius:0}},
  {name:'preset.colorful', s:{moduleShape:'rounded',roundness:0.5,eyeOuter:'rounded',eyeInner:'rounded',colorMode:'palette',...pal('vivid'),eyeFollow:false,eyeOuterColor:INK,eyeInnerColor:BLUE,bg:'#ffffff',plate:'rounded',bgRadius:0.06}},
  {name:'preset.pixel', s:{moduleShape:'tile',dotScale:0.84,roundness:0.08,eyeOuter:'square',eyeInner:'square',colorMode:'palette',...pal('vivid'),eyeFollow:true,bg:'#ffffff',plate:'square',bgRadius:0}},
  {name:'preset.dots', s:{moduleShape:'dot',dotScale:0.88,eyeOuter:'circle',eyeInner:'circle',colorMode:'solid',fg:NAVY,eyeFollow:true,bg:'#ffffff',plate:'circle',bgRadius:0.2}},
  {name:'preset.gradient', s:{moduleShape:'rounded',roundness:0.5,eyeOuter:'rounded',eyeInner:'rounded',colorMode:'gradient',g1:BLUE,g2:PINK,gradType:'linear',gradAngle:135,eyeFollow:true,bg:'#ffffff',plate:'rounded',bgRadius:0.06}},
  {name:'preset.leaf', s:{moduleShape:'diamond',dotScale:0.95,eyeOuter:'leaf',eyeInner:'leaf',colorMode:'solid',fg:GREEN,eyeFollow:false,eyeOuterColor:INK,eyeInnerColor:ORANGE,bg:'#ffffff',plate:'circle',bgRadius:0.04}},
  {name:'preset.lines', s:{moduleShape:'vline',dotScale:0.78,eyeOuter:'rounded',eyeInner:'circle',colorMode:'gradient',g1:INK,g2:BLUE,gradType:'radial',eyeFollow:true,bg:'#ffffff',plate:'rounded',bgRadius:0.06}},
  {name:'preset.dark', s:{moduleShape:'rounded',roundness:0.35,eyeOuter:'rounded',eyeInner:'rounded',colorMode:'solid',fg:'#ffffff',eyeFollow:false,eyeOuterColor:'#93c5fd',eyeInnerColor:'#f9a8d4',bg:'#14171f',plate:'rounded',bgRadius:0.06}},
  {name:'preset.navy', s:{moduleShape:'rounded',roundness:0.3,eyeOuter:'rounded',eyeInner:'rounded',colorMode:'solid',fg:NAVY,eyeFollow:true,bg:'#ffffff',plate:'rounded',bgRadius:0.04}},
  {name:'preset.sunset', s:{moduleShape:'dot',dotScale:0.9,eyeOuter:'circle',eyeInner:'circle',colorMode:'gradient',g1:ORANGE,g2:PINK,gradType:'linear',gradAngle:45,eyeFollow:true,bg:'#ffffff',plate:'circle',bgRadius:0.1}},
  {name:'preset.ocean', s:{moduleShape:'rounded',roundness:0.5,eyeOuter:'leaf',eyeInner:'circle',colorMode:'gradient',g1:'#0e7490',g2:NAVY,gradType:'radial',eyeFollow:true,bg:'#ffffff',plate:'circle',bgRadius:0.06}},
  {name:'preset.pop', s:{moduleShape:'dot',dotScale:0.92,eyeOuter:'circle',eyeInner:'circle',colorMode:'palette',...pal('vivid'),eyeFollow:true,bg:'#ffffff',plate:'circle',bgRadius:0.08}},
  {name:'preset.stripes', s:{moduleShape:'hline',dotScale:0.8,eyeOuter:'rounded',eyeInner:'rounded',colorMode:'palette',...pal('vivid'),eyeFollow:false,eyeOuterColor:INK,eyeInnerColor:INK,bg:'#ffffff',plate:'rounded',bgRadius:0.06}},
  {name:'preset.mono', s:{moduleShape:'tile',dotScale:0.9,roundness:0.1,eyeOuter:'square',eyeInner:'rounded',colorMode:'solid',fg:'#333333',eyeFollow:true,bg:'#ffffff',plate:'square',bgRadius:0}},
  {name:'preset.diamond', s:{moduleShape:'diamond',dotScale:1,eyeOuter:'square',eyeInner:'square',colorMode:'gradient',g1:PURPLE,g2:BLUE,gradType:'linear',gradAngle:90,eyeFollow:true,bg:'#ffffff',plate:'rounded',bgRadius:0.04}},
  {name:'preset.neon', s:{moduleShape:'dot',dotScale:0.88,eyeOuter:'circle',eyeInner:'circle',colorMode:'palette',...pal('pastel'),eyeFollow:true,bg:'#0f1115',plate:'circle',bgRadius:0.08}},
  {name:'preset.amoeba', s:{moduleShape:'blob',dotScale:0.95,blobNeck:0.72,blobWobble:0.8,eyeOuter:'circle',eyeInner:'circle',colorMode:'gradient',g1:GREEN,g2:'#0e7490',gradType:'linear',gradAngle:135,eyeFollow:true,bg:'#ffffff',plate:'circle',bgRadius:0.08}},
  {name:'preset.transparent', s:{moduleShape:'rounded',roundness:0.5,eyeOuter:'rounded',eyeInner:'circle',colorMode:'solid',fg:INK,eyeFollow:true,transparent:true,plate:'none',bgRadius:0}},
];

QRG.config = {
  id: 'generic-qr',        // localStorage prefix and settings-file signature
  overlayColor: '#db2777', // preview-only guides
  PALETTES, DEFAULTS, KEEP_KEYS, PRESETS, pal,
};
})();
