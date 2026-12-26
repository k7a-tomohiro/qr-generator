/*
 * Modules — draws the QR code's dots (modules) and alignment patterns.
 * Each dot shape is one function in SHAPES. How to add a shape: docs/adding-a-dot-shape.md
 *
 *   QRG.modules.draw(ctx)                    draw every dark module in ctx.o.moduleShape
 *   QRG.modules.drawAlignments(aligns, ctx)  draw alignment patterns as one solid shape each
 *   QRG.modules.drawsSeparately(shape)       true if the shape needs solid alignment patterns
 *
 * ctx (built in render.js):
 *   n, m       module count and margin; one module is 1 × 1 user unit, cell (r, c) is at x = c+m, y = r+m
 *   o          settings (o.dotScale, o.roundness, …)
 *   dark(r,c)  whether a cell is drawn (excludes finder patterns, cells behind the logo and out-of-range cells)
 *   drawn(r,c) dark() minus the alignment-pattern cells, which drawAlignments() draws instead
 *   colorAt(r,c), add(fill, pathData)
 */
(function(){
'use strict';
const QRG = window.QRG = window.QRG || {};
const {f, rrect, circle, diamond, hash} = QRG.svg;

/* Square: joins horizontal runs of dark cells into one rectangle each (smaller SVG) */
function square({n, m, o, dark, colorAt, add}){
  for (let r = 0; r < n; r++){
    let c = 0;
    while (c < n){
      if (!dark(r, c)){ c++; continue; }
      const fill = colorAt(r, c);
      let len = 1;
      if (o.colorMode !== 'palette') while (dark(r, c+len)) len++;
      add(fill, `M${c+m} ${r+m}h${len}v1h${-len}Z`);
      c += len;
    }
  }
}

/* Amoeba: circles joined by necked bridges, webbed inner corners, merged 2×2 blocks.
   Every sub-path is drawn clockwise so overlaps union cleanly with the nonzero fill rule.
   Bridges and webs stay inside dark cells, so light-module centers are never covered. */
function blob({n, m, o, dark, colorAt, add}){
  const r0 = +o.dotScale / 2, neck = +o.blobNeck, wob = +o.blobWobble, k = 0.22;
  // Fixed salt: the shape does not change when the palette is shuffled
  const jit = (r, c, salt) => hash(r, c, 7919 + salt) - 0.5;
  const rad = (r, c) => Math.min(0.56, r0 * (1 + wob*0.5*jit(r, c, 0)));
  const neckH = (r, c, dir, ra, rb) => Math.min(ra, rb, Math.min(ra, rb) * neck * (1 + wob*0.8*jit(r, c, dir)));
  const neckAt = (r, c, dir) => 0.5 + wob*0.28*jit(r, c, dir+4); // waist position along the bridge
  const cw = (x, y, R) => `M${f(x-R)} ${f(y)}a${f(R)} ${f(R)} 0 1 1 ${f(2*R)} 0a${f(R)} ${f(R)} 0 1 1 ${f(-2*R)} 0Z`;

  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++){
    if (!dark(r, c)) continue;
    const x = c+m+0.5, y = r+m+0.5, ra = rad(r, c), fill = colorAt(r, c);
    add(fill, cw(x, y, ra));
    if (dark(r, c+1)){ // horizontal bridge
      const rb = rad(r, c+1), h = neckH(r, c, 1, ra, rb), x1 = x+1, xm = x + neckAt(r, c, 1);
      add(fill,
        `M${f(x)} ${f(y-ra)}` +
        `C${f(x+k)} ${f(y-ra)} ${f(xm-k)} ${f(y-h)} ${f(xm)} ${f(y-h)}` +
        `C${f(xm+k)} ${f(y-h)} ${f(x1-k)} ${f(y-rb)} ${f(x1)} ${f(y-rb)}` +
        `L${f(x1)} ${f(y+rb)}` +
        `C${f(x1-k)} ${f(y+rb)} ${f(xm+k)} ${f(y+h)} ${f(xm)} ${f(y+h)}` +
        `C${f(xm-k)} ${f(y+h)} ${f(x+k)} ${f(y+ra)} ${f(x)} ${f(y+ra)}Z`);
    }
    if (dark(r+1, c)){ // vertical bridge
      const rb = rad(r+1, c), h = neckH(r, c, 2, ra, rb), y1 = y+1, ym = y + neckAt(r, c, 2);
      add(fill,
        `M${f(x+ra)} ${f(y)}` +
        `C${f(x+ra)} ${f(y+k)} ${f(x+h)} ${f(ym-k)} ${f(x+h)} ${f(ym)}` +
        `C${f(x+h)} ${f(ym+k)} ${f(x+rb)} ${f(y1-k)} ${f(x+rb)} ${f(y1)}` +
        `L${f(x-rb)} ${f(y1)}` +
        `C${f(x-rb)} ${f(y1-k)} ${f(x-h)} ${f(ym+k)} ${f(x-h)} ${f(ym)}` +
        `C${f(x-h)} ${f(ym-k)} ${f(x-ra)} ${f(y+k)} ${f(x-ra)} ${f(y)}Z`);
    }
  }

  // 2×2 windows: fill solid blocks, web the inner corner of L-shapes
  const X = cc => cc+m+0.5, Y = rr => rr+m+0.5;
  for (let r = 0; r < n-1; r++) for (let c = 0; c < n-1; c++){
    const cells = [[r, c], [r, c+1], [r+1, c+1], [r+1, c]];
    const on = cells.map(([rr, cc]) => dark(rr, cc)), count = on.filter(Boolean).length;
    if (count === 4){
      add(colorAt(r, c), `M${f(X(c))} ${f(Y(r))}H${f(X(c+1))}V${f(Y(r+1))}H${f(X(c))}Z`);
    } else if (count === 3){
      const miss = on.indexOf(false), corner = cells[(miss+2) % 4];
      const C = [X(corner[1]), Y(corner[0])];
      let P1 = [X(cells[(miss+1) % 4][1]), Y(cells[(miss+1) % 4][0])];
      let P2 = [X(cells[(miss+3) % 4][1]), Y(cells[(miss+3) % 4][0])];
      if ((P1[0]-C[0])*(P2[1]-C[1]) - (P1[1]-C[1])*(P2[0]-C[0]) < 0) [P1, P2] = [P2, P1]; // keep clockwise
      const t = neck * 0.85 * (1 + wob*0.5*jit(r, c, 3));
      const Q = [C[0] + ((P1[0]+P2[0])/2 - C[0])*t, C[1] + ((P1[1]+P2[1])/2 - C[1])*t];
      add(colorAt(corner[0], corner[1]),
        `M${f(C[0])} ${f(C[1])}L${f(P1[0])} ${f(P1[1])}Q${f(Q[0])} ${f(Q[1])} ${f(P2[0])} ${f(P2[1])}Z`);
    }
  }
}

/* Horizontal / vertical lines: joins runs of dark cells into rounded bars */
function lines({n, m, o, drawn, colorAt, add}){
  const H = o.moduleShape === 'hline';
  const s = +o.dotScale, g = (1-s)/2, rad = s/2, R4 = [rad, rad, rad, rad];
  for (let a = 0; a < n; a++){
    let b = 0;
    while (b < n){
      const rr = H ? a : b, cc = H ? b : a;
      if (!drawn(rr, cc)){ b++; continue; }
      let len = 1;
      while (H ? drawn(a, b+len) : drawn(b+len, a)) len++;
      add(colorAt(rr, cc), H ? rrect(b+m+g, a+m+g, len-2*g, s, R4)
                             : rrect(a+m+g, b+m+g, s, len-2*g, R4));
      b += len;
    }
  }
}

/* One shape per cell: rounded (connected), dot, diamond, tile */
function cells({n, m, o, dark, drawn, colorAt, add}){
  const shape = o.moduleShape, s = +o.dotScale;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++){
    if (!drawn(r, c)) continue;
    const x = c+m, y = r+m;
    let d;
    if (shape === 'rounded'){
      // Round only the outer corners, so neighboring cells join smoothly
      const R = +o.roundness;
      const tp = dark(r-1, c), bt = dark(r+1, c), l = dark(r, c-1), rt = dark(r, c+1);
      d = rrect(x, y, 1, 1, [(!tp&&!l) ? R : 0, (!tp&&!rt) ? R : 0, (!bt&&!rt) ? R : 0, (!bt&&!l) ? R : 0]);
    } else if (shape === 'dot'){
      d = circle(x+0.5, y+0.5, s/2);
    } else if (shape === 'diamond'){
      d = diamond(x+0.5, y+0.5, s/2*1.08);
    } else { // tile
      const g = (1-s)/2, R = o.roundness*s;
      d = rrect(x+g, y+g, s, s, [R, R, R, R]);
    }
    add(colorAt(r, c), d);
  }
}

const SHAPES = {square, blob, hline: lines, vline: lines, rounded: cells, dot: cells, diamond: cells, tile: cells};

function draw(ctx){
  (SHAPES[ctx.o.moduleShape] || cells)(ctx);
}

/* Shapes that draw solid runs of cells (square / rounded) keep their own alignment patterns.
   Others need solid ones: separated dots, and even the necked bridges of 'blob', made decoders
   miss the alignment pattern (verified with jsQR). */
const drawsSeparately = shape => !(shape === 'square' || shape === 'rounded');

/* Alignment patterns (5×5), in a shape matching the finder patterns.
   The "A" prefix on the fill key draws them with fill-rule="evenodd" (see render.js). */
function drawAlignments(aligns, {m, o, colorAt, add}){
  const s = +o.dotScale;
  for (const [r, c] of aligns){
    const x = c+m-2, y = r+m-2;
    let d;
    if (o.moduleShape === 'dot' || o.eyeOuter === 'circle'){
      d = circle(x+2.5, y+2.5, 2.5) + circle(x+2.5, y+2.5, 1.5) + circle(x+2.5, y+2.5, 0.5*Math.max(s, 0.8));
    } else if (o.eyeOuter === 'square'){
      d = rrect(x, y, 5, 5, [0,0,0,0]) + rrect(x+1, y+1, 3, 3, [0,0,0,0]) + rrect(x+2, y+2, 1, 1, [0,0,0,0]);
    } else {
      d = rrect(x, y, 5, 5, [1.5,1.5,1.5,1.5]) + rrect(x+1, y+1, 3, 3, [0.8,0.8,0.8,0.8]) + circle(x+2.5, y+2.5, 0.5);
    }
    add('A' + colorAt(r, c), d);
  }
}

QRG.modules = {draw, drawAlignments, drawsSeparately};
})();
