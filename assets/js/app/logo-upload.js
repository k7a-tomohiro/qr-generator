/*
 * Logo upload — choose / drop an image file, validate it and keep it in A.customLogo.
 *
 *   A.updateLogoUI()     show the drop area or the loaded file's details
 *   A.logoError(msg)     show an error under the drop area ('' to clear)
 */
(function(){
'use strict';
const QRG = window.QRG;
const {t, render: R} = QRG;
const A = QRG.app, {$, S} = A;

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp', 'image/gif'];
const fmtBytes = n => n < 1024 ? n + ' B' : n < 1048576 ? (n/1024).toFixed(0) + ' KB' : (n/1048576).toFixed(1) + ' MB';

A.logoError = msg => {
  const el = $('#logoError');
  el.textContent = msg || '';
  el.classList.toggle('hidden', !msg);
};

A.updateLogoUI = () => {
  const logo = A.customLogo;
  $('#dropEmpty').classList.toggle('hidden', !!logo);
  $('#dropFilled').classList.toggle('hidden', !logo);
  if (!logo) return;
  $('#logoThumb').src = logo.href;
  $('#logoName').textContent = logo.name || t('logoFile.image');
  const isSvg = logo.type === 'image/svg+xml';
  const format = isSvg ? 'SVG' : (logo.type || '').replace('image/', '').toUpperCase();
  const dims = `${logo.w}×${logo.h}${isSvg ? t('logoFile.ratio') : 'px'}`;
  const notes = [[format, dims, fmtBytes(logo.bytes || 0)].join(t('logoFile.sep'))];
  if (!isSvg && Math.min(logo.w, logo.h) < 200) notes.push(t('logoFile.lowRes'));
  const ar = logo.w / logo.h;
  if (ar > 2.5 || ar < 0.4) notes.push(t('logoFile.aspect'));
  $('#logoMeta').innerHTML = notes.map(R.esc).join('<br>');
};

/* Size of an SVG from its viewBox (or width / height); null if the file is not an SVG */
function svgSize(text){
  const el = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
  if (!el || el.nodeName.toLowerCase() !== 'svg') return null;
  const vb = (el.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) return {w: Math.round(vb[2]), h: Math.round(vb[3])};
  const w = parseFloat(el.getAttribute('width')), h = parseFloat(el.getAttribute('height'));
  return (w > 0 && h > 0) ? {w: Math.round(w), h: Math.round(h)} : {w: 1, h: 1};
}

const readAsDataURL = file => new Promise(resolve => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.onerror = () => resolve(null);
  r.readAsDataURL(file);
});

async function loadLogoFile(file){
  A.logoError('');
  if (!file) return;
  const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);
  const type = isSvg ? 'image/svg+xml' : file.type;
  if (!LOGO_TYPES.includes(type)){ A.logoError(t('logoFile.badType', {name: file.name})); return; }
  if (file.size > MAX_LOGO_BYTES){ A.logoError(t('logoFile.tooBig', {size: fmtBytes(file.size)})); return; }
  let dims = null;
  if (isSvg){
    dims = svgSize(await file.text());
    if (!dims){ A.logoError(t('logoFile.badSvg')); return; }
  }
  const href = await readAsDataURL(file);
  if (!href){ A.logoError(t('logoFile.readFailed')); return; }

  // Load the image once to make sure it decodes (and to get the pixel size of raster images)
  const img = new Image();
  img.onload = () => {
    if (!dims) dims = {w: img.naturalWidth || 1, h: img.naturalHeight || 1};
    A.customLogo = {href, w: dims.w, h: dims.h, name: file.name, bytes: file.size, type};
    S.logo = 'custom';
    A.saveCustomLogo();
    A.syncControls();
    A.updateLogoUI();
    A.renderPreview();
    A.renderPresets();
    A.toast(t('logoFile.loaded'));
  };
  img.onerror = () => A.logoError(t('logoFile.loadFailed'));
  img.src = href;
}

/* ---------------- events ---------------- */
$('#logoFile').addEventListener('change', e => { loadLogoFile(e.target.files[0]); e.target.value = ''; });
$('#pickLogo').onclick = $('#changeLogo').onclick = () => $('#logoFile').click();
$('#removeLogo').onclick = () => {
  A.customLogo = null;
  A.saveCustomLogo();
  A.logoError('');
  A.updateLogoUI();
  A.renderPreview();
  A.renderPresets();
};

const drop = $('#drop');
for (const type of ['dragenter', 'dragover']){
  drop.addEventListener(type, e => { e.preventDefault(); drop.classList.add('over'); });
}
for (const type of ['dragleave', 'drop']){
  drop.addEventListener(type, e => { e.preventDefault(); drop.classList.remove('over'); });
}
drop.addEventListener('drop', e => { loadLogoFile(e.dataTransfer.files[0]); });
// Stop the browser from opening an image dropped outside the drop zone
for (const type of ['dragover', 'drop']){
  window.addEventListener(type, e => { if (!drop.contains(e.target)) e.preventDefault(); });
}
})();
