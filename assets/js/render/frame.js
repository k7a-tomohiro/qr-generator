/*
 * Frame — an optional frame with a short text ("Scan me") around the finished QR code.
 * It is only drawn when the user chooses one (settings.frame); presets never set it.
 *
 *   QRG.frame.styles             style names in the order of the buttons (without 'none')
 *   QRG.frame.fonts              font names (settings.frameFont) → CSS font-family list
 *   QRG.frame.layout(o, T)       size of the framed image and where the code goes, in module units:
 *                                {W, H, qx, qy, style, …} (W = H = T, qx = qy = 0 for 'none')
 *   QRG.frame.markup(L, o, text, bgR, measure)   SVG drawn under the code (the code is drawn on top)
 *                                measure(text, font) → width in em in that font, bold (optional; estimated without it)
 *   QRG.frame.textColors(o)      [text color, color behind the text] for the contrast warning,
 *                                or null when there is nothing to check
 *
 * Each style in STYLES has:
 *   layout(T)       → {W, H, qx, qy, …}: the image size and the code position, plus what draw() needs
 *   draw(L, o, ctx) → SVG markup. ctx = {text, bgR, label(…)}
 *   textOnBg        true when the text is drawn in the frame color on the code background
 *                   (otherwise in the text color on the frame color)
 *   noIcon          true when the style never shows the scan icon (it already points at the code)
 * All sizes are shares of T, the code size including its margin, so the frame scales with the code.
 */
(function(){
'use strict';
const QRG = window.QRG = window.QRG || {};
const {f, rrect, esc} = QRG.svg;

// Fonts of the text (settings.frameFont). Only fonts installed on the device can be used: the SVG is
// rasterized from a data URL, which cannot load web fonts. Each list covers macOS, Windows, Android
// and Japanese, and ends with a generic family, so the look is similar but not identical everywhere.
const FONTS = {
  sans:      'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Hiragino Sans", "Noto Sans", sans-serif',
  rounded:   'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Hiragino Maru Gothic ProN", "Varela Round", "M PLUS Rounded 1c", system-ui, sans-serif',
  serif:     'ui-serif, "New York", Georgia, "Times New Roman", "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif", serif',
  condensed: '"Avenir Next Condensed", "Helvetica Neue Condensed Bold", "Arial Narrow", "Roboto Condensed", "Hiragino Sans", sans-serif',
  mono:      'ui-monospace, "SF Mono", Menlo, Consolas, "Roboto Mono", "Hiragino Sans", monospace',
  hand:      '"Bradley Hand", "Segoe Print", "Chalkboard SE", "Comic Sans MS", "Klee One", "Hiragino Maru Gothic ProN", cursive',
};
const fontOf = o => FONTS[o.frameFont] || FONTS.sans;
const attr = s => s.replace(/"/g, '&quot;');

/* ---------------- helpers ---------------- */
const R4 = r => [r, r, r, r];

// Text width in em when no measuring function is given: wide (CJK, Hangul, full-width) ≈ 1 em, others ≈ 0.6 em
const estimateEm = s => [...s].reduce((w, ch) =>
  w + (/[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/.test(ch) ? 1 : 0.6), 0);
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;   // Hebrew / Arabic letters: icon goes on the right

// Scan icon: four corner brackets and a scan line, in a 1 × 1 box at (x, y) scaled by s
const ICON = 0.9, ICON_GAP = 0.45;   // icon size and the gap to the text, in em
function iconPath(x, y, s){
  const w = 0.13*s, a = 0.34*s, S = s;
  const mark = (cx, cy, dx, dy) => `M${f(cx)} ${f(cy)}h${f(dx*a)}v${f(dy*w)}h${f(-dx*(a - w))}v${f(dy*(a - w))}h${f(-dx*w)}Z`;
  return mark(x, y, 1, 1) + mark(x + S, y, -1, 1) + mark(x + S, y + S, -1, -1) + mark(x, y + S, 1, -1) +
    rrect(x + 0.2*S, y + 0.5*S - w/2, 0.6*S, w, R4(w/2));
}

// Text (and the scan icon) centered on (x, y). size: preferred font size; maxW: the width it must fit in.
// Returns {svg, width} so that styles can size their shapes to the text.
function makeLabel(o, measure){
  const font = fontOf(o);
  const em = s => (measure ? measure(s, font) : estimateEm(s));
  return (text, x, y, size, maxW, color, {icon = o.frameIcon} = {}) => {
    const tw = Math.max(em(text), 0.01), iw = icon ? ICON + ICON_GAP : 0;
    const fs = Math.min(size, maxW / (tw + iw));
    const width = (tw + iw) * fs, left = x - width/2;
    const rtl = RTL.test(text);
    const textX = icon ? (rtl ? left + tw*fs/2 : left + iw*fs + tw*fs/2) : x;
    let svg = `<text x="${f(textX)}" y="${f(y)}" fill="${color}" font-family="${attr(font)}" font-size="${f(fs)}" ` +
      `font-weight="700" text-anchor="middle" dominant-baseline="central">${esc(text)}</text>`;
    if (icon){
      const ix = rtl ? left + (tw + ICON_GAP)*fs : left, s = ICON*fs;
      svg += `<path fill="${color}" d="${iconPath(ix, y - s/2, s)}"/>`;
    }
    return {svg, width, fs, rtl};
  };
}

// Filled shape (path data) with the code area cut out (evenodd), so a transparent code background stays transparent
const ring = (fill, outer, L, bgR) =>
  `<path fill="${fill}" fill-rule="evenodd" d="${outer}${rrect(L.qx, L.qy, L.T, L.T, R4(bgR))}"/>`;
// The code background behind text drawn outside the code (nothing when the background is transparent)
const bgShape = (o, d) => o.transparent ? '' : `<path fill="${o.bg}" d="${d}"/>`;

/* ---------------- styles ---------------- */
const STYLES = {
  // Colored border, text in a band below the code
  bottom: {
    layout: T => {
      const bw = T*0.04, band = T*0.17;
      return {W: T + 2*bw, H: T + bw + band, qx: bw, qy: bw, T, band, textY: T + bw + band/2};
    },
    draw: (L, o, c) => ring(o.frameColor, rrect(0, 0, L.W, L.H, R4(L.W*0.07)), L, c.bgR) +
      c.label(c.text, L.W/2, L.textY, L.band*0.5, L.W - L.band*0.9, o.frameTextColor).svg,
  },

  // Colored border, text in a band above the code
  top: {
    layout: T => {
      const bw = T*0.04, band = T*0.17;
      return {W: T + 2*bw, H: T + bw + band, qx: bw, qy: band, T, band, textY: band/2};
    },
    draw: (L, o, c) => STYLES.bottom.draw(L, o, c),
  },

  // Thin outline around the code, text below it inside the outline, in the frame color
  outline: {
    textOnBg: true,
    layout: T => {
      const sw = T*0.022, pad = T*0.035, band = T*0.15, x = sw + pad;
      return {W: T + 2*x, H: T + 2*x + band, qx: x, qy: x, T, sw, band, textY: T + x + band*0.42};
    },
    draw: (L, o, c) => {
      const r = L.W*0.07, outer = rrect(0, 0, L.W, L.H, R4(r));
      return bgShape(o, outer) +
        `<path fill="${o.frameColor}" fill-rule="evenodd" d="${outer}` +
        `${rrect(L.sw, L.sw, L.W - 2*L.sw, L.H - 2*L.sw, R4(r - L.sw))}"/>` +
        c.label(c.text, L.W/2, L.textY, L.band*0.5, L.W - L.band, o.frameColor).svg;
    },
  },

  // Folder-style tab with the text, on top of a border around the code
  tab: {
    layout: T => {
      const bw = T*0.035, tab = T*0.15;
      return {W: T + 2*bw, H: tab + T + 2*bw, qx: bw, qy: tab + bw, T, bw, tab};
    },
    draw: (L, o, c) => {
      const r = L.W*0.06, pad = L.tab*0.55;
      const lab = c.label(c.text, L.W/2, L.tab*0.52, L.tab*0.5, L.W - 2*r - 2*pad, o.frameTextColor);
      const tw = lab.width + 2*pad;
      const tabPath = rrect((L.W - tw)/2, 0, tw, L.tab + r, [L.tab*0.35, L.tab*0.35, 0, 0]);
      return `<path fill="${o.frameColor}" d="${tabPath}"/>` +
        ring(o.frameColor, rrect(0, L.tab, L.W, L.H - L.tab, R4(r)), L, c.bgR) + lab.svg;
    },
  },

  // Rounded tag with the text below the code, no border
  label: {
    layout: T => {
      const gap = T*0.035, tag = T*0.14;
      return {W: T, H: T + gap + tag, qx: 0, qy: 0, T, tag, tagY: T + gap};
    },
    draw: (L, o, c) => {
      const pad = L.tag*0.5;
      const lab = c.label(c.text, L.W/2, L.tagY + L.tag/2, L.tag*0.5, L.W - 2*pad, o.frameTextColor);
      const tw = lab.width + 2*pad;
      return `<path fill="${o.frameColor}" d="${rrect((L.W - tw)/2, L.tagY, tw, L.tag, R4(L.tag/2))}"/>` + lab.svg;
    },
  },

  // Speech bubble below the code, pointing up at it
  bubble: {
    layout: T => {
      const gap = T*0.02, tip = T*0.07, box = T*0.15;
      return {W: T, H: T + gap + tip + box, qx: 0, qy: 0, T, tipY: T + gap, boxY: T + gap + tip, box, tip};
    },
    draw: (L, o, c) => {
      const cx = L.W/2, t = L.tip, y = L.boxY + 0.5;   // the tip overlaps the box a little, so no seam shows
      const tipPath = `M${f(cx - t)} ${f(y)}Q${f(cx - t*0.25)} ${f(y - t*0.3)} ${f(cx)} ${f(L.tipY)}` +
        `Q${f(cx + t*0.25)} ${f(y - t*0.3)} ${f(cx + t)} ${f(y)}Z`;
      return `<path fill="${o.frameColor}" d="${rrect(0, L.boxY, L.W, L.box, R4(L.box*0.32))}${tipPath}"/>` +
        c.label(c.text, cx, L.boxY + L.box/2, L.box*0.48, L.W - L.box, o.frameTextColor).svg;
    },
  },

  // Viewfinder-style corner marks around the code, text below in the frame color
  corners: {
    textOnBg: true, noIcon: true,
    layout: T => {
      const sw = T*0.03, gap = T*0.035, band = T*0.15, x = sw + gap;
      return {W: T + 2*x, H: T + 2*x + band, qx: x, qy: x, T, sw, arm: T*0.2, band, textY: T + 2*x + band*0.42};
    },
    draw: (L, o, c) => {
      const {sw, arm} = L, bh = L.T + 2*L.qx;   // the marks surround the code area only, not the text
      // One L-shaped mark per corner: (x, y) is the corner, (dx, dy) the directions of its arms
      const mark = (x, y, dx, dy) => `M${f(x)} ${f(y)}h${f(dx*arm)}v${f(dy*sw)}h${f(-dx*(arm - sw))}` +
        `v${f(dy*(arm - sw))}h${f(-dx*sw)}Z`;
      const d = mark(0, 0, 1, 1) + mark(L.W, 0, -1, 1) + mark(L.W, bh, -1, -1) + mark(0, bh, 1, -1);
      return bgShape(o, rrect(0, 0, L.W, L.H, R4(0))) + `<path fill="${o.frameColor}" d="${d}"/>` +
        c.label(c.text, L.W/2, L.textY, L.band*0.5, L.W - L.band*0.5, o.frameColor, {icon: false}).svg;
    },
  },

  // Ribbon banner with notched ends below the code
  ribbon: {
    layout: T => {
      const ear = T*0.06, gap = T*0.035, band = T*0.15;
      return {W: T + 2*ear, H: T + gap + band, qx: ear, qy: 0, T, ear, bandY: T + gap, band};
    },
    draw: (L, o, c) => {
      const {W, bandY: y, band: h, ear} = L, notch = ear*0.85;
      const d = `M0 ${f(y)}H${f(W)}L${f(W - notch)} ${f(y + h/2)}L${f(W)} ${f(y + h)}H0L${f(notch)} ${f(y + h/2)}Z`;
      return `<path fill="${o.frameColor}" d="${d}"/>` +
        c.label(c.text, W/2, y + h/2, h*0.5, W - 2*ear - h*0.5, o.frameTextColor).svg;
    },
  },

  // A slim curved arrow beside the text, pointing up at the code, on the code background.
  // The arrow is a quarter curve with an open head, drawn with one thin line; it is an accent, so it
  // stays small next to the text. The arrow and the text are centered together; for right-to-left
  // text the arrow is on the right.
  arrow: {
    textOnBg: true, noIcon: true,
    layout: T => {
      const pad = T*0.03, band = T*0.2;
      return {W: T + 2*pad, H: T + 2*pad + band, qx: pad, qy: pad, T, pad, band, bandY: T + 2*pad};
    },
    draw: (L, o, c) => {
      const {W, bandY, band} = L;
      const aw = band*0.58, gap = band*0.22;               // arrow width and its gap to the text
      const textY = bandY + band*0.56, maxText = W - band*0.8 - aw - gap;
      // Measure the text first, then center the arrow and the text as one group
      const probe = c.label(c.text, 0, textY, band*0.42, maxText, o.frameColor, {icon: false});
      const total = aw + gap + probe.width, left = (W - total)/2;
      const rtl = probe.rtl, sx = rtl ? -1 : 1;           // sx = -1 mirrors the arrow
      const ax = rtl ? left + probe.width + gap + aw : left;   // outer edge of the arrow
      const textX = rtl ? left + probe.width/2 : left + aw + gap + probe.width/2;
      const lab = c.label(c.text, textX, textY, band*0.42, maxText, o.frameColor, {icon: false});

      // Quarter curve from beside the text (middle height) up to the tip, ending vertical
      const X = u => ax + sx*u*aw;                         // u = 0 outer edge … 1 next to the text
      const start = [X(1), textY], tip = [X(0), bandY + band*0.1];
      const line = `M${f(start[0])} ${f(start[1])}Q${f(tip[0])} ${f(textY)} ${f(tip[0])} ${f(tip[1])}`;
      // Open head: two short strokes from the tip, 40° either side of the downward direction
      const k = band*0.17, a = 42*Math.PI/180, hx = Math.sin(a)*k, hy = Math.cos(a)*k;
      const head = `M${f(tip[0] - hx)} ${f(tip[1] + hy)}L${f(tip[0])} ${f(tip[1])}L${f(tip[0] + hx)} ${f(tip[1] + hy)}`;
      const stroke = `fill="none" stroke="${o.frameColor}" stroke-width="${f(band*0.05)}" ` +
        `stroke-linecap="round" stroke-linejoin="round"`;
      return bgShape(o, rrect(0, 0, W, L.H, R4(W*0.05))) +
        `<path ${stroke} d="${line}${head}"/>` + lab.svg;
    },
  },

  // A smartphone with the code on its screen, text on the bottom bezel
  phone: {
    layout: T => {
      const side = T*0.06, top = T*0.13, chin = T*0.19;
      return {W: T + 2*side, H: top + T + chin, qx: side, qy: top, T, side, top, chin};
    },
    draw: (L, o, c) => {
      const {W, H, T, top, chin} = L;
      const speaker = rrect(W/2 - T*0.1, top*0.42, T*0.2, T*0.028, R4(T*0.014));
      return ring(o.frameColor, rrect(0, 0, W, H, R4(W*0.13)), L, c.bgR) +
        `<path fill="${o.frameTextColor}" fill-opacity=".35" d="${speaker}"/>` +
        c.label(c.text, W/2, top + T + chin*0.5, chin*0.42, W - 2*L.side - chin, o.frameTextColor).svg;
    },
  },

  // A ticket: notches on both sides with a dashed tear line, text on the stub
  ticket: {
    layout: T => {
      const bw = T*0.05, gap = T*0.05, stub = T*0.17;
      return {W: T + 2*bw, H: bw + T + gap + stub, qx: bw, qy: bw, T, bw, tearY: bw + T + gap/2 + T*0.01, stub};
    },
    draw: (L, o, c) => {
      const {W, H, tearY: y} = L, r = W*0.05, n = L.T*0.045;
      // Outline with a half-circle notch cut into each side at the tear line
      const outer = `M${f(r)} 0H${f(W - r)}A${f(r)} ${f(r)} 0 0 1 ${f(W)} ${f(r)}V${f(y - n)}` +
        `A${f(n)} ${f(n)} 0 0 0 ${f(W)} ${f(y + n)}V${f(H - r)}A${f(r)} ${f(r)} 0 0 1 ${f(W - r)} ${f(H)}` +
        `H${f(r)}A${f(r)} ${f(r)} 0 0 1 0 ${f(H - r)}V${f(y + n)}A${f(n)} ${f(n)} 0 0 0 0 ${f(y - n)}` +
        `V${f(r)}A${f(r)} ${f(r)} 0 0 1 ${f(r)} 0Z`;
      const dash = L.T*0.03;
      const tear = `<path fill="none" stroke="${o.frameTextColor}" stroke-opacity=".5" stroke-width="${f(L.T*0.008)}" ` +
        `stroke-dasharray="${f(dash)} ${f(dash*0.8)}" stroke-linecap="round" d="M${f(n*1.8)} ${f(y)}H${f(W - n*1.8)}"/>`;
      const stubY = (y + H)/2 + L.T*0.005;
      return ring(o.frameColor, outer, L, c.bgR) + tear +
        c.label(c.text, W/2, stubY, L.stub*0.5, W - 2*L.bw - L.stub*0.6, o.frameTextColor).svg;
    },
  },
};

/* ---------------- API ---------------- */
function layout(o, T){
  const s = STYLES[o.frame];
  return s ? Object.assign({style: o.frame}, s.layout(T)) : {W: T, H: T, qx: 0, qy: 0, style: 'none'};
}

function markup(L, o, text, bgR, measure){
  const s = STYLES[L.style];
  if (!s) return '';
  const opt = s.noIcon ? Object.assign({}, o, {frameIcon: false}) : o;
  return s.draw(L, o, {text, bgR, label: makeLabel(opt, measure)});
}

function textColors(o){
  const s = STYLES[o.frame];
  if (!s) return null;
  if (s.textOnBg) return o.transparent ? null : [o.frameColor, o.bg];
  return [o.frameTextColor, o.frameColor];
}

QRG.frame = {styles: Object.keys(STYLES), fonts: FONTS, layout, markup, textColors};
})();
