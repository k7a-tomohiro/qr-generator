/*
 * Render — turns settings into an SVG string. No DOM access.
 *
 *   QRG.render.buildSVG(settings, {qr, logo, size, idPrefix, overlays, overlayColor, t})
 *     qr       : result of QRG.qr.make() (optional; built from settings when omitted)
 *     logo     : uploaded image {href, w, h} or null (used when settings.logo is 'custom')
 *     size     : width / height attribute in px (optional)
 *     idPrefix : prefix for gradient ids, so several SVGs can share one page
 *     overlays : preview-only guides ['zone','margin','bg','grad'] (see overlay.js)
 *     t        : message lookup (the frame's default text)
 *     measure  : text width in em, for the frame text (optional; see frame.js)
 *   returns {svg, n, version, logo, aspect}   aspect = height / width (1 without a frame)
 *
 * Drawing order: frame → background → dots and alignment patterns → finder patterns → logo → guides.
 * Parts: svg-utils.js (helpers), qr-encode.js, modules.js (dots), finders.js (eyes), overlay.js (guides),
 *        frame.js (optional frame with text, around everything else).
 */
(function(){
'use strict';
const QRG = window.QRG = window.QRG || {};
const {f, rrect, circle, hash, esc, lum, contrast} = QRG.svg;

function buildSVG(o, opt = {}){
  const idp = opt.idPrefix || 'q';
  const qr = opt.qr || QRG.qr.make(o.text, o.ecc);
  const n = qr.getModuleCount();
  const m = +o.margin;
  const T = n + 2*m;   // full size including the margin, in modules
  const palette = [o.pal0, o.pal1, o.pal2, o.pal3];

  const img = o.logo === 'custom' ? opt.logo : null;
  const logo = img ? logoArea(o, img, n, m) : null;

  /* Which cells to draw */
  const inFinder = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n-7) || (r >= n-7 && c < 7);
  const hidden = (r, c) => !!logo && !!o.excavate && behindLogo(logo, c+m, r+m);
  const dark = (r, c) => r >= 0 && c >= 0 && r < n && c < n && qr.isDark(r, c) && !inFinder(r, c) && !hidden(r, c);

  const aligns = [], alignMask = new Set();
  if (QRG.modules.drawsSeparately(o.moduleShape)){
    for (const [r, c] of alignmentPatterns(n)){
      if (hidden(r, c)) continue;
      aligns.push([r, c]);
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) alignMask.add((r+i)*n + (c+j));
    }
  }
  const drawn = (r, c) => dark(r, c) && !alignMask.has(r*n + c);

  /* Fill */
  const {defs, solidFill, gradGeom} = fill(o, n, T, idp);
  const colorAt = (r, c) => o.colorMode === 'palette'
    ? palette[Math.floor(hash(r, c, o.seed) * palette.length)]
    : solidFill;

  /* Dots: path data grouped by fill, so each color becomes one <path> */
  const groups = new Map();
  const add = (key, d) => { if (!groups.has(key)) groups.set(key, []); groups.get(key).push(d); };
  const ctx = {n, m, o, dark, drawn, colorAt, add};
  QRG.modules.draw(ctx);
  QRG.modules.drawAlignments(aligns, ctx);
  const paths = [...groups].map(([key, ds]) => key[0] === 'A'   // "A…" = alignment patterns (evenodd)
    ? `<path fill="${key.slice(1)}" fill-rule="evenodd" d="${ds.join('')}"/>`
    : `<path fill="${key}" d="${ds.join('')}"/>`).join('');

  /* Background */
  const bgR = o.bgRadius * T;
  const bgSvg = o.transparent ? ''
    : bgR > 0 ? `<path fill="${o.bg}" d="${rrect(0, 0, T, T, [bgR, bgR, bgR, bgR])}"/>`
    : `<rect width="${T}" height="${T}" fill="${o.bg}"/>`;

  const eyeSvg = QRG.finders.svg({n, m, o, palette, solidFill});
  const logoSvg = logo ? logoMarkup(o, img, logo) : '';
  const overlay = QRG.overlay.svg(opt.overlays,
    {logo, T, m, n, bgR, gradGeom, o, OV: opt.overlayColor || '#db2777', t: opt.t || (k => k)});

  /* Frame: the code is moved inside it; size is the width, the height follows the frame */
  const t = opt.t || (k => k);
  const F = QRG.frame.layout(o, T);
  const frameSvg = QRG.frame.markup(F, o, String(o.frameText || '').trim() || t('frame.defaultText'), bgR, opt.measure);
  const aspect = F.H / F.W;
  const size = opt.size ? ` width="${opt.size}" height="${Math.round(opt.size * aspect)}"` : '';
  const crisp = o.moduleShape === 'square' ? ' shape-rendering="crispEdges"' : '';
  const code = bgSvg + `<g${crisp}>${paths}</g>` + eyeSvg + logoSvg + overlay;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(F.W)} ${f(F.H)}"${size}>` +
    (defs.length ? `<defs>${defs.join('')}</defs>` : '') +
    frameSvg + (F.style !== 'none' ? `<g transform="translate(${f(F.qx)} ${f(F.qy)})">${code}</g>` : code) + `</svg>`;
  return {svg, n, version: (n-17)/4, logo, aspect};
}

/* Logo position and its clear space (the backdrop "plate"), in module units.
   "Logo size" is the length of the logo's longer side, regardless of the plate shape. */
function logoArea(o, img, n, m){
  const aspect = img.w / img.h, size = o.logoSize * n;
  const lw = aspect >= 1 ? size : size*aspect, lh = aspect >= 1 ? size/aspect : size;
  const cx = m + n/2, cy = m + n/2, pad = +o.logoPad;
  const logo = {cx, cy, lw, lh, pad, x: cx - lw/2, y: cy - lh/2};
  if (o.plate === 'circle'){
    logo.r = Math.hypot(lw, lh)/2 + pad;   // radius of the circle that holds the logo, plus padding
  } else {
    logo.px = logo.x - pad; logo.py = logo.y - pad; logo.pw = lw + 2*pad; logo.ph = lh + 2*pad;
  }
  return logo;
}

/* Whether the cell whose top-left corner is (x, y) overlaps the logo's clear space */
function behindLogo(logo, x, y){
  const e = 0.08;   // tolerance, so cells that only touch the edge stay
  if (logo.r){
    const nx = Math.max(x, Math.min(logo.cx, x+1)), ny = Math.max(y, Math.min(logo.cy, y+1));
    return Math.hypot(nx - logo.cx, ny - logo.cy) < logo.r - e;
  }
  return x+1 > logo.px+e && x < logo.px+logo.pw-e && y+1 > logo.py+e && y < logo.py+logo.ph-e;
}

/* Alignment pattern centers, except the three that would overlap the finder patterns */
function alignmentPatterns(n){
  const P = QRG.qr.alignmentCenters(n), out = [];
  for (const r of P) for (const c of P){
    if ((r === 6 && c === 6) || (r === 6 && c === n-7) || (r === n-7 && c === 6)) continue;
    out.push([r, c]);
  }
  return out;
}

/* Dot fill: a solid color, or a gradient defined in <defs> (gradGeom is used by the preview guide) */
function fill(o, n, T, idp){
  if (o.colorMode !== 'gradient') return {defs: [], solidFill: o.fg, gradGeom: null};
  const stops = `<stop offset="0" stop-color="${o.g1}"/><stop offset="1" stop-color="${o.g2}"/>`;
  let gradGeom, def;
  if (o.gradType === 'radial'){
    gradGeom = {type: 'radial', cx: T/2, cy: T/2, r: n*0.72};
    def = `<radialGradient id="${idp}g" gradientUnits="userSpaceOnUse" cx="${T/2}" cy="${T/2}" r="${f(n*0.72)}">` +
      stops + `</radialGradient>`;
  } else {
    const a = (o.gradAngle - 90) * Math.PI/180, h = n/2;
    const dx = Math.cos(a)*h, dy = Math.sin(a)*h;
    gradGeom = {type: 'linear', x1: T/2-dx, y1: T/2-dy, x2: T/2+dx, y2: T/2+dy};
    def = `<linearGradient id="${idp}g" gradientUnits="userSpaceOnUse" ` +
      `x1="${f(T/2-dx)}" y1="${f(T/2-dy)}" x2="${f(T/2+dx)}" y2="${f(T/2+dy)}">` + stops + `</linearGradient>`;
  }
  return {defs: [def], solidFill: `url(#${idp}g)`, gradGeom};
}

/* Logo plate (backdrop) and the logo itself */
function logoMarkup(o, img, logo){
  let out = '';
  const plateFill = o.plateFill === 'bg' ? (o.transparent ? 'none' : o.bg)
                  : o.plateFill === 'custom' ? o.plateColor : 'none';
  if (o.plate !== 'none' && plateFill !== 'none'){
    if (o.plate === 'circle'){
      out += `<path fill="${plateFill}" d="${circle(logo.cx, logo.cy, logo.r)}"/>`;
    } else {
      const pr = o.plate === 'rounded' ? Math.min(logo.pw, logo.ph) * 0.22 : 0;
      out += `<path fill="${plateFill}" d="${rrect(logo.px, logo.py, logo.pw, logo.ph, [pr, pr, pr, pr])}"/>`;
    }
  }
  out += `<image href="${img.href}" x="${f(logo.x)}" y="${f(logo.y)}" width="${f(logo.lw)}" height="${f(logo.lh)}" ` +
    `preserveAspectRatio="xMidYMid meet"/>`;
  return out;
}

QRG.render = {buildSVG, makeQR: QRG.qr.make, lum, contrast, esc};
})();
