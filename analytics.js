/*
  Google Analytics 4, cookie consent, and lead events. Served as analytics.min.js:
  after editing, rebuild it and bump its ?v= in every page.

  GA4 sets cookies, so nothing loads from Google until the visitor accepts.
  script.js sends generate_lead, lead_form_error, and video_play via trackEvent.
  Never pass names, phone numbers, emails, or message text to trackEvent.
*/
(function () {
  var GA_ID = 'G-8LS9S7BMQL';
  var PRIVACY_URL = '/privacy/';

  var KEY = 'cookie-consent';
  var isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var loaded = false;

  // Storage can throw when cookies are blocked; treat that as "no choice yet".
  function readChoice() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function saveChoice(value) {
    try { localStorage.setItem(KEY, value); } catch (e) {}
  }

  function loadGA4() {
    window['ga-disable-' + GA_ID] = false;
    if (loaded || isLocal) return;           // local previews never pollute real data
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }

  function stopGA4() {
    window['ga-disable-' + GA_ID] = true;
    var parts = location.hostname.split('.');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name !== '_ga' && name.indexOf('_ga_') !== 0) return;
      var expired = name + '=; Max-Age=0; path=/';
      document.cookie = expired;
      for (var i = 0; i < parts.length - 1; i++) {
        document.cookie = expired + '; domain=.' + parts.slice(i).join('.');
      }
    });
  }

  // Safe to call anywhere: does nothing without consent and never throws, so
  // analytics can never break a form submission.
  window.trackEvent = function (name, params) {
    try {
      if (loaded && readChoice() !== 'declined') window.gtag('event', name, params || {});
    } catch (e) {}
  };

  function placementOf(el) {
    if (el.closest('.sticky-cta')) return 'sticky_bar';
    if (el.closest('.site-header')) return 'header';
    if (el.closest('.footer')) return 'footer';
    if (el.closest('.hero, .page-hero')) return 'hero';
    return 'page_body';
  }

  // Delegated, so one listener covers every link.
  document.addEventListener('click', function (e) {
    var el = e.target instanceof Element ? e.target.closest('a[href]') : null;
    if (!el) return;
    var href = el.getAttribute('href') || '';
    var name = /^tel:/i.test(href) ? 'call_click'
      : /^mailto:/i.test(href) ? 'email_click'
      : /#quote$/.test(href) ? 'quote_cta_click'
      : null;
    if (name) window.trackEvent(name, { placement: placementOf(el) });
  });

  function showBanner() {
    if (document.getElementById('cookie-consent')) return;
    // Accept and Decline stay equally prominent. The mobile offset clears the
    // 58px sticky call bar.
    var style = document.createElement('style');
    style.textContent =
      '.cookie-consent{position:fixed;z-index:9999;left:16px;right:16px;bottom:16px;max-width:560px;' +
      'margin:0 auto;padding:16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;' +
      'background:var(--paper);color:var(--ink);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow)}' +
      '.cookie-consent p{margin:0;flex:1 1 240px;font-size:15px}.cookie-consent a{color:var(--blue-800);text-decoration:underline}' +
      '.cookie-consent button{min-height:44px;padding:0 18px;font:inherit;font-weight:700;cursor:pointer;' +
      'background:var(--blue-950);color:var(--paper);border:0;border-radius:var(--radius)}' +
      '@media (max-width:768px){.cookie-consent{bottom:calc(58px + 12px + env(safe-area-inset-bottom))}}';
    var box = document.createElement('div');
    box.id = 'cookie-consent';
    box.className = 'cookie-consent';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Cookie notice');
    box.innerHTML = '<p>We use cookies to understand how visitors use this site. <a href="' + PRIVACY_URL +
      '">Read our privacy policy</a></p><button type="button" data-consent="declined">Decline</button>' +
      '<button type="button" data-consent="accepted">Accept</button>';
    box.addEventListener('click', function (e) {
      var button = e.target.closest('[data-consent]');
      if (!button) return;
      var choice = button.getAttribute('data-consent');
      saveChoice(choice);
      if (choice === 'accepted') loadGA4(); else stopGA4();
      box.remove();
      style.remove();
    });
    document.head.appendChild(style);
    document.body.appendChild(box);
  }

  // Footer button that lets visitors change their mind.
  function addSettingsButton() {
    var footer = document.querySelector('.footer__bottom');
    if (!footer) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Cookie settings';
    button.style.cssText = 'padding:0;border:0;background:none;font:inherit;font-size:.88rem;' +
      'color:rgba(255,255,255,.75);text-decoration:underline;cursor:pointer';
    button.addEventListener('click', showBanner);
    footer.insertBefore(button, footer.lastElementChild);
  }

  // This file is loaded with defer, so the page is already parsed here.
  addSettingsButton();
  var choice = readChoice();
  if (choice === 'accepted') loadGA4();
  else if (choice !== 'declined') showBanner();
})();
