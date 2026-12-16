(() => {
  'use strict';

  const lab = document.querySelector('[data-route-board]');
  const cells = [...lab.querySelectorAll('[data-cell]')];
  const find = kind => cells.findIndex(cell => cell.dataset.kind === kind);
  const start = find('start');
  const pickup = find('pickup');
  const delivery = find('delivery');
  const columns = 7;
  const directions = { N: [-1, 0], E: [0, 1], S: [1, 0], W: [0, -1] };
  const status = lab.querySelector('[data-route-status]');
  const routeDisplay = lab.querySelector('[data-route-moves]');
  const fuelDisplay = lab.querySelector('[data-route-fuel]');
  const undo = lab.querySelector('[data-route-undo]');
  let trail = [{ index: start, move: '' }];

  function render(message = '') {
    const current = trail.at(-1).index;
    const reachedPickup = trail.some(step => step.index === pickup);
    const visited = new Set(trail.map(step => step.index));
    for (const [index, cell] of cells.entries()) {
      cell.toggleAttribute('data-route-visited', visited.has(index));
      if (current === index) cell.setAttribute('aria-current', 'location');
      else cell.removeAttribute('aria-current');
    }
    fuelDisplay.value = String(trail.slice(1).reduce((total, step) => total + Number(cells[step.index].dataset.cost), 0));
    routeDisplay.value = trail.map(step => step.move).join('') || '—';
    undo.disabled = trail.length === 1;
    const position = cells[current].dataset.cell;
    const pickupStatus = reachedPickup ? 'Parcel collected.' : 'Parcel still at C4.';
    status.textContent = [message, 'Position ' + position + '.', pickupStatus,
      current === delivery && reachedPickup ? 'Delivery reached. Check whether your route uses the least fuel.' : ''
    ].filter(Boolean).join(' ');
  }

  function move(direction) {
    const current = trail.at(-1).index;
    if (current === delivery && trail.some(step => step.index === pickup)) {
      render('This route has finished. Undo a move or reset to try another.');
      return;
    }
    const [dy, dx] = directions[direction];
    const y = Math.floor(current / columns) + dy;
    const x = current % columns + dx;
    const next = y * columns + x;
    if (x < 0 || x >= columns || y < 0 || next >= cells.length || !Number(cells[next].dataset.cost)) {
      render('That move is blocked.');
      return;
    }
    trail.push({ index: next, move: direction });
    render();
  }

  for (const button of lab.querySelectorAll('[data-move]')) {
    button.addEventListener('click', () => move(button.dataset.move));
  }
  undo.addEventListener('click', () => {
    if (trail.length > 1) trail.pop();
    render('Last move undone.');
  });
  lab.querySelector('[data-route-reset]').addEventListener('click', () => {
    trail = [{ index: start, move: '' }];
    render('Route reset.');
  });
  render();
})();
