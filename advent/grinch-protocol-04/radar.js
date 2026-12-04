(() => {
  'use strict';

  const trigger = document.querySelector('[data-grinch-trigger]');
  let context;
  let activeTone;

  async function enableSound() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      context ??= new Audio();
      if (context.state !== 'running') await context.resume();
      return context;
    } catch {
      return undefined;
    }
  }

  trigger.addEventListener('click', () => {
    const panel = document.querySelector('.grinch-prank-stage .grinch-prank--radar');
    if (!panel) return;
    if (activeTone) {
      activeTone.stop();
      activeTone = undefined;
    }
    const audioReady = enableSound();
    const sweep = panel.querySelector('.radar-sweep');

    async function foundCookie() {
      if (!panel.isConnected || sweep.hidden) return;
      sweep.hidden = true;
      panel.querySelector('.radar-cookie').hidden = false;
      panel.querySelector('.radar-result').textContent = 'Radar found a cookie. Frankly, a better use of the equipment.';

      const audio = await audioReady;
      if (!audio || audio.state !== 'running' || !panel.isConnected || document.hidden) return;
      const tone = audio.createOscillator();
      const envelope = audio.createGain();
      const now = audio.currentTime;
      tone.type = 'triangle';
      tone.frequency.value = 880;
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(.075, now + .012);
      envelope.gain.linearRampToValueAtTime(0, now + .16);
      tone.connect(envelope);
      envelope.connect(audio.destination);
      tone.onended = () => {
        envelope.disconnect();
        if (activeTone === tone) activeTone = undefined;
      };
      tone.start(now);
      tone.stop(now + .17);
      activeTone = tone;
    }

    if (getComputedStyle(sweep).animationName === 'none') {
      foundCookie();
    } else {
      sweep.addEventListener('animationend', foundCookie, { once: true });
      sweep.addEventListener('animationcancel', foundCookie, { once: true });
    }
  });
})();
