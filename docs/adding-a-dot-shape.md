# Adding a dot shape

Dot (module) shapes are drawn in `assets/js/render/modules.js`. Each shape is one function, linked to its setting value (`moduleShape`) in the `SHAPES` table.

1. **Draw the shape.** Add a function and register it in `SHAPES`:

   ```js
   function star({n, m, o, drawn, colorAt, add}){
     for (let r = 0; r < n; r++) for (let c = 0; c < n; c++){
       if (!drawn(r, c)) continue;
       add(colorAt(r, c), /* SVG path data for the cell at x = c+m, y = r+m */);
     }
   }

   const SHAPES = {square, blob, …, star};
   ```

   Shape helpers (`rrect`, `circle`, `diamond`, …) are in `render/svg-utils.js`.

   - `dark(r,c)`: whether a cell should be drawn. It excludes finder patterns, cells behind the logo and out-of-range cells.
   - `drawn(r,c)`: the same as `dark()`, minus the alignment-pattern cells that are drawn separately (see step 2).
   - `colorAt(r,c)`: the fill for the cell (solid, gradient or palette).
   - `add(fill, d)`: adds path data. Paths with the same fill are merged into one `<path>`.
   - One cell is 1 × 1 user unit. Settings are on `o` (e.g. `+o.dotScale`), including any new one you add.
   - If sub-paths overlap, draw them **all clockwise**. With the nonzero fill rule, mixed directions turn overlaps into holes (see the `blob` shape).
2. **Check the alignment pattern.** By default (`drawsSeparately()` returns true), the small square patterns inside the code are drawn as one solid shape. Decoders need this when dots are separated or only joined by thin bridges: the `blob` shape failed to decode in about half of the cases until it used solid alignment patterns. Only make `drawsSeparately()` return false for your shape if it draws solid runs of cells like `square` / `rounded`.
3. **Add the button** to the `data-seg="moduleShape"` group in `index.html`:

   ```html
   <button data-v="star" data-i18n="shape.star"></button>
   ```

   - If the shape uses an existing slider, add it to that row's `data-show` (e.g. `data-show="moduleShape:dot,…,star"`).
   - For a new slider, add a `DEFAULTS` entry (with a comment) in `config.js` and an input with `data-key="<setting>"`. Saving and loading work automatically.
4. **Add the label** `shape.star` (and labels for any new sliders) to every file in `locales/`.
5. **Test readability** with a real phone camera. Try short and long content (long content makes the dots small), the smallest and largest dot size, error correction M and H, and with and without a logo.
