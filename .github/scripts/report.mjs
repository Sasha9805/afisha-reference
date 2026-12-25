// node report.mjs <folder>: a Markdown table from the JSON reports of vitest.
// Every artifact is a subfolder: <folder>/report-unit-node-26/report.json
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const folder = process.argv[2];
const names = existsSync(folder) ? readdirSync(folder).sort() : [];

console.log('### Tests of the API\n');
console.log('| Report | Passed | Failed | Seconds |');
console.log('|---|---|---|---|');
for (const name of names) {
  const report = JSON.parse(readFileSync(join(folder, name, 'report.json'), 'utf8'));
  const end = Math.max(...report.testResults.map((file) => file.endTime));
  const seconds = ((end - report.startTime) / 1000).toFixed(1);
  console.log(
    `| ${name.replace('report-', '')} | ${report.numPassedTests} | ${report.numFailedTests} | ${seconds} |`,
  );
}
if (names.length === 0) console.log('| no reports | | | |');
console.log(`\nPaths in the contract: ${process.env.CONTRACT_PATHS || 'unknown'}`);
