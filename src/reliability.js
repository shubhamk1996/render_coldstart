import {setTimeout as sleep} from 'node:timers/promises';
import {performance} from 'node:perf_hooks';
import {validateEndpoints} from './monitor.js';

export function createReliabilityChecker({retries=2, baseDelayMs=250, maxDelayMs=5000, fetchImpl=globalThis.fetch}={}) {
  if (!Number.isInteger(retries) || retries<0 || retries>10 ||
      !Number.isInteger(baseDelayMs) || baseDelayMs<1 ||
      !Number.isInteger(maxDelayMs) || maxDelayMs<baseDelayMs || maxDelayMs>60000 ||
      typeof fetchImpl!=='function') throw new TypeError('Invalid retry configuration');
  return async function check(input,{signal}={}) {
    const endpoint=validateEndpoints([input])[0];
    const started=performance.now();
    let result;
    for(let attempt=1;attempt<=retries+1;attempt++){
      signal?.throwIfAborted();
      const controller=new AbortController();
      const abort=()=>controller.abort(signal.reason);
      signal?.addEventListener('abort',abort,{once:true});
      const timer=setTimeout(()=>controller.abort(new Error('timeout')),endpoint.timeoutMs);
      const begin=performance.now();
      try {
        const response=await fetchImpl(endpoint.url,{signal:controller.signal,redirect:'manual'});
        if(response.body) await response.body.cancel();
        result={id:endpoint.id,ok:response.ok,status:response.status,attempts:attempt,responseTimeMs:performance.now()-begin,error:null};
      } catch {
        result={id:endpoint.id,ok:false,status:null,attempts:attempt,responseTimeMs:performance.now()-begin,error:controller.signal.aborted?'aborted-or-timeout':'network'};
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort',abort);
      }
      signal?.throwIfAborted();
      const retryable=result.status===null || result.status===408 || result.status===429 || result.status>=500;
      if(result.ok || !retryable || attempt>retries) break;
      await sleep(Math.min(maxDelayMs,baseDelayMs*2**(attempt-1)),undefined,{signal});
    }
    return {...result,totalTimeMs:performance.now()-started};
  };
}

export function createHealthStats(){
  const records=new Map();
  return {
    record(result,now=Date.now()){
      if(typeof result.id!=='string'||typeof result.ok!=='boolean'||!Number.isFinite(now)||!Number.isFinite(result.responseTimeMs)||result.responseTimeMs<0) throw new TypeError('Invalid observation');
      const previous=records.get(result.id);
      if(previous && now<previous.lastCheckedAt) throw new RangeError('Out-of-order observation');
      const s=previous??{checks:0,successes:0,failures:0,totalResponseMs:0,downSince:null,lastCheckedAt:now,status:'unknown',observedDowntimeMs:0};
      if(s.status==='down') s.observedDowntimeMs+=now-s.lastCheckedAt;
      s.checks++;s.successes+=Number(result.ok);s.failures+=Number(!result.ok);
      s.totalResponseMs+=result.responseTimeMs;
      s.downSince=result.ok?null:(s.downSince??now);
      s.status=result.ok?'up':'down';s.lastCheckedAt=now;
      records.set(result.id,s);
      return this.get(result.id);
    },
    get(id){
      const s=records.get(id);
      return s?{...s,uptimePercent:100*s.successes/s.checks,averageResponseTimeMs:s.totalResponseMs/s.checks}:null;
    }
  };
}
