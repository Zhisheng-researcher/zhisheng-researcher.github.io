(() => {
  const group = document.getElementById('argus-group');
  const dataset = document.getElementById('argus-set');
  const sheets = [...document.querySelectorAll('[data-sheet]')];
  const sheetKeys = new Set(sheets.map(sheet => sheet.dataset.sheet));
  const groups = ['baseline', 'special', 'ablation', ['depth','attention','sampling'], ['extract','fusion','head']];
  const datasets = [...dataset.options].map(o => o.value);
  let preferred = dataset.value;
  function display(set) {
    const accepts = s => sheetKeys.has(group.value + '-' + s);
    for (const option of dataset.options) option.disabled = !accepts(option.value);
    const allowed = datasets.filter(accepts);
    dataset.value = allowed.includes(set) ? set : allowed[0];
    dataset.disabled = allowed.length === 1;
    const id = group.value + '-' + dataset.value;
    for (const sheet of sheets) sheet.hidden = sheet.dataset.sheet !== id;
  }
  dataset.addEventListener('change', () => {
    preferred = dataset.value;
    display(preferred);
  });
  group.addEventListener('change', () => display(preferred));
  display(preferred);

  document.querySelectorAll('.a-table').forEach(table => {
    const body = table.tBodies[0];
    const rows = Array.from(body.rows);
    const sorters = table.querySelectorAll('[data-sort]');
    sorters.forEach(button => button.addEventListener('click', () => {
      const column = Number(button.dataset.sort);
      const current = button.parentElement.getAttribute('aria-sort');
      const direction = {none:'descending', descending:'ascending', ascending:'none'}[current];
      sorters.forEach(b => b.parentElement.setAttribute('aria-sort', b === button ? direction : 'none'));
      const ordered = [...rows];
      if (direction !== 'none') ordered.sort((a,b) => {
        const x = a.cells[column].dataset.value;
        const y = b.cells[column].dataset.value;
        if (!x || !y) return Number(!x) - Number(!y);
        return direction === 'ascending' ? Number(x) - Number(y) : Number(y) - Number(x);
      });
      body.replaceChildren(...ordered);
    }));
  });

  for (const figure of document.querySelectorAll('.argus-paper .finding-figure')) {
    const options = [...figure.querySelectorAll('[data-choice]')];
    const panels = figure.querySelectorAll('[data-choice-panel]');
    const number = Number(figure.id.split('-')[1])-1;
    const more = document.createElement('a');
    more.href = '#tables';
    more.className = 'a-more';
    more.textContent = '完整数据';
    more.setAttribute('aria-label','查看'+figure.querySelector('figcaption').textContent+'的完整数据');
    figure.querySelector('.a-switch').after(more);
    more.addEventListener('click', () => {
      const index = options.findIndex(b => b.getAttribute('aria-pressed') === 'true');
      group.value = Array.isArray(groups[number]) ? groups[number][index] : groups[number];
      if (number < 2) preferred = datasets[index];
      display(preferred);
    });
    options.forEach((button,index) => button.addEventListener('click', () => {
      options.forEach((b,i) => {
        b.setAttribute('aria-pressed', String(i === index));
        panels[i].hidden = i !== index;
      });
    }));
  }
})();
