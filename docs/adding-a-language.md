# Adding a language

1. Copy `locales/en.js` to `locales/<code>.js` (e.g. `fr.js`).
2. In the new file:
   - change `QRG.locales.en` to `QRG.locales.<code>`
   - set `name` (shown in the language menu), `htmlLang` (e.g. `fr`) and `numberLocale` (e.g. `fr-FR`)
   - translate every value in `messages`. Keep `{placeholders}` such as `{n}` or `{format}` exactly as they are.
3. Load it in `index.html`, **before** `assets/js/i18n.js`:

   ```html
   <script defer src="locales/fr.js"></script>
   ```

4. Optional: add the code to `ORDER` in `assets/js/i18n.js` to set its position in the menu.
5. Optional: if the language needs its own font, add a rule to `assets/css/style.css`, e.g.
   `html:lang(fr) body{font-family:…}` (see the existing `zh` rule).
6. Open `index.html?lang=<code>` and check every section, including warnings, toasts and the logo upload messages.

Missing keys fall back to English, so a forgotten key shows up as English text. Make sure every language has the same keys as `en.js`.
