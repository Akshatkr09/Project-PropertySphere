# Assessment traceability

| Assessment | Implementation evidence | Status |
|---|---|---|
| 01 Property frontend | `apps/web/app`, public search/detail, owner and tenant workspace | Implemented core screens |
| 02 Property backend APIs | `apps/api/src/app.ts`, `/api/v1` REST routes | Implemented main lifecycle routes |
| 03 Relational database | Prisma schema + initial SQL migration; Neon schema checked | Implemented |
| 04 Authorization | JWT middleware, role checks and owner/tenant scoping | Implemented core roles; broker assignment is intentionally not provisioned |
| 05 Python analytics | `services/analytics/app/main.py` | Implemented occupancy, yield, arrears and maintenance indicators |
| 06 FastAPI geospatial | `/geo/search`, `/geo/area`, Haversine calculation | Implemented distance approximation |
| 07 Rental lifecycle | Applications, approval, pending signature, lease activation, rent schedules, deposit and maintenance | Implemented main state flow |
| 08 Integrations | Sandbox payment, sandbox signature; metadata for documents | Partial: object storage, e-sign provider, payment gateway, maps and notifications are not live integrations |
| 09 Docker stack | `docker-compose.yml`, API/web/analytics Dockerfiles, Postgres + Redis | Implemented local container stack; no production worker queue |
| 10 Git collaboration | GitHub repo and CI workflow | Basic repository and CI; protected branch/PR enforcement requires repository settings |
| 11 CI/CD | `.github/workflows/ci.yml`, Vercel Git connection, Render Blueprint | CI definition; deployment is subject to successful build and Render setup |
| 12 Workflow tests | API and FastAPI validation and business math tests | Implemented core; full browser/database concurrency regression suite remains incomplete |
| 13 API docs | OpenAPI endpoint + Postman collection | Initial coverage; expand for all endpoints as routes stabilize |
| 14 Deployment | Neon database, Vercel web project, Render Blueprint | Infrastructure provisioned/linked; runtime health checks still required |
| 15 Incident simulation | DB uniqueness/idempotency/overlap checks, audit logs and request IDs | Core guardrails implemented; scripted incident runbook/evidence remains incomplete |

This table distinguishes implemented core paths from external integrations that cannot honestly be called completed without provider credentials and test evidence.
