// How long we wait for the pipeline. Only reads:
// gh api 'repos/<user>/<repo>/actions/runs?per_page=100' | node .github/scripts/pipeline-times.mjs
import { readFileSync } from 'node:fs';

const { workflow_runs: runs } = JSON.parse(readFileSync(0, 'utf8'));
const seconds = (run) => (new Date(run.updated_at) - new Date(run.run_started_at)) / 1000;
// a second attempt has other times
const done = runs.filter((run) => run.status === 'completed' && run.run_attempt === 1);

function show(name, times) {
  const sorted = times.toSorted((a, b) => a - b);
  const middle = sorted[Math.floor(sorted.length / 2)];
  console.log(`| ${name} | ${sorted.length} | ${middle ?? '-'} | ${sorted.at(-1) ?? '-'} |`);
}

console.log('| What | How many | Median, s | Longest, s |');
console.log('|---|---|---|---|');

// a pull request is green when the slowest of its workflows is green
const commits = Map.groupBy(
  done.filter((run) => run.event === 'pull_request'),
  (run) => run.head_sha,
);
const green = [...commits.values()].filter((all) =>
  all.every((run) => run.conclusion === 'success'),
);
show(
  'from a push to a green pull request',
  green.map((all) => Math.max(...all.map(seconds))),
);

const main = done.filter((run) => run.event === 'push' && run.head_branch === 'main');
for (const name of new Set(main.map((run) => run.name))) {
  const good = main.filter((run) => run.name === name && run.conclusion === 'success');
  show(`from a merge to the end of \`${name}\``, good.map(seconds));
}

const red = done.filter((run) => run.conclusion === 'failure').length;
console.log(`\nRed runs: ${red} of ${done.length}. A wait for an approval is inside the times.`);
