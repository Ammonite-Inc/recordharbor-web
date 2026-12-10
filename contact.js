/* Record Harbor contact form. Vanilla JS, no dependencies.
   Posts JSON to the Worker named in the form's data-endpoint. Without JavaScript the form stays
   hidden and the page shows the email address instead. */
(function () {
  'use strict';
  var form = document.getElementById('contact-form');
  if (!form) return;
  form.hidden = false;

  var EMAIL = 'support@ammoniteintelligence.com';
  var status = document.getElementById('form-status');
  var button = form.querySelector('button[type="submit"]');
  var MSG = {
    ok: 'Thanks. Your message is on its way. We will write back to you.',
    missing: 'Please fill in your name, work email and company.',
    email: 'Please check your email address.',
    check: 'Please complete the check below, then send again.',
    rate: 'Too many messages from this connection. Please wait a minute and try again, or email us at ' + EMAIL + '.',
    fail: 'Sorry, we could not send your message. Please email us at ' + EMAIL + '.'
  };

  function say(text, kind) {
    status.textContent = text;
    status.className = 'form-msg' + (kind ? ' ' + kind : '');
  }
  function val(name) {
    var el = form.elements[name];
    return el ? String(el.value || '').trim() : '';
  }
  function token() {
    var el = form.querySelector('[name="cf-turnstile-response"]');
    return el ? String(el.value || '') : '';
  }
  function resetCheck() {
    try {
      if (window.turnstile) window.turnstile.reset();
    } catch (err) {
      /* the check reloads on the next page view */
    }
  }
  function mark(name, bad) {
    var el = form.elements[name];
    if (el) el.setAttribute('aria-invalid', bad ? 'true' : 'false');
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    ['name', 'email', 'company'].forEach(function (n) { mark(n, false); });

    var missing = ['name', 'email', 'company'].filter(function (n) { return !val(n); });
    if (missing.length) {
      missing.forEach(function (n) { mark(n, true); });
      say(MSG.missing, 'err');
      form.elements[missing[0]].focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email'))) {
      mark('email', true);
      say(MSG.email, 'err');
      form.elements.email.focus();
      return;
    }
    if (!token()) {
      say(MSG.check, 'err');
      return;
    }

    var body = {
      name: val('name'),
      email: val('email'),
      company: val('company'),
      role: val('role'),
      counties: val('counties'),
      message: val('message'),
      website: val('website'),
      source: val('source'),
      turnstileToken: token()
    };

    button.disabled = true;
    say('Sending...', '');
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, 15000);

    fetch(form.getAttribute('data-endpoint'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: controller ? controller.signal : undefined
    })
      .then(function (res) {
        if (res.ok) {
          form.reset();
          say(MSG.ok, 'ok');
          return;
        }
        return res.json().catch(function () { return {}; }).then(function (data) {
          var code = String((data && data.error) || '');
          if (res.status === 429) say(MSG.rate, 'err');
          else if (code === 'verification_failed') say(MSG.check, 'err');
          else if (code === 'invalid_email') say(MSG.email, 'err');
          else if (code === 'missing_fields') say(MSG.missing, 'err');
          else say(MSG.fail, 'err');
        });
      })
      .catch(function () {
        say(MSG.fail, 'err');
      })
      .then(function () {
        clearTimeout(timer);
        button.disabled = false;
        resetCheck();
      });
  });
})();
