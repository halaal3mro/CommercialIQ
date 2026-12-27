'use strict';

// Forecasting: chronological rolling validation and a separate six-month backtest.
const modelNames = {
  naive: 'Last month',
  mean: '3-month moving average',
  trend: 'Linear trend',
  seasonal: 'Seasonal naive',
  seasonalTrend: 'Seasonal trend',
  annualMean: '12-month moving average',
  exponential: 'Exponential smoothing',
  harmonic: 'Regularized seasonal regression',
  blend: 'Seasonal and recent-level ensemble',
};

function predict(history, method, horizon = 1) {
  const n = history.length;
  if (method === 'naive') return history.at(-1) || 0;
  if (method === 'mean') return avg(history.slice(-3));
  if (method === 'annualMean') return avg(history.slice(-12));
  if (method === 'exponential') {
    return history.slice(1).reduce((level, y) => .25 * y + .75 * level, history[0]);
  }
  if (method === 'harmonic') return seasonalRegression(history, horizon);
  if (method === 'blend') {
    const seasonal = predict(history, 'seasonal', horizon);
    const recent = predict(history, 'mean', horizon);
    return (seasonal + recent) / 2;
  }
  if (method.startsWith('seasonal') && n >= 12) {
    const trend = method === 'seasonalTrend' && n >= 24
      ? (avg(history.slice(-12)) - avg(history.slice(-24, -12))) : 0;
    return Math.max(0, history[n - 12 + (horizon - 1) % 12] + trend);
  }
  const xm = (n - 1) / 2;
  const ym = avg(history);
  let den = 0, num = 0;
  history.forEach((y, i) => {
    den += (i - xm) ** 2;
    num += (i - xm) * (y - ym);
  });
  return Math.max(0, ym + (den ? num / den : 0) * (n - 1 + horizon - xm));
}

// Stable low-dimensional regression: intercept, trend, and annual sine/cosine.
function seasonalRegression(history, horizon) {
  const n = history.length;
  const row = i => [1, (i - (n - 1) / 2) / 12,
    Math.sin(2 * Math.PI * i / 12), Math.cos(2 * Math.PI * i / 12)];
  const matrix = Array.from({ length: 4 }, () => Array(5).fill(0));
  history.forEach((y, i) => {
    const x = row(i);
    for (let j = 0; j < 4; j++) {
      for (let k = 0; k < 4; k++) matrix[j][k] += x[j] * x[k];
      matrix[j][4] += x[j] * y;
    }
  });
  // Fixed regularization dampens trend and seasonal coefficients on a short history.
  for (let j = 1; j < 4; j++) matrix[j][j] += 2;
  for (let j = 0; j < 4; j++) {
    const scale = matrix[j][j];
    matrix[j] = matrix[j].map(value => value / scale);
    for (let i = 0; i < 4; i++) {
      if (i === j) continue;
      const factor = matrix[i][j];
      matrix[i] = matrix[i].map((value, k) => value - factor * matrix[j][k]);
    }
  }
  return Math.max(0, row(n - 1 + horizon).reduce((s, x, j) => s + x * matrix[j][4], 0));
}

function forecastModel(points) {
  const n = points.length;
  const split = n - 6;
  const firstValidation = n >= 36 ? 18 : 4;
  const choices = Object.keys(modelNames)
    .filter(m => !m.startsWith('seasonal') || n >= 36)
    .map(method => ({
      method,
      mae: avg(points.slice(firstValidation, split).map((y, j) => {
        const i = firstValidation + j;
        return Math.abs(y - predict(points.slice(0, i), method));
      })),
    }))
    .sort((a, b) => a.mae - b.mae);
  const method = choices[0].method;
  const observed = points.slice(split);
  const predicted = observed.map((_, i) => predict(points.slice(0, split + i), method));
  const errors = observed.map((y, i) => y - predicted[i]);
  const mae = avg(errors.map(Math.abs));
  const rmse = Math.sqrt(avg(errors.map(x => x * x)));
  const denominator = observed.reduce((s, x) => s + x, 0);
  const wape = denominator ? 100 * errors.reduce((s, x) => s + Math.abs(x), 0) / denominator : null;
  const naiveErrors = observed.map((y, i) => Math.abs(y - points[split + i - 1]));
  const baseWape = denominator ? 100 * naiveErrors.reduce((s, x) => s + x, 0) / denominator : null;
  const future = [1, 2, 3].map(h => predict(points, method, h));
  // Evaluate each future horizon without using any observations beyond the origin.
  const horizons = [1, 2, 3].map(horizon => {
    const origins = Array.from({ length: 7 - horizon }, (_, i) => split + i);
    const actual = origins.map(origin => points[origin + horizon - 1]);
    const errors = origins.map((origin, i) =>
      Math.abs(actual[i] - predict(points.slice(0, origin), method, horizon))
    );
    const naiveErrors = origins.map((origin, i) => Math.abs(actual[i] - points[origin - 1]));
    const total = actual.reduce((sum, value) => sum + value, 0);
    return {
      horizon,
      count: origins.length,
      wape: total ? 100 * errors.reduce((s, e) => s + e, 0) / total : null,
      baseline: total ? 100 * naiveErrors.reduce((s, e) => s + e, 0) / total : null
    };
  });
  return { method, choices, observed, predicted, mae, rmse, wape, baseWape, future, horizons };
}

// The feature vector uses quote-time values only; the target is excluded.
const featureNames = ['Discount', 'Log quantity', 'Competitive intensity', 'Lead time', 'Relationship strength'];
function features(row) {
  return [1, (row.discount - 0.18) / 0.1, (Math.log1p(row.quantity) - 3) / 0.7,
    (row.competition - 3) / 1.4, (row.lead_days - 45) / 24, (row.relationship - 3) / 1.4];
}

const sigmoid = x => 1 / (1 + Math.exp(-Math.max(-35, Math.min(35, x))));
function scoreDeal(row, weights) {
  return sigmoid(features(row).reduce((s, x, i) => s + x * weights[i], 0));
}

function trainLogistic(rows, penalty = .01) {
  const samples = rows.map(row => ({ x: features(row), y: +(row.stage === 'Won') }));
  const weights = Array(6).fill(0);
  for (let epoch = 0; epoch < 350; epoch++) {
    const grad = weights.map(() => 0);
    for (const { x, y } of samples) {
      const p = sigmoid(x.reduce((s, v, i) => s + v * weights[i], 0));
      x.forEach((v, i) => { grad[i] += (p - y) * v; });
    }
    weights.forEach((w, i) => {
      weights[i] -= .18 * (grad[i] / samples.length + (i ? penalty * w : 0));
    });
  }
  return weights;
}

function metrics(scores) {
  const accuracy = avg(scores.map(([p, y]) => +((p >= .5) === Boolean(y))));
  const brier = avg(scores.map(([p, y]) => (p - y) ** 2));
  const tp = scores.filter(([p, y]) => p >= .5 && y).length;
  const fp = scores.filter(([p, y]) => p >= .5 && !y).length;
  const fn = scores.filter(([p, y]) => p < .5 && y).length;
  const tn = scores.length - tp - fp - fn;
  const precision = tp / Math.max(1, tp + fp), recall = tp / Math.max(1, tp + fn);
  // Pairwise AUC with half credit for ties.
  const pos = scores.filter(x => x[1]).map(x => x[0]);
  const neg = scores.filter(x => !x[1]).map(x => x[0]);
  let wins = 0;
  for (const p of pos) for (const n of neg) wins += p > n ? 1 : p === n ? .5 : 0;
  return { accuracy, brier, precision, recall, f1: 2 * precision * recall / Math.max(1e-12, precision + recall),
    auc: wins / Math.max(1, pos.length * neg.length), tp, fp, fn, tn };
}

function evaluateML(all) {
  const closed = all.filter(x => x.stage !== 'Open');
  const train = closed.filter(x => x.period_index <= 24);
  const validation = closed.filter(x => x.period_index > 24 && x.period_index <= 30);
  const test = closed.filter(x => x.period_index > 30);
  const scored = (rows, weights) => rows.map(x => [scoreDeal(x, weights), +(x.stage === 'Won')]);
  const trials = [.001, .01, .1].map(penalty => ({
    penalty, brier: metrics(scored(validation, trainLogistic(train, penalty))).brier,
  })).sort((a, b) => a.brier - b.brier);
  const weights = trainLogistic([...train, ...validation], trials[0].penalty);
  const baselineRate = avg([...train, ...validation].map(x => +(x.stage === 'Won')));
  const model = metrics(scored(test, weights));
  const baseline = metrics(test.map(x => [baselineRate, +(x.stage === 'Won')]));
  // Holdout is never used for selection; it is available only for reporting.
  return { train, validation, test, model, baseline, weights, penalty: trials[0].penalty };
}
