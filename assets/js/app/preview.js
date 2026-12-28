/*
 * Preview — the QR preview, its info line and warnings, the byte counter, preview guides
 * and the preset thumbnails.
 *
 *   A.renderPreview()      redraw the preview (also saves the settings)
 *   A.renderPresets()      redraw every preset thumbnail (when the content or the logo changes)
 *   A.schedule(full)       redraw shortly after input stops; full = also redraw the presets
 *   A.updateByteCounter()
 *   A.flashOverlay(key)    show the guide for a setting for 1.5 s while it is being adjusted
 */
(function(){
'use strict';
const QRG = window.QRG;
const {t, render: R, config} = QRG;
const A = QRG.app, {$, $$, S} = A;

/* ---------------- byte counter ---------------- */
const MAX_BYTES = {L: 2953, M: 2331, Q: 1663, H: 1273};   // version 40, byte mode
const RECOMMENDED_BYTES = 300;
const byteLength = s => new TextEncoder().encode(s).length;

A.updateByteCounter = () => {
  const used = byteLength(S.text), max = MAX_BYTES[S.ecc];
  const over = used > max, mid = !over && used > RECOMMENDED_BYTES;
  const box = $('.bytes');
  box.classList.toggle('over', over);
  box.classList.toggle('mid', mid);
  $('#byteBar').style.width = Math.min(100, used/max*100) + '%';
  $('#byteCount').textContent = t('bytes.count', {used: A.nf(used), max: A.nf(max), ecc: S.ecc});
  $('#byteHint').textContent =
    over ? t('bytes.over', {n: A.nf(used - max)}) :
    mid  ? t('bytes.mid', {n: RECOMMENDED_BYTES}) :
           t('bytes.left', {n: A.nf(max - used)});
};

/* ---------------- preview guides (shown while adjusting, hidden 1.5 s later) ---------------- */
// Setting → guide type drawn by render/overlay.js
const OVERLAY_OF = {
  logoSize: 'zone', logoPad: 'zone', plate: 'zone',
  margin: 'margin',
  bgRadius: 'bg',
  gradAngle: 'grad', gradType: 'grad',
};
const overlayUntil = {};
let overlayTimer = null;

A.flashOverlay = key => {
  const type = OVERLAY_OF[key];
  if (!type) return;
  overlayUntil[type] = Date.now() + 1500;
  clearTimeout(overlayTimer);
  overlayTimer = setTimeout(() => A.renderPreview(), 1550);
};

function activeOverlays(){
  const now = Date.now();
  const list = Object.keys(overlayUntil).filter(k => overlayUntil[k] > now);
  if (S.showZone && !list.includes('zone')) list.push('zone');
  if (list.includes('grad') && S.colorMode !== 'gradient') list.splice(list.indexOf('grad'), 1);
  return list;
}

/* ---------------- preview ---------------- */
const warnHtml = msgs => msgs.map(w => `<div class="warn">${R.esc(w)}</div>`).join('');

A.renderPreview = () => {
  A.updateByteCounter();
  let res;
  try {
    res = A.build(S, {qr: A.getQR(), idPrefix: 'pv', overlays: activeOverlays()});
  } catch(e){ // the content does not fit in a QR code
    $('#preview').innerHTML = '';
    $('#info').textContent = '';
    $('#warnings').innerHTML = warnHtml([t('error.tooLong')]);
    return;
  }
  $('#preview').innerHTML = res.svg;
  $('#info').innerHTML = [
    t('info.version', {v: res.version, n: res.n}),
    `${A.nf(byteLength(S.text))} bytes`,
    t('info.ecc', {ecc: S.ecc}),
  ].map(s => `<span>${R.esc(s)}</span>`).join('');
  $('#warnings').innerHTML = warnHtml(A.warnings(res));
  A.save();
};

/* ---------------- preset thumbnails ---------------- */
A.renderPresets = () => {
  let qr = null;
  try { qr = A.getQR(); } catch(e){}
  const box = $('#presets');
  box.innerHTML = '';
  config.PRESETS.forEach((p, i) => {
    const b = document.createElement('button');
    b.className = 'preset';
    b.type = 'button';
    let svg = '';
    // Thumbnails show the design only, without the user's frame
    if (qr) try { svg = A.build(Object.assign({}, S, A.styleBase(), p.s, {frame: 'none'}), {qr, idPrefix: 'ps' + i}).svg; } catch(e){}
    b.innerHTML = `<span class="thumb">${svg}</span>${R.esc(t(p.name))}`;
    b.onclick = () => {
      Object.assign(S, A.styleBase(), p.s);
      A.syncControls();
      A.renderPreview();
      $$('.preset').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
    };
    box.appendChild(b);
  });
};

let timer = null;
A.schedule = full => {
  clearTimeout(timer);
  timer = setTimeout(() => { A.renderPreview(); if (full) A.renderPresets(); }, 60);
};
})();
