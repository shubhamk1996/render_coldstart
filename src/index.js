export {validateEndpoints,createMonitor} from './monitor.js';
export {createReliabilityChecker,createHealthStats} from './reliability.js';
export {createHealthMonitor} from './health-monitor.js';
export {createWebhookNotifier} from './webhooks.js';
import {createHealthMonitor} from './health-monitor.js';
import {createWebhookNotifier} from './webhooks.js';
export function createEndpointMonitor(endpoints,{webhook,onResult=()=>{},...options}={}){
 if(typeof onResult!=='function')throw new TypeError('Invalid callback');
 const notify=webhook?createWebhookNotifier(webhook):null;
 return createHealthMonitor(endpoints,{...options,async onResult(result,health){
   if(notify)await notify(result,health);
   await onResult(result,health);
 }});
}
