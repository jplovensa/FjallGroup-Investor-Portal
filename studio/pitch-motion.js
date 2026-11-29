const get = id => document.getElementById(id);

function motionClock(duration, render, finish) {
  let elapsed = 0;
  let frame;
  let started;

  function tick(now) {
    elapsed = Math.min(duration, Math.max(0, now - started));
    render(elapsed);
    if (elapsed < duration) frame = requestAnimationFrame(tick);
    else {
      frame = undefined;
      finish();
    }
  }

  return {
    get playing() { return frame !== undefined; },
    pause() {
      cancelAnimationFrame(frame);
      frame = undefined;
    },
    seek(value) {
      elapsed = value;
      render(elapsed);
    },
    play() {
      if (frame !== undefined) return;
      if (elapsed === duration) elapsed = 0;
      started = performance.now() - elapsed;
      frame = requestAnimationFrame(tick);
    },
  };
}

function mountOpening(reducedMotion) {
  const dialog = get('film-dialog');
  const shots = [...get('opening-stage').children];
  const progress = get('opening-progress');
  const trigger = get('watch-film');
  const pause = get('film-pause');
  const duration = 5000;
  const starts = [0, 1450, 3100, duration];
  let current = -1;
  let animation;
  let manual = false;
  let request = 0;

  const clock = motionClock(duration, elapsed => {
    const index = elapsed < starts[1] ? 0 : elapsed < starts[2] ? 1 : 2;
    if (index !== current) {
      shots.forEach((shot, i) => { shot.hidden = i !== index; });
      animation?.cancel();
      animation = undefined;
      if (!reducedMotion.matches) {
        const image = shots[index].querySelector('img');
        animation = image.animate(
          [{ transform: 'scale(1.015)' }, { transform: 'scale(1.095) translateX(-1%)' }],
          { duration: starts[index + 1] - starts[index], fill: 'both' }
        );
        animation.pause();
      }
      current = index;
    }
    if (animation) animation.currentTime = elapsed - starts[index];
    progress.style.setProperty('--film-progress', String(elapsed / duration));
  }, () => dialog.close());

  async function open(userInitiated) {
    if (dialog.open) return;
    const token = ++request;
    const images = shots.map(shot => shot.querySelector('img'));
    images.forEach(image => { image.loading = 'eager'; });
    let deadline;
    await Promise.race([
      Promise.allSettled(images.map(image => image.decode())),
      new Promise(resolve => { deadline = setTimeout(resolve, userInitiated ? 700 : 500); }),
    ]);
    clearTimeout(deadline);
    if (token !== request || dialog.open || (!userInitiated && (location.hash || document.querySelector('dialog[open]')))) return;
    manual = userInitiated;
    clock.seek(0);
    pause.textContent = 'Pause';
    dialog.showModal();
    clock.play();
  }

  trigger.addEventListener('click', () => void open(true));
  pause.addEventListener('click', () => {
    if (clock.playing) clock.pause();
    else clock.play();
    pause.textContent = clock.playing ? 'Pause' : 'Resume';
  });
  dialog.addEventListener('close', () => {
    clock.pause();
    if (manual) trigger.focus({ preventScroll: true });
  });
  if (!location.hash && !reducedMotion.matches && !navigator.connection?.saveData) void open(false);
}

const visionShots = [
  {
    image: 'future-forest', caption: 'Forest Sanctuary · Design study', title: 'Price the first shell.',
    detail: 'Agree the drawings, building scope and component list before committing to production.',
  },
  {
    image: 'gx100-detail', caption: 'GX-100 · Material study', title: 'Prepare the parts in Bali.',
    detail: 'Use the agreed drawings to specify and fabricate the components for site assembly.',
  },
  {
    image: 'nuanu', caption: 'Nuanu Creative City · Project reference', title: 'Assemble on site.',
    detail: 'Coordinate the building components, installation sequence and site interfaces before delivery.',
  },
  {
    image: 'housing', caption: 'Fjäll · Illustrative development', title: 'Use the system again.',
    detail: 'Adapt the shell to the next site and reuse the drawings, costed materials and fabrication sequence that still apply.',
  },
];

function mountVision(reducedMotion) {
  const stage = get('vision-stage');
  const image = stage.querySelector('img');
  const controls = get('vision-play');
  const buttons = [...document.querySelectorAll('.vision-beats button')];
  const beatDuration = 4300;
  const duration = beatDuration * visionShots.length;
  let index = -1;
  let animation;
  let hasPlayed = false;

  const clock = motionClock(duration, elapsed => {
    const next = Math.min(visionShots.length - 1, Math.floor(elapsed / beatDuration));
    if (index !== next) {
      index = next;
      const shot = visionShots[index];
      image.src = `studio/media/${shot.image}.webp`;
      get('vision-shot-title').textContent = shot.title;
      get('vision-shot-caption').textContent = shot.caption;
      get('vision-shot-detail').textContent = shot.detail;
      buttons.forEach((button, i) => { button.setAttribute('aria-pressed', String(i === index)); });
      animation?.cancel();
      animation = undefined;
      if (!reducedMotion.matches) {
        animation = image.animate(
          [{ opacity: .62, transform:'scale(1.01)' }, { opacity:1, offset:.15 }, { opacity:1, transform:'scale(1.075)' }],
          { duration: beatDuration, fill: 'both', easing:'ease-out' }
        );
        animation.pause();
      }
    }
    if (animation) animation.currentTime = elapsed - index * beatDuration;
    stage.style.setProperty('--vision-progress', String(elapsed / duration));
  }, () => updateControl('Replay sequence'));

  function updateControl(label) {
    controls.textContent = label;
    controls.setAttribute('aria-pressed', String(clock.playing));
  }
  function play() {
    hasPlayed = true;
    clock.play();
    updateControl('Pause sequence');
  }
  function pause() {
    clock.pause();
    updateControl('Play sequence');
  }
  controls.addEventListener('click', () => {
    if (clock.playing) pause();
    else play();
  });
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    hasPlayed = true;
    pause();
    clock.seek(i * beatDuration + 650);
  }));
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && clock.playing) pause();
    else if (entry.intersectionRatio >= .35 && !hasPlayed && !reducedMotion.matches) play();
  }, { threshold: [0, .35] }).observe(stage);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && clock.playing) pause();
  });
  clock.seek(0);
}

export function mountPitchMotion(reducedMotion) {
  mountOpening(reducedMotion);
  mountVision(reducedMotion);
}
