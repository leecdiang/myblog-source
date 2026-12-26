(() => {
  const map = document.getElementById('mapmyvisitors');
  if (map) {
    const update = () => map.parentElement.classList.toggle('ready', map.naturalWidth > 0);
    map.addEventListener('load', update);
    map.addEventListener('error', update);
    if (map.complete) update();
  }

  const gallery = document.querySelector('.cover-photos');
  if (!gallery) return;
  const frames = [...gallery.querySelectorAll('figure')];
  const viewer = gallery.querySelector('dialog');
  const large = viewer.querySelector('img');
  const status = gallery.querySelector('[data-photo-status]');
  const counters = gallery.querySelectorAll('.frame-counter');
  const link = i => frames[i].querySelector('a');
  const thumb = i => frames[i].querySelector('img');
  let current = 0;
  let requested = 0;
  let revision = 0;

  // Show the current frame immediately, then swap in the full file after decoding.
  async function enlarge() {
    const i = current;
    large.src = thumb(i).currentSrc || thumb(i).src;
    large.alt = thumb(i).alt;
    const photo = new Image();
    photo.src = link(i).href;
    try { await photo.decode(); } catch { return; }
    if (viewer.open && i === current) large.src = photo.src;
  }
  function announce() {
    const caption = frames[current].querySelector('figcaption').textContent.trim();
    status.textContent = (current + 1) + ' / ' + frames.length + ' ' + caption;
    if (viewer.open) large.alt = thumb(current).alt;
  }
  async function turn(step) {
    const id = ++revision;
    requested = (requested + step + frames.length) % frames.length;
    const picture = thumb(requested);
    picture.loading = 'eager';
    try { await picture.decode(); } catch {
      if (id === revision) requested = current;
      return;
    }
    if (id !== revision) return;
    const transfer = document.activeElement === link(current);
    frames[current].hidden = true;
    current = requested;
    frames[current].hidden = false;
    for (const counter of counters) {
      counter.querySelector('b').textContent = String(current + 1).padStart(2, '0');
    }
    if (viewer.open) enlarge();
    else if (transfer) link(current).focus({preventScroll: true});
    announce();
  }

  if (typeof viewer.showModal === 'function') {
    for (const frame of frames) {
      const photo = frame.querySelector('a');
      photo.setAttribute('aria-haspopup', 'dialog');
      photo.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
        event.preventDefault();
        viewer.showModal();
        enlarge();
      });
    }
    viewer.addEventListener('click', event => {
      if (event.target === viewer || event.target === large) viewer.close();
    });
    viewer.addEventListener('close', () => {
      large.removeAttribute('src');
      link(current).focus({preventScroll: true});
    });
    window.addEventListener('studio:language', announce);
  }

  if (frames.length < 2) return;
  for (const counter of counters) {
    for (const button of counter.querySelectorAll('button')) {
      button.addEventListener('click', () => turn(Number(button.dataset.step)));
    }
    counter.hidden = false;
  }
  gallery.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      turn(event.key === 'ArrowRight' ? 1 : -1);
    }
  });

  // Keep vertical scrolling and pinch-to-zoom native.
  let start;
  gallery.addEventListener('touchstart', event => {
    start = event.touches.length === 1 && !event.target.closest('button') ? event.touches[0] : null;
  }, {passive: true});
  gallery.addEventListener('touchend', event => {
    if (!start || window.visualViewport?.scale > 1) return;
    const end = event.changedTouches[0];
    const x = end.clientX - start.clientX;
    const y = end.clientY - start.clientY;
    start = null;
    if (Math.abs(x) > 44 && Math.abs(x) > 1.5 * Math.abs(y)) {
      if (event.cancelable) event.preventDefault();
      turn(x < 0 ? 1 : -1);
    }
  }, {passive: false});
})();
