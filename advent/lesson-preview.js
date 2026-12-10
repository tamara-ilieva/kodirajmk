(() => {
  'use strict';

  for (const form of document.querySelectorAll('[data-preview-quiz]')) {
    const questions = [...form.querySelectorAll('fieldset[data-answer]')];
    const score = form.querySelector('[data-score]');

    function updateQuestion(question) {
      const feedback = question.querySelector('[data-feedback]');
      const selected = question.querySelector('input:checked');
      if (!selected) {
        feedback.textContent = '';
        feedback.removeAttribute('data-correct');
        return;
      }
      const correct = selected.value === question.dataset.answer;
      feedback.dataset.correct = String(correct);
      feedback.textContent = ` ${correct ? 'Точно.' : 'Неточно.'} ${question.dataset.explanation}`.trimStart();
    }

    function updateScore() {
      const answers = questions.map(question => question.querySelector('input:checked')?.value);
      const answered = answers.filter(answer => answer !== undefined).length;
      const correct = answers.filter((answer, index) => answer === questions[index].dataset.answer).length;
      score.textContent = answered === questions.length
        ? `Краен резултат · ${correct} од ${questions.length}`
        : `Одговорени · ${answered} од ${questions.length}. Точни · ${correct}.`;
    }

    function sync() {
      questions.forEach(updateQuestion);
      updateScore();
    }

    form.addEventListener('change', event => {
      const question = event.target.closest('fieldset[data-answer]');
      if (!question) return;
      updateQuestion(question);
      updateScore();
    });
    form.addEventListener('submit', event => event.preventDefault());
    form.addEventListener('reset', event => {
      event.preventDefault();
      for (const input of form.querySelectorAll('input[type="radio"]')) input.checked = false;
      sync();
    });
    window.addEventListener('pageshow', sync);
    sync();
  }
})();
