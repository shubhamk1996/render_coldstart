export interface Endpoint {id:string;url:string;intervalMs?:number;timeoutMs?:number}
export interface CheckResult {id:string;ok:boolean;status:number|null;attempts:number;responseTimeMs:number;totalTimeMs:number;error:string|null}
export interface HealthStats {checks:number;successes:number;failures:number;totalResponseMs:number;downSince:number|null;lastCheckedAt:number;status:'up'|'down'|'unknown';observedDowntimeMs:number;uptimePercent:number;averageResponseTimeMs:number}
export interface ReliabilityOptions {retries?:number;baseDelayMs?:number;maxDelayMs?:number;fetchImpl?:typeof fetch}
export interface WebhookOptions {url:string;timeoutMs?:number;fetchImpl?:typeof fetch;onError?:(error:unknown,event:'recovery'|'downtime',id:string)=>void|Promise<void>}
export interface MonitorOptions extends ReliabilityOptions {onResult?:(result:CheckResult,health:HealthStats)=>void|Promise<void>}
export interface HealthMonitor {start():void;stop():void;getStats(id:string):HealthStats|null}
export function validateEndpoints(endpoints:Endpoint[]):Required<Endpoint>[];
export function createReliabilityChecker(options?:ReliabilityOptions):(endpoint:Endpoint,options?:{signal?:AbortSignal})=>Promise<CheckResult>;
export function createHealthStats():{record(result:Pick<CheckResult,'id'|'ok'|'responseTimeMs'>,now?:number):HealthStats;get(id:string):HealthStats|null};
export function createHealthMonitor(endpoints:Endpoint[],options?:MonitorOptions):HealthMonitor;
export function createEndpointMonitor(endpoints:Endpoint[],options?:MonitorOptions&{webhook?:WebhookOptions}):HealthMonitor;
export function createWebhookNotifier(options:WebhookOptions):(result:CheckResult,health:HealthStats)=>Promise<boolean>;
export interface BasicCheckResult {id:string;ok:boolean;status:number|null}
export function createMonitor(endpoints:Endpoint[],options?:{fetchImpl?:typeof fetch;onResult?:(result:BasicCheckResult)=>void|Promise<void>}):{start():void;stop():void};
