import { alphabet, timeline } from '../morse-code/morse.mjs';

const stages = [...document.querySelectorAll('.final-stage')];
const progress = [...document.querySelectorAll('.final-progress li')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let activeStage = 0;

function showStage(index) {
  activeStage = index;
  stages.forEach((stage, position) => {
    stage.hidden = position !== index;
    const marker = progress[position];
    if (position === index) marker.setAttribute('aria-current', 'step');
    else marker.removeAttribute('aria-current');
    if (position < index && !marker.hasAttribute('data-complete')) {
      marker.dataset.complete = '';
      marker.setAttribute('aria-label', `${marker.lastChild.textContent.trim()} complete`);
      marker.querySelector('span').textContent = '✓';
    }
  });
  stages[index].querySelector('h3').focus();
}

const morseGroups = document.querySelector('#morse-text').textContent.trim().split(/\s+/);
const signalSteps = timeline([morseGroups]);
const letterCodes = new Map(Object.entries(alphabet).map(([letter, code]) => [code, letter]));
const signalAnswer = morseGroups.map(code => letterCodes.get(code)).join('');
const lamp = document.querySelector('#signal-lamp');
const signalTerminal = lamp.closest('.signal-terminal');
const playSignal = document.querySelector('#play-signal');
const morseAlphabet = document.querySelector('#morse-alphabet');
const speakMorse = code => [...code].map(symbol => symbol === '.' ? 'dot' : 'dash').join(' ');
let signalTimer;

for (const [letter, code] of Object.entries(alphabet)) {
  if (!/^[A-Z]$/.test(letter)) continue;
  const entry = document.createElement('div');
  const name = document.createElement('dt');
  const value = document.createElement('dd');
  name.textContent = letter;
  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  visual.textContent = code;
  const description = document.createElement('span');
  description.className = 'final-sr-only';
  description.textContent = speakMorse(code);
  value.append(visual, description);
  entry.append(name, value);
  morseAlphabet.append(entry);
}

function stopSignal() {
  clearTimeout(signalTimer);
  signalTimer = undefined;
  lamp.classList.remove('is-lit');
  delete signalTerminal.dataset.pulse;
  playSignal.textContent = 'Replay signal';
}

function playSignalStep(index) {
  if (index === signalSteps.length) {
    stopSignal();
    return;
  }
  const step = signalSteps[index];
  lamp.classList.toggle('is-lit', Boolean(step.symbol));
  signalTerminal.dataset.pulse = step.symbol;
  signalTimer = setTimeout(() => playSignalStep(index + 1), step.units * 420);
}

playSignal.addEventListener('click', () => {
  if (signalTimer !== undefined) {
    stopSignal();
    return;
  }
  playSignal.textContent = 'Stop signal';
  playSignalStep(0);
});

document.querySelector('#signal-form').addEventListener('submit', event => {
  event.preventDefault();
  if (activeStage !== 0) return;
  const input = document.querySelector('#signal-answer');
  if (input.value.trim().toUpperCase() !== signalAnswer) {
    document.querySelector('#signal-feedback').textContent = 'Signal rejected. The Grinch heard that and hung up. Check each Morse group and try again.';
    return;
  }
  stopSignal();
  showStage(1);
});

const circuitBoard = document.querySelector('.switchboard');
document.querySelector('#circuit-form').addEventListener('submit', event => {
  event.preventDefault();
  if (activeStage !== 1) return;
  const switches = [...event.currentTarget.querySelectorAll('[role="switch"]')];
  const [a, b, c, d] = switches.map(control => control.checked);
  if (!(b && c === a && d !== a && switches.filter(control => control.checked).length === 2)) {
    document.querySelector('#circuit-feedback').textContent = 'The safety relay tripped. The Grinch suggests reading the wiring rules.';
    if (!reducedMotion.matches) {
      circuitBoard.animate([{ transform: 'rotate(-.45deg)' }, { transform: 'rotate(.35deg)' }, { transform: 'rotate(0)' }], 220);
    }
    return;
  }
  showStage(2);
  restartIdleTimer();
});

const escapeGrid = document.querySelector('#escape-grid');
const [finishButton, ...decoys] = escapeGrid.querySelectorAll('button');
const grinchLine = document.querySelector('#grinch-line');
const buttonState = document.querySelector('#button-state');
const grinchMessages = [
  'Aww. You nearly pressed a rectangle.',
  'I moved it six inches and ruined your entire plan.',
  'I made spares. They are exactly as helpful as I am.',
  'The copy machine is finally earning its keep.',
  'Keep chasing it. The reindeer are taking bets.',
  'This is what happens when you give furniture free will.',
  'Any faster and I’ll have to start charging admission.'
];
const decoyMessages = [
  'Congratulations on your purchase of one decorative button.',
  'That button does absolutely nothing. I designed it myself.'
];
const nextSlot = ['3', '2', '0', '1'];
let attempts = 0;
let idleTimer;
let stable = false;
let lastAttempt = -Infinity;

function restartIdleTimer() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    stable = true;
    escapeGrid.dataset.stable = '';
    delete escapeGrid.dataset.alert;
    const focusOnDecoy = decoys.includes(document.activeElement);
    if (focusOnDecoy) finishButton.focus({ preventScroll: true });
    const visibleDecoys = decoys.filter(button => !button.hidden);
    visibleDecoys.forEach(button => { button.disabled = true; });
    if (reducedMotion.matches) {
      visibleDecoys.forEach(button => { button.hidden = true; });
    } else if (visibleDecoys.length) {
      visibleDecoys.forEach(button => { button.dataset.deflating = ''; });
      setTimeout(() => visibleDecoys.forEach(button => { button.hidden = true; }), 460);
    }
    buttonState.textContent = 'Countermeasures offline · release ready';
    grinchLine.textContent = 'I see you’ve weaponized patience.';
  }, 10_000);
}

function moveButton(button, slot) {
  const before = button.getBoundingClientRect();
  button.getAnimations().forEach(animation => animation.cancel());
  button.dataset.slot = slot;
  if (reducedMotion.matches || button.hidden) return;
  const after = button.getBoundingClientRect();
  button.animate([
    { transform: `translate(${before.left - after.left}px, ${before.top - after.top}px)` },
    { transform: 'translate(0, 0)' }
  ], { duration: 170, easing: 'cubic-bezier(.15,.75,.2,1)' });
}

function evade(pressedButton) {
  const previous = finishButton.dataset.slot;
  const destination = nextSlot[Number(previous)];
  const swap = decoys.find(button => button.dataset.slot === destination);
  moveButton(swap, previous);
  moveButton(finishButton, destination);
  attempts += 1;
  lastAttempt = performance.now();
  decoys.forEach((button, index) => { button.hidden = attempts < index + 3; });
  grinchLine.textContent = pressedButton && pressedButton !== finishButton && attempts > 3
    ? decoyMessages[attempts % decoyMessages.length]
    : grinchMessages[(attempts - 1) % grinchMessages.length];
  document.querySelector('#escape-hint').hidden = attempts < 3;
  if (attempts === 3) {
    escapeGrid.dataset.alert = '';
    buttonState.textContent = 'Countermeasures · decoys deployed';
  }
  restartIdleTimer();
}

escapeGrid.addEventListener('pointermove', event => {
  if (activeStage !== 2 || stable || event.pointerType !== 'mouse' || performance.now() - lastAttempt < 220) return;
  const button = finishButton.getBoundingClientRect();
  const margin = 14;
  if (event.clientX >= button.left - margin && event.clientX <= button.right + margin &&
      event.clientY >= button.top - margin && event.clientY <= button.bottom + margin) evade();
});

escapeGrid.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (activeStage !== 2 || !button) return;
  if (!stable) evade(button);
  else if (button === finishButton) beginFinale();
});

const unlockSequence = document.querySelector('#unlock-sequence');
const winterFinale = document.querySelector('#winter-finale');
const code = document.querySelector('#final-code');
const particles = document.querySelector('#winter-particles');
const random = (min, max) => min + Math.random() * (max - min);

function addParticles(kind, count) {
  const fragment = document.createDocumentFragment();
  for (let index = 0; index < count; index += 1) {
    const particle = document.createElement('i');
    particle.className = kind;
    particle.style.setProperty('--x', `${random(2, 98)}%`);
    particle.style.setProperty('--y', `${random(5, 83)}%`);
    particle.style.setProperty('--size', `${random(2, kind === 'confetti' ? 8 : 5)}px`);
    particle.style.setProperty('--drift', `${random(-55, 55)}px`);
    particle.style.setProperty('--duration', `${kind === 'confetti' ? random(2, 3.8) : random(4.5, 10)}s`);
    particle.style.setProperty('--delay', `${kind === 'confetti' ? random(0, .7) : -random(0, 10)}s`);
    fragment.append(particle);
  }
  particles.append(fragment);
}

function revealFinale() {
  unlockSequence.hidden = true;
  code.value = '241226';
  winterFinale.hidden = false;
  if (!reducedMotion.matches) {
    addParticles('snowflake', 34);
    addParticles('winter-spark', 16);
    addParticles('confetti', 36);
  }
  winterFinale.querySelector('h2').focus();
}

function beginFinale() {
  activeStage = 3;
  document.querySelector('#mission').hidden = true;
  if (reducedMotion.matches) {
    revealFinale();
    return;
  }
  unlockSequence.hidden = false;
  unlockSequence.querySelector('h2').focus();
  setTimeout(revealFinale, 3800);
}

document.querySelector('#copy-code').addEventListener('click', async () => {
  const status = document.querySelector('#copy-status');
  try {
    await navigator.clipboard.writeText(code.value);
    status.textContent = 'Code copied.';
  } catch {
    code.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch { /* Manual copy is still available. */ }
    status.textContent = copied ? 'Code copied.' : 'Code selected. Copy it with your device’s copy command.';
  }
});
