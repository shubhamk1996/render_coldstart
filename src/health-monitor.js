import {validateEndpoints} from './monitor.js';
import {createReliabilityChecker,createHealthStats} from './reliability.js';
export function createHealthMonitor(endpoints,{onResult=()=>{},...options}={}){
 const config=validateEndpoints(endpoints);
 if(typeof onResult!=='function')throw new TypeError('Invalid callback');
 const check=createReliabilityChecker(options),stats=createHealthStats();
 let active=null;
 async function run(endpoint,state){
   if(active!==state)return;
   try{
     const result=await check(endpoint,{signal:state.controller.signal});
     if(active!==state)return;
     const health=stats.record(result);
     try{await onResult(result,health)}catch{}
   }catch{}
   if(active!==state)return;
   const timer=setTimeout(()=>{state.timers.delete(timer);void run(endpoint,state)},endpoint.intervalMs);
   state.timers.add(timer);
 }
 return {
   start(){if(active)return;const state={controller:new AbortController(),timers:new Set()};active=state;for(const endpoint of config)void run(endpoint,state)},
   stop(){const state=active;active=null;if(!state)return;state.controller.abort();for(const timer of state.timers)clearTimeout(timer)},
   getStats(id){return stats.get(id)}
 };
}
