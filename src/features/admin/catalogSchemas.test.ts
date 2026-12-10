import { describe, expect, it } from 'vitest';
import { masterSchema, serviceSchema } from './catalogSchemas';

const validService = { name: 'Saç kəsimi', categoryId: 'c-hair', description: '', durationMinutes: 45, price: 19.99, isActive: true };

describe('serviceSchema', () => {
  it('accepts a valid service with a 2-decimal price', () => {
    expect(serviceSchema.safeParse(validService).success).toBe(true);
  });

  it.each([
    ['duration not a multiple of 15', { durationMinutes: 50 }],
    ['empty number input (NaN)', { durationMinutes: Number.NaN }],
    ['negative price', { price: -1 }],
    ['3-decimal price', { price: 10.555 }],
    ['missing category', { categoryId: '' }],
  ])('rejects %s', (_case, patch) => {
    expect(serviceSchema.safeParse({ ...validService, ...patch }).success).toBe(false);
  });
});

describe('masterSchema', () => {
  it('requires at least one service', () => {
    const result = masterSchema.safeParse({ fullName: 'Aysel Quliyeva', title: 'Stilist', bio: '', serviceIds: [], isActive: true });
    expect(result.success).toBe(false);
  });
});
