'use strict';
// Shared formatting and aggregation helpers.
const $ = selector => document.querySelector(selector);
const sum = (rows, key) => rows.reduce(
  (total, row) => total + (typeof key === 'function' ? key(row) : row[key]), 0
);
const fmt = number => Math.round(number).toLocaleString('en-US');
const pct = number => number.toFixed(1) + '%';
const margin = (revenue, cost) => revenue ? 100 * (revenue - cost) / revenue : 0;

function cash(number) {
  if (Math.abs(number) >= 1e6) return (number / 1e6).toFixed(2) + 'M';
  if (Math.abs(number) >= 1e3) return (number / 1e3).toFixed(1) + 'K';
  return fmt(number);
}

function group(rows, key) {
  const groups = {};
  for (const row of rows) (groups[row[key]] ??= []).push(row);
  return Object.entries(groups);
}

let data = [];
let page = 'overview';
let shown = [];

const labels = {
  forecast: [
    'Predictive analytics',
    'Forecast realized revenue and evaluate prediction error on held-out months.'
  ],
  optimize: [
    'Price optimization',
    'Find the best modeled profit under demand, discount and margin constraints.'
  ],
  insights: [
    'Machine learning insights',
    'Estimate opportunity win propensity and turn commercial signals into actions.'
  ],
  sql: [
    'Live SQL studio',
    'Execute real SQLite queries against the local, synthetic relational database.'
  ],
  reports: [
    'Executive reporting',
    'Generate a ready-to-share report from the active commercial data.'
  ],
  overview: [
    'Executive overview',
    'See revenue, profitability and commercial opportunities in one place.'
  ],
  pricing: ['Pricing lab', 'Test discount decisions and protect target gross margin.'],
  portfolio: [
    'Product & market',
    'Identify high-value product families, sectors and customer segments.'
  ],
  pipeline: ['Opportunity intelligence', 'Prioritize open deals and identify margin risk.'],
  data: ['Data & methodology', 'Explore the relational database, analytical queries and assumptions.']
};

function kpi(label, value, detail) {
  return '<div class="card"><div class="muted">' + label + '</div><div class="metric">' + value +
    '</div><div class="muted">' + detail + '</div></div>'
}

function ranks(rows, total) {
  if (!rows.length) return '<p>No records match the filters.</p>';
  return '<div class="rank">' + rows.map(([name, v]) => '<div><div class="rankline"><span>' + name +
    '</span><strong>' + cash(v) + '</strong></div><div class="track"><div class="fill" style="width:' +
    Math.max(0, total ? v / total * 100: 0) + '%"></div></div></div>').join('') + '</div>'
}

function table(headers, rows) {
  return '<div class="scroll"><table><thead><tr>' + headers.map((x, i) => '<th' + (i > 1 ? ' class="num"': '') +
    '>' + x + '</th>').join('') + '</tr></thead><tbody>' +
  rows.map(r => '<tr>' + r.map((x, i) => '<td' + (i > 1 ? ' class="num"': '') + '>' + x + '</td>').join('') +
    '</tr>').join('') + '</tbody></table></div>'
}

function insight(icon, title, desc) {
  return '<div class="insight"><div class="signal">' + icon + '</div><div><strong>' + title + '</strong><p>' +
    desc + '</p></div></div>'
}
const card = (title, desc, body) => '<section class="card"><div class="sectionhead"><div><h2>' + title +
  '</h2><div class="muted">' + desc +
'</div></div></div>' + body + '</section>';

function monthly(won) {
  const quarter = $('#period').value;
  const start = quarter === 'all' ? 0 : (Number(quarter) - 1) * 3;
  const count = quarter === 'all' ? 12 : 3;
  const months = Array.from({ length: count }, (_, index) => {
    const month = start + index + 1;
    const rows = won.filter(row => row.month === month);
    return {
      name: monthNames[month - 1],
      revenue: sum(rows, 'net'),
      profit: sum(rows, row => row.net - row.cost)
    };
  });
  const max = Math.max(1, ...months.map(month => month.revenue));
  const ticks = [1, .75, .5, .25, 0].map(value => '<span>' + cash(max * value) + '</span>').join('');
  const bars = months.map(month => (
    '<div class="month">' +
    '<div class="bar" title="Revenue ' + fmt(month.revenue) + ' SAR" style="height:' +
    month.revenue / max * 100 + '%"></div>' +
    '<div class="bar profit" title="Profit ' + fmt(month.profit) + ' SAR" style="height:' +
    Math.max(0, month.profit / max * 100) + '%"></div>' +
    '<small>' + month.name + '</small></div>'
  )).join('');
  return '<div class="legend"><span><i style="background:#39dfc4"></i>Net revenue</span>' +
    '<span><i style="background:#72a8ff"></i>Gross profit</span></div>' +
    '<div class="chart"><div class="axis">' + ticks + '</div>' +
    '<div class="plot">' +
    bars + '</div></div>';
}

function overview(a) {
  let w = a.filter(x => x.stage === 'Won'), o = a.filter(x => x.stage === 'Open'), l = a.filter(x => x.stage ===
    'Lost'), rev = sum(w, 'net'), cost = sum(w,
    'cost'), p = sum(o, 'net'), risk = o.filter(x => margin(x.net, x.cost) < 20), sectors = group(w, 'sector').map(([n,
    rs]) => [n, sum(rs,
    'net')]).sort((a, b) => b[1] - a[1]);
  return '<div class="kpis">' + kpi('Net revenue', cash(rev) + ' SAR', w.length + ' won opportunities') + kpi(
    'Gross margin', pct(margin(rev,
    cost)), cash(rev - cost) + ' SAR gross profit') + kpi('Open pipeline', cash(p) + ' SAR', o.length +
    ' open opportunities') + kpi('Win rate',
    pct(w.length + l.length ? 100 * w.length / (w.length + l.length): 0), 'Won / closed opportunities') +
    '</div><div class="grid">' + card('Revenue & profitability',
    'Monthly realized performance · SAR', monthly(w)) + card('Revenue by sector', 'Won opportunities · SAR',
    ranks(sectors, rev)) + '</div><div class="grid">' +
  card('Commercial signals', 'Rule-based insights from selected records', insight('◉', risk.length +
    ' open deals below 20% margin',
    cash(sum(risk, 'net')) + ' SAR in quoted value needs review.') + insight('▥', sectors.length ? sectors[0][0]
    + ' leads realized revenue': 'No realized revenue',
    sectors.length ? cash(sectors[0][1]) + ' SAR in selected period.': 'Adjust the filters.') + insight('◈',
    'Discount exposure', cash(sum(w,
    x => x.gross - x.net)) + ' SAR in realized list-to-net discount.')) + card('Deal stages',
    'Distribution by opportunity count', ranks([['Won',
    w.length], ['Open', o.length], ['Lost', l.length]], a.length)) +
    '</div>'
}

function pricing() {
  return '<div class="grid">' + card('Scenario inputs', 'Independent quote calculator', (
    '<div class="controls"><label>List price / unit (SAR)<input id="lp" ' +
    'type="number" min="1" value="12000"></label><label>Cost / unit (SAR)<input ' +
    'id="uc" type="number" min="0" value="6800"></label><label>Quantity<input ' +
    'id="qty" type="number" min="1" step="1" value="20"></label><label>Target ' +
    'margin (%)<input id="target" type="number" min="0" max="90" value="20"></label>' +
    '<label class="slider"><div class="rangehead"><span>Proposed discount</span>' +
    '<strong id="discLabel" class="accent">15%</strong></div><input id="disc" ' +
    'type="range" min="0" max="60" step="1" value="15"></label></div><button ' +
    'class="outline" id="reset" style="margin-top:16px">Reset scenario</button>')) +
  card('Pricing decision', 'Real-time gross margin simulation', '<div id="simulation"></div>') + '</div>' + card(
    'Methodology',
    'A transparent, rule-based pricing model', (
    '<p>Net revenue = list price × quantity × (1 − discount). Gross profit = net ' +
    'revenue − total cost. Target net price = unit cost ÷ (1 − target margin). ' +
    'Taxes, shipping, financing and demand response are excluded.</p>'))
}

function simulate() {
  const v = id => Number($('#' + id).value), lp = v('lp'), uc = v('uc'), qty = v('qty'), t = v('target') / 100,
    d = v('disc') / 100;
  $('#discLabel').textContent = pct(d * 100);
  const empty = ['lp', 'uc', 'qty', 'target', 'disc'].some(id => $('#' + id).value.trim() === '');
  if (empty || ![lp, uc, qty, t, d, lp * qty, uc * qty].every(Number.isFinite) ||
      lp <= 0 || uc < 0 || qty < 1 || !Number.isInteger(qty) || t < 0 || t > .9 ||
      d < 0 || d > .6) {
    $('#simulation').innerHTML = ('<p class="danger">Enter valid positive prices, an integer quantity and a ' +
      'target from 0–90%.</p>');
    return;
  }
  let n = lp * qty * (1 - d), c = uc * qty, m = margin(n, c), limit = 100 * (1 - uc / (lp * (1 - t))), pass = m
    >= t * 100;
  $('#simulation').innerHTML = '<span class="tag ' + (pass ? '': 'risk') + '">' + (pass ? 'Meets target':
    'Margin risk') + '</span><div class="result"><div><div class="muted">Net revenue</div><div class="big">' +
  cash(n) + ('</div><span class="muted">SAR</span></div><div><div class="muted">Gross ' +
    'profit</div><div class="big ') + (n - c < 0 ? 'danger': 'accent') +
  '">' + cash(n - c) + ('</div><span class="muted">SAR</span></div><div><div class="muted">Gross ' +
    'margin</div><div class="big ') + (pass ? 'accent': 'danger') +
  '">' + pct(m) + '</div></div><div><div class="muted">Maximum discount</div><div class="big">' + (limit < 0 ?
    'N/A': pct(limit)) + '</div></div></div><div class="note">' +
  (limit < 0 ? 'Target margin cannot be reached at current list price.': pass ?
    'Proposed quote meets the specified margin target.': 'Reduce the discount to ' +
    pct(limit) + ' or less to meet the target.') +
    '</div><div class="muted" style="margin-top:12px">Minimum net unit price: ' + fmt(uc / (1 - t)) +
  ' SAR</div>'
}

function portfolio(a) {
  let w = a.filter(x => x.stage === 'Won'), rows = group(w, 'product').map(([n, z]) => [n, z[0].family, sum(z,
    'net'), sum(z, 'cost')]).sort((a,
    b) => (b[2] - b[3]) - (a[2] - a[3])), sectors = group(w, 'sector').map(([n, z]) => [n, sum(z, 'net')]).sort((a,
    b) => b[1] - a[1]), clients = group(w,
    'customer').map(([n, z]) => [n, z[0].sector, sum(z, 'net'), sum(z, 'cost')]).sort((a, b) => b[2] - a[2]);
  return '<div class="grid">' + card('Product profitability', 'Gross profit ranked by product', ranks(rows.map(r =>
    [r[0], Math.max(0,
    r[2] - r[3])]), sum(rows, r => Math.max(0, r[2] - r[3])))) + card('Sector mix', 'Share of net revenue',
    ranks(sectors, sum(w, 'net'))) + '</div>' +
  card('Product performance', 'Realized commercial metrics', table(['Product', 'Family', 'Revenue (SAR)',
    'Profit (SAR)', 'Margin'],
    rows.map(r => [r[0], r[1], fmt(r[2]), fmt(r[2] - r[3]), pct(margin(r[2], r[3]))]))) + card(
    'Customer segments', 'Top customers by realized revenue',
    table(['Customer', 'Sector', 'Revenue (SAR)', 'Margin'], clients.map(r => [r[0], r[1], fmt(r[2]), pct(margin(r[2],
    r[3]))])))
}

function pipeline(a) {
  let o = a.filter(x => x.stage === 'Open'), risk = o.filter(x => margin(x.net, x.cost) < 20), top = [...o].sort((a,
    b) => b.net - a.net);
  return '<div class="kpis">' + kpi('Open opportunities', o.length, 'Selected period') + kpi('Pipeline value',
    cash(sum(o, 'net')) + ' SAR',
    'Unweighted quoted value') + kpi('At-risk deals', risk.length, 'Below 20% gross margin') + kpi(
    'At-risk value', cash(sum(risk,
    'net')) + ' SAR', 'Requires pricing review') + '</div>' + card('Opportunity register',
    'All open opportunities, highest quoted value first',
    table(['Opportunity', 'Customer / product', 'Net value (SAR)', 'Discount', 'Margin', 'Risk'], top.map(x => [
    'OP-' + String(x.id).padStart(4,
    '0'), x.customer + ' · ' + x.product, fmt(x.net), pct(x.discount * 100), pct(margin(x.net, x.cost)),
    '<span class="tag ' + (margin(x.net,
    x.cost) < 20 ? 'risk': '') + '">' + (margin(x.net, x.cost) < 20 ? 'Review': 'On target') + '</span>'])))
}

function dataPage() {
  return '<div class="grid">' + card('Relational model', 'SQLite · normalized source database', (
    '<div class="rank"><div class="note">customers (15) → opportunities (3,600) ← ' +
    'products (8)</div><p>Each opportunity links to one customer and one product. ' +
    'Foreign keys, constraints, indexes and analytical views establish a ' +
    'reproducible source model.</p></div>')) +
  card('Project files', 'Download the underlying database and SQL', (
    '<div class="links"><a href="commercialiq.sqlite" download>SQLite database ' +
    '(.sqlite)</a><a href="schema.sql" download>Database schema (.sql)</a><a ' +
    'href="analytics.sql" download>Analytical queries (.sql)</a><a href="data.json" ' +
    'download>Extracted dataset (.json)</a></div>')) +
  '</div>' + card('Example analytical query', 'Monthly revenue from won opportunities', (
    '<pre>SELECT year, month, SUM(net) AS revenue,\n       SUM(net - cost) AS ' +
    'gross_profit\nFROM commercial_lines\nWHERE stage = \'Won\'\nGROUP BY year, month\n' +
    'ORDER BY year, month;</pre>')) +
  card('Scope and assumptions', 'Portfolio demonstration, not a production pricing engine', (
    '<p>The SQLite source contains fictional industrial transactions. Dashboard ' +
    'filters process the exported relational view locally in the browser. SQL ' +
    'Studio executes queries against an in-memory SQLite copy. Forecasting and the ' +
    'regularized logistic regression model are local demonstration algorithms; no ' +
    'private business data, external data feeds or external AI service are used. ' +
    'Pricing flags use a fixed 20% illustrative gross margin threshold. Gross ' +
    'margin excludes overhead and taxes.</p>'))
}

function render() {
  cancelSQL();
  let sector = $('#sector').value, period = $('#period').value, year = Number($('#year').value);
  shown = data.filter(x => x.year === year && (sector === 'all' || x.sector === sector) && (period === 'all' ||
    Math.ceil(x.month / 3) === Number(period)));
  $('#heading').textContent = labels[page][0];
  $('#subtitle').textContent = labels[page][1];
  $('#crumb').textContent = labels[page][0];
  $('#content').innerHTML = ({
    overview: () => overview(shown), pricing, portfolio: () => portfolio(shown), pipeline: () => pipeline(shown),
      data: dataPage, forecast: () => forecastPage(shown),
    optimize: optimizerPage, insights: () => insightsPage(shown, data), sql: sqlPage, reports: () => reportsPage(shown)
    })[page]();
  $('.filters').style.visibility = ['pricing', 'data', 'optimize', 'sql'].includes(page) ? 'hidden': 'visible';
  if (page === 'pricing') {
    document.querySelectorAll('#content input').forEach(x => x.addEventListener('input', simulate));
    $('#reset').onclick = () => render();
    simulate();
  }
  if (page === 'forecast') wireForecast(shown);
  if (page === 'optimize') wireOptimizer();
  if (page === 'sql') wireSQL();
  if (page === 'reports') wireReports(shown)
}

function csv() {
  let a = shown, keys = Object.keys(data[0] || {
    }), escape = v => '"' + String(v ?? '').replaceAll('"', '""') + '"', body = [keys.join(','), ...a.map(x =>
    keys.map(k => escape(x[k])).join(','))].join('\n'),
  url = URL.createObjectURL(new Blob([body], {
    type: 'text/csv;charset=utf-8'
    })), link = document.createElement('a');
  link.href = url;
  link.download = 'commercialiq-filtered.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
async function start() {
  try {
    let res = await fetch('data.json?v=20261227-2');
    if (!res.ok) throw Error('Data unavailable');
    data = await res.json();
    for (let s of [...new Set(data.map(x => x.sector))].sort()) {
      let opt = document.createElement('option');
      opt.value = s;
      opt.textContent = s;
      $('#sector').appendChild(opt)
    }
    document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
      page = b.dataset.page;
      document.querySelectorAll('nav button').forEach(z => z.classList.toggle('active', z === b));
      render();
      });
    $('#sector').onchange = render;
    $('#period').onchange = render;
    $('#year').onchange = render;
    $('#export').onclick = csv;
    render();
  } catch (e) {
    $('#content').textContent = 'Unable to load the demonstration dataset. Please refresh.';
    console.error(e)
  }
}
start();
