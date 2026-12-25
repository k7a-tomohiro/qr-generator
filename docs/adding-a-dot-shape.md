# Adding a dot shape

Dot (module) shapes are drawn in `buildSVG()` in `assets/js/render.js`.

1. **Draw the shape.** In the `/* modules */` section, add a branch for the new value:

   ```js
   } else if (shape === 'star'){
     for (let r=0;r<n;r++) for (let c=0;c<n;c++){
       if (!drawn(r,c)) continue;
       add(colorAt(r,c), /* SVG path data for the cell at x=c+m, y=r+m */);
     }
   }
   ```

   - `dark(r,c)`: whether a cell should be drawn. It excludes finder patterns, cells behind the logo and out-of-range cells.
   - `drawn(r,c)`: the same as `dark()`, minus the alignment-pattern cells that are drawn separately (see step 2).
   - `colorAt(r,c)`: the fill for the cell (solid, gradient or palette).
   - `add(fill, d)`: adds path data. Paths with the same fill are merged into one `<path>`.
   - One cell is 1 × 1 user unit. `+o.dotScale` and any new setting are available on `o`.
   - If sub-paths overlap, draw them **all clockwise**. With the nonzero fill rule, mixed directions turn overlaps into holes (see the `blob` shape).
2. **Check the alignment pattern.** By default (`separate` is true), the small square patterns inside the code are drawn as one solid shape. Decoders need this when dots are separated or only joined by thin bridges: the `blob` shape failed to decode in about half of the cases until it used solid alignment patterns. Only exclude your shape from `separate` if it draws solid runs of cells like `square` / `rounded`.
3. **Add the button** to the `data-seg="moduleShape"` group in `index.html`:

   ```html
   <button data-v="star" data-i18n="shape.star"></button>
   ```

   If the shape uses an existing slider, add it to that row's `data-show` (e.g. `data-show="moduleShape:dot,…,star"`).
   For a new slider, add a `DEFAULTS` entry in `config.js` and an input with `data-key="<setting>"`. Saving and loading work automatically.
4. **Add the label** `shape.star` (and labels for any new sliders) to every file in `locales/`.
5. **Test readability** with a real phone camera. Try short and long content (long content makes the dots small), the smallest and largest dot size, error correction M and H, and with and without a logo.
