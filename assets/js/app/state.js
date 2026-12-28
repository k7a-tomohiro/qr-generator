/*
 * App state — the current settings, the uploaded logo, saving to localStorage, and shared helpers.
 * Loaded first of the app/*.js files. Every app file shares the QRG.app object (A):
 *
 *   A.S                    current settings (keys = config.js DEFAULTS). The object is never replaced,
 *                          so files may keep a reference; use A.replaceSettings() to load new values.
 *   A.customLogo           uploaded logo {href, w, h, name, bytes, type} or null
 *   A.save(), A.saveCustomLogo()
 *   A.getQR()              QR code for the current text (cached)
 *   A.build(o, opt)        render.js buildSVG() with the uploaded logo filled in
 *   A.styleBase()          DEFAULTS minus KEEP_KEYS (what presets start from)
 *   A.$, A.$$, A.nf, A.toast
 *
 * Settings are shared by all languages.
 */
(function(){
'use strict';
const QRG = window.QRG;
const {t, i18n, config, render: R} = QRG;
const {DEFAULTS, KEEP_KEYS} = config;
const A = QRG.app = {};

/* ---------------- DOM helpers ---------------- */
A.$ = s => document.querySelector(s);
A.$$ = s => [...document.querySelectorAll(s)];
A.nf = n => n.toLocaleString(i18n.numberLocale);

let toastTimer;
A.toast = msg => {
  const el = A.$('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
};

/* ---------------- settings ---------------- */
const STORE_KEY = config.id + '-settings-v3';
const LOGO_STORE_KEY = config.id + '-custom-logo-v1';

A.S = Object.assign({}, DEFAULTS);
try { Object.assign(A.S, JSON.parse(localStorage.getItem(STORE_KEY) || '{}')); } catch(e){}
A.customLogo = null;
try { A.customLogo = JSON.parse(localStorage.getItem(LOGO_STORE_KEY) || 'null'); } catch(e){}

// logo: 'custom' (uploaded image) or 'none'
A.normalize = () => {
  if (A.S.logo !== 'custom') A.S.logo = 'none';
};
A.normalize();

A.replaceSettings = next => {
  for (const k of Object.keys(A.S)) delete A.S[k];
  Object.assign(A.S, next);
};

A.styleBase = () => {
  const base = Object.assign({}, DEFAULTS);
  KEEP_KEYS.forEach(k => delete base[k]);
  return base;
};

A.save = () => {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(A.S)); } catch(e){}
};
A.saveCustomLogo = () => {
  try {
    if (A.customLogo) localStorage.setItem(LOGO_STORE_KEY, JSON.stringify(A.customLogo));
    else localStorage.removeItem(LOGO_STORE_KEY);
  } catch(e){ A.toast(t('logoFile.saveFailed')); }
};

/* ---------------- QR and SVG ---------------- */
let cachedQR = null, cachedKey = '';
A.getQR = () => {
  const S = A.S, key = S.ecc + '\u0000' + S.text;
  if (key !== cachedKey){ cachedQR = R.makeQR(S.text, S.ecc); cachedKey = key; }
  return cachedQR;
};

// Width of a frame text in em, measured with the font the SVG uses (bold)
const measureCtx = document.createElement('canvas').getContext('2d');
A.measureText = (text, font) => {
  measureCtx.font = `700 100px ${font}`;
  return measureCtx.measureText(text).width / 100;
};
A.build = (o, opt) => R.buildSVG(o, Object.assign(
  {logo: A.customLogo, overlayColor: config.overlayColor, t, measure: A.measureText}, opt));
})();
