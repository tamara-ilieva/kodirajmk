for (const menu of document.querySelectorAll('[data-menu]')) {
  let visits = 0;
  menu.addEventListener('click', event => {
    const choice = event.target.closest('[data-result]');
    if (!choice) return;
    visits += 1;
    menu.querySelector('[role="status"]').textContent = choice.dataset.result + ' Отворени ставки · ' + visits;
  });
}

const layout = document.getElementById('layout');
layout.addEventListener('click', () => {
  const active = document.getElementById('notice').classList.toggle('emphasis');
  layout.setAttribute('aria-pressed', String(active));
});

for (const lab of document.querySelectorAll('[data-target-lab]')) {
  const start = lab.querySelector('[data-start]');
  const target = lab.querySelector('[data-target]');
  const status = lab.querySelector('[role="status"]');
  let startedAt;
  start.addEventListener('click', () => {
    startedAt = performance.now();
    target.disabled = false;
    status.textContent = 'Сега избери „Запиши поен“.';
  });
  target.addEventListener('click', () => {
    const seconds = ((performance.now() - startedAt) / 1000).toLocaleString('mk-MK', { maximumFractionDigits: 2 });
    status.textContent = 'Запишан поен за ' + seconds + ' с. За нов обид избери „Старт“.';
    start.focus();
    target.disabled = true;
  });
}
