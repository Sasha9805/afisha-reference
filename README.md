# afisha

One repository, several applications around one API: events and sign-ups.

| Folder | What is there |
|---|---|
| `apps/api` | the API: NestJS, PostgreSQL, Redis. It came with its history from its own repository |
| `apps/web` | the web page: Vite, React; a folder of files without a server |
| `apps/mobile` | the mobile application: React Native, Android only |
| `deploy` | a server in one file and the scripts for it |
| `.github` | what GitHub does by itself after a push |

## Rules of the repository

- Every application has its own `package.json` and its own lock file. There is no `package.json` in the root and no npm workspaces: run commands in the folder of the application.
- The version of Node is in `.nvmrc`: `nvm use` reads it here, the pipeline reads it on GitHub.
- `main` is always ready for a release.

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
