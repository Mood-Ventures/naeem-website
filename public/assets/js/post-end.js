// Inline Daily Protocol signup used at the end of blog posts.
// Same /api/subscribe endpoint, Beehiiv publication, and D1 backup as /gift.
(function () {
  var PDF_FALLBACK = '/gifts/peak-humans-daily-protocol.pdf';

  function bind(box) {
    var form = box.querySelector('form');
    if (!form || form.getAttribute('data-bound') === '1') return;
    form.setAttribute('data-bound', '1');
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var error = form.querySelector('.post-signup__error');
      var button = form.querySelector('button');
      var email = (form.email && form.email.value ? form.email.value : '').trim();
      var firstName = form.first_name && form.first_name.value ? form.first_name.value.trim() : '';
      if (error) error.textContent = '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (error) error.textContent = 'Enter a valid email address.';
        if (form.email) form.email.focus();
        return;
      }
      if (button) {
        button.disabled = true;
        button.textContent = 'Sending...';
      }
      fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          email: email,
          first_name: firstName,
          source: location.pathname
        })
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) throw new Error(data.error || 'Please try again.');
          try { localStorage.setItem('ph-daily-protocol-subscribed', '1'); } catch (e) {}
          var thanks = box.querySelector('.post-signup__thanks');
          var link = thanks ? thanks.querySelector('a') : null;
          if (link) {
            link.href = data.downloadUrl || PDF_FALLBACK;
            link.target = '_blank';
            link.rel = 'noopener';
            link.removeAttribute('download');
          }
          form.hidden = true;
          if (thanks) thanks.hidden = false;
        });
      }).catch(function (err) {
        if (error) error.textContent = err.message || 'Please try again.';
        if (button) {
          button.disabled = false;
          button.textContent = 'Send me the protocol';
        }
      });
    });
  }

  document.querySelectorAll('.post-signup').forEach(bind);
})();
