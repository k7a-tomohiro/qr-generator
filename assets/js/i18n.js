/*
 * i18n — loads the message tables registered by locales/*.js and applies them.
 *
 *   QRG.t('key', {param: value})   look up a message ("{param}" placeholders are replaced)
 *   QRG.i18n.set('ja')             switch language in place (fires 'qrg:langchange')
 *   QRG.i18n.apply(root)           fill [data-i18n], [data-i18n-title], [data-i18n-aria]
 *
 * Language priority: ?lang= in the URL > last choice (localStorage) > DEFAULT_LANG.
 */
(function(){
'use strict';
const QRG = window.QRG = window.QRG || {};
const LOCALES = QRG.locales || {};
const DEFAULT_LANG = 'en';
const STORE_KEY = 'qrg-lang';
const ORDER = ['en', 'ja', 'zh', 'es'];
const available = ORDER.filter(c => LOCALES[c]).concat(Object.keys(LOCALES).filter(c => !ORDER.includes(c)));

let lang = DEFAULT_LANG;

function t(key, params){
  const msg = (LOCALES[lang] && LOCALES[lang].messages[key]) ?? LOCALES[DEFAULT_LANG].messages[key] ?? key;
  return params ? msg.replace(/\{(\w+)\}/g, (m, k) => k in params ? params[k] : m) : msg;
}

function apply(root = document){
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
}

function applyDocument(){
  const loc = LOCALES[lang];
  document.documentElement.lang = loc.htmlLang;
  document.title = t('app.title');
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.content = t('app.description');
  apply();
}

function set(code, {persist = true} = {}){
  if (!LOCALES[code]) code = DEFAULT_LANG;
  lang = code;
  if (persist){
    try { localStorage.setItem(STORE_KEY, code); } catch(e){}
    // Keep the URL shareable (?lang=xx). Not available for file:// in some browsers.
    try {
      const url = new URL(location.href);
      if (code === DEFAULT_LANG) url.searchParams.delete('lang'); else url.searchParams.set('lang', code);
      history.replaceState(null, '', url);
    } catch(e){}
  }
  applyDocument();
  document.dispatchEvent(new CustomEvent('qrg:langchange', {detail: {lang}}));
}

function initial(){
  const q = new URLSearchParams(location.search).get('lang');
  if (q && LOCALES[q]) return q;
  try { const s = localStorage.getItem(STORE_KEY); if (s && LOCALES[s]) return s; } catch(e){}
  return DEFAULT_LANG;
}

function mountSwitcher(select){
  select.innerHTML = available.map(c => `<option value="${c}" lang="${LOCALES[c].htmlLang}">${LOCALES[c].name}</option>`).join('');
  select.value = lang;
  select.addEventListener('change', () => set(select.value));
}

lang = initial();
QRG.t = t;
QRG.i18n = {
  t, apply, set, mountSwitcher, available,
  get lang(){ return lang; },
  get numberLocale(){ return LOCALES[lang].numberLocale; },
};
applyDocument();
})();
