# A server without a cloud

One machine with Docker. Nothing is built here: the image comes from the registry by its digest.

## Once

```bash
cp ../apps/api/.env.production.example .env.production.local   # fill it in, git does not see it
```

## Start a release by hand

```bash
export API_IMAGE=ghcr.io/<owner>/afisha-api@sha256:...         # from the page of the run on GitHub
docker compose --env-file .env.production.local -f compose.release.yaml up -d --wait
```

`./watch.sh` in a second terminal shows for how long nobody answers.

## Files

| File | What it does |
|---|---|
| `compose.release.yaml` | the server: the API, the worker, PostgreSQL, Redis |
| `check.sh` | is the right image running, does it work; only reads |
| `watch.sh` | measures the silence during a deploy |
| `smoke.sh`, `scenario.mjs` | for the pipeline: a new empty server, one sign-up, everything is deleted |
