import test from 'node:test';
import assert from 'node:assert/strict';
import {validateEndpoints, createMonitor} from '../src/monitor.js';
const endpoint = {id:'a',url:'https://example.com'};
test('defaults and multiple endpoints',()=>{
 const result=validateEndpoints([endpoint,{...endpoint,id:'b'}]);
 assert.equal(result.length,2); assert.equal(result[0].intervalMs,60000);
});
test('rejects invalid configuration',()=>{
 for(const value of [[],null,[endpoint,endpoint],[{...endpoint,url:'file:///tmp/a'}],[{...endpoint,url:'https://user:pass@example.com'}],[{...endpoint,intervalMs:0}],[{...endpoint,timeoutMs:70000}]]) assert.throws(()=>validateEndpoints(value));
});
test('reports success and failure across endpoints',async()=>{
 const results=[];
 let done;
 const finished=new Promise(resolve=>{done=resolve});
 const monitor=createMonitor([endpoint,{id:'b',url:'https://example.org'}],{
 fetchImpl:async url=>{if(url.includes('.org'))throw new Error('offline');return new Response(null,{status:200})},
 onResult:r=>{results.push(r);if(results.length===2)done()}
 });
 try {monitor.start();await Promise.race([finished,new Promise((_,reject)=>{const timer=setTimeout(()=>reject(new Error('timeout')),1000);timer.unref()})]);assert.equal(results.find(r=>r.id==='a').ok,true);assert.equal(results.find(r=>r.id==='b').ok,false)} finally {monitor.stop()}
});
test('stop aborts pending checks and suppresses results',async()=>{
 let signal;let calls=0;
 const monitor=createMonitor([endpoint],{fetchImpl:async(_,options)=>{signal=options.signal;return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(new Error('aborted')),{once:true}))},onResult:()=>calls++});
 monitor.start();monitor.stop();await new Promise(resolve=>setImmediate(resolve));assert.equal(signal.aborted,true);assert.equal(calls,0);
});
