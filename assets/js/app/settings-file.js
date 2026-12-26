/*
 * Settings file — the header's Export / Import / Reset buttons.
 *
 * File format (JSON):
 *   {app: config.id, version: 1, exportedAt, settings: {…DEFAULTS keys…}, customLogo: {…} | null}
 * On import, unknown keys are ignored and values of the wrong type fall back to DEFAULTS.
 */
(function(){
'use strict';
const QRG = window.QRG;
const {t, config} = QRG;
const {DEFAULTS} = config;
const A = QRG.app, {$, S} = A;

const SETTINGS_VERSION = 1;

/* Redraw everything after the settings or the logo were replaced */
function refreshAll(){
  A.saveCustomLogo();
  A.updateLogoUI();
  A.logoError('');
  A.syncControls();
  A.renderPreview();
  A.renderPresets();
}

/* ---------------- export ---------------- */
$('#exportSettings').onclick = () => {
  const data = {
    app: config.id, version: SETTINGS_VERSION, exportedAt: new Date().toISOString(),
    settings: Object.assign({}, S), customLogo: A.customLogo || null,
  };
  A.download(new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'}), `${A.fileBase()}-settings.json`);
  A.toast(t('settings.exported'));
};

/* ---------------- import ---------------- */
const isColor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

// Keep only known keys whose value has the same type as in DEFAULTS
function sanitizeSettings(src){
  const out = {}, skipped = [];
  for (const [k, def] of Object.entries(DEFAULTS)){
    if (!(k in src)) continue;
    const v = src[k];
    const ok = isColor(def) ? isColor(v)
             : typeof def === 'number' ? (typeof v === 'number' && isFinite(v))
             : typeof v === typeof def;
    if (ok) out[k] = v; else skipped.push(k);
  }
  return {out, skipped};
}

// Accept only an image data URL with a valid size
function sanitizeLogo(l){
  if (!l || typeof l !== 'object') return null;
  if (typeof l.href !== 'string' || !/^data:image\/(png|jpeg|svg\+xml|webp|gif)[;,]/.test(l.href)) return null;
  if (!(l.w > 0 && l.h > 0)) return null;
  return {href: l.href, w: +l.w, h: +l.h, name: String(l.name || ''), bytes: +l.bytes || 0, type: String(l.type || '')};
}

$('#importSettings').onclick = () => $('#settingsFile').click();
$('#settingsFile').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  let data;
  try { data = JSON.parse(await file.text()); }
  catch(err){ A.toast(t('settings.badJson')); return; }
  if (!data || data.app !== config.id || typeof data.settings !== 'object'){ A.toast(t('settings.wrongApp')); return; }
  const {out, skipped} = sanitizeSettings(data.settings);
  A.replaceSettings(Object.assign({}, DEFAULTS, out));
  A.customLogo = sanitizeLogo(data.customLogo);
  A.normalize();
  refreshAll();
  A.toast(skipped.length ? t('settings.importedPartial', {n: skipped.length}) : t('settings.imported'));
});

/* ---------------- reset (keeps the content) ---------------- */
$('#reset').onclick = () => {
  if (!confirm(t('settings.resetConfirm'))) return;
  A.replaceSettings(Object.assign({}, DEFAULTS, {text: S.text}));
  A.customLogo = null;
  refreshAll();
  A.toast(t('settings.resetDone'));
};
})();
