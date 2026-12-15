(() => {
  const root = document.querySelector('.ev-results');
  if (!root) return;
  const all = (q, el = root) => [...el.querySelectorAll(q)];
  const steps = all('.finding-step');
  const route = root.querySelector('.ev-route');
  const rail = route.querySelector('.finding-links');
  const links = all('a', rail);
  const header = document.querySelector('header');
  const [prev,next] = all('[data-shift]');
  const mobile = matchMedia('(max-width:940px)');
  let current = -1, pending = false;
  function sync() {
    pending = false;
    const y = header.offsetHeight + route.offsetHeight;
    const line = y + (innerHeight - y) * .31;
    const idx = Math.max(0,steps.findLastIndex(a=>a.getBoundingClientRect().top <= line));
    if (idx === current) return;
    current = idx;
    steps.forEach((s,i) => {
      s.classList.toggle('active', i===idx);
      if (i===idx) links[i].setAttribute('aria-current','step');
      else links[i].removeAttribute('aria-current');
    });
    prev.disabled = idx===0;
    next.disabled = idx===steps.length-1;
    const r = links[idx].getBoundingClientRect(), b = rail.getBoundingClientRect();
    if (r.left < b.left || r.right > b.right) rail.scrollLeft += (r.left+r.right-b.left-b.right)/2;
  }
  function schedule() {
    if (!pending) {pending=true;requestAnimationFrame(sync);}
  }
  function position(el) {
    const gap = header.offsetHeight + (el === root ? 10 : route.offsetHeight + 6);
    scrollTo({top:scrollY + el.getBoundingClientRect().top - gap,behavior:'instant'});
  }
  function jump(i,replace=true) {
    if (!steps[i]) return;
    position(steps[i]);
    if (replace) history.replaceState(history.state,'','#'+steps[i].id);
    sync();
  }
  function measure() {
    root.style.setProperty('--ev-head',header.offsetHeight+'px');
    root.style.setProperty('--ev-height',route.offsetHeight+'px');
    const space = innerHeight-header.offsetHeight-route.offsetHeight-50;
    for (const el of all('.ev-split > *')) el.classList.toggle('ev-pin',!mobile.matches && el.offsetHeight<space);
    for (const el of all('.ev-scroll')) el.classList.toggle('wide',el.scrollWidth > el.clientWidth + 2);
    schedule();
  }
  links.forEach((a,i)=>a.addEventListener('click',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    e.preventDefault();jump(i);
  }));
  prev.onclick=()=>jump(current-1);
  next.onclick=()=>jump(current+1);
  document.addEventListener('keydown',e=>{
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey ||
      !['ArrowLeft','ArrowRight'].includes(e.key) || document.querySelector('dialog[open]') ||
      e.target.closest('input,textarea,select,[contenteditable],.ev-scroll')) return;
    const box = route.parentElement.getBoundingClientRect();
    if (box.top>innerHeight*.45 || box.bottom<innerHeight*.45) return;
    e.preventDefault();jump(current+(e.key==='ArrowLeft'?-1:1));
  });
  function choose(btns,panels,i) {
    btns.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    panels.forEach((p,j)=>p.hidden=i!==j);
  }
  function select(group,i) {
    const control=group.querySelector(':scope > .ev-switch') || group.closest('.finding-step').querySelector('.ev-variable');
    const panels=all(':scope > [data-pane]',group);
    choose(all('[data-pick]',control),panels,i);
    // Variables without a published map use the full-width table alone.
    if (group.matches('.ev-together:not(.ev-tracked)')) group.parentElement.hidden = !panels[i];
  }
  for(const g of all('.ev-group')) {
    const buttons=all(':scope > .ev-switch [data-pick]',g);
    buttons.forEach((b,i)=>b.onclick=()=>{
      select(g,i);
      if(g.matches('.ev-together')) {
        const step=g.closest('.finding-step');
        for(const peer of all('.ev-together',step))if(peer!==g)select(peer,i);
      } else if(g.closest('.ev-tracked')) {
        // Keep the selected metric when switching the forecast variable.
        for(const peer of all('[data-pane] > .ev-group',g.closest('.ev-tracked')))if(peer!==g)select(peer,i);
      }
      if(g.matches('.ev-bound')) {
        const step = g.closest('.finding-step');
        choose(all('[data-choice]',step),all('[data-choice-panel]',step),i);
      }
      measure();
    });
  }
  for (const step of steps) {
    const top=step.querySelector('.ev-together:not(.ev-tracked)');
    if(top) {
      const control = top.querySelector(':scope > .ev-switch');
      control.classList.add('ev-variable');
      step.prepend(control);
    }
    const buttons=all('[data-choice]',step);
    buttons.forEach((b,i)=>b.onclick=()=>{
      choose(buttons,all('[data-choice-panel]',step),i);
      const g=step.querySelector('.ev-bound');
      if(g)select(g,i);
      measure();
    });
  }
  for(const table of all('.ev-table,.a-table')) {
    const body=table.tBodies[0],rows=Array.from(body.rows);
    const sorters=all('thead button',table);
    for(const b of sorters)b.addEventListener('click',()=>{
      const col=b.closest('th').cellIndex;
      const order=({none:'descending',descending:'ascending',ascending:'none'})[b.parentElement.getAttribute('aria-sort')||'none'];
      sorters.forEach(x=>x.parentElement.setAttribute('aria-sort',x===b?order:'none'));
      const ordered=rows.slice();
      if(order!=='none')ordered.sort((a,b)=>{
        const x=a.cells[col].dataset.value,y=b.cells[col].dataset.value;
        if(!x || !y)return Number(!x)-Number(!y);
        return (Number(x)-Number(y))*(order==='ascending'?1:-1);
      });
      body.replaceChildren(...ordered);
    });
  }
  for(const area of all('.ev-scroll')) {
    const note=document.createElement('p');
    note.className='ev-wide-note';note.textContent='横向滑动查看其余列';
    area.after(note);
  }
  for(const step of steps) {
    const points=all('.curve-point',step), buttons=all('[data-point]',step);
    if(!points.length)continue;
    const [base,target]=all('.curve-key b',step);
    const detail=step.querySelector('.ev-costline');
    points.forEach((point,i)=>{
      point.onclick=()=>{
        points.forEach((p,k)=>p.setAttribute('aria-pressed',String(k===i)));
        buttons.forEach((b,k)=>{
          b.setAttribute('aria-pressed',String(k===i));
          b.closest('tr').classList.toggle('is-reading',k===i);
        });
        base.textContent=point.dataset.base;target.textContent=point.dataset.target;
        if (detail) detail.textContent=point.dataset.detail;
      };
      if (buttons[i]) buttons[i].closest('tr').onclick=()=>point.click();
    });
  }
  if(document.querySelector('.dust-paper')) {
    const toggles=all('[data-epoch]',document);
    toggles.forEach((b,i)=>b.onclick=()=>{
      choose(toggles,all('.epoch-maps img',document),i);
      document.getElementById('epoch-count').textContent=(i===0?209:285)+' 条记录';
    });
    for(const v of all('.dust-views')) {
      const buttons=all('[data-view]',v);
      buttons.forEach((b,i)=>b.onclick=()=>choose(buttons,all('[data-panel]',v),i));
    }
    const {metrics,series}=JSON.parse(document.getElementById('basin-values').textContent);
    for(const view of all('.ev-basins')) {
      const [indicator,scenario]=all('select',view);
      const draw=()=>{
        const [title,unit,note]=metrics[indicator.value],values=series[indicator.value];
        const col=1+Number(scenario.value)*3;
        view.querySelector('.ev-measure').textContent=title+' · '+unit;
        view.querySelector('.ev-definition').textContent=note;
        const max=Math.max(...Object.values(values).flatMap(row=>[3,6,9].map(i=>Math.abs(Number(row[i])))));
        for(const row of all('tbody tr',view)) {
          const record=values[row.cells[0].textContent];
          [0,col,col+1,col+2].forEach((index,i)=>{
            const raw=record[index];
            row.cells[i+1].textContent=(Number(raw)===0?raw.replace(/^[+-]/,''):raw.replace('-','−'))+(i===3?'%':'');
          });
          const change=Number(record[col+2]),bar=row.querySelector('.change-axis i');
          bar.classList.toggle('negative',change<0);
          bar.style.width=(max?Math.abs(change)/max*49:0)+'%';
        }
      };
      indicator.onchange=scenario.onchange=draw;draw();
    }
  }
  function follow() {
    let target=document.getElementById(location.hash.slice(1));
    if(!target && ['#tables','#data'].includes(location.hash))target=root;
    if(!target || !root.contains(target))return;
    for(let p=target.closest('[data-pane]');p; p=p.parentElement.closest('[data-pane]')) {
      const g=p.parentElement;
      g.querySelector(':scope > .ev-switch [data-pick="'+p.dataset.pane+'"]').click();
    }
    measure();position(target);sync();
  }
  const observer=new ResizeObserver(measure);
  [header,route,...all('.ev-split,.ev-scroll')].forEach(el=>observer.observe(el));
  addEventListener('resize',measure);
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('load',follow);
  addEventListener('hashchange',follow);
  measure();sync();
})();
