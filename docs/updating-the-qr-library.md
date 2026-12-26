# Updating the QR library

`assets/js/vendor/qrcode.js` is `qrcode.js` from [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase (MIT License). Do not edit it directly.

1. Download the new `qrcode.js` from the repository (`js/qrcode.js`) and replace `assets/js/vendor/qrcode.js`.
2. Keep the license header at the top of the file.
3. Check that the API used by `assets/js/render/qr-encode.js` (and `render/render.js`) is unchanged:
   - `qrcode(typeNumber, errorCorrectionLevel)` (called with `0` = automatic version)
   - `qr.addData(text, 'Byte')`, `qr.make()`
   - `qr.getModuleCount()`, `qr.isDark(row, col)`
   - `qrcode.stringToBytesFuncs['UTF-8']` (used to encode text as UTF-8)
4. Open the page and scan codes with a phone camera. Include text with non-ASCII characters (e.g. Japanese) and long content.
