/*
 * Overlay — preview-only guides drawn on top of the QR code. Never included in downloads.
 *
 *   QRG.overlay.svg(types, g)   types: any of 'zone' (logo clear space), 'margin' (quiet zone),
 *                               'bg' (background radius), 'grad' (gradient direction)
 *   g = {logo, T, m, n, bgR, gradGeom, o, OV (guide color), t (i18n lookup)}
 */
(function(){
'use strict';
const QRG = window.QRG = window.QRG || {};
const {f, rrect, esc} = QRG.svg;

function svg(types, g){
  if (!types || !types.length) return '';
  const {logo, T, m, n, bgR, gradGeom, o, OV, t} = g;
  const sw = T/220, dash = `${f(T/70)} ${f(T/120)}`;
  const label = (x, y, text, anchor = 'start') =>
    `<text x="${f(x)}" y="${f(y)}" font-size="${f(T/28)}" font-family="sans-serif" font-weight="700" ` +
    `text-anchor="${anchor}" fill="${OV}" stroke="#fff" stroke-width="${f(T/160)}" paint-order="stroke">${esc(text)}</text>`;

  let out = '';
  for (const type of types){
    if (type === 'zone' && logo) out += zone(logo, OV, sw, dash);
    if (type === 'margin') out += margin({T, m, n, OV, sw, dash, label, t});
    if (type === 'bg'){ // background outline vs. original square
      out += `<rect x="0" y="0" width="${T}" height="${T}" stroke="${OV}" stroke-opacity="0.4" stroke-width="${f(sw)}"/>` +
        `<path d="${rrect(0, 0, T, T, [bgR, bgR, bgR, bgR])}" stroke="${OV}" stroke-width="${f(sw*1.8)}" stroke-dasharray="${dash}"/>`;
    }
    if (type === 'grad' && gradGeom) out += gradient({gradGeom, T, m, o, OV, sw, dash, label});
  }
  return `<g fill="none" pointer-events="none">${out}</g>`;
}

/* Logo clear space (dashed) and the logo's own box */
function zone(logo, OV, sw, dash){
  const shape = logo.r
    ? `<circle cx="${f(logo.cx)}" cy="${f(logo.cy)}" r="${f(logo.r)}"/>`
    : `<rect x="${f(logo.px)}" y="${f(logo.py)}" width="${f(logo.pw)}" height="${f(logo.ph)}"/>`;
  return `<g stroke="${OV}" stroke-width="${f(sw*1.6)}" stroke-dasharray="${dash}">${shape}</g>` +
    `<rect x="${f(logo.x)}" y="${f(logo.y)}" width="${f(logo.lw)}" height="${f(logo.lh)}" ` +
    `stroke="${OV}" stroke-opacity="0.55" stroke-width="${f(sw)}"/>`;
}

/* Quiet zone: shaded band around the code */
function margin({T, m, n, OV, sw, dash, label, t}){
  if (m <= 0){
    return `<rect x="0" y="0" width="${T}" height="${T}" stroke="${OV}" stroke-width="${f(sw*2)}"/>` +
      label(T/2, T/22, t('overlay.noMargin'), 'middle');
  }
  return `<path fill="${OV}" fill-opacity="0.14" fill-rule="evenodd" d="M0 0H${T}V${T}H0ZM${m} ${m}V${m+n}H${m+n}V${m}Z"/>` +
    `<rect x="${m}" y="${m}" width="${n}" height="${n}" stroke="${OV}" stroke-width="${f(sw*1.4)}" stroke-dasharray="${dash}"/>` +
    label(T/2, m/2 + T/80, t('overlay.margin', {n: m}), 'middle');
}

/* Gradient: an arrow from the start color to the end color (linear), or the circle (radial) */
function gradient({gradGeom, T, m, o, OV, sw, dash, label}){
  const dot = (x, y, c) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(T/45)}" fill="${c}" stroke="#fff" stroke-width="${f(sw*1.5)}"/>`;
  if (gradGeom.type !== 'linear'){
    const {cx, cy, r} = gradGeom;
    return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" stroke="${OV}" stroke-width="${f(sw*1.8)}" stroke-dasharray="${dash}"/>` +
      dot(cx, cy, o.g1) + dot(cx + r*Math.SQRT1_2, cy - r*Math.SQRT1_2, o.g2);
  }
  const {x1, y1, x2, y2} = gradGeom, ang = Math.atan2(y2-y1, x2-x1), L = T/22;
  const hx = x2 - Math.cos(ang)*T/40, hy = y2 - Math.sin(ang)*T/40;
  const p1 = [hx - Math.cos(ang-0.45)*L, hy - Math.sin(ang-0.45)*L];
  const p2 = [hx - Math.cos(ang+0.45)*L, hy - Math.sin(ang+0.45)*L];
  const arrow = `M${f(x1)} ${f(y1)}L${f(hx)} ${f(hy)}M${f(p1[0])} ${f(p1[1])}L${f(hx)} ${f(hy)}L${f(p2[0])} ${f(p2[1])}`;
  const stroke = (color, width, extra = '') =>
    `<g stroke="${color}" stroke-width="${f(width)}" stroke-linecap="round" stroke-linejoin="round"${extra}><path d="${arrow}"/></g>`;
  return dot(x1, y1, o.g1) + dot(x2, y2, o.g2) +
    stroke('#fff', sw*5, ' opacity="0.9"') + stroke(OV, sw*2.2) +
    label(T/2, T - m/2 + T/80, `${o.gradAngle}°`, 'middle');
}

QRG.overlay = {svg};
})();
