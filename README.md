# bo-mini-integrations

A small standalone Next.js app that simulates a third-party data integration pipeline end-to-end. Designed as a sandbox for an interview pair-coding session.

The repo contains **three things in one Next.js app**:

1. The **integrating app** — a connect/disconnect/sync UI plus the API routes that drive the OAuth flow, persist tokens, and pull provider data.
2. **FakeFit and FakeRing**, two **in-repo fake providers** — additional API routes that act like external OAuth providers (consent screen, token endpoint, data endpoint, refresh). Lets the whole pipeline run with zero external dependencies.
3. **Seeded JSON data** in `data/` for users and provider responses.

There is no real authentication, no database, and no external API. Tokens and synced records live in module-level in-memory `Map`s and reset on cold start.

---

## Running locally

```bash
pnpm install        # or npm install
cp .env.example .env.local
# generate a 32-byte base64 secret for STATE_SECRET:
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
# paste the output into .env.local as STATE_SECRET=...

pnpm dev            # http://localhost:3000
```

Open `http://localhost:3000` — it redirects to `/integrations`. You'll see two cards:

- **FakeFit** — fully wired. Click *Connect FakeFit* → consent screen → *Allow* → you're back on `/integrations` with FakeFit connected and 7 records synced.
- **FakeRing** — partially wired. The fake-provider routes (`/api/fake-ring/*`) are running; clicking *Connect FakeRing* currently returns `501 not_implemented` from the integration-app side. Wiring that up is the interview task — see [TASK.md](./TASK.md).

Click *Sync now* on the FakeFit card a few times. Notice the record count grows past the 7 actual records. That duplication is intentional (see TASK.md).

---

## Deploying to Vercel

1. Push this directory to its own GitHub repo.
2. Import the repo on Vercel — it auto-detects Next.js.
3. Set environment variables on the Vercel project:
   - `STATE_SECRET` — generate with the `node -e` command above.
   - `FAKE_FIT_CLIENT_ID`, `FAKE_FIT_CLIENT_SECRET` — copy values from `.env.example` (they validate against the in-repo fake provider).
   - `FAKE_RING_CLIENT_ID`, `FAKE_RING_CLIENT_SECRET` — same.
   - `BASE_URL` — leave unset; the app falls back to `https://${VERCEL_URL}` automatically.
4. Deploy.

Tokens and synced records live in serverless function memory, so a cold start (or a redeploy) wipes connection state. That's fine for a 45-minute interview session.

---

## Project layout

```
bo-mini-integrations/
├─ app/
│  ├─ page.tsx                              # redirect → /integrations
│  ├─ integrations/page.tsx                 # RSC: lists providers, connect/sync/disconnect
│  └─ api/
│     ├─ integrations/                      # the integrating app's API
│     │  ├─ route.ts                        # GET list of active integrations
│     │  └─ [provider]/
│     │     ├─ route.ts                     # DELETE → revoke
│     │     ├─ start/route.ts               # POST → mint state, return authUrl
│     │     ├─ callback/route.ts            # GET → exchange code, persist tokens, redirect
│     │     └─ sync/route.ts                # POST → fetch + normalize + persist
│     ├─ fake-fit/                          # in-repo FakeFit provider
│     │  ├─ oauth/authorize/route.ts        # consent screen + decision handler
│     │  ├─ oauth/token/route.ts            # token + refresh grants (no rotation)
│     │  └─ v1/sleep/route.ts               # protected data endpoint
│     └─ fake-ring/                         # in-repo FakeRing provider
│        ├─ oauth/authorize/route.ts        # consent screen + decision handler
│        ├─ oauth/token/route.ts            # token + refresh grants (rotates refresh tokens)
│        └─ v1/sleep/route.ts               # protected data endpoint (sleep_seconds, nights[])
├─ components/integration-card.tsx          # client island: Connect/Sync/Disconnect
├─ lib/
│  ├─ oauth-state.ts                        # AES-256-GCM state envelope + PKCE helpers
│  ├─ providers.ts                          # ProviderConfig record
│  ├─ integrations.ts                       # token CRUD + refresh-on-expiry + sync helpers
│  ├─ sync.ts                               # provider-specific normalize step
│  ├─ store.ts                              # users + in-memory token / sync stores
│  └─ fake-provider-store.ts                # in-memory state for FakeFit / FakeRing
├─ data/
│  ├─ users.json                            # 5 dummy users (id, name, phone, timezone)
│  ├─ fake-fit-users.json                   # mapping FakeFit user ↔ bo user
│  └─ fake-fit-sleep.json                   # 7 nights of sleep per user
├─ proxy.ts                                 # Next 16 proxy: sets a default userId cookie
├─ next.config.mjs
├─ postcss.config.mjs
├─ tsconfig.json
├─ package.json
├─ TASK.md                                  # the interview brief
└─ README.md
```

---

## Architecture notes

**OAuth flow.** When you click *Connect FakeFit*:

1. Browser → `POST /api/integrations/fakefit/start` — server mints an encrypted state envelope (AES-256-GCM, 10-minute TTL, includes `userId`, `provider`, and a PKCE code verifier) and returns the authorization URL.
2. Client redirects browser → `/api/fake-fit/oauth/authorize?...` (the in-repo fake provider).
3. Consent screen renders. Clicking *Allow* makes the fake provider redirect → `/api/integrations/fakefit/callback?code=&state=`.
4. The callback route decrypts the state, verifies the provider matches, exchanges the code (with PKCE verifier) at `/api/fake-fit/oauth/token`, persists the tokens, kicks off a fire-and-forget initial sync, and redirects to `/integrations?connected=fakefit`.

**Identity (no auth).** A `userId` cookie is set by `proxy.ts` on first visit and defaults to `u_sarah`. In real Bo this is Supabase auth — here it's just a cookie pointing into `data/users.json`.

**Storage (in-memory).** `lib/store.ts` and `lib/fake-provider-store.ts` define module-level `Map`s. Reset on cold start. In real Bo, tokens live in a Supabase `integrations` table protected by RLS.

**Provider abstraction.** `lib/providers.ts` defines a `ProviderConfig` record keyed by provider name. The OAuth flow honours that config, but the **normalize step** in `lib/sync.ts` is a hardcoded `if (provider === "fakefit") ... else if (provider === "fakering") ...`. Same shape Bo has today. The TASK invites you to push back on this.

---

## Relationship to real Bo

This repo is a paraphrased shape of Bo's real `apps/web/app/api/ios/v1/integrations/*` and `packages/bo-core/src/integrations.ts` surfaces. None of Bo's actual code, prompts, schemas, or business logic is here. The mirroring is intentional so anyone who later touches Bo's real integrations code feels at home.
