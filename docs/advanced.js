'use strict';
// All models use fictional data. These functions are deterministic and independently testable.
const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const avg = x => x.length ? x.reduce((s, v) => s + v, 0) / x.length: 0;
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

function monthlyPoints(rows) {
  return Array.from({
    length: 36
    }, (_, i) => sum(rows.filter(x => x.stage === 'Won' && x.period_index === i + 1), 'net'));
}

function forecastPage() {
  return ('<div class="note">36 months of fictional history, 2024–2026. Sector filter ' +
    'applies; year and quarter do not.</div><div id="forecastResults" ' +
    'style="margin-top:16px"></div>');
}

function dateLabel(i) {
  return monthNames[i % 12] + ' ' + (2024 + Math.floor(i / 12));
}

function forecastGraph(points, f) {
  const all = [...points, ...f.future], max = Math.max(1, ...all, ...f.predicted);
  const W = 780, H = 240, x = i => 58 + i * (W - 82) / 38, y = v => H - 32 - v / max * (H - 53);
  const poly = (vals, offset) => vals.map((n, i) => x(i + offset) + ',' + y(n)).join(' ');
  return ('<div class="legend"><span>Historical revenue · teal</span><span>Backtest · ' +
    'orange</span><span>2027 forecast · blue</span></div>') +
  '<svg class="forecast-chart" viewBox="0 0 ' + W + ' ' + H +
    '" role="img" aria-label="36-month historical revenue and three-month forecast">' +
  [0, .25, .5, .75, 1].map(v => '<line x1="58" x2="756" y1="' + y(v * max) + '" y2="' + y(v * max) +
    '" stroke="#304056"/><text x="0" y="' + (y(v * max) +
    4) + '" fill="#9badc4" font-size="11">' + cash(v * max) + '</text>').join('') + '<rect x="' + x(30) +
    '" y="8" width="' + (x(35) - x(30)) + '" height="200" fill="#f6bb77" opacity=".08"/>' +
  '<polyline points="' + poly(points, 0) + '" stroke="#39dfc4" stroke-width="3" fill="none"/>' +
    '<polyline points="' + poly(f.predicted,
    30) + '" stroke="#f6bb77" stroke-dasharray="4 4" stroke-width="2" fill="none"/>' + '<polyline points="' +
    poly([points[35], ...f.future],
    35) + '" stroke="#72a8ff" stroke-dasharray="7 5" stroke-width="3" fill="none"/>' + all.map((n, i) =>
    '<circle cx="' + x(i) + '" cy="' + y(n) + '" r="2.8" fill="' +
    (i < 36 ? '#39dfc4': '#72a8ff') + '"><title>' + dateLabel(i) + ': ' + fmt(n) + ' SAR</title></circle>' + (i
    % 6 === 0 ? '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle" fill="#9badc4" font-size="10">'
    +
    dateLabel(i) + '</text>': '')).join('') + '</svg>';
}

function wireForecast() {
  const sector = $('#sector').value;
  const points = monthlyPoints(data.filter(x => sector === 'all' || x.sector === sector));
  const f = forecastModel(points);
  $('#forecastResults').innerHTML = '<div class="kpis">' + kpi('Next 3 months', cash(sum(f.future, x => x)) +
    ' SAR', 'Jan–Mar 2027 forecast') +
  kpi('Backtest WAPE', f.wape === null ? 'N/A': pct(f.wape), 'Jul–Dec 2026') + kpi('Naive WAPE', f.baseWape ===
    null ? 'N/A': pct(f.baseWape),
    'Last-month reference') + kpi('Backtest RMSE', cash(f.rmse) + ' SAR', 'Lower is better') + '</div>' + card(
    'Revenue outlook', modelNames[f.method] +
    ' · 36 months of history', forecastGraph(points, f)) + '<div class="grid">' + card('Backtest evaluation',
    'Six rolling one-month forecasts · Jul–Dec 2026',
    table(['Month', 'Actual (SAR)', 'Forecast (SAR)', 'Error (SAR)'], f.observed.map((v, i) => [dateLabel(30 + i),
    fmt(v), fmt(f.predicted[i]),
    fmt(v - f.predicted[i])]))) + card('Model selection', 'Rolling validation · Jul 2025–Jun 2026', table([
    'Model', 'MAE (SAR)',
    'Selected'], f.choices.map(x => [modelNames[x.method], fmt(x.mae), x.method === f.method ? 'Selected': '—'])))
    + '</div>' + card('Horizon evaluation', 'Fixed-origin forecasts for one, two and three months',
    table(['Horizon', 'Forecasts', 'WAPE', 'Naive WAPE'], f.horizons.map(row => [
      row.horizon + ' month(s)', row.count, row.wape === null ? 'N/A' : pct(row.wape),
      row.baseline === null ? 'N/A' : pct(row.baseline)
    ]))) + card('Forecast details',
    'Refitted using all 36 months', table(['Month', 'Forecast (SAR)'], f.future.map((v, i) => [dateLabel(36 + i),
    fmt(v)]))) + '<p>All observations are synthetic. Nine methods are compared on earlier rolling validation. ' +
    'July–December 2026 is a retrospective backtest previously reviewed during development, ' +
    'not a new independent test. Real-market validation is required.</p>';
}

function scenarioModel(p, d) {
  let price = p.list * (1 - d / 100), base = p.list * (1 - p.base / 100), qty = p.volume * Math.pow(price / base,
    - p.elasticity), rev = qty * price, profit = qty * (price - p.cost),
  m = margin(price, p.cost);
  return {
    d, price, qty, rev, profit, m, valid: m + 1e-8 >= p.target && d <= p.max + 1e-8
  };
}

function optimizeModel(p) {
  let candidates = [];
  for (let d = 0;
    d <= p.max + 1e-9;
    d += .5) candidates.push(scenarioModel(p, d));
  if (p.max % 0.5 !== 0) candidates.push(scenarioModel(p, p.max));
  return candidates.filter(r => r.valid).sort((a, b) => b.profit - a.profit)[0] || null
}

function optimizerPage() {
  return '<div class="grid">' + card('Commercial assumptions', 'All editable · per-unit economics', (
    '<div class="controls"><label>List price (SAR)<input id="o-list" type="number" ' +
    'min="1" value="12000"></label><label>Unit cost (SAR)<input id="o-cost" ' +
    'type="number" min="0" value="6800"></label><label>Baseline demand ' +
    '(units)<input id="o-volume" type="number" min="1" value="100"></label><label>' +
    'Baseline discount (%)<input id="o-base" type="number" min="0" max="90" ' +
    'value="15"></label><label>Price elasticity (assumed)<input id="o-elasticity" ' +
    'type="number" min="0" max="5" step=".1" value="1.8"></label><label>Target ' +
    'margin (%)<input id="o-target" type="number" min="0" max="90" value="20">' +
    '</label><label>Maximum discount (%)<input id="o-max" type="number" min="0" ' +
    'max="90" value="40"></label></div><p class="muted" style="margin-top:12px">' +
    'Demand changes with price using a constant-elasticity assumption. The model ' +
    'searches discount increments of 0.5 percentage points and enforces both ' +
    'constraints.</p>')) +
  card('Recommended price', 'Maximum modeled gross profit among feasible discounts',
    '<div id="optresult"></div>') + '</div>' + card('Scenario comparison',
    'Compare two custom discounts against baseline and optimized case', (
    '<div class="controls scenario-controls"><label>Scenario A discount (%)<input ' +
    'id="o-a" type="number" min="0" max="90" value="10"></label><label>Scenario B ' +
    'discount (%)<input id="o-b" type="number" min="0" max="90" value="25"></label>' +
    '</div><div id="scenarioresult" style="margin-top:15px"></div><button ' +
    'id="scenarioexport" class="outline" style="margin-top:16px">Download scenarios ' +
    'CSV</button>')) +
  card('Model limitations', 'What the recommendation means', (
    '<p>This is conditional optimization, not a predicted market response. ' +
    'Elasticity is an explicit hypothetical input; no causal estimate is inferred ' +
    'from synthetic sales data. Assumes constant unit cost and unconstrained ' +
    'capacity. Taxes and overhead are excluded.</p>'))
}
let latestScenarios = [];

function wireOptimizer() {
  let ids = ['list', 'cost', 'volume', 'base', 'elasticity', 'target', 'max', 'a', 'b'];
  const calc = () => {
    let p = Object.fromEntries(ids.map(k => [k, Number($('#o-' + k).value)]));
    if (ids.some(k => $('#o-' + k).value === '') || !Object.values(p).every(Number.isFinite) || p.list <= 0 || p.cost
      < 0 || p.volume <= 0 || !Number.isFinite(Math.max(p.list, p.cost) * p.volume * 1e5) ||
      p.elasticity < 0 || p.elasticity > 5 ||
      ['base', 'target', 'max', 'a', 'b'].some(k => p[k] < 0 || p[k] > 90)) {
      $('#optresult').innerHTML = '<p class="danger">Check the input ranges.</p>';
      $('#scenarioresult').innerHTML = '';
      latestScenarios = [];
      $('#scenarioexport').disabled = true;
      return;
    }
    let best = optimizeModel(p), baseline = scenarioModel(p, p.base), rows = [['Baseline', baseline], [
      'Scenario A', scenarioModel(p,
      p.a)], ['Scenario B', scenarioModel(p, p.b)], ...(best ? [['Optimized', best]]: [])];
    latestScenarios = rows;
    $('#scenarioexport').disabled = false;
    $('#optresult').innerHTML = best ? (
      '<span class="tag">Feasible recommendation</span><div class="result"><div><div ' +
      'class="muted">Unit price</div><div class="big accent">') +
    fmt(best.price) + '</div><small>SAR</small></div><div><div class="muted">Discount</div><div class="big">' +
      pct(best.d) + '</div></div><div><div class="muted">Modeled gross profit</div><div class="big">' +
    cash(best.profit) + ('</div><small>SAR</small></div><div><div class="muted">Gross margin</div><div ' +
      'class="big">') + pct(best.m) + '</div></div></div><div class="note">Modeled difference vs baseline: ' +
    fmt(best.profit - baseline.profit) + ' SAR gross profit. Expected units: ' + best.qty.toFixed(1) + '.</div>':
      '<p class="danger">No feasible discount meets the specified constraints.</p>';
    $('#scenarioresult').innerHTML = table(['Scenario', 'Discount', 'Price (SAR)', 'Demand', 'Revenue (SAR)',
      'Gross profit (SAR)',
      'Margin', 'Constraint'], rows.map(([n, r]) => [n, pct(r.d), fmt(r.price), r.qty.toFixed(1), fmt(r.rev),
      fmt(r.profit), pct(r.m),
      '<span class="tag ' + (r.valid ? '': 'risk') + '">' + (r.valid ? 'Feasible': 'Infeasible') + '</span>']))
      + '<div style="margin-top:16px">' + ranks(rows.map(([n,
      r]) => [n, Math.max(0, r.profit)]), Math.max(1, ...rows.map(x => x[1].profit))) + '</div>';
  };
  ids.forEach(k => $('#o-' + k).addEventListener('input', calc));
  $('#scenarioexport').onclick = () => download('commercialiq-scenarios.csv', csvRows([['Scenario', 'Discount %',
    'Unit price SAR',
    'Modeled quantity', 'Revenue SAR', 'Profit SAR', 'Gross margin %', 'Feasible'], ...latestScenarios.map(([n,
    r]) => [n, r.d,
    r.price, r.qty, r.rev, r.profit, r.m, r.valid])]), 'text/csv');
  calc();
}
let cachedML = null;

function insightsPage(a, all) {
  const m = cachedML ||= evaluateML(all), model = m.model, baseline = m.baseline;
  const open = a.filter(x => x.stage === 'Open').map(x => ({
    x, score: scoreDeal(x, m.weights)
    })).sort((a, b) => b.x.net * b.score - a.x.net * a.score);
  const risks = open.filter(({
    x
    }) => margin(x.net, x.cost) < 20);
  const better = model.brier < baseline.brier && model.accuracy > baseline.accuracy;
  return ('<div class="note">Regularized logistic regression, trained on synthetic ' +
    'pre-quote predictors. Results measure simulation performance only.</div>') +
  '<div class="kpis" style="margin-top:16px">' + kpi('Holdout accuracy', pct(model.accuracy * 100), m.test.length
    + ' closed deals · Jul–Dec 2026') +
  kpi('Baseline accuracy', pct(baseline.accuracy * 100), 'Majority-class comparator') + kpi('ROC AUC', model.auc.toFixed(3),
    'Discrimination') +
  kpi('F1 score', model.f1.toFixed(3), 'Precision / recall balance') + '</div>' + '<div class="grid">' + card(
    'Model evaluation',
    'Untouched chronological test period', table(['Metric', 'Logistic model', 'Baseline'], [['Accuracy', pct(model.accuracy
    * 100),
    pct(baseline.accuracy * 100)], ['Brier loss', model.brier.toFixed(3), baseline.brier.toFixed(3)], ['ROC AUC',
    model.auc.toFixed(3),
    baseline.auc.toFixed(3)], ['Precision', pct(model.precision * 100), pct(baseline.precision * 100)], [
    'Recall', pct(model.recall * 100),
    pct(baseline.recall * 100)]])) + card('Decision guidance', 'Review aids, not automated approvals', insight(
    '◇', better ? 'Model outperforms reference on this simulation': 'Model has not surpassed the reference',
    'External validation is required before operational use.') + insight('!', risks.length +
    ' margin-risk opportunities', cash(sum(risks,
    z => z.x.net)) + ' SAR quoted value · review margin.') + insight('◎', 'Temporal evaluation', m.train.length
    + ' training · ' + m.validation.length +
    ' validation · ' + m.test.length + ' test records.')) + '</div>' + '<div class="grid">' + card(
    'Model drivers', 'Standardized logistic coefficients; direction, not causality',
    table(['Feature', 'Coefficient'], featureNames.map((n, i) => [n, m.weights[i + 1].toFixed(3)]))) + card(
    'Confusion matrix', 'Threshold 0.50 · holdout',
    table(['Actual / predicted', 'Won', 'Lost'], [['Won', model.tp, model.fn], ['Lost', model.fp, model.tn]])) +
    '</div>' + card('Opportunity intelligence',
    'Top 20 open deals · ranked by score-weighted quote value', table(['Customer', 'Product', 'Quote (SAR)',
    'Win propensity',
    'Score-weighted value (SAR)', 'Margin'], open.slice(0, 20).map(({
    x, score
    }) => [x.customer, x.product, fmt(x.net), pct(score * 100), fmt(score * x.net), pct(margin(x.net, x.cost))])))
    + ('<p>Training: 2024–2025. Regularization selected Jan–Jun 2026; final evaluation ' +
    'Jul–Dec 2026. Predictors and win/loss relationships are deliberately ' +
    'simulated; coefficients do not establish real market effects.</p>');
}

const templates = {
  revenue: ('SELECT year, month, ROUND(SUM(net),2) AS revenue, ROUND(SUM(net-cost),2) AS ' +
    'gross_profit\nFROM commercial_lines\nWHERE stage = \'Won\'\nGROUP BY year, month ' +
    'ORDER BY year, month;'),
  margin: ('SELECT product, ROUND(SUM(net),2) AS revenue,\n' +
    'ROUND(100.0*SUM(net-cost)/SUM(net),2) AS margin_pct\nFROM commercial_lines ' +
    'WHERE stage = \'Won\'\nGROUP BY product ORDER BY margin_pct DESC;'),
  risk: ('SELECT id, customer, product, ROUND(net,2) AS quote,\n' +
    'ROUND(100.0*(net-cost)/net,2) AS margin_pct\nFROM commercial_lines WHERE stage ' +
    '= \'Open\'\nAND (net-cost)/net < 0.20 ORDER BY quote DESC;'),
  schema: ('SELECT name, type, sql FROM sqlite_master WHERE type IN (\'table\',\'view\') ORDER ' +
    'BY type,name;')
};
let activeWorker = null;
let activeTimer = null;
let lastSQLResult = null;

function cancelSQL() {
  if (activeTimer !== null) clearTimeout(activeTimer);
  activeTimer = null;
  activeWorker?.terminate();
  activeWorker = null;
  lastSQLResult = null;
}

function sqlPage() {
  return '<div class="grid sql-grid">' + card('SQL workspace', 'Local SQLite WebAssembly · actual SQL execution', (
    '<div class="sql-actions"><label>Example query<select id="sqltemplate"><option ' +
    'value="revenue">Monthly revenue</option><option value="margin">Product ' +
    'margins</option><option value="risk">Margin-risk deals</option><option ' +
    'value="schema">Inspect schema</option></select></label><button id="runSQL" ' +
    'class="solid">Run query</button></div><label class="sql-label" for="sqltext">' +
    'SQL statement</label><textarea id="sqltext" spellcheck="false">') +
    esc(templates.revenue) + ('</textarea><p class="muted">SELECT, WITH or EXPLAIN QUERY PLAN. Maximum 500 ' +
    'rows; a 10-second execution limit protects the browser. Each query opens a ' +
    'fresh read-only copy.</p>')) +
  card('Database explorer', '3 tables · 2 views', (
    '<div class="schema-list"><div><strong>customers</strong><small>id · name · ' +
    'sector · region</small></div><div><strong>products</strong><small>id · name · ' +
    'family · list_price · unit_cost</small></div><div><strong>' +
    'opportunities</strong><small>id · year · month · customer_id · product_id · ' +
    'quantity · discount · competition · lead_days · relationship · stage</small>' +
    '</div><div><strong>commercial_lines</strong><small>Joined analytical ' +
    'view</small></div><div><strong>realized_performance</strong><small>Monthly ' +
    'revenue and profit view</small></div></div>')) +
  '</div>' + card('Query results', 'Live output from the SQLite engine', (
    '<div id="sqlstatus" class="muted" role="status">Run a query to see ' +
    'results.</div><div id="sqlresults" style="margin-top:12px"></div><button ' +
    'class="outline" id="sqlExport" style="margin-top:14px" disabled>Download ' +
    'result CSV</button>'))
}

function wireSQL() {
  lastSQLResult = null;
  $('#sqltemplate').onchange = () => $('#sqltext').value = templates[$('#sqltemplate').value];
  $('#runSQL').onclick = () => {
    cancelSQL();
    let worker = new Worker('sql-worker.js?v=20261227-2');
    activeWorker = worker;
    const status = $('#sqlstatus'), result = $('#sqlresults'), button = $('#runSQL'), exporter = $('#sqlExport');
    status.textContent = 'Executing SQLite query…';
    result.innerHTML = '';
    button.disabled = true;
    exporter.disabled = true;
    lastSQLResult = null;
    const finish = () => {
      clearTimeout(timer);
      activeTimer = null;
      worker.terminate();
      if (activeWorker === worker) activeWorker = null;
      button.disabled = false
    };
    const timer = setTimeout(() => {
      finish();
      status.textContent = 'Query exceeded the 10-second limit. Try a more selective query.'
      }, 10000);
    activeTimer = timer;
    worker.onmessage = ({ data: r }) => {
      if (activeWorker !== worker) return;
      finish();
      if (r.error) {
        status.textContent = 'SQL error: ' + r.error;
        return;
      }
      lastSQLResult = r;
      status.textContent = r.rows.length + ' rows · ' + r.ms + ' ms' + (r.truncated ? ' · truncated to 500 rows':
        '');
      result.innerHTML = table(r.columns.map(esc), r.rows.map(row => row.map(v => esc(v === null ? 'NULL': v))));
      exporter.disabled = false
    };
    worker.onerror = () => {
      if (activeWorker !== worker) return;
      finish();
      status.textContent = 'SQLite engine failed to initialize. Refresh and try again.'
    };
    worker.postMessage({
      query: $('#sqltext').value
      })
  };
  $('#sqlExport').onclick = () => {
    if (lastSQLResult) download('commercialiq-query-results.csv', csvRows([lastSQLResult.columns, ...lastSQLResult.rows]),
      'text/csv')
  };
  $('#runSQL').click();
}

function csvRows(rows) {
  return rows.map(r => r.map(v => '"' + String(v ?? '').replaceAll('"', '""') + '"').join(',')).join('\n')
}

function download(name, body, type) {
  let u = URL.createObjectURL(new Blob([body], {
    type
    })), a = document.createElement('a');
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000)
}

function reportMetrics(a) {
  let w = a.filter(x => x.stage === 'Won'), o = a.filter(x => x.stage === 'Open'), l = a.filter(x => x.stage ===
    'Lost'), r = sum(w, 'net'), c = sum(w,
    'cost');
  return {
    revenue: r, profit: r - c, margin: margin(r, c), pipeline: sum(o, 'net'), winrate: w.length + l.length ? 100
      * w.length / (w.length + l.length): 0,
    won: w.length, open: o.length, risk: o.filter(x => margin(x.net, x.cost) < 20)
  }
}

function reportHTML(a) {
  const m = reportMetrics(a), scope = ($('#sector').value === 'all' ? 'All sectors': $('#sector').value) + ' · '
    + ($('#period').value === 'all' ? 'Full year ' +
    $('#year').value: 'Q' + $('#period').value + ' ' + $('#year').value), sectors = group(a.filter(x => x.stage
    === 'Won'), 'sector').map(([n,
    v]) => [n, sum(v, 'net'), sum(v, x => x.net - x.cost)]).sort((a, b) => b[1] - a[1]);
  const trow = r => '<tr>' + r.map(x => '<td>' + esc(x) + '</td>').join('') + '</tr>';
  return ('<!doctype html><html lang="en"><meta charset="utf-8"><title>CommercialIQ ' +
    'executive report</title><style>body{font:15px/1.55 ' +
    'system-ui;color:#132337;margin:45px auto;max-width:900px;padding:20px}h1{font-' +
    'size:36px;margin:0}h2{border-bottom:2px solid ' +
    '#199b89;padding-bottom:8px;margin-top:32px}.scope{color:#546479}.grid{display:' +
    'grid;grid-template-columns:repeat(3,1fr);gap:12px}.metric{border:1px solid ' +
    '#c8d5df;padding:16px;border-radius:8px}.metric ' +
    'strong{display:block;font-size:24px;color:#116d62}table{border-collapse:collap' +
    'se;width:100%}td,th{border-bottom:1px solid ' +
    '#dbe4eb;padding:10px;text-align:left}th{background:#eaf4f4}footer{margin-top:3' +
    '6px;color:#546479}@media print{body{margin:0;max-width:none;padding:0}.metric{' +
    'break-inside:avoid}h2{break-after:avoid}}</style><body><div ' +
    'style="color:#118c7e;font-weight:700;letter-spacing:1px">COMMERCIALIQ</div><h1>' +
    'Executive commercial report</h1><p class="scope">') +
  esc(scope) + ' · Illustrative industrial data</p><div class="grid">' + [['Revenue', fmt(m.revenue) + ' SAR'],
    ['Gross profit', fmt(m.profit) +
    ' SAR'], ['Gross margin', pct(m.margin)], ['Open pipeline', fmt(m.pipeline) + ' SAR'], ['Win rate', pct(m.winrate)],
    ['Risk opportunities',
    m.risk.length]].map(([k, v]) => '<div class="metric">' + esc(k) + '<strong>' + esc(v) + '</strong></div>').join(
    '') + ('</div><h2>Revenue by sector</h2><table><tr><th>Sector</th><th>Revenue ' +
    '(SAR)</th><th>Gross profit (SAR)</th></tr>') +
  sectors.map(x => trow([x[0], fmt(x[1]), fmt(x[2])])).join('') +
    '</table><h2>Commercial actions</h2><p>Review ' + m.risk.length +
    ' open opportunities below the illustrative 20% target margin, representing ' +
  fmt(sum(m.risk, 'net')) + (' SAR of quoted value.</p><table><tr><th>Customer</th><th>Product</th><th>Quote ' +
    '(SAR)</th><th>Margin</th></tr>') +
  m.risk.sort((a, b) => b.net - a.net).slice(0, 10).map(x => trow([x.customer, x.product, fmt(x.net), pct(margin(x.net,
    x.cost))])).join('') +
  ('</table><h2>Methodology</h2><p>Realized metrics include won opportunities ' +
    'only; pipeline includes open opportunities only. Win rate = won / (won + ' +
    'lost). Gross margin excludes overhead, taxes and financing. All source records ' +
    'are synthetic. No company or customer data is represented.</p><footer>' +
    'Portfolio concept · Hala Alamro · CommercialIQ</footer></body></html>');
}

function reportsPage(a) {
  let m = reportMetrics(a);
  return '<div class="kpis">' + kpi('Net revenue', cash(m.revenue) + ' SAR', 'Selected scope') + kpi(
    'Gross profit', cash(m.profit) + ' SAR',
    'Realized') + kpi('Gross margin', pct(m.margin), 'Realized') + kpi('Risk opportunities', m.risk.length,
    'Open · below 20%') + '</div><div class="grid">' +
  card('Executive report', 'Formatted report, generated from current filters', (
    '<p>Includes a KPI summary, revenue by sector, top risk opportunities and ' +
    'methodology. Download the standalone HTML report and open it in any browser. ' +
    'Use your browser’s Print / Save PDF option to create a PDF.</p><div ' +
    'class="reportbuttons"><button class="solid" id="reportDownload">Download ' +
    'executive report</button><button class="outline" id="reportCSV">Download KPI ' +
    'CSV</button></div>')) +
  card('Report scope', 'Filters apply immediately', '<div class="note">' + esc($('#sector').value === 'all' ?
    'All sectors': $('#sector').value) +
    ' · ' + esc($('#period').value === 'all' ? 'Full year ' + $('#year').value: 'Q' + $('#period').value + ' ' +
    $('#year').value) + '</div><div class="insight"><div class="signal">▤</div><div><strong>' +
    a.length + ' source opportunities</strong><p>' + m.won + ' won · ' + m.open + ' open</p></div></div>') +
    '</div>' + card('Preview: top margin risks',
    'Highest value open opportunities below target', table(['Customer', 'Product', 'Quote (SAR)', 'Margin'], m.risk.sort((a,
    b) => b.net - a.net).slice(0,
    8).map(x => [x.customer, x.product, fmt(x.net), pct(margin(x.net, x.cost))])))
}

function wireReports(a) {
  $('#reportDownload').onclick = () => download('CommercialIQ_Executive_Report.html', reportHTML(a),
    'text/html;charset=utf-8');
  $('#reportCSV').onclick = () => {
    let m = reportMetrics(a);
    download('CommercialIQ_KPIs.csv', csvRows([['KPI', 'Value'], ['Net revenue SAR', m.revenue], [
      'Gross profit SAR', m.profit],
      ['Gross margin %', m.margin], ['Pipeline SAR', m.pipeline], ['Win rate %', m.winrate], [
      'Margin risk count', m.risk.length]]),
      'text/csv')
  }
}
