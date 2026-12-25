/*
 * App — UI state, event handling, persistence and export.
 * Depends on: QRG.i18n (i18n.js), QRG.config (config.js), QRG.render (render.js)
 */
(function(){
'use strict';
const {t, i18n, config, render: R} = window.QRG;
const {DEFAULTS, KEEP_KEYS, PRESETS, pal} = config;

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const nf = n => n.toLocaleString(i18n.numberLocale);
const styleBase = () => { const b = Object.assign({}, DEFAULTS); KEEP_KEYS.forEach(k=>delete b[k]); return b; };

/* ---------------- state (shared by all languages) ---------------- */
const STORE_KEY = config.id + '-settings-v3';
const LOGO_STORE_KEY = config.id + '-custom-logo-v1';
let S = Object.assign({}, DEFAULTS);
try { Object.assign(S, JSON.parse(localStorage.getItem(STORE_KEY) || '{}')); } catch(e){}
let customLogo = null; // {href, w, h, name, bytes, type}
try { customLogo = JSON.parse(localStorage.getItem(LOGO_STORE_KEY) || 'null'); } catch(e){}
const normalize = () => { if (S.logo !== 'custom') S.logo = 'none'; };
normalize();

function save(){ try{ localStorage.setItem(STORE_KEY, JSON.stringify(S)); }catch(e){} }
function saveCustomLogo(){
  try {
    if (customLogo) localStorage.setItem(LOGO_STORE_KEY, JSON.stringify(customLogo));
    else localStorage.removeItem(LOGO_STORE_KEY);
  } catch(e){ toast(t('logoFile.saveFailed')); }
}

/* ---------------- QR cache ---------------- */
let cachedQR = null, cachedKey = '';
function getQR(){
  const key = S.ecc + '\u0000' + S.text;
  if (key !== cachedKey){ cachedQR = R.makeQR(S.text, S.ecc); cachedKey = key; }
  return cachedQR;
}
const build = (o, opt) => R.buildSVG(o, Object.assign({logo: customLogo, overlayColor: config.overlayColor, t}, opt));

/* ---------------- controls ---------------- */
function syncControls(){
  updateFormatUI();
  $$('[data-key]').forEach(el=>{
    const k = el.dataset.key;
    if (el.type === 'checkbox') el.checked = !!S[k];
    else el.value = S[k];
  });
  $$('[data-seg]').forEach(seg=>{
    seg.querySelectorAll('button').forEach(b=>b.classList.toggle('on', b.dataset.v === S[seg.dataset.seg]));
  });
  updateVisibility();
}
function updateVisibility(){
  const test = spec => spec.split(';').every(part=>{
    const [k,vals] = part.split(':');
    return vals.split(',').includes(String(S[k]));
  });
  $$('[data-show],[data-hide]').forEach(el=>{
    const show = !el.dataset.show || test(el.dataset.show);
    const hide = !!el.dataset.hide && test(el.dataset.hide);
    el.classList.toggle('hidden', !show || hide);
  });
  $$('[data-out]').forEach(el=>{
    const k = el.dataset.out, v = S[k];
    el.textContent = k==='gradAngle' ? v+'°' : (k==='logoSize'||k==='bgRadius') ? Math.round(v*100)+'%' : k==='margin' ? v : (+v).toFixed(2);
  });
}

/* ---------------- byte counter ---------------- */
const MAX_BYTES = {L:2953, M:2331, Q:1663, H:1273}; // version 40, byte mode
const RECOMMENDED_BYTES = 300;
const byteLength = s => new TextEncoder().encode(s).length;
function updateByteCounter(){
  const used = byteLength(S.text), max = MAX_BYTES[S.ecc];
  const box = $('.bytes');
  const over = used > max, mid = !over && used > RECOMMENDED_BYTES;
  box.classList.toggle('over', over); box.classList.toggle('mid', mid);
  $('#byteBar').style.width = Math.min(100, used/max*100) + '%';
  $('#byteCount').textContent = t('bytes.count', {used:nf(used), max:nf(max), ecc:S.ecc});
  $('#byteHint').textContent = over ? t('bytes.over', {n:nf(used-max)})
    : mid ? t('bytes.mid', {n:RECOMMENDED_BYTES})
    : t('bytes.left', {n:nf(max-used)});
}

/* ---------------- preview guides (shown while adjusting, hidden 1.5 s later) ---------------- */
const OVERLAY_OF = {logoSize:'zone', logoPad:'zone', plate:'zone', margin:'margin', bgRadius:'bg', gradAngle:'grad', gradType:'grad'};
const overlayUntil = {};
let overlayTimer = null;
function flashOverlay(key){
  const type = OVERLAY_OF[key]; if (!type) return;
  overlayUntil[type] = Date.now() + 1500;
  clearTimeout(overlayTimer);
  overlayTimer = setTimeout(()=>renderPreview(), 1550);
}
function activeOverlays(){
  const now = Date.now();
  const list = Object.keys(overlayUntil).filter(k => overlayUntil[k] > now);
  if (S.showZone && !list.includes('zone')) list.push('zone');
  if (list.includes('grad') && S.colorMode !== 'gradient') list.splice(list.indexOf('grad'),1);
  return list;
}

/* ---------------- rendering ---------------- */
function renderPreview(){
  updateByteCounter();
  let res;
  try { res = build(S, {qr:getQR(), idPrefix:'pv', overlays: activeOverlays()}); }
  catch(e){
    $('#preview').innerHTML = '';
    $('#info').textContent = '';
    $('#warnings').innerHTML = `<div class="warn">${R.esc(t('error.tooLong'))}</div>`;
    return;
  }
  $('#preview').innerHTML = res.svg;
  $('#info').innerHTML = [t('info.version', {v:res.version, n:res.n}), `${nf(byteLength(S.text))} bytes`, t('info.ecc', {ecc:S.ecc})]
    .map(s=>`<span>${R.esc(s)}</span>`).join('');
  $('#warnings').innerHTML = warnings(res).map(w=>`<div class="warn">${R.esc(w)}</div>`).join('');
  save();
}
function renderPresets(){
  const qr = (()=>{ try{ return getQR(); }catch(e){ return null; } })();
  const box = $('#presets');
  box.innerHTML = '';
  PRESETS.forEach((p,i)=>{
    const b = document.createElement('button');
    b.className = 'preset';
    b.type = 'button';
    let svg = '';
    if (qr) try { svg = build(Object.assign({}, S, styleBase(), p.s), {qr, idPrefix:'ps'+i}).svg; } catch(e){}
    b.innerHTML = `<span class="thumb">${svg}</span>${R.esc(t(p.name))}`;
    b.onclick = () => {
      Object.assign(S, styleBase(), p.s);
      syncControls(); renderPreview();
      $$('.preset').forEach(x=>x.classList.remove('on')); b.classList.add('on');
    };
    box.appendChild(b);
  });
}
let timer = null;
function schedule(full){
  clearTimeout(timer);
  timer = setTimeout(()=>{ renderPreview(); if (full) renderPresets(); }, 60);
}

function warnings(res){
  const {lum, contrast} = R;
  const w = [];
  const bg = S.transparent ? '#ffffff' : S.bg;
  let fgs = S.colorMode==='solid' ? [S.fg] : S.colorMode==='gradient' ? [S.g1,S.g2] : [S.pal0,S.pal1,S.pal2,S.pal3];
  if (!S.eyeFollow) fgs = fgs.concat([S.eyeOuterColor, S.eyeInnerColor]);
  const minC = Math.min(...fgs.map(c=>contrast(c,bg)));
  if (fgs.some(c=>lum(c) > lum(bg))) w.push(t('warn.inverted'));
  if (minC < 3) w.push(t('warn.contrast', {min:minC.toFixed(1)}));
  if (res.logo){
    if (S.excavate){
      const area = res.logo.r ? Math.PI*res.logo.r*res.logo.r : res.logo.pw*res.logo.ph;
      const pct = area/(res.n*res.n)*100;
      const cap = {L:7,M:15,Q:25,H:30}[S.ecc];
      if (pct > cap*0.6) w.push(t('warn.logoCover', {pct:pct.toFixed(0), ecc:S.ecc, cap}));
    }
    const half = res.logo.r || Math.max(res.logo.pw, res.logo.ph)/2;
    if (half > res.n/2 - 8) w.push(t('warn.logoFinder'));
  }
  if (!S.transparent && S.bgRadius > 0 && S.margin < S.bgRadius*(S.margin*2+res.n)*0.3) w.push(t('warn.bgRadius'));
  if (S.margin < 2) w.push(t('warn.margin'));
  if (S.transparent && fgs.some(c=>lum(c) > 0.6)) w.push(t('warn.transparentLight'));
  return w;
}

/* ---------------- input events ---------------- */
$$('[data-key]').forEach(el=>{
  const handler = () => {
    const k = el.dataset.key;
    const v = el.type==='checkbox' ? el.checked : el.type==='range'||el.type==='number' ? +el.value : el.value;
    if (k === 'exportSize' && (!v || v < 1)) return;
    S[k] = v;
    $$('.preset').forEach(x=>x.classList.remove('on'));
    updateVisibility();
    if (k === 'text' || k === 'ecc') updateByteCounter();
    flashOverlay(k);
    schedule(k === 'text' || k === 'ecc');
  };
  el.addEventListener('input', handler);
  el.addEventListener('change', handler);
});
$$('[data-seg]').forEach(seg=>{
  seg.addEventListener('click', e=>{
    const b = e.target.closest('button'); if (!b) return;
    S[seg.dataset.seg] = b.dataset.v;
    $$('.preset').forEach(x=>x.classList.remove('on'));
    flashOverlay(seg.dataset.seg);
    syncControls(); schedule(seg.dataset.seg === 'logo');
  });
});
$('#shuffle').onclick = () => { S.seed = (S.seed % 9973) + 1; renderPreview(); };
$$('#palPresets button').forEach(b=>b.onclick = () => { Object.assign(S, pal(b.dataset.pal)); syncControls(); renderPreview(); });
$$('[data-size]').forEach(b=>b.onclick = () => { S.exportSize = +b.dataset.size; syncControls(); save(); });

/* ---------------- logo upload ---------------- */
const MAX_LOGO_BYTES = 2*1024*1024;
const LOGO_TYPES = ['image/png','image/jpeg','image/svg+xml','image/webp','image/gif'];
const fmtBytes = n => n < 1024 ? n+' B' : n < 1048576 ? (n/1024).toFixed(0)+' KB' : (n/1048576).toFixed(1)+' MB';
function logoError(msg){ const el = $('#logoError'); el.textContent = msg || ''; el.classList.toggle('hidden', !msg); }
function updateLogoUI(){
  $('#dropEmpty').classList.toggle('hidden', !!customLogo);
  $('#dropFilled').classList.toggle('hidden', !customLogo);
  if (!customLogo) return;
  $('#logoThumb').src = customLogo.href;
  $('#logoName').textContent = customLogo.name || t('logoFile.image');
  const isSvg = customLogo.type === 'image/svg+xml';
  const notes = [[isSvg ? 'SVG' : (customLogo.type||'').replace('image/','').toUpperCase(),
    `${customLogo.w}×${customLogo.h}${isSvg ? t('logoFile.ratio') : 'px'}`, fmtBytes(customLogo.bytes||0)].join(t('logoFile.sep'))];
  if (!isSvg && Math.min(customLogo.w, customLogo.h) < 200) notes.push(t('logoFile.lowRes'));
  const ar = customLogo.w/customLogo.h;
  if (ar > 2.5 || ar < 0.4) notes.push(t('logoFile.aspect'));
  $('#logoMeta').innerHTML = notes.map(R.esc).join('<br>');
}
function svgSize(text){
  const el = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
  if (!el || el.nodeName.toLowerCase() !== 'svg') return null;
  const vb = (el.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(Number);
  if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) return {w:Math.round(vb[2]), h:Math.round(vb[3])};
  const w = parseFloat(el.getAttribute('width')), h = parseFloat(el.getAttribute('height'));
  return (w > 0 && h > 0) ? {w:Math.round(w), h:Math.round(h)} : {w:1, h:1};
}
async function loadLogoFile(file){
  logoError('');
  if (!file) return;
  const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);
  const type = isSvg ? 'image/svg+xml' : file.type;
  if (!LOGO_TYPES.includes(type)){ logoError(t('logoFile.badType', {name:file.name})); return; }
  if (file.size > MAX_LOGO_BYTES){ logoError(t('logoFile.tooBig', {size:fmtBytes(file.size)})); return; }
  let dims = null;
  if (isSvg){
    dims = svgSize(await file.text());
    if (!dims){ logoError(t('logoFile.badSvg')); return; }
  }
  const href = await new Promise(res=>{ const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(null); r.readAsDataURL(file); });
  if (!href){ logoError(t('logoFile.readFailed')); return; }
  const img = new Image();
  img.onload = () => {
    if (!dims) dims = {w:img.naturalWidth||1, h:img.naturalHeight||1};
    customLogo = {href, w:dims.w, h:dims.h, name:file.name, bytes:file.size, type};
    S.logo = 'custom'; saveCustomLogo(); syncControls(); updateLogoUI(); renderPreview(); renderPresets();
    toast(t('logoFile.loaded'));
  };
  img.onerror = () => logoError(t('logoFile.loadFailed'));
  img.src = href;
}
$('#logoFile').addEventListener('change', e=>{ loadLogoFile(e.target.files[0]); e.target.value = ''; });
$('#pickLogo').onclick = $('#changeLogo').onclick = () => $('#logoFile').click();
$('#removeLogo').onclick = () => { customLogo = null; saveCustomLogo(); logoError(''); updateLogoUI(); renderPreview(); renderPresets(); };
const drop = $('#drop');
['dragenter','dragover'].forEach(type=>drop.addEventListener(type, e=>{ e.preventDefault(); drop.classList.add('over'); }));
['dragleave','drop'].forEach(type=>drop.addEventListener(type, e=>{ e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e=>{ loadLogoFile(e.dataTransfer.files[0]); });
// Stop the browser from opening an image dropped outside the drop zone
['dragover','drop'].forEach(type=>window.addEventListener(type, e=>{ if (!drop.contains(e.target)) e.preventDefault(); }));

/* ---------------- settings export / import / reset ---------------- */
const SETTINGS_VERSION = 1;
$('#exportSettings').onclick = () => {
  const data = {app:config.id, version:SETTINGS_VERSION, exportedAt:new Date().toISOString(),
                settings:Object.assign({}, S), customLogo: customLogo || null};
  download(new Blob([JSON.stringify(data, null, 2)], {type:'application/json'}), `${fileBase()}-settings.json`);
  toast(t('settings.exported'));
};
$('#importSettings').onclick = () => $('#settingsFile').click();
const isColor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
function sanitizeSettings(src){
  const out = {}, skipped = [];
  for (const [k, def] of Object.entries(DEFAULTS)){
    if (!(k in src)) continue;
    const v = src[k];
    const ok = isColor(def) ? isColor(v)
             : typeof def === 'number' ? (typeof v === 'number' && isFinite(v))
             : typeof v === typeof def;
    if (ok) out[k] = v; else skipped.push(k);
  }
  return {out, skipped};
}
function sanitizeLogo(l){
  if (!l || typeof l !== 'object') return null;
  if (typeof l.href !== 'string' || !/^data:image\/(png|jpeg|svg\+xml|webp|gif)[;,]/.test(l.href)) return null;
  if (!(l.w > 0 && l.h > 0)) return null;
  return {href:l.href, w:+l.w, h:+l.h, name:String(l.name||''), bytes:+l.bytes||0, type:String(l.type||'')};
}
$('#settingsFile').addEventListener('change', async e=>{
  const file = e.target.files[0]; e.target.value = '';
  if (!file) return;
  let data;
  try { data = JSON.parse(await file.text()); }
  catch(err){ toast(t('settings.badJson')); return; }
  if (!data || data.app !== config.id || typeof data.settings !== 'object'){ toast(t('settings.wrongApp')); return; }
  const {out, skipped} = sanitizeSettings(data.settings);
  S = Object.assign({}, DEFAULTS, out);
  customLogo = sanitizeLogo(data.customLogo);
  normalize();
  saveCustomLogo(); updateLogoUI(); logoError('');
  syncControls(); renderPreview(); renderPresets();
  toast(skipped.length ? t('settings.importedPartial', {n:skipped.length}) : t('settings.imported'));
});
$('#reset').onclick = () => {
  if (!confirm(t('settings.resetConfirm'))) return;
  S = Object.assign({}, DEFAULTS, {text:S.text}); customLogo = null;
  saveCustomLogo(); updateLogoUI(); logoError(''); syncControls(); renderPreview(); renderPresets();
  toast(t('settings.resetDone'));
};

/* ---------------- export ---------------- */
function exportSize(){ return Math.max(16, Math.min(8192, Math.round(+S.exportSize || 1024))); }
function fileBase(){ return (S.filename || DEFAULTS.filename).replace(/[\\/:*?"<>|]/g,'_'); }
function download(blob, name){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
}
const FORMATS = {
  png:  {mime:'image/png',     ext:'png',  label:'PNG'},
  jpeg: {mime:'image/jpeg',    ext:'jpg',  label:'JPEG'},
  webp: {mime:'image/webp',    ext:'webp', label:'WebP'},
  svg:  {mime:'image/svg+xml', ext:'svg',  label:'SVG'},
};
const currentFormat = () => S.exportFormat in FORMATS ? S.exportFormat : 'png';
function updateFormatUI(){
  const key = currentFormat();
  $('#download').textContent = t('export.download', {format:FORMATS[key].label});
  $('#formatNote').textContent = t('format.' + key);
}
function rasterBlob(mime='image/png'){
  const size = exportSize();
  const {svg} = build(S, {qr:getQR(), size, idPrefix:'ex'});
  return new Promise((resolve, reject)=>{
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = size;
      const ctx = cv.getContext('2d');
      if (mime === 'image/jpeg'){ ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, size, size); }
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, size, size);
      cv.toBlob(b => {
        if (!b) return reject(new Error('toBlob failed'));
        if (b.type !== mime) return reject(new Error('unsupported'));
        resolve(b);
      }, mime, 0.95);
    };
    img.onerror = reject;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}
$('#download').onclick = async () => {
  const fm = FORMATS[currentFormat()];
  try {
    if (fm.ext === 'svg'){
      const {svg} = build(S, {qr:getQR(), size:exportSize(), idPrefix:'ex'});
      download(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n'+svg], {type:fm.mime}), `${fileBase()}.svg`);
    } else {
      download(await rasterBlob(fm.mime), `${fileBase()}_${exportSize()}px.${fm.ext}`);
    }
    if (window.QRG.track) window.QRG.track('qr_download', {format: fm.ext});
  } catch(e){
    toast(t(e && e.message === 'unsupported' ? 'export.unsupported' : 'export.failed', {format:fm.label}));
  }
};
$('#copyPng').onclick = async () => {
  try {
    await navigator.clipboard.write([new ClipboardItem({'image/png': rasterBlob('image/png')})]);
    toast(t('export.copied'));
  } catch(e){ toast(t('export.copyUnsupported')); }
};
let toastTimer;
function toast(msg){
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>el.classList.remove('show'), 1800);
}

/* ---------------- language ---------------- */
i18n.mountSwitcher($('#lang'));
document.addEventListener('qrg:langchange', () => {
  $('#lang').value = i18n.lang;
  updateFormatUI(); updateLogoUI(); renderPreview(); renderPresets();
});

/* ---------------- start ---------------- */
$('#text').placeholder = DEFAULTS.text;
updateLogoUI();
syncControls(); renderPreview(); renderPresets();
window.qrApp = {buildSVG: (o, opt) => build(o, opt), makeQR: R.makeQR, PRESETS, DEFAULTS};
})();
