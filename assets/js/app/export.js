/*
 * Export — download as PNG / JPEG / WebP / SVG, and copy to the clipboard.
 * Raster formats are made by drawing the SVG onto a canvas, so the logo must be inline
 * (a data: URL; images referenced by URL would be missing).
 *
 *   A.exportSize()       output width in px (16–8192); the height follows the frame, if any
 *   A.fileBase()         file name without extension
 *   A.download(blob, name)
 *   A.updateFormatUI()   download button label and the note under the format buttons
 */
(function(){
'use strict';
const QRG = window.QRG;
const {t, config} = QRG;
const A = QRG.app, {$, S} = A;

const FORMATS = {
  png:  {mime: 'image/png',     ext: 'png',  label: 'PNG'},
  jpeg: {mime: 'image/jpeg',    ext: 'jpg',  label: 'JPEG'},
  webp: {mime: 'image/webp',    ext: 'webp', label: 'WebP'},
  svg:  {mime: 'image/svg+xml', ext: 'svg',  label: 'SVG'},
};
const currentFormat = () => S.exportFormat in FORMATS ? S.exportFormat : 'png';

A.exportSize = () => Math.max(16, Math.min(8192, Math.round(+S.exportSize || 1024)));
A.fileBase = () => (S.filename || config.DEFAULTS.filename).replace(/[\\/:*?"<>|]/g, '_');

A.download = (blob, name) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

A.updateFormatUI = () => {
  const key = currentFormat();
  $('#download').textContent = t('export.download', {format: FORMATS[key].label});
  $('#formatNote').textContent = t('format.' + key);
};

const exportBuild = () => A.build(S, {qr: A.getQR(), size: A.exportSize(), idPrefix: 'ex'});
const exportSvg = () => exportBuild().svg;

/* SVG → canvas → image blob. Rejects with "unsupported" if the browser cannot encode the format. */
function rasterBlob(mime = 'image/png'){
  // The output size is the width; with a frame the image is taller than wide
  const w = A.exportSize(), res = exportBuild(), h = Math.round(w * res.aspect);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext('2d');
      if (mime === 'image/jpeg'){ // JPEG has no transparency: fill with white
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
      cv.toBlob(b => {
        if (!b) return reject(new Error('toBlob failed'));
        if (b.type !== mime) return reject(new Error('unsupported'));
        resolve(b);
      }, mime, 0.95);
    };
    img.onerror = reject;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(res.svg);
  });
}

$('#download').onclick = async () => {
  const fm = FORMATS[currentFormat()];
  try {
    if (fm.ext === 'svg'){
      const blob = new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + exportSvg()], {type: fm.mime});
      A.download(blob, `${A.fileBase()}.svg`);
    } else {
      A.download(await rasterBlob(fm.mime), `${A.fileBase()}_${A.exportSize()}px.${fm.ext}`);
    }
    if (QRG.track) QRG.track('qr_download', {format: fm.ext});
  } catch(e){
    A.toast(t(e && e.message === 'unsupported' ? 'export.unsupported' : 'export.failed', {format: fm.label}));
  }
};

// Browsers only support PNG for image copying
$('#copyPng').onclick = async () => {
  try {
    await navigator.clipboard.write([new ClipboardItem({'image/png': rasterBlob('image/png')})]);
    A.toast(t('export.copied'));
  } catch(e){ A.toast(t('export.copyUnsupported')); }
};
})();
