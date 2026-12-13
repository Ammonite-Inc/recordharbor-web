// Cookie consent for Record Harbor. Google Tag Manager (GTM-TDPMSK5F) does not load until the visitor
// clicks Accept. The choice is saved in localStorage under rh_consent ("accepted" or "declined").
// No external libraries.
(function () {
  'use strict';

  var KEY = 'rh_consent';
  var tagLoaded = false;
  var memoryChoice = null; // used only if localStorage is unavailable
  var banner = null;
  var opener = null;

  function readChoice() {
    try {
      var v = window.localStorage.getItem(KEY);
      return v === 'accepted' || v === 'declined' ? v : null;
    } catch (e) {
      return memoryChoice;
    }
  }

  function saveChoice(v) {
    memoryChoice = v;
    try {
      window.localStorage.setItem(KEY, v);
    } catch (e) {
      /* the choice then lasts for this page only */
    }
  }

  // Google Tag Manager install snippet, as supplied by Cristian (Google's "Install manually" snippet).
  // It runs only after the visitor accepts.
  function loadTag() {
    if (tagLoaded) return;
    tagLoaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-TDPMSK5F';
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    function gtag() {
      window.dataLayer.push(arguments);
    }
    gtag('js', new Date());
  }

  // Remove Google Analytics cookies that this site set (names start with _ga, _gid or _gat).
  function clearAnalyticsCookies() {
    var parts = window.location.hostname.split('.');
    var domains = [''];
    for (var i = 0; i < parts.length - 1; i++) domains.push(parts.slice(i).join('.'));
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].replace(/^\s+|\s+$/g, '');
      if (!/^(_ga|_gid|_gat)/.test(name)) return;
      domains.forEach(function (d) {
        document.cookie =
          name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }

  function hideBanner() {
    if (!banner) return;
    var hadFocus = banner.contains(document.activeElement);
    banner.hidden = true;
    if (hadFocus && opener && document.contains(opener)) opener.focus();
  }

  function showBanner(focus) {
    if (!banner) buildBanner();
    banner.hidden = false;
    if (focus) banner.focus();
  }

  function accept() {
    saveChoice('accepted');
    loadTag();
    hideBanner();
  }

  function decline() {
    var wasLoaded = tagLoaded;
    saveChoice('declined');
    clearAnalyticsCookies();
    hideBanner();
    // Google Tag Manager is already running on this page, so start the page again without it.
    if (wasLoaded) window.location.reload();
  }

  function button(label, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'rh-consent-btn';
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }

  function buildBanner() {
    banner = document.createElement('section');
    banner.className = 'rh-consent';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Cookie consent');
    banner.tabIndex = -1;
    banner.hidden = true;

    var text = document.createElement('p');
    text.className = 'rh-consent-text';
    text.appendChild(
      document.createTextNode(
        'We use Google Analytics to understand how people use this site. It sets cookies only if you accept. '
      )
    );
    var link = document.createElement('a');
    link.href = '/privacy/';
    link.textContent = 'Privacy Policy';
    text.appendChild(link);
    text.appendChild(document.createTextNode('.'));

    var actions = document.createElement('div');
    actions.className = 'rh-consent-actions';
    actions.appendChild(button('Accept', accept));
    actions.appendChild(button('Decline', decline));

    banner.appendChild(text);
    banner.appendChild(actions);
    document.body.appendChild(banner);
  }

  function init() {
    var choice = readChoice();
    if (choice === 'accepted') loadTag();
    if (choice === null) showBanner(false);

    var openers = document.querySelectorAll('[data-consent-open]');
    Array.prototype.forEach.call(openers, function (el) {
      el.hidden = false;
      el.addEventListener('click', function () {
        opener = el;
        showBanner(true);
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
