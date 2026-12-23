import {createEndpointMonitor,type Endpoint,type CheckResult,type HealthStats} from '../src/index.js';
const endpoints:Endpoint[]=[{id:'example',url:'https://example.com'}];
const monitor=createEndpointMonitor(endpoints,{onResult(result:CheckResult,health:HealthStats){console.log(result,health);}});
monitor.start();
export const stop=()=>monitor.stop();
