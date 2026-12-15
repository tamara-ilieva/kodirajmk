(() => {
  'use strict';

  const toggle = document.querySelector('[data-dots-toggle]');
  const labels = [];
  for (const token of document.querySelectorAll('[data-braille]')) {
    const symbol = token.querySelector('code');
    const label = token.querySelector('[data-dot-label]');
    const cells = [...symbol.textContent].map(cell => {
      const mask = cell.codePointAt(0) - 0x2800;
      const dots = [1, 2, 3, 4, 5, 6].filter(dot => mask & (1 << (dot - 1)));
      return 'dots ' + dots.join(' ');
    });
    const text = cells.join(' / ');
    // Keep a single equivalent description available to a screen reader in either mode.
    symbol.setAttribute('aria-hidden', 'true');
    label.textContent = text;
    label.hidden = false;
    labels.push(label);
  }
  function sync() {
    for (const label of labels) label.classList.toggle('mission-visually-hidden', !toggle.checked);
  }
  toggle.addEventListener('change', sync);
  sync();
})();
