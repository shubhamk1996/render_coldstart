#!/usr/bin/env bash
set -euo pipefail
root="$PWD"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
npm pack --ignore-scripts --pack-destination "$tmp" --json > "$tmp/pack.json"
node --input-type=module - "$tmp/pack.json" <<'JS'
import fs from 'node:fs';
import assert from 'node:assert/strict';
const [p]=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
assert.equal(p.name,'api-health-monitor-kit');
const files=p.files.map(f=>f.path);
for(const f of ['package.json','LICENSE','src/index.js','src/index.d.ts','bin/endpoint-monitor.js','examples/config.json'])assert.ok(files.includes(f),f);
for(const f of files)assert.ok(/^(src\/|bin\/|examples\/|docs\/|index\.js$|package\.json$|README\.md$|LICENSE$|SECURITY\.md$|SECURITY-NOTES\.md$|CHANGELOG\.md$)/.test(f),f);
JS
cd "$tmp"
npm init -y >/dev/null
npm install --ignore-scripts --no-audit --no-fund "./$(node -p 'JSON.parse(require("node:fs").readFileSync("pack.json","utf8"))[0].filename')"
./node_modules/.bin/api-health-monitor-kit --help
./node_modules/.bin/api-health-monitor-kit validate --config "$root/examples/config.json" --json
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createReliabilityChecker} from 'api-health-monitor-kit';
const server=createServer((req,res)=>res.end('ok'));
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try {const result=await createReliabilityChecker({retries:0})({id:'local',url:`http://127.0.0.1:${server.address().port}`});assert.equal(result.ok,true);assert.equal(result.status,200);} finally {server.close();}
JS
printf '%s\n' "import {createEndpointMonitor,type Endpoint} from 'api-health-monitor-kit';" "const e:Endpoint={id:'a',url:'https://example.com'}; createEndpointMonitor([e]);" > smoke.mts
npx --yes --package=typescript@5.9.3 tsc --noEmit --strict --module nodenext --target es2022 smoke.mts
echo 'PACKAGE ACCEPTANCE PASS'
