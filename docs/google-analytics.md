# Google Analytics

Google Analytics 4 is optional and **off by default**. When it is off, no external script is loaded.

## Enabling

1. Create a GA4 property and a *Web* data stream, then copy its Measurement ID (`G-XXXXXXXXXX`).
2. In `assets/js/analytics.js`, set it:

   ```js
   const GA_MEASUREMENT_ID = 'G-XXXXXXXXXX';
   ```

3. Deploy. GA is skipped when the page is opened via `file://`.

To disable it again, set the ID back to `''`.

## What is sent

| Event          | Parameters                                  |
| -------------- | ------------------------------------------- |
| `page_view`    | Sent automatically by GA                    |
| `qr_download`  | `format`: `png` / `jpg` / `webp` / `svg`    |

QR content, file names and logo images are never sent.

## Adding an event

Call `QRG.track(name, params)` from a file in `assets/js/app/` (the download event is in `app/export.js`). It is a no-op when GA is disabled.

```js
window.QRG.track('preset_apply', {preset: 'dots'});
```

Do not put user input (QR text, file names) in the parameters.

## Privacy

If you enable GA, mention it in your site's privacy policy, and add a cookie-consent mechanism where your audience's laws require it (e.g. the EU under GDPR).
