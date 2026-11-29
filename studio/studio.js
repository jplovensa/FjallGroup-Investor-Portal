import { cashSchedule, scenarios, reserve, shell } from './model.js';

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const media = name => `studio/media/${name}.webp`;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const m = value => `${value < 0 ? '−' : ''}Rp${Math.abs(value).toLocaleString('en-GB')}M`;
const b = value => `Rp${value.toFixed(2)}B`;

function pressed(node, active) {
  node.setAttribute('aria-pressed', String(active));
}

function choices(container, items, onSelect) {
  const buttons = items.map(({ label, id }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.dataset.id = id;
    button.addEventListener('click', () => onSelect(id));
    container.append(button);
    return button;
  });
  return active => buttons.forEach(button => pressed(button, button.dataset.id === active));
}

function ledger(element, entries) {
  element.replaceChildren(...entries.map(([label, value]) => {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const amount = document.createElement('dd');
    term.textContent = label;
    amount.textContent = value;
    row.append(term, amount);
    return row;
  }));
}

function focusSection(element) {
  element.setAttribute('tabindex', '-1');
  element.focus({ preventScroll: true });
  element.scrollIntoView({ behavior: motion.matches ? 'instant' : 'smooth', block: 'start' });
}

// Layer selection also works on a touch screen and from the keyboard.
const layers = [
  { id: 'roof', label: 'Roof', title: 'RoR roofing', img: 'ror', copy: 'The roof build-up is coordinated with the deck, edges and drainage. Roof material and fixing details are confirmed for each project.' },
  { id: 'frame', label: 'Frame', title: 'BEMMELS profiles', img: 'bemmels', copy: 'Braided basalt composite profiles can be used at selected structural interfaces, subject to project engineering and approved connections.' },
  { id: 'walls', label: 'Walls', title: 'GX-100 wall systems', img: 'gx100', copy: 'An EPS-core composite panel with specified facings and finishes. Openings, cladding, junctions and interfaces are coordinated before manufacture.' },
  { id: 'base', label: 'Shell scope', title: 'A coordinated building shell', img: 'housing', copy: 'The agreement defines inclusions for the structure and envelope and, where specified, installation. Foundations, site works and finishes follow the contracted scope.' },
];

const assembly = $('#assembly');
const ctx = assembly.getContext('2d');
let layerId = 'walls';
let exploded = true;
let expansion = 1;
let animation;

const layerSet = choices($('#layers'), layers, setLayer);

function setLayer(id) {
  layerId = id;
  layerSet(id);
  const layer = layers.find(entry => entry.id === id);
  $('#layer-detail').innerHTML = `<img src="${media(layer.img)}" alt="" loading="lazy"><h3>${layer.title}</h3><p>${layer.copy}</p>`;
  drawAssembly(expansion);
}

function drawAssembly(amount) {
  if (!ctx) return;
  ctx.clearRect(0, 0, assembly.width, assembly.height);
  const origin = { x: 345, y: 388 };
  const project = ([x, y, z]) => [origin.x + 45 * x - 45 * y, origin.y + 17 * x + 17 * y - z];
  const poly = (vertices, fill, stroke = '#6b8d7b', width = 1.5) => {
    ctx.beginPath();
    vertices.map(project).forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    if (vertices.length > 2) ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const accent = '#b2ebcc';
  const neutral = '#7b9c88';
  const zBase = 9;
  const zWall = 20 + amount * 38;
  const zFrame = 20 + amount * 103;
  const zRoof = 126 + amount * 125;
  const high = 104;
  poly([[-1, -.7, -8], [8, -.7, -8], [8, 4.5, -8], [-1, 4.5, -8]], '#11251f', '#46695a');
  for (let x = -1; x <= 8; x++) poly([[x, -.7, -8], [x, 4.5, -8]], null, '#2b5245', 1);
  for (let y = 0; y < 5; y++) poly([[-1, y, -8], [8, y, -8]], null, '#2b5245', 1);

  const edge = id => layerId === id ? accent : neutral;
  const highlight = id => layerId === id ? 2.7 : 1.25;
  const xMax = 7;
  const yMax = 3.7;
  poly([[0, 0, zBase], [xMax, 0, zBase], [xMax, yMax, zBase], [0, yMax, zBase]], '#6b8173', edge('base'), highlight('base'));
  poly([[0, yMax, zBase], [xMax, yMax, zBase], [xMax, yMax, 0], [0, yMax, 0]], '#3b5547', edge('base'));
  poly([[xMax, 0, zBase], [xMax, yMax, zBase], [xMax, yMax, 0], [xMax, 0, 0]], '#547062', edge('base'));

  for (const y of [0, yMax]) {
    for (const x of [0, 2.3, 4.6, xMax]) {
      poly([[x, y, zFrame], [x, y, zFrame + high]], null, edge('frame'), layerId === 'frame' ? 4 : 2);
    }
    poly([[0, y, zFrame + high], [xMax, y, zFrame + high]], null, edge('frame'), highlight('frame') + 1);
  }
  for (const x of [0, 2.3, 4.6, xMax]) {
    poly([[x, 0, zFrame + high], [x, yMax, zFrame + high]], null, edge('frame'), highlight('frame'));
  }

  for (let i = 0; i < 6; i++) {
    const x = i * xMax / 6;
    const x2 = (i + 1) * xMax / 6;
    if (i === 3 || i === 4) {
      poly([[x, yMax, zWall], [x2, yMax, zWall], [x2, yMax, zWall + high * .8], [x, yMax, zWall + high * .8]], '#305f55', edge('walls'), highlight('walls'));
      poly([[x, yMax, zWall + high * .8], [x2, yMax, zWall + high * .8], [x2, yMax, zWall + high], [x, yMax, zWall + high]], '#c7cfad', edge('walls'));
    } else {
      poly([[x, yMax, zWall], [x2, yMax, zWall], [x2, yMax, zWall + high], [x, yMax, zWall + high]], '#a9b79c', edge('walls'), highlight('walls'));
    }
  }
  for (let i = 0; i < 3; i++) {
    const y = i * yMax / 3;
    const y2 = (i + 1) * yMax / 3;
    poly([[xMax, y, zWall], [xMax, y2, zWall], [xMax, y2, zWall + high], [xMax, y, zWall + high]], i === 1 ? '#376a5e' : '#879f86', edge('walls'), highlight('walls'));
  }
  const ridge = yMax / 2;
  const lift = 28;
  poly([[-.2, -.2, zRoof], [7.2, -.2, zRoof], [7.2, ridge, zRoof + lift], [-.2, ridge, zRoof + lift]], '#679180', edge('roof'), highlight('roof'));
  poly([[-.2, ridge, zRoof + lift], [7.2, ridge, zRoof + lift], [7.2, yMax + .2, zRoof], [-.2, yMax + .2, zRoof]], '#9cc7a8', edge('roof'), highlight('roof'));
  for (let x = .25; x < xMax; x += .55) {
    poly([[x, ridge, zRoof + lift], [x, yMax + .18, zRoof]], null, '#6b9e83', 1);
  }
}

function expand() {
  exploded = !exploded;
  pressed($('#explode'), exploded);
  $('#explode').textContent = exploded ? 'Exploded view' : 'Assembled view';
  cancelAnimationFrame(animation);
  const start = performance.now();
  const from = expansion;
  const target = exploded ? 1 : 0;
  function frame(now) {
    const t = motion.matches ? 1 : Math.min(1, (now - start) / 420);
    expansion = from + (target - from) * (1 - (1 - t) ** 3);
    drawAssembly(expansion);
    if (t < 1) animation = requestAnimationFrame(frame);
  }
  animation = requestAnimationFrame(frame);
}
$('#explode').addEventListener('click', expand);
setLayer('walls');

const projects = [
  { title: 'Nuanu Creative City', place: 'Bali', img: 'nuanu', status: 'Project portfolio', scope: 'GX-100 panels and BEMMELS reinforcement formed part of the system behind the dome and cave-club programme.', link: 'Wall and frame systems' },
  { title: 'Ulaman Eco Resort', place: 'Bali', img: 'ulaman', status: 'Project portfolio', scope: 'Insulated building systems and envelope interfaces were integrated into Inspiral’s bamboo architecture.', link: 'Envelope interfaces' },
  { title: 'Garuda Spark Innovation Hub', place: 'Malang', img: 'garuda', status: 'Project portfolio', scope: 'Fjäll’s EPS / GX-100 partitions and interior works supported the retrofit at Malang Creative Center.', link: 'Interior retrofit' },
  { title: 'Wavegarden', place: 'Bali', status: 'Ongoing scope', scope: 'Fjäll’s documented scope is roof and railing works. Contract and billing documents are available on request for diligence.', link: 'Roof and railing' },
];
const projectDialog = $('#project-dialog');
let lastProject;
projects.forEach(project => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `project-card${project.img ? '' : ' no-photo'}`;
  button.setAttribute('aria-haspopup', 'dialog');
  button.innerHTML = `${project.img ? `<img src="${media(project.img)}" alt="" loading="lazy">` : ''}<span class="card-text"><small>${project.place} · ${project.status}</small><strong>${project.title}</strong><span class="card-link">View scope</span></span>`;
  button.addEventListener('click', () => {
    lastProject = button;
    $('#project-detail').innerHTML = `${project.img ? `<img src="${media(project.img)}" alt="${project.title}">` : ''}<p class="eyebrow">${project.place} · ${project.status}</p><h2 id="dialog-title">${project.title}</h2><p>${project.scope}</p><p class="fine">${project.link}</p>`;
    projectDialog.setAttribute('aria-labelledby', 'dialog-title');
    projectDialog.showModal();
  });
  $('#projects').append(button);
});
projectDialog.addEventListener('close', () => lastProject?.focus());

let late = false;
let selection = 'fabrication';
const cashCanvas = $('#cash-chart');
const cashCtx = cashCanvas.getContext('2d');

function plotCash(steps) {
  if (!cashCtx) return;
  const mobile = matchMedia('(max-width: 540px)').matches;
  const W = cashCanvas.width = mobile ? 540 : 830;
  const H = cashCanvas.height = mobile ? 370 : 350;
  const c = cashCtx;
  const inset = mobile ? 52 : 61;
  const dx = (W - 2 * inset) / (steps.length - 1);
  const yy = value => 42 + (100 - value) * (H - 93) / 200;
  c.clearRect(0, 0, W, H);
  c.font = `600 ${mobile ? 20 : 19}px system-ui`;
  for (const level of [100, 50, 0, -50, -100]) {
    c.beginPath();
    c.strokeStyle = level === 0 ? '#6b8273' : '#c3d0c4';
    c.lineWidth = level === 0 ? 1.9 : 1;
    c.moveTo(inset - 9, yy(level));
    c.lineTo(W - inset + 9, yy(level));
    c.stroke();
    if (level === 0) {
      c.fillStyle = '#425b4d'; c.textAlign = 'right'; c.fillText('0', inset - 16, yy(level) + 6);
    }
  }
  c.beginPath();
  steps.forEach((step, i) => {
    const x = inset + dx * i;
    if (!i) {
      c.moveTo(x, yy(step.balance));
    } else {
      c.lineTo(x, yy(steps[i - 1].balance));
      c.lineTo(x, yy(step.balance));
    }
  });
  c.strokeStyle = '#216750';
  c.lineWidth = 4.5;
  c.stroke();
  steps.forEach((step, i) => {
    const x = inset + dx * i;
    const y = yy(step.balance);
    const active = step.id === selection;
    c.beginPath(); c.arc(x, y, active ? 10 : 6, 0, 2 * Math.PI);
    c.fillStyle = step.balance < 0 ? '#a94e32' : '#216750';
    c.fill();
    if (active) {
      c.lineWidth = 2; c.strokeStyle = '#f6f8ef'; c.stroke();
    }
    c.textAlign = 'center';
    if (active || !mobile) c.fillText(m(step.balance), x, y - 15);
    c.fillStyle = '#43574d';
    c.font = `600 ${mobile ? 16 : 17}px system-ui`;
    c.fillText(step.label, x, H - 15);
    c.font = `600 ${mobile ? 20 : 19}px system-ui`;
  });
}

function updateCash(steps, id) {
  selection = id;
  $$('button', $('#milestones')).forEach(button => pressed(button, button.dataset.id === id));
  const step = steps.find(item => item.id === id);
  const gap = Math.min(0, ...steps.map(item => item.balance));
  $('#milestone-name').textContent = step.name;
  ledger($('#milestone-detail'), [
    ['Customer cash in', m(step.received)], ['Supplier cash out', m(step.paid)],
    ['Running balance', m(step.balance)], ['Peak cash tied up', m(-gap)], ['Gross profit at handover', m(shell.price - shell.cost)],
  ]);
  $('#cash-note').textContent = late
    ? 'The second receipt arrives after handover. Cash stays negative for longer, while gross profit stays the same.'
    : 'In the base case, cash turns positive after the production payment in month +2.';
  plotCash(steps);
}

function resetCash() {
  const steps = cashSchedule(late);
  if (!steps.some(step => step.id === selection)) selection = 'handover';
  $('#milestones').replaceChildren();
  choices($('#milestones'), steps, id => updateCash(steps, id));
  updateCash(steps, selection);
}
$('#late').addEventListener('click', () => {
  late = !late;
  pressed($('#late'), late);
  selection = late ? 'handover' : 'production';
  resetCash();
});
matchMedia('(max-width: 540px)').addEventListener('change', () => plotCash(cashSchedule(late)));
resetCash();

const markets = [
  { id: 'indonesia', label: 'Indonesia', value: 'Rp31B', heading: 'Indonesian project opportunities', copy: 'Wavegarden is ongoing. The remaining opportunities require project awards, confirmed scope and payment dates.', items: [['Wavegarden · Bali', 'Rp5B'], ['Karangasem · Bali', 'Rp10B'], ['Candidasa · Bali', 'Rp6B'], ['Sapo · Lombok', 'Rp10B']] },
  { id: 'australia', label: 'Australia', value: 'Rp10B+', heading: 'Australian export prospects', copy: 'Multiple potential projects. Progress depends on purchase orders, available fabrication slots and confirmed payment rights.', items: [['Multiple project prospects', 'Rp10B+']] },
  { id: 'india', label: 'India', value: 'Rp30B+', heading: 'Indian Drop Pod prospects', copy: 'A repeatable export opportunity. Batch sizes, deposits, purchase orders and delivery capacity remain subject to confirmation.', items: [['Drop Pods', 'Rp30B+']] },
];
const marketSelected = choices($('#markets'), markets.map(({id, label, value}) => ({id, label: `${label} · ${value}`})), selectMarket);
function selectMarket(id) {
  marketSelected(id);
  const market = markets.find(item => item.id === id);
  $('#market-detail').innerHTML = `<p class="eyebrow">Management estimate</p><h3>${market.heading}</h3><p>${market.copy}</p><ul>${market.items.map(([name, value]) => `<li><span>${name}</span><strong>${value}</strong></li>`).join('')}</ul>`;
}
selectMarket('indonesia');

const scenarioSelected = choices($('#scenario-controls'), scenarios, selectScenario);
function selectScenario(id) {
  scenarioSelected(id);
  const result = scenarios.find(item => item.id === id);
  ledger($('#scenario-detail'), [
    ['Package handovers', String(result.handovers)], ['Programme revenue', b(result.revenue)],
    ['Programme EBITDA', b(result.ebitda)], ['Lowest month-end cash', b(result.cash)],
    [result.cash < reserve ? 'Cash below reserve' : 'Cash above reserve', b(Math.abs(result.cash - reserve))],
  ]);
  $('#scenario-note').textContent = result.note;
}
for (const result of scenarios) {
  const row = document.createElement('div');
  row.className = 'scenario-bar';
  row.innerHTML = `<span>${result.label}</span><div class="bar-track" aria-hidden="true"><div class="bar-fill${result.cash < reserve ? ' stress' : ''}" style="width:${result.cash / 3.75 * 100}%"></div><div class="bar-threshold"></div></div><strong>${b(result.cash)}</strong>`;
  $('#scenario-bars').append(row);
}
selectScenario('base');

const chapters = [
  ['briefing', 'Investment case'], ['systems', 'Building systems'], ['portfolio', 'Project evidence'],
  ['economics', 'Unit economics'], ['pipeline', 'Opportunity pipeline'], ['scenarios', 'Scenarios'],
  ['execution', 'Operating plan'], ['data-room', 'Data room'],
];
const guide = $('#guide');
let guideIndex = 0;
let guideTrigger;
function showChapter(index) {
  guideIndex = Math.min(chapters.length - 1, Math.max(0, index));
  const [id, title] = chapters[guideIndex];
  $('#guide-status').textContent = `${guideIndex + 1}/${chapters.length} · ${title}`;
  $('#guide-prev').disabled = guideIndex === 0;
  $('#guide-next').textContent = guideIndex === chapters.length - 1 ? 'Finish' : 'Next';
  focusSection(document.getElementById(id));
}
function closeGuide() {
  guide.hidden = true;
  guideTrigger?.focus({ preventScroll: true });
}
$$('[data-guide]').forEach(button => button.addEventListener('click', () => {
  guideTrigger = button;
  guide.hidden = false;
  showChapter(0);
}));
$('#guide-prev').addEventListener('click', () => showChapter(guideIndex - 1));
$('#guide-next').addEventListener('click', () => guideIndex === chapters.length - 1 ? closeGuide() : showChapter(guideIndex + 1));
$('#guide-close').addEventListener('click', closeGuide);
document.addEventListener('keydown', event => {
  if (guide.hidden || projectDialog.open || event.target.closest?.('button, select, a, input, textarea')) return;
  if (event.key === 'Escape') closeGuide();
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    showChapter(guideIndex + (event.key === 'ArrowRight' ? 1 : -1));
  }
});
const menu = $('.menu');
const nav = $('#main-nav');
menu.addEventListener('click', () => {
  const open = nav.classList.toggle('is-open');
  menu.setAttribute('aria-expanded', String(open));
});
$$('a', nav).forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('is-open');
  menu.setAttribute('aria-expanded', 'false');
}));
$('#access-form').addEventListener('submit', event => {
  event.preventDefault();
  const subject = 'Fjäll Investor Studio — material request';
  const body = `Hello Josephine,\n\nI would like to request access to: ${$('#document').value}.\n\nThank you.`;
  location.href = `mailto:jlovensa@fjallgroup.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});
