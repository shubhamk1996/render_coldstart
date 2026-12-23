# SDK reference

Import from `./src/index.js` in a source checkout; after npm publication, import from `api-health-monitor-kit`. The TypeScript declarations are in `src/index.d.ts`.

| Export | Contract |
|---|---|
| validateEndpoints(endpoints) | Validates and normalizes configuration; throws on invalid input |
| createMonitor(endpoints, options?) | Basic scheduler; returns start and stop; onResult receives id, ok, status |
| createReliabilityChecker(options?) | Returns async check(endpoint, {signal}?) |
| createHealthStats() | Returns record(result, now?) and get(id) |
| createHealthMonitor(endpoints, options?) | Returns start, stop, getStats(id) |
| createWebhookNotifier(options) | Returns async notify(result, health), true only when a notification is successfully delivered |
| createEndpointMonitor(endpoints, options?) | Health monitor with optional webhook and onResult |

## Reliability and scheduling

HTTP 2xx is healthy. Network errors, 408, 429 and 5xx are retryable; other unsuccessful statuses are not. Redirects are not followed. Exponential backoff is bounded by maxDelayMs. Each endpoint starts immediately, then waits intervalMs after its check and callback finish. Start and stop are idempotent. Stop cancels scheduled checks and signals active fetches; running callbacks may finish. Health statistics persist across stop/start in the same instance.

## Result fields

CheckResult: id, ok, status (null on network/timeout), attempts, responseTimeMs (last attempt), totalTimeMs (all attempts and backoff), error (null or network/aborted-or-timeout). HealthStats: checks, successes, failures, totalResponseMs, downSince, lastCheckedAt, status, observedDowntimeMs, uptimePercent, averageResponseTimeMs. Timestamps are epoch milliseconds. Uptime is successful checks divided by total checks; downtime is estimated from observations, not continuous measurement. Unknown endpoint stats return null.

## Webhooks

Options: url, timeoutMs (1–60000, default 5000), fetchImpl, onError(error,event,id). POST JSON contains event, result, health. First down observation and transitions trigger notifications; initial healthy state does not. Failed delivery may retry on a subsequent matching observation; no immediate retry, durable queue or exactly-once guarantee. Use HTTPS and trusted configuration. See SECURITY-NOTES.md.

## TypeScript

Types exported: Endpoint, CheckResult, BasicCheckResult, HealthStats, ReliabilityOptions, WebhookOptions, MonitorOptions, HealthMonitor. See examples/sdk.mts for a typed example. Custom fetch must honor AbortSignal; callbacks should complete promptly.
