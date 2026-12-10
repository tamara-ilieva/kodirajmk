(() => {
  'use strict';

  // The exercise uses clean, Version 1-L byte-mode QR labels with mask 0.
  function readLabel(rows) {
    const reserved = (x, y) => x === 6 || y === 6 ||
      (x <= 8 && y <= 8) || (x >= 13 && y <= 8) || (x <= 8 && y >= 13);
    let bits = '';
    for (let right = 20; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      const up = ((right + 1) & 2) === 0;
      for (let row = 0; row < 21; row++) {
        const y = up ? 20 - row : row;
        for (const x of [right, right - 1]) {
          if (!reserved(x, y)) bits += ((rows[y] >>> (20 - x)) & 1) ^ Number((x + y) % 2 === 0);
        }
      }
    }
    if (!bits.startsWith('0100')) return '';
    const length = parseInt(bits.slice(4, 12), 2);
    return Array.from({ length }, (_, i) =>
      String.fromCharCode(parseInt(bits.slice(12 + 8 * i, 20 + 8 * i), 2))).join('');
  }

  for (const label of document.querySelectorAll('.qr-label')) {
    const canvas = label.querySelector('canvas');
    const rows = canvas.dataset.qr.split(',').map(hex => parseInt(hex, 16));
    const context = canvas.getContext('2d');
    if (context) {
      context.fillStyle = '#fff';
      context.fillRect(0, 0, 174, 174);
      context.fillStyle = '#000';
      rows.forEach((row, y) => {
        for (let x = 0; x < 21; x++) {
          if ((row >>> (20 - x)) & 1) context.fillRect((x + 4) * 6, (y + 4) * 6, 6, 6);
        }
      });
    }
    label.querySelector('button').addEventListener('click', () => {
      label.querySelector('output').textContent = readLabel(rows);
    });
  }
})();
