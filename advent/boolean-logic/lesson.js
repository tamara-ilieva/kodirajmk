(() => {
  'use strict';

  const gates = {
    AND: (a, b) => a && b,
    OR: (a, b) => a || b,
    NOT: a => !a,
    XOR: (a, b) => a !== b
  };

  const simulator = document.querySelector('#logic-simulator');
  const operator = simulator.querySelector('#logic-operator');
  const inputs = [...simulator.querySelectorAll('[data-input]')];
  const diagrams = [...simulator.querySelectorAll('[data-gate-diagram]')];
  const result = simulator.querySelector('#logic-result');
  const activeTable = simulator.querySelector('#logic-active-table');
  const truthTables = [...document.querySelectorAll('[data-truth-table]')];
  let displayedGate;

  function showMatchingRow(table, index) {
    [...table.tBodies[0].rows].forEach((row, rowIndex) => {
      if (rowIndex === index) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
    });
  }

  function updateGate() {
    const gate = operator.value;
    const unary = gate === 'NOT';
    const [a, b] = inputs.map(input => input.getAttribute('aria-pressed') === 'true');
    const output = gates[gate](a, b);
    const index = unary ? Number(a) : 2 * Number(a) + Number(b);

    inputs[1].hidden = unary;
    for (const diagram of diagrams) {
      diagram.hidden = diagram.dataset.gateDiagram !== gate;
    }

    const diagram = diagrams.find(item => !item.hidden);
    const wires = { a, b, output };
    for (const wire of diagram.querySelectorAll('[data-wire]')) {
      wire.dataset.active = String(wires[wire.dataset.wire]);
    }
    diagram.querySelector('[data-diagram-output]').textContent = String(Number(output));

    const expression = unary ? `NOT ${Number(a)}` : `${Number(a)} ${gate} ${Number(b)}`;
    result.textContent = `${diagram.dataset.expression} · ${expression} = ${Number(output)} (${output ? 'TRUE' : 'FALSE'})`;

    const table = truthTables.find(item => item.dataset.truthTable === gate);
    if (displayedGate !== gate) {
      const copy = table.cloneNode(true);
      copy.removeAttribute('data-truth-table');
      copy.createCaption().textContent = `Табела на вистинитост за ${gate}`;
      activeTable.replaceChildren(copy);
      displayedGate = gate;
    }
    showMatchingRow(activeTable.firstElementChild, index);
    for (const truthTable of truthTables) {
      showMatchingRow(truthTable, truthTable === table ? index : -1);
    }
  }

  for (const input of inputs) {
    input.addEventListener('click', () => {
      const active = input.getAttribute('aria-pressed') !== 'true';
      input.setAttribute('aria-pressed', String(active));
      input.querySelector('span').textContent = String(Number(active));
      updateGate();
    });
  }
  operator.addEventListener('change', updateGate);

  const practice = document.querySelector('#logic-practice');
  const questions = [...practice.querySelectorAll('.logic-question')];
  const score = practice.querySelector('#logic-score');

  function updateQuestion(question) {
    const selected = question.querySelector('input:checked');
    const feedback = question.querySelector('.logic-feedback');
    if (!selected) {
      feedback.removeAttribute('data-correct');
      feedback.textContent = '';
      return;
    }

    const correct = selected.value === question.dataset.answer;
    const answer = question.dataset.answer === 'true' ? 'TRUE' : 'FALSE';
    feedback.dataset.correct = String(correct);
    const message = correct ? 'Точно.' : `Неточно. Точниот одговор е ${answer}.`;
    feedback.textContent = `${message} ${question.dataset.explanation}`;
  }

  function updateScore() {
    const selections = questions.map(question => question.querySelector('input:checked'));
    const answered = selections.filter(Boolean).length;
    const correct = selections.filter((selection, index) =>
      selection?.value === questions[index].dataset.answer).length;
    score.textContent = answered === questions.length
      ? `Краен резултат · ${correct} од ${questions.length} точни одговори.`
      : `Одговорени · ${answered} од ${questions.length}. Точни одговори · ${correct}.`;
  }

  practice.addEventListener('change', event => {
    const question = event.target.closest('.logic-question');
    if (!question) return;
    updateQuestion(question);
    updateScore();
  });
  practice.addEventListener('reset', event => {
    event.preventDefault();
    for (const input of practice.querySelectorAll('input[type="radio"]')) {
      input.checked = false;
    }
    questions.forEach(updateQuestion);
    updateScore();
  });

  function sync() {
    updateGate();
    questions.forEach(updateQuestion);
    updateScore();
  }

  window.addEventListener('pageshow', sync);
  sync();
  simulator.hidden = false;
  for (const options of practice.querySelectorAll('.logic-options')) options.hidden = false;
  practice.querySelector('.logic-score').hidden = false;
})();
