import test from 'node:test';
import assert from 'node:assert/strict';
import {createReliabilityChecker,createHealthStats} from '../src/reliability.js';
import {createHealthMonitor} from '../src/health-monitor.js';
const endpoint={id:'a',url:'https://example.com',timeoutMs:50};
test('retries transient failure and recovers',async()=>{
 let calls=0;
 const check=createReliabilityChecker({baseDelayMs:1,fetchImpl:async()=>new Response(null,{status:++calls===1?503:200})});
 const result=await check(endpoint);
 assert.equal(result.ok,true);assert.equal(result.attempts,2);assert.equal(calls,2);
});
test('does not retry permanent HTTP error',async()=>{
 const check=createReliabilityChecker({fetchImpl:async()=>new Response(null,{status:404})});
 assert.equal((await check(endpoint)).attempts,1);
});
test('timeout and retry exhaustion',async()=>{
 const check=createReliabilityChecker({retries:1,baseDelayMs:1,fetchImpl:async(_, {signal})=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))});
 const result=await check({...endpoint,timeoutMs:5});
 assert.equal(result.ok,false);assert.equal(result.attempts,2);
});
test('cancellation interrupts retry delay',async()=>{
 const controller=new AbortController();
 const check=createReliabilityChecker({baseDelayMs:1000,fetchImpl:async()=>new Response(null,{status:503})});
 const pending=check(endpoint,{signal:controller.signal});
 setTimeout(()=>controller.abort(),10);
 await assert.rejects(pending);
});
test('health statistics track recovery and observed downtime',()=>{
 const stats=createHealthStats();
 stats.record({id:'a',ok:false,responseTimeMs:20},100);
 const result=stats.record({id:'a',ok:true,responseTimeMs:10},200);
 assert.equal(result.uptimePercent,50);assert.equal(result.observedDowntimeMs,100);assert.equal(result.averageResponseTimeMs,15);assert.equal(result.status,'up');assert.equal(result.downSince,null);
});
test('scheduled monitor integrates statistics',async()=>{
 let resolve;
 const finished=new Promise(r=>{resolve=r});
 const monitor=createHealthMonitor([endpoint],{fetchImpl:async()=>new Response(null,{status:200}),onResult:(_,health)=>resolve(health)});
 try{monitor.start();const health=await finished;assert.equal(health.uptimePercent,100);assert.equal(monitor.getStats('a').checks,1)}finally{monitor.stop()}
});
