# Task

Welcome — thanks for taking the time. The repo is a tiny standalone Next.js app that simulates a third-party data integration end-to-end. Two providers (FakeFit and FakeRing) live as additional API routes in the same Next.js app, so the whole OAuth → token storage → sync loop runs with zero external setup.

Spend a few minutes running it before we start so you know what's in front of you:

```bash
pnpm install && pnpm dev
# open http://localhost:3000
```

Click *Connect FakeFit* → walk through the consent screen → confirm you land back on `/integrations` with FakeFit connected. Click *Sync now* a couple of times.

When you're ready, open `lib/`, `app/api/integrations/`, and `app/api/fake-fit/` and skim. Read [README.md](./README.md) — the *Architecture notes* section is the fastest orientation.

---

## Primary

**Add FakeRing as a second provider end-to-end.**

Right now the FakeRing card on `/integrations` shows up, but clicking *Connect FakeRing* returns `501 not_implemented` from `app/api/integrations/[provider]/start/route.ts`. The fake-provider side (`/api/fake-ring/*`) is already running and ready to accept your traffic — your job is to make the integration-app side work for FakeRing the same way it works for FakeFit:

- Connect (start → consent screen → callback → tokens persisted)
- Sync (fetch from FakeRing's data endpoint, normalize, persist)
- Disconnect (already works generically)

You'll discover that FakeRing differs from FakeFit in a few ways. **Refactor the abstraction along the way so adding a third provider would be straightforward.** The current structure is intentionally a hardcoded `if/else` ladder — feel free to reshape it.

---

## Stretch — if there's time

The existing sync appends without de-duping. Run *Sync now* on FakeFit twice and you'll see the record count grow past 7. **Make sync idempotent.**

---

## What we'll talk about

We'll be pair-coding, narrate as you go. Things we're likely to ask:
- What did you change about the abstraction, and why?
- Where do you think this would fall over under load?
- If we moved tokens off in-memory storage to Supabase, sketch the row-level-security policy you'd write.
- What would you insist on adding before shipping this to production?

There are no trick questions. Push back on anything that looks wrong.
