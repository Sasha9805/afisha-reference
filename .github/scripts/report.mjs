// node report.mjs <folder>: a Markdown table from the JSON reports of vitest.
// The name is in the file: report-unit-node-26.json. The folder says nothing: download-artifact
// makes a subfolder for each of several artifacts, but not for a single one
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const folder = process.argv[2];
const all = existsSync(folder) ? readdirSync(folder, { recursive: true }) : [];
const files = all.filter((file) => file.endsWith('.json')).sort();

console.log('### Tests of the API\n');
console.log('| Report | Passed | Failed | Seconds |');
console.log('|---|---|---|---|');
for (const file of files) {
  const report = JSON.parse(readFileSync(join(folder, file), 'utf8'));
  const end = Math.max(...report.testResults.map((test) => test.endTime));
  const seconds = ((end - report.startTime) / 1000).toFixed(1);
  const name = basename(file, '.json').replace('report-', '');
  console.log(
    `| ${name} | ${report.numPassedTests} | ${report.numFailedTests} | ${seconds} |`,
  );
}
if (files.length === 0) console.log('| no reports | | | |');
console.log(`\nPaths in the contract: ${process.env.CONTRACT_PATHS || 'unknown'}`);
