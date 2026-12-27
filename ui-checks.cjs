'use strict';
// Lightweight DOM-contract smoke test. It is not a browser visual test.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const dataset = JSON.parse(fs.readFileSync('docs/data.json', 'utf8'));
const elements = new Map();
const downloads = [];
const blobs = new Map();
let nextBlob = 0;
class Element {
  constructor(value = '') {
    this.value = value;
    this.textContent = '';
    this.style = {};
    this.classList = { toggle() {} };
    this.listeners = {};
  }
  set innerHTML(html) {
    this.html = html;
    if (this === elements.get('#content')) {
      for (const id of [...elements.keys()]) {
        if (!persistentIds.has(id)) elements.delete(id);
      }
      for (const match of html.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g)) {
        const tag = match[0];
        const value = tag.match(/\bvalue="([^"]*)"/)?.[1] || '';
        elements.set('#' + match[1], new Element(value));
      }
      if (elements.has('#sqltext')) {
        elements.get('#sqltext').value = html.match(/<textarea[^>]*>([\s\S]*?)<\/textarea>/)?.[1] || '';
      }
    }
  }
  get innerHTML() { return this.html || ''; }
  appendChild() {}
  addEventListener(type, callback) { this.listeners[type] = callback; }
  click() {
    if (this.download) downloads.push([this.download, blobs.get(this.href)]);
    return this.onclick?.();
  }
}
const pageNames = ['overview','forecast','pricing','optimize','insights','portfolio','pipeline','sql','reports','data'];
const nav = pageNames.map(page => Object.assign(new Element(), { dataset: { page } }));
for (const [id, value] of Object.entries({
  sector:'all', year:'2026', period:'all', heading:'', subtitle:'',
  crumb:'', content:'', export:''
})) elements.set('#'+id, new Element(value));
elements.set('.filters', new Element());
const persistentIds = new Set(elements.keys());
const document = {
  querySelector: id => elements.get(id) || null,
  querySelectorAll: selector => selector === 'nav button' ? nav :
    selector === '#content input' ? ['lp','uc','qty','target','disc'].map(id => elements.get('#' + id)) : [],
  createElement: () => new Element()
};
class Worker {
  postMessage({ query }) {
    assert.match(query, /SELECT/);
    this.onmessage({ data: { columns: ['year'], rows: [[2024]], ms: 1 } });
  }
  terminate() {}
}
const context = vm.createContext({
  console, document, Worker, Blob, setTimeout, clearTimeout,
  URL: {
    createObjectURL(blob) { const id = 'blob:' + ++nextBlob; blobs.set(id, blob); return id; },
    revokeObjectURL() {}
  },
  fetch: async () => ({ ok: true, json: async () => dataset })
});
for (const path of ['models.js','advanced.js','app.js']) {
  vm.runInContext(fs.readFileSync('docs/' + path, 'utf8'), context);
}
(async () => {
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements.get('#content').innerHTML, /Net revenue/);
  for (const [i, page] of pageNames.entries()) {
    nav[i].click();
    const html = elements.get('#content').innerHTML;
    assert(html.length > 100, page);
    assert(!/NaN|undefined/.test(html), page);
  }
  nav[0].click();
  elements.get('#year').value = '2024';
  elements.get('#year').onchange();
  assert.equal(vm.runInContext('shown.length', context), 1200);
  elements.get('#period').value = '2';
  elements.get('#period').onchange();
  assert.equal(vm.runInContext('shown.length', context), 300);
  assert.equal((elements.get('#content').innerHTML.match(/class="month"/g) || []).length, 3);
  nav[1].click();
  assert.match(elements.get('#forecastResults').innerHTML, /18\.4%/);
  nav[2].click();
  assert.match(elements.get('#simulation').innerHTML, /Meets target/);
  const uc = elements.get('#uc');
  uc.value = '';
  uc.listeners.input();
  assert.match(elements.get('#simulation').innerHTML, /Enter valid/);
  elements.get('#reset').click();
  assert.match(elements.get('#simulation').innerHTML, /Meets target/);
  nav[3].click();
  assert.match(elements.get('#optresult').innerHTML, /Feasible recommendation/);
  const cost = elements.get('#o-cost');
  cost.value = '13000';
  cost.listeners.input();
  assert.match(elements.get('#optresult').innerHTML, /No feasible discount/);
  cost.value = '';
  cost.listeners.input();
  assert.equal(elements.get('#scenarioexport').disabled, true);
  cost.value = '6800';
  cost.listeners.input();
  assert.equal(elements.get('#scenarioexport').disabled, false);
  elements.get('#scenarioexport').click();
  nav[4].click();
  assert.match(elements.get('#content').innerHTML, /79\.1%/);
  nav[7].click();
  assert.match(elements.get('#sqlstatus').textContent, /1 rows/);
  elements.get('#sqlExport').click();
  nav[8].click();
  assert.match(elements.get('#content').innerHTML, /Q2 2024/);
  elements.get('#reportDownload').click();
  elements.get('#reportCSV').click();
  assert.equal(downloads.length, 4);
  assert.match(await downloads[2][1].text(), /Q2 2024/);
  // Exercise all year, quarter and sector combinations against the dataset.
  const sectors = ['all', ...new Set(dataset.map(row => row.sector))];
  for (const year of ['2024', '2025', '2026']) {
    elements.get('#year').value = year;
    for (const period of ['all', '1', '2', '3', '4']) {
      elements.get('#period').value = period;
      for (const sector of sectors) {
        elements.get('#sector').value = sector;
        nav[0].click();
        const expected = dataset.filter(row => String(row.year) === year &&
          (period === 'all' || Math.ceil(row.month / 3) === Number(period)) &&
          (sector === 'all' || row.sector === sector));
        assert.equal(vm.runInContext('shown.length', context), expected.length);
        assert(!/NaN|undefined/.test(elements.get('#content').innerHTML));
      }
    }
  }
  console.log('All ten views, 90 filter combinations, pricing edge cases, SQL wiring and downloads passed (DOM mock).');
})().catch(e => { console.error(e); process.exitCode = 1; });
