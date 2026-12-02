import { alphabet, timeline, translate } from './morse.mjs';

const { element } = window.Kodiraj;
const get = id => document.getElementById(id);
const speed = get('signal-unit');
const volume = get('signal-volume');
const light = get('signal-light');
const symbol = get('signal-symbol');
const channel = get('signal-mode');
const consent = get('light-consent');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const stopButtons = [...document.querySelectorAll('[data-stop]')];
let context;
let activePlayback;

function stop(message = 'Прекинато.') {
  const playback = activePlayback;
  if (!playback) return;
  activePlayback = null;
  cancelAnimationFrame(playback.frame);
  if (playback.oscillator) {
    playback.gain.gain.cancelScheduledValues(0);
    playback.gain.disconnect();
    playback.oscillator.stop();
    playback.oscillator.disconnect();
  }
  playback.status.textContent = message;
  light.removeAttribute('data-active');
  symbol.textContent = '—';
  stopButtons.forEach(button => { button.disabled = true; });
}

async function play(words, status, { mode = 'sound', monitor = false } = {}) {
  stop();
  const useSound = mode !== 'light';
  const useLight = mode !== 'sound' && consent.checked && !reducedMotion.matches;
  if (!useSound && !useLight) return;
  const playback = { status };
  activePlayback = playback;
  stopButtons.forEach(button => { button.disabled = false; });
  status.textContent = 'Се пушта сигналот…';
  const secondsPerUnit = Number(speed.value) / 1000;
  let duration = 0;
  const steps = timeline(words).map(step => {
    const start = duration;
    duration += step.units * secondsPerUnit;
    return { symbol: step.symbol, start, end: duration };
  });
  let clock = () => performance.now() / 1000;
  let start = clock();

  if (useSound) {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) throw new Error('Web Audio unavailable');
      context ??= new Audio();
      if (context.state !== 'running') await context.resume();
      if (activePlayback !== playback) return;
      clock = () => context.currentTime;
      start = clock() + .025;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = 600;
      oscillator.connect(gain);
      gain.connect(context.destination);
      const level = Number(volume.value) / 100 * .22;
      const edge = .008;
      gain.gain.value = 0;
      for (const step of steps) {
        if (!step.symbol) continue;
        gain.gain.setValueAtTime(0, start + step.start);
        gain.gain.linearRampToValueAtTime(level, start + step.start + edge);
        gain.gain.setValueAtTime(level, start + step.end - edge);
        gain.gain.linearRampToValueAtTime(0, start + step.end);
      }
      oscillator.start(start);
      playback.oscillator = oscillator;
      playback.gain = gain;
      oscillator.stop(start + duration);
    } catch {
      if (activePlayback === playback) stop('Звукот не е достапен. Користи ја статичната временска линија или светлосниот режим.');
      return;
    }
  }

  let index = 0;
  let previousSymbol;
  function update() {
    if (activePlayback !== playback) return;
    const elapsed = clock() - start;
    if (elapsed >= duration) {
      stop('Сигналот заврши.');
      return;
    }
    while (elapsed >= steps[index].end && index < steps.length - 1) index += 1;
    const current = elapsed < 0 ? '' : steps[index].symbol;
    if (monitor && current !== previousSymbol) {
      if (!reducedMotion.matches) symbol.textContent = current || '—';
      light.toggleAttribute('data-active', Boolean(useLight && current));
      previousSymbol = current;
    }
    playback.frame = requestAnimationFrame(update);
  }
  playback.frame = requestAnimationFrame(update);
}

stopButtons.forEach(button => button.addEventListener('click', () => stop()));
for (const control of [speed, volume, channel]) control.addEventListener('change', () => stop());
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

function updateLightOptions() {
  stop();
  consent.disabled = reducedMotion.matches;
  if (consent.disabled) consent.checked = false;
  get('motion-note').hidden = !consent.disabled;
  for (const option of [...channel.options].slice(1)) option.disabled = !consent.checked;
  if (!consent.checked) channel.value = 'sound';
}
consent.addEventListener('change', updateLightOptions);
reducedMotion.addEventListener('change', updateLightOptions);
updateLightOptions();

function showTimeline(container, words) {
  const parts = [];
  words.forEach((word, wordIndex) => {
    if (wordIndex) parts.push(element('span', '/ 7', 'break'));
    word.forEach((character, characterIndex) => {
      if (characterIndex) parts.push(element('span', '3', 'break'));
      const characterTrack = element('code');
      for (const { symbol: mark, units } of timeline([[character]])) {
        const segment = element('span', mark || String(units), mark ? undefined : 'gap');
        segment.style.setProperty('--units', units);
        segment.setAttribute('aria-hidden', 'true');
        characterTrack.append(segment);
      }
      characterTrack.append(element('span', character, 'morse-sr-only'));
      parts.push(characterTrack);
    });
  });
  container.replaceChildren(...parts);
}

const grid = get('alphabet-grid');
const alphabetStatus = get('alphabet-status');
let selected = 'A';
function selectCharacter(character) {
  if (activePlayback?.status === alphabetStatus) stop();
  selected = character;
  for (const button of grid.children) button.setAttribute('aria-pressed', String(button.value === selected));
  get('alphabet-selection').textContent = `${selected} = ${alphabet[selected]}`;
  showTimeline(get('alphabet-timeline'), [[alphabet[selected]]]);
}
for (const character of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') {
  const button = element('button', undefined, 'arcade-button');
  button.type = 'button';
  button.value = character;
  button.append(element('strong', character), element('code', alphabet[character]));
  button.setAttribute('aria-label', character);
  button.addEventListener('click', () => selectCharacter(character));
  grid.append(button);
}
selectCharacter(selected);
get('alphabet-play').addEventListener('click', () => play([[alphabet[selected]]], alphabetStatus));

const translationMode = get('translation-mode');
const translationInput = get('translation-input');
const translationOutput = get('translation-output');
const translationStatus = get('translation-status');
const translateForm = get('translator-form');
const copy = get('translation-copy');
const playButton = get('signal-play');
const replayButton = get('signal-replay');
const signalStatus = get('signal-status');
const signalTimeline = get('signal-timeline');
const maxPlaybackCharacters = 80;
let prepared;

function clearTranslation() {
  if (activePlayback?.status === signalStatus) stop();
  prepared = undefined;
  translationOutput.value = '';
  translationStatus.textContent = '';
  copy.disabled = playButton.disabled = replayButton.disabled = true;
  signalStatus.textContent = 'Прво преведи порака.';
  signalTimeline.textContent = 'Прво преведи порака.';
}

translationInput.addEventListener('input', clearTranslation);
translationMode.addEventListener('change', () => {
  translationInput.placeholder = translationMode.value === 'encode' ? 'HI 5' : '.... .. / .....';
  clearTranslation();
});
translateForm.addEventListener('reset', event => {
  event.preventDefault();
  translationMode.value = 'encode';
  translationInput.value = '';
  translationInput.placeholder = 'HI 5';
  clearTranslation();
  translationInput.focus();
});
translateForm.addEventListener('submit', event => {
  event.preventDefault();
  clearTranslation();
  try {
    const { words, result } = translate(translationInput.value, translationMode.value);
    translationOutput.value = result;
    copy.disabled = false;
    translationStatus.textContent = 'Преводот е подготвен.';
    if (words.flat().length > maxPlaybackCharacters) {
      signalTimeline.textContent = 'Скратете ја пораката за да ја прикажете како временска линија.';
      signalStatus.textContent = `За пуштање, преведи порака со најмногу ${maxPlaybackCharacters} букви и цифри.`;
      return;
    }
    prepared = words;
    playButton.disabled = false;
    signalStatus.textContent = 'Подготвено за пуштање.';
    showTimeline(signalTimeline, prepared);
  } catch (error) {
    translationStatus.textContent = error.message;
  }
});

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(translationOutput.value);
    translationStatus.textContent = 'Резултатот е копиран.';
  } catch {
    translationOutput.select();
    translationStatus.textContent = 'Резултатот е означен. Копирај го со кратенката или менито за копирање.';
  }
});
function playTranslation() {
  replayButton.disabled = false;
  play(prepared, signalStatus, { mode: channel.value, monitor: true });
}
playButton.addEventListener('click', playTranslation);
replayButton.addEventListener('click', playTranslation);
get('sos-play').addEventListener('click', () => play([['...---...']], get('sos-status')));

const exercises = [
  { type: 'character', text: 'N' }, { type: 'character', text: '7' },
  { type: 'decode', text: 'MAP' }, { type: 'decode', text: 'BUS 4' },
  { type: 'encode', text: 'TEA' }, { type: 'encode', text: 'BIKE 2' },
  { type: 'listen', text: 'IN' }, { type: 'listen', text: 'GO 2' }
];
const exerciseTitles = {
  character: 'Препознај го знакот', decode: 'Декодирај ја пораката',
  encode: 'Кодирај ја пораката', listen: 'Слушни и декодирај'
};
const exerciseTitle = get('exercise-title');
const exerciseForm = get('exercise-form');
const exerciseAnswer = get('exercise-answer');
const exerciseFeedback = get('exercise-feedback');
const exerciseNext = get('exercise-next');
const exerciseStatus = get('exercise-status');
const solved = new Set();
let exerciseIndex = 0;

function updateProgress() {
  get('exercise-progress').textContent = `Вежба ${exerciseIndex + 1} од ${exercises.length} · Точни: ${solved.size} од ${exercises.length}`;
}

function showExercise() {
  if (activePlayback?.status === exerciseStatus) stop();
  const { type, text } = exercises[exerciseIndex];
  const listening = type === 'listen';
  const { result } = translate(text, 'encode');
  exerciseTitle.textContent = exerciseTitles[type];
  updateProgress();
  get('exercise-prompt').textContent = listening ? 'Која порака ја слушаш?' : type === 'encode' ? text : result;
  get('exercise-listen').hidden = !listening;
  get('exercise-static').open = false;
  get('exercise-code').textContent = result;
  exerciseStatus.textContent = '';
  exerciseForm.reset();
  exerciseFeedback.textContent = '';
  exerciseNext.hidden = true;
}

get('exercise-play').addEventListener('click', () => play(translate(exercises[exerciseIndex].text, 'encode').words, exerciseStatus));
exerciseForm.addEventListener('submit', event => {
  event.preventDefault();
  const { type, text } = exercises[exerciseIndex];
  const answer = exerciseAnswer.value.trim();
  if (!answer) {
    exerciseFeedback.textContent = 'Внеси одговор пред да провериш.';
    return;
  }
  const { result } = translate(text, 'encode');
  let guess = answer.toUpperCase().replace(/\s+/g, ' ');
  if (type === 'encode') {
    try { guess = translate(answer, 'decode').result; }
    catch (error) {
      exerciseFeedback.textContent = error.message;
      return;
    }
  }
  const correct = guess === text;
  if (correct) solved.add(exerciseIndex);
  updateProgress();
  const letters = [...text.replaceAll(' ', '')].map(character => `${character} = ${alphabet[character]}`).join(', ');
  const explanation = `${letters}.` + (text.includes(' ') ? ' Косата црта во записот означува граница меѓу зборови.' : '');
  const last = exerciseIndex === exercises.length - 1;
  exerciseFeedback.textContent = `${correct ? 'Точно!' : 'Провери ја поделбата и редоследот.'} ${text} ↔ ${result}. ${explanation}${last ? ' Ова е последната вежба. Можеш да ја повториш.' : ''}`;
  exerciseNext.hidden = last;
  exerciseFeedback.focus();
});

exerciseNext.addEventListener('click', () => {
  exerciseIndex += 1;
  showExercise();
  exerciseTitle.focus();
});
get('exercise-retry').addEventListener('click', () => {
  exerciseIndex = 0;
  solved.clear();
  showExercise();
  exerciseTitle.focus();
});
showExercise();
for (const id of ['alphabet-app', 'translator-app', 'player-app', 'sos-app', 'practice-app']) get(id).hidden = false;
