/*
 * Analytics — optional Google Analytics 4.
 * Set GA_MEASUREMENT_ID to your "G-XXXXXXXXXX" ID to enable it.
 * Leave it empty to load nothing (no requests, no cookies).
 *
 * Only page views and the export format are sent. QR content, file names
 * and logo images are never sent.
 */
(function(){
'use strict';
const GA_MEASUREMENT_ID = 'G-NJLW9ZBDBK';

const QRG = window.QRG = window.QRG || {};
QRG.track = function(){};   // no-op unless GA is enabled

if (!/^G-[A-Z0-9]+$/.test(GA_MEASUREMENT_ID)) return;
if (location.protocol === 'file:') return;  // GA does not work from file://

window.dataLayer = window.dataLayer || [];
function gtag(){ window.dataLayer.push(arguments); }
gtag('js', new Date());
gtag('config', GA_MEASUREMENT_ID);

const s = document.createElement('script');
s.async = true;
s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_MEASUREMENT_ID);
document.head.appendChild(s);

QRG.track = function(name, params){
  try { gtag('event', name, params || {}); } catch(e){}
};
})();
