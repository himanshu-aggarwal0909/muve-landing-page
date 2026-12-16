(() => {
  for (const carousel of document.querySelectorAll('[data-carousel]')) {
    const tabList = carousel.querySelector('[role="tablist"]');
    const slideView = carousel.querySelector('[data-slide-view]');
    if (!tabList || !slideView) continue;

    const tabs = Array.from(tabList.querySelectorAll('button[data-product-tab]'));
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
    if (tabs.length < 2 || panels.some((panel) =>
      !panel?.matches('[data-product-panel]') || !slideView.contains(panel),
    )) continue;

    let selectedIndex = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
    let swipeStart;

    function select(index, moveFocus = false) {
      const nextIndex = Math.max(0, Math.min(index, tabs.length - 1));
      const previousPanel = panels[selectedIndex];
      const focusInPreviousPanel = nextIndex !== selectedIndex &&
        previousPanel?.contains(document.activeElement);
      selectedIndex = nextIndex;

      tabs.forEach((tab, tabIndex) => {
        const selected = tabIndex === selectedIndex;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panels[tabIndex].hidden = !selected;
      });

      if (moveFocus || focusInPreviousPanel) {
        tabs[selectedIndex].focus({ preventScroll: true });
      }
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => select(index));
      tab.addEventListener('keydown', (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

        let nextIndex;
        switch (event.key) {
          case 'ArrowLeft':
            nextIndex = index - 1;
            break;
          case 'ArrowRight':
            nextIndex = index + 1;
            break;
          case 'Home':
            nextIndex = 0;
            break;
          case 'End':
            nextIndex = tabs.length - 1;
            break;
          default:
            return;
        }

        event.preventDefault();
        select(nextIndex, true);
      });
    });

    slideView.addEventListener('touchstart', (event) => {
      swipeStart = event.touches.length === 1 ? event.touches[0] : undefined;
    }, { passive: true });
    slideView.addEventListener('touchcancel', () => {
      swipeStart = undefined;
    }, { passive: true });
    slideView.addEventListener('touchend', (event) => {
      const start = swipeStart;
      swipeStart = undefined;
      if (!start || event.touches.length) return;

      const end = Array.from(event.changedTouches).find((touch) => touch.identifier === start.identifier);
      if (!end) return;

      const horizontal = end.clientX - start.clientX;
      const vertical = end.clientY - start.clientY;
      const distance = Math.abs(horizontal);
      if (distance < 50 || distance <= Math.abs(vertical) * 1.4) return;

      select(selectedIndex + (horizontal < 0 ? 1 : -1));
    }, { passive: true });

    select(selectedIndex);
  }
})();
