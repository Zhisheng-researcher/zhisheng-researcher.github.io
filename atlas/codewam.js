(() => {
  const rowBounds = [[22,224],[262,222],[502,222],[741,222]];
  const caseView = document.getElementById('cw-case-view');
  const caseButtons = [...document.querySelectorAll('[data-case]')];
  caseButtons.forEach((button,i) => button.onclick = () => {
    const [y,h] = rowBounds[i];
    caseView.setAttribute('viewBox','0 '+y+' 907 '+h);
    caseView.setAttribute('aria-label','第 '+(i+1)+' 个场景的实景与规划结果');
    caseButtons.forEach((other,j) => other.setAttribute('aria-pressed',String(i===j)));
  });
  document.getElementById('cw-case-full').onclick = () => {
    const viewer = document.getElementById('viewer');
    viewer.classList.remove('full-resolution');
    const zoom = document.getElementById('pixel-zoom');
    zoom.setAttribute('aria-pressed','false');
    zoom.textContent = '放大细读';
    viewer.querySelector('img').src = '../atlas/media/codewam-second.webp';
    viewer.querySelector('img').alt = '四个场景与三种规划方法';
    document.getElementById('image-caption').textContent = 'NAVSIM v2 navtest。绿色为人类记录轨迹，红色为模型预测轨迹。';
    viewer.showModal();
  };
})();
