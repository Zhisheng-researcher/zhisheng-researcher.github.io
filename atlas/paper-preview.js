const previews = document.querySelectorAll('.paper-preview');
for (const preview of previews) {
  preview.addEventListener('toggle', () => {
    if (!preview.open) return;
    for (const other of previews) {
      if (other !== preview && other.open) other.open = false;
    }
    if (document.activeElement !== preview.querySelector('summary')) return;
    preview.querySelector('.preview-story').focus({ preventScroll: true });
    const top = preview.getBoundingClientRect().top;
    if (top < document.querySelector('header').offsetHeight || top > innerHeight - 100) {
      preview.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  });
}
