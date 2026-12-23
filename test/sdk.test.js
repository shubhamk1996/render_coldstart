import test from 'node:test';
import assert from 'node:assert/strict';
import {createWebhookNotifier,createEndpointMonitor} from '../src/index.js';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const exec=promisify(execFile);
test('webhook emits only downtime and recovery transitions',async()=>{
 const events=[];
 const notify=createWebhookNotifier({url:'https://example.com',fetchImpl:async(_,o)=>{events.push(JSON.parse(o.body).event);return new Response(null,{status:200})}});
 for(const ok of [true,false,false,true,true])await notify({id:'a',ok},{});
 assert.deepEqual(events,['downtime','recovery']);
});
test('webhook failure is isolated',async()=>{
 let errors=0;
 const notify=createWebhookNotifier({url:'https://example.com',fetchImpl:async()=>new Response(null,{status:500}),onError:()=>errors++});
 assert.equal(await notify({id:'a',ok:false},{}),false);assert.equal(errors,1);
});
test('invalid webhook URL is rejected',()=>assert.throws(()=>createWebhookNotifier({url:'file:///tmp/a'})));
test('SDK reports health',async()=>{
 let done;const result=new Promise(r=>{done=r});
 const monitor=createEndpointMonitor([{id:'a',url:'https://example.com'}],{fetchImpl:async()=>new Response(null,{status:200}),onResult:(_,health)=>done(health)});
 try{monitor.start();assert.equal((await result).uptimePercent,100)}finally{monitor.stop()}
});
test('CLI help and configuration validation',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'monitor-test-'));
 try{
 const path=join(dir,'config.json');
 await writeFile(path,JSON.stringify({endpoints:[{id:'a',url:'https://example.com'}]}));
 const help=await exec(process.execPath,['bin/endpoint-monitor.js','--help']);
 assert.match(help.stdout,/Usage/);
 const valid=await exec(process.execPath,['bin/endpoint-monitor.js','validate','--config',path,'--json']);
 assert.equal(JSON.parse(valid.stdout).valid,true);
 await writeFile(path,'{}');
 await assert.rejects(exec(process.execPath,['bin/endpoint-monitor.js','validate','--config',path]),e=>e.code===2);
 }finally{await rm(dir,{recursive:true,force:true})}
});
