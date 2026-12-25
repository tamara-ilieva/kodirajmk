(() => {
  'use strict';

  // Explicit offsets make these instants independent of the visitor's timezone.
  // Leave a calendar path null until its gated page is included in the deployment.
  const schedule = [
    { day: 1, lessonAt: '2026-12-01T09:00:00+01:00', lessonPath: 'email-security-phishing/', challengeAt: '2026-12-01T20:20:00+01:00', challengePath: 'grinch-protocol-01/' },
    { day: 2, lessonAt: '2026-12-02T09:00:00+01:00', lessonPath: 'morse-code/', challengeAt: '2026-12-02T20:20:00+01:00', challengePath: 'grinch-protocol-02/' },
    { day: 3, lessonAt: '2026-12-03T09:00:00+01:00', lessonPath: 'recommendation-algorithms/', challengeAt: '2026-12-03T20:20:00+01:00', challengePath: 'grinch-protocol-03/' },
    { day: 4, lessonAt: '2026-12-04T09:00:00+01:00', lessonPath: 'gps-coordinates/', challengeAt: '2026-12-04T20:20:00+01:00', challengePath: 'grinch-protocol-04/' },
    { day: 5, lessonAt: '2026-12-07T09:00:00+01:00', lessonPath: 'biometric-authentication/', challengeAt: '2026-12-07T20:20:00+01:00', challengePath: 'grinch-protocol-05/' },
    { day: 6, lessonAt: '2026-12-08T17:00:00+01:00', lessonPath: 'wayback-machine/', challengeAt: '2026-12-08T20:20:00+01:00', challengePath: 'grinch-protocol-06/' },
    { day: 7, lessonAt: '2026-12-09T17:00:00+01:00', lessonPath: 'boolean-logic/', challengeAt: '2026-12-09T20:20:00+01:00', challengePath: 'grinch-protocol-07/' },
    { day: 8, lessonAt: '2026-12-10T17:00:00+01:00', lessonPath: 'qr-codes/', challengeAt: '2026-12-10T20:20:00+01:00', challengePath: 'grinch-protocol-08/' },
    { day: 9, lessonAt: '2026-12-11T17:00:00+01:00', lessonPath: 'software-bugs/', challengeAt: '2026-12-11T20:20:00+01:00', challengePath: 'grinch-protocol-09/' },
    { day: 10, lessonAt: '2026-12-14T17:00:00+01:00', lessonPath: 'web-investigation/', challengeAt: '2026-12-14T20:20:00+01:00', challengePath: 'grinch-protocol-10/' },
    { day: 11, lessonAt: '2026-12-15T17:00:00+01:00', lessonPath: 'braille-accessibility/', challengeAt: '2026-12-15T20:20:00+01:00', challengePath: 'grinch-protocol-11/' },
    { day: 12, lessonAt: '2026-12-16T17:00:00+01:00', lessonPath: 'pathfinding/', challengeAt: '2026-12-16T20:20:00+01:00', challengePath: 'grinch-protocol-12/' },
    { day: 13, lessonAt: '2026-12-17T17:00:00+01:00', lessonPath: 'computer-viruses/', challengeAt: '2026-12-17T20:20:00+01:00', challengePath: 'grinch-protocol-13/' },
    { day: 14, lessonAt: '2026-12-18T17:00:00+01:00', lessonPath: 'ux-ui-psychology/', challengeAt: '2026-12-18T20:20:00+01:00', challengePath: 'grinch-protocol-14/' },
    { day: 16, challengeAt: '2026-12-22T20:20:00+01:00', challengePath: 'grinch-protocol-16/' },
    { day: 22, challengeAt: '2026-12-22T00:00:00+01:00', challengePath: 'grinch-protocol-22/' },
    { day: 17, challengeAt: '2026-12-24T20:20:00+01:00', challengePath: 'grinch-protocol-17/' },
    { day: 25, challengeAt: '2026-12-25T00:00:00+01:00', challengePath: 'grinch-protocol-18/' }
  ];

  const words = {
    lesson: { locked: 'Заклучена', released: 'Достапна', pending: 'Лекцијата се подготвува.', link: 'Прочитај ја мини лекцијата' },
    challenge: { locked: 'Заклучен', released: 'Достапен', pending: 'Предизвикот се подготвува.', link: 'Отвори го предизвикот' }
  };
  const formatter = new Intl.DateTimeFormat('mk-MK', {
    timeZone: 'Europe/Skopje', dateStyle: 'long', timeStyle: 'short', hourCycle: 'h23'
  });
  const englishFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Skopje', dateStyle: 'long', timeStyle: 'short', hourCycle: 'h23'
  });
  const englishChallenge = {
    locked: 'Locked', released: 'Available', pending: 'Challenge in preparation.', link: 'Open the challenge'
  };
  const content = document.querySelector('[data-advent-content]');

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function bind(container) {
    const day = schedule.find(entry => String(entry.day) === container.dataset.adventDay);
    const isChallenge = container.dataset.adventKind === 'challenge';
    const english = container.hasAttribute('data-advent-english');
    const copy = english ? englishChallenge : isChallenge ? words.challenge : words.lesson;
    const path = isChallenge ? day?.challengePath : day?.lessonPath;
    const releaseAt = isChallenge ? day?.challengeAt : day?.lessonAt;
    const releaseTime = Date.parse(releaseAt);
    const scheduled = Number.isFinite(releaseTime);
    const status = container.querySelector('[data-advent-status]');
    const summary = container.querySelector('summary');
    const label = element('span', copy.locked);
    const state = element('p', undefined, 'advent-release-label');
    const icon = element('span', undefined, 'advent-lock-icon');
    icon.setAttribute('aria-hidden', 'true');
    (summary ?? state).append(icon);
    state.append(label);

    const date = element('p', undefined, 'advent-release-date');
    if (scheduled) {
      const time = element('time', (english ? englishFormatter : formatter).format(releaseTime));
      time.dateTime = releaseAt;
      date.append(time, english ? ' · Skopje' : ' · Скопје');
    } else {
      date.hidden = true;
    }

    const countdown = element('p', undefined, 'advent-countdown');
    countdown.setAttribute('role', 'timer');
    status.classList.add('advent-release');
    status.replaceChildren(state, date, countdown);
    return { container, releaseTime, scheduled, summary, label, icon, countdown, status, path, copy, english };
  }

  function countDown(milliseconds, english) {
    const seconds = Math.ceil(milliseconds / 1000);
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor(seconds / 3600) % 24;
    const minutes = Math.floor(seconds / 60) % 60;
    const remainder = seconds % 60;
    if (english) return `${days ? `${days}d · ` : ''}${hours}h · ${minutes}m · ${remainder}s`;
    return `${days ? `${days} д · ` : ''}${hours} ч · ${minutes} мин · ${remainder} сек`;
  }

  function reveal(binding) {
    binding.label.textContent = binding.copy.released;
    binding.icon.hidden = true;
    if (binding.summary) {
      const link = element('a', binding.copy.link);
      link.href = new URL(binding.path, document.baseURI).href;
      const row = element('p');
      row.append(link);
      binding.status.append(row);
      return;
    }

    const hadFocus = binding.container.contains(document.activeElement);
    content.hidden = false;
    binding.container.hidden = true;
    if (hadFocus) {
      const heading = content.querySelector('h1');
      heading.tabIndex = -1;
      heading.focus();
    }
    const fragment = document.getElementById(location.hash.slice(1));
    if (fragment && content.contains(fragment)) fragment.scrollIntoView();
  }

  const bindings = [...document.querySelectorAll('[data-advent-day]')].map(bind);
  let timer;

  function refresh() {
    clearTimeout(timer);
    timer = undefined;
    const now = Date.now();
    let nextRelease = Infinity;

    for (const binding of bindings) {
      if (binding.finished) continue;
      const remaining = binding.releaseTime - now;
      if (binding.scheduled && remaining > 0) {
        const prefix = binding.english ? 'Opens in' : 'До објавување:';
        binding.countdown.textContent = `${prefix} ${countDown(remaining, binding.english)}`;
        nextRelease = Math.min(nextRelease, remaining);
        continue;
      }

      binding.finished = true;
      binding.countdown.hidden = true;
      if (binding.scheduled && (binding.summary ? binding.path : content)) {
        reveal(binding);
      } else {
        binding.label.textContent = binding.copy.pending;
      }
    }

    if (!document.hidden && Number.isFinite(nextRelease)) {
      timer = setTimeout(refresh, Math.min(1000 - (now % 1000), nextRelease));
    }
  }

  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
  refresh();
})();
