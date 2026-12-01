(() => {
  'use strict';

  const flags = {
    domain: 'Сомнителен домен на испраќачот',
    errors: 'Необични јазични грешки',
    pressure: 'Притисок да реагираш веднаш',
    secrets: 'Барање за чувствителни податоци',
    file: 'Сомнителен прилог',
    url: 'Сомнителна дестинација на линкот'
  };

  const messages = [
    {
      context: 'Се пријави за петочната волонтерска акција и очекуваш потврда од координаторите.',
      sender: 'Волонтерски клуб', address: 'tim@volonteri.example', subject: 'Се гледаме во петок',
      body: 'Потврдена ти е пријавата. Се собираме во дворот во 16:00. Понеси вода.',
      classification: 'legitimate', flags: [],
      explanation: 'Пораката се совпаѓа со твојата пријава и дава само практични информации. Нема линк, прилог или барање за податоци.'
    },
    {
      context: 'Денес имаш проба. Ова е адресата од која менторот вообичаено испраќа промени.',
      sender: 'Театарска секција', address: 'mentor@teatar.example', subject: 'Итно: промена на сала',
      body: 'Пробата почнува за 15 минути во сала 2. Во големата сала сè уште трае друг настан.',
      classification: 'legitimate', flags: [],
      explanation: 'Краткиот рок тука има логична причина. Пораката известува за промена на локација, без закана, линк или барање за тајни податоци.'
    },
    {
      context: 'На час ти најавија PDF со теми од адресата kabinet@fizika.example.',
      sender: 'Кабинет по физика', address: 'kabinet@fizika.example', subject: 'Теми за проектот',
      body: 'Како што договоривме, во прилог се темите за проектот.', evidence: ['Прилог:', 'temi-za-proekt.pdf'],
      classification: 'legitimate', flags: [],
      explanation: 'Адресата, темата и видот на датотеката се совпаѓаат со најавата. Самото присуство на прилог не е знак за фишинг.'
    },
    {
      context: 'Твојот клуб го објавува распоредот на klub-robotika.example и праќа автоматски известувања.',
      sender: 'Роботика', address: 'noreply@klub-robotika.example', subject: 'Распоред за работилниците',
      body: 'Објавен е распоредот за следниот месец.', evidence: ['Дестинација на линкот:', 'https://klub-robotika.example/raspored'],
      classification: 'legitimate', flags: [],
      explanation: 'Распоредот е очекуван, а прикажаната дестинација е на познатиот домен. Автоматската адреса е нормална за вакво известување. Можеш да го отвориш и зачуваниот портал.'
    },
    {
      context: 'Официјалниот портал на твојата библиотека е biblioteka.example.',
      sender: 'Поддршка за библиотеката', address: 'poddrska@bibli0teka.example', subject: 'Прекин на членство за 10 минути',
      body: 'Твоите резервации ќе бидат избришани. Внеси ја лозинката и еднократниот код на страницата подолу пред да истече рокот.',
      evidence: ['Дестинација на линкот:', 'https://biblioteka.proverka.example/clenstvo'],
      classification: 'phishing', flags: ['domain', 'pressure', 'secrets', 'url'],
      explanation: 'Адресата има нула наместо „о“, а линкот води до друг домен. Заканата со бришење те брза да дадеш лозинка и код. Провери преку познатиот библиотечен портал.'
    },
    {
      context: 'Ова е позната адреса од твојот клуб, но немаш нарачано ништо и не очекуваш фактура.',
      sender: 'Медиумски клуб', address: 'tim@media-klub.example', subject: 'Фактура за членство',
      body: 'Во архивата е фактурата за нарачка што се евидентирани на твое име. Отвори го прилогот за да ја видеш.',
      evidence: ['Прилог:', 'faktura.zip'],
      classification: 'phishing', flags: ['errors', 'file'],
      explanation: 'Неочекуваната архива и необичното „нарачка што се евидентирани“ бараат проверка. Во ова сценарио пораката е измама, иако адресата изгледа позната. Јави се кај член на клубот преку друг канал.'
    }
  ];

  const { element } = Kodiraj;
  const app = document.querySelector('#practice-app');
  const form = app.querySelector('form');
  const heading = app.querySelector('#practice-message');
  const evidence = app.querySelector('#practice-evidence');
  const feedback = app.querySelector('#practice-feedback');
  const next = app.querySelector('#practice-next');
  const retry = app.querySelector('#practice-retry');
  const check = form.querySelector('[type="submit"]');
  const fieldsets = form.querySelectorAll('fieldset');
  let index = 0;

  for (const [value, label] of Object.entries(flags)) {
    const option = element('label', undefined, 'answer-option');
    const input = element('input');
    input.type = 'checkbox';
    input.name = 'flag';
    input.value = value;
    option.append(input, label);
    app.querySelector('#practice-flags').append(option);
  }

  function showMessage() {
    const message = messages[index];
    heading.textContent = `Порака ${index + 1} од ${messages.length}`;
    for (const field of ['context', 'sender', 'address', 'subject', 'body']) {
      app.querySelector(`#practice-${field}`).textContent = message[field];
    }
    evidence.hidden = !message.evidence;
    evidence.querySelector('strong').textContent = message.evidence?.[0] ?? '';
    evidence.querySelector('code').textContent = message.evidence?.[1] ?? '';
    form.reset();
    fieldsets.forEach(fieldset => { fieldset.disabled = false; });
    feedback.textContent = '';
    check.hidden = false;
    next.hidden = true;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (check.hidden) return;
    const message = messages[index];
    const answer = new FormData(form);
    const selected = answer.getAll('flag');
    const expected = message.classification === 'phishing' ? 'phishing' : 'легитимна';
    const classification = answer.get('classification') === message.classification
      ? `Точно ја класифицираше пораката како ${expected}.`
      : `Во ова сценарио пораката е ${expected}.`;
    const missing = message.flags.filter(flag => !selected.includes(flag));
    const extra = selected.filter(flag => !message.flags.includes(flag));
    const flagFeedback = [];
    if (missing.length) flagFeedback.push(`Пропуштени знаци: ${missing.map(flag => flags[flag]).join(', ')}.`);
    if (extra.length) flagFeedback.push(`Овде не се потврдени: ${extra.map(flag => flags[flag]).join(', ')}.`);
    if (!flagFeedback.length) flagFeedback.push(message.flags.length ? 'Ги забележа сите знаци.' : 'Овде нема предупредувачки знаци.');
    const last = index === messages.length - 1;
    feedback.textContent = [classification, message.explanation, ...flagFeedback, last ? 'Ја заврши вежбата. Можеш да ја повториш.' : ''].filter(Boolean).join(' ');
    fieldsets.forEach(fieldset => { fieldset.disabled = true; });
    check.hidden = true;
    next.hidden = last;
    feedback.focus();
  });

  next.addEventListener('click', () => {
    index += 1;
    showMessage();
    heading.focus();
  });
  retry.addEventListener('click', () => {
    index = 0;
    showMessage();
    heading.focus();
  });

  showMessage();
  app.hidden = false;
})();
