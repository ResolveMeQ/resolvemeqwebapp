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

To test on a `workers.dev` address first, set `"workers_dev": true` temporarily and add that
address to the Google OAuth client's JavaScript origins and to `CORS_ALLOWED_ORIGINS`.

From the command line instead: `npx wrangler login`, then `npm run deploy:cloudflare`.

## 2. Domain

`wrangler.jsonc` attaches `app.resolvemeq.net` to this Worker; deploying creates the DNS
record and certificate. The domain is unchanged, so CORS, Google origins and OAuth callbacks
need no backend change. `workers_dev` is off.

Rollback to Netlify: in the Workers dashboard remove the custom domain, then in DNS create
`app` as CNAME `resolvemeqapp.netlify.app` (proxied).

## 3. After a week on Cloudflare

Remove `netlify.toml` and `public/_headers`, and disconnect the Netlify site.
