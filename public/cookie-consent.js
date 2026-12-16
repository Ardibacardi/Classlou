(function () {
  'use strict';
  if (window.ClasslouCookieConsent) return;
  var KEY = 'classlou_cookie_consent_v1';
  var choice = null;
  try { choice = localStorage.getItem(KEY); } catch (_) {
    try { choice = sessionStorage.getItem(KEY); } catch (_) { /* Keuze blijft deze pagina geldig. */ }
  }
  var loaded = false;
  var panel;
  var previousFocus;
  var trackPage = /^\/(?:index\.html|cito(?:-info|-betalen|-bevestiging)?\.html|succes\.html)?$/.test(location.pathname);

  function loadMarketing() {
    if (loaded || choice !== 'granted' || !trackPage) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', 'AW-17995144703');
    var google = document.createElement('script');
    google.async = true;
    google.src = 'https://www.googletagmanager.com/gtag/js?id=AW-17995144703';
    document.head.appendChild(google);

    if (!window.fbq) {
      var fbq = function () {
        if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
        else fbq.queue.push(arguments);
      };
      fbq.push = fbq;
      fbq.loaded = true;
      fbq.version = '2.0';
      fbq.queue = [];
      window.fbq = window._fbq = fbq;
      var meta = document.createElement('script');
      meta.async = true;
      meta.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(meta);
    }
    window.fbq('init', '1218821857138524');
    window.fbq('track', 'PageView');
  }

  function clearMarketingCookies() {
    var cookies = document.cookie.split(';');
    var host = location.hostname.split('.');
    var domains = [''];
    for (var i = 0; i < host.length - 1; i++) domains.push('.' + host.slice(i).join('.'));
    cookies.forEach(function (item) {
      var name = item.split('=')[0].trim();
      if (!/^(?:_fbp|_fbc|_ga(?:_.*)?|_gid|_gat(?:_.*)?|_gcl_.*)$/.test(name)) return;
      domains.forEach(function (domain) {
        document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax' + (domain ? '; domain=' + domain : '');
      });
    });
  }

  function save(next) {
    var wasGranted = choice === 'granted';
    choice = next;
    try { localStorage.setItem(KEY, next); } catch (_) {
      try { sessionStorage.setItem(KEY, next); } catch (_) { /* Keuze blijft deze pagina geldig. */ }
    }
    if (panel) panel.hidden = true;
    if (previousFocus && previousFocus.isConnected) previousFocus.focus();
    if (next === 'granted') loadMarketing();
    else {
      clearMarketingCookies();
      if (wasGranted || loaded) location.reload();
    }
  }

  function createPanel() {
    if (panel) return;
    var style = document.createElement('style');
    style.textContent = '#classlou-cookies{box-sizing:border-box;position:fixed;z-index:10000;bottom:16px;left:16px;right:16px;max-width:680px;margin:auto;padding:20px;border:1px solid #dcd7f7;border-radius:20px;background:#fff;color:#252239;box-shadow:0 6px 32px #29204b26;font:14px/1.5 system-ui,sans-serif}#classlou-cookies[hidden]{display:none}#classlou-cookies h2{margin:0 0 6px;font-size:17px;font-weight:700}#classlou-cookies p{margin:0 0 14px}#classlou-cookies a{color:#4f46e5;text-decoration:underline}#classlou-cookies .cookie-actions{display:flex;gap:10px}#classlou-cookies button{flex:1;cursor:pointer;border:1px solid #4f46e5;border-radius:10px;background:#fff;color:#4338ca;padding:10px 12px;font:600 14px/1.4 system-ui,sans-serif}#classlou-cookies button:hover{background:#f1edff}#classlou-cookies :focus-visible{outline:2px solid #4f46e5;outline-offset:3px}@media(max-width:480px){#classlou-cookies{bottom:8px;left:8px;right:8px;padding:14px}#classlou-cookies p{font-size:13px;margin-bottom:10px}}';
    document.head.appendChild(style);
    panel = document.createElement('section');
    panel.id = 'classlou-cookies';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'Cookievoorkeuren');
    panel.innerHTML = '<h2>Uw cookiekeuze</h2><p>We gebruiken Google en Meta om bezoek en advertenties te meten. Dat doen we alleen met uw toestemming. Zonder deze cookies kunt u zich gewoon aanmelden en betalen. <a href="/privacy.html#cookies">Meer over cookies</a>.</p><div class="cookie-actions"><button type="button" data-choice="denied">Weigeren</button><button type="button" data-choice="granted">Accepteren</button></div>';
    panel.addEventListener('click', function (event) {
      var button = event.target.closest('button[data-choice]');
      if (button) save(button.getAttribute('data-choice'));
    });
    document.body.appendChild(panel);
  }

  function open() {
    createPanel();
    previousFocus = document.activeElement;
    panel.hidden = false;
    panel.querySelector('button').focus();
  }

  window.ClasslouCookieConsent = { open: open };
  document.addEventListener('click', function (event) {
    if (event.target.closest('[data-cookie-settings]')) {
      event.preventDefault();
      open();
    }
  });
  window.addEventListener('storage', function (event) {
    if (event.key !== KEY) return;
    var previous = choice;
    choice = event.newValue;
    if (choice === 'granted') loadMarketing();
    else {
      clearMarketingCookies();
      if (loaded || previous === 'granted') location.reload();
    }
  });
  function ready() {
    loadMarketing();
    if (choice !== 'granted' && choice !== 'denied') createPanel();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
  else ready();
})();
