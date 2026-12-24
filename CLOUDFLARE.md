# Deploying the webapp on Cloudflare Workers

The app is a client-side Vite build served by Workers Static Assets, with every unknown
path falling back to `index.html`. A small Worker (`cloudflare/worker.js`) runs only for
`/sitemap.xml`, serving the knowledge-base sitemap from `https://api.resolvemeq.net`.

| File | Replaces (Netlify) |
| --- | --- |
| `wrangler.jsonc` | `[build]` settings, SPA `/* → /index.html` |
| `cloudflare/_headers` | `public/_headers` and the `[[headers]]` in `netlify.toml` |
| `cloudflare/worker.js` | the `/sitemap.xml` proxy rewrite |

`npm run build:cloudflare` builds and copies `cloudflare/_headers` over `build/_headers`,
so the Netlify build is unaffected until cutover. It defaults `VITE_API_URL` to
`https://api.resolvemeq.net` and `VITE_GOOGLE_CLIENT_ID` to the production client ID
(both are public values that end up in the bundle anyway).

## 1. Create the Worker (once)

Cloudflare dashboard → **Workers & Pages → Create → Import a repository** → this repo.

- Build command: `npm run build:cloudflare`
- Deploy command: `npx wrangler deploy`
- Production branch: `master`
- Build variables: `NODE_VERSION=22`

The first deploy is served at `resolvemeq-app.<account>.workers.dev`. To sign in there
while testing, temporarily add that address to:

- Google Cloud Console → the OAuth client → **Authorized JavaScript origins**
- `CORS_ALLOWED_ORIGINS` in the backend `.env` (then restart web)

Remove both after cutover.

From the command line instead: `npx wrangler login`, then `npm run deploy:cloudflare`.

## 2. Cutover

1. In **DNS**, note the current `app` record (for rollback), then delete it.
2. In the Worker → **Settings → Domains & Routes → Add → Custom domain**, add
   `app.resolvemeq.net`. Cloudflare creates the DNS record and certificate.
3. Check sign-in (email and Google), a request page, and `/sitemap.xml`.

Nothing changes on the backend: the domain stays `app.resolvemeq.net`, so CORS, Google
origins and Slack/OAuth callbacks are already correct.

Rollback: remove the custom domain and recreate the DNS record noted in step 1.

## 3. After a week on Cloudflare

Remove `netlify.toml` and `public/_headers`, and disconnect the Netlify site.
