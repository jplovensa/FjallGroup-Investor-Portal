import { createShell } from './shell.js?v=screening-room';
import { cashSchedule, shell } from '../studio/model.js';

const byId = id => document.getElementById(id);
const media = '../studio/media/';
const layers = {
  walls: {
    title: 'The insulated wall panel',
    image: 'gx100-detail.webp',
    alt: 'Illustration of an insulated panel section showing its exposed core',
    caption: 'GX-100 · Material illustration',
    description: 'The GX-100 composite panel uses an EPS core. Agreeing openings and connections before fabrication helps the installers follow a defined sequence on site.',
  },
  frame: {
    title: 'The structural frame',
    image: 'bemmels.webp',
    alt: 'Fjäll material study showing reinforcement components',
    caption: 'BEMMELS · Material illustration',
    description: 'The frame and connections carry the loads defined for the project. Fjäll’s BEMMELS reinforcement is an option where specified by the engineering team.',
  },
  roof: {
    title: 'The roof assembly',
    image: 'ror.webp',
    alt: 'Illustration of a stepped section through a roof assembly',
    caption: 'Roof build-up · Material illustration',
    description: 'The roof completes the enclosure. Finishes and details such as eaves and drainage depend on the project scope.',
  },
  base: {
    title: 'The site interface',
    image: 'assembly-poster.webp',
    alt: 'Illustrative Fjäll shell resting on its base',
    caption: 'Base and shell · Design illustration',
    description: 'The base is where the prefabricated shell meets the site. Ground conditions, levels and connection details are resolved for each project.',
  },
};

const shellView = createShell(byId('shell-canvas'));
const opener = byId('view-toggle');
const reset = byId('view-reset');
const poster = byId('viewer-poster');
const viewerStatus = byId('viewer-status');
const layerButtons = [...document.querySelectorAll('[data-layer]')];
let activeLayer = 'walls';
let shellOpen = false;
let separated = false;

function showShellState() {
  shellView.shell({ exploded: separated, layer: activeLayer });
  opener.textContent = separated ? 'Reassemble shell' : 'Separate layers';
  viewerStatus.textContent = 'Drag to rotate or use the arrow keys.';
}

opener.addEventListener('click', () => {
  if (shellOpen) {
    separated = !separated;
    showShellState();
    return;
  }
  try {
    shellView.open();
    shellOpen = true;
    reset.hidden = false;
    poster.hidden = true;
    showShellState();
  } catch (error) {
    console.warn('The shell viewer could not start.', error);
    opener.textContent = 'Retry 3D';
    viewerStatus.textContent = 'The 3D model could not load. The layer studies and assembly film are available alongside it.';

  }
});

reset.addEventListener('click', () => {
  separated = false;
  shellView.reset();
  showShellState();
});

layerButtons.forEach(button => button.addEventListener('click', () => {
  activeLayer = button.dataset.layer;
  for (const candidate of layerButtons) candidate.setAttribute('aria-pressed', String(candidate === button));
  const layer = layers[activeLayer];
  const photo = byId('layer-photo');
  photo.src = new URL(media + layer.image, import.meta.url);
  photo.alt = layer.alt;
  byId('layer-caption').textContent = layer.caption;
  byId('layer-title').textContent = layer.title;
  byId('layer-description').textContent = layer.description;
  if (shellOpen) {
    separated = true;
    showShellState();
  }
}));

const film = byId('film');
const video = byId('film-video');
document.querySelectorAll('[data-film]').forEach(button => button.addEventListener('click', () => {
  film.showModal();
  video.play().catch(() => {});
}));
film.addEventListener('close', () => video.pause());

const nav = [...document.querySelectorAll('.masthead nav a')];
let scrollFrame;
function setChapter() {
  const threshold = Math.min(innerHeight * .34, 200);
  const current = nav.findLast(link => byId(link.hash.slice(1)).getBoundingClientRect().top <= threshold) || nav[0];
  for (const link of nav) {
    if (link === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  scrollFrame = undefined;
}
addEventListener('scroll', () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(setChapter); }, { passive: true });
setChapter();

function projectEvents(late = false) {
  const schedule = cashSchedule(late);
  return schedule.flatMap((step, month) => {
    if (step.id !== 'handover') return [{ ...step, month }];
    // Assume installation is paid just before the customer signs off and pays.
    return [
      { label:'Install', name:'Installation before sign-off', balance:step.balance-step.received,
        received:0, paid:step.paid, month:month-.35 },
      { ...step, name:'Handover receipt · month +3', paid:0, month },
    ];
  });
}
const baseline = projectEvents();
const delayed = projectEvents(true);
const format = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const amount = value => `${value < 0 ? '−' : ''}Rp${format.format(Math.abs(value))}M`;
const gap = schedule => -Math.min(0, ...schedule.map(step => step.balance));
const profit = shell.price - shell.cost;
byId('project-area').textContent = `${shell.area} m²`;
byId('contract-price').textContent = amount(shell.price);
byId('contract-cost').textContent = amount(shell.cost);
byId('contract-profit').firstChild.textContent = amount(profit) + ' ';
byId('contract-profit').querySelector('small').textContent = `${format.format(profit / shell.price * 100)}%`;

const stepButtons = byId('cash-steps');
const svgNS = 'http://www.w3.org/2000/svg';
let late = false;
let activeStep = 0;

const dx = index => 56 + 131 * index;
const dy = balance => 106 - balance * .704;
const graph = schedule => schedule.map((step, index) =>
  `${index ? 'L' : 'M'} ${dx(step.month)} ${dy(step.balance)}`
).join(' ');

function updateEvent(schedule) {
  const step = schedule[activeStep];
  stepButtons.querySelectorAll('button').forEach((button, index) => button.setAttribute('aria-pressed', String(index === activeStep)));
  byId('chart-points').querySelectorAll('circle').forEach((dot, index) => dot.classList.toggle('current', index === activeStep));
  const heading = document.createElement('h3');
  heading.textContent = step.name;
  const values = document.createElement('dl');
  const pairs = [
    ['Customer receipts', amount(step.received)],
    ['Direct spending', amount(step.paid)],
    ['Cash balance', amount(step.balance)],
  ];
  for (const [label, value] of pairs) {
    const item = document.createElement('div');
    const name = document.createElement('dt');
    const figure = document.createElement('dd');
    name.textContent = label;
    figure.textContent = value;
    item.append(name, figure);
    values.append(item);
  }
  byId('cash-event').replaceChildren(heading, values);
}

function renderCash() {
  const schedule = late ? delayed : baseline;
  const compare = byId('chart-compare');
  compare.setAttribute('d', graph(baseline));
  compare.toggleAttribute('hidden', !late);
  byId('compare-key').hidden = !late;
  byId('chart-line').setAttribute('d', graph(schedule));
  byId('chart-desc').textContent = schedule.map(step => `${step.label}: ${amount(step.balance)}`).join('. ');
  const gapDisplay = byId('cash-gap');
  gapDisplay.firstChild.textContent = amount(gap(schedule)) + ' ';
  byId('cash-insight').textContent = late
    ? `Installation is paid before the handover receipt. With the production payment late, the order needs ${amount(gap(delayed) - gap(baseline))} more cash at its lowest point. Gross profit stays at ${amount(profit)} before financing costs.`
    : `The cash balance is lowest during fabrication. The production milestone brings it back above zero in month two.`;
  const dots = schedule.map(step => {
    const dot = document.createElementNS(svgNS, 'circle');
    dot.setAttribute('cx', dx(step.month));
    dot.setAttribute('cy', dy(step.balance));
    dot.setAttribute('r', 5);
    dot.classList.add('chart-point');
    return dot;
  });
  byId('chart-points').replaceChildren(...dots);
  stepButtons.replaceChildren(...schedule.map((step, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = step.label === 'Handover' ? 'Handover · M3' : step.label;
    button.addEventListener('click', () => {
      activeStep = index;
      updateEvent(schedule);
    });
    return button;
  }));
  updateEvent(schedule);
}

const timing = [...document.querySelectorAll('[data-delay]')];
timing.forEach(button => button.addEventListener('click', () => {
  const next = button.dataset.delay === '2';
  if (next === late) return;
  late = next;
  for (const candidate of timing) candidate.setAttribute('aria-pressed', String(candidate === button));
  const schedule = late ? delayed : baseline;
  activeStep = schedule.findIndex(step => step.balance === -gap(schedule));
  renderCash();
}));
renderCash();
