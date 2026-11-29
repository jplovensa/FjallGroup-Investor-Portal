import { createArchitecture, nativeModels } from './architecture.js?v=spatial-1';

const concepts = {
  assembly: {
    name: 'The Fjäll shell', type: 'Building system · Illustrative assembly', image: 'assembly-poster',
    description: 'Orbit the shell, then separate the roof, wall panels, frame and base.',
    case: 'A defined assembly lets the project team reuse the component schedule and installation sequence on the next site.',
  },
  forest: {
    name: 'Forest Sanctuary', type: 'Hospitality · Design concept', image: 'future-forest',
    description: 'Explore five pavilions and the central courtyard that connects them.',
    case: 'A hospitality operator can repeat a pavilion format and adapt the layout to a new site.',
  },
  solara: {
    name: 'Solara Tide', type: 'Two-bedroom villa · Design concept', image: 'future-solara',
    description: 'Start above the coast, then move inside the glazed two-bedroom villa.',
    case: 'A developer can serve different buyers by offering several villa sizes from one collection.',
  },
  shelter: {
    name: 'Shelter of Sky', type: 'Signature residence · Design concept', image: 'future-shelter',
    description: 'Move between the garden terrace, living space and west pavilion.',
    case: 'The shell leaves room for choices about circulation, shade and indoor–outdoor living.',
  },
  veil: {
    name: 'Veil of Light', type: 'Signature residence · Design concept', image: 'future-veil',
    description: 'Explore how openings, glazing and the social spaces relate.',
    case: 'Coordinating walls, roofing and glass early lets the design team agree interfaces before fabrication.',
  },
};
const get = id => document.getElementById(id);

export function mountFuture({ beforeWalk }) {
  const stage = get('future-stage');
  const canvas = get('future-canvas');
  const poster = get('future-image');
  const launch = get('future-enter');
  const tray = get('native-controls');
  const views = get('native-views');
  const status = get('native-status');
  const walk = get('native-walk');
  const explode = get('native-explode');
  const steps = get('native-steps');
  const buttons = [...document.querySelectorAll('[data-future]')];
  const renderer = createArchitecture(canvas, stage, { studio: true });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 'forest';
  let showing = false;
  let pending = false;
  let walking = false;
  let separated = false;
  let transition;

  function choose(id) {
    active = id;
    const concept = concepts[id];
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.future === id)));
    poster.src = `studio/media/${concept.image}.webp`;
    get('future-title').textContent = concept.name;
    get('future-type').textContent = concept.type;
    get('future-description').textContent = concept.description;
    get('future-case').textContent = concept.case;
    canvas.setAttribute('aria-label', `${concept.name} interactive 3D view`);
    status.textContent = '';
    transition?.cancel();
    if (!reduced.matches && !showing) transition = poster.animate(
      [{opacity:.45}, {opacity:1}], {duration:240, easing:'ease-out'}
    );
  }

  function setWalk(enabled) {
    walking = enabled;
    renderer.walk(enabled);
    steps.hidden = !enabled;
    walk.setAttribute('aria-pressed', String(enabled));
    walk.textContent = enabled ? 'Orbit' : 'Walk';
    if (showing) status.textContent = enabled ? 'Drag to look. Use WASD or the arrow controls to move.' : 'Drag to orbit. Pinch to zoom.';
  }

  function setExplode(enabled) {
    separated = enabled;
    renderer.shell({ exploded: enabled, layer: 'walls' });
    explode.setAttribute('aria-pressed', String(enabled));
    explode.textContent = enabled ? 'Assemble' : 'Separate layers';
  }

  function closeView() {
    showing = false;
    setWalk(false);
    renderer.pause();
    poster.hidden = false;
    tray.hidden = true;
    launch.hidden = false;
    views.hidden = true;
    stage.classList.remove('is-live');
    status.textContent = '';
  }

  function cameraButtons() {
    const items = nativeModels[active]?.stops ?? [];
    views.replaceChildren(...items.map(({ id, label }) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => renderer.camera(id, reduced.matches ? 0 : 650));
      return button;
    }));
    views.hidden = !items.length;
  }

  async function enter() {
    if (pending) return;
    pending = true;
    beforeWalk();
    setWalk(false);
    setExplode(false);
    closeView();
    status.textContent = 'Loading the model…';
    launch.disabled = true;
    launch.textContent = 'Loading 3D…';
    buttons.forEach(button => { button.disabled = true; });
    try {
      await renderer.open(active);
      showing = true;
      stage.classList.add('is-live');
      poster.hidden = true;
      tray.hidden = false;
      launch.hidden = true;
      explode.hidden = active !== 'assembly';
      walk.hidden = active === 'assembly';
      cameraButtons();
      status.textContent = 'Drag to orbit. Pinch to zoom.';
      get('native-reset').focus({ preventScroll:true });
    } catch (error) {
      console.warn('Fjäll 3D viewer could not start.', error);
      closeView();
      status.textContent = '3D could not load. You can retry or watch the assembly film in The Promised Land.';
    } finally {
      pending = false;
      launch.disabled = false;
      launch.textContent = 'Enter 3D';
      buttons.forEach(button => { button.disabled = false; });
    }
  }

  buttons.forEach(button => button.addEventListener('click', () => {
    const wasShowing = showing;
    choose(button.dataset.future);
    if (wasShowing) void enter();
  }));
  document.querySelectorAll('[data-open-model]').forEach(button => button.addEventListener('click', () => {
    if (pending) return;
    choose(button.dataset.openModel);
    stage.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block:'start' });
    void enter();
  }));
  launch.addEventListener('click', enter);
  get('native-close').addEventListener('click', () => { closeView(); launch.focus({preventScroll:true}); });
  get('native-reset').addEventListener('click', () => { setWalk(false); setExplode(false); renderer.reset(); });
  walk.addEventListener('click', () => { setWalk(!walking); if (walking) canvas.focus({preventScroll:true}); });
  explode.addEventListener('click', () => setExplode(!separated));
  steps.querySelectorAll('button').forEach(button => button.addEventListener('click', () => renderer.step(button.dataset.step)));
}
