const get = id => document.getElementById(id);

function mountOpening(reducedMotion) {
  const dialog = get('film-dialog');
  const video = get('opening-video');
  const trigger = get('watch-film');
  const pause = get('film-pause');
  const progress = get('opening-progress');
  let deadline;
  let manual;

  function open(userInitiated) {
    if (dialog.open || document.querySelector('dialog[open]')) return;
    manual = userInitiated;
    pause.textContent = 'Pause';
    video.currentTime = 0;
    progress.style.setProperty('--film-progress', '0');
    dialog.showModal();
    deadline = setTimeout(() => dialog.close(), userInitiated ? 8000 : 4000);
    video.play().catch(() => { if (dialog.open) dialog.close(); });
  }

  function clearDeadline() {
    clearTimeout(deadline);
  }

  video.addEventListener('playing', clearDeadline);
  video.addEventListener('pause', () => { pause.textContent = 'Resume'; });
  video.addEventListener('play', () => { pause.textContent = 'Pause'; });
  video.addEventListener('timeupdate', () => {
    progress.style.setProperty('--film-progress', String(Math.min(1, video.currentTime / (video.duration || 5))));
  });
  video.addEventListener('ended', () => dialog.close());
  video.addEventListener('error', () => { if (dialog.open) dialog.close(); });
  pause.addEventListener('click', () => {
    if (video.paused) video.play().catch(() => dialog.close());
    else {
      clearDeadline();
      video.pause();
    }
  });
  trigger.addEventListener('click', () => open(true));
  dialog.addEventListener('close', () => {
    clearDeadline();
    video.pause();
    if (manual) trigger.focus({ preventScroll: true });
  });
  if (!location.hash && !reducedMotion.matches && !navigator.connection?.saveData) open(false);
}

function mountVision() {
  const video = get('vision-film');
  const buttons = [...document.querySelectorAll('.vision-beats button')];
  function updateSelection() {
    const current = buttons.findLast(button => Number(button.dataset.time) <= video.currentTime);
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button === current)));
  }
  for (const button of buttons) {
    button.addEventListener('click', () => {
      video.currentTime = Number(button.dataset.time);
      updateSelection();
      video.play().catch(() => {});
    });
  }
  video.addEventListener('timeupdate', updateSelection);
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && !document.pictureInPictureElement && !document.fullscreenElement && !video.webkitDisplayingFullscreen) video.pause();
  }).observe(video);
}

export function mountPitchMotion(reducedMotion) {
  mountOpening(reducedMotion);
  mountVision();
}
