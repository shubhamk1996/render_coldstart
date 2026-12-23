import {createServer} from 'node:http';
import {createMonitor} from './src/index.js';
const monitor=process.env.MONITOR_URL?createMonitor([{id:'configured',url:process.env.MONITOR_URL}],{onResult:r=>console.log(JSON.stringify(r))}):null;
const server=createServer((req,res)=>{res.writeHead(req.url==='/'?200:404,{'content-type':'text/plain'});res.end(req.url==='/'?'hello world':'Not found');});
server.listen(Number(process.env.PORT??4000),()=>monitor?.start());
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{monitor?.stop();server.close();});
