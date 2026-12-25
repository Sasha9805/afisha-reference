# A server without a cloud

One machine with Docker. Nothing is built here: the image comes from the registry by its digest.

## Once

```bash
cp ../apps/api/.env.production.example .env.production.local   # fill it in, git does not see it
```

## Deploy and go back

```bash
./deploy.sh ghcr.io/<owner>/afisha-api@sha256:...   # the line is on the page of the run on GitHub
./rollback.sh                                       # the release before this one
cat .release .release.previous                      # what works now, what worked before
```

A release that does not pass `check.sh` is replaced by the old one at once. The tables never go back:
a migration only adds; what is not needed is taken away one release later.

```bash
. ./common.sh; export API_IMAGE=$(cat .release)     # now `docker compose ps` and `logs` work here
```

`./watch.sh` in a second terminal shows for how long nobody answers.

## Files

| File | What it does |
|---|---|
| `compose.release.yaml` | the server: the API, the worker, PostgreSQL, Redis |
| `deploy.sh` | pull, migrations, new containers, check, or back |
| `rollback.sh` | `deploy.sh` with the previous image |
| `common.sh` | settings of the scripts |
| `check.sh` | is the right image running, does it work; only reads |
| `watch.sh` | measures the silence during a deploy |
| `smoke.sh`, `scenario.mjs` | for the pipeline: a new empty server, one sign-up, everything is deleted |
