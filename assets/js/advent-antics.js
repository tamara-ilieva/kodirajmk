(() => {
  'use strict';

  const trigger = document.querySelector('[data-grinch-trigger]');
  const template = document.querySelector('template[data-grinch-prank]');
  if (!trigger || !template) return;

  const board = trigger.closest('[data-advent-content]');
  const stage = document.createElement('div');
  stage.className = 'grinch-prank-stage';
  stage.setAttribute('role', 'status');
  document.body.append(stage);

  let dismissTimer;
  trigger.disabled = false;
  trigger.addEventListener('click', () => {
    if (board?.hidden) return;
    clearTimeout(dismissTimer);
    stage.replaceChildren(template.content.cloneNode(true));
    dismissTimer = setTimeout(() => stage.replaceChildren(), 3600);
  });
})();
