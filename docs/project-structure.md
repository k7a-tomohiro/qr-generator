# Project structure

```txt
index.html                Markup only. Texts are i18n keys (data-i18n="…")
assets/
  css/style.css           Styles. Accent colors are in :root at the top; each section has a heading comment
  icon.svg                Header icon / favicon
  js/
    vendor/qrcode.js      QR encoder (Kazuhiko Arase, MIT). Do not edit
    analytics.js          Optional Google Analytics (Measurement ID goes here)
    i18n.js               Language detection, switching and t() lookup

    config.js             Named colors, color palettes, default settings (the list of every setting)
    presets.js            Design presets

    render/               Settings → SVG (no DOM access)
      svg-utils.js          Small shape and color helpers (rounded rectangle, circle, contrast ratio, …)
      qr-encode.js          Calls the QR library; alignment-pattern position table
      modules.js            Drawing for each dot shape (one function per shape)
      finders.js            The corner finder patterns ("eyes")
      overlay.js            Preview-only guides (logo clear space, quiet zone, …)
      render.js             Puts the parts together into one SVG (buildSVG)

    app/                  The UI
      state.js              Current settings, the uploaded logo, saving, shared helpers
      controls.js           Keeps the form and the settings in sync; handles input
      preview.js            Preview, byte counter, when guides are shown, preset thumbnails
      warnings.js           Warnings under the preview (readability)
      logo-upload.js        Logo image upload
      settings-file.js      Settings export / import / reset
      export.js             PNG / JPEG / WebP / SVG download, copy to clipboard
      main.js               Language switching and start-up (loaded last)
locales/
  en.js                   English — default and fallback; defines every key
  ja.js  zh.js  es.js     Other languages
docs/
  *.md                    How-to guides (listed in the README under Maintenance)
```

## How the scripts are loaded

Scripts are plain (non-module) files, so the page also works when opened via `file://`. `analytics.js` loads first in `<head>`; the others are loaded with `defer` in the order of the `<script>` tags in `index.html`.

The files share names under `window.QRG`:

| Name | Defined in |
| --- | --- |
| `QRG.t` / `QRG.i18n` | i18n.js |
| `QRG.config` | config.js (`PRESETS` is filled by presets.js) |
| `QRG.svg` / `QRG.qr` / `QRG.modules` / `QRG.finders` / `QRG.overlay` / `QRG.render` | the files in render/ |
| `QRG.app` | created in app/state.js; the other app/ files add functions to it |

Each file uses names from files loaded **before** it. When you add a file, put its `<script>` tag before the files that use it.

Inside app/, files refer to each other only when a function is called (for example `A.renderPreview()`), so their order does not matter, with two exceptions: `state.js` comes first and `main.js` (start-up) comes last.

## Where to make common changes

| Task | Files |
| --- | --- |
| Add or change a preset | `assets/js/presets.js` and `preset.*` in `locales/*.js` ([guide](adding-a-preset.md)) |
| Change palettes or named colors | `COLORS` / `PALETTES` in `assets/js/config.js` |
| Change the initial settings | `DEFAULTS` in `assets/js/config.js` |
| Change the UI accent colors | `:root` in `assets/css/style.css` |
| Change texts | `locales/*.js` (all four languages) |
| Change a warning | `assets/js/app/warnings.js` and `warn.*` in `locales/*.js` |
| Add a dot shape | `assets/js/render/modules.js` ([guide](adding-a-dot-shape.md)) |
| Add a finder-pattern shape | `assets/js/render/finders.js` and `data-seg="eyeOuter"` / `"eyeInner"` in `index.html` |
