'use strict';

importScripts('vendor/sql-wasm.js');

let engine;

self.onmessage = async ({ data: { query } }) => {
  let db;
  let statement;

  try {
    if (typeof query !== 'string' || query.length > 10000) {
      throw Error('Query must be under 10,000 characters.');
    }
    if (!/^\s*(SELECT\b|WITH\b|EXPLAIN\s+QUERY\s+PLAN\b)/i.test(query)) {
      throw Error('Use a SELECT, WITH, or EXPLAIN QUERY PLAN statement.');
    }

    engine ??= await initSqlJs({
      locateFile: filename => 'vendor/' + filename
    });
    const response = await fetch('commercialiq.sqlite?v=20261227-2');
    if (!response.ok) throw Error('Database unavailable.');

    db = new engine.Database(new Uint8Array(await response.arrayBuffer()));
    db.run('PRAGMA query_only=ON;');

    const start = performance.now();
    statement = db.prepare(query);
    const columns = statement.getColumnNames();
    const rows = [];

    while (rows.length < 501 && statement.step()) {
      rows.push(statement.get().map(value =>
        value instanceof Uint8Array ? '[BLOB ' + value.length + ' bytes]' : value
      ));
    }

    self.postMessage({
      columns,
      rows: rows.slice(0, 500),
      truncated: rows.length > 500,
      ms: Math.round(performance.now() - start)
    });
  } catch (error) {
    self.postMessage({ error: String(error.message || error) });
  } finally {
    statement?.free();
    db?.close();
  }
};
