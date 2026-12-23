// Node.js 18+; monitor only endpoints you are authorized to check.
export function validateEndpoints(endpoints) {
  if (!Array.isArray(endpoints) || !endpoints.length) throw new TypeError('Endpoints required');
  const ids = new Set();
  return endpoints.map(({id, url, intervalMs = 60000, timeoutMs = 10000}) => {
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) throw new TypeError('Unique endpoint ID required');
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) throw new TypeError('HTTP(S) URL without credentials required');
    if (!Number.isSafeInteger(intervalMs) || intervalMs < 1000 || intervalMs > 2147483647) throw new RangeError('Invalid interval');
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > intervalMs) throw new RangeError('Invalid timeout');
    ids.add(id);
    return {id, url: parsed.href, intervalMs, timeoutMs};
  });
}

export function createMonitor(endpoints, {onResult = () => {}, fetchImpl = globalThis.fetch} = {}) {
  const config = validateEndpoints(endpoints);
  if (typeof fetchImpl !== 'function' || typeof onResult !== 'function') throw new TypeError('Invalid callback or fetch');
  let session = null;
  async function check(endpoint, state) {
    if (session !== state) return;
    const controller = new AbortController();
    state.controllers.add(controller);
    const timeout = setTimeout(() => controller.abort(), endpoint.timeoutMs);
    let result;
    try {
      const response = await fetchImpl(endpoint.url, {signal: controller.signal, redirect: 'manual'});
      if (response.body) await response.body.cancel();
      result = {id: endpoint.id, status: response.status, ok: response.ok};
    } catch {
      result = {id: endpoint.id, status: null, ok: false};
    } finally {
      clearTimeout(timeout);
      state.controllers.delete(controller);
    }
    if (session !== state) return;
    try { await onResult(result); } catch { /* isolate consumer failures */ }
    if (session !== state) return;
    const timer = setTimeout(() => { state.timers.delete(timer); void check(endpoint, state); }, endpoint.intervalMs);
    state.timers.add(timer);
  }
  return {
    start() {
      if (session) return;
      const state = {timers: new Set(), controllers: new Set()};
      session = state;
      for (const endpoint of config) void check(endpoint, state);
    },
    stop() {
      const state = session;
      session = null;
      if (!state) return;
      for (const timer of state.timers) clearTimeout(timer);
      for (const controller of state.controllers) controller.abort();
    }
  };
}
