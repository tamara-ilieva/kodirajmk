(() => {
  'use strict';

  const side = 7;
  const start = 21;
  const goal = 27;
  const adjacent = (index, rowDelta, columnDelta) => {
    const row = Math.floor(index / side) + rowDelta;
    const column = index % side + columnDelta;
    return row >= 0 && row < side && column >= 0 && column < side ? row * side + column : -1;
  };

  let terrain;
  const moves = [[-1, 0], [0, 1], [1, 0], [0, -1]];
  const neighbors = index => moves.map(([r, c]) => adjacent(index, r, c))
    .filter(next => next >= 0 && terrain[next] !== 'wall');
  const weight = index => terrain[index] === 'rough' ? 5 : 1;
  const manhattan = index =>
    Math.abs(Math.floor(goal / side) - Math.floor(index / side)) + Math.abs(goal % side - index % side);

  function unweightedSearch(depthFirst) {
    const open = [{ id: start, parent: null }];
    const discovered = new Set([start]);
    const parent = new Map();
    const visited = [];
    while (open.length) {
      const item = depthFirst ? open.pop() : open.shift();
      if (parent.has(item.id)) continue;
      parent.set(item.id, item.parent);
      visited.push(item.id);
      if (item.id === goal) break;

      const next = neighbors(item.id);
      if (depthFirst) {
        for (const id of next.reverse()) {
          if (!parent.has(id)) open.push({ id, parent: item.id });
        }
      } else {
        for (const id of next) {
          if (discovered.has(id)) continue;
          discovered.add(id);
          open.push({ id, parent: item.id });
        }
      }
    }
    return { parent, visited };
  }

  function weightedSearch(useHeuristic) {
    const open = new Set([start]);
    const closed = new Set();
    const cost = new Map([[start, 0]]);
    const parent = new Map([[start, null]]);
    const visited = [];
    const priority = id => cost.get(id) + (useHeuristic ? manhattan(id) : 0);
    while (open.size) {
      const id = [...open].reduce((best, next) => priority(next) < priority(best) ? next : best);
      open.delete(id);
      closed.add(id);
      visited.push(id);
      if (id === goal) break;

      for (const next of neighbors(id)) {
        if (closed.has(next)) continue;
        const total = cost.get(id) + weight(next);
        if (total >= (cost.get(next) ?? Infinity)) continue;
        cost.set(next, total);
        parent.set(next, id);
        open.add(next);
      }
    }
    return { parent, visited };
  }

  function solve(algorithm) {
    const { parent, visited } = algorithm === 'BFS' || algorithm === 'DFS'
      ? unweightedSearch(algorithm === 'DFS')
      : weightedSearch(algorithm === 'A*');
    const path = [];
    if (parent.has(goal)) {
      for (let id = goal; id !== null; id = parent.get(id)) path.push(id);
      path.reverse();
    }
    const cost = path.slice(1).reduce((sum, id) => sum + weight(id), 0);
    return { path, cost, visited };
  }

  const lab = document.querySelector('[data-path-demo]');
  const grid = lab.querySelector('[data-grid]');
  const mode = lab.querySelector('[data-terrain]');
  const algorithm = lab.querySelector('[data-algorithm]');
  const step = lab.querySelector('[data-step]');
  const nextStep = lab.querySelector('[data-next-step]');
  const status = lab.querySelector('[data-path-status]');
  let search;
  let cursor = start;

  const buttons = Array.from({ length: side * side }, (_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.index = String(index);
    return button;
  });
  grid.replaceChildren(...buttons);

  function draw() {
    const count = Number(step.value);
    const visited = new Set(search?.visited.slice(0, count));
    const finished = Boolean(search && count === search.visited.length);
    const route = new Set(finished ? search.path : []);
    const descriptions = { wall: 'пречка', rough: 'трошок 5', plain: 'трошок 1' };
    for (const [index, button] of buttons.entries()) {
      const endpoint = index === start ? 'почеток' : index === goal ? 'цел' : '';
      const label = [endpoint || descriptions[terrain[index]]];
      if (route.has(index)) label.push('на патот');
      if (visited.has(index)) label.push('посетено');
      button.setAttribute('aria-label', `Ред ${Math.floor(index / side) + 1}, колона ${index % side + 1}, ${label.join(', ')}`);
      button.tabIndex = index === cursor ? 0 : -1;
      button.dataset.terrain = terrain[index];
      button.dataset.visited = String(visited.has(index));
      button.dataset.path = String(route.has(index));
      button.textContent = index === start ? 'П' : index === goal ? 'Ц'
        : route.has(index) ? '◆' : terrain[index] === 'wall' ? '×'
        : terrain[index] === 'rough' ? '5' : visited.has(index) ? '·' : '';
    }
    nextStep.disabled = !search || finished;
    if (!search) {
      status.textContent = 'Избери алгоритам и притисни „Најди пат“.';
    } else if (finished) {
      const result = search.path.length
        ? `${search.path.length - 1} чекори, вкупен трошок ${search.cost}.`
        : 'Нема прооден пат до целта.';
      status.textContent = `${algorithm.value} · ${result} Посетени полиња: ${count}.`;
    } else {
      const index = search.visited[count - 1];
      const position = index === undefined ? '' : ` Последно поле: ред ${Math.floor(index / side) + 1}, колона ${index % side + 1}.`;
      status.textContent = `${algorithm.value} · Посети: ${count} од ${search.visited.length}.${position}`;
    }
  }

  function clearSearch() {
    search = undefined;
    step.max = '0';
    step.value = '0';
    step.disabled = true;
    draw();
  }

  function reset() {
    terrain = Array(side * side).fill('plain');
    for (const index of [22, 23, 24, 25, 26]) terrain[index] = 'rough';
    for (const index of [8, 10, 32, 39]) terrain[index] = 'wall';
    clearSearch();
  }

  grid.addEventListener('click', event => {
    const button = event.target.closest('button[data-index]');
    if (!button) return;
    cursor = Number(button.dataset.index);
    if (cursor !== start && cursor !== goal) {
      terrain[cursor] = terrain[cursor] === mode.value ? 'plain' : mode.value;
      clearSearch();
    } else {
      draw();
    }
  });
  grid.addEventListener('focusin', event => {
    const button = event.target.closest('button[data-index]');
    if (button) {
      buttons[cursor].tabIndex = -1;
      cursor = Number(button.dataset.index);
      button.tabIndex = 0;
    }
  });
  grid.addEventListener('keydown', event => {
    const directions = { ArrowUp: moves[0], ArrowRight: moves[1], ArrowDown: moves[2], ArrowLeft: moves[3] };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    const target = adjacent(cursor, ...direction);
    if (target >= 0) buttons[target].focus();
  });
  lab.querySelector('[data-run-path]').addEventListener('click', () => {
    search = solve(algorithm.value);
    step.max = String(search.visited.length);
    step.value = step.max;
    step.disabled = false;
    draw();
  });
  lab.querySelector('[data-reset-path]').addEventListener('click', reset);
  algorithm.addEventListener('change', clearSearch);
  step.addEventListener('input', draw);
  nextStep.addEventListener('click', () => {
    step.value = String(Math.min(Number(step.max), Number(step.value) + 1));
    draw();
  });
  reset();
})();
