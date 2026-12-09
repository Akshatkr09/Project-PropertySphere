# PropertySphere architecture

```mermaid
flowchart LR
  Browser[Next.js App Router]
  API[Express REST API]
  DB[(PostgreSQL / Neon)]
  Redis[(Redis)]
  Analytics[FastAPI analytics + geospatial]
  Browser -->|HTTPS / JSON / JWT| API
  API -->|Prisma ORM| DB
  API -->|HTTP / internal service URL| Analytics
  API -. async jobs / cache extension .-> Redis
```

## Ownership boundaries

- **Next.js** owns presentation, navigation, client cache and form interaction. It never decides sensitive authorization.
- **Express** is the sole authority for users, properties, units, listings, inquiries, visits, applications, leases, rents, payments, deposits, maintenance, document metadata, and audit history.
- **PostgreSQL** is the source of truth. Foreign keys, checks, uniqueness, indexes, transactions and a database trigger protect domain integrity. Active lease overlap is rejected inside PostgreSQL.
- **FastAPI** owns calculation and location-analysis requests only. It does not duplicate the property or rental ledger.
- **Redis** is included in the Docker stack as the reserved cache/queue primitive; no critical lifecycle action depends on transient cache state.

## Important lifecycle

```mermaid
stateDiagram-v2
  [*] --> Inquiry
  Inquiry --> VisitRequested
  Inquiry --> ApplicationSubmitted
  VisitRequested --> ApplicationSubmitted
  ApplicationSubmitted --> UnderReview
  UnderReview --> Approved
  UnderReview --> Rejected
  Approved --> LeasePendingSignature
  LeasePendingSignature --> ActiveLease: sandbox signature confirmation
  ActiveLease --> RentScheduleCreated
```

An application is not a lease. A lease remains `PENDING_SIGNATURE` until the owner explicitly confirms the assessment sandbox signature step. Lease activation, deposit creation, rent-schedule creation and listing unpublishing execute in one PostgreSQL transaction. The database trigger prevents overlapping `ACTIVE` leases for one unit.

## Data model

```mermaid
erDiagram
  USERS ||--o{ PROPERTIES : owns
  PROPERTIES ||--o{ UNITS : contains
  UNITS ||--o{ LISTINGS : advertised_as
  LISTINGS ||--o{ INQUIRIES : receives
  LISTINGS ||--o{ SITE_VISITS : schedules
  LISTINGS ||--o{ APPLICATIONS : receives
  USERS ||--o{ APPLICATIONS : submits
  UNITS ||--o{ LEASES : leased_under
  USERS ||--o{ LEASES : occupies
  LEASES ||--o{ RENT_SCHEDULE : generates
  LEASES ||--|| DEPOSITS : secures
  LEASES ||--o{ PAYMENTS : records
  PROPERTIES ||--o{ MAINTENANCE_REQUESTS : has
  USERS ||--o{ MAINTENANCE_REQUESTS : raises
  USERS ||--o{ REFRESH_TOKENS : authenticates
  USERS ||--o{ DOCUMENTS : owns
  LEASES ||--o{ DOCUMENTS : includes
  USERS ||--o{ AUDIT_LOGS : performs
```

## Security decisions

- Passwords are bcrypt hashes; refresh tokens are random opaque tokens stored only as SHA-256 hashes and rotated on use.
- JWT access tokens are short-lived. Server middleware checks role and each resource's owner/lease relationship.
- Admins may inspect all records. Broker actions require resource assignment; unassigned broker access is intentionally not granted.
- Document records are access-filtered by ownership, lease party and visibility. Object storage is a configurable integration boundary and is not represented as a completed upload provider until credentials are configured.
- Payment records use a clearly labelled local sandbox settlement only. No real payment provider is connected.
- Signature confirmation is a sandbox workflow only; it is not a legal e-signature.

## Reliability and operations

- Request IDs are returned in `x-request-id` and safe error payloads.
- `/health` probes process availability; `/ready` also probes PostgreSQL.
- Database-changing multi-record workflows use transactions. Idempotency keys are unique in the database.
- Docker Compose provisions PostgreSQL, Redis, API, FastAPI and web. CI runs type-check, build, API tests and analytics tests.
