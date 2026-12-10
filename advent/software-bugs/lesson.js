(() => {
  'use strict';

  const cases = [
    { code: 'print("Здраво"', observed: 'Очекуваме програма што прикажува порака. Python пријавува SyntaxError пред да ја изврши.', type: 'syntax', fix: 'Недостига затворачка заграда. Поправка: print("Здраво").' },
    { code: 'total = 30\ncount = 0\nprint(total / count)', observed: 'Очекуваме просек кога има резултати. Програмата почнува, а при делењето пријавува ZeroDivisionError.', type: 'runtime', fix: 'При празен список треба да се прикаже порака дека нема податоци. Дели само ако count е поголемо од 0.' },
    { code: 'total = 1000\nprint(total > 1000)', observed: 'Попустот важи од 1.000 денари нагоре. Програмата прикажува False за сметка од точно 1.000 денари.', type: 'logic', fix: 'Условот мора да ја вклучи границата. Поправка: total >= 1000.' }
  ];
  const lab = document.querySelector('[data-bug-lab]');
  const select = lab.querySelector('[data-case]');
  const choice = lab.querySelector('[data-choice]');
  const feedback = lab.querySelector('[data-bug-feedback]');

  function render() {
    const item = cases[Number(select.value)];
    lab.querySelector('[data-snippet]').textContent = item.code;
    lab.querySelector('[data-observed]').textContent = item.observed;
    choice.value = '';
    feedback.textContent = '';
  }

  select.addEventListener('change', render);
  choice.addEventListener('change', () => { feedback.textContent = ''; });
  lab.querySelector('[data-verify]').addEventListener('click', () => {
    if (!choice.value) {
      feedback.textContent = 'Избери вид на грешка.';
      choice.focus();
      return;
    }
    const item = cases[Number(select.value)];
    feedback.textContent = `${choice.value === item.type ? 'Точно.' : 'Неточно.'} ${item.fix}`;
  });
  render();
})();
