const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = vm.createContext({ console, Math, Number, JSON });
vm.runInContext(
  "const margin=(n,c)=>n?100*(n-c)/n:0;" +
  fs.readFileSync('docs/models.js','utf8') + '\n' +
  fs.readFileSync('docs/advanced.js','utf8'), context
);
const dataset = JSON.parse(fs.readFileSync('docs/data.json','utf8'));
context.dataset = dataset;
assert.equal(dataset.length, 3600);
assert.equal(new Set(dataset.map(x => x.period_index)).size, 36);
const f = vm.runInContext('forecastModel(Array.from({length:36},(_,i)=>100+10*i))', context);
assert.equal(f.mae, 0);
assert.equal(f.future[0], 460);
assert.equal(f.observed.length, 6);
assert.equal(f.choices.length, 9);
assert.equal(f.horizons.length, 3);
assert.equal(f.horizons[2].count, 4);
context.points = Array.from({ length: 36 }, (_, i) =>
  dataset.filter(x => x.stage === 'Won' && x.period_index === i + 1)
    .reduce((sum, x) => sum + x.net, 0)
);
const forecast = vm.runInContext('forecastModel(points)', context);
assert.equal(forecast.method, 'blend');
assert(forecast.wape < forecast.baseWape);
console.log('Revenue forecast:', forecast.method, forecast.wape, 'Baseline:', forecast.baseWape);
console.log('Multi-horizon retrospective scores:', forecast.horizons);
const opt = vm.runInContext('optimizeModel({list:12000,cost:6800,volume:100,base:15,elasticity:1.8,target:20,max:40})', context);
assert(opt.valid && opt.d <= 40 && opt.m >= 20);
assert.equal(vm.runInContext('optimizeModel({list:100,cost:120,volume:100,base:15,elasticity:1.8,target:20,max:40})', context), null);
const ml = vm.runInContext('evaluateML(dataset)', context);
assert(ml.train.every(x => x.period_index <= 24));
assert(ml.validation.every(x => x.period_index > 24 && x.period_index <= 30));
assert(ml.test.every(x => x.period_index > 30));
assert(ml.model.accuracy > ml.baseline.accuracy);
assert(ml.model.brier < ml.baseline.brier);
assert(ml.model.auc > .5);
console.log('Forecast, optimization, chronological holdout and model comparison passed.');
console.log('Model metrics:', ml.model, 'Baseline:', ml.baseline);
(async () => {
  const SQL = await require('./docs/vendor/sql-wasm.js')({locateFile:f=>require('path').resolve('docs/vendor',f)});
  const db = new SQL.Database(fs.readFileSync('docs/commercialiq.sqlite'));
  assert.equal(db.exec('SELECT count(*) FROM commercial_lines')[0].values[0][0], 3600);
  assert.equal(db.exec('SELECT count(*) FROM realized_performance')[0].values[0][0], 36);
  assert.equal(db.exec('PRAGMA integrity_check')[0].values[0][0], 'ok');
  assert.equal(db.exec('PRAGMA foreign_key_check').length, 0);
  db.close();
  console.log('SQLite execution, 36 months, integrity, and foreign keys passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
