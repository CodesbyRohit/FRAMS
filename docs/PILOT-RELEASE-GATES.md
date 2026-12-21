# ANIMA pilot release gates

The previous ANIMA backend failed to compile and then failed during Nest startup.
This candidate aligns the UI and GraphQL contracts, resolves Redis and vector-provider
initialization, and adds the Express 5 integration used by the API. The handoff
workspace remains local and usable without the backend.

## Verify locally

1. Use Node 24 and a fresh, disposable development database. Install with `npm ci`.
2. Set a test-only JWT secret of at least 32 characters in `.env`; keep the browser origin and WebAuthn relying-party ID aligned. Do not edit a live database or reuse customer credentials.
3. Start disposable Postgres and Redis. The repository's `npm run infra:up` can also start its optional graph and vector services where Docker is available.
4. Run `npm run typecheck`, `npm run test --workspace @anima/api -- --runInBand`, `node --test scripts/test-handoff-*.mjs`, and `npm run build`.
5. Start the built API with `npm run start:built --workspace @anima/api`; start the web server separately. Run `node scripts/smoke-pilot-api.mjs` against the disposable environment. It creates one synthetic unverified identity.
6. Use a passkey to register, sign out, and sign in again. For an automated local passkey smoke test, run `node scripts/smoke-pilot-passkey.cjs` with Playwright and Chromium available. Test on target devices before rollout.

## Before real customer data

- Keep face enrollment, face sign-in, and the unused URL-token SSE route off in the pilot.
- Decide the invite and recovery flow; production email ownership, targeted recovery, and multiple device support are not established by this test.
- Build workspace membership, isolation, and revocation tests before storing any team's notes server-side. The current handoff intentionally has no multi-user storage.
- Create and verify Postgres migrations and backup/restore. The tested dev stack creates its schema; production deployment must not use development schema synchronization.
- Verify optional Neo4j, Qdrant, and model providers independently before enabling those features. Citation marker checks only check numbering, not factual support.
- Run dependency, access-control and deployment QA against production-equivalent configuration. No public push or deployment was performed for this candidate.

## Verified in this candidate

- Built and booted Nest against PostgreSQL 17 and Redis 8; the health and GraphQL endpoints responded.
- In Chromium with a virtual authenticator: created a synthetic account, registered a passkey, opened the authenticated account, signed out, verified the old session was rejected, and signed in again. No real credentials or face data were used.
- The graph, vector index, hosted model, production migrations, and physical passkeys were not part of that smoke test.
