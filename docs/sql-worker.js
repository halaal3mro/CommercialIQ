'use strict';
importScripts('vendor/sql-wasm.js');
let engine;
self.onmessage=async({data:{query}})=>{
 let db,stmt;
 try{
  if(typeof query!=='string'||query.length>10000)throw Error('Query must be under 10,000 characters.');
  if(!/^\s*(SELECT\b|WITH\b|EXPLAIN\s+QUERY\s+PLAN\b)/i.test(query))throw Error('Use a SELECT, WITH, or EXPLAIN QUERY PLAN statement.');
  engine??=await initSqlJs({locateFile:f=>'vendor/'+f});
  const response=await fetch('commercialiq.sqlite');if(!response.ok)throw Error('Database unavailable.');
  db=new engine.Database(new Uint8Array(await response.arrayBuffer()));
  db.run('PRAGMA query_only=ON;');
  const start=performance.now();
  stmt=db.prepare(query);
  const columns=stmt.getColumnNames(),rows=[];
  while(rows.length<501&&stmt.step())rows.push(stmt.get().map(x=>x instanceof Uint8Array?'[BLOB '+x.length+' bytes]':x));
  self.postMessage({columns,rows:rows.slice(0,500),truncated:rows.length>500,ms:Math.round(performance.now()-start)});
 }catch(e){self.postMessage({error:String(e.message||e)})}finally{stmt?.free();db?.close()}
};
