(() => {
  'use strict';

  const desktop = document.getElementById('challenge');
  const briefing = document.getElementById('briefing');
  const countdown = document.getElementById('countdown');
  const start = document.getElementById('start');
  const terminal = document.getElementById('terminal');
  const log = document.getElementById('terminal-log');
  const progress = document.getElementById('progress');
  const progressFill = document.getElementById('progress-fill');
  const progressText = document.getElementById('progress-text');
  const reveal = document.getElementById('reveal');
  const confetti = document.getElementById('confetti');

  const sequence = [
    [0, 12, 'Accessing final leaderboard...'],
    [950, 29, 'Retrieving Creative Challenge results...'],
    [1950, 46, 'Recalculating participant rankings...'],
    [3000, 66, 'Generating final challenge...'],
    [4150, 92, 'Checking Christmas spirit...'],
    [5550, 96, 'ACCESS DENIED.']
  ];
  let countdownInterval;

  function beginCountdown() {
    if (desktop.hidden) return;
    releaseObserver.disconnect();
    const deadline = Date.now() + 5 * 60 * 1000;
    countdownInterval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      const minutes = String(Math.floor(remaining / 60)).padStart(2, '0');
      const seconds = String(remaining % 60).padStart(2, '0');
      countdown.textContent = minutes + ':' + seconds;
      if (!remaining) clearInterval(countdownInterval);
    }, 250);
  }

  function appendMessage(message, percent, denied) {
    const line = document.createElement('li');
    line.textContent = message;
    log.append(line);
    progress.setAttribute('aria-valuenow', percent);
    progressFill.style.width = percent + '%';
    progressText.textContent = percent + '%';
    if (denied) terminal.classList.add('chance-denied');
  }

  function celebrate() {
    document.getElementById('farewell').textContent = '24 days. Countless challenges. You survived.';
    const pieces = document.createDocumentFragment();
    for (let index = 0; index < 52; index += 1) {
      const piece = document.createElement('i');
      piece.style.setProperty('--x', Math.random() * 100 + '%');
      piece.style.setProperty('--y', Math.random() * 100 + '%');
      piece.style.setProperty('--drift', (Math.random() * 13 - 6.5) + 'vw');
      piece.style.setProperty('--delay', Math.random() * 0.7 + 's');
      piece.style.setProperty('--duration', (2.6 + Math.random()) + 's');
      piece.style.setProperty('--angle', Math.random() * 900 + 'deg');
      pieces.append(piece);
    }
    confetti.append(pieces);
    setTimeout(() => confetti.replaceChildren(), 4400);
  }

  function showReveal() {
    desktop.hidden = true;
    reveal.hidden = false;
    document.getElementById('error-title').focus({ preventScroll: true });
    window.scrollTo(0, 0);
    setTimeout(celebrate, 2500);
  }

  const releaseObserver = new MutationObserver(beginCountdown);
  releaseObserver.observe(desktop, { attributeFilter: ['hidden'] });
  beginCountdown();

  start.addEventListener('click', () => {
    clearInterval(countdownInterval);
    briefing.hidden = true;
    terminal.hidden = false;
    document.getElementById('terminal-title').focus();
    for (const [delay, percent, message] of sequence) {
      setTimeout(() => appendMessage(message, percent, message === 'ACCESS DENIED.'), delay);
    }
    setTimeout(showReveal, 7100);
  }, { once: true });
})();
