import { MINUTE_MS } from '@/shared/lib/datetime';
import type { Appointment, AppointmentStatus, Category, Master, Role, Service, User, WorkingDay } from '@/shared/types/api';
import appointmentsSeed from './data/appointments.json';
import categoriesJson from './data/categories.json';
import mastersJson from './data/masters.json';
import servicesJson from './data/services.json';
import usersJson from './data/users.json';
import workingHoursJson from './data/working-hours.json';

/**
 * In-memory "database" for mock mode. It lives for one page load; a reload restores the seed.
 * Demo passwords are plain text here ONLY because this is fake data. A real backend stores hashes.
 */

export interface MockUser extends User {
  password: string;
}

interface SeedAppointment {
  id: string;
  serviceId: string;
  masterId: string;
  customerId: string;
  /** Minutes from "now rounded down to 30 min", so the demo always has fresh data. */
  offsetMinutes: number;
  status: string;
}

function roundDownToHalfHour(date: Date): number {
  const step = 30 * MINUTE_MS;
  return Math.floor(date.getTime() / step) * step;
}

function createDb() {
  const categories: Category[] = structuredClone(categoriesJson);
  const users: MockUser[] = structuredClone(usersJson).map((u) => ({ ...u, role: u.role as Role }));
  const masters: Master[] = structuredClone(mastersJson).map((m) => ({ ...m, isActive: true }));
  const workingHours: Record<string, WorkingDay[]> = structuredClone(workingHoursJson);

  const services: Service[] = servicesJson.map((s) => ({
    ...s,
    categoryName: categories.find((c) => c.id === s.categoryId)?.name ?? '',
    isActive: true,
  }));

  const base = roundDownToHalfHour(new Date());
  const appointments: Appointment[] = (appointmentsSeed as SeedAppointment[]).flatMap((seed) => {
    const service = services.find((s) => s.id === seed.serviceId);
    const master = masters.find((m) => m.id === seed.masterId);
    const customer = users.find((u) => u.id === seed.customerId);
    if (!service || !master || !customer) return [];
    const start = base + seed.offsetMinutes * MINUTE_MS;
    return [
      {
        id: seed.id,
        serviceId: service.id,
        serviceName: service.name,
        masterId: master.id,
        masterName: master.fullName,
        customerId: customer.id,
        customerName: customer.fullName,
        customerPhone: customer.phone,
        startUtc: new Date(start).toISOString(),
        endUtc: new Date(start + service.durationMinutes * MINUTE_MS).toISOString(),
        price: service.price,
        status: seed.status as AppointmentStatus,
        createdAtUtc: new Date(base - 7 * 24 * 60 * MINUTE_MS).toISOString(),
      },
    ];
  });

  return { categories, users, masters, services, workingHours, appointments };
}

export const db = createDb();

export function toPublicUser({ password: _password, ...user }: MockUser): User {
  return user;
}
