// Old links and saved tabs may still end in index.html or .html: show the short address instead.
(function () {
  if (!/^https?:$/.test(location.protocol)) return;
  var short = location.pathname.replace(/\/index(\.html)?$/, '/').replace(/\.html$/, '');
  if (short !== location.pathname) history.replaceState(history.state, '', short + location.search + location.hash);
})();

// Films menu: close it on a click elsewhere, after choosing a year, or with Escape.
(function () {
  var menu = document.querySelector('.menu');
  if (!menu) return;
  document.addEventListener('click', function (e) {
    if (!menu.contains(e.target) || e.target.closest('.menu a')) menu.open = false;
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
  });
})();

// Watch links play the film over the page. Without this script they simply open YouTube.
(function () {
  var box;
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[data-film]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || !window.HTMLDialogElement) return;
    e.preventDefault();
    if (!box) {
      box = document.createElement('dialog');
      box.className = 'player';
      box.innerHTML = '<div><button class="link" type="button">Close</button><a target="_blank" rel="noopener">Open on YouTube</a></div>';
      document.body.appendChild(box);
      box.querySelector('button').addEventListener('click', function () { box.close(); });
      box.addEventListener('click', function (ev) { if (ev.target === box) box.close(); });
      box.addEventListener('close', function () { var f = box.querySelector('iframe'); if (f) f.remove(); });
    }
    var film = document.createElement('iframe');
    film.src = 'https://www.youtube-nocookie.com/embed/' + new URL(link.href).searchParams.get('v') + '?autoplay=1&rel=0';
    film.title = link.getAttribute('data-film');
    film.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture';
    film.allowFullscreen = true;
    film.referrerPolicy = 'strict-origin-when-cross-origin';
    box.setAttribute('aria-label', film.title);
    box.querySelector('a').href = link.href;
    box.insertBefore(film, box.firstChild);
    box.showModal();
  });
})();

// Contact, Let's work and Get updates. All are delivered by FormSubmit (formsubmit.co); the code below is the
// private one it issues, so no email address appears here.
(function () {
  var endpoint = 'https://formsubmit.co/ajax/164b289017a02966a779be11e4a7c6e9';
  document.querySelectorAll('form[data-send]').forEach(function (form) {
    var status = form.querySelector('.status'), button = form.querySelector('button');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var full = form.hasAttribute('data-missing'), data = {}, missing = null;
      form.querySelectorAll('input:not(.trap), select, textarea').forEach(function (field) {
        var value = field.value.trim();
        if (value) data[field.name] = value;
        if (!missing && (field.required && !value || field.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value))) missing = field;
      });
      if (missing) { status.textContent = form.getAttribute('data-missing') || 'Add a valid email.'; missing.focus(); return; }
      data._subject = form.getAttribute('data-subject').replace(/\{(\w+)\}/g, function (all, key) { return data[key]; });
      data._template = 'table';
      data._honey = form.elements._honey.value;
      button.disabled = true; status.textContent = 'Sending...';
      var late = false, stop = new AbortController();
      var timer = setTimeout(function () { late = true; stop.abort(); }, 20000);
      fetch(endpoint, { method: 'POST', signal: stop.signal, headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (result) { if (String(result.success) !== 'true') throw new Error('send failed'); form.reset(); status.textContent = form.getAttribute('data-done'); })
        .catch(function () { status.textContent = !late ? 'That did not send. Try again, or reach us on Instagram @badeighty.' : full ? 'This is taking a while, but your message may already be on its way. If you do not hear back, reach us on Instagram @badeighty.' : 'This is taking a while, but it may have gone through.'; })
        .then(function () { clearTimeout(timer); button.disabled = false; });
    });
  });
})();
