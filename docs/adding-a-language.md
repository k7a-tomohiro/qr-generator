# Adding a language

1. Copy `locales/en.js` to `locales/<code>.js` (e.g. `sv.js` for Swedish).
2. In the new file:
   - change `QRG.locales.en` to `QRG.locales['<code>']` (quotes are needed for codes with a hyphen, e.g. `'zh-TW'`)
   - set `name` (shown in the language menu), `htmlLang` (e.g. `sv`) and `numberLocale` (e.g. `sv-SE`)
   - for a right-to-left language, also set `dir: 'rtl'` (see `ar.js`). The CSS uses logical properties (`margin-inline-start`, …), so the layout mirrors automatically; use them in new CSS too
   - translate every value in `messages`. Keep `{placeholders}` such as `{n}` or `{format}` exactly as they are.
3. Load it in `index.html`, **before** `assets/js/i18n.js`:

   ```html
   <script defer src="locales/sv.js"></script>
   ```

4. Add the code to `ORDER` in `assets/js/i18n.js` to set its position in the menu. The language is also picked automatically for visitors whose browser language matches (exact tag, then the base language; `ALIASES` maps tags such as `zh-Hant` / `zh-HK` to `zh-TW`).
5. Optional: if the language needs its own font, add a rule to `assets/css/style.css`, e.g.
   `html:lang(sv) body{font-family:…}` (see the existing rules near the top). Scripts such as Arabic, Hindi and Thai must not get `letter-spacing`.
6. Open `index.html?lang=<code>` and check every section, including warnings, toasts and the logo upload messages.

Missing keys fall back to English, so a forgotten key shows up as English text. Make sure every language has the same keys as `en.js`.

When you add a key to `en.js` (a new text anywhere in the app), add it to all the other languages too.
