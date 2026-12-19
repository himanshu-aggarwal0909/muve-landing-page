(() => {
  const hero = document.querySelector('[data-hero]');
  const track = hero?.querySelector('[data-feature-track]');
  const stage = track?.querySelector('[data-feature-stage]');
  const carousel = stage?.querySelector('[data-feature-carousel]');
  if (!carousel) return;

  const features = Array.from(carousel.querySelectorAll('[data-feature]'));
  const status = carousel.querySelector('[data-feature-status]');
  if (features.length < 2 || !status) return;

  const count = features.length;
  const lastIndex = count - 1;
  const examples = features.map((feature) => feature.querySelector('.feature-visual img'));
  hero.style.setProperty('--feature-steps', String(lastIndex));
  const scrollingMedia = window.matchMedia(
    '(prefers-reduced-motion: no-preference) and (min-height: 33rem)',
  );
  const startIndex = features.findIndex((feature) => feature.getAttribute('aria-pressed') === 'true');
  let activeIndex = null;
  let progress;
  let scrollRange;
  let measurePending = true;
  let framePending = false;

  const clamp = (value, max) => Math.max(0, Math.min(value, max));

  function render(value) {
    if (value === progress) return;
    progress = value;
    const index = Math.round(value);
    const selectionChanged = index !== activeIndex;

    for (const [featureIndex, feature] of features.entries()) {
      const position = featureIndex - value;
      const distance = Math.abs(position);
      const opacity = clamp((2.48 - distance) * 2, 1);
      feature.style.setProperty('--feature-position', String(position));
      feature.style.setProperty('--feature-focus', String(Math.max(0, 1 - distance)));
      feature.style.setProperty('--feature-depth', String(distance));
      feature.style.opacity = String(opacity);
      feature.toggleAttribute('data-feature-offscreen', opacity === 0);

      if (selectionChanged) {
        const selected = featureIndex === index;
        feature.setAttribute('aria-pressed', String(selected));
        if (selected && examples[featureIndex]?.id) {
          feature.setAttribute('aria-describedby', examples[featureIndex].id);
        } else {
          feature.removeAttribute('aria-describedby');
        }
      }
    }

    if (selectionChanged) {
      if (activeIndex !== null) status.textContent = '';
      activeIndex = index;
    }
  }

  function measure() {
    measurePending = false;
    hero.toggleAttribute('data-feature-scrolling', scrollingMedia.matches);
    scrollRange = undefined;
    if (!scrollingMedia.matches) return;

    const distance = track.offsetHeight - stage.offsetHeight;
    if (distance <= 0) {
      hero.removeAttribute('data-feature-scrolling');
      return;
    }

    const stickyTop = Number.parseFloat(window.getComputedStyle(stage).top) || 0;
    const start = track.getBoundingClientRect().top + window.scrollY - stickyTop;
    scrollRange = { start, distance };
  }

  function update() {
    framePending = false;
    if (measurePending) measure();
    if (!scrollRange) {
      render(activeIndex ?? Math.max(0, startIndex));
      return;
    }

    const ratio = (window.scrollY - scrollRange.start) / scrollRange.distance;
    render(clamp(ratio * lastIndex, lastIndex));
  }

  function requestUpdate() {
    if (framePending) return;
    framePending = true;
    window.requestAnimationFrame(update);
  }

  function requestMeasure() {
    measurePending = true;
    requestUpdate();
  }

  function select(target, focus) {
    if (measurePending) measure();
    const index = clamp(target, lastIndex);
    render(index);
    if (scrollRange) {
      const top = scrollRange.start + scrollRange.distance * index / lastIndex;
      window.scrollTo({ top, behavior: 'instant' });
    }

    const feature = features[index];
    const title = feature.querySelector('[data-feature-title]')?.textContent.trim();
    status.textContent = title ? `${title}, ${index + 1} of ${count}.` : `${index + 1} of ${count}.`;
    if (focus) feature.focus({ preventScroll: true });
  }

  for (const [index, feature] of features.entries()) {
    feature.addEventListener('click', () => select(index, false));
    feature.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;

      let target;
      switch (event.key) {
        case 'ArrowUp':
          target = index - 1;
          break;
        case 'ArrowDown':
          target = index + 1;
          break;
        case 'Home':
          target = 0;
          break;
        case 'End':
          target = lastIndex;
          break;
        default:
          return;
      }

      event.preventDefault();
      select(target, true);
    });
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestMeasure, { passive: true });
  window.addEventListener('pageshow', requestMeasure);
  window.addEventListener('load', requestMeasure, { once: true });
  scrollingMedia.addEventListener('change', requestMeasure);
  requestUpdate();
})();
