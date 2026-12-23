#!/usr/bin/env node
import {readFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {createHealthMonitor} from '../src/health-monitor.js';
import {validateEndpoints} from '../src/monitor.js';
import {createReliabilityChecker} from '../src/reliability.js';

const help='Usage: node bin/endpoint-monitor.js <watch|check|validate> --config <file> [--json]';
async function main(){
 const {values,positionals}=parseArgs({allowPositionals:true,options:{config:{type:'string',short:'c'},json:{type:'boolean'},help:{type:'boolean',short:'h'}}});
 if(values.help){console.log(help);return}
 const [command]=positionals;
 if(positionals.length!==1||!['watch','check','validate'].includes(command)||!values.config)throw new Error(help);
 const config=JSON.parse(await readFile(values.config,'utf8'));
 if(!config||typeof config!=='object'||Array.isArray(config))throw new TypeError('Expected configuration object');
 const endpoints=validateEndpoints(config.endpoints);
 const options=config.reliability??{};
 if(typeof options!=='object'||Array.isArray(options)||Object.keys(options).some(k=>!['retries','baseDelayMs','maxDelayMs'].includes(k)))throw new TypeError('Invalid reliability options');
 const check=createReliabilityChecker(options);
 const print=(result,health)=>console.log(values.json?JSON.stringify({result,health}):JSON.stringify(result.id)+' '+(result.ok?'UP':'DOWN')+' HTTP '+(result.status??'-')+' '+result.responseTimeMs.toFixed(1)+' ms'+(health?' uptime='+health.uptimePercent.toFixed(2)+'%':''));
 if(command==='validate'){console.log(values.json?JSON.stringify({valid:true,endpoints:endpoints.length}):'Valid configuration: '+endpoints.length+' endpoints');return}
 const controller=new AbortController();
 if(command==='check'){
   const stop=()=>controller.abort();
   process.once('SIGINT',stop);process.once('SIGTERM',stop);
   try{const results=await Promise.all(endpoints.map(e=>check(e,{signal:controller.signal})));for(const result of results)print(result);if(results.some(r=>!r.ok))process.exitCode=1}
   finally{process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop)}
   return;
 }
 const monitor=createHealthMonitor(endpoints,{...options,onResult:print});
 const stop=()=>{monitor.stop();process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop)};
 process.once('SIGINT',stop);process.once('SIGTERM',stop);monitor.start();
}
main().catch(error=>{console.error(error.message);process.exitCode=2});
