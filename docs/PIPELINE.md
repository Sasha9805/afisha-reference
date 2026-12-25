# The pipeline: what is done, what is open

Go through it twice a year and after every accident. A line without a proof is not done.

## What must be true

| | Question | Proof |
|---|---|---|
| [x] | Nothing gets into `main` without green checks, the owner too | ruleset `main`, its list of exceptions is empty |
| [x] | The rule asks for all five: `api-gate`, `web-gate`, `dependency-review`, `mobile-gate`, `workflow-lint` | `gh api repos/{owner}/{repo}/rules/branches/main` |
| [x] | What was checked is what is shipped, there is no second build | `publish` and `deploy` take an artifact of the same run |
| [x] | We can say which commit works now | `GET /health`, `build.json` |
| [ ] | There is a way back, and somebody has tried it | `deploy/rollback.sh`, tried on 25.12.2026. For the web: the job `deploy` of an older run, to be tried |
| [x] | A migration can be made from zero, and none is forgotten | the job `schema` |
| [x] | A token can do only what its job needs | `permissions: {}` on top of every file |
| [x] | Foreign text never becomes a command | `zizmor`, rule `template-injection` |
| [x] | Foreign code does not change by itself | actions by commit, `npm ci`, `strict-allow-scripts` |
| [x] | Somebody brings updates, somebody looks when nobody pushes | Dependabot, the run at night |
| [x] | Every job has a time limit, every settings screen is written down | `timeout-minutes`; the table in `README.md` |

## What is open

| | What | Why it can wait, or where it is done |
|---|---|---|
| [ ] | The server is our own computer, the deploy is by hand | the AWS book |
| [ ] | No keys of a cloud, but no cloud either: OIDC was only read | the AWS book |
| [ ] | The image is not scanned for holes in Alpine | needs one more tool; `npm audit` sees only packages |
| [ ] | `postgres:17` and `redis:8-alpine` are tags, not digests | they live as long as a test; the server has the same tags |
| [ ] | Nobody is told when the site is down | the pipeline ends with the deploy, monitoring is another thing |
| [ ] | A merge by the bot makes no image | `gh workflow run api.yml`, or the next merge of a person |
| [ ] | After 60 days of silence GitHub stops the run at night | one commit of the schedule starts it again |

## Three numbers

```bash
gh api 'repos/{owner}/{repo}/actions/runs?per_page=100' | node .github/scripts/pipeline-times.mjs
```

| Number | 25.12.2026 | Look for the reason when |
|---|---|---|
| from a push to a green pull request | 153 s, the longest 191 s | over 5 minutes: people stop waiting |
| from a merge to the end: `api` (an image), `web` (live) | 141 s; 108 s and the approval | over 10 minutes |
| back to the old version | 4 s of silence by `rollback.sh` | nobody has tried it for half a year |

The first number is the job `e2e` (67-83 s) after `static` (it waits 25-30 s): to make the pipeline
faster, begin there. The others work beside it and cost no time.
