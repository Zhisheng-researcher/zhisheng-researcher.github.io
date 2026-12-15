(() => {
  const book = document.getElementById('tables');
  if (!book) return;
  const figures = Array.from(book.querySelectorAll('.original-table'));
  const reader = document.getElementById('table-reader');
  const rail = book.querySelector('.book-index');
  const items = Array.from(rail.querySelectorAll('a'));
  const sheet = reader.querySelector('.reader-sheet');
  const image = sheet.querySelector('img');
  const magnifier = reader.querySelector('.reader-scale');
  const header = document.querySelector('body > header');
  const reading = book.querySelector('.to-reading');
  const steps = Array.from(document.querySelectorAll('.finding-links a'));
  const number = n => String(n).padStart(2,'0');
  const count = i => number(i+1) + ' / ' + number(figures.length);
  const byId = id => figures.findIndex(f => f.id === id);
  let selected = 0, enlarged = 0;

  function reveal(i, update = false) {
    if (!figures[i]) return;
    selected = i;
    figures.forEach((f,j) => {
      f.hidden = i !== j;
      items[j].setAttribute('aria-pressed', String(j === i));
    });
    book.querySelector('.table-status').textContent = count(i);
    book.querySelector('.book-prev').disabled = !i;
    book.querySelector('.book-next').disabled = i === figures.length - 1;
    const f = figures[i];
    reading.href = '#result-' + (f.dataset.step || 1);
    reading.textContent = f.dataset.step ? '查看对应分析 ↓' : '逐项分析 ↓';
    const tab = items[i].getBoundingClientRect();
    const bounds = rail.getBoundingClientRect();
    if (tab.left < bounds.left || tab.right > bounds.right) {
      rail.scrollLeft += tab.left - bounds.left + (tab.width - bounds.width) / 2;
    }
    if (update) history.replaceState(history.state, '', '#' + f.id);
  }

  function scale(large, pointer) {
    const rect = image.getBoundingClientRect();
    const x = pointer ? (pointer.clientX - rect.left) / rect.width : 0;
    const y = pointer ? (pointer.clientY - rect.top) / rect.height : 0;
    sheet.classList.toggle('expanded',large);
    magnifier.setAttribute('aria-pressed',String(large));
    magnifier.textContent = large ? '适应窗口' : '放大细读';
    sheet.scrollLeft = large ? image.offsetWidth * x - sheet.clientWidth / 2 : 0;
    sheet.scrollTop = large ? image.offsetHeight * y - sheet.clientHeight / 2 : 0;
  }

  function open(i) {
    if (!figures[i]) return;
    enlarged = i;
    const source = figures[i].querySelector('img');
    image.src = source.src;
    image.alt = source.alt;
    const nativeWidth = Number(source.getAttribute('width'));
    image.style.setProperty('--pixels',nativeWidth+'px');
    image.style.setProperty('--phone-width', (nativeWidth > 1900 ? 1050 : 580) + 'px');
    reader.querySelector('#reader-title').textContent = figures[i].dataset.title;
    reader.querySelector('.reader-status').textContent = count(i);
    reader.querySelector('.reader-foot p').textContent = figures[i].querySelector('figcaption p').textContent;
    reader.querySelector('.reader-prev').disabled = !i;
    reader.querySelector('.reader-next').disabled = i === figures.length - 1;
    if (!reader.open) reader.showModal();
    scale(matchMedia('(max-width: 520px)').matches);
  }

  function address() {
    const i = byId(location.hash.slice(1));
    if (i === -1 && location.hash !== '#tables') return;
    reveal(i === -1 ? 0 : i);
    const top = scrollY + book.getBoundingClientRect().top - header.offsetHeight - 14;
    scrollTo({top,behavior:'instant'});
  }
  book.querySelector('.book-prev').onclick = () => reveal(selected - 1,true);
  book.querySelector('.book-next').onclick = () => reveal(selected + 1,true);
  items.forEach((item,i) => {
    item.onclick = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      reveal(i,true);
    };
    item.onkeydown = e => {
      if (e.key === ' ') { e.preventDefault(); item.click(); }
    };
    const trigger = figures[i].querySelector('.table-print');
    trigger.onclick = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      e.preventDefault(); open(i);
    };
    figures[i].querySelector('.table-enlarge').onclick = () => open(i);
  });
  reading.onclick = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    steps[Number(figures[selected].dataset.step || 1)-1].click();
  };
  document.querySelectorAll('[data-read-table]').forEach(a => {
    a.onclick = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      open(byId('table-' + a.dataset.readTable));
    };
  });
  reader.querySelector('.reader-prev').onclick = () => open(enlarged - 1);
  reader.querySelector('.reader-next').onclick = () => open(enlarged + 1);
  reader.querySelector('.reader-close').onclick = () => reader.close();
  magnifier.onclick = () => scale(!sheet.classList.contains('expanded'));
  sheet.onclick = e => scale(!sheet.classList.contains('expanded'), e.target === image ? e : null);
  sheet.onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); magnifier.click(); }
  };
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey ||
        !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    if (reader.open) {
      if (sheet.classList.contains('expanded') && sheet === document.activeElement) return;
      e.preventDefault(); open(enlarged + dir);
    } else if (!document.querySelector('dialog[open]')) {
      const box = book.getBoundingClientRect();
      const line = header.offsetHeight + (innerHeight-header.offsetHeight)*.4;
      if (box.top > line || box.bottom < line) return;
      e.preventDefault();
      const next = selected + dir;
      if (next === figures.length) { reading.click(); return; }
      reveal(next,true);
      if (rail.contains(document.activeElement)) items[next]?.focus({preventScroll:true});
    }
  });
  // The plotted point and its numerical row are two controls for the same observation.
  for (const panel of document.querySelectorAll('.comparison-data')) {
    const buttons = Array.from(panel.querySelectorAll('[data-point]'));
    if (!buttons.length) continue;
    const points = document.querySelectorAll('#chart-' + panel.dataset.chart + ' .curve-point');
    buttons.forEach((button,i) => {
      button.closest('tr').onclick = () => points[i].click();
      points[i].addEventListener('click', () => buttons.forEach((b,j) => {
        b.setAttribute('aria-pressed',String(j === i));
        b.closest('tr').classList.toggle('is-reading',j === i);
      }));
    });
  }
  reveal(0);
  addEventListener('load',address);
  addEventListener('hashchange',address);
})();
