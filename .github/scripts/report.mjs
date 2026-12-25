// node report.mjs <folder>: a Markdown table from the JSON reports of vitest.
// The name and the attempt are in the file: report-unit-node-26-1.json. The folder says nothing:
// download-artifact makes a subfolder for each of several artifacts, but not for a single one.
// `gh run rerun --failed` repeats only the red jobs: for every report the newest attempt counts
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const folder = process.argv[2];
const files = existsSync(folder) ? readdirSync(folder, { recursive: true }) : [];
const newest = new Map();
for (const file of files) {
  const found = basename(file).match(/^report-(.+)-(\d+)\.json$/);
  if (!found) continue;
  const [, name, attempt] = found;
  if (Number(attempt) > (newest.get(name)?.attempt ?? 0)) {
    newest.set(name, { file, attempt: Number(attempt) });
  }
}

console.log('### Tests of the API\n');
console.log('| Report | Attempt | Passed | Failed | Seconds |');
console.log('|---|---|---|---|---|');
for (const [name, { file, attempt }] of [...newest].sort()) {
  const report = JSON.parse(readFileSync(join(folder, file), 'utf8'));
  const end = Math.max(...report.testResults.map((test) => test.endTime));
  const seconds = ((end - report.startTime) / 1000).toFixed(1);
  console.log(
    `| ${name} | ${attempt} | ${report.numPassedTests} | ${report.numFailedTests} | ${seconds} |`,
  );
}
if (newest.size === 0) console.log('| no reports | | | | |');
console.log(`\nPaths in the contract: ${process.env.CONTRACT_PATHS || 'unknown'}`);
