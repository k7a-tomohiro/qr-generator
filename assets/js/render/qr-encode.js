/*
 * QR encode — wraps the QR library (vendor/qrcode.js).
 *
 *   QRG.qr.make(text, ecc)       encode text (UTF-8, byte mode) with error correction L / M / Q / H
 *   QRG.qr.alignmentCenters(n)   alignment pattern centers (row / column indexes) for a code of n×n modules
 */
(function(){
'use strict';
const QRG = window.QRG = window.QRG || {};

qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

function make(text, ecc){
  const qr = qrcode(0, ecc);   // 0 = choose the smallest version that fits
  qr.addData(text || ' ', 'Byte');
  qr.make();
  return qr;
}

/* Alignment pattern center positions per version (index = version, from the QR code specification) */
const ALIGN_POS = [
  [], [],
  [6,18], [6,22], [6,26], [6,30], [6,34],                                   // 2–6
  [6,22,38], [6,24,42], [6,26,46], [6,28,50], [6,30,54], [6,32,58], [6,34,62], // 7–13
  [6,26,46,66], [6,26,48,70], [6,26,50,74], [6,30,54,78],                   // 14–17
  [6,30,56,82], [6,30,58,86], [6,34,62,90],                                 // 18–20
  [6,28,50,72,94], [6,26,50,74,98], [6,30,54,78,102], [6,28,54,80,106],     // 21–24
  [6,32,58,84,110], [6,30,58,86,114], [6,34,62,90,118],                     // 25–27
  [6,26,50,74,98,122], [6,30,54,78,102,126], [6,26,52,78,104,130],          // 28–30
  [6,30,56,82,108,134], [6,34,60,86,112,138], [6,30,58,86,114,142],         // 31–33
  [6,34,62,90,118,146],                                                     // 34
  [6,30,54,78,102,126,150], [6,24,50,76,102,128,154],                       // 35–36
  [6,28,54,80,106,132,158], [6,32,58,84,110,136,162],                       // 37–38
  [6,26,54,82,110,138,166], [6,30,58,86,114,142,170],                       // 39–40
];

const alignmentCenters = n => ALIGN_POS[(n-17)/4] || [];

QRG.qr = {make, alignmentCenters};
})();
