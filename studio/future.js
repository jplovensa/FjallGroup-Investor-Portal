const root = 'https://jplovensa.github.io/';
const concepts = {
  forest: {
    name: 'Forest Sanctuary',
    type: 'Hospitality · Design concept',
    description: 'Explore five pavilions and the central courtyard that connects them.',
    case: 'How a hospitality operator can repeat a pavilion format and adapt the layout to a new site.',
    path: 'forest-sanctuary/',
  },
  solara: {
    name: 'Solara Tide',
    type: 'Villa collection · Design concept',
    description: 'Explore one-bedroom, two-bedroom and family-estate layouts in a coastal setting.',
    case: 'How a developer could offer several villa sizes from one collection and serve different buyers within a single development.',
    path: 'solara-tide/',
  },
  shelter: {
    name: 'Shelter of Sky',
    type: 'Signature residence · Design concept',
    description: 'Move from the open living areas into the more sheltered parts of the home.',
    case: 'How a defined shell can leave room for architectural choices about circulation, shade and indoor–outdoor living.',
    path: 'shelter-of-sky/',
  },
  veil: {
    name: 'Veil of Light',
    type: 'Signature residence · Design concept',
    description: 'Walk the villa and see how openings, glazing and interior spaces relate.',
    case: 'Why the wall, roof and glazing interfaces are agreed before fabrication, when changes can still be planned into the package.',
    path: 'veil-of-light/',
  },
};

const get = id => document.getElementById(id);

export function mountFuture({ beforeWalk }) {
  const buttons = [...document.querySelectorAll('[data-future]')];
  const dialog = get('future-dialog');
  const frame = get('future-frame');
  const launch = get('future-enter');
  const poster = get('future-image');
  const external = get('future-external');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = concepts.forest;
  let transition;

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const id = button.dataset.future;
      active = concepts[id];
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      poster.src = button.querySelector('img').src;
      get('future-title').textContent = active.name;
      get('future-type').textContent = active.type;
      get('future-description').textContent = active.description;
      get('future-case').textContent = active.case;
      transition?.cancel();
      if (!motion.matches) {
        transition = poster.animate([{ opacity: .45 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' });
      }
    });
  }

  launch.addEventListener('click', () => {
    beforeWalk();
    const url = new URL(active.path, root);
    get('future-dialog-title').textContent = active.name;
    external.href = url.href;
    const viewer = document.createElement('iframe');
    viewer.title = `${active.name} interactive walkthrough`;
    viewer.src = url.href;
    viewer.allow = 'fullscreen';
    frame.replaceChildren(viewer);
    dialog.showModal();
  });

  dialog.addEventListener('close', () => {
    frame.replaceChildren();
    launch.focus({ preventScroll: true });
  });
}
