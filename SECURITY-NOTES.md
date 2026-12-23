# Security boundaries

The CLI and SDK are trusted-operator tools, not an untrusted URL submission service. Only monitor authorized endpoints. Private network endpoints are intentionally supported; do not expose configuration to untrusted users. HTTP and HTTPS only, no embedded URL credentials, no redirect following. Prefer HTTPS for webhooks. Webhook URLs may contain secrets; keep configuration private.

## Operational limitations

Timeouts and cancellation rely on fetch implementations honoring AbortSignal. Custom fetch implementations and callbacks must be trusted and bounded. A callback already running cannot be forcibly stopped; webhook requests already started can finish after stop. Webhooks are best-effort transition notifications, not guaranteed delivery; a failed notification is reported via onError and retried on a subsequent observation of the same state; there is no immediate retry or durable delivery guarantee. Retry delays are bounded exponential backoff, not Retry-After aware. Uptime is sample-based and downtime is an observation estimate. Mock concurrency measurements are not production capacity guarantees.

The legacy HTTP entrypoint now uses native Node HTTP and monitors only an explicitly configured MONITOR_URL. No automatic self-pinging by default. Runtime dependencies are removed; CI audits the committed lockfile. These notes do not certify the absence of vulnerabilities.

## Review disposition

Trusted configuration, cooperative custom fetch cancellation, and best-effort notifications are intentional scope boundaries, not guarantees of an untrusted multi-tenant service. Deployments requiring stronger isolation or durable delivery need additional controls. Dependency audit and regression checks are enforced by CI.
