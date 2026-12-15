(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const theme = $('#theme');
  const isDark = () => document.documentElement.dataset.theme === 'dark';
  theme.setAttribute('aria-pressed', String(isDark()));
  theme.onclick = () => {
    const value = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = value;
    theme.setAttribute('aria-pressed', String(isDark()));
    try { localStorage.setItem('cz-atlas-theme', value); } catch {}
  };
  const directory = $('#directory');
  const viewer = $('#viewer');
  all('.directory-button').forEach(button => button.onclick = () => {
    directory.showModal();
    directory.querySelector('[aria-current=page]')?.scrollIntoView({block:'nearest'});
  });
  all('[data-close]').forEach(button => button.onclick = () => button.closest('dialog').close());
  all('dialog').forEach(dialog => dialog.addEventListener('click', event => {
    if(event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if(event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  }));
  all('.zoom').forEach(button => button.onclick = () => {
    const image = viewer.querySelector('img');
    viewer.classList.remove('full-resolution');
    const zoomButton = $('#pixel-zoom');
    zoomButton.setAttribute('aria-pressed','false');
    zoomButton.textContent = '放大细读';
    image.src = button.dataset.img;
    image.alt = button.dataset.caption;
    $('#image-caption').textContent = button.dataset.caption;
    viewer.showModal();
  });
  $('#pixel-zoom').onclick = event => {
    const full = viewer.classList.toggle('full-resolution');
    event.currentTarget.setAttribute('aria-pressed',String(full));
    event.currentTarget.textContent = full ? '适应窗口' : '放大细读';
  };
  const steps = all('.step-button');
  function toggleStep(button, expanded) {
    button.setAttribute('aria-expanded', String(expanded));
    button.querySelector('i').textContent = expanded ? '−' : '+';
    document.getElementById(button.getAttribute('aria-controls')).hidden = !expanded;
  }
  steps.forEach((button,index) => {
    toggleStep(button,index === 0);
    button.onclick = () => {
      const expand = button.getAttribute('aria-expanded') !== 'true';
      steps.forEach(other => toggleStep(other, other === button && expand));
    };
  });
  const links = all('header nav a');
  let queued = false;
  function reflectScroll() {
    queued = false;
    const extent = document.documentElement.scrollHeight - innerHeight;
    $('.reading-line').style.width = (extent > 0 ? scrollY * 100 / extent : 0) + '%';
    const active = links.filter(a => document.querySelector(a.hash)?.getBoundingClientRect().top <= innerHeight * .36).at(-1);
    links.forEach(a => {
      a.classList.toggle('active', a === active);
      if (a === active) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
  function schedule() { if (!queued) { queued = true; requestAnimationFrame(reflectScroll); } }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  addEventListener('load',schedule);
  reflectScroll();
  // Count only real scalar results. Keep ranges and textual outcomes unchanged.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    const numbers = new IntersectionObserver(entries => {
      entries.forEach(({target,isIntersecting}) => {
        if (!isIntersecting) return;
        numbers.unobserve(target);
        const value = target.textContent.trim();
        const match = value.match(/^(\d+(?:\.\d+)?)(%?)$/);
        if (!match) return;
        const end = Number(match[1]);
        const precision = (match[1].split('.')[1] || '').length;
        const start = performance.now();
        function tick(now) {
          const t = Math.min(1, (now-start)/650);
          target.textContent = t === 1 ? value : (end*(1-(1-t)**3)).toFixed(precision)+match[2];
          if (t < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    },{threshold:.5});
    all('.article-hero .facts b').forEach(el => numbers.observe(el));
  }
})();
