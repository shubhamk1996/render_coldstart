import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {createReliabilityChecker} from '../src/index.js';
const check=createReliabilityChecker({retries:0,fetchImpl:async()=>new Response(null,{status:200})});
for(const count of [50,250,1000]){
 const start=performance.now();
 const results=await Promise.all(Array.from({length:count},(_,i)=>check({id:String(i),url:'https://example.com',timeoutMs:10000,intervalMs:60000})));
 assert.equal(results.filter(r=>r.ok).length,count);
 console.log(JSON.stringify({count,elapsedMs:performance.now()-start,rssBytes:process.memoryUsage().rss}));
}
