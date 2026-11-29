import { cashSchedule, shell } from './model.js';

const byId = id => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const money = value => `${value < 0 ? '−' : ''}Rp${Math.abs(value).toLocaleString('en-GB')}M`;
const pressed = (node, value) => node.setAttribute('aria-pressed', String(value));

const leaders = [
  {
    name: 'Christian Daley', short: 'Christian', role: 'Group Chief Executive Officer', portrait: 'christian',
    backdrop: 'nuanu', bio: 'Christian Daley led Fjäll’s acquisition and expansion in 2025. Having delivered bespoke homes and hospitality projects across Asia Pacific, he now leads the work of turning one-off builds into packages developers can order again.',
    credits: [{ name: 'Fjäll Group', detail: 'Led acquisition and expansion · 2025', logo: 'logo.png' }, { name: 'Construction delivery', detail: 'Bespoke residential and hospitality' }],
  },
  {
    name: 'Josephine Petra Lovensa', short: 'Josephine', role: 'Chief Business Officer', portrait: 'josephine',
    backdrop: 'garuda', bio: 'Josephine Petra Lovensa came to Fjäll as a proptech founder. She leads commercial growth in Indonesia and built GreenShift, Fjäll’s digital and design arm, to help clients review designs and material requirements before committing to a build.',
    credits: [
      { name: 'GreenShift', detail: 'Built Fjäll’s digital and design arm' },
      { name: 'Forbes India / D Globalist', detail: 'Proptech venture selected for DGEMS Select 200 · 2024', logo: 'credit-forbes.webp', link: 'https://images.news18.com/ms/prod/forbesindia/Secha_Home_517672aee6.pdf' },
      { name: 'APAC Insider', detail: 'PropTech CEO of the Year · South East Asia, 2026', link: 'https://apacinsider.digital/winners/secha/' },
    ],
  },
  {
    name: 'Anthony Garbelotto', short: 'Anthony', role: 'Chief Strategy Officer', portrait: 'anthony',
    backdrop: 'ulaman', bio: 'Before leading strategic partnerships at Fjäll, Anthony Garbelotto coached Great Britain’s men’s national basketball team. His role today is to build the relationships Fjäll needs to enter new markets, from local delivery partners to international customers.',
    credits: [
      { name: 'Great Britain Basketball', detail: 'Former men’s national team head coach', link: 'https://www.fiba.basketball/en/news/basketballworldcup-2019-european-qualifiers-news-great-britain-appoint-garbelotto-to-lead-the-national-team-program-into-the-qualifiers' },
      { name: 'Indonesian Basketball League', detail: 'Coach of the Year · 2025', logo: 'credit-ibl.webp', link: 'https://iblindonesia.com/news/anthony-garbelotto-jadi-pelatih-terbaik-di-ibl-gopay-2025' },
    ],
  },
  {
    name: 'I Made Suarsana', short: 'I Made', role: 'Chief Operating Officer', portrait: 'made',
    backdrop: 'gx100-detail', bio: 'I Made Suarsana works where architectural drawings meet fabrication and the building site. He oversees how wall panels, basalt profiles and roofing are prepared and installed, helping Fjäll carry the same specifications from one order to the next.',
    credits: [{ name: 'Fjäll Group', detail: 'Materials engineering, production and installation', logo: 'logo.png' }, { name: 'Building systems', detail: 'GX-100 · BEMMELS · RoR' }],
  },
];

function creditItem(credit) {
  const item = document.createElement('li');
  const content = document.createElement(credit.link ? 'a' : 'div');
  content.className = 'leader-credit';
  if (credit.link) content.href = credit.link;
  if (credit.logo) {
    const logo = new Image();
    logo.src = `studio/media/${credit.logo}`;
    logo.alt = '';
    logo.className = 'credential-logo';
    content.append(logo);
  }
  const title = document.createElement('strong');
  title.textContent = credit.name;
  const detail = document.createElement('span');
  detail.textContent = credit.detail;
  const text = document.createElement('span');
  text.append(title, detail);
  content.append(text);
  item.append(content);
  return item;
}

function mountLeadership() {
  const chapterLength = 9000;
  const runtime = leaders.length * chapterLength;
  const stage = byId('leadership-stage');
  const dialog = byId('leader-dialog');
  const open = byId('open-leader-film');
  const image = byId('leader-image');
  const play = byId('leader-play');
  const time = byId('leader-time');
  const backdrop = stage.querySelector('.leadership-backdrop');
  const copy = byId('leadership-copy');
  const progress = byId('leader-chapters');
  let elapsed = 0;
  let index = -1;
  let frame;
  let startedAt;
  let edit = [];

  const chapters = leaders.map((leader, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = leader.short;
    button.setAttribute('aria-label', leader.name);
    button.addEventListener('click', () => {
      pause();
      seek(i * chapterLength);
    });
    progress.append(button);
    return button;
  });

  function cutTo(next) {
    const leader = leaders[next];
    const portrait = `studio/media/team-${leader.portrait}.webp`;
    index = next;
    stage.dataset.shot = String(index);
    image.src = portrait;
    image.alt = leader.name;
    backdrop.style.backgroundImage = `url("studio/media/${leader.backdrop}.webp")`;
    byId('leader-role').textContent = leader.role;
    byId('leader-name').textContent = leader.name;
    byId('leader-bio').textContent = leader.bio;
    byId('leader-credits').replaceChildren(...leader.credits.map(creditItem));
    edit.forEach(animation => animation.cancel());
    edit = [];
    if (!reducedMotion.matches) {
      edit = [
        backdrop.animate([{ transform:'scale(1.02)' }, { transform:'scale(1.12)' }], { duration: chapterLength }),
        copy.animate([{ opacity: .25, transform:'translateY(17px)' }, { opacity:1, transform:'translateY(0)' }], { duration:580, easing:'cubic-bezier(.17,.76,.24,1)' }),
      ];
    }
    const upcoming = leaders[(next + 1) % leaders.length];
    const preload = new Image();
    preload.src = `studio/media/team-${upcoming.portrait}.webp`;
  }

  function seek(milliseconds) {
    elapsed = milliseconds;
    const next = Math.min(leaders.length - 1, Math.floor(elapsed / chapterLength));
    if (next !== index) cutTo(next);
    chapters.forEach((button, i) => {
      pressed(button, i === next);
      const completion = Math.max(0, Math.min(1, (elapsed - i * chapterLength) / chapterLength));
      button.style.setProperty('--chapter-fill', `${completion * 100}%`);
    });
    const clock = `0:${String(Math.floor(elapsed / 1000)).padStart(2, '0')} / 0:36`;
    if (time.value !== clock) time.value = clock;
  }

  function pause() {
    if (frame === undefined) return;
    cancelAnimationFrame(frame);
    frame = undefined;
    edit.forEach(animation => animation.pause());
    pressed(play, false);
    play.textContent = elapsed === runtime ? '▶ Replay team film' : '▶ Resume team film';
  }

  function tick(now) {
    seek(Math.min(runtime, now - startedAt));
    if (elapsed === runtime) { pause(); return; }
    frame = requestAnimationFrame(tick);
  }

  function start() {
    if (elapsed === runtime) seek(0);
    startedAt = performance.now() - elapsed;
    edit.forEach(animation => animation.play());
    pressed(play, true);
    play.textContent = 'Ⅱ Pause team film';
    frame = requestAnimationFrame(tick);
  }

  play.addEventListener('click', () => {
    if (frame === undefined) start();
    else pause();
  });
  open.addEventListener('click', () => {
    dialog.showModal();
    dialog.scrollTop = 0;
    seek(0);
    start();
  });
  dialog.addEventListener('close', () => {
    pause();
    edit.forEach(animation => animation.cancel());
    index = -1;
    open.focus({ preventScroll: true });
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
}

const stepCopy = {
  order: 'The deposit comes in, then procurement costs take the order into a cash deficit.',
  fabrication: 'Fabrication costs take the order to its largest cash deficit.',
  production: 'The production milestone brings the running balance back above zero.',
  handover: 'The final instalment comes in and the last supplier costs are paid.',
  collection: 'The overdue production instalment comes in. The order is now fully collected.',
};

function mountCash() {
  const base = cashSchedule(false);
  const delay = cashSchedule(true);
  const selector = byId('milestones');
  const canvas = byId('cash-chart');
  const context = canvas.getContext('2d');
  const toggle = byId('cash-compare');
  const alternate = byId('cash-alternate');
  const play = byId('cash-play');
  const baseButton = byId('cash-base');
  const delayButton = byId('cash-late');
  let delayed = false;
  let selected = 1;
  let animation;
  let timer;
  const steps = () => delayed ? delay : base;

  byId('cash-price').textContent = money(shell.price);
  byId('cash-cost').textContent = money(shell.cost);
  const profit = shell.price - shell.cost;
  const margin = document.createElement('small');
  margin.textContent = `${(profit / shell.price * 100).toFixed(0)}% margin`;
  byId('cash-profit').replaceChildren(money(profit), ' ', margin);

  function draw(reveal) {
    if (!context) return;
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    if (!W || !H) return;
    const pixelRatio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * pixelRatio);
    canvas.height = Math.round(H * pixelRatio);
    const c = context;
    c.scale(pixelRatio, pixelRatio);
    const left = 40;
    const right = 13;
    const top = 23;
    const bottom = H - 12;
    const slots = toggle.checked || delayed ? delay.length : base.length;
    const gap = (W - left - right) / slots;
    const x = i => left + gap * (i + .5);
    const y = value => top + (135 - value) / 270 * (bottom - top);
    const zero = y(0);
    const p = steps();
    const activeX = x(selected);
    const barWidth = Math.min(22, gap * .22);

    c.fillStyle = '#ffcaad0c';
    c.fillRect(left, zero, W - left - right, bottom - zero);
    c.fillStyle = '#d6ecde11';
    c.fillRect(activeX - gap / 2, top, gap, bottom - top);
    c.textAlign = 'right';
    c.font = '11px Inter, sans-serif';
    for (const tick of [100, 50, 0, -50, -100]) {
      c.strokeStyle = tick === 0 ? '#96b2a3' : '#b9d0c133';
      c.beginPath();
      c.moveTo(left, y(tick));
      c.lineTo(W - right, y(tick));
      c.stroke();
      c.fillStyle = '#b5c8bd';
      c.fillText(String(tick).replace('-', '−'), left - 7, y(tick) + 4);
    }
    c.fillText('RpM', left - 7, top - 8);

    p.forEach((step, i) => {
      const alpha = i <= selected ? 1 : .38;
      const height = i === selected ? reveal : 1;
      c.globalAlpha = alpha;
      c.fillStyle = '#63d7ac';
      c.fillRect(x(i) - barWidth - 2, zero - (zero - y(step.received)) * height, barWidth, (zero - y(step.received)) * height);
      c.fillStyle = '#ed926f';
      c.fillRect(x(i) + 2, zero, barWidth, (y(-step.paid) - zero) * height);
    });
    c.globalAlpha = 1;

    function balanceLine(series, color, weight, dashed) {
      c.strokeStyle = color;
      c.lineWidth = weight;
      c.lineJoin = 'round';
      c.setLineDash(dashed ? [5, 5] : []);
      c.beginPath();
      c.moveTo(left, zero);
      series.forEach((step, i) => {
        c.lineTo(x(i), y(i ? series[i - 1].balance : 0));
        c.lineTo(x(i), y(step.balance));
      });
      c.lineTo(left + series.length * gap, y(series.at(-1).balance));
      c.stroke();
      c.setLineDash([]);
    }

    if (toggle.checked) balanceLine(delayed ? base : delay, '#c1afe5', 1.6, true);
    balanceLine(p, '#f1f8ec', 2.2, false);
    c.beginPath();
    const opening = selected ? p[selected - 1].balance : 0;
    const trackedBalance = opening + (p[selected].balance - opening) * reveal;
    c.arc(activeX, y(trackedBalance), 4 + reveal * 2, 0, Math.PI * 2);
    c.fillStyle = p[selected].balance < 0 ? '#ed926f' : '#80e7be';
    c.fill();
    c.strokeStyle = '#12271f';
    c.lineWidth = 1.7;
    c.stroke();
  }

  function animateChart() {
    cancelAnimationFrame(animation);
    if (reducedMotion.matches) { draw(1); return; }
    const start = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - start) / 490);
      draw(1 - (1 - progress) ** 3);
      if (progress < 1) animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
  }

  function select(index) {
    selected = index;
    const step = steps()[index];
    const opening = index ? steps()[index - 1].balance : 0;
    [...selector.children].forEach((button, i) => pressed(button, i === index));
    byId('cash-step').textContent = index ? `Month ${index}` : 'Order date';
    byId('milestone-name').textContent = ['Deposit & procurement','Fabrication','Production milestone','Handover','Delayed collection'][index];
    byId('cash-opening').textContent = money(opening);
    byId('cash-receipt').textContent = step.received ? `+${money(step.received)}` : money(0);
    byId('cash-payment').textContent = money(-step.paid);
    const closing = byId('cash-closing');
    closing.textContent = money(step.balance);
    closing.dataset.sign = step.balance < 0 ? 'negative' : 'positive';
    byId('cash-event-copy').textContent = delayed && step.id === 'production'
      ? 'The expected production receipt slips to month 4. The order still needs Rp88.5M of funding.'
      : stepCopy[step.id];
    animateChart();
  }

  function stop() {
    if (timer === undefined) return;
    clearInterval(timer);
    timer = undefined;
    pressed(play, false);
    play.textContent = '▶ Play cash cycle';
  }

  function updateComparison() {
    alternate.hidden = !toggle.checked;
    alternate.lastElementChild.textContent = delayed ? 'On-time balance' : 'Delayed balance';
    selector.style.setProperty('--slots', toggle.checked || delayed ? delay.length : base.length);
  }

  function setTiming(nextDelayed, milestone) {
    stop();
    delayed = nextDelayed;
    pressed(baseButton, !delayed);
    pressed(delayButton, delayed);
    updateComparison();
    selector.replaceChildren(...steps().map((step, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = index ? `Month ${index}` : 'Order';
      button.setAttribute('aria-label', `${step.label} · ${step.name}`);
      button.addEventListener('click', () => { stop(); select(index); });
      return button;
    }));
    byId('cash-gap').textContent = money(-Math.min(0, ...steps().map(step => step.balance)));
    byId('cash-note').textContent = delayed
      ? 'Cash at handover is −Rp30M. It turns positive in month 4.'
      : 'Cash turns positive in month 2. At handover the order has generated Rp90M.';
    byId('cash-table-caption').textContent = delayed ? 'Delayed production receipt · Rp millions' : 'On-time payments · Rp millions';
    const rows = steps().map(step => {
      const row = document.createElement('tr');
      [step.name, money(step.received), money(-step.paid), money(step.balance)].forEach((value, i) => {
        const cell = document.createElement(i ? 'td' : 'th');
        if (!i) cell.scope = 'row';
        cell.textContent = value;
        row.append(cell);
      });
      return row;
    });
    byId('cash-table').replaceChildren(...rows);
    select(milestone);
  }

  baseButton.addEventListener('click', () => setTiming(false, 2));
  delayButton.addEventListener('click', () => setTiming(true, 3));
  toggle.addEventListener('change', () => {
    updateComparison();
    draw(1);
  });
  play.addEventListener('click', () => {
    if (timer !== undefined) { stop(); return; }
    select(0);
    pressed(play, true);
    play.textContent = 'Ⅱ Pause cash cycle';
    timer = setInterval(() => {
      if (selected + 1 === steps().length) { stop(); return; }
      select(selected + 1);
    }, 1850);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) stop(); }).observe(byId('economics'));
  new ResizeObserver(() => draw(1)).observe(canvas.parentElement);
  setTiming(false, 1);
}

export function mountEditorial() {
  mountLeadership();
  mountCash();
}
