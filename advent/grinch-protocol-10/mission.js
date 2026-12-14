(() => {
  'use strict';

  const desk = document.querySelector('[data-investigation]');
  const board = desk.querySelector('[data-bulletin]');
  const run = desk.querySelector('[data-live-run]');
  const view = desk.querySelector('[data-inspector]');
  const resource = desk.querySelector('[data-resource]');
  const resourceControl = desk.querySelector('[data-resource-control]');
  const display = desk.querySelector('[data-investigation-output]');
  const status = desk.querySelector('[data-investigation-status]');
  const refresh = desk.querySelector('[data-load-board]');
  const names = ['board-status.json', 'manifest-east.json', 'manifest-west.json'];
  const responses = new Map();
  const bulletin = () => board.outerHTML.trim().replace(/^ +/gm, '');
  const initial = bulletin();

  function render() {
    resourceControl.hidden = view.value !== 'network';
    const views = { source: initial, dom: bulletin(), network: responses.get(resource.value) ?? 'No request recorded. Refresh the bulletin.' };
    display.textContent = views[view.value];
  }

  async function load(name) {
    const response = await fetch(name, { cache: 'no-store' });
    if (!response.ok) {
      responses.set(name, 'GET ' + name + '\nHTTP ' + response.status);
      throw new Error('HTTP ' + response.status);
    }
    const data = await response.json();
    responses.set(name, 'GET ' + name + '\nHTTP ' + response.status + '\n\n' + JSON.stringify(data, null, 2));
    return data;
  }

  refresh.addEventListener('click', async () => {
    refresh.disabled = true;
    run.hidden = true;
    run.textContent = '';
    responses.clear();
    status.textContent = 'Requesting the public dispatch records…';
    render();
    const [bulletinResult, ...manifests] = await Promise.allSettled(names.map(load));
    if (bulletinResult.status === 'fulfilled') {
      const { revision, ticket } = bulletinResult.value;
      run.textContent = 'Current revision ' + revision + ' · Live ticket ' + ticket;
      run.hidden = false;
    }
    const complete = bulletinResult.status === 'fulfilled' && manifests.every(item => item.status === 'fulfilled');
    status.textContent = complete ? 'Bulletin refreshed. Compare the Live DOM with both manifest responses.' : 'One or more files failed to load. Open the challenge over HTTP and try again.';
    refresh.disabled = false;
    render();
  });
  view.addEventListener('change', render);
  resource.addEventListener('change', render);
  render();
})();
