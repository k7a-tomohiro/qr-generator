# QR Code Generator

**<https://k7a-tomohiro.github.io/qr-generator/>**

A browser-based QR code generator with full design control: dot and finder shapes, solid / gradient / palette colors, logo images, and PNG / JPEG / WebP / SVG export.

- **No server, no build step.** Everything runs in the browser; content and logo images never leave your device.
- **Languages:** English (default), 日本語, 中文（简体）, Español. Switch from the menu in the header, or link to a language with `?lang=ja` / `zh` / `es`.
- Settings are kept in `localStorage` and can be exported / imported as JSON.
- Optional Google Analytics 4. It is off by default; see [Google Analytics](docs/google-analytics.md).

---

![screencapture.png](./screencapture.png)

---

## Usage

Open `index.html` in a browser. It works directly from the file system as well as from any static host.

## Maintenance

- [Project structure](docs/project-structure.md)
- [Adding a language](docs/adding-a-language.md)
- [Adding a design preset](docs/adding-a-preset.md)
- [Adding a dot shape](docs/adding-a-dot-shape.md)
- [Updating the QR library](docs/updating-the-qr-library.md)
- [Google Analytics](docs/google-analytics.md)

## Credits

- QR code encoding: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase (MIT License). The license notice is kept in `assets/js/vendor/qrcode.js`.
- "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.
