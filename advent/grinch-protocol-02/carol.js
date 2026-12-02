(() => {
  'use strict';

  const trigger = document.querySelector('[data-grinch-trigger]');
  const board = trigger.closest('[data-advent-content]');
  const notes = [[72, 1], [76, 1], [79, 1], [81, 1], [79, 2], [74, 1], [71, 1], [72, 2]];
  const beatSeconds = .18;
  let context;
  let current;
  let playRequest = 0;

  trigger.addEventListener('click', async () => {
    if (board.hidden) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    const request = ++playRequest;
    try {
      context ??= new Audio();
      if (context.state !== 'running') await context.resume();
      if (request !== playRequest) return;

      if (current) {
        current.disconnect();
        current.stop();
      }

      const tone = context.createOscillator();
      const envelope = context.createGain();
      tone.type = 'triangle';
      tone.connect(envelope);
      envelope.connect(context.destination);
      envelope.gain.value = 0;
      const start = context.currentTime + .02;
      let cursor = start;
      for (const [note, beats] of notes) {
        const end = cursor + beats * beatSeconds;
        tone.frequency.setValueAtTime(440 * 2 ** ((note - 69) / 12), cursor);
        envelope.gain.setValueAtTime(0, cursor);
        envelope.gain.linearRampToValueAtTime(.065, cursor + .015);
        envelope.gain.exponentialRampToValueAtTime(.001, end - .025);
        envelope.gain.setValueAtTime(0, end - .01);
        cursor = end;
      }

      tone.onended = () => {
        envelope.disconnect();
        if (current === tone) current = undefined;
      };
      tone.start(start);
      tone.stop(cursor);
      current = tone;
    } catch {
      // The existing visual prank still runs if audio is unavailable.
    }
  });
})();
