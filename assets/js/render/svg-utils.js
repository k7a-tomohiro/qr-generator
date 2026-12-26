/*
 * SVG utilities — small geometry and color helpers shared by the render files.
 *
 *   QRG.svg.f(n)                     round to 3 decimals (keeps the SVG small)
 *   QRG.svg.rrect(x, y, w, h, r)     rounded rectangle path; r = [tl, tr, br, bl]
 *   QRG.svg.circle(cx, cy, r)        circle path
 *   QRG.svg.diamond(cx, cy, r)       diamond path
 *   QRG.svg.hash(r, c, seed)         stable pseudo-random number 0–1 for a cell
 *   QRG.svg.esc(s)                   escape text for SVG / HTML
 *   QRG.svg.lum(hex), contrast(a, b) relative luminance and WCAG contrast ratio
 */
(function(){
'use strict';
const QRG = window.QRG = window.QRG || {};

/* ---------------- geometry ---------------- */
const f = n => +n.toFixed(3);

function rrect(x, y, w, h, r){
  const [tl, tr, br, bl] = r.map(v => Math.max(0, Math.min(v, w/2, h/2)));
  let d = `M${f(x+tl)} ${f(y)}H${f(x+w-tr)}`;
  if (tr) d += `A${f(tr)} ${f(tr)} 0 0 1 ${f(x+w)} ${f(y+tr)}`;
  d += `V${f(y+h-br)}`;
  if (br) d += `A${f(br)} ${f(br)} 0 0 1 ${f(x+w-br)} ${f(y+h)}`;
  d += `H${f(x+bl)}`;
  if (bl) d += `A${f(bl)} ${f(bl)} 0 0 1 ${f(x)} ${f(y+h-bl)}`;
  d += `V${f(y+tl)}`;
  if (tl) d += `A${f(tl)} ${f(tl)} 0 0 1 ${f(x+tl)} ${f(y)}`;
  return d + 'Z';
}

function circle(cx, cy, r){
  return `M${f(cx-r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2*r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2*r)} 0Z`;
}

function diamond(cx, cy, r){
  return `M${f(cx)} ${f(cy-r)}L${f(cx+r)} ${f(cy)}L${f(cx)} ${f(cy+r)}L${f(cx-r)} ${f(cy)}Z`;
}

function hash(r, c, seed){
  let h = Math.imul(r+1, 73856093) ^ Math.imul(c+1, 19349663) ^ Math.imul(seed, 83492791);
  h = Math.imul(h ^ (h>>>13), 0x5bd1e995);
  h ^= h>>>15;
  return (h>>>0) / 4294967296;
}

const ESC = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'};
function esc(s){ return String(s).replace(/[&<>"]/g, ch => ESC[ch]); }

/* ---------------- color ---------------- */
function lum(hex){
  const v = hex.replace('#', '');
  const rgb = [0, 2, 4]
    .map(i => parseInt(v.substr(i, 2), 16) / 255)
    .map(c => c <= 0.03928 ? c/12.92 : Math.pow((c+0.055)/1.055, 2.4));
  return 0.2126*rgb[0] + 0.7152*rgb[1] + 0.0722*rgb[2];
}

function contrast(a, b){
  const A = lum(a), B = lum(b);
  return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05);
}

QRG.svg = {f, rrect, circle, diamond, hash, esc, lum, contrast};
})();
