/*
 * Finders — the three 7×7 finder patterns ("corner eyes").
 *
 *   QRG.finders.svg({n, m, o, palette, solidFill})   SVG markup for the three eyes
 *
 * Shapes: o.eyeOuter (square / rounded / circle / leaf), o.eyeInner (square / rounded / circle / leaf / diamond).
 * Colors: o.eyeOuterColor / o.eyeInnerColor, or the dot fill when o.eyeFollow is on.
 */
(function(){
'use strict';
const QRG = window.QRG = window.QRG || {};
const {rrect, circle, diamond} = QRG.svg;

/* Outer ring: a 7×7 shape minus a 5×5 hole (drawn with fill-rule="evenodd") */
function outerPath(shape, x, y){
  switch (shape){
    case 'rounded': return rrect(x, y, 7, 7, [2.2,2.2,2.2,2.2]) + rrect(x+1, y+1, 5, 5, [1.3,1.3,1.3,1.3]);
    case 'circle':  return circle(x+3.5, y+3.5, 3.5) + circle(x+3.5, y+3.5, 2.5);
    case 'leaf':    return rrect(x, y, 7, 7, [3.5,0.6,3.5,0.6]) + rrect(x+1, y+1, 5, 5, [2.5,0.3,2.5,0.3]);
    default:        return rrect(x, y, 7, 7, [0,0,0,0]) + rrect(x+1, y+1, 5, 5, [0,0,0,0]);
  }
}

/* Inner 3×3 center */
function innerPath(shape, x, y){
  switch (shape){
    case 'rounded': return rrect(x, y, 3, 3, [0.9,0.9,0.9,0.9]);
    case 'circle':  return circle(x+1.5, y+1.5, 1.5);
    case 'leaf':    return rrect(x, y, 3, 3, [1.5,0.25,1.5,0.25]);
    case 'diamond': return diamond(x+1.5, y+1.5, 1.75);
    default:        return rrect(x, y, 3, 3, [0,0,0,0]);
  }
}

function svg({n, m, o, palette, solidFill}){
  const corners = [[0, 0], [0, n-7], [n-7, 0]];   // top-left, top-right, bottom-left
  return corners.map(([r, c], i) => {
    const x = c+m, y = r+m;
    let oc = o.eyeOuterColor, ic = o.eyeInnerColor;
    if (o.eyeFollow){
      if (o.colorMode === 'palette'){ oc = palette[(i+o.seed) % 4]; ic = palette[(i+o.seed+1) % 4]; }
      else oc = ic = solidFill;
    }
    return `<path fill="${oc}" fill-rule="evenodd" d="${outerPath(o.eyeOuter, x, y)}"/>` +
           `<path fill="${ic}" d="${innerPath(o.eyeInner, x+2, y+2)}"/>`;
  }).join('');
}

QRG.finders = {svg};
})();
