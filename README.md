# my-app

A TypeScript monorepo with a multi-process architecture using CouchDB as the single source of truth.

## Architecture

Three independent processes communicate exclusively through the database — no shared memory, no direct IPC.

```
┌─────────────────────────────────────────────────────┐
│                   CouchDB                           │
│         (single source of truth)                    │
└──────────────┬──────────────────┬───────────────────┘
               │                  │
    ┌──────────▼──────┐   ┌───────▼──────────┐
    │   Web API       │   │   REPL CLI        │
    │  (packages/api) │   │  (packages/cli)   │
    │  Fastify        │   │  readline loop    │
    └─────────────────┘   └───────────────────┘
```

See [DESIGN.md](./DESIGN.md) for full architecture details.

## Packages

| Package | Description |
|---|---|
| `packages/core` | Shared business logic, repositories, and services (`@my-app/core`) |
| `packages/api` | Fastify REST API server (`@my-app/api`) |
| `packages/cli` | Interactive readline REPL (`@my-app/cli`) |

## Prerequisites

- Node.js 18+
- npm 10+
- Docker & Docker Compose

## Getting Started

**1. Start CouchDB**

```bash
docker-compose up -d
```

**2. Configure environment**

```bash
cp .env.example .env
```

Edit `.env` as needed:

```env
COUCHDB_URL=http://localhost:5984
COUCHDB_USER=admin
COUCHDB_PASSWORD=password
COUCHDB_DB=my-app
API_PORT=3000
API_HOST=0.0.0.0
```

**3. Install dependencies**

```bash
npm install
```

**4. Build**

```bash
npm run build
```

**5. Run**

Start the API server:

```bash
npm run dev:api
```

Start the REPL CLI:

```bash
npm run dev:cli
```

## Scripts

| Script | Description |
|---|---|
| `npm run build` | Compile all packages |
| `npm run dev:api` | Start the API in dev mode |
| `npm run dev:cli` | Start the REPL CLI in dev mode |
| `npm run clean` | Clean all build outputs |

## Tech Stack

- **Language**: TypeScript (ESM, Node16)
- **Database**: CouchDB (via `nano`)
- **Web framework**: Fastify
- **Monorepo**: npm workspaces
- **Build**: `tsc --build` with project references
