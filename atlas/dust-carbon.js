(() => {
  const page = document.querySelector('.dust-paper');
  const epochs = [...page.querySelectorAll('[data-epoch]')];
  const maps = page.querySelectorAll('.epoch-maps img');
  function select(buttons, panels, active) {
    buttons.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === active));
      panels[i].hidden = i !== active;
    });
  }
  epochs.forEach((button, i) => button.addEventListener('click', () => {
    select(epochs, maps, i);
    page.querySelector('#epoch-count').textContent = (i === 0 ? 209 : 285) + ' 条记录';
  }));
  page.querySelectorAll('.dust-views').forEach(view => {
    const buttons = view.querySelectorAll('[data-view]');
    const panels = view.querySelectorAll('[data-panel]');
    buttons.forEach((button, i) => button.addEventListener('click', () => select(buttons, panels, i)));
  });

  const {series, metrics} = JSON.parse(page.querySelector('#basin-values').textContent);
  const indicator = page.querySelector('#dust-indicator');
  const scenario = page.querySelector('#dust-scenario');
  const rows = page.querySelectorAll('.basin-table tbody tr');
  function updateTable() {
    const [name, unit, definition] = metrics[indicator.value];
    const values = series[indicator.value];
    const column = 1 + Number(scenario.value) * 3;
    // Keep the same horizontal scale when comparing a metric across scenarios.
    const max = Math.max(...Object.values(values).flatMap(row =>
      [3, 6, 9].map(index => Math.abs(Number(row[index])))
    ));
    page.querySelector('#measure-title').textContent = name + ' · ' + unit;
    page.querySelector('#measure-definition').textContent = definition;
    rows.forEach(row => {
      const record = values[row.cells[0].textContent];
      [0, column, column + 1, column + 2].forEach((index, i) => {
        const raw = record[index];
        const formatted = Number(raw) === 0 ? raw.replace(/^[+-]/, '') : raw.replace('-', '−');
        row.cells[i + 1].textContent = formatted + (i === 3 ? '%' : '');
      });
      const relative = Number(record[column + 2]);
      const mark = row.querySelector('.change-axis i');
      mark.classList.toggle('negative', relative < 0);
      mark.style.width = (max ? Math.abs(relative) / max * 49 : 0) + '%';
    });
  }
  [scenario, indicator].forEach(select => select.addEventListener('change', updateTable));
  updateTable();
})();
