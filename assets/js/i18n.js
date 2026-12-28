/*
 * i18n — loads the message tables registered by locales/*.js and applies them.
 *
 *   QRG.t('key', {param: value})   look up a message ("{param}" placeholders are replaced)
 *   QRG.i18n.set('ja')             switch language in place (fires 'qrg:langchange')
 *   QRG.i18n.apply(root)           fill [data-i18n], [data-i18n-title], [data-i18n-aria]
 *
 * Language priority: ?lang= in the URL > last choice (localStorage) > browser languages > DEFAULT_LANG.
 * A locale may set dir: 'rtl' (e.g. Arabic); it is applied to <html dir>.
 */
(function(){
'use strict';
const QRG = window.QRG = window.QRG || {};
const LOCALES = QRG.locales || {};
const DEFAULT_LANG = 'en';
const STORE_KEY = 'qrg-lang';
// Order in the language menu
const ORDER = ['en', 'ja', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'pl', 'nl', 'tr',
  'ar', 'hi', 'id', 'vi', 'th'];
// Browser language tags that map to a locale other than their base language
const ALIASES = {'zh-hant': 'zh-TW', 'zh-tw': 'zh-TW', 'zh-hk': 'zh-TW', 'zh-mo': 'zh-TW'};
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
  document.documentElement.dir = loc.dir || 'ltr';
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
  return fromBrowser() || DEFAULT_LANG;
}

// First browser language we have a locale for: exact tag, alias (zh-Hant → zh-TW), then base language
function fromBrowser(){
  const tags = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
  for (const tag of tags){
    const lower = String(tag).toLowerCase();
    const exact = Object.keys(LOCALES).find(c => c.toLowerCase() === lower);
    if (exact) return exact;
    const alias = Object.keys(ALIASES).find(a => lower === a || lower.startsWith(a + '-'));
    if (alias && LOCALES[ALIASES[alias]]) return ALIASES[alias];
    const base = lower.split('-')[0];
    if (LOCALES[base]) return base;
  }
  return null;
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
