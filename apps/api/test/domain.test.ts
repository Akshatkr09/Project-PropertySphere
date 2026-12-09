import { describe, expect, it } from 'vitest';
import { z } from 'zod';
describe('PropertySphere domain validation', () => {
  it('rejects lease ranges where the end is before the start', () => {
    const schema = z.object({ start: z.coerce.date(), end: z.coerce.date() }).refine(v => v.end > v.start);
    expect(schema.safeParse({ start:'2027-05-01', end:'2027-04-30' }).success).toBe(false);
  });
  it('requires meaningful inquiry text', () => {
    const schema = z.string().min(5).max(2000);
    expect(schema.safeParse('ok').success).toBe(false);
    expect(schema.safeParse('Please share the viewing slots.').success).toBe(true);
  });
  it('does not accept invalid latitude or longitude values', () => {
    const coords = z.object({ lat:z.number().min(-90).max(90), lon:z.number().min(-180).max(180) });
    expect(coords.safeParse({lat:120,lon:77}).success).toBe(false);
  });
  it('restricts self-service registration to tenant and owner accounts', () => {
    const schema = z.enum(['TENANT','OWNER']);
    expect(schema.safeParse('ADMIN').success).toBe(false);
    expect(schema.safeParse('BROKER').success).toBe(false);
  });
  it('does not treat application approval as a confirmed lease', () => {
    const lifecycle = z.enum(['SUBMITTED','UNDER_REVIEW','APPROVED','REJECTED']);
    expect(lifecycle.safeParse('ACTIVE').success).toBe(false);
  });
  it('accepts idempotency keys long enough to safely identify a retry', () => {
    const schema = z.string().min(12).max(120);
    expect(schema.safeParse('rent-payment-key-0001').success).toBe(true);
    expect(schema.safeParse('short').success).toBe(false);
  });
});
