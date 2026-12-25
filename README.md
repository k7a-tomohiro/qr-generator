# QR Code Generator

A browser-based QR code generator with full design control: dot and finder shapes, solid / gradient / palette colors, logo images, and PNG / JPEG / WebP / SVG export.

- **No server, no build step.** Everything runs in the browser; content and logo images never leave your device.
- **Languages:** English (default), 日本語, 中文（简体）, Español. Switch from the menu in the header, or link to a language with `?lang=ja` / `zh` / `es`.
- Settings are kept in `localStorage` and can be exported / imported as JSON.
- Optional Google Analytics 4. It is off by default; see [Google Analytics](docs/google-analytics.md).

## Usage

Open `index.html` in a browser. It works directly from the file system as well as from any static host.

### GitHub Pages

Settings → Pages → *Deploy from a branch* → `main` / `(root)`.

## Project structure

```txt
index.html              Markup only. Texts are i18n keys (data-i18n="…")
assets/
  css/style.css         Styles
  icon.svg              Header icon / favicon
  js/
    vendor/qrcode.js    QR encoder (Kazuhiko Arase, MIT)
    analytics.js        Optional Google Analytics (Measurement ID goes here)
    i18n.js             Language detection, switching and t() lookup
    config.js           Defaults, color palettes, design presets
    render.js           Settings → SVG (no DOM access)
    app.js              UI state, events, persistence, export
locales/
  en.js                 English — default and fallback; defines every key
  ja.js  zh.js  es.js   Other languages
docs/
  *.md                  How-to guides (see Maintenance)
```

Scripts are plain (non-module) files loaded with `defer`, so the page also works when opened via `file://`.

## Maintenance

- [Adding a language](docs/adding-a-language.md)
- [Adding a design preset](docs/adding-a-preset.md)
- [Adding a dot shape](docs/adding-a-dot-shape.md)
- [Updating the QR library](docs/updating-the-qr-library.md)
- [Google Analytics](docs/google-analytics.md)

## Credits

- QR code encoding: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase (MIT License). The license notice is kept in `assets/js/vendor/qrcode.js`.
- "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.
