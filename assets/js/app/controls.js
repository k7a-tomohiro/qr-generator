/*
 * Controls — keeps the form in sync with the settings and handles input.
 *
 * Markup conventions (index.html):
 *   data-key="name"        input / select / checkbox bound to setting S[name]
 *   data-seg="name"        button group; each <button data-v="value"> sets S[name] = value
 *   data-show="k:a,b;k2:c" shown only when S[k] is a or b AND S[k2] is c
 *   data-hide="…"          hidden when the same kind of condition matches
 *   data-out="name"        shows the current value of S[name] (slider labels)
 *
 *   A.syncControls()       form ← settings (after presets, import, reset)
 *   A.updateVisibility()   apply data-show / data-hide / data-out
 */
(function(){
'use strict';
const QRG = window.QRG;
const A = QRG.app, {$, $$, S} = A;
const {pal} = QRG.config;

A.syncControls = () => {
  A.updateFormatUI();
  $$('[data-key]').forEach(el => {
    const k = el.dataset.key;
    if (el.type === 'checkbox') el.checked = !!S[k];
    else el.value = S[k];
  });
  $$('[data-seg]').forEach(seg => {
    seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === S[seg.dataset.seg]));
  });
  A.updateVisibility();
};

// "k:a,b;k2:c" → true when every part matches
const matches = spec => spec.split(';').every(part => {
  const [k, vals] = part.split(':');
  return vals.split(',').includes(String(S[k]));
});

// Slider value labels
const formatValue = (k, v) =>
  k === 'gradAngle' ? v + '°' :
  (k === 'logoSize' || k === 'bgRadius') ? Math.round(v*100) + '%' :
  k === 'margin' ? v :
  (+v).toFixed(2);

A.updateVisibility = () => {
  $$('[data-show],[data-hide]').forEach(el => {
    const show = !el.dataset.show || matches(el.dataset.show);
    const hide = !!el.dataset.hide && matches(el.dataset.hide);
    el.classList.toggle('hidden', !show || hide);
  });
  $$('[data-out]').forEach(el => { el.textContent = formatValue(el.dataset.out, S[el.dataset.out]); });
};

/* ---------------- input events ---------------- */
// Changing any setting by hand deselects the highlighted preset
const clearPresetSelection = () => $$('.preset').forEach(x => x.classList.remove('on'));

$$('[data-key]').forEach(el => {
  const handler = () => {
    const k = el.dataset.key;
    const v = el.type === 'checkbox' ? el.checked
            : el.type === 'range' || el.type === 'number' ? +el.value
            : el.value;
    if (k === 'exportSize' && (!v || v < 1)) return;
    S[k] = v;
    clearPresetSelection();
    A.updateVisibility();
    if (k === 'text' || k === 'ecc') A.updateByteCounter();
    A.flashOverlay(k);
    A.schedule(k === 'text' || k === 'ecc');   // content changes also redraw the preset thumbnails
  };
  el.addEventListener('input', handler);
  el.addEventListener('change', handler);
});

$$('[data-seg]').forEach(seg => {
  seg.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    S[seg.dataset.seg] = b.dataset.v;
    clearPresetSelection();
    A.flashOverlay(seg.dataset.seg);
    A.syncControls();
    A.schedule(seg.dataset.seg === 'logo');
  });
});

$('#shuffle').onclick = () => { S.seed = (S.seed % 9973) + 1; A.renderPreview(); };
$$('#palPresets button').forEach(b => b.onclick = () => {
  Object.assign(S, pal(b.dataset.pal));
  A.syncControls();
  A.renderPreview();
});
$$('[data-size]').forEach(b => b.onclick = () => {
  S.exportSize = +b.dataset.size;
  A.syncControls();
  A.save();
});
})();
