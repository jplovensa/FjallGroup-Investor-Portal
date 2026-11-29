import { mountFuture } from './future.js?v=future-1';
import { mountInvestment } from './investment.js?v=investment-1';
import { scenarios, reserve, shell } from './model.js';
import { mountEditorial } from './editorial.js?v=team-logos-1';
import { createArchitecture, cameraStops, forestPoster } from './architecture.js?v=briefing-3';

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const media = name => `studio/media/${name}.webp?v=briefing-3`;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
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

const materials = [
  {
    id: 'gx100', label: 'GX-100 walls', type: 'Wall system', name: 'GX-100',
    image: 'gx100-detail', alt: 'Full-frame GX-100 wall sample showing the white bead core and thin mineral faces',
    caption: 'Illustrative GX-100 sample',
    copy: 'A composite wall panel built around an expanded polystyrene core. The core is faced on both sides, and the finish is selected for the project.',
    facts: [['Face', 'Specified finish and Kalci board'], ['Reinforcement and bond', 'Fibreglass mesh and PU adhesive'], ['Core', 'Expanded polystyrene (EPS)']],
  },
  {
    id: 'bemmels', label: 'BEMMELS profiles', type: 'Structural profiles', name: 'BEMMELS',
    image: 'bemmels', alt: 'Full-frame open braided basalt profile on a limestone surface',
    caption: 'Illustrative BEMMELS profile sample',
    copy: 'Braided basalt composite profiles for selected structural interfaces. The engineer determines the loads, connections and role of each profile.',
    facts: [['Material', 'Braided basalt composite'], ['Used at', 'Selected structural interfaces'], ['Example', 'Nuanu Creative City']],
  },
  {
    id: 'ror', label: 'RoR roofing', type: 'Roofing system', name: 'RoR',
    image: 'ror', alt: 'Full-frame roofing sample with overlapping charcoal shingles',
    caption: 'Illustrative RoR shingle sample',
    copy: 'A roof system that can use a reinforced rubber membrane or overlapping shingles, depending on the project. The assembly is specified with its drainage and edges.',
    facts: [['Surface', 'Membrane or overlapping shingles'], ['Coordinated with', 'Substrate, edges and drainage'], ['Final build-up', 'Agreed project specification']],
  },
];
const atlasSelect = choices($('#atlas-tabs'), materials, showMaterial);
function showMaterial(id) {
  const item = materials.find(material => material.id === id);
  atlasSelect(id);
  const image = $('#atlas-photo');
  image.alt = item.alt;
  image.src = media(item.image);
  $('#atlas-caption').textContent = item.caption;
  $('#atlas-type').textContent = item.type;
  $('#atlas-title').textContent = item.name;
  $('#atlas-copy').textContent = item.copy;
  ledger($('#atlas-facts'), item.facts);
}
showMaterial('gx100');

const layers = [
  { id: 'roof', label: 'Roof', title: 'RoR roofing', img: 'ror', copy: 'Roof systems are coordinated with the deck, edges and drainage. Fixings and the final build-up are set for the project.' },
  { id: 'frame', label: 'Frame', title: 'BEMMELS profiles', img: 'bemmels', copy: 'Braided basalt composite profiles can be used at selected interfaces. The illustrative frame shows the location of a supporting system.' },
  { id: 'walls', label: 'Walls', title: 'GX-100 wall system', img: 'gx100-detail', copy: 'An EPS-core panel with specified facings and finishes. The team coordinates glazing, cladding and junctions before manufacture.' },
  { id: 'base', label: 'Shell scope', title: 'A coordinated building shell', img: 'housing', copy: 'The contracted scope sets out the structure, envelope and agreed installation. Foundations and fit-out are scoped per project.' },
];
const arch = createArchitecture($('#architecture'), $('#viewer'));
const viewerPoster = $('#viewer-poster');
const loadScene = $('#load-scene');
const status = $('#viewer-status');
const resetCamera = $('#reset-camera');
const cameraTour = $('#camera-tour');
const canvas = $('#architecture');
const sceneTabs = $$('[data-scene]', $('#scene-tabs'));
let sceneName = 'forest';
let sceneReady = false;
let sceneLoading = false;
let layerId = 'walls';
let exploded = true;
const stills = { forest: forestPoster, assembly: media('gx100-detail') };
const labels = { forest: 'Forest Sanctuary · Design study', assembly: 'Modular shell · Illustrative assembly' };

const layerSet = choices($('#layers'), layers, setLayer);
function setLayer(id) {
  layerId = id;
  layerSet(id);
  const layer = layers.find(item => item.id === id);
  $('#layer-detail').innerHTML = `<img src="${media(layer.img)}" alt="" loading="lazy"><h3>${layer.title}</h3><p>${layer.copy}</p>`;
  arch.shell({ layer: id, exploded });
}
setLayer('walls');
$('#explode').addEventListener('click', () => {
  exploded = !exploded;
  pressed($('#explode'), exploded);
  $('#explode').textContent = exploded ? 'Exploded view' : 'Assembled view';
  arch.shell({ layer: layerId, exploded });
});

let tourTimer;
function stopTour() {
  if (tourTimer) clearTimeout(tourTimer);
  tourTimer = undefined;
  arch.stopCamera();
  pressed(cameraTour, false);
  cameraTour.textContent = 'Play camera tour';
}
const selectStop = choices($('#camera-stops'), cameraStops, id => {
  stopTour();
  selectStop(id);
  arch.camera(id);
});
cameraTour.disabled = true;
cameraTour.addEventListener('click', () => {
  if (tourTimer) { stopTour(); return; }
  const sequence = ['overview', 'arrival', 'courtyard'];
  pressed(cameraTour, true);
  cameraTour.textContent = 'Pause camera tour';
  const advance = i => {
    if (i >= sequence.length) { stopTour(); return; }
    const id = sequence[i];
    selectStop(id);
    // The camera goes straight to the selected stop with reduced motion.
    arch.camera(id, motion.matches ? 0 : (i === 2 ? 0 : 2000));
    tourTimer = setTimeout(() => advance(i + 1), 4100);
  };
  advance(0);
});
canvas.addEventListener('pointerdown', stopTour);
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) stopTour();
}, {threshold:.15}).observe($('#viewer'));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopTour();
});
selectStop('arrival');
$$('button', $('#camera-stops')).forEach(button => { button.disabled = true; });

async function showScene() {
  if (sceneLoading) return;
  sceneLoading = true;
  loadScene.disabled = true;
  sceneTabs.forEach(button => { button.disabled = true; });
  status.textContent = 'Loading Babylon.js scene…';
  try {
    await arch.open(sceneName);
    viewerPoster.hidden = true;
    loadScene.hidden = true;
    resetCamera.hidden = false;
    sceneReady = true;
    status.textContent = labels[sceneName];
    if (sceneName === 'forest') {
      cameraTour.disabled = false;
      $$('button', $('#camera-stops')).forEach(button => { button.disabled = false; });
    }
  } catch (error) {
    arch.pause();
    console.warn('Fjäll 3D viewer:', error.message);
    status.textContent = 'Interactive 3D is unavailable. The design preview is still available.';
    loadScene.textContent = 'Retry 3D';
  } finally {
    sceneLoading = false;
    loadScene.disabled = false;
    sceneTabs.forEach(button => { button.disabled = false; });
  }
}

function switchScene(name) {
  if (sceneName === name || sceneLoading) return;
  stopTour();
  cameraTour.disabled = true;
  $$('button', $('#camera-stops')).forEach(button => { button.disabled = true; });
  sceneName = name;
  sceneTabs.forEach(button => pressed(button, button.dataset.scene === name));
  $('#forest-info').hidden = name !== 'forest';
  $('#assembly-info').hidden = name !== 'assembly';
  arch.pause();
  viewerPoster.src = stills[name];
  viewerPoster.alt = name === 'forest' ? 'Forest Sanctuary design study' : 'Fjäll GX-100 wall system material study';
  viewerPoster.hidden = false;
  resetCamera.hidden = true;
  loadScene.hidden = false;
  loadScene.textContent = 'Load 3D model';
  status.textContent = labels[name];
  if (name === 'forest') selectStop('arrival');
  if (sceneReady) void showScene();
}
sceneTabs.forEach(button => button.addEventListener('click', () => switchScene(button.dataset.scene)));
loadScene.addEventListener('click', showScene);
resetCamera.addEventListener('click', () => {
  stopTour();
  arch.reset();
  if (sceneName === 'forest') selectStop('arrival');
});
viewerPoster.addEventListener('error', () => {
  if (!new URL(viewerPoster.src).pathname.endsWith('/studio/media/housing.webp')) viewerPoster.src = media('housing');
});

const film = $('#film');
const filmDialog = $('#film-dialog');
const replayFilm = $('#watch-film');
const pauseFilm = $('#film-pause');
let filmDeadline;
let filmStarted;
function clearFilmDeadline() {
  if (filmDeadline) clearTimeout(filmDeadline);
  filmDeadline = undefined;
}
async function openFilm(userInitiated) {
  if (filmDialog.open) return;
  filmStarted = false;
  filmDialog.showModal();
  pauseFilm.textContent = 'Pause';
  if (!film.getAttribute('src')) film.src = 'https://www.fjallgroup.com/assets/hero.mp4';
  filmDeadline = setTimeout(() => { if (!filmStarted && filmDialog.open) filmDialog.close(); }, userInitiated ? 8500 : 3800);
  try { await film.play(); } catch { if (filmDialog.open) filmDialog.close(); }
}
film.addEventListener('playing', () => { filmStarted = true; clearFilmDeadline(); });
for (const event of ['ended','error']) film.addEventListener(event, () => { if (filmDialog.open) filmDialog.close(); });
pauseFilm.addEventListener('click', () => {
  if (film.paused) {
    film.play().catch(() => filmDialog.close());
    pauseFilm.textContent = 'Pause';
  } else {
    film.pause();
    clearFilmDeadline();
    pauseFilm.textContent = 'Resume';
  }
});
replayFilm.addEventListener('click', () => openFilm(true));
filmDialog.addEventListener('close', () => {
  clearFilmDeadline();
  film.pause();
  film.currentTime = 0;
});
if (!location.hash && !motion.matches && !navigator.connection?.saveData) void openFilm(false);

const projects = [
  { title: 'Nuanu Creative City', place: 'Bali', img: 'nuanu', status: 'Project portfolio', scope: 'GX-100 panels and BEMMELS reinforcement formed part of the system behind the dome and cave-club programme.', link: 'Wall and frame systems' },
  { title: 'Ulaman Eco Resort', place: 'Bali', img: 'ulaman', status: 'Project portfolio', scope: 'Insulated building systems and envelope interfaces were integrated into Inspiral’s bamboo architecture.', link: 'Envelope interfaces' },
  { title: 'Garuda Spark Innovation Hub', place: 'Malang', img: 'garuda', status: 'Project portfolio', scope: 'Fjäll’s EPS / GX-100 partitions and interior works supported the retrofit at Malang Creative Center.', link: 'Interior retrofit' },
];
const projectDialog = $('#project-dialog');
let lastProject;
projects.forEach(project => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `project-card${project.img ? '' : ' no-photo'}`;
  button.setAttribute('aria-haspopup', 'dialog');
  button.innerHTML = `${project.img ? `<img src="${media(project.img)}" alt="" loading="lazy">` : ''}<span class="card-text"><small>${project.place} · ${project.status}</small><strong>${project.title}</strong><span class="card-link">View scope <span class="studio-arrow studio-arrow-up" aria-hidden="true"></span></span></span>`;
  button.addEventListener('click', () => {
    lastProject = button;
    $('#project-detail').innerHTML = `${project.img ? `<img src="${media(project.img)}" alt="${project.title}">` : ''}<p class="eyebrow">${project.place} · ${project.status}</p><h2 id="dialog-title">${project.title}</h2><p>${project.scope}</p><p class="fine">${project.link}</p>`;
    projectDialog.setAttribute('aria-labelledby', 'dialog-title');
    projectDialog.showModal();
  });
  $('#projects').append(button);
});
projectDialog.addEventListener('close', () => lastProject?.focus());

const markets = [
  { id: 'indonesia', label: 'Indonesia', value: 'Rp31B', heading: 'Indonesian project opportunities', copy: 'Wavegarden is ongoing. The three further opportunities are subject to project awards, confirmed scope and payment dates.', items: [['Wavegarden · Bali (ongoing)', 'Rp5B'], ['Karangasem · Bali', 'Rp10B'], ['Candidasa · Bali', 'Rp6B'], ['Sapo · Lombok', 'Rp10B']] },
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

const marketVolume = $('#volume');
marketVolume.addEventListener('change', () => {
  const revenue = Number(marketVolume.value) * shell.price / 1000;
  $('#volume-result').textContent = `${b(revenue)} illustrative annual sales`;
});

const trackSlides = [
  {image:'nuanu',title:'Nuanu Creative City · Bali · Complex building systems'},
  {image:'ulaman',title:'Ulaman Eco Resort · Bali · Bamboo architecture interfaces'},
  {image:'garuda',title:'Garuda Spark Innovation Hub · Malang · Interior retrofit'},
];

function motionSequence(name, slides, label) {
  const button = $(`[data-motion="${name}"]`);
  const image = $(`#${name}-image`);
  const caption = $(`#${name}-caption`);
  const container = $(`#${name}-show`);
  let timer;
  let animation;
  let index = 0;
  function render(i, animate) {
    const slide = slides[i];
    image.alt = slide.title;
    image.src = media(slide.image);
    caption.textContent = slide.title;
    animation?.cancel();
    if (animate && !motion.matches) {
      // Animate the framing of the existing photograph while keeping its identity intact.
      animation = image.animate(
        [{opacity:.76,transform:'scale(1)'},{opacity:1,transform:'scale(1.035)'}],
        {duration:3400,easing:'ease-out',fill:'none'}
      );
    }
  }
  function stop() {
    if (!timer) return;
    clearInterval(timer);
    timer = undefined;
    animation?.cancel();
    pressed(button,false);
    button.textContent = `Play ${label} sequence`;
  }
  button.addEventListener('click', () => {
    if (timer) { stop(); return; }
    index = 0;
    render(index,true);
    pressed(button,true);
    button.textContent = `Stop ${label} sequence`;
    timer = setInterval(() => {
      index += 1;
      if (index >= slides.length) { stop(); return; }
      render(index,true);
    }, 3600);
  });
  new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) stop(); }).observe(container);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
}
mountEditorial();
mountInvestment();
motionSequence('track',trackSlides,'project');

const chapters = [
  ['briefing', 'The problem'], ['pipeline', 'Market size and starting point'], ['vision', 'The promised land'],
  ['product', 'The Fjäll shell'], ['systems', 'The future portfolio'], ['materials', 'Package menu and materials'],
  ['economics', 'Unit economics'], ['scenarios', 'Path to growth'], ['execution', 'Team and credentials'],
  ['portfolio', 'Origins and track record'], ['investment-simulator', 'Investment simulator'], ['data-room', 'Capital and diligence'],
];
const guide = $('#guide');
let guideIndex = 0;
let guideTrigger;
function showChapter(index) {
  guideIndex = Math.min(presentedChapters.length - 1, Math.max(0, index));
  const [id, title] = presentedChapters[guideIndex];
  $('#guide-status').textContent = `${guideIndex + 1}/${presentedChapters.length} · ${title}`;
  $('#guide-prev').disabled = guideIndex === 0;
  $('#guide-next').textContent = guideIndex === presentedChapters.length - 1 ? 'Finish' : 'Next';
  focusSection(document.getElementById(id));
}
function closeGuide() {
  guide.hidden = true;
  guideTrigger?.focus({ preventScroll: true });
}
$$('[data-guide]').forEach(button => button.addEventListener('click', () => {
  guideTrigger = button;
  presentedChapters = chapters;
  guide.hidden = false;
  showChapter(0);
}));
$('#guide-prev').addEventListener('click', () => showChapter(guideIndex - 1));
$('#guide-next').addEventListener('click', () => guideIndex === presentedChapters.length - 1 ? closeGuide() : showChapter(guideIndex + 1));
$('#guide-close').addEventListener('click', closeGuide);
document.addEventListener('keydown', event => {
  if (guide.hidden || document.querySelector('dialog[open]') || event.target.closest?.('button, select, a, input, textarea')) return;
  if (event.key === 'Escape') closeGuide();
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    showChapter(guideIndex + (event.key === 'ArrowRight' ? 1 : -1));
  }
});
const journey = ['systems', 'briefing', 'pipeline', 'vision', 'product', 'materials', 'economics', 'scenarios', 'execution', 'portfolio', 'investment-simulator', 'data-room'];
let presentedChapters = chapters;
mountFuture({ beforeWalk: () => { stopTour(); arch.pause(); } });
$('#assembly-link').addEventListener('click', () => {
  $('#build-review').open = true;
  switchScene('assembly');
});
$$('[data-journey]').forEach(button => button.addEventListener('click', () => {
  guideTrigger = button;
  presentedChapters = journey.map(id => chapters.find(([key]) => key === id));
  guide.hidden = false;
  showChapter(0);
}));
document.querySelector('#build-review').addEventListener('toggle', event => {
  if (!event.target.open) {
    stopTour();
    arch.pause();
    sceneReady = false;
    cameraTour.disabled = true;
    $$('button', $('#camera-stops')).forEach(button => { button.disabled = true; });
    viewerPoster.hidden = false;
    loadScene.hidden = false;
    resetCamera.hidden = true;
  }
});

const readingProgress = $('#reading-progress');
const chapterLinks = [...$$('#main-nav a'), ...$$('.studio-index a')];
const chapterSections = chapters.map(([id]) => document.getElementById(id));
let scrollFrame;
let currentChapter;
function trackReading() {
  scrollFrame = undefined;
  const range = document.documentElement.scrollHeight - window.innerHeight;
  readingProgress.style.setProperty('--progress', String(range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0));
  const scanline = Math.min(window.innerHeight * .38, 290);
  const active = chapterSections.findLast(section => section.getBoundingClientRect().top <= scanline)?.id;
  if (active === currentChapter) return;
  currentChapter = active;
  for (const link of chapterLinks) {
    if (link.hash === `#${active}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
function queueReadingUpdate() {
  if (scrollFrame === undefined) scrollFrame = requestAnimationFrame(trackReading);
}
window.addEventListener('scroll', queueReadingUpdate, { passive: true });
window.addEventListener('resize', queueReadingUpdate);
new ResizeObserver(queueReadingUpdate).observe(document.body);
trackReading();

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
