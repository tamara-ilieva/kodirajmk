import { catalog, compareFeeds, feedTopics, peers, recommend, similarities, tags, weightedRanking } from './recommendations.mjs';

const { element } = window.Kodiraj;
const get = id => document.getElementById(id);

function button(text, action) {
  const control = element('button', text, 'arcade-button');
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}

function checkbox(text, value) {
  const label = element('label', undefined, 'answer-option');
  const input = element('input');
  input.type = 'checkbox';
  input.value = value;
  label.append(input, text);
  return label;
}

function checkedValues(container) {
  return [...container.querySelectorAll('input:checked')].map(input => input.value);
}

function selectRating(film, initial = 0) {
  const select = element('select');
  select.dataset.film = film.id;
  select.setAttribute('aria-label', `Твоја оцена за „${film.title}“`);
  for (const [value, text] of [[0, 'Без оцена'], [1, 'Ми се допаѓа'], [-1, 'Не ми се допаѓа']]) {
    const option = element('option', text);
    option.value = value;
    select.append(option);
  }
  select.value = initial;
  return select;
}

function readRatings(container) {
  const ratings = new Map();
  for (const select of container.querySelectorAll('select[data-film]')) {
    const value = Number(select.value);
    if (value) ratings.set(Number(select.dataset.film), value);
  }
  return ratings;
}

function renderResults(container, rows, describe, emptyMessage) {
  if (!rows.length) {
    container.replaceChildren(element('p', emptyMessage, 'lesson-note'));
    return;
  }
  const list = element('ol', undefined, 'rec-results');
  for (const row of rows) {
    const item = element('li');
    const title = element('strong', row.film.title);
    const score = element('span', ` · Скор ${row.score}`, 'rec-score');
    item.append(title, score, element('p', describe(row), 'rec-result-reason'));
    list.append(item);
  }
  container.replaceChildren(list);
}

const topicPoints = new Map(feedTopics.map(topic => [topic, 0]));
function showProfile() {
  get('profile-result').textContent = [...topicPoints].map(([topic, points]) => `${topic}: ${points}`).join(' · ');
}
for (const topic of feedTopics) {
  const card = element('div', undefined, 'rec-control');
  const actions = element('div', undefined, 'control-row');
  for (const [action, delta] of [['Ми се допаѓа', 3], ['Гледав до крај', 1], ['Прескокнав', -1]]) {
    const control = button(action, () => {
      topicPoints.set(topic, Math.max(0, topicPoints.get(topic) + delta));
      showProfile();
    });
    control.setAttribute('aria-label', `${topic}: ${action}`);
    actions.append(control);
  }
  card.append(element('strong', topic), actions);
  get('profile-actions').append(card);
}
get('profile-reset').addEventListener('click', () => {
  for (const topic of topicPoints.keys()) topicPoints.set(topic, 0);
  showProfile();
});
showProfile();

const criteria = ['genre', 'length', 'views'];
function showWeightedRanking() {
  const weights = {};
  for (const criterion of criteria) {
    weights[criterion] = Number(get(`${criterion}-weight`).value);
    get(`${criterion}-value`).value = weights[criterion];
  }
  const rows = weightedRanking(weights);
  get('weighted-results').replaceChildren(...rows.map(({ film, score, parts }) => {
    const item = element('li');
    item.append(element('strong', film.title), element('span', ` · Скор ${score}`, 'rec-score'),
      element('p', `${film.tags.join(', ')} · ${film.minutes} мин. · ${film.views} гледања`, 'rec-result-reason'),
      element('p', `Жанр ${parts[0]} + траење ${parts[1]} + гледања ${parts[2]} = ${score}`, 'rec-result-reason'));
    return item;
  }));
}
get('weight-controls').addEventListener('input', showWeightedRanking);
showWeightedRanking();

const contentPicks = get('content-picks');
const describeMatches = ({ matches }) => `Се совпаѓа со твоите интереси: ${matches.join(', ')}. Секое совпаѓање носи 1 поен.`;
const describeVotes = ({ votes }) => `Гласови од слични корисници: ${votes.map(({ name, score }) => `${name} ${score > 0 ? '+' : ''}${score}`).join(', ')}.`;
for (const film of catalog.slice(0, 4)) {
  contentPicks.append(checkbox(`${film.title} · ${film.tags.join(', ')}`, film.id));
}
function updateContentDemo() {
  const ratings = new Map(checkedValues(contentPicks).map(id => [Number(id), 1]));
  renderResults(get('content-results'), recommend('content', { ratings }).slice(0, 3), describeMatches,
    'Означи барем еден филм за да видиш слични наслови.');
}
contentPicks.addEventListener('change', updateContentDemo);
updateContentDemo();

const matrix = get('rating-matrix');
const matrixFilms = catalog.slice(0, 5);
const marks = { 1: '+', '-1': '−' };
const matrixHeader = matrix.tHead.insertRow();
for (const name of ['Филм', 'Ти', ...peers.map(peer => peer.name)]) {
  const cell = element('th', name);
  cell.scope = 'col';
  matrixHeader.append(cell);
}
for (const film of matrixFilms) {
  const row = matrix.tBodies[0].insertRow();
  const name = element('th', film.title);
  name.scope = 'row';
  row.append(name);
  const rating = selectRating(film, film.id === 1 ? 1 : film.id === 2 ? -1 : 0);
  row.insertCell().append(rating);
  for (const peer of peers) row.insertCell().textContent = marks[peer.ratings[film.id]] ?? '—';
}
const similarityRow = matrix.tFoot.insertRow();
const similarityHeading = element('th', 'Сличност со тебе');
similarityHeading.scope = 'row';
similarityRow.append(similarityHeading);
similarityRow.insertCell().textContent = '—';
const similarityCells = peers.map(() => similarityRow.insertCell());

function updateMatrix() {
  const ratings = readRatings(matrix);
  similarities(ratings).forEach((peer, index) => {
    const cell = similarityCells[index];
    cell.textContent = `${peer.agreements} − ${peer.disagreements} = ${peer.similarity}`;
    cell.toggleAttribute('data-similar', peer.similarity > 0);
  });
  renderResults(get('matrix-results'), recommend('collaborative', { ratings }, matrixFilms), describeVotes,
    'Нема неоценет филм со позитивен скор во оваа матрица. Промени оцена и спореди.');
}
matrix.addEventListener('change', updateMatrix);
updateMatrix();

const interestPicker = get('sim-interests');
const simCatalog = get('sim-catalog');
const simulator = get('sim-form');
const simMethod = get('sim-method');
const notes = {
  popularity: 'Скорот е бројот на гледања во измислениот каталог. Интересите не го менуваат редоследот.',
  content: 'Избраните интереси и ознаките од филмовите што ти се допаѓаат го градат профилот. Секоја совпадната ознака носи 1 поен.',
  collaborative: 'Оценките на сличните корисници се множат со нивната сличност и се собираат. Ознаките тука не се користат.'
};
const noResults = {
  popularity: 'Сите филмови се веќе оценети. Отстрани оцена или ресетирај.',
  content: 'Нема неоценет филм со совпаднати ознаки. Избери интерес или оцени друг филм со „ми се допаѓа“.',
  collaborative: 'Нема неоценет филм со позитивен скор. Пробај да ги оцениш „Орбита“ и „Сцената“ или избери друг метод.'
};
let generated = false;

for (const tag of tags) interestPicker.append(checkbox(tag, tag));
for (const film of catalog) {
  const card = element('div', undefined, 'rec-catalog-item');
  const rating = selectRating(film);
  rating.id = `sim-film-${film.id}`;
  const label = element('label', film.title);
  label.htmlFor = rating.id;
  card.append(label, element('p', film.tags.join(' · '), 'fine-print'), rating);
  simCatalog.append(card);
}

function updateSimulator() {
  const method = simMethod.value;
  get('sim-method-note').textContent = `${notes[method]} Веќе оценетите филмови се изоставени. Се прикажуваат најмногу 5 резултати.`;
  if (!generated) return;
  const rows = recommend(method, { interests: checkedValues(interestPicker), ratings: readRatings(simCatalog) }).slice(0, 5);
  const describe = method === 'content' ? describeMatches : method === 'collaborative' ? describeVotes :
    ({ film }) => `${film.views} гледања во измислениот каталог.`;
  renderResults(get('sim-results'), rows, describe, noResults[method]);
}
simulator.addEventListener('change', updateSimulator);
simulator.addEventListener('submit', event => {
  event.preventDefault();
  generated = true;
  updateSimulator();
});
simulator.addEventListener('reset', event => {
  event.preventDefault();
  generated = false;
  for (const input of interestPicker.querySelectorAll('input')) input.checked = false;
  for (const select of simCatalog.querySelectorAll('select')) select.value = '0';
  simMethod.value = 'popularity';
  get('sim-results').textContent = '';
  updateSimulator();
});
updateSimulator();

const feedTopic = get('feed-topic');
for (const topic of feedTopics) feedTopic.append(element('option', topic));
function updateFeed() {
  const { focused, diverse } = compareFeeds(feedTopic.value);
  const cards = [['Според постојните интереси', focused], ['Со разновидност', diverse]].map(([title, posts]) => {
    const card = element('div', undefined, 'rec-feed');
    const list = element('ol');
    for (const post of posts) {
      const item = element('li');
      item.append(element('strong', post.title), element('p', post.topic, 'fine-print'));
      list.append(item);
    }
    const count = new Set(posts.map(post => post.topic)).size;
    card.append(element('h4', title), list, element('p', `Различни теми: ${count}`, 'rec-score'));
    return card;
  });
  get('feed-results').replaceChildren(...cards);
}
feedTopic.addEventListener('change', updateFeed);
updateFeed();

const exercises = [
  ['Препознај го методот', 'Истата листа „Најпродавани книги“ ја гледа секој посетител. Кој пристап е ова?',
    ['Content-based', 'Популарност', 'Collaborative'], 1, 'Листата се темели на вкупниот број продажби, без лични интереси.'],
  ['Препознај го методот', 'Двајца слушатели слично оцениле повеќе песни. Системот на едниот му нуди песна што другиот ја оценил високо. Кој пристап е ова?',
    ['Collaborative', 'Популарност', 'Content-based'], 0, 'Системот ги споредува оценките на луѓето. Тој не мора да го знае жанрот.'],
  ['Препознај го методот', 'Гледаш документарци за архитектура. Платформата ти нуди нов филм со ознаките „документарец“ и „архитектура“. Кој пристап е ова?',
    ['Популарност', 'Collaborative', 'Content-based'], 2, 'Ознаките на филмот се споредуваат со твоите интереси.'],
  ['Пресметај го скорот', 'Совпадната ознака носи 2 поени, а достапен транскрипт носи 3. Видеото има две совпаднати ознаки и транскрипт. Колкав е скорот?',
    ['5', '6', '7'], 2, 'Двете ознаки носат 2 + 2, а транскриптот уште 3. Вкупно 7.'],
  ['Подреди ги препораките', 'Омилена тема носи 4 поени, а траење до 15 минути носи 2. „Планина“ има омилена тема и трае 21 минута. „Река“ е друга тема и трае 9. „Океан“ има омилена тема и трае 12. Каков е редоследот?',
    ['Океан → Планина → Река', 'Планина → Океан → Река', 'Река → Океан → Планина'], 0, '„Океан“ има 6, „Планина“ 4, а „Река“ 2. Рангирањето почнува со најголемиот скор.'],
  ['Најди го проблемот', 'Нов документарец нема ниту една оцена. Системот што користи само оценки никогаш не го предлага. Што би помогнало?',
    ['Скриј ги старите филмови', 'Користи ги ознаките на новиот документарец додека се соберат оценки', 'Чекај документарецот сам да стане популарен'], 1, 'Ова е cold start за нова ставка. Ознаките овозможуваат почетна препорака и без оценки.'],
  ['Најди го проблемот', 'Отвори три видеа за тема што ти треба за проект. Доводот сега речиси целосно ја нуди таа тема. Кое подобрување решава и погрешна претпоставка и мала разновидност?',
    ['Сметај дека секое гледање значи траен интерес', 'Прикажи само уште попопуларни видеа на истата тема', 'Дозволи корекција на интересот и прикажи неколку други теми'], 2, 'Однесувањето може да биде привремено. Контролата го коригира сигналот, а другите теми го прошируваат изборот.']
];
const exerciseForm = get('exercise-form');
const exerciseTitle = get('exercise-title');
const exerciseFeedback = get('exercise-feedback');
const exerciseNext = get('exercise-next');
const solved = new Set();
let exerciseIndex = 0;

function updateProgress() {
  get('exercise-progress').textContent = `Вежба ${exerciseIndex + 1} од ${exercises.length} · Точни: ${solved.size} од ${exercises.length}`;
}

function showExercise() {
  const [title, prompt, options] = exercises[exerciseIndex];
  exerciseTitle.textContent = title;
  get('exercise-prompt').textContent = prompt;
  get('exercise-options').replaceChildren(...options.map((text, index) => {
    const label = element('label', undefined, 'answer-option');
    const input = element('input');
    input.type = 'radio';
    input.name = 'answer';
    input.value = index;
    input.required = true;
    label.append(input, text);
    return label;
  }));
  exerciseFeedback.textContent = '';
  exerciseNext.hidden = true;
  updateProgress();
}

exerciseForm.addEventListener('submit', event => {
  event.preventDefault();
  const [, , options, correctIndex, explanation] = exercises[exerciseIndex];
  const correct = Number(new FormData(exerciseForm).get('answer')) === correctIndex;
  if (correct) solved.add(exerciseIndex);
  updateProgress();
  const last = exerciseIndex === exercises.length - 1;
  exerciseFeedback.textContent = `${correct ? 'Точно!' : `Точен одговор: ${options[correctIndex]}.`} ${explanation}${last ? ' Ова е последната вежба. Можеш да почнеш одново.' : ''}`;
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
for (const demo of document.querySelectorAll('[data-rec-demo]')) demo.hidden = false;
