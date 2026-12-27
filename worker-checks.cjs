'use strict';

// Exercise the actual worker handler and bundled SQLite WebAssembly in Node.
// Browser-specific importScripts and fetch are replaced with local file access.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const init = require('./docs/vendor/sql-wasm.js');
const dbBytes = fs.readFileSync('docs/commercialiq.sqlite');
const responses = [];
const self = { postMessage: message => responses.push(message) };

const context = vm.createContext({
  self,
  Uint8Array,
  performance,
  importScripts: filename => assert.equal(filename, 'vendor/sql-wasm.js'),
  initSqlJs: () => init({ locateFile: filename => path.resolve('docs/vendor', filename) }),
  fetch: async filename => {
    assert.equal(filename, 'commercialiq.sqlite?v=20261227-2');
    return {
      ok: true,
      arrayBuffer: async () => dbBytes.buffer.slice(
        dbBytes.byteOffset, dbBytes.byteOffset + dbBytes.byteLength
      )
    };
  }
});

vm.runInContext(fs.readFileSync('docs/sql-worker.js', 'utf8'), context);

async function run(query) {
  await self.onmessage({ data: { query } });
  assert(responses.length > 0);
  return responses.pop();
}

(async () => {
  const count = await run('SELECT count(*) AS total FROM opportunities');
  assert.equal(count.rows[0][0], 3600);

  const months = await run('SELECT year, month FROM realized_performance ORDER BY year, month');
  assert.equal(months.rows.length, 36);
  assert.equal(months.rows[0][0], 2024);
  assert.equal(months.rows[35][1], 12);

  const cte = await run('WITH t AS (SELECT 42 AS n) SELECT n FROM t');
  assert.equal(cte.rows[0][0], 42);
  const cap = await run('SELECT * FROM opportunities');
  assert.equal(cap.rows.length, 500);
  assert.equal(cap.truncated, true);

  assert.match((await run('DELETE FROM opportunities')).error, /Use a SELECT/);
  assert.match((await run('WITH x AS (SELECT 1) DELETE FROM opportunities')).error, /readonly|read-only/i);
  assert.match((await run('SELECT missing FROM unknown')).error, /no such/);
  assert.match((await run('SELECT ' + '1'.repeat(10000))).error, /10,000/);
  assert.equal((await run('SELECT count(*) FROM opportunities')).rows[0][0], 3600);
  console.log('Actual SQLite worker: correct results, CTE, row cap, read-only enforcement and errors passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
