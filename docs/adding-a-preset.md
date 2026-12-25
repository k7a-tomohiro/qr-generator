# Adding a design preset

1. Add an entry to `PRESETS` in `assets/js/config.js`:

   ```js
   {name:'preset.forest', s:{moduleShape:'dot', dotScale:0.9, colorMode:'solid', fg:'#166534', eyeOuter:'circle', eyeInner:'circle', eyeFollow:true}},
   ```

   - `name` is an i18n key.
   - `s` only needs the settings that differ from `DEFAULTS`. When a preset is applied, the style settings are reset to `DEFAULTS` first and then `s` is applied.
   - Settings listed in `KEEP_KEYS` (content, logo image, output size, file name, …) are never changed by presets.
2. Add `'preset.forest'` to every file in `locales/`.
3. Open the page, select the preset and scan the result with a phone camera.

Keep enough contrast between the dots and the background (the app warns below 3:1).
