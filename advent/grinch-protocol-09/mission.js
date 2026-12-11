(() => {
  'use strict';

  const bench = document.querySelector('[data-patch-bench]');
  const stages = [...bench.querySelectorAll('select')];
  const cases = [...bench.querySelectorAll('tr[data-grams]')];
  const output = bench.querySelector('[data-patch-status]');

  function price(grams, member, rounding, threshold, discount) {
    const totalGrams = grams.reduce((sum, weight) => sum + weight, 0);
    const kilograms = totalGrams / 1000;
    const units = { M4: Math.ceil, J2: Math.round, R8: Math.floor }[rounding](kilograms);
    const eligible = { K7: totalGrams >= 2500, P3: totalGrams > 2500, T9: totalGrams <= 2500 }[threshold];
    const reduction = { N6: 120, W2: 120 * grams.length, Q5: 0 }[discount];
    return units * 180 - (member && eligible ? reduction : 0);
  }

  bench.querySelector('[data-run-tests]').addEventListener('click', () => {
    const patches = stages.map(select => select.value);
    for (const row of cases) {
      const grams = row.dataset.grams.split(',').map(Number);
      const result = price(grams, row.dataset.member === 'yes', ...patches);
      row.querySelector('[data-observed]').textContent = String(result);
    }
    output.textContent = 'Tests run with ' + patches.join(', ') + '. Compare observed and expected postage.';
  });
  for (const select of stages) {
    select.addEventListener('change', () => {
      for (const row of cases) row.querySelector('[data-observed]').textContent = '—';
      output.textContent = 'Patch selection changed. Run the tests again.';
    });
  }
})();
