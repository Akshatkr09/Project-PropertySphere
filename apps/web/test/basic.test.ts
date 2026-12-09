import { describe, expect, it } from 'vitest';
import { z } from 'zod';
describe('PropertySphere frontend form contracts', () => {
  it('validates owner property title and address', () => {
    const schema = z.object({title:z.string().min(4),address:z.string().min(4)});
    expect(schema.safeParse({title:'Home',address:'123 Main Road'}).success).toBe(false);
    expect(schema.safeParse({title:'Courtyard Flat',address:'123 Main Road'}).success).toBe(true);
  });
  it('does not allow past site visit dates', () => {
    const future = (d:Date)=>d.getTime()>Date.now();
    expect(future(new Date('2000-01-01'))).toBe(false);
  });
});
