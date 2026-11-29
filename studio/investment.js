const moneyFormat = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });
const axisFormat = new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 });
const money = value => `${value < 0 ? '−' : ''}Rp${moneyFormat.format(Math.abs(value))}M`;
const figure = value => `${value < 0 ? '−' : ''}${moneyFormat.format(Math.abs(value))}`;
const percent = value => `${figure(value * 100)}%`;
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);

function annualIRR(rows, invested) {
  const inflows = rows.filter(row => row.receipts > 0);
  if (!inflows.length) return null;
  const npv = logGrowth => inflows.reduce(
    (total, row) => total + row.receipts * Math.exp(-logGrowth * row.month), -invested
  );
  let low = -30;
  let high = 30;
  for (let i = 0; i < 90; i += 1) {
    const mid = (low + high) / 2;
    if (npv(mid) > 0) low = mid;
    else high = mid;
  }
  return Math.expm1((low + high) * 6);
}

export function simulateInvestment(equity, loan) {
  const invested = (equity?.amount ?? 0) + (loan?.amount ?? 0);
  const equityMonths = equity ? equity.years * 12 : 0;
  const loanMonths = loan?.months ?? 0;
  const rows = Array.from({ length: Math.max(equityMonths, loanMonths) + 1 }, (_, month) => ({
    month, paidIn: month === 0 ? invested : 0, dividends: 0, exit: 0, interest: 0, principal: 0,
  }));

  let equityDetails;
  if (equity) {
    const effectiveStake = equity.stake * (1 - equity.dilution);
    const annualDistribution = equity.companyDistributions * effectiveStake;
    for (let month = 12; month <= equityMonths; month += 12) rows[month].dividends = annualDistribution;
    rows[equityMonths].exit = equity.exitValue * effectiveStake;
    const dividends = annualDistribution * equity.years;
    equityDetails = {
      effectiveStake,
      postMoney: equity.amount / equity.stake,
      dividends,
      exit: rows[equityMonths].exit,
      breakEven: effectiveStake ? Math.max(0, equity.amount - dividends) / effectiveStake : null,
    };
  }

  let loanDetails;
  if (loan) {
    const monthlyRate = loan.basis === 'monthly' ? loan.rate : loan.rate / 12;
    const monthlyPrincipal = loan.repayment === 'equal-principal' ? loan.amount / loanMonths : 0;
    let deferredInterest = 0;
    for (let month = 1; month <= loanMonths; month += 1) {
      const openingPrincipal = loan.amount - monthlyPrincipal * (month - 1);
      const interest = openingPrincipal * monthlyRate;
      const maturity = month === loanMonths;
      rows[month].principal = maturity ? openingPrincipal : monthlyPrincipal;
      if (loan.repayment === 'bullet') {
        deferredInterest += interest;
        if (maturity) rows[month].interest = deferredInterest;
      } else {
        rows[month].interest = interest;
      }
    }
    loanDetails = {
      interest: sum(rows, 'interest'),
      principal: loan.amount,
      maturity: rows[loanMonths].interest + rows[loanMonths].principal,
    };
  }

  for (const row of rows) {
    row.equityIn = row.dividends + row.exit;
    row.loanIn = row.interest + row.principal;
    row.receipts = row.equityIn + row.loanIn;
    row.net = row.receipts - row.paidIn;
  }
  const received = sum(rows, 'receipts');
  return {
    rows, invested, received, equity: equityDetails, loan: loanDetails,
    gain: received - invested,
    multiple: received / invested,
    irr: annualIRR(rows, invested),
    first: rows.find(row => row.receipts > 0)?.month,
  };
}

function drawCashChart(canvas, rows) {
  const context = canvas.getContext('2d');
  if (!context || !canvas.clientWidth || !rows?.length) return;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.scale(ratio, ratio);
  const left = width < 460 ? 49 : 65;
  const right = width - 17;
  const top = 18;
  const bottom = height - 33;
  const maxReceipts = Math.max(...rows.map(row => row.receipts), 1);
  const invested = rows[0].paidIn;
  const maximum = Math.max(maxReceipts, invested * .25);
  const plotHeight = bottom - top;
  const y = amount => top + ((maximum - amount) / (maximum + invested)) * plotHeight;
  const zero = y(0);
  const x = month => left + 10 + (right - left - 20) * month / (rows.length - 1);
  const barWidth = Math.min(27, Math.max(2, (right - left - 20) / rows.length * .62));

  context.font = '11px Inter, sans-serif';
  context.fillStyle = '#d4e7dc';
  context.textAlign = 'right';
  for (const value of [maxReceipts, 0, -invested]) {
    if (value === maxReceipts && zero - y(value) < 15) continue;
    context.strokeStyle = value === 0 ? '#d8ede284' : '#d8ede22e';
    context.beginPath();
    context.moveTo(left, y(value));
    context.lineTo(right, y(value));
    context.stroke();
    context.fillText(axisFormat.format(value), left - 7, y(value) + 4);
  }
  context.fillText('RpM', left - 7, 11);

  for (const row of rows) {
    const offset = x(row.month) - barWidth / 2;
    if (row.paidIn) {
      context.fillStyle = '#ed9a7b';
      context.fillRect(offset, zero, barWidth, y(-row.paidIn) - zero);
    }
    if (row.loanIn) {
      context.fillStyle = '#77dfb0';
      context.fillRect(offset, y(row.loanIn), barWidth, zero - y(row.loanIn));
    }
    if (row.equityIn) {
      context.fillStyle = '#beaff4';
      context.fillRect(offset, y(row.receipts), barWidth, y(row.loanIn) - y(row.receipts));
    }
  }

  context.fillStyle = '#d4e7dc';
  context.textAlign = 'center';
  const last = rows.length - 1;
  const step = [1, 2, 3, 6, 12, 24, 36].find(interval => last / interval <= (width < 500 ? 4 : 7));
  for (let month = 0; month < last; month += step) {
    if (month && x(last) - x(month) < 39) continue;
    context.fillText(month ? `M${month}` : 'Close', x(month), bottom + 20);
  }
  context.fillText(`M${last}`, x(last), bottom + 20);
}

const get = id => document.getElementById(id);

function setLedger(list, data) {
  list.replaceChildren(...data.map(([label, value]) => {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const amount = document.createElement('dd');
    term.textContent = label;
    amount.textContent = value;
    row.append(term, amount);
    return row;
  }));
}

export function mountInvestment() {
  const form = get('invest-form');
  const equityFields = get('invest-equity');
  const loanFields = get('invest-loan');
  const results = get('invest-results');
  const timeline = get('invest-timeline');
  const canvas = get('invest-chart');
  const inputs = [...form.querySelectorAll('input[type="number"]')];
  const buttons = [...document.querySelectorAll('[data-invest-mode]')];
  const error = get('invest-error');
  let visibleRows;
  const input = id => get(`inv-${id}`);
  const number = id => input(id).valueAsNumber;

  function render() {
    const invalid = inputs.filter(node => !node.matches(':disabled') && !node.validity.valid);
    inputs.forEach(node => node.setAttribute('aria-invalid', String(invalid.includes(node))));
    error.hidden = !invalid.length;
    results.hidden = !!invalid.length;
    timeline.hidden = !!invalid.length;
    if (invalid.length) {
      const field = invalid[0];
      error.textContent = `Enter a valid value for ${field.labels[0].textContent.trim()} (from ${field.min} to ${field.max}${field.step === '1' ? ', whole numbers only' : ''}).`;
      return;
    }
    const equity = equityFields.disabled ? null : {
      amount: number('equity'), stake: number('stake') / 100, exitValue: number('exit'), years: number('hold'),
      dilution: number('dilution') / 100, companyDistributions: number('dividend'),
    };
    const loan = loanFields.disabled ? null : {
      amount: number('loan'), rate: number('rate') / 100, basis: input('basis').value,
      months: number('term'), repayment: input('repay').value,
    };
    const outcome = simulateInvestment(equity, loan);
    const core = [
      ['deployed', money(outcome.invested)], ['received', money(outcome.received)], ['gain', money(outcome.gain)],
      ['multiple', `${outcome.multiple.toFixed(2)}×`], ['irr', outcome.irr === null ? '—' : percent(outcome.irr)],
      ['first', outcome.first ? `Month ${outcome.first}` : 'None'],
    ];
    core.forEach(([id, value]) => { get(`invest-${id}`).textContent = value; });
    get('invest-gain').dataset.sign = outcome.gain < 0 ? 'negative' : 'positive';
    get('invest-equity-source').hidden = !equity;
    get('invest-loan-source').hidden = !loan;
    if (equity) {
      setLedger(get('invest-equity-detail'), [
        ['Implied post-money valuation', money(outcome.equity.postMoney)],
        ['Stake at exit', percent(outcome.equity.effectiveStake)],
        ['Distributions received', money(outcome.equity.dividends)],
        ['Proceeds at exit', money(outcome.equity.exit)],
        ['Net equity gain or loss', money(outcome.equity.dividends + outcome.equity.exit - equity.amount)],
      ]);
    }
    if (loan) {
      setLedger(get('invest-loan-detail'), [
        ['Interest earned', money(outcome.loan.interest)],
        ['Principal returned', money(outcome.loan.principal)],
        [`Final payment · month ${loan.months}`, money(outcome.loan.maturity)],
      ]);
    }
    const insights = [];
    if (equity) insights.push(outcome.equity.breakEven === null
      ? 'A fully diluted stake receives no equity proceeds in this model.'
      : `The equity cheque breaks even at a company equity value of ${money(outcome.equity.breakEven)} at exit, given the distributions entered.`);
    if (loan) insights.push('Loan principal returns the money advanced. Interest is the lender’s gain before costs.');
    if (outcome.irr === null) insights.push('An annualised IRR requires a cash inflow.');
    get('invest-insight').textContent = insights.join(' ');
    visibleRows = outcome.rows;
    drawCashChart(canvas, visibleRows);
    const table = get('invest-rows');
    table.replaceChildren(...outcome.rows.filter(row => row.paidIn || row.receipts).map(row => {
      const tr = document.createElement('tr');
      const heading = document.createElement('th');
      heading.scope = 'row';
      heading.textContent = row.month ? String(row.month) : 'Close';
      tr.append(heading);
      for (const value of [row.paidIn, row.equityIn, row.interest, row.principal, row.net]) {
        const td = document.createElement('td');
        td.textContent = figure(value);
        tr.append(td);
      }
      return tr;
    }));
  }

  function setMode(mode) {
    for (const [fieldset, inactive] of [[equityFields, mode === 'loan'], [loanFields, mode === 'equity']]) {
      fieldset.hidden = inactive;
      fieldset.disabled = inactive;
    }
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.investMode === mode)));
    render();
  }
  function synchroniseRateLimit() {
    input('rate').max = input('basis').value === 'monthly' ? '100' : '1200';
  }
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', () => { synchroniseRateLimit(); render(); });
  buttons.forEach(button => button.addEventListener('click', () => setMode(button.dataset.investMode)));
  get('invest-reset').addEventListener('click', () => { form.reset(); synchroniseRateLimit(); setMode('combined'); });
  new ResizeObserver(() => drawCashChart(canvas, visibleRows)).observe(canvas.parentElement);
  setMode('combined');
}
