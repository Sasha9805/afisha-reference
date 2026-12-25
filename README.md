# afisha

One repository, several applications around one API: events and sign-ups.

| Folder | What is there |
|---|---|
| `apps/api` | the API: NestJS, PostgreSQL, Redis. It came with its history from its own repository |
| `apps/web` | the web page: Vite, React; a folder of files without a server |
| `apps/mobile` | the mobile application: React Native, Android only |
| `deploy` | a server in one file and the scripts for it |
| `infra` | the cloud in Terraform; `make up` and `make down` in the root |
| `.github` | what GitHub does by itself after a push |
| `docs` | the checklist of the pipeline; the same pipeline in other systems |

## Rules of the repository

- Every application has its own `package.json` and its own lock file. There is no `package.json` in the root and no npm workspaces: run commands in the folder of the application.
- The version of Node is in `.nvmrc`: `nvm use` reads it here, the pipeline reads it on GitHub.
- `main` is always ready for a release.

## Settings that are not in git

A clone does not bring them, a person makes them once on GitHub. The values of secrets are never written here.

| Setting | Level | Kind | Who reads it |
|---|---|---|---|
| ruleset `main` | repository | rule | GitHub, before every merge |
| `API_URL` | environment `github-pages` | variable | the job `deploy` of `web.yml` |
| `SITE_URL` | environment `mobile-release` | variable: `terraform -chdir=infra/base output -raw web_url`, no slash at the end | the job `build` of `release-mobile.yml` |
| `AFISHA_KEYSTORE_BASE64`, `AFISHA_KEYSTORE_PASSWORD`, `AFISHA_KEY_ALIAS`, `AFISHA_KEY_PASSWORD` | environment `mobile-release` | secrets, the key of the application | the job `build` of `release-mobile.yml` |
| `AWS_READY` | repository | variable, `true`: there is a cloud. Empty: the jobs about AWS are skipped | `aws-hello.yml`, the jobs `ecr` and `deploy` of `api.yml`, `deploy-aws` of `web.yml`, `infra.yml` |
| `AWS_ACCOUNT_ID` | repository | secret: it is not a key, but the logs of a public repository are open | the same |
| `ALERT_EMAIL` | repository | secret: a personal address | `infra.yml` |
| `OIDC_REPOSITORY`, `STATE_BUCKET`, `DOMAIN` | repository | variables, the same values as in `infra/base/terraform.tfvars` and `infra/backend.hcl`. No domain: do not make it | `infra.yml` |
| environment `infra`: only `main`, and an approval («Required reviewers») | repository | rule. Without it every merge becomes an administrator of the cloud | the job `apply` of `infra.yml` |
| environments `prod` and `prod-web`: only the branch `main` | repository | rule: the roles in AWS believe the name of the environment | AWS |
| «Allow auto-merge» | repository | switch | `dependabot-merge.yml` |

`GITHUB_TOKEN` is not in the list: GitHub makes a new one for every job, and it dies with the job.

## Start

```bash
nvm use
cd apps/api
npm ci
```

Then read `apps/api/README.md`.

## History of the API

The commits of the API were made when it was a separate repository, so their paths have no `apps/api/`:

```bash
git log --oneline <commit of the import>^2        # the whole history of the API
git blame apps/api/src/main.ts                    # works as usual
```
