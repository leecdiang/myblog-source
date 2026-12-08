/* Two reference studies for the About page. All geometry is evaluated from time. */
(() => {
  'use strict';

  const dataURL = document.currentScript.dataset.researchSource;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const lifetime = new AbortController();
  const {signal} = lifetime;
  const WIDTH = 560;
  const HEIGHT = 290;
  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const ramp = (a, b, time) => {
    const t = clamp((time - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const duration = {refbound: 20.4, asv: 16.8};
  const stillTime = {refbound: 15.9, asv: 12.5};
  const pointMix = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

  function prefix(curve, t) {
    const [start, p, q, end] = curve;
    const a = pointMix(start, p, t);
    const b = pointMix(p, q, t);
    const c = pointMix(q, end, t);
    const d = pointMix(a, b, t);
    return [start, a, d, pointMix(d, pointMix(b, c, t), t)];
  }

  function strokeCurve(ctx, curve, ink, opacity, thickness) {
    const [start, p, q, end] = curve;
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = ink;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(...start);
    ctx.bezierCurveTo(...p, ...q, ...end);
    ctx.stroke();
  }

  function mark(ctx, [x, y], radius, ink, opacity, hollow = false) {
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    if (hollow) {
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = ink;
      ctx.stroke();
    } else {
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }

  // An original abstract curve. Arc-length resampling controls the apparent velocity.
  const controls = [
    [[39,193],[143,239],[255,232],[333,178]],
    [[333,178],[449,98],[359,27],[232,47]],
    [[232,47],[108,67],[121,166],[258,176]],
    [[258,176],[349,188],[455,136],[520,76]]
  ];
  const raw = controls.flatMap((curve, i) => Array.from({length: 49}, (_, j) => prefix(curve, j / 48)[3]).slice(i ? 1 : 0));
  const distance = [0];
  for (let i = 1; i < raw.length; i++) {
    distance.push(distance[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  }
  const trace = Array.from({length: 161}, (_, i) => {
    if (!i) return raw[0];
    const target = distance.at(-1) * i / 160;
    const j = distance.findIndex(value => value >= target);
    return pointMix(raw[j - 1], raw[j], (target - distance[j - 1]) / (distance[j] - distance[j - 1]));
  });
  const fork = 0.56;
  const branch = trace.map(([x, y], i) => {
    const previous = trace[Math.max(0, i - 1)];
    const next = trace[Math.min(trace.length - 1, i + 1)];
    const dx = next[0] - previous[0], dy = next[1] - previous[1];
    const displacement = 29 * ramp(fork, .84, i / 160) / Math.hypot(dx, dy);
    return [x + dy * displacement, y - dx * displacement];
  });

  function pathPoint(path, progress) {
    const i = clamp(progress) * (path.length - 1);
    const from = Math.floor(i);
    return pointMix(path[from], path[Math.min(from + 1, path.length - 1)], i - from);
  }

  function pathSection(ctx, path, start, end, color, alpha, width, dash = []) {
    if (end <= start || alpha < .008) return;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.lineDashOffset = -start * distance.at(-1);
    ctx.beginPath();
    ctx.moveTo(...pathPoint(path, start));
    for (let i = Math.floor(start * 160) + 1; i < end * 160; i++) ctx.lineTo(...path[i]);
    ctx.lineTo(...pathPoint(path, end));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function signalTrace(ctx, palette, elapsed, span, opacity, kind) {
    if (opacity < .01 || elapsed < 0) return;
    const progress = clamp(elapsed / span);
    const divergence = kind === 'fork';
    const hollow = kind !== 'reference';
    const path = divergence ? branch : trace;
    const color = divergence ? palette.event : palette.ink;
    const dash = divergence ? [3.1, 4.1] : [];
    for (let bin = 8; bin >= 0; bin--) {
      const end = clamp((elapsed - bin * .21) / span);
      const start = clamp((elapsed - (bin + 1) * .21) / span);
      const age = Math.exp(-bin * (palette.dark ? .22 : .18));
      if (!palette.dark && !divergence) pathSection(ctx, path, start, end, palette.trace, age * opacity * .20, 2.15);
      pathSection(ctx, path, start, end, color, age * opacity * (palette.dark ? .83 : .77), divergence ? 1.0 : 1.25, dash);
    }
    const head = pathPoint(path, progress);
    if (palette.dark) mark(ctx, head, hollow ? 7.3 : 6.1, color, opacity * .10);
    mark(ctx, head, hollow ? 4.3 : 2.55, color, opacity, hollow);
  }

  function refbound(ctx, palette, time, result, still) {
    const {ink, trace: ghost, event} = palette;
    const build = still ? 1 : ramp(0, 4.6, time);
    const retire = still ? 0 : ramp(18.8, 20.4, time);
    // The faint reference persists while distinct experimental conditions enter and leave.
    pathSection(ctx, trace, 0, 1, ghost, palette.dark ? .20 : .24, .9);
    pathSection(ctx, trace, 0, build, ink, (palette.dark ? .35 : .37) * (1 - retire), 1);
    const finish = pathPoint(trace, 1);
    mark(ctx, pathPoint(trace, 0), 1.65, ghost, .7);
    mark(ctx, finish, 4.1, ghost, .62, true);

    const first = ramp(0, .40, time) * (1 - ramp(4.5, 5.45, time));
    const diverge = ramp(4.8, 5.35, time) * (1 - ramp(9.75, 11.25, time));
    const recover = ramp(11.15, 11.78, time) * (1 - retire);
    if (!still) {
      signalTrace(ctx, palette, time, 4.65, first, 'reference');
      signalTrace(ctx, palette, time - 4.85, 4.6, diverge, 'reference');
      signalTrace(ctx, palette, time - 4.85, 4.6, diverge, 'fork');
    }
    const reveal = still ? .82 : ramp(7.3, 8.0, time) * diverge;
    pathSection(ctx, branch, fork, still ? 1 : clamp((time - 4.85) / 4.6), event, reveal * .60, 1, [3.1, 4.1]);
    if (reveal > .01) {
      const [x, y] = pathPoint(trace, fork);
      ctx.globalAlpha = reveal;
      ctx.strokeStyle = event;
      ctx.lineWidth = 1.15;
      ctx.strokeRect(x - 3, y - 3, 6, 6);
    }
    const local = 5.75 * result.candidateTimeRatio;
    signalTrace(ctx, palette, time - 11.15, 5.75, still ? 1 : recover, 'reference');
    signalTrace(ctx, palette, time - 11.15, local, still ? 1 : recover, 'qualified');
  }

  // Shuffle the entire published figure in a reproducible, sign-blind order.
  function sampledPairs(observations) {
    const pairs = observations.pairs.slice();
    let seed = 0x2766e9d1;
    for (let i = pairs.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = Math.floor((seed / 4294967296) * (i + 1));
      [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
    }
    return pairs.slice(0, 104).map(([left, right, sign], i) => ({
      left: left / observations.coordinateScale,
      right: right / observations.coordinateScale,
      sign, order: i / 103,
      highlight: sign !== 0 && i % 9 === 0
    }));
  }

  const ZERO = 132;

  function strand(pair, retry) {
    const left = ZERO - pair.left * 103;
    const right = ZERO - (retry ? pair.left : pair.right) * 103;
    // The tangents produce a loose weave while retaining both measured endpoints.
    const bend = (pair.order - .5) * .26;
    if (retry) {
      const arc = (ZERO - left) * (.15 + bend);
      return [[46,left],[191,left - arc],[371,right - arc],[514,right]];
    }
    return [[46,left],[207 + 122 * bend,mix(left,right,.05)],[350 + 118 * bend,mix(left,right,.96)],[514,right]];
  }

  function threads(ctx, palette, pairs, time, retry, staticFrame) {
    const enter = retry ? -.25 : 6.2;
    const fade = retry ? ramp(5.5, 8.65, time) : ramp(14.0, 16.78, time);
    for (const pair of pairs) {
      const start = enter + pair.order * (retry ? 2.10 : 2.55);
      const age = time - start;
      const progress = staticFrame ? 1 : clamp(age / 3.8);
      const alpha = staticFrame ? 1 : ramp(0, .85, age) * (1 - fade);
      if (alpha < .025) continue;
      const emphasis = !retry && pair.highlight;
      const ink = emphasis ? palette.event : palette.ink;
      const shape = strand(pair, retry);
      const visible = progress === 1 ? shape : prefix(shape, progress);
      const weight = emphasis ? 1.05 : .72;
      const density = emphasis ? .72 : (palette.dark ? .19 : .22);
      strokeCurve(ctx, visible, ink, alpha * density, weight);
      if (emphasis || (!staticFrame && progress < 1 && Math.round(pair.order * 103) % 13 === 0)) {
        const head = visible[3];
        const finishing = progress === 1;
        mark(ctx, head, finishing ? 2.55 : 1.85, ink, alpha * (emphasis ? .92 : .36), finishing);
      }
    }
  }

  function asv(ctx, palette, time, pairs, still) {
    ctx.globalAlpha = .91;
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(25, ZERO);
    ctx.lineTo(535, ZERO);
    ctx.stroke();
    if (!still) threads(ctx, palette, pairs, time, true, false);
    threads(ctx, palette, pairs, time, false, still);
    // The left observations hold position as the right measurement changes.
    for (const pair of pairs) mark(ctx, [46, ZERO - pair.left * 103], 1.18, palette.trace, .24);
  }

  function currentPhase(key, time, still) {
    if (key === 'refbound') return still || time >= 11.02 ? 'recovery' : time >= 4.95 ? 'divergence' : 'reference';
    return still || time >= 8.85 ? 'instability' : time >= 5.85 ? 'transition' : 'stability';
  }

  function getPalette(element) {
    const value = getComputedStyle(element);
    return Object.fromEntries(['paper','ink','trace','event','rule'].map(name => [name, value.getPropertyValue('--art-' + name).trim()]));
  }

  class Plate {
    constructor(element, data) {
      this.element = element;
      this.key = element.dataset.researchArt;
      this.button = element.querySelector('.research-playback');
      this.window = element.querySelector('.research-window');
      this.canvas = this.button.querySelector('canvas');
      this.ctx = this.canvas.getContext('2d', {alpha: false});
      this.captions = [...element.querySelectorAll('[data-art-phase]')];
      this.data = this.key === 'asv' ? sampledPairs(data.asv) : data.refbound;
      this.time = this.key === 'asv' ? 1.45 : .18;
      this.paused = false;
      this.visible = false;
      this.phase = '';
      this.button.addEventListener('click', () => {
        this.paused = !this.paused;
        this.updateControl();
        reconcile();
      }, {signal});
    }

    reveal() {
      this.updateControl();
      const box = this.window.getBoundingClientRect();
      this.size(box.width - 2, box.height - 2);
      if (!this.canvas.width || !this.canvas.height) return;
      this.recolor();
      // The published figure stays in place until we can present a painted frame.
      const fallback = this.element.querySelector('.research-fallback');
      this.button.hidden = false;
      if (document.activeElement === fallback) {
        const focusTarget = reduced.matches ? this.element.closest('figure').querySelector('[data-research-figure]') : this.button;
        focusTarget?.focus({preventScroll: true});
      }
      fallback.hidden = true;
      this.element.querySelector('.research-title-still').setAttribute('aria-hidden', 'true');
      this.element.dataset.artReady = '';
    }

    size(width, height) {
      if (width < 1 || height < 1) return;
      const dpr = Math.min(devicePixelRatio || 1, 2, 1400 / width, 900 / height);
      const w = Math.max(1, Math.round(width * dpr));
      const h = Math.max(1, Math.round(height * dpr));
      if (this.canvas.width === w && this.canvas.height === h) return;
      this.canvas.width = w;
      this.canvas.height = h;
      if (this.palette) this.draw();
    }

    recolor() {
      this.palette = getPalette(this.element);
      this.palette.dark = root.dataset.color === 'dark';
      this.draw();
    }

    updateControl() {
      const english = root.dataset.language === 'en';
      const name = this.button.dataset.studyName;
      const play = this.paused;
      this.button.dataset.playback = play ? 'paused' : 'playing';
      this.button.disabled = reduced.matches;
      const action = reduced.matches ? (english ? 'Still of ' : '静态画面 · ')
        : english ? (play ? 'Play ' : 'Pause ') : (play ? '播放 ' : '暂停 ');
      this.button.setAttribute('aria-label', action + name);
    }

    draw() {
      const still = reduced.matches;
      const time = still ? stillTime[this.key] : this.time;
      const {ctx, canvas, palette} = this;
      ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = palette.paper;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.lineCap = 'round';
      if (this.key === 'refbound') refbound(ctx, palette, time, this.data, still);
      else asv(ctx, palette, time, this.data, still);
      const phase = currentPhase(this.key, time, still);
      if (phase !== this.phase) {
        this.phase = phase;
        this.element.dataset.phase = phase;
        for (const caption of this.captions) caption.setAttribute('aria-hidden', String(caption.dataset.artPhase !== phase));
      }
      if (this.key === 'asv') {
        const channel = still || time >= 8.85 ? 'cross' : time >= 5.85 ? 'transition' : 'repeat';
        if (this.button.dataset.channel !== channel) this.button.dataset.channel = channel;
      }
    }
  }

  const plates = [];
  let frame = null;
  let lastTime = null;
  let suspended = false;
  let loading = false;
  let observer;
  let sizes;

  function active(plate) {
    return plate.visible && !plate.paused;
  }

  function canPlay() {
    return !suspended && !document.hidden && !reduced.matches && plates.some(active);
  }

  function reconcile() {
    if (canPlay()) {
      if (frame === null) frame = requestAnimationFrame(tick);
    } else {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = lastTime = null;
    }
  }

  function tick(now) {
    frame = null;
    if (!canPlay()) {
      lastTime = null;
      return;
    }
    const delta = lastTime === null ? 0 : (now - lastTime) / 1000;
    lastTime = now;
    for (const plate of plates.filter(active)) {
      plate.time = (plate.time + (delta < .12 ? delta : 0)) % duration[plate.key];
      plate.draw();
    }
    reconcile();
  }

  function refresh() {
    for (const plate of plates) {
      plate.updateControl();
      plate.recolor();
    }
    reconcile();
  }

  async function mount() {
    if (loading || signal.aborted) return;
    loading = true;
    try {
      const response = await fetch(dataURL, {signal});
      if (!response.ok) return;
      const data = await response.json();
      if (signal.aborted || data.version !== 1 ||
          !(data.refbound.candidateTimeRatio > 0) || data.asv.pairs.length !== data.asv.firstAcquisition.steps) return;
      for (const element of document.querySelectorAll('[data-research-art]')) {
        const plate = new Plate(element, data);
        if (!plate.ctx) continue;
        plate.reveal();
        plates.push(plate);
      }
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          const plate = plates.find(plate => plate.window === entry.target);
          plate.visible = entry.isIntersecting && entry.intersectionRatio >= .12;
        }
        reconcile();
      }, {threshold: .12});
      sizes = new ResizeObserver(entries => {
        for (const {target, contentRect} of entries) {
          plates.find(plate => plate.window === target).size(contentRect.width, contentRect.height);
        }
      });
      for (const plate of plates) {
        observer.observe(plate.window);
        sizes.observe(plate.window);
      }
    } catch {
      // A static, linked publication figure remains usable when enhancement fails.
    }
  }

  const exhibition = document.querySelector('.about-studies');
  if (!exhibition || !('IntersectionObserver' in window) || !('ResizeObserver' in window)) return;
  const warm = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    warm.disconnect();
    mount();
  }, {rootMargin: '160px'});
  warm.observe(exhibition);
  document.addEventListener('visibilitychange', reconcile, {signal});
  reduced.addEventListener('change', refresh, {signal});
  window.addEventListener('studio:theme', refresh, {signal});
  window.addEventListener('studio:language', () => plates.forEach(plate => plate.updateControl()), {signal});
  window.addEventListener('resize', () => {
    for (const plate of plates) plate.size(plate.window.clientWidth, plate.window.clientHeight);
  }, {signal, passive: true});
  window.addEventListener('pagehide', event => {
    suspended = true;
    reconcile();
    if (!event.persisted) {
      lifetime.abort();
      warm.disconnect();
      observer?.disconnect();
      sizes?.disconnect();
    }
  }, {signal});
  window.addEventListener('pageshow', () => {
    suspended = false;
    refresh();
  }, {signal});
})();
