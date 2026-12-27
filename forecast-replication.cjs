'use strict';

// Independent simulated scenarios; the published dataset is never overwritten.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const context = vm.createContext({});
vm.runInContext(
  'const avg = x => x.length ? x.reduce((a,b) => a+b,0)/x.length : 0;\n' +
  fs.readFileSync('docs/models.js', 'utf8'),
  context
);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'commercialiq-replication-'));
const outcomes = [];
try {
  // Fixed consecutive seeds; every scenario is included, not just successful ones.
  for (let seed = 830; seed < 840; seed++) {
    execFileSync(process.env.PYTHON || 'python', [
      'generate.py', '--seed', String(seed), '--output', dir
    ], { stdio: 'ignore' });
    const rows = JSON.parse(fs.readFileSync(path.join(dir, 'data.json'), 'utf8'));
    context.points = Array.from({ length: 36 }, (_, i) =>
      rows.filter(x => x.stage === 'Won' && x.period_index === i + 1)
        .reduce((s, x) => s + x.net, 0)
    );
    const f = vm.runInContext('forecastModel(points)', context);
    assert(Number.isFinite(f.wape) && Number.isFinite(f.baseWape));
    outcomes.push({ seed, method: f.method, modelWape: f.wape, baselineWape: f.baseWape });
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
const mean = key => outcomes.reduce((s, x) => s + x[key], 0) / outcomes.length;
console.table(outcomes);
console.log({
  meanModelWape: mean('modelWape'),
  meanBaselineWape: mean('baselineWape'),
  wins: outcomes.filter(x => x.modelWape < x.baselineWape).length,
  scenarios: outcomes.length
});
