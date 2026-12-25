# afisha-web

One page with the list of events. Vite, React, TypeScript; no server of its own: the result is a folder of files.

```bash
npm ci
npm run dev        # http://localhost:5173
npm run check      # everything that the pipeline checks
npm run build      # the folder dist/
```

## The address of the page

GitHub Pages serves the site from a folder, `https://<user>.github.io/<repository>/`. Vite must know the folder when it builds, the pipeline gives it in `BASE_PATH`:

```bash
BASE_PATH=/afisha/ npm run build
```

## The address of the API

`public/config.json` is copied to `dist/` as it is, and the page reads it when it opens:

```json
{ "apiUrl": "http://localhost:3000" }
```

Empty address: the page shows examples. One build serves every environment, only this file differs. It is public, like everything in `dist/`: no secrets here.

The API must allow the page: `CORS_ORIGINS=http://localhost:5173` in `apps/api/.env`.

## The contract

`src/api/schema.d.ts` is made from `../api/openapi.json` and is never edited by hand:

```bash
npm run api:types  # after every change of openapi.json; commit the result
npm run api:check  # is it fresh?
```

TypeScript stays at 6 and `overrides` is in `package.json` because of `openapi-typescript` 7: it officially knows only TypeScript 5, works with 6, and breaks with 7.
