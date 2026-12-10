(() => {
  'use strict';

  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  const cells = '⠁⠃⠉⠙⠑⠋⠛⠓⠊⠚⠅⠇⠍⠝⠕⠏⠟⠗⠎⠞⠥⠧⠺⠭⠽⠵';
  const digits = '1234567890';
  const numeric = '⠼';
  const letterFor = cell => alphabet[cells.indexOf(cell)];

  function encode(text) {
    return text.split(' ').map(word => {
      if (/^[0-9]+$/.test(word)) return numeric + [...word].map(digit => cells[digits.indexOf(digit)]).join('');
      if (/^[a-z]*$/.test(word)) return [...word].map(letter => cells[alphabet.indexOf(letter)]).join('');
      throw new Error('Внеси мали латинични букви или цифри. Оддели ги зборовите и броевите со празно место.');
    }).join(' ');
  }

  function decode(text) {
    return text.split(/[ ⠀]/u).map(word => {
      if (word.startsWith(numeric)) {
        const number = [...word.slice(1)];
        if (!number.length || number.some(cell => !cells.slice(0, 10).includes(cell))) {
          throw new Error('По бројниот знак треба да стојат клетки за цифри.');
        }
        return number.map(cell => digits[cells.indexOf(cell)]).join('');
      }
      if ([...word].some(cell => !letterFor(cell))) throw new Error('Внеси поддржани шестточкови брајови клетки.');
      return [...word].map(letterFor).join('');
    }).join(' ');
  }

  const lab = document.querySelector('[data-braille-demo]');
  const direction = lab.querySelector('[data-direction]');
  const input = lab.querySelector('[data-braille-input]');
  const output = lab.querySelector('[data-braille-output]');
  const status = lab.querySelector('[data-braille-status]');
  const reverse = lab.querySelector('[data-reverse]');
  const dots = [...lab.querySelectorAll('[data-dot]')];

  function convert() {
    try {
      output.textContent = (direction.value === 'encode' ? encode : decode)(input.value);
      const length = output.textContent.length;
      status.textContent = length ? `Број на знаци во резултатот: ${length}.` : 'Внеси текст за конверзија.';
      reverse.disabled = !length;
    } catch (error) {
      output.textContent = '';
      status.textContent = error.message;
      reverse.disabled = true;
    }
  }

  function showCell() {
    const selected = dots.filter(button => button.getAttribute('aria-pressed') === 'true')
      .map(button => Number(button.dataset.dot)).sort((a, b) => a - b);
    const code = 0x2800 + selected.reduce((sum, dot) => sum + (1 << (dot - 1)), 0);
    const points = selected.length ? selected.join(', ') : 'нема';
    lab.querySelector('[data-cell]').textContent =
      `Точки: ${points}. Знак: ${String.fromCodePoint(code)}. Unicode: U+${code.toString(16).toUpperCase()}.`;
  }

  direction.addEventListener('change', convert);
  input.addEventListener('input', convert);
  reverse.addEventListener('click', () => {
    input.value = output.textContent;
    direction.value = direction.value === 'encode' ? 'decode' : 'encode';
    convert();
  });
  for (const dot of dots) {
    dot.addEventListener('click', () => {
      dot.setAttribute('aria-pressed', String(dot.getAttribute('aria-pressed') !== 'true'));
      showCell();
    });
  }
  convert();
  showCell();
})();
