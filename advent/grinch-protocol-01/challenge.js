const reader = document.querySelector('.mail-dialog');
const readerTitle = reader.querySelector('h2');
const readerContent = reader.querySelector('.mail-dialog-content');

for (const message of document.querySelectorAll('.message')) {
  const messageId = message.querySelector('.title-bar p').textContent.trim();
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'window-button';
  open.textContent = 'Open';
  open.setAttribute('aria-label', `Open ${messageId}`);
  open.setAttribute('aria-haspopup', 'dialog');
  open.addEventListener('click', () => {
    readerTitle.textContent = messageId;
    const content = message.querySelector('.message-content').cloneNode(true);
    content.querySelector('h3').removeAttribute('id');
    readerContent.replaceChildren(content);
    reader.showModal();
  });
  message.querySelector('.window-controls').replaceWith(open);
}

const startMenu = document.querySelector('.start-menu');
const startButton = startMenu.querySelector('summary');

const mascot = document.querySelector('.mascot');
const desktop = document.querySelector('.desktop');
const mascotButton = mascot.querySelector('button');
const mascotImage = mascot.querySelector('img');
const mascotQuip = mascot.querySelector('.mascot-quip');
const mascotSnowball = mascot.querySelector('.mascot-snowball');
const antics = [
  { line: 'I shook the whole North Pole. You’re welcome.' },
  { line: 'One snowball. Whole desktop rattles. Pathetic.', snowball: true },
  { line: 'That rumble? My holiday spirit kicking in.' },
  { line: 'Oops. Did I knock the North Pole off its axis?', snowball: true }
];
let nextQuip = 0;
let quipTimer;
let mascotAnimation;
let snowballAnimation;
let desktopAnimation;
mascotButton.hidden = false;
mascotButton.addEventListener('click', () => {
  const antic = antics[nextQuip];
  mascotQuip.textContent = antic.line;
  nextQuip = (nextQuip + 1) % antics.length;
  mascotAnimation?.cancel();
  snowballAnimation?.cancel();
  desktopAnimation?.cancel();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    desktopAnimation = desktop.animate([
      { transform: 'translate(0, 0)' }, { transform: 'translate(-4px, 2px)' },
      { transform: 'translate(4px, -2px)' }, { transform: 'translate(-3px, 1px)' },
      { transform: 'translate(2px, -1px)' }, { transform: 'translate(0, 0)' }
    ], { duration: 380, easing: 'ease-out' });
    if (antic.snowball) {
      const distance = Math.round(mascot.clientWidth * .62);
      snowballAnimation = mascotSnowball.animate([
        { opacity: 1, transform: 'translate(0, 0) scale(.4)' },
        { opacity: 1, transform: `translate(-${distance / 2}px, -14px) scale(1)` },
        { opacity: 0, transform: `translate(-${distance}px, 7px) scale(1.7)` }
      ], { duration: 520, easing: 'ease-out' });
    } else {
      mascotAnimation = mascotImage.animate([
        { transform: 'rotate(0)' }, { transform: 'rotate(-9deg) scale(1.1)' },
        { transform: 'rotate(8deg) scale(1.1)' }, { transform: 'rotate(0)' }
      ], { duration: 420, easing: 'ease-in-out' });
    }
  }
  clearTimeout(quipTimer);
  quipTimer = setTimeout(() => { mascotQuip.textContent = ''; }, 2800);
});

document.querySelector('.taskbar').addEventListener('click', event => {
  const shortcut = event.target.closest('a[href^="#"]');
  if (!shortcut || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const target = document.getElementById(shortcut.hash.slice(1));
  startMenu.open = false;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'start' });
});

document.addEventListener('click', event => {
  if (!startMenu.contains(event.target)) startMenu.open = false;
});

startMenu.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !startMenu.open) return;
  startMenu.open = false;
  startButton.focus();
});

const snowButton = document.querySelector('.snow-button');
const snowScene = document.querySelector('.snow-scene');
let snowTimer;
snowButton.hidden = false;
snowButton.addEventListener('click', () => {
  startMenu.open = false;
  startButton.focus();
  const flakes = Array.from({ length: 16 }, (_, index) => {
    const flake = document.createElement('span');
    flake.textContent = index % 3 ? '✦' : '❄';
    flake.style.setProperty('--flake-x', `${(index * 37 + 5) % 96}%`);
    flake.style.setProperty('--flake-y', `${(index * 23 + 3) % 84}%`);
    flake.style.setProperty('--flake-delay', `${index % 5 * .13}s`);
    return flake;
  });
  snowScene.replaceChildren(...flakes);
  snowScene.hidden = false;
  clearTimeout(snowTimer);
  snowTimer = setTimeout(() => { snowScene.hidden = true; }, 3200);
});
