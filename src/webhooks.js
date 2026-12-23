export function createWebhookNotifier({url,timeoutMs=5000,fetchImpl=globalThis.fetch,onError=()=>{}}){
 const target=new URL(url);
 if(!['https:','http:'].includes(target.protocol)||target.username||target.password)throw new TypeError('Invalid webhook URL');
 if(!Number.isInteger(timeoutMs)||timeoutMs<1||timeoutMs>60000||typeof fetchImpl!=='function'||typeof onError!=='function')throw new TypeError('Invalid webhook options');
 const states=new Map();
 return async function notify(result,health){
   const previous=states.get(result.id);
   if(previous===result.ok)return false;
   if(previous===undefined&&result.ok){states.set(result.id,true);return false;}
   const event=result.ok?'recovery':'downtime';
   try{
     const response=await fetchImpl(target.href,{method:'POST',redirect:'manual',headers:{'content-type':'application/json'},body:JSON.stringify({event,result,health}),signal:AbortSignal.timeout(timeoutMs)});
     if(response.body)await response.body.cancel();
     if(!response.ok)throw new Error('Webhook HTTP '+response.status);
     states.set(result.id,result.ok);
     return true;
   }catch(error){try{await onError(error,event,result.id)}catch{}return false}
 };
}
