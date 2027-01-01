// Clean addresses. Sections get their own (badeighty.com/films, /contact) with no # and no .html.
// Each one below also has a small file of its own (films.html, contact.html) that sends people to the
// right spot when they open, refresh or share that address. A new section needs both.
(function () {
  if (!/^https?:$/.test(location.protocol)) return;
  var spots = {
    '/': ['/', 'top'], '/films': ['/', 'films'], '/updates': ['/', 'updates'], '/contact': ['/about', 'contact']
  };
  var page = location.pathname.replace(/\/index(\.html)?$/, '/').replace(/\.html$/, '');
  function go(id, arriving) {
    var spot = id && id !== 'top' && document.getElementById(id);
    if (!spot) { window.scrollTo(0, 0); return; }
    spot.scrollIntoView({ behavior: arriving ? 'instant' : 'auto' });
    // Keyboard and screen reader users carry on from the section, as with an ordinary # link.
    spot.setAttribute('tabindex', '-1');
    spot.focus({ preventScroll: true });
  }

  // Arriving: go to the section, then tidy the address.
  var id = location.hash.slice(1), address = page, hash = location.hash;
  Object.keys(spots).forEach(function (key) {
    if (id && spots[key][0] === page && spots[key][1] === id) { address = key; hash = ''; }
  });
  if (address + hash !== location.pathname + location.hash) history.replaceState(history.state, '', address + location.search + hash);
  if (id && !hash) {
    go(id, true);
    // Fonts and images can shift the page while it loads, so settle once more unless the visitor has moved.
    var moved = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (type) {
      addEventListener(type, function () { moved = true; }, { once: true, passive: true });
    });
    addEventListener('load', function () { if (!moved) go(id, true); });
  }

  // Clicking: scroll if the section is on this page, otherwise open its page at that section.
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="/"]'), spot = link && spots[link.getAttribute('href')];
    if (!spot || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (spot[0] === page) {
      e.preventDefault();
      if (link.getAttribute('href') !== location.pathname) {
        history.replaceState({ y: window.scrollY }, '');
        history.pushState(null, '', link.getAttribute('href'));
      }
      go(spot[1]);
    } else if (spot[1] && spot[1] !== 'top') {
      e.preventDefault();
      location.href = spot[0] + '#' + spot[1];
    }
  });

  // Back and forward between sections: return to where the visitor was.
  addEventListener('popstate', function (e) {
    var spot = spots[location.pathname], el = spot && document.getElementById(spot[1]);
    var y = e.state && typeof e.state.y === 'number' ? e.state.y : el ? el.getBoundingClientRect().top + window.scrollY : 0;
    requestAnimationFrame(function () { window.scrollTo({ top: y, behavior: 'instant' }); });
  });
})();

// The road draws the 80 the first time it comes into view. Without this it is simply there.
(function () {
  var road = document.querySelector('.eighty');
  if (!road || !window.IntersectionObserver) return;
  road.classList.add('wait');
  new IntersectionObserver(function (seen, watch) {
    if (!seen[seen.length - 1].isIntersecting) return;
    watch.disconnect();
    road.classList.replace('wait', 'draw');
  }, { threshold: 0.5 }).observe(road);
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
    film.src = 'https://www.youtube-nocookie.com/embed/' + new URL(link.getAttribute('href')).searchParams.get('v') + '?autoplay=1&rel=0';
    film.title = link.getAttribute('data-film');
    film.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture';
    film.allowFullscreen = true;
    film.referrerPolicy = 'strict-origin-when-cross-origin';
    box.setAttribute('aria-label', film.title);
    box.querySelector('a').href = link.getAttribute('href');
    box.insertBefore(film, box.firstChild);
    box.showModal();
  });
})();

// Contact and Let's work are delivered by FormSubmit (formsubmit.co); the code below is the private one it
// issues, so no email address appears here. Get updates goes to the mailing list in Kit (kit.com): data-kit on
// the form is the number of the Kit form, which is public. Kit then emails the person a link to confirm.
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
      var kit = form.getAttribute('data-kit'), trap = form.elements._honey.value;
      if (!kit) {
        data._subject = form.getAttribute('data-subject').replace(/\{(\w+)\}/g, function (all, key) { return data[key]; });
        data._template = 'table';
        data._honey = trap;
      }
      // The form service delivers quickly but can be slow to answer, so the thank-you shows after a moment while
      // the send carries on. If the service then says it failed, everything typed comes back with a short note.
      var body = JSON.stringify(data), stop = new AbortController(), late = false, shown = false;
      function done() {
        if (shown) return;
        shown = true; form.reset(); form.classList.add('sent'); status.textContent = form.getAttribute('data-done');
      }
      button.disabled = true; status.textContent = '';
      var thanks = setTimeout(done, 1200), timer = setTimeout(function () { late = true; stop.abort(); }, 60000);
      if (kit && trap) { clearTimeout(timer); return; }
      var send = kit
        ? fetch('https://app.kit.com/forms/' + kit + '/subscriptions', { method: 'POST', keepalive: true, signal: stop.signal, headers: { 'Accept': 'application/json' }, body: new URLSearchParams({ email_address: data.email }) })
        : fetch(endpoint, { method: 'POST', keepalive: body.length < 15000, signal: stop.signal, headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' }, body: body });
      send.then(function (r) { return r.json(); })
        .then(function (result) {
          // Kit sometimes asks a visitor to prove they are a person, on a page of its own.
          if (kit && result.status === 'quarantined' && /^https:\/\/([\w-]+\.)*(kit|convertkit)\.com\//.test(result.url)) { location.assign(result.url); return; }
          if (kit ? result.status !== 'success' : String(result.success) !== 'true') throw new Error('send failed');
          done();
        })
        .catch(function () {
          if (late) return;
          form.classList.remove('sent');
          Object.keys(data).forEach(function (key) { var field = form.elements[key]; if (field && key[0] !== '_' && (!field.value || field.tagName === 'SELECT')) field.value = data[key]; });
          status.textContent = 'That did not send. Try again, or reach us on Instagram @badeighty.';
        })
        .then(function () { clearTimeout(timer); clearTimeout(thanks); button.disabled = false; });
    });
  });
})();
