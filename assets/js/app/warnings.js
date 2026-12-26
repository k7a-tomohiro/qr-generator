/*
 * Warnings — checks shown under the preview. Messages are i18n keys ("warn.*" in locales/*.js).
 *
 *   A.warnings(res)   res = result of buildSVG(); returns translated messages
 *
 * Checks: dot / background contrast, inverted colors, logo coverage, logo near the finder patterns,
 * rounded background corners, margin, light dots on a transparent background.
 */
(function(){
'use strict';
const QRG = window.QRG;
const {t, render: R} = QRG;
const A = QRG.app, {S} = A;

// Share of the code that error correction can restore, in %
const ECC_CAPACITY = {L: 7, M: 15, Q: 25, H: 30};

A.warnings = res => {
  const {lum, contrast} = R;
  const w = [];
  const bg = S.transparent ? '#ffffff' : S.bg;

  /* Dot colors vs. background */
  let fgs = S.colorMode === 'solid' ? [S.fg]
          : S.colorMode === 'gradient' ? [S.g1, S.g2]
          : [S.pal0, S.pal1, S.pal2, S.pal3];
  if (!S.eyeFollow) fgs = fgs.concat([S.eyeOuterColor, S.eyeInnerColor]);
  const minC = Math.min(...fgs.map(c => contrast(c, bg)));
  if (fgs.some(c => lum(c) > lum(bg))) w.push(t('warn.inverted'));
  if (minC < 3) w.push(t('warn.contrast', {min: minC.toFixed(1)}));

  /* Logo */
  if (res.logo){
    if (S.excavate){
      const area = res.logo.r ? Math.PI * res.logo.r * res.logo.r : res.logo.pw * res.logo.ph;
      const pct = area / (res.n * res.n) * 100;
      const cap = ECC_CAPACITY[S.ecc];
      if (pct > cap*0.6){
        // At H (the highest level) the only remedy is a smaller logo
        const key = S.ecc === 'H' ? 'warn.logoCoverMax' : 'warn.logoCover';
        w.push(t(key, {pct: pct.toFixed(0), ecc: S.ecc, cap}));
      }
    }
    const half = res.logo.r || Math.max(res.logo.pw, res.logo.ph) / 2;
    if (half > res.n/2 - 8) w.push(t('warn.logoFinder'));
  }

  /* Background and margin */
  // Rounded background corners cut into the corner finder patterns when the margin is small
  const clipsFinders = S.bgRadius > 0 && S.margin < S.bgRadius * (S.margin*2 + res.n) * 0.3;
  if (!S.transparent && clipsFinders) w.push(t('warn.bgRadius'));
  if (S.margin < 2) w.push(t('warn.margin'));
  if (S.transparent && fgs.some(c => lum(c) > 0.6)) w.push(t('warn.transparentLight'));
  return w;
};
})();
