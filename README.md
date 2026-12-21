# ANIMA — The Intelligence of Who You Are

> ANIMA is an engineering handoff pilot within the FRAMS repository.

## Try the handoff

Open `/handoff` to import plain-text or Markdown notes, choose excerpts, and export a brief with source filenames and line numbers. Files stay in the browser tab. The guided prototype at `/demo` uses fictional data and scripted answers; it needs no API or account.

The wider ANIMA codebase also includes a digital twin, memory, and a knowledge graph. These are not required for the local handoff or claimed as production-ready. See the [pilot plan](docs/BUYER-PILOT.md) and [release gates](docs/PILOT-RELEASE-GATES.md).

## Repo layout

```
packages/shared    Domain types shared across services
services/api       NestJS + GraphQL core (identity, twin, memory, RAG, agents)
services/trust     Python FastAPI Trust Service (face = trust layer only)
services/web       Next.js app (premium UI, 3D galaxy)
infra/             Docker Compose + Dockerfiles + Kubernetes manifests
docs/              VISION · ARCHITECTURE · ROADMAP
```

## Quick start

```bash
npm install
cp .env.example .env        # set ANIMA_JWT_SECRET (≥ 32 chars)
npm run infra:up            # postgres, neo4j, redis, qdrant
npm run dev:api             # API (:4000)
npm run dev:web             # Web (:3000)
```

Then open **http://localhost:3000**. Try the handoff first, or register with a passkey to explore the authenticated pilot. Face sign-in and enrollment are not exposed in this pilot.

## Documentation

- [VISION.md](docs/VISION.md) — product design (all 20 deliverables)
- [ARCHITECTURE.md](docs/ARCHITECTURE.md) — system design & key flows
- [ROADMAP.md](docs/ROADMAP.md) — roadmap & runbook

## Stack

Next.js 15 · NestJS 11 · GraphQL (code-first) · TypeORM/PostgreSQL · Neo4j ·
Redis · Qdrant · FastAPI + face_recognition · Tailwind · Framer Motion ·
Three.js (react-three-fiber) · WebAuthn · Docker · Kubernetes
