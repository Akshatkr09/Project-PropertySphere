# PropertySphere

PropertySphere is a property listings, rental lifecycle and facilities-management platform. It supports public property discovery, tenant inquiries and visits, rental applications, owner review, leases, rent schedules, deposits, sandbox payments and maintenance.

> This is an educational assessment implementation. Payment settlement and signature confirmation are clearly marked sandbox-only. Document metadata is supported; an external object-storage provider must be configured before file bytes are stored. No real payment or legally binding signature is performed.

## Technology

- Next.js App Router, React, TypeScript and TanStack Query
- Node.js, Express REST API, Zod validation, JWT access tokens and rotating refresh tokens
- PostgreSQL with Prisma; database trigger prevents overlapping active leases
- FastAPI + Pydantic analytics and geospatial distance/area calculations
- Redis and PostgreSQL in Docker Compose
- Vitest, pytest, Docker Compose and GitHub Actions
- Vercel web hosting, Render API/service hosting, Neon PostgreSQL

## Main workflows

1. Visitors browse published properties and open a property detail page.
2. Tenants register, send an inquiry, request a site visit and submit one application per listing.
3. Owners create properties/units and publish them. Publishing creates active listing records for available units.
4. Owners review applications. Only approved applications can become a pending-signature lease.
5. Owners confirm the sandbox signature step. One database transaction activates the lease, creates the deposit and monthly rent schedule, and withdraws its listing from public search.
6. Tenants record assessment-only sandbox payments against due rent items.
7. Active tenants raise maintenance requests; owners and facility managers progress them through assigned, in-progress and resolved states.

## Prerequisites

- Node.js 22+
- Python 3.12+
- Docker Desktop with Docker Compose
- PostgreSQL 16 if not using Compose

## Local setup

```bash
cp .env.example .env
# Set DATABASE_URL and two distinct random JWT secrets in .env.
npm install
npm run db:generate
npm run db:push
npm run db:seed
```

Start services:

```bash
npm run dev
```

This starts Express at `http://localhost:4000`, Next.js at `http://localhost:3000`, and FastAPI at `http://localhost:8000`.

Or use Docker Compose:

```bash
docker compose up --build
```

Compose services: web `3000`, API `4000`, analytics `8000`, PostgreSQL `5432`, Redis `6379`.

## Demo accounts

The initial database schema is applied with `prisma db push`; the reviewed SQL migration also installs the PostgreSQL active-lease overlap trigger. For a new database, run the migration SQL from `apps/api/prisma/migrations/20261209170000_init/migration.sql` after schema creation to install that trigger. The seed script creates synthetic accounts with the password `DemoPass!2026`:

| Role | Email | Password |
|---|---|---|
| Owner | `owner@demo.propertysphere.test` | `DemoPass!2026` |
| Tenant | `tenant@demo.propertysphere.test` | `DemoPass!2026` |
| Facility manager | `facility@demo.propertysphere.test` | `DemoPass!2026` |

These are synthetic public demonstration accounts. Do not use them for real personal information or production activity.

### Live demonstration data

The hosted Neon database is preloaded with 3 demo accounts, 4 sample properties, 4 units, 3 active listings, an inquiry, a rental application, a requested site visit, an active lease with rent schedule and deposit, and 2 maintenance requests. Sample addresses are in Patna, Bihar. The payment and lease-signature workflows remain assessment sandboxes; no real money or legally binding signatures are involved.

Change seeded credentials for any shared deployment. Brokers and administrators should be provisioned by an administrator, not through public signup.

## Environment variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` | Secret for signing short-lived access tokens |
| `JWT_REFRESH_SECRET` | Reserved signing secret for refresh-token integrations; refresh tokens are opaque and hashed at rest |
| `ACCESS_TOKEN_TTL` | Access-token lifetime, default `15m` |
| `REFRESH_TOKEN_TTL_DAYS` | Refresh-token lifetime, default `30` |
| `PORT` | Express listening port, default `4000` |
| `WEB_ORIGIN` | Allowed browser origin(s), comma-separated |
| `NEXT_PUBLIC_API_URL` | Browser-visible Express API base URL ending in `/api/v1` |
| `ANALYTICS_URL` | Internal FastAPI base URL |
| `REDIS_URL` | Redis URL for future cache/worker consumers |

Never commit `.env`, real secrets, payment credentials, identity documents or personal data.

## Tests and checks

```bash
npm run lint
npm run build
npm --workspace apps/api test
pip install -r services/analytics/requirements.txt
python -m pytest services/analytics/tests -q
```

`apps/api/test` includes domain validation tests. `services/analytics/tests` covers metric calculation, geospatial ordering, invalid coordinates and distance correctness. The hosted CI workflow executes these checks on push and pull request.

## API reference

- Health: `GET /health`
- Readiness: `GET /ready`
- OpenAPI JSON: `GET /api/v1/openapi.json`
- Docs landing page: `GET /api/v1/docs`
- API routes use `/api/v1` and bearer access tokens for protected resources.

FastAPI routes:
- `GET /health`
- `POST /analytics/property`
- `POST /geo/search`
- `POST /geo/area`

A Postman collection is in `postman/PropertySphere.postman_collection.json`.

## Deployment

- **Web**: [PropertySphere production app](https://propertysphere-web-eight.vercel.app) — Vercel, root directory `apps/web`.
- **API**: [Express API](https://propertiesphere-api-1ioh.onrender.com) — Render Docker service; health at `/health`, readiness at `/ready`, OpenAPI at `/api/v1/openapi.json`.
- **Analytics**: [FastAPI health](https://propertiesphere-analytics-1ioh.onrender.com/health) — Render Docker service.
- **Database**: Neon PostgreSQL, Singapore region. The database is private to the app connection and is not exposed as a public endpoint.

GitHub Actions CI passed for the deployed commit. The repository contains the Dockerfiles, CI, migration SQL, architecture notes and environment template.

## Known assessment limitations

- Payment processing is a local assessment sandbox transaction, not a Stripe/Razorpay integration.
- Lease signature confirmation is an owner-controlled sandbox action, not an e-signature provider.
- Document metadata and visibility checks exist; file upload and signed download URLs require the object-storage integration to be configured.
- Redis is present in the local infrastructure but is not yet a dependency for critical flows; no retryable background-worker queue is deployed.
- Geospatial search is a Haversine distance approximation, not a PostGIS index. It is appropriate for the stated assessment approximation option and capped request sizes.
- Broker assignment and notification delivery need an administrator workflow/provider before those integrations can be considered production-complete.

## Architecture and data model

See [`docs/architecture.md`](docs/architecture.md) for service boundaries, lifecycle state flow, ER diagram, security and reliability decisions.
