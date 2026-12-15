(() => {
  const track = document.querySelector('.finding-track');
  const steps = [...track.querySelectorAll('.finding-step')];
  const figures = steps.map(step => step.querySelector('figure'));
  const links = [...document.querySelectorAll('.finding-links a')];
  const stage = track.querySelector('.finding-stage');
  const display = stage.querySelector('.finding-display');
  const progress = stage.querySelector('.finding-progress');
  const [previous, next] = stage.querySelectorAll('button');
  const header = document.querySelector('header');
  const wide = matchMedia('(min-width: 941px) and (min-height: 660px)');
  let current = -1;
  let scheduled = false;

  function activate(index) {
    if (index === current) return;
    current = index;
    steps.forEach((step, i) => {
      const selected = i === index;
      step.classList.toggle('active', selected);
      figures[i].hidden = !stage.hidden && !selected;
      if (selected) links[i].setAttribute('aria-current', 'step');
      else links[i].removeAttribute('aria-current');
    });
    progress.textContent = (index + 1) + ' / ' + steps.length + ' · ' + links[index].textContent;
    previous.disabled = index === 0;
    next.disabled = index === steps.length - 1;
  }

  function read() {
    scheduled = false;
    const line = header.offsetHeight + (innerHeight - header.offsetHeight) * .4;
    const index = steps.findLastIndex(step => step.getBoundingClientRect().top <= line);
    activate(Math.max(0, index));
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(read);
  }

  function jump(index) {
    if (index < 0 || index >= steps.length) return;
    const step = steps[index];
    const top = scrollY + step.getBoundingClientRect().top - header.offsetHeight - 16;
    scrollTo({top, behavior: 'instant'});
    activate(index);
    history.replaceState(history.state, '', '#' + step.id);
  }

  function layout() {
    const sticky = wide.matches;
    track.style.setProperty('--finding-top', (header.offsetHeight + 16) + 'px');
    if (stage.hidden === sticky) {
      stage.hidden = !sticky;
      track.classList.toggle('guided', sticky);
      figures.forEach((figure, i) => {
        (sticky ? display : steps[i]).append(figure);
        figure.hidden = sticky && i !== current;
      });
    }
    read();
  }

  // Base the space before the original figure on the final plot alone. Switching
  // between differently sized plots must not shift the sections below this tour.
  const last = figures[figures.length - 1];
  const controls = stage.querySelector('.finding-controls');
  const reserveSpace = new ResizeObserver(() => {
    if (stage.hidden) return;
    track.style.setProperty('--last-space', (last.offsetHeight + controls.offsetHeight + 42) + 'px');
  });
  reserveSpace.observe(last);
  reserveSpace.observe(controls);

  for (const curve of track.querySelectorAll('.result-curve')) {
    const points = curve.querySelectorAll('.curve-point');
    const [base, target] = curve.querySelectorAll('.curve-key b');
    for (const point of points) {
      point.onclick = () => {
        for (const other of points) other.setAttribute('aria-pressed', String(other === point));
        base.textContent = point.dataset.base;
        target.textContent = point.dataset.target;
      };
    }
  }

  links.forEach((link, index) => link.addEventListener('click', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    jump(index);
  }));
  previous.onclick = () => jump(current - 1);
  next.onclick = () => jump(current + 1);
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        document.querySelector('dialog[open]') || event.target.closest('input,textarea,select,[contenteditable=true]')) return;
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    const box = track.getBoundingClientRect();
    const line = header.offsetHeight + (innerHeight - header.offsetHeight) * .4;
    if (box.top > line || box.bottom < line) return;
    event.preventDefault();
    jump(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
  wide.addEventListener('change', layout);
  new ResizeObserver(layout).observe(header);
  addEventListener('resize', schedule);
  addEventListener('scroll', schedule, {passive: true});
  layout();
  addEventListener('load', () => {
    const index = steps.findIndex(step => '#' + step.id === location.hash);
    if (index !== -1) jump(index);
    else read();
  });
})();
