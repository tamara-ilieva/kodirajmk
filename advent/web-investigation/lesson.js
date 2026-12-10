(() => {
  'use strict';

  const lab = document.querySelector('[data-web-lab]');
  const select = lab.querySelector('[data-view]');
  const request = lab.querySelector('[data-request]');
  const status = lab.querySelector('[data-request-status]');
  const display = lab.querySelector('[data-inspection]');
  const fixture = lab.querySelector('[data-fixture]');
  const hours = lab.querySelector('[data-hours]');
  const fixtureMarkup = () => fixture.innerHTML.trim().replace(/^ +/gm, '').replace(/></g, '>\n<');
  const source = [document.querySelector('meta[charset]').outerHTML, fixtureMarkup()].join('\n');
  let network = 'Сè уште нема барање. Притисни „Вчитај распоред“.';

  function render() {
    const views = { source, dom: fixtureMarkup(), network };
    display.textContent = views[select.value];
  }

  select.addEventListener('change', render);
  request.addEventListener('click', async () => {
    request.disabled = true;
    select.value = 'network';
    status.textContent = 'Се вчитува распоредот…';
    network = 'GET library-hours.json\nСе чека одговор…';
    render();
    try {
      const response = await fetch('library-hours.json', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const items = data.map(({ day, hours: time }) => {
        const item = document.createElement('li');
        item.textContent = `${day} · ${time}`;
        return item;
      });
      hours.replaceChildren(...items);
      network = `GET library-hours.json\nHTTP ${response.status}\n\n${JSON.stringify(data, null, 2)}`;
      status.textContent = 'Распоредот е вчитан. Избери „Тековен DOM“ за да ги видиш додадените елементи.';
    } catch (error) {
      network = `GET library-hours.json\n${error.message}`;
      status.textContent = 'Распоредот не се вчита. Отвори ја лекцијата преку локален HTTP-сервер и обиди се повторно.';
    } finally {
      request.disabled = false;
      render();
    }
  });
  render();
})();
