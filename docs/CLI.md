# CLI reference

Run `node bin/endpoint-monitor.js <command> --config <file> [--json]` from the repository. After npm publication and global installation, use `api-health-monitor-kit <command> --config <file> [--json]`. `-c` aliases `--config`; `-h` or `--help` displays usage.

| Command | Behavior |
|---|---|
| validate | Validate JSON configuration without network requests |
| check | Check all endpoints concurrently, including configured retries |
| watch | Check immediately and schedule subsequent checks after completion |

Exit codes: 0 successful check or validation; 1 at least one unhealthy endpoint in check mode; 2 invalid arguments, configuration or execution error. JSON output is one object per result; validation prints a single summary. Watch stops on SIGINT or SIGTERM. CLI does not configure webhooks; use the SDK for notifications.

## Configuration

See `examples/config.json`. `endpoints` must be a nonempty array. Each entry needs a unique nonblank string `id` and an HTTP(S) `url` without embedded credentials. `intervalMs` defaults to 60000, range 1000–2147483647. `timeoutMs` defaults to 10000, range 1–intervalMs; set explicitly for shorter intervals. Optional `reliability` accepts only `retries` (0–10, default 2), `baseDelayMs` (positive integer, default 250), and `maxDelayMs` (baseDelayMs–60000, default 5000). All durations are milliseconds.
