/* Hidden home-only navigation. Native scroll remains unmodified. */
(() => {
  const link = document.querySelector('.studio-home .home-actions a.home-primary[href="/about/"]');
  if (!link) return;
  const root = document.documentElement;
  const QUIET = 240, ARM_DELAY = 700, BOTTOM = 3;
  const SCROLL_QUIET = 180, SETTLE_LIMIT = 1200;
  let readyAt = performance.now() + ARM_DELAY;
  let lastScroll = -Infinity, lastWheel = -Infinity;
  let burst = null, touch = null, settle = 0, locked = false;
  const clock = () => performance.now();
  function bottomDistance() {
    const el = document.scrollingElement;
    if (!el) return Infinity;
    return el.scrollHeight - el.clientHeight - el.scrollTop;
  }
  const atBottom = () => Math.abs(bottomDistance()) <= BOTTOM;
  function interactive(target) {
    return !!target?.closest?.('a,button,input,textarea,select,summary,[role="button"],[role="slider"],[contenteditable],dialog,[data-no-transition]');
  }
  function nestedScroller(target, dx, dy) {
    for (let el = target; el && el !== document.body && el !== root; el = el.parentElement) {
      if (el.nodeType !== 1) continue;
      const style = getComputedStyle(el);
      if ((dy && /auto|scroll|overlay/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 2) ||
          (dx && /auto|scroll|overlay/.test(style.overflowX) && el.scrollWidth > el.clientWidth + 2)) return true;
    }
    return false;
  }
  function clearGesture() {
    clearTimeout(settle); settle = 0; burst = null; touch = null;
  }
  function reset() {
    clearGesture(); locked = false; lastWheel = lastScroll = -Infinity;
    readyAt = clock() + ARM_DELAY;
  }
  function eligible() {
    return !locked && !document.hidden && (window.visualViewport?.scale ?? 1) <= 1.01 && clock() >= readyAt &&
      !root.hasAttribute('data-route-pending') && !root.hasAttribute('data-route-leaving');
  }
  function navigate() {
    if (!eligible() || !atBottom()) { clearGesture(); return; }
    clearGesture(); locked = true;
    root.dataset.input = 'pointer';
    // Use the same anchor and native-document transition as a normal click.
    link.click();
  }
  function commitWhenStill(deadline) {
    if (!eligible() || clock() > deadline || bottomDistance() > BOTTOM) { clearGesture(); return; }
    if (atBottom() && clock() - lastScroll >= SCROLL_QUIET) { navigate(); return; }
    // Safari may report a scroll position outside the page while rebounding.
    settle = setTimeout(() => commitWhenStill(deadline), 60);
  }
  function wheel(event) {
    const mode = event.deltaMode; // Read mode before deltas (legacy browser normalization).
    const now = clock(), gap = now - lastWheel;
    lastWheel = now;
    // A burst which began before the bottom never becomes navigation merely
    // because the page reached its end during that burst.
    if (gap > QUIET) { clearGesture(); }
    if (touch || !eligible() || !event.isTrusted || event.defaultPrevented || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || event.deltaY <= 0 ||
        Math.abs(event.deltaX) > event.deltaY * .5 ||
        interactive(event.target)) { clearGesture(); return; }
    if (gap > QUIET) {
      if (!atBottom() || now - lastScroll < 140 ||
          nestedScroller(event.target, event.deltaX, event.deltaY)) return;
      burst = {start: now, sum: 0, peak: 0, count: 0, armed: false, mode, target: event.target};
    }
    // A burst already started at a settled bottom may briefly overshoot it.
    if (!burst || bottomDistance() > BOTTOM || burst.mode !== mode) { clearGesture(); return; }
    if (event.target !== burst.target) {
      if (nestedScroller(event.target, event.deltaX, event.deltaY)) { clearGesture(); return; }
      burst.target = event.target;
    }
    const value = event.deltaY * (mode === 1 ? 16 : mode === 2 ? innerHeight : 1);
    if (!Number.isFinite(value)) { clearGesture(); return; }
    if (!burst.armed) {
      if (now - burst.start > 480) { clearGesture(); return; }
      burst.sum += value; burst.peak = Math.max(burst.peak, value); burst.count++;
      // Strong early impulse plus accumulated travel; a long low-amplitude
      // momentum tail cannot independently qualify. Line/page wheels use
      // separate thresholds rather than treating units as CSS pixels.
      burst.armed = mode === 2 ? burst.sum >= innerHeight :
        mode === 1 ? burst.sum >= 120 && burst.count >= 2 :
        burst.sum >= 120 && burst.peak >= 32 && burst.count >= 2;
    }
    if (burst.armed) {
      clearTimeout(settle);
      // Wait for the gesture to settle before changing documents so residual
      // momentum is less likely to scroll the beginning of About.
      const deadline = now + SETTLE_LIMIT;
      settle = setTimeout(() => commitWhenStill(deadline), QUIET);
    }
  }
  function start(event) {
    clearGesture();
    if (!eligible() || !event.isTrusted || event.defaultPrevented || event.touches.length !== 1 ||
        !atBottom() || clock() - lastScroll < SCROLL_QUIET || interactive(event.target) ||
        nestedScroller(event.target, 0, 1)) return;
    const point = event.touches[0];
    if (point.clientX < 24 || point.clientX > innerWidth - 24) return;
    touch = {id: point.identifier, x: point.clientX, y: point.clientY, at: clock(), dy: 0};
  }
  function move(event) {
    if (!touch) return;
    if (!event.isTrusted || event.defaultPrevented || event.touches.length !== 1 || !eligible()) { clearGesture(); return; }
    const point = event.touches[0];
    const dx = point.clientX - touch.x, dy = touch.y - point.clientY;
    if (point.identifier !== touch.id || dy < -10 ||
        (Math.abs(dx) > 24 && Math.abs(dx) > dy * .6) ||
        dy < touch.dy - 20) { clearGesture(); return; }
    touch.dy = Math.max(touch.dy, dy);
  }
  function end(event) {
    if (!touch) return;
    const gesture = touch; touch = null;
    const point = [...event.changedTouches].find(p => p.identifier === gesture.id);
    if (!point || !event.isTrusted || event.defaultPrevented || event.touches.length || !eligible() ||
        bottomDistance() > BOTTOM || gesture.dy <= 0) return;
    const dy = gesture.y - point.clientY, dx = Math.abs(point.clientX - gesture.x);
    const threshold = Math.max(80, Math.min(140, innerHeight * .14));
    if (clock() - gesture.at <= 700 && dy >= threshold &&
        dx <= dy * .45 && gesture.dy <= dy + 20) {
      const deadline = clock() + SETTLE_LIMIT;
      settle = setTimeout(() => commitWhenStill(deadline), QUIET);
    }
  }
  window.addEventListener('wheel', wheel, {passive: true});
  window.addEventListener('scroll', () => { lastScroll = clock(); }, {passive: true});
  window.addEventListener('touchstart', start, {passive: true});
  window.addEventListener('touchmove', move, {passive: true});
  window.addEventListener('touchend', end, {passive: true});
  window.addEventListener('touchcancel', clearGesture, {passive: true});
  window.addEventListener('pointerdown', clearGesture, {passive: true});
  window.addEventListener('resize', clearGesture, {passive: true});
  window.addEventListener('pageshow', reset);
  window.addEventListener('pagehide', reset);
  document.addEventListener('visibilitychange', reset);
  document.addEventListener('keydown', event => {
    clearGesture();
    if (event.key === 'Escape') reset();
  });
})();
