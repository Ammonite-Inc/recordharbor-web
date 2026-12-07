// Newsletter signup for recordharbor.net. Sends the form as JSON to the
// recordharbor-newsletter Worker and shows the result. Without JS the form
// still posts normally. Never logs the email address.
(function () {
  'use strict';
  var form = document.getElementById('newsletter-form');
  if (!form || !window.fetch) return;
  var input = document.getElementById('newsletter-email');
  var status = document.getElementById('newsletter-status');
  var button = form.querySelector('button[type="submit"]');

  var MESSAGES = {
    invalid_email: "That email doesn't look right.",
    verification_failed: 'Please complete the check and try again.',
    rate_limited: 'Too many tries. Please wait and try again.',
    generic: 'Something went wrong. Please try again or email support@recordharbor.net.'
  };

  function show(text, state) {
    status.textContent = text;
    status.setAttribute('data-state', state);
  }

  function field(name) {
    var el = form.elements[name];
    return el && typeof el.value === 'string' ? el.value : '';
  }

  function resetTurnstile() {
    if (window.turnstile && typeof window.turnstile.reset === 'function') {
      try {
        window.turnstile.reset();
      } catch (e) {
        /* ignore */
      }
    }
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    input.removeAttribute('aria-invalid');
    if (!input.value || !input.checkValidity()) {
      input.setAttribute('aria-invalid', 'true');
      show(MESSAGES.invalid_email, 'error');
      input.focus();
      return;
    }
    var token = field('cf-turnstile-response');
    if (!token) {
      show(MESSAGES.verification_failed, 'error');
      return;
    }
    button.disabled = true;
    show('Sending…', 'pending');
    fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        email: input.value,
        turnstileToken: token,
        source: field('source'),
        website: field('website')
      })
    })
      .then(function (res) {
        return res
          .json()
          .catch(function () {
            return {};
          })
          .then(function (data) {
            return { status: res.status, data: data || {} };
          });
      })
      .then(function (r) {
        if (r.status === 200 && r.data.ok) {
          form.reset();
          show(r.data.message || 'Check your inbox to confirm your subscription.', 'ok');
        } else {
          var code = r.status === 429 ? 'rate_limited' : r.data.error;
          if (code === 'invalid_email') input.setAttribute('aria-invalid', 'true');
          show(MESSAGES[code] || MESSAGES.generic, 'error');
        }
      })
      .catch(function () {
        show(MESSAGES.generic, 'error');
      })
      .then(function () {
        button.disabled = false;
        resetTurnstile();
      });
  });
})();
