/*
 * Main — language switching and start-up. Loaded last of the app/*.js files.
 */
(function(){
'use strict';
const QRG = window.QRG;
const {i18n, config, render: R} = QRG;
const A = QRG.app, {$} = A;

/* Language: texts in index.html are filled by i18n.js; texts built here are redrawn on change */
i18n.mountSwitcher($('#lang'));
document.addEventListener('qrg:langchange', () => {
  $('#lang').value = i18n.lang;
  A.updateFormatUI();
  A.updateLogoUI();
  A.renderPreview();
  A.renderPresets();
});

/* Start */
$('#text').placeholder = config.DEFAULTS.text;
A.updateLogoUI();
A.syncControls();
A.renderPreview();
A.renderPresets();

// For debugging from the browser console
window.qrApp = {buildSVG: A.build, makeQR: R.makeQR, PRESETS: config.PRESETS, DEFAULTS: config.DEFAULTS};
})();
