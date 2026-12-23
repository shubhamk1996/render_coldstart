import test from 'node:test';
import assert from 'node:assert/strict';
import {validateEndpoints,createReliabilityChecker,createWebhookNotifier} from '../src/index.js';
test('reject unsupported schemes and embedded credentials',()=>{for(const url of ['file:///etc/passwd','ftp://example.com','https://user:pass@example.com']){assert.throws(()=>validateEndpoints([{id:'a',url}]));assert.throws(()=>createWebhookNotifier({url}));}});
test('checker never follows redirects',async()=>{let calls=0;const check=createReliabilityChecker({fetchImpl:async(url,options)=>{calls++;assert.equal(options.redirect,'manual');return new Response(null,{status:302,headers:{location:'http://127.0.0.1'}});}});assert.equal((await check({id:'a',url:'https://example.com'})).ok,false);assert.equal(calls,1);});
test('webhook never follows redirects or retries',async()=>{let calls=0;const notify=createWebhookNotifier({url:'https://example.com',fetchImpl:async(url,options)=>{calls++;assert.equal(options.redirect,'manual');return new Response(null,{status:302});}});assert.equal(await notify({id:'a',ok:false},{}),false);assert.equal(calls,1);});

test('failed webhook transition is retried on next observation',async()=>{let calls=0;const notify=createWebhookNotifier({url:'https://example.com',fetchImpl:async()=>new Response(null,{status:++calls===1?503:200})});const result={id:'a',ok:false};assert.equal(await notify(result,{}),false);assert.equal(await notify(result,{}),true);assert.equal(await notify(result,{}),false);assert.equal(calls,2);});
