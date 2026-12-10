(() => {
  'use strict';

  // QR Version 1-L, byte mode. One block of 19 data and 7 correction codewords.
  function multiply(a, b) {
    let product = 0;
    for (; b; b >>>= 1) {
      if (b & 1) product ^= a;
      a = (a << 1) ^ (a & 0x80 ? 0x11d : 0);
    }
    return product;
  }

  function addCorrection(data) {
    let polynomial = [1];
    let root = 1;
    for (let degree = 0; degree < 7; degree++) {
      const next = [...polynomial, 0];
      polynomial.forEach((coefficient, index) => { next[index + 1] ^= multiply(root, coefficient); });
      polynomial = next;
      root = multiply(root, 2);
    }

    const remainder = [...data, ...Array(7).fill(0)];
    for (let index = 0; index < data.length; index++) {
      const factor = remainder[index];
      polynomial.forEach((coefficient, offset) => {
        remainder[index + offset] ^= multiply(coefficient, factor);
      });
    }
    return [...data, ...remainder.slice(-7)];
  }

  function encode(message) {
    let bits = '0100' + message.length.toString(2).padStart(8, '0');
    for (const character of message) bits += character.charCodeAt(0).toString(2).padStart(8, '0');
    bits += '0000';
    const bytes = bits.match(/.{8}/g).map(byte => parseInt(byte, 2));
    for (let pad = 0; bytes.length < 19; pad++) bytes.push(pad % 2 === 0 ? 0xec : 0x11);
    const payload = addCorrection(bytes).flatMap(byte =>
      Array.from({ length: 8 }, (_, index) => (byte >>> (7 - index)) & 1));

    const size = 21;
    const matrix = Array.from({ length: size }, () => Array(size).fill(null));
    const set = (x, y, dark) => { matrix[y][x] = Number(dark); };
    for (const [cx, cy] of [[3, 3], [17, 3], [3, 17]]) {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          const distance = Math.max(Math.abs(dx), Math.abs(dy));
          if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, distance !== 2 && distance !== 4);
        }
      }
    }
    for (let index = 8; index <= 12; index++) {
      set(index, 6, index % 2 === 0);
      set(6, index, index % 2 === 0);
    }

    // Format information for correction level L and mask 0, including BCH and the format mask.
    const format = index => (0x77c4 >>> index) & 1;
    for (let index = 0; index < 6; index++) set(8, index, format(index));
    set(8, 7, format(6));
    set(8, 8, format(7));
    set(7, 8, format(8));
    for (let index = 9; index < 15; index++) set(14 - index, 8, format(index));
    for (let index = 0; index < 8; index++) set(size - 1 - index, 8, format(index));
    for (let index = 8; index < 15; index++) set(8, size - 15 + index, format(index));
    set(8, size - 8, true);

    let bit = 0;
    for (let right = size - 1; right > 0; right -= 2) {
      if (right === 6) right = 5;
      const upward = ((right + 1) & 2) === 0;
      for (let row = 0; row < size; row++) {
        const y = upward ? size - 1 - row : row;
        for (let column = 0; column < 2; column++) {
          const x = right - column;
          if (matrix[y][x] === null) set(x, y, payload[bit++] ^ Number((x + y) % 2 === 0));
        }
      }
    }
    return matrix;
  }

  const demo = document.querySelector('[data-qr-demo]');
  const message = demo.querySelector('[data-message]');
  const guides = demo.querySelector('[data-guides]');
  const canvas = demo.querySelector('[data-qr-image]');
  const status = demo.querySelector('[data-qr-status]');
  const context = canvas.getContext('2d');

  function render() {
    const value = message.value;
    const valid = /^[\x20-\x7e]{1,17}$/.test(value);
    canvas.hidden = !valid;
    if (!valid) {
      status.textContent = 'Внеси од 1 до 17 печатливи ASCII-знаци.';
      return;
    }

    const matrix = encode(value);
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#000';
    matrix.forEach((row, y) => row.forEach((dark, x) => {
      if (dark) context.fillRect((x + 4) * 10, (y + 4) * 10, 10, 10);
    }));
    if (guides.checked) {
      context.strokeStyle = '#007345';
      context.lineWidth = 3;
      for (const [x, y] of [[4, 4], [18, 4], [4, 18]]) {
        context.strokeRect(x * 10 - 3, y * 10 - 3, 76, 76);
      }
    }
    canvas.setAttribute('aria-label', `QR-код за ${value}`);
    status.textContent = `${value.length} бајти · 21 × 21 модули.${guides.checked ? ' Обележани се трите обрасци за пронаоѓање.' : ''}`;
  }

  message.addEventListener('input', render);
  guides.addEventListener('change', render);
  render();
})();
