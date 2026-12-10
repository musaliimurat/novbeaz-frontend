import type { BaseQueryApi, FetchArgs } from '@reduxjs/toolkit/query';
import { describe, expect, it } from 'vitest';
import { serviceSchema } from '@/features/admin/catalogSchemas';
import type { Master, ProblemDetails, Service, WorkingDay } from '@/shared/types/api';
import { mockBaseQuery } from './mockBaseQuery';

/** Calls the mock backend as the demo admin. Each call has the mock's simulated latency (~0.5 s). */
async function call(args: string | FetchArgs, userId: string | null = 'u-admin') {
  const accessToken = userId ? `mock-access.${userId}.${Date.now() + 3_600_000}` : null;
  const api = { getState: () => ({ session: { accessToken } }) } as unknown as BaseQueryApi;
  return mockBaseQuery(args, api, {});
}

function code(result: Awaited<ReturnType<typeof call>>): string | undefined {
  return 'error' in result && result.error ? (result.error.data as ProblemDetails).code : undefined;
}

const serviceInput = { categoryId: 'c-hair', name: 'Uşaq saç kəsimi', description: '', durationMinutes: 30, price: 12.5, isActive: true };

describe('mock admin catalogue', { timeout: 20_000 }, () => {
  it('rejects non-admins with 403', async () => {
    const result = await call({ url: '/admin/services', method: 'POST', body: serviceInput }, 'u-leyla');
    expect('error' in result && result.error?.status).toBe(403);
  });

  it('creates a service and then refuses the same name, case-insensitively', async () => {
    const created = await call({ url: '/admin/services', method: 'POST', body: serviceInput });
    expect((created.data as Service).categoryName).toBe('Saç xidmətləri');
    const duplicate = await call({ url: '/admin/services', method: 'POST', body: { ...serviceInput, name: 'UŞAQ SAÇ KƏSİMİ' } });
    expect(code(duplicate)).toBe('NAME_TAKEN');
  });

  it('refuses to rename a category to an existing name', async () => {
    const result = await call({ url: '/admin/categories/c-face', method: 'PUT', body: { name: 'masaj' } });
    expect(code(result)).toBe('NAME_TAKEN');
  });

  it('refuses to deactivate a master or service with future appointments (seed: Sevda, massage in 2 days)', async () => {
    const master = await call({
      url: '/admin/masters/m-sevda',
      method: 'PUT',
      body: { fullName: 'Sevda Kərimova', title: 'Kosmetoloq', bio: '', serviceIds: ['s-facial', 's-massage'], isActive: false },
    });
    expect(code(master)).toBe('HAS_FUTURE_APPOINTMENTS');

    const removeService = await call({
      url: '/admin/masters/m-sevda',
      method: 'PUT',
      body: { fullName: 'Sevda Kərimova', title: 'Kosmetoloq', bio: '', serviceIds: ['s-facial'], isActive: true },
    });
    expect(code(removeService)).toBe('HAS_FUTURE_APPOINTMENTS');

    const service = await call({
      url: '/admin/services/s-massage',
      method: 'PUT',
      body: { categoryId: 'c-massage', name: 'Klassik masaj', description: '', durationMinutes: 60, price: 50, isActive: false },
    });
    expect(code(service)).toBe('HAS_FUTURE_APPOINTMENTS');
  });

  it('hides a deactivated service from public endpoints', async () => {
    const created = await call({ url: '/admin/services', method: 'POST', body: { ...serviceInput, name: 'Gizli xidmət', isActive: false } });
    const id = (created.data as Service).id;
    const list = await call('/services', null);
    expect((list.data as Service[]).some((s) => s.id === id)).toBe(false);
    const detail = await call(`/services/${id}`, null);
    expect('error' in detail && detail.error?.status).toBe(404);
  });

  it('gives a new master default working hours (Mon–Fri 09:00–18:00)', async () => {
    const created = await call({
      url: '/admin/masters',
      method: 'POST',
      body: { fullName: 'Kamran Babayev', title: 'Barber', bio: '', serviceIds: ['s-haircut-men'], isActive: true },
    });
    const id = (created.data as Master).id;
    const hours = await call(`/admin/masters/${id}/working-hours`);
    const days = hours.data as WorkingDay[];
    expect(days.filter((d) => d.isWorkingDay).map((d) => d.dayOfWeek)).toEqual([1, 2, 3, 4, 5]);
  });

  it('requires isActive to be a boolean', async () => {
    const result = await call({ url: '/admin/services', method: 'POST', body: { ...serviceInput, name: 'Başqa xidmət', isActive: 'yes' } });
    expect(code(result)).toBe('VALIDATION_FAILED');
  });
});

describe('zod schema and mock backend agree on boundaries', { timeout: 30_000 }, () => {
  const cases: Array<[string, Partial<typeof serviceInput>]> = [
    ['minimum duration', { durationMinutes: 15 }],
    ['duration 20', { durationMinutes: 20 }],
    ['maximum duration', { durationMinutes: 480 }],
    ['duration 495', { durationMinutes: 495 }],
    ['price 19.99', { price: 19.99 }],
    ['price 10.555', { price: 10.555 }],
    ['price 10000', { price: 10000 }],
    ['price 10000.01', { price: 10000.01 }],
    ['1-char name', { name: 'A' }],
  ];

  it.each(cases)('%s', async (label, patch) => {
    const body = { ...serviceInput, name: `Sərhəd ${label}`, ...patch };
    const clientAccepts = serviceSchema.safeParse(body).success;
    const server = await call({ url: '/admin/services', method: 'POST', body });
    expect(!('error' in server && server.error)).toBe(clientAccepts);
  });
});
