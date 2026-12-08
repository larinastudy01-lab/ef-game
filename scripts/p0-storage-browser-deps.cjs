// Browser audit dependencies stay outside the application package/lockfile.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const candidates = [
  '.tmp/p0-storage-tools/node_modules/playwright-core',
  '.tmp/paper-film-tools/node_modules/playwright-core',
  '.tmp/ef-forest-browser/node_modules/playwright-core',
  'node_modules/playwright-core',
];
const installed = candidates.map(dir => path.join(root, dir)).find(dir => fs.existsSync(dir));
if (!installed) {
  throw new Error('Storage browser audits require playwright-core in .tmp/p0-storage-tools/node_modules. See docs/p0-storage-test-results.md.');
}
module.exports = { playwright: require(installed) };
