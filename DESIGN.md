# Architecture Design

## Overview

This project uses a **multi-process architecture** with CouchDB as the single source of truth. Three independent processes communicate exclusively through the database — no shared memory, no direct IPC.

```
┌─────────────────────────────────────────────────────┐
│                   CouchDB                           │
│         (single source of truth)                    │
│   Documents + Changes Feed + Mango Queries          │
└──────────────┬──────────────────┬───────────────────┘
               │                  │
    ┌──────────▼──────┐   ┌───────▼──────────┐
    │   Web API       │   │   REPL CLI        │
    │  (packages/api) │   │  (packages/cli)   │
    │                 │   │                   │
    │  REST / JSON    │   │  Interactive      │
    │  Fastify        │   │  readline loop    │
    └─────────────────┘   └───────────────────┘
           ▲
    External clients
    (browsers, mobile,
     other services)
```

---

## Why Multi-Process

| Concern | Multi-Process | Single Process |
|---|---|---|
| **Lifecycle** | REPL and API start/stop independently | Crashing REPL kills the API |
| **Deployment** | API runs on a server; REPL runs on a dev machine | Forces both to co-locate |
| **Scaling** | Run multiple API instances behind a load balancer | Cannot scale selectively |
| **Security** | REPL gets admin DB permissions; API gets restricted | Shared permission surface |
| **Blocking I/O** | REPL's interactive stdin does not affect API event loop | stdin blocks everything |

---

## Internal Layer Structure

Each process follows the same layered internal structure. The **Service and Repository layers live in `packages/core`** and are shared between all processes.

```
┌──────────────────────────────────────┐
│         Interface Layer              │  HTTP routes / REPL commands
├──────────────────────────────────────┤
│         Service / Use-Case Layer     │  Business logic  (packages/core)
├──────────────────────────────────────┤
│         Repository Layer             │  CouchDB adapter (packages/core)
├──────────────────────────────────────┤
│         CouchDB                      │
└──────────────────────────────────────┘
```

Adding a third consumer (e.g. a queue worker) requires only a new package that imports `@my-app/core` — the service and repository layers need no changes.

---

## Monorepo Layout

```
my-app/
├── packages/
│   ├── core/                  shared business logic + CouchDB repository
│   │   └── src/
│   │       ├── db.ts                  nano client factory
│   │       ├── repositories/          one file per document type
│   │       ├── services/              use-case functions
│   │       └── index.ts               barrel export
│   │
│   ├── api/                   Web API process (Fastify)
│   │   └── src/
│   │       ├── server.ts              entry point, wires DB + routes
│   │       └── routes/                one file per resource
│   │
│   └── cli/                   REPL process (readline)
│       └── src/
│           ├── repl.ts                interactive loop
│           └── commands/              one file per command group
│
├── package.json               npm workspaces
├── tsconfig.base.json         shared TypeScript options
├── tsconfig.json              root project references
├── docker-compose.yml         CouchDB service
├── .env.example               environment variable template
└── DESIGN.md                  this file
```

---

## CouchDB Design Decisions

### Document Schema
Every document carries a `type` discriminator field. This allows Mango queries to filter by document kind without separate databases.

```json
{
  "_id": "...",
  "_rev": "...",
  "type": "item",
  "name": "...",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### Mango Indexes
Index definitions live in `packages/core` so both processes use identical query definitions. Indexes should be created on application startup before any queries run.

### Changes Feed
The CouchDB `_changes` feed (`?feed=longpoll`) serves as a lightweight event bus between processes. Use it before reaching for Redis or Kafka.

```
Process A writes document
       ↓
  CouchDB emits change
       ↓
Process B receives via _changes feed
       ↓
  Process B reacts (e.g. sends notification, updates cache)
```

### Per-Process Credentials
| Process | CouchDB Role | Rationale |
|---|---|---|
| `packages/api` | Read/write on app database | Serves external clients; least privilege |
| `packages/cli` | Admin | Developer tool; needs schema migrations, index management |

Never share credentials between processes.

---

## Technology Choices

| Concern | Choice | Rationale |
|---|---|---|
| Language | TypeScript (ESM, Node16) | Type safety across all packages |
| Monorepo | npm workspaces | No extra tooling; native to npm |
| Build | `tsc --build` (project references) | Incremental, cross-package |
| Database client | `nano` | Thin, well-typed CouchDB wrapper |
| Web framework | Fastify | Fast, TypeScript-native, schema-first |
| REPL | Node `readline` | Zero dependencies; sufficient for CLI |

---

## Scaling Path

```
Start simple                       Scale later
──────────────────────────────────────────────────────
Single node + Docker Compose  →  Multiple API instances
                                  behind a load balancer

CouchDB Changes Feed          →  Dedicated worker processes
as event bus                      consuming the same feed

Single CouchDB node           →  CouchDB cluster or
                                  BigCouch-compatible service

packages/core                 →  Publish as private npm
shared in-repo                    package if services split
                                  into separate repositories
```

---

## Decision Log

| Date | Decision | Reason |
|---|---|---|
| Initial | Multi-process over single process | Lifecycle isolation, independent scaling |
| Initial | CouchDB over PostgreSQL | Built-in replication, Changes Feed as event bus, schema flexibility |
| Initial | Shared `packages/core` over duplicated logic | Single place to update queries, types, and business rules |
| Initial | ESM (`"type": "module"`) throughout | Future-proof; Node16 module resolution enforced by TypeScript |
