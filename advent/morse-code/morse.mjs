export const alphabet = Object.freeze({
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..',
  J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
  S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....',
  6: '-....', 7: '--...', 8: '---..', 9: '----.'
});

const characters = new Map(Object.entries(alphabet).map(([letter, code]) => [code, letter]));

export function translate(value, mode) {
  const input = value.trim();
  if (!input) throw new Error('Внеси порака за превод.');

  if (mode === 'encode') {
    const unsupported = [...new Set([...input].filter(char => !/[A-Za-z0-9\s]/.test(char)))];
    if (unsupported.length) {
      throw new Error(`Неподдржани знаци: ${unsupported.slice(0, 8).join(' ')}. Користи A–Z, 0–9 и празни места.`);
    }
    const words = input.toUpperCase().split(/\s+/).map(word => [...word].map(char => alphabet[char]));
    return { words, result: words.map(word => word.join(' ')).join(' / ') };
  }

  const words = input.replace(/[·•]/g, '.').replace(/[−–—]/g, '-').split('/').map(word => word.trim().split(/\s+/));
  if (words.some(word => !word[0])) throw new Error('Стави по еден / само меѓу два зборови.');
  const invalid = words.flat().find(token => !characters.has(token));
  if (invalid) {
    throw new Error(`Непознат Морзеов запис „${invalid.slice(0, 16)}“. Користи точки и црти, празно место меѓу знаци и / меѓу зборови.`);
  }
  return { words, result: words.map(word => word.map(code => characters.get(code)).join('')).join(' ') };
}

export function timeline(words) {
  const steps = [];
  words.forEach((word, wordIndex) => {
    if (wordIndex) steps.push({ symbol: '', units: 7 });
    word.forEach((character, characterIndex) => {
      if (characterIndex) steps.push({ symbol: '', units: 3 });
      [...character].forEach((symbol, symbolIndex) => {
        if (symbolIndex) steps.push({ symbol: '', units: 1 });
        steps.push({ symbol, units: symbol === '.' ? 1 : 3 });
      });
    });
  });
  return steps;
}
