/*
 * Render — turns settings into an SVG string. No DOM access.
 *
 *   QRG.render.buildSVG(settings, {qr, logo, size, idPrefix, overlays, overlayColor, t})
 *     qr       : result of makeQR() (optional; built from settings when omitted)
 *     logo     : uploaded image {href, w, h} or null
 *     overlays : preview-only guides ['zone','margin','bg','grad']
 *   returns {svg, n, version, logo}
 */
(function(){
'use strict';
const QRG = window.QRG = window.QRG || {};

/* ---------------- geometry helpers ---------------- */
const f = n => +n.toFixed(3);
function rrect(x,y,w,h,r){ // r = [tl,tr,br,bl]
  const [tl,tr,br,bl] = r.map(v=>Math.max(0,Math.min(v,w/2,h/2)));
  let d = `M${f(x+tl)} ${f(y)}H${f(x+w-tr)}`;
  if (tr) d += `A${f(tr)} ${f(tr)} 0 0 1 ${f(x+w)} ${f(y+tr)}`;
  d += `V${f(y+h-br)}`;
  if (br) d += `A${f(br)} ${f(br)} 0 0 1 ${f(x+w-br)} ${f(y+h)}`;
  d += `H${f(x+bl)}`;
  if (bl) d += `A${f(bl)} ${f(bl)} 0 0 1 ${f(x)} ${f(y+h-bl)}`;
  d += `V${f(y+tl)}`;
  if (tl) d += `A${f(tl)} ${f(tl)} 0 0 1 ${f(x+tl)} ${f(y)}`;
  return d + 'Z';
}
function circle(cx,cy,r){ return `M${f(cx-r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2*r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2*r)} 0Z`; }
function diamond(cx,cy,r){ return `M${f(cx)} ${f(cy-r)}L${f(cx+r)} ${f(cy)}L${f(cx)} ${f(cy+r)}L${f(cx-r)} ${f(cy)}Z`; }
function hash(r,c,seed){
  let h = Math.imul(r+1,73856093) ^ Math.imul(c+1,19349663) ^ Math.imul(seed,83492791);
  h = Math.imul(h ^ (h>>>13), 0x5bd1e995); h ^= h>>>15;
  return (h>>>0)/4294967296;
}
function esc(s){ return String(s).replace(/[&<>"]/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch])); }

/* ---------------- color helpers ---------------- */
function lum(hex){
  const v = hex.replace('#','');
  const rgb = [0,2,4].map(i=>parseInt(v.substr(i,2),16)/255).map(c=>c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4));
  return 0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2];
}
const contrast = (a,b) => { const A=lum(a),B=lum(b); return (Math.max(A,B)+0.05)/(Math.min(A,B)+0.05); };

/* Alignment pattern centers per version (index = version) */
const ALIGN_POS = [[],[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]];

/* ---------------- QR encoding ---------------- */
qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
function makeQR(text, ecc){
  const qr = qrcode(0, ecc);
  qr.addData(text || ' ', 'Byte');
  qr.make();
  return qr;
}

/* ---------------- preview-only guides ---------------- */
function overlaySvg(types, g){
  if (!types || !types.length) return '';
  const {logo, T, m, n, bgR, gradGeom, o, OV, t} = g;
  const sw = T/220, dash = `${f(T/70)} ${f(T/120)}`;
  const label = (x, y, text, anchor='start') =>
    `<text x="${f(x)}" y="${f(y)}" font-size="${f(T/28)}" font-family="sans-serif" font-weight="700" text-anchor="${anchor}" fill="${OV}" stroke="#fff" stroke-width="${f(T/160)}" paint-order="stroke">${esc(text)}</text>`;
  let out = '';
  for (const type of types){
    if (type === 'zone' && logo){ // logo clear space
      const zone = logo.r
        ? `<circle cx="${f(logo.cx)}" cy="${f(logo.cy)}" r="${f(logo.r)}"/>`
        : `<rect x="${f(logo.px)}" y="${f(logo.py)}" width="${f(logo.pw)}" height="${f(logo.ph)}"/>`;
      out += `<g stroke="${OV}" stroke-width="${f(sw*1.6)}" stroke-dasharray="${dash}">${zone}</g>` +
        `<rect x="${f(logo.x)}" y="${f(logo.y)}" width="${f(logo.lw)}" height="${f(logo.lh)}" stroke="${OV}" stroke-opacity="0.55" stroke-width="${f(sw)}"/>`;
    }
    if (type === 'margin'){ // quiet zone
      if (m > 0){
        out += `<path fill="${OV}" fill-opacity="0.14" fill-rule="evenodd" d="M0 0H${T}V${T}H0ZM${m} ${m}V${m+n}H${m+n}V${m}Z"/>` +
          `<rect x="${m}" y="${m}" width="${n}" height="${n}" stroke="${OV}" stroke-width="${f(sw*1.4)}" stroke-dasharray="${dash}"/>` +
          label(T/2, m/2 + T/80, t('overlay.margin', {n:m}), 'middle');
      } else {
        out += `<rect x="0" y="0" width="${T}" height="${T}" stroke="${OV}" stroke-width="${f(sw*2)}"/>` + label(T/2, T/22, t('overlay.noMargin'), 'middle');
      }
    }
    if (type === 'bg'){ // background outline vs. original square
      out += `<rect x="0" y="0" width="${T}" height="${T}" stroke="${OV}" stroke-opacity="0.4" stroke-width="${f(sw)}"/>` +
        `<path d="${rrect(0,0,T,T,[bgR,bgR,bgR,bgR])}" stroke="${OV}" stroke-width="${f(sw*1.8)}" stroke-dasharray="${dash}"/>`;
    }
    if (type === 'grad' && gradGeom){ // gradient direction
      const dot = (x,y,c) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(T/45)}" fill="${c}" stroke="#fff" stroke-width="${f(sw*1.5)}"/>`;
      if (gradGeom.type === 'linear'){
        const {x1,y1,x2,y2} = gradGeom, ang = Math.atan2(y2-y1, x2-x1), L = T/22;
        const hx = x2 - Math.cos(ang)*T/40, hy = y2 - Math.sin(ang)*T/40;
        const p1 = [hx - Math.cos(ang-0.45)*L, hy - Math.sin(ang-0.45)*L], p2 = [hx - Math.cos(ang+0.45)*L, hy - Math.sin(ang+0.45)*L];
        const arrow = `M${f(x1)} ${f(y1)}L${f(hx)} ${f(hy)}M${f(p1[0])} ${f(p1[1])}L${f(hx)} ${f(hy)}L${f(p2[0])} ${f(p2[1])}`;
        out += dot(x1,y1,o.g1) + dot(x2,y2,o.g2) +
          `<g stroke="#fff" stroke-width="${f(sw*5)}" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"><path d="${arrow}"/></g>` +
          `<g stroke="${OV}" stroke-width="${f(sw*2.2)}" stroke-linecap="round" stroke-linejoin="round"><path d="${arrow}"/></g>` +
          label(T/2, T - m/2 + T/80, `${o.gradAngle}°`, 'middle');
      } else {
        const {cx,cy,r} = gradGeom;
        out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" stroke="${OV}" stroke-width="${f(sw*1.8)}" stroke-dasharray="${dash}"/>` +
          dot(cx,cy,o.g1) + dot(cx + r*Math.SQRT1_2, cy - r*Math.SQRT1_2, o.g2);
      }
    }
  }
  return `<g fill="none" pointer-events="none">${out}</g>`;
}

/* ---------------- main ---------------- */
function buildSVG(o, opt={}){
  const idp = opt.idPrefix || 'q';
  const qr = opt.qr || makeQR(o.text, o.ecc);
  const n = qr.getModuleCount();
  const m = +o.margin;
  const T = n + 2*m;
  const palette = [o.pal0,o.pal1,o.pal2,o.pal3];
  const inFinder = (r,c) => (r<7&&c<7)||(r<7&&c>=n-7)||(r>=n-7&&c<7);

  /* logo area */
  let logo = null;
  const img = o.logo === 'custom' ? opt.logo : null;
  if (img){
    const aspect = img.w/img.h, size = o.logoSize * n;
    // "Logo size" is the length of the logo's longer side, regardless of backdrop shape
    const lw = aspect >= 1 ? size : size*aspect, lh = aspect >= 1 ? size/aspect : size;
    const cx = m + n/2, cy = m + n/2, pad = +o.logoPad;
    logo = {cx,cy,lw,lh,pad, x:cx-lw/2, y:cy-lh/2};
    if (o.plate === 'circle'){ logo.r = Math.hypot(lw, lh)/2 + pad; }
    else { logo.px = logo.x - pad; logo.py = logo.y - pad; logo.pw = lw + 2*pad; logo.ph = lh + 2*pad; }
  }
  const hidden = (r,c) => {
    if (!logo || !o.excavate) return false;
    const x = c + m, y = r + m, e = 0.08;
    if (logo.r){
      const nx = Math.max(x, Math.min(logo.cx, x+1)), ny = Math.max(y, Math.min(logo.cy, y+1));
      return Math.hypot(nx-logo.cx, ny-logo.cy) < logo.r - e;
    }
    return x+1 > logo.px+e && x < logo.px+logo.pw-e && y+1 > logo.py+e && y < logo.py+logo.ph-e;
  };
  const dark = (r,c) => r>=0 && c>=0 && r<n && c<n && qr.isDark(r,c) && !inFinder(r,c) && !hidden(r,c);

  /* Alignment patterns: drawn as one solid shape unless modules form solid runs (square / rounded).
     Needed for 'blob' too: necked bridges made decoders miss the alignment pattern (verified with jsQR). */
  const shape = o.moduleShape;
  const separate = !(shape === 'square' || shape === 'rounded');
  const aligns = [];
  const alignMask = new Set();
  if (separate){
    const P = ALIGN_POS[(n-17)/4] || [];
    for (const r of P) for (const c of P){
      if ((r===6&&c===6)||(r===6&&c===n-7)||(r===n-7&&c===6)) continue;
      if (hidden(r,c)) continue;
      aligns.push([r,c]);
      for (let i=-2;i<=2;i++) for (let j=-2;j<=2;j++) alignMask.add((r+i)*n+(c+j));
    }
  }
  const drawn = (r,c) => dark(r,c) && !alignMask.has(r*n+c);

  /* fill */
  const defs = [];
  let solidFill = o.fg;
  let gradGeom = null;
  if (o.colorMode === 'gradient'){
    if (o.gradType === 'radial'){
      gradGeom = {type:'radial', cx:T/2, cy:T/2, r:n*0.72};
      defs.push(`<radialGradient id="${idp}g" gradientUnits="userSpaceOnUse" cx="${T/2}" cy="${T/2}" r="${f(n*0.72)}"><stop offset="0" stop-color="${o.g1}"/><stop offset="1" stop-color="${o.g2}"/></radialGradient>`);
    } else {
      const a = (o.gradAngle-90) * Math.PI/180, h = n/2;
      const dx = Math.cos(a)*h, dy = Math.sin(a)*h;
      gradGeom = {type:'linear', x1:T/2-dx, y1:T/2-dy, x2:T/2+dx, y2:T/2+dy};
      defs.push(`<linearGradient id="${idp}g" gradientUnits="userSpaceOnUse" x1="${f(T/2-dx)}" y1="${f(T/2-dy)}" x2="${f(T/2+dx)}" y2="${f(T/2+dy)}"><stop offset="0" stop-color="${o.g1}"/><stop offset="1" stop-color="${o.g2}"/></linearGradient>`);
    }
    solidFill = `url(#${idp}g)`;
  }
  const colorAt = (r,c) => o.colorMode==='palette' ? palette[Math.floor(hash(r,c,o.seed)*palette.length)] : solidFill;

  /* modules */
  const groups = new Map();
  const add = (fill, d) => { if(!groups.has(fill)) groups.set(fill, []); groups.get(fill).push(d); };
  const s = +o.dotScale;

  if (shape === 'square'){
    for (let r=0;r<n;r++){
      let c=0;
      while (c<n){
        if (!dark(r,c)){ c++; continue; }
        const fill = colorAt(r,c); let len = 1;
        if (o.colorMode !== 'palette') while (dark(r,c+len)) len++;
        add(fill, `M${c+m} ${r+m}h${len}v1h${-len}Z`);
        c += len;
      }
    }
  } else if (shape === 'blob'){
    /* Amoeba: circles joined by necked bridges, webbed inner corners, merged 2×2 blocks.
       Every sub-path is drawn clockwise so overlaps union cleanly with the nonzero fill rule.
       Bridges and webs stay inside dark cells, so light-module centers are never covered. */
    const r0 = s/2, neck = +o.blobNeck, wob = +o.blobWobble, k = 0.22;
    const jit = (r,c,salt) => hash(r,c,7919+salt) - 0.5; // fixed salt: shape doesn't change on palette shuffle
    const rad = (r,c) => Math.min(0.56, r0 * (1 + wob*0.5*jit(r,c,0)));
    const neckH = (r,c,dir,ra,rb) => Math.min(ra, rb, Math.min(ra,rb) * neck * (1 + wob*0.8*jit(r,c,dir)));
    const neckAt = (r,c,dir) => 0.5 + wob*0.28*jit(r,c,dir+4); // waist position along the bridge
    const cw = (x,y,R) => `M${f(x-R)} ${f(y)}a${f(R)} ${f(R)} 0 1 1 ${f(2*R)} 0a${f(R)} ${f(R)} 0 1 1 ${f(-2*R)} 0Z`;
    for (let r=0;r<n;r++) for (let c=0;c<n;c++){
      if (!dark(r,c)) continue;
      const x=c+m+0.5, y=r+m+0.5, ra=rad(r,c), fill=colorAt(r,c);
      add(fill, cw(x,y,ra));
      if (dark(r,c+1)){ // horizontal bridge
        const rb=rad(r,c+1), h=neckH(r,c,1,ra,rb), x1=x+1, xm=x+neckAt(r,c,1);
        add(fill, `M${f(x)} ${f(y-ra)}C${f(x+k)} ${f(y-ra)} ${f(xm-k)} ${f(y-h)} ${f(xm)} ${f(y-h)}C${f(xm+k)} ${f(y-h)} ${f(x1-k)} ${f(y-rb)} ${f(x1)} ${f(y-rb)}` +
                  `L${f(x1)} ${f(y+rb)}C${f(x1-k)} ${f(y+rb)} ${f(xm+k)} ${f(y+h)} ${f(xm)} ${f(y+h)}C${f(xm-k)} ${f(y+h)} ${f(x+k)} ${f(y+ra)} ${f(x)} ${f(y+ra)}Z`);
      }
      if (dark(r+1,c)){ // vertical bridge
        const rb=rad(r+1,c), h=neckH(r,c,2,ra,rb), y1=y+1, ym=y+neckAt(r,c,2);
        add(fill, `M${f(x+ra)} ${f(y)}C${f(x+ra)} ${f(y+k)} ${f(x+h)} ${f(ym-k)} ${f(x+h)} ${f(ym)}C${f(x+h)} ${f(ym+k)} ${f(x+rb)} ${f(y1-k)} ${f(x+rb)} ${f(y1)}` +
                  `L${f(x-rb)} ${f(y1)}C${f(x-rb)} ${f(y1-k)} ${f(x-h)} ${f(ym+k)} ${f(x-h)} ${f(ym)}C${f(x-h)} ${f(ym-k)} ${f(x-ra)} ${f(y+k)} ${f(x-ra)} ${f(y)}Z`);
      }
    }
    // 2×2 windows: fill solid blocks, web the inner corner of L-shapes
    for (let r=0;r<n-1;r++) for (let c=0;c<n-1;c++){
      const cells = [[r,c],[r,c+1],[r+1,c+1],[r+1,c]];
      const on = cells.map(([rr,cc])=>dark(rr,cc)), count = on.filter(Boolean).length;
      const X = cc => cc+m+0.5, Y = rr => rr+m+0.5;
      if (count === 4){
        add(colorAt(r,c), `M${f(X(c))} ${f(Y(r))}H${f(X(c+1))}V${f(Y(r+1))}H${f(X(c))}Z`);
      } else if (count === 3){
        const miss = on.indexOf(false), corner = cells[(miss+2)%4];
        let p1 = cells[(miss+1)%4], p2 = cells[(miss+3)%4];
        const C = [X(corner[1]), Y(corner[0])];
        let P1 = [X(p1[1]), Y(p1[0])], P2 = [X(p2[1]), Y(p2[0])];
        if ((P1[0]-C[0])*(P2[1]-C[1]) - (P1[1]-C[1])*(P2[0]-C[0]) < 0) [P1, P2] = [P2, P1]; // keep clockwise
        const t = neck * 0.85 * (1 + wob*0.5*jit(r,c,3));
        const Q = [C[0] + ((P1[0]+P2[0])/2 - C[0])*t, C[1] + ((P1[1]+P2[1])/2 - C[1])*t];
        add(colorAt(corner[0],corner[1]), `M${f(C[0])} ${f(C[1])}L${f(P1[0])} ${f(P1[1])}Q${f(Q[0])} ${f(Q[1])} ${f(P2[0])} ${f(P2[1])}Z`);
      }
    }
  } else if (shape === 'hline' || shape === 'vline'){
    const H = shape==='hline';
    const g = (1-s)/2;
    for (let a=0;a<n;a++){
      let b=0;
      while (b<n){
        const rr = H?a:b, cc = H?b:a;
        if (!drawn(rr,cc)){ b++; continue; }
        let len=1;
        while (H ? drawn(a,b+len) : drawn(b+len,a)) len++;
        const fill = colorAt(rr,cc), rad = s/2;
        add(fill, H ? rrect(b+m+g, a+m+g, len-2*g, s, [rad,rad,rad,rad])
                    : rrect(a+m+g, b+m+g, s, len-2*g, [rad,rad,rad,rad]));
        b += len;
      }
    }
  } else {
    for (let r=0;r<n;r++) for (let c=0;c<n;c++){
      if (!drawn(r,c)) continue;
      const x=c+m, y=r+m, fill=colorAt(r,c);
      let d;
      if (shape === 'rounded'){
        const R = +o.roundness;
        const tp=dark(r-1,c), bt=dark(r+1,c), l=dark(r,c-1), rt=dark(r,c+1);
        d = rrect(x,y,1,1,[(!tp&&!l)?R:0,(!tp&&!rt)?R:0,(!bt&&!rt)?R:0,(!bt&&!l)?R:0]);
      } else if (shape === 'dot'){
        d = circle(x+0.5,y+0.5,s/2);
      } else if (shape === 'diamond'){
        d = diamond(x+0.5,y+0.5,s/2*1.08);
      } else { // tile
        const g=(1-s)/2, R=o.roundness*s;
        d = rrect(x+g,y+g,s,s,[R,R,R,R]);
      }
      add(fill, d);
    }
  }

  for (const [r,c] of aligns){
    const x=c+m-2, y=r+m-2, fill=colorAt(r,c);
    let d;
    if (shape==='dot' || o.eyeOuter==='circle') d = circle(x+2.5,y+2.5,2.5) + circle(x+2.5,y+2.5,1.5) + circle(x+2.5,y+2.5,0.5*Math.max(s,0.8));
    else if (o.eyeOuter==='square') d = rrect(x,y,5,5,[0,0,0,0]) + rrect(x+1,y+1,3,3,[0,0,0,0]) + rrect(x+2,y+2,1,1,[0,0,0,0]);
    else d = rrect(x,y,5,5,[1.5,1.5,1.5,1.5]) + rrect(x+1,y+1,3,3,[0.8,0.8,0.8,0.8]) + circle(x+2.5,y+2.5,0.5);
    add('A'+fill, d);
  }

  /* finder patterns */
  const eyes = [[0,0],[0,n-7],[n-7,0]];
  const outerD = (x,y) => {
    switch (o.eyeOuter){
      case 'rounded': return rrect(x,y,7,7,[2.2,2.2,2.2,2.2]) + rrect(x+1,y+1,5,5,[1.3,1.3,1.3,1.3]);
      case 'circle':  return circle(x+3.5,y+3.5,3.5) + circle(x+3.5,y+3.5,2.5);
      case 'leaf':    return rrect(x,y,7,7,[3.5,0.6,3.5,0.6]) + rrect(x+1,y+1,5,5,[2.5,0.3,2.5,0.3]);
      default:        return rrect(x,y,7,7,[0,0,0,0]) + rrect(x+1,y+1,5,5,[0,0,0,0]);
    }
  };
  const innerD = (x,y) => {
    switch (o.eyeInner){
      case 'rounded': return rrect(x,y,3,3,[0.9,0.9,0.9,0.9]);
      case 'circle':  return circle(x+1.5,y+1.5,1.5);
      case 'leaf':    return rrect(x,y,3,3,[1.5,0.25,1.5,0.25]);
      case 'diamond': return diamond(x+1.5,y+1.5,1.75);
      default:        return rrect(x,y,3,3,[0,0,0,0]);
    }
  };
  const eyeSvg = eyes.map(([r,c],i)=>{
    const x=c+m, y=r+m;
    let oc = o.eyeOuterColor, ic = o.eyeInnerColor;
    if (o.eyeFollow){
      if (o.colorMode==='palette'){ oc = palette[(i+o.seed)%4]; ic = palette[(i+o.seed+1)%4]; }
      else oc = ic = solidFill;
    }
    return `<path fill="${oc}" fill-rule="evenodd" d="${outerD(x,y)}"/><path fill="${ic}" d="${innerD(x+2,y+2)}"/>`;
  }).join('');

  /* background */
  const bgR = o.bgRadius * T;
  const bgSvg = o.transparent ? '' :
    (bgR>0 ? `<path fill="${o.bg}" d="${rrect(0,0,T,T,[bgR,bgR,bgR,bgR])}"/>` : `<rect width="${T}" height="${T}" fill="${o.bg}"/>`);

  /* logo */
  let logoSvg = '';
  if (logo){
    const plateFill = o.plateFill === 'bg' ? (o.transparent ? 'none' : o.bg)
                    : o.plateFill === 'custom' ? o.plateColor : 'none';
    if (o.plate !== 'none' && plateFill !== 'none'){
      if (o.plate === 'circle') logoSvg += `<path fill="${plateFill}" d="${circle(logo.cx,logo.cy,logo.r)}"/>`;
      else {
        const pr = o.plate==='rounded' ? Math.min(logo.pw,logo.ph)*0.22 : 0;
        logoSvg += `<path fill="${plateFill}" d="${rrect(logo.px,logo.py,logo.pw,logo.ph,[pr,pr,pr,pr])}"/>`;
      }
    }
    logoSvg += `<image href="${img.href}" x="${f(logo.x)}" y="${f(logo.y)}" width="${f(logo.lw)}" height="${f(logo.lh)}" preserveAspectRatio="xMidYMid meet"/>`;
  }

  const paths = [...groups].map(([key,ds])=> key[0]==='A'
    ? `<path fill="${key.slice(1)}" fill-rule="evenodd" d="${ds.join('')}"/>`
    : `<path fill="${key}" d="${ds.join('')}"/>`).join('');
  const size = opt.size ? ` width="${opt.size}" height="${opt.size}"` : '';
  const crisp = shape==='square' ? ' shape-rendering="crispEdges"' : '';
  const overlay = overlaySvg(opt.overlays, {logo, T, m, n, bgR, gradGeom, o, OV: opt.overlayColor || '#db2777', t: opt.t || (k => k)});
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${T} ${T}"${size}>` +
    (defs.length?`<defs>${defs.join('')}</defs>`:'') +
    bgSvg + `<g${crisp}>${paths}</g>` + eyeSvg + logoSvg + overlay + `</svg>`;
  return {svg, n, version: (n-17)/4, logo};
}

QRG.render = {buildSVG, makeQR, lum, contrast, esc};
})();
