import {createMonitor,createEndpointMonitor,createReliabilityChecker, type Endpoint} from '../src/index.js';
const endpoint: Endpoint = {id:'demo',url:'https://example.com'};
const basic = createMonitor([endpoint],{onResult(result){const ok:boolean=result.ok; void ok;}});
basic.start(); basic.stop();
const monitor=createEndpointMonitor([endpoint],{onResult(result,health){const n:number=result.attempts+health.uptimePercent;void n;}});
monitor.start(); monitor.stop(); monitor.getStats('demo');
void createReliabilityChecker()(endpoint);
// @ts-expect-error invalid endpoint ID
createMonitor([{id:1,url:'https://example.com'}]);
