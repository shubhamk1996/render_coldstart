import {createEndpointMonitor} from '../src/index.js';
const monitor=createEndpointMonitor([{id:'example',url:'https://example.com'}],{onResult(result,health){console.log(result,health);}});
monitor.start();
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>monitor.stop());
