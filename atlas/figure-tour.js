(() => {
  const track = document.querySelector('.cw-track');
  const stage = track.querySelector('.cw-stage');
  const steps = [...track.querySelectorAll('.cw-step')];
  const regions = steps.map(step => (step.dataset.region || '').split(' ').map(Number));
  const camera = document.getElementById('cw-camera');
  const outline = document.getElementById('cw-outline');
  const hole = document.getElementById('cw-hole');
  const indexBox = stage.querySelector('.cw-map i');
  const prev = document.getElementById('cw-prev');
  const next = document.getElementById('cw-next');
  const header = document.querySelector('header');
  const small = matchMedia('(max-width:780px) and (min-height:501px), (max-width:599px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const markers = [...stage.querySelectorAll('[data-goto]')];
  const config = JSON.parse(document.getElementById('tour-data').textContent);
  const [pictureWidth,pictureHeight] = config.size;
  const details = config.details;
  let current = -1;
  let detailIndex = -1;
  let box = [0, 0, pictureWidth, pictureHeight];
  let flight = 0;
  let scheduled = 0;
  function frame(box) {
    camera.setAttribute('viewBox', box.join(' '));
  }
  // Keep source coordinates identical in the projected view and its overview.
  function focusRegion(index, animate) {
    if (!camera) {
      stage.querySelectorAll('[data-passage]').forEach(part => part.classList.toggle('highlight',Number(part.dataset.passage)===index));
      return;
    }
    const [x, y, width, height] = detailIndex < 0 ? regions[index] : details[index][detailIndex][1];
    const viewport = camera.getBoundingClientRect();
    const ratio = viewport.width / Math.max(viewport.height, 1);
    const viewWidth = Math.max(width + 26, (height + 24) * ratio);
    const viewHeight = viewWidth / ratio;
    const target = [x + width / 2 - viewWidth / 2, y + height / 2 - viewHeight / 2, viewWidth, viewHeight];
    const tone = steps[index].style.getPropertyValue('--tone');
    for (const rect of [outline, hole]) {
      for (const [name, value] of Object.entries({x:x-2, y:y-2, width:width+4, height:height+4})) {
        rect.setAttribute(name, value);
      }
    }
    outline.setAttribute('stroke', tone);
    stage.style.setProperty('--tone', tone);
    Object.assign(indexBox.style, {
      left: (100*x/pictureWidth)+'%', top: (100*y/pictureHeight)+'%',
      width: (100*width/pictureWidth)+'%', height: (100*height/pictureHeight)+'%'
    });
    document.getElementById('cw-return')?.setAttribute('visibility', index === steps.length-1 && detailIndex < 0 ? 'visible' : 'hidden');
    cancelAnimationFrame(flight);
    if (!animate || reduced.matches || document.hidden) {
      box = target;
      frame(box);
      return;
    }
    const origin = [...box];
    const start = performance.now();
    function move(now) {
      const t = Math.min(1,(now-start)/490);
      const eased = t*t*(3-2*t);
      box = target.map((v,i) => origin[i]+(v-origin[i])*eased);
      frame(box);
      if (t < 1) flight = requestAnimationFrame(move);
    }
    flight = requestAnimationFrame(move);
  }
  const detailBar = stage.querySelector('.cw-details');
  function selectDetail(id) {
    detailIndex = id;
    [...detailBar.children].forEach((button,i) => button.setAttribute('aria-pressed',String(i-1 === id)));
    document.getElementById('cw-module').textContent = id < 0 ? steps[current].dataset.module : details[current][id][2];
    focusRegion(current,true);
  }
  function mountDetails(index) {
    if (!detailBar) return;
    detailBar.replaceChildren();
    ['整步',...details[index].map(item=>item[0])].forEach((label,i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.setAttribute('aria-pressed',String(i===0));
      button.onclick = () => selectDetail(i-1);
      detailBar.append(button);
    });
  }
  function activate(index) {
    if (index === current) return;
    const animate = current >= 0;
    current = index;
    detailIndex = -1;
    mountDetails(index);
    steps.forEach((step,i) => step.classList.toggle('active',i===index));
    markers.forEach((marker,i) => {
      marker.classList.toggle('done',i<index);
      if(i===index) marker.setAttribute('aria-current','step');
      else marker.removeAttribute('aria-current');
    });
    document.getElementById('cw-counter').textContent = String(index+1).padStart(2,'0')+' / '+String(steps.length).padStart(2,'0');
    document.getElementById('cw-name').textContent = steps[index].dataset.name;
    document.getElementById('cw-module').textContent = steps[index].dataset.module;
    prev.disabled = index===0;
    next.disabled = index===steps.length-1;
    focusRegion(index,animate);
  }
  function readingLine() {
    const top = header.offsetHeight;
    return small.matches ? top+stage.offsetHeight+Math.max(28,(innerHeight-top-stage.offsetHeight)*.35)
      : top+Math.min(220,innerHeight*.23);
  }
  function read() {
    scheduled = 0;
    const line = readingLine();
    let index = 0;
    for(let i=1;i<steps.length;i++) {
      if (steps[i].getBoundingClientRect().top > line) break;
      index = i;
    }
    activate(index);
  }
  function schedule() { if(!scheduled) scheduled=requestAnimationFrame(read); }
  function stepOffset() {
    return header.offsetHeight + (small.matches ? stage.offsetHeight+9 : 16);
  }
  function nativeAnchorMargin() {
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    track.style.setProperty('--tour-margin',(stepOffset()-padding)+'px');
  }
  function jump(index, updateAddress=true) {
    if (index < 0 || index >= steps.length) return;
    const y = scrollY+steps[index].getBoundingClientRect().top-stepOffset();
    window.scrollTo({top:y,behavior:'instant'});
    activate(index);
    if(updateAddress) history.replaceState(null,'','#'+steps[index].id);
  }
  document.querySelectorAll('[data-goto]').forEach(a => a.addEventListener('click',event => {
    event.preventDefault(); jump(Number(a.dataset.goto));
  }));
  prev.onclick = () => jump(current-1);
  next.onclick = () => jump(current+1);
  document.addEventListener('keydown',event => {
    if(event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
       document.querySelector('dialog[open]') || event.target.closest('input,textarea,select,[contenteditable=true]')) return;
    if(event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const bounds = track.getBoundingClientRect();
    if(bounds.top > header.offsetHeight+56 || bounds.bottom < readingLine()) return;
    event.preventDefault();
    jump(current+(event.key === 'ArrowRight' ? 1 : -1));
  });
  const entire = stage.querySelector('[data-entire]');
  if (entire) entire.onclick = () => document.querySelector('.cw-cover .zoom').click();
  const evidence = document.querySelector('[data-evidence]');
  if (evidence) {
    const view = evidence.querySelector('.tour-crop');
    const clip = view.querySelector('clipPath rect');
    const caption = evidence.querySelector('.tour-annotation');
    const buttons = [...evidence.querySelectorAll('[data-box]')];
    function showPanel(button) {
      const box = button.dataset.box.split(' ');
      view.setAttribute('viewBox',box.join(' '));
      ['x','y','width','height'].forEach((name,i) => clip.setAttribute(name,box[i]));
      view.setAttribute('aria-label',button.dataset.note);
      caption.textContent = button.dataset.note;
      buttons.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    }
    buttons.forEach(button=>button.onclick=()=>showPanel(button));
    showPanel(buttons[0]);
  }
  function resize() {
    track.style.setProperty('--cw-header',header.offsetHeight+'px');
    read();
    focusRegion(current,false);
  }
  addEventListener('scroll',schedule,{passive:true});
  const observer = new ResizeObserver(resize);
  new ResizeObserver(nativeAnchorMargin).observe(stage);
  nativeAnchorMargin();
  observer.observe(header);
  observer.observe(camera || stage);
  addEventListener('resize',resize);
  reduced.addEventListener('change',resize);
  function alignDeepLink() {
    const index = steps.findIndex(step=>'#'+step.id === location.hash);
    if(index>=0) jump(index,false);
    else read();
  }
  addEventListener('hashchange',alignDeepLink);
  addEventListener('load',alignDeepLink);
  resize();
})();
