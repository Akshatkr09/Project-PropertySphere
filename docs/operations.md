# Operations runbook

## Health checks

- API liveness: `GET /health`
- API readiness (includes database): `GET /ready`
- Analytics liveness: `GET /health`

## Common incident checks

### Unit incorrectly appears available

1. Inspect `units.is_available` and active `listings` for the unit.
2. Inspect leases for that unit and date range.
3. Confirm the lease state is not `ACTIVE` and no other active lease overlaps the requested period.
4. Check `audit_logs` for `LEASE_ACTIVATED` and listing publication changes.
5. Re-run the search after transaction completion.

### Duplicate payment / payment mismatch

1. Find the rent schedule and verify its status.
2. Find payments by `rent_schedule_id` and compare amount, provider reference and idempotency key.
3. Verify only the owning tenant can create the payment for that schedule.
4. Add a regression case before changing payment settlement behavior.

### Document access concern

1. Check `documents.owner_id`, linked lease/property IDs and visibility.
2. Verify the requesting user is the owner, lease tenant or permitted property-team member.
3. Review API logs by request ID without copying document contents into logs.
4. Rotate object-storage credentials if any are suspected exposed.

### Lease workflow failure

1. Inspect application status; only `APPROVED` may create a pending-signature lease.
2. Inspect lease status; only `PENDING_SIGNATURE` may be activated.
3. Verify deposit and rent schedules. Those and unit/listing changes are committed in one transaction.
4. Reproduce against synthetic data and add a regression test. Do not mark application/lease active manually without a valid owner action.

## Backup / restore baseline

For a managed Neon project, enable scheduled backups/PITR under the database provider plan and test restore to a separate branch before production use. For a local Compose database:

```bash
docker compose exec -T postgres pg_dump -U propertysphere propertysphere > propertiesphere-backup.sql
cat propertiesphere-backup.sql | docker compose exec -T postgres psql -U propertysphere -d propertysphere
```

The restore command above is only for a clean target database; do not use it to overwrite a live dataset without a reviewed recovery plan.
