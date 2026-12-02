// Audit-only preload. Do not load this into the application or production API.
const fs = require('node:fs');
const path = require('node:path');
let denied = 0;
const block = () => { denied++; throw Error('EF audit blocked an unmocked network request'); };
globalThis.fetch = async () => block();
for (const name of ['node:http', 'node:https']) {
  const transport = require(name);
  transport.request = block;
  transport.get = block;
}
process.on('exit', () => {
  const target = path.resolve(__dirname, '../artifacts/ef-core-audit/jest-network-guard.jsonl');
  fs.appendFileSync(target, JSON.stringify({ pid: process.pid, unmockedRequestsBlocked: denied }) + '\n');
});
