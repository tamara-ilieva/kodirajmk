(() => {
  'use strict';

  const consolePage = document.querySelector('.console');
  const layerButtons = [...document.querySelectorAll('[data-layer]')];
  const panels = layerButtons.map(button => document.getElementById(button.dataset.layer));
  const seals = [...document.querySelectorAll('.seal')];
  const progressSegments = [...document.querySelectorAll('.progress-track i')];
  const beginButton = document.querySelector('#begin');
  const keypadButton = document.querySelector('#show-keypad');
  const keypad = document.querySelector('#keypad');
  const elapsed = document.querySelector('#elapsed');
  const missionStatus = document.querySelector('#mission-status');
  const soundButton = document.querySelector('#sound');
  const storageKey = 'kodiraj.advent.grinch-vault.v1';
  const rewardDigits = ['7', '3', '0', '8'];
  const parcels = [4, 7, 2, 3, 6, 9, 8];
  const trace = parcels.reduce((charges, parcel) => {
    let charge = charges.at(-1) ?? 1;
    if (parcel % 2 === 0) charge += parcel / 2;
    else if (parcel > charge) charge += 1;
    else charge -= 2;
    if (charge >= 8) charge -= 5;
    return [...charges, charge];
  }, []);
  rewardDigits.push(String(trace.at(-1)));

  // Directions run clockwise from north. The two fixed ports are outside the board.
  const boardWidth = 4;
  const inlet = 4;
  const outlet = 15;
  const shapes = [
    'elbow', 'straight', 'straight', 'elbow',
    'elbow', 'elbow', 'elbow', 'straight',
    'elbow', 'elbow', 'elbow', 'elbow',
    'elbow', 'straight', 'straight', 'straight'
  ];
  const initialRotations = [0, 0, 1, 3, 2, 1, 0, 1, 3, 0, 3, 2, 2, 0, 1, 0];
  const directions = ['north', 'east', 'south', 'west'];
  const offsets = [-boardWidth, 1, boardWidth, -1];
  const circuitGrid = document.querySelector('#circuit-grid');

  function restoreMission() {
    const empty = { started: null, finished: null, solved: [], rotations: [...initialRotations] };
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey));
      if (!saved || !Number.isFinite(saved.started) || saved.started <= 0) return empty;
      const solved = Array.isArray(saved.solved) ? [...new Set(saved.solved)].filter(
        index => Number.isInteger(index) && index >= 0 && index < panels.length
      ) : [];
      const finished = solved.length === panels.length && Number.isFinite(saved.finished)
        && saved.finished >= saved.started ? saved.finished : null;
      const rotations = Array.isArray(saved.rotations) && saved.rotations.length === shapes.length
        && saved.rotations.every(value => Number.isInteger(value) && value >= 0)
        ? saved.rotations.map(value => value % 4) : empty.rotations;
      return { started: saved.started, finished, solved, rotations };
    } catch {
      return empty;
    }
  }

  const mission = restoreMission();
  let rotations = mission.rotations.map(value => value);
  let activePanel = panels.findIndex((panel, index) => !mission.solved.includes(index));
  let clockTimer;
  let soundContext;
  let soundEnabled = false;

  function saveMission() {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(mission));
    } catch {
      // The current game still works if browser storage is unavailable.
    }
  }

  function updateClock() {
    const seconds = mission.started === null ? 0 :
      Math.floor(Math.max(0, (mission.finished ?? Date.now()) - mission.started) / 1000);
    const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
    elapsed.textContent = `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function startMission() {
    if (mission.started !== null) return;
    mission.started = Date.now();
    beginButton.firstChild.textContent = 'Return to console ';
    updateClock();
    clockTimer = setInterval(updateClock, 250);
    saveMission();
  }

  function showPanel(index, focus = true) {
    activePanel = index;
    const showKeypad = index === -1;
    panels.forEach((panel, panelIndex) => {
      const current = panelIndex === index;
      panel.hidden = !current;
      if (current) layerButtons[panelIndex].setAttribute('aria-current', 'step');
      else layerButtons[panelIndex].removeAttribute('aria-current');
    });
    keypad.hidden = !showKeypad;
    if (showKeypad) keypadButton.setAttribute('aria-current', 'step');
    else keypadButton.removeAttribute('aria-current');
    if (focus) {
      const heading = showKeypad
        ? document.querySelector(mission.finished === null ? '#keypad-title' : '#victory-title')
        : panels[index].querySelector('h2');
      heading.focus();
    }
  }

  function firstUnsolved() {
    return panels.findIndex((panel, index) => !mission.solved.includes(index));
  }

  function playNotes(notes) {
    if (!soundEnabled || !soundContext || soundContext.state !== 'running') return;
    const start = soundContext.currentTime;
    notes.forEach((frequency, index) => {
      const time = start + index * .1;
      const tone = soundContext.createOscillator();
      const gain = soundContext.createGain();
      tone.type = 'sine';
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, time);
      gain.gain.exponentialRampToValueAtTime(.075, time + .016);
      gain.gain.exponentialRampToValueAtTime(.0001, time + .22);
      tone.connect(gain).connect(soundContext.destination);
      tone.start(time);
      tone.stop(time + .23);
    });
  }

  soundButton.addEventListener('click', async () => {
    if (soundEnabled) {
      soundEnabled = false;
    } else {
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        soundContext ??= new Audio();
        await soundContext.resume();
        soundEnabled = true;
      } catch {
        missionStatus.textContent = 'Sound is unavailable in this browser.';
      }
    }
    soundButton.setAttribute('aria-pressed', String(soundEnabled));
    soundButton.querySelector('span').textContent = soundEnabled ? 'on' : 'off';
    if (soundEnabled) playNotes([523]);
  });

  function ports(index) {
    const rotation = rotations[index];
    const secondPort = shapes[index] === 'straight' ? 2 : 1;
    return [rotation % 4, (rotation + secondPort) % 4];
  }

  function neighbor(index, direction) {
    const column = index % boardWidth;
    if ((direction === 1 && column === boardWidth - 1) || (direction === 3 && column === 0)) return -1;
    const next = index + offsets[direction];
    return next >= 0 && next < shapes.length ? next : -1;
  }

  function circuitStatus() {
    const powered = new Set();
    if (ports(inlet).includes(3)) powered.add(inlet);
    for (const index of powered) {
      for (const direction of ports(index)) {
        const next = neighbor(index, direction);
        if (next !== -1 && ports(next).includes((direction + 2) % 4)) powered.add(next);
      }
    }
    return {
      powered,
      connected: powered.size === shapes.length && ports(outlet).includes(1)
    };
  }

  const tileButtons = shapes.map((shape, index) => {
    const button = document.createElement('button');
    button.className = `tile ${shape}`;
    button.type = 'button';
    const wire = document.createElement('span');
    wire.className = 'tile-wire';
    wire.setAttribute('aria-hidden', 'true');
    button.append(wire);
    button.addEventListener('click', () => {
      rotations[index] += 1;
      commitCircuit();
    });
    circuitGrid.append(button);
    return button;
  });

  function drawCircuit() {
    const { powered, connected } = circuitStatus();
    circuitGrid.parentElement.classList.toggle('circuit-live', connected);
    tileButtons.forEach((button, index) => {
      button.firstElementChild.style.transform = `rotate(${rotations[index] * 90}deg)`;
      button.classList.toggle('powered', powered.has(index));
      const [first, second] = ports(index).map(port => directions[port]);
      const row = Math.floor(index / boardWidth) + 1;
      const column = index % boardWidth + 1;
      button.setAttribute('aria-label',
        `Row ${row}, column ${column}. ${first} to ${second}.${powered.has(index) ? ' Powered.' : ''}`);
    });
  }

  function commitCircuit() {
    startMission();
    mission.rotations = rotations.map(value => value % 4);
    saveMission();
    drawCircuit();
    document.querySelector('#circuit .feedback').textContent = '';
  }

  document.querySelector('#reset-circuit').addEventListener('click', () => {
    rotations = [...initialRotations];
    commitCircuit();
  });
  drawCircuit();

  const logFilter = document.querySelector('#log-filter');
  const logRows = [...document.querySelectorAll('.audit-log tbody tr')];
  logFilter.addEventListener('change', () => {
    startMission();
    let visible = 0;
    logRows.forEach(row => {
      row.hidden = logFilter.value !== '' && row.cells[2].textContent !== logFilter.value;
      if (!row.hidden) visible += 1;
    });
    document.querySelector('#log-count').textContent = `${visible} events`;
  });

  const validators = [
    form => new FormData(form).get('dispatch').trim().replace(/\s+/g, ' ').toUpperCase() === 'STAR UNDER SLED',
    form => {
      const { beacon, heater, relay, bypass, alarm } = form.elements;
      return beacon.checked !== heater.checked && heater.checked === relay.checked
        && bypass.checked !== alarm.checked && !(alarm.checked || (beacon.checked && bypass.checked));
    },
    form => {
      const answers = new FormData(form);
      return answers.get('incident').trim().toUpperCase() === 'E-448' && answers.get('crate') === rewardDigits[2];
    },
    () => circuitStatus().connected,
    form => new FormData(form).getAll('trace').every((value, index) => value === String(trace[index]))
  ];

  function refreshProgress() {
    document.querySelector('#progress').textContent = `${mission.solved.length} / ${panels.length} unlocked`;
    keypadButton.disabled = mission.solved.length !== panels.length;
    panels.forEach((panel, index) => {
      const solved = mission.solved.includes(index);
      const button = layerButtons[index];
      const name = button.querySelector('.layer-name').textContent;
      const digit = rewardDigits[index];
      button.setAttribute('aria-label', `Lock ${index + 1}, ${name}, ${solved ? `unlocked, digit ${digit}` : 'locked'}`);
      button.classList.toggle('unlocked', solved);
      seals[index].classList.toggle('unlocked', solved);
      progressSegments[index].classList.toggle('unlocked', solved);
      if (!solved || panel.classList.contains('solved')) return;
      panel.classList.add('solved');
      if (panel.id === 'circuit') panel.querySelector('fieldset').disabled = true;
      else panel.querySelector('form').hidden = true;
      panel.querySelector('.feedback').textContent = `Lock ${index + 1} unlocked. Recovered digit ${digit}.`;
      panel.querySelector('.next').hidden = false;
    });
    for (const next of document.querySelectorAll('.next:not([hidden])')) {
      next.firstChild.textContent = keypadButton.disabled ? 'Next security layer ' : 'Go to vault keypad ';
    }
  }

  panels.forEach((panel, index) => {
    const form = panel.querySelector('form');
    const feedback = panel.querySelector('.feedback');
    form.addEventListener('input', () => {
      startMission();
      feedback.textContent = '';
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (mission.solved.includes(index)) return;
      startMission();
      if (!validators[index](form)) {
        feedback.textContent = 'Access denied. Check your work and try again.';
        playNotes([175, 147]);
        return;
      }
      mission.solved.push(index);
      saveMission();
      refreshProgress();
      playNotes([392, 523, 659]);
      panel.querySelector('.next').focus();
    });
    panel.querySelector('.next').addEventListener('click', () => {
      const following = panels.findIndex((candidate, candidateIndex) => candidateIndex > index
        && !mission.solved.includes(candidateIndex));
      showPanel(following === -1 ? firstUnsolved() : following);
    });
    layerButtons[index].addEventListener('click', () => {
      startMission();
      showPanel(index);
    });
  });

  beginButton.addEventListener('click', () => {
    startMission();
    showPanel(activePanel);
  });
  keypadButton.addEventListener('click', () => showPanel(-1));

  const vaultEntry = document.querySelector('#vault-entry');
  const keypadFeedback = keypad.querySelector('.feedback');

  function snowAndConfetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#ff9a91', '#f2c465', '#c8f693', '#76cbad'];
    const celebration = document.querySelector('#celebration');
    for (let index = 0; index < 90; index += 1) {
      const isSnow = index % 2 === 0;
      const particle = document.createElement('i');
      particle.className = isSnow ? 'particle snow' : 'particle';
      particle.style.setProperty('--x', `${(index * 37) % 100}%`);
      particle.style.setProperty('--size', `${isSnow ? 3 + index % 4 : 5 + index % 5}px`);
      particle.style.setProperty('--color', isSnow ? '#fff9eb' : colors[Math.floor(index / 2) % colors.length]);
      particle.style.setProperty('--time', `${3 + (index % 7) * .25}s`);
      particle.style.setProperty('--delay', `${.65 + (index % 9) * .13}s`);
      particle.style.setProperty('--drift', `${-80 + (index * 29) % 161}px`);
      particle.style.setProperty('--spin', `${180 + index * 19}deg`);
      celebration.append(particle);
    }
    setTimeout(() => celebration.replaceChildren(), 6500);
  }

  function revealVictory(animate) {
    clearInterval(clockTimer);
    updateClock();
    vaultEntry.hidden = true;
    document.querySelector('#keypad-title').hidden = true;
    document.querySelector('#keypad-instructions').hidden = true;
    keypadFeedback.textContent = '';
    keypad.setAttribute('aria-labelledby', 'victory-title');
    document.querySelector('#final-code').textContent = rewardDigits.join('');
    const victory = document.querySelector('#victory');
    const scene = consolePage.querySelector('.vault-scene').cloneNode(true);
    scene.classList.add('victory-scene');
    scene.querySelector('#vault-state').removeAttribute('id');
    scene.querySelector('.scene-label span:last-child').textContent = 'Vault open';
    document.querySelector('#victory-title').after(scene);
    document.querySelector('#vault-state').textContent = 'Vault open';
    victory.hidden = false;
    if (!animate) {
      consolePage.classList.add('vault-open');
      return;
    }
    document.querySelector('#victory-title').focus();
    requestAnimationFrame(() => requestAnimationFrame(() => consolePage.classList.add('vault-open')));
    snowAndConfetti();
    playNotes([392, 523, 659, 784, 1047]);
  }

  vaultEntry.addEventListener('input', () => { keypadFeedback.textContent = ''; });
  vaultEntry.addEventListener('submit', event => {
    event.preventDefault();
    if (mission.finished !== null || mission.solved.length !== panels.length) return;
    if (document.querySelector('#access-code').value !== rewardDigits.join('')) {
      keypadFeedback.textContent = 'Code rejected. Check the order of the recovered digits.';
      playNotes([175, 147]);
      return;
    }
    mission.finished = Math.max(Date.now(), mission.started);
    saveMission();
    revealVictory(true);
  });

  if (mission.started !== null) {
    beginButton.firstChild.textContent = 'Return to console ';
    if (mission.finished === null) clockTimer = setInterval(updateClock, 250);
  }
  refreshProgress();
  showPanel(firstUnsolved(), false);
  updateClock();
  if (mission.finished !== null) revealVictory(false);
})();
