# afisha-api

An API for events and sign-ups: NestJS 12, PostgreSQL, Redis. REST, GraphQL, WebSocket.

## Start

You need Node 26 and Docker.

```bash
npm ci
cp .env.example .env
docker compose up -d --wait            # PostgreSQL on 5433, Redis on 6380
npm run build && npm run db:migrate
npm run db:seed                        # deletes everything, writes examples
npm run start:dev                      # http://127.0.0.1:3000
```

- `GET /docs`: all REST routes. `POST /graphql`: the schema is in `schema.gql`.
- Example users: `admin@`, `ann@`, `boris@` (organizers), `vera@`, `gleb@`, `dina@example.com`; the password is `afisha-demo`.

## Commands

| Command | What it does |
|---|---|
| `npm run check` | everything before a commit: format, lint, types, unit, contract, e2e |
| `npm run openapi:export` | after a change of a REST route; commit `openapi.json` |
| `npm run db:generate -- src/db/migrations/Name` | a migration from the entities; read the file before you run it |
| `npm run start:worker` | the queue and the tasks by time in a separate process |
| `npm run start:notifier` | letters as a separate application (`NOTIFIER_ENABLED=true`) |

## Where things are

| Folder | What is there |
|---|---|
| `src/events`, `src/registrations`, `src/users` | the main rules |
| `src/auth` | tokens, sessions, global guards. **Every new route is closed**: open it with `@Public()` or `@OptionalAuth()` |
| `src/notifications`, `src/notifier` | letters: the queue, the worker, the second application |
| `src/seats`, `src/graphql` | two more doors to the same services |
| `src/common`, `src/config`, `src/db`, `src/health` | what everybody needs |
| `test` | e2e and database tests |

Rules that are easy to break:

- change an event only through `EventsService`, otherwise the cache and the sockets do not hear about it;
- a new setting is a field in `src/config/env.ts` and a line in `.env.example`;
- a new secret is also a name in `SECRETS`.

## Production on one server

```bash
cp .env.production.example .env.production.local    # fill it in
docker compose --env-file .env.production.local -f compose.prod.yaml up -d --build --wait
```

Migrations run by themselves before the start. The first admin is made by hand in the table `users`. `GET /health` is «alive», `GET /health/ready` is «ready».


