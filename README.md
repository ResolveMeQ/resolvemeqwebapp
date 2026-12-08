# ResolveMeQ web app

React app where an MSP owner or service desk lead sets up client workspaces, connects channels and directories, sets autonomy, and reviews tickets.

## Stack

- React 18 and Vite 7
- React Router 7
- Tailwind CSS 3.4
- JWT auth against the ResolveMeQ API (`VITE_API_URL`)

Sign-up and login call the API. Sessions are stored in `localStorage` (`access_token`, `refresh_token`, `user`). This is not mock auth.

## Scripts

```bash
npm install
npm run dev
npm run lint
npm test
npm run build
```

Node `>=20.19.0`.

Copy `.env.example` to `.env`. Do not commit `.env`.

```
VITE_API_URL=http://localhost:8000
VITE_APP_NAME=ResolveMeQ
VITE_GOOGLE_CLIENT_ID=
```

`VITE_GOOGLE_CLIENT_ID` is a public OAuth client id. Leave it empty to hide Google sign-in.

## What this app does not claim

- A product tour. The dashboard shows a setup checklist until the workspace, a client, a channel, a directory, and the autonomy page have been covered.
- That silence is the same as an explicit confirmation. Silence closes a ticket after the verification window and is counted separately on the proof report.
- That client workspaces are isolated by a word in the UI. The API checks team membership and, when the request names a workspace, returns that workspace only.
