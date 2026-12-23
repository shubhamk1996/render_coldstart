import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {createReliabilityChecker,createWebhookNotifier,createHealthStats,validateEndpoints} from '../src/index.js';
test('real HTTP integration: success, retry, redirect and webhook',async()=>{
 let attempts=0;let payload;
 const server=createServer(async(req,res)=>{
 if(req.url==='/retry'){res.statusCode=++attempts===1?503:200}
 else if(req.url==='/redirect'){res.statusCode=302;res.setHeader('Location','/ok')}
 else if(req.url==='/hook'){let body='';for await(const chunk of req)body+=chunk;payload=JSON.parse(body)}
 res.end('ok');
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 try{
 const check=createReliabilityChecker({baseDelayMs:1});
 const results=await Promise.all(['/ok','/retry','/redirect'].map((path,i)=>check({id:String(i),url:base+path})));
 assert.equal(results[0].ok,true);assert.equal(results[1].attempts,2);assert.equal(results[2].status,302);
 const notify=createWebhookNotifier({url:base+'/hook'});
 assert.equal(await notify(results[2],{}),true);assert.equal(payload.event,'downtime');
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
});
test('concurrent checks retain independent endpoint identities',async()=>{
 const check=createReliabilityChecker({fetchImpl:async()=>new Response(null,{status:200})});
 const results=await Promise.all(Array.from({length:50},(_,i)=>check({id:String(i),url:'https://example.com'})));
 assert.equal(new Set(results.map(r=>r.id)).size,50);assert.ok(results.every(r=>r.ok));
});
test('invalid inputs and out-of-order observations are rejected',()=>{
 assert.throws(()=>validateEndpoints([]));
 assert.throws(()=>validateEndpoints([{id:'a',url:'file:///tmp/a'}]));
 assert.throws(()=>createReliabilityChecker({retries:-1}));
 const stats=createHealthStats();stats.record({id:'a',ok:true,responseTimeMs:1},100);
 assert.throws(()=>stats.record({id:'a',ok:false,responseTimeMs:1},99));
});
