# api-health-monitor-kit

A dependency-free Node.js toolkit for monitoring authorized HTTP(S) endpoints. Includes multi-endpoint scheduling, retries, response-time metrics, sample-based uptime, CLI commands, JavaScript and TypeScript APIs, and best-effort webhook notifications.

## Quick start

Requires Node.js 22 or 24 (tested). Clone this repository and run:

```sh
npm ci --ignore-scripts
node bin/endpoint-monitor.js validate --config examples/config.json
node bin/endpoint-monitor.js check --config examples/config.json --json
node bin/endpoint-monitor.js watch --config examples/config.json
```

`check` exits 1 when any endpoint is unhealthy and 2 on configuration or execution errors. Stop watch with Ctrl+C. No npm registry release is claimed.

## npm installation (planned release)

After publication, install with `npm install api-health-monitor-kit` and import from `api-health-monitor-kit`. For CLI use, install globally with `npm install -g api-health-monitor-kit`, then run `api-health-monitor-kit watch --config config.json`. The package is not yet published; use the source checkout instructions above for now.

## SDK

```js
import { createEndpointMonitor } from './src/index.js';
const monitor = createEndpointMonitor([{id:'example',url:'https://example.com',intervalMs:60000,timeoutMs:5000}], {
  onResult(result, health) { console.log(result, health); }
});
monitor.start();
process.once('SIGINT', () => monitor.stop());
```

## Documentation

- [CLI and configuration reference](docs/CLI.md)
- [JavaScript and TypeScript API reference](docs/API.md)
- [JavaScript example](examples/sdk.mjs)
- [TypeScript example](examples/sdk.mts)
- [Example configuration](examples/config.json)

## Testing and security

Run `npm test` and `npm audit --omit=dev --audit-level=low`. Only monitor endpoints you are authorized to access. Redirects are not followed. Uptime is sample-based; webhooks are best effort. See [security notes](SECURITY-NOTES.md), [security policy](SECURITY.md), and [contributing](CONTRIBUTING.md).

## License

ISC. See [LICENSE](LICENSE).
