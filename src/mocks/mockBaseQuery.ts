import { nanoid } from '@reduxjs/toolkit';
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { checkCancellation } from '@/features/appointments/lib/cancellation';
import { dayOfWeek, MINUTE_MS, parseTime, toDateKey } from '@/shared/lib/datetime';
import type { StateWithSession } from '@/shared/session/sessionSlice';
import type {
  Appointment,
  AuthResponse,
  Category,
  CreateAppointmentRequest,
  Master,
  MasterInput,
  ProblemDetails,
  Service,
  ServiceInput,
  Role,
  UpdateAppointmentStatusRequest,
  UpdateWorkingHoursRequest,
  WorkingDay,
} from '@/shared/types/api';
import { db, toPublicUser, type MockUser } from './mockDb';
import { generateSlots, overlaps } from './slotEngine';

/**
 * A fake backend behind the same BaseQueryFn signature as fetchBaseQuery.
 * It enforces the business rules from docs/api-contract.md so the UI behaves like it will with the real API.
 */

type Result = { data: unknown } | { error: FetchBaseQueryError };

interface Context {
  params: string[];
  query: URLSearchParams;
  body: unknown;
  user: MockUser | null;
}

interface Route {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  pattern: RegExp;
  /** undefined = public, 'any' = any signed-in user, or a specific role. */
  auth?: 'any' | Role;
  handle: (ctx: Context) => Result;
}

const ACCESS_TOKEN_TTL_MS = 10 * MINUTE_MS;
/** Simulates the httpOnly refresh cookie. Mock-only: the real client never stores tokens in the browser. */
const REFRESH_COOKIE_KEY = 'novbeaz.mock.refresh-cookie';

const ok = (data: unknown): Result => ({ data });

function problem(status: number, title: string, code?: string, errors?: Record<string, string[]>): Result {
  const data: ProblemDetails = { type: 'about:blank', title, status, code, errors };
  return { error: { status, data } };
}

const notFound = () => problem(404, 'Not Found', 'NOT_FOUND');
const validation = (errors: Record<string, string[]>) => problem(400, 'Validation failed', 'VALIDATION_FAILED', errors);

function readCookie(): string | null {
  try {
    return sessionStorage.getItem(REFRESH_COOKIE_KEY);
  } catch {
    return null;
  }
}

function writeCookie(userId: string | null): void {
  try {
    if (userId) sessionStorage.setItem(REFRESH_COOKIE_KEY, userId);
    else sessionStorage.removeItem(REFRESH_COOKIE_KEY);
  } catch {
    // Storage blocked (private mode): the mock session simply does not survive a reload.
  }
}

function issueSession(user: MockUser): AuthResponse {
  writeCookie(user.id);
  const expiresAt = Date.now() + ACCESS_TOKEN_TTL_MS;
  return {
    accessToken: `mock-access.${user.id}.${expiresAt}`,
    expiresAtUtc: new Date(expiresAt).toISOString(),
    user: toPublicUser(user),
  };
}

function userFromToken(token: string | null): MockUser | null {
  if (!token) return null;
  const [prefix, userId, expiresAt] = token.split('.');
  if (prefix !== 'mock-access' || !userId || Number(expiresAt) < Date.now()) return null;
  return db.users.find((u) => u.id === userId) ?? null;
}

function asRecord(body: unknown): Record<string, unknown> {
  return typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
}

function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function activeAppointmentsOfMaster(masterId: string): Appointment[] {
  return db.appointments.filter((a) => a.masterId === masterId && a.status !== 'Cancelled');
}

function slotsFor(masterId: string, serviceId: string, date: string) {
  const service = db.services.find((s) => s.id === serviceId && s.isActive);
  if (!service) return null;
  const workingDay = db.workingHours[masterId]?.find((d) => d.dayOfWeek === dayOfWeek(date));
  const busy = activeAppointmentsOfMaster(masterId).filter((a) => toDateKey(a.startUtc) === date);
  return generateSlots({ date, workingDay, durationMinutes: service.durationMinutes, busy, now: new Date() });
}

const byStart = (a: Appointment, b: Appointment) => Date.parse(a.startUtc) - Date.parse(b.startUtc);
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'az');

const sameName = (a: string, b: string) => a.trim().toLocaleLowerCase('az') === b.trim().toLocaleLowerCase('az');

function hasFutureScheduled(predicate: (a: Appointment) => boolean): boolean {
  const now = Date.now();
  return db.appointments.some((a) => a.status === 'Scheduled' && Date.parse(a.endUtc) > now && predicate(a));
}

type Parsed<T> = { value: T } | { errors: Record<string, string[]> };

function parseServiceInput(body: unknown): Parsed<ServiceInput> {
  const b = asRecord(body);
  const value: ServiceInput = {
    categoryId: str(b.categoryId),
    name: str(b.name),
    description: str(b.description),
    durationMinutes: typeof b.durationMinutes === 'number' ? b.durationMinutes : Number.NaN,
    price: typeof b.price === 'number' ? b.price : Number.NaN,
    isActive: b.isActive === true,
  };
  const errors: Record<string, string[]> = {};
  if (typeof b.isActive !== 'boolean') errors.isActive = ['isActive must be a boolean.'];
  if (value.name.length < 2 || value.name.length > 100) errors.name = ['Name must be 2-100 characters.'];
  if (value.description.length > 500) errors.description = ['Description must be at most 500 characters.'];
  if (!db.categories.some((c) => c.id === value.categoryId)) errors.categoryId = ['Category does not exist.'];
  if (!Number.isInteger(value.durationMinutes) || value.durationMinutes < 15 || value.durationMinutes > 480 || value.durationMinutes % 15 !== 0) {
    errors.durationMinutes = ['Duration must be 15-480 minutes in steps of 15.'];
  }
  if (!Number.isFinite(value.price) || value.price < 0 || value.price > 10000 || Math.abs(Math.round(value.price * 100) - value.price * 100) > 1e-6) {
    errors.price = ['Price must be 0-10000 with at most 2 decimals.'];
  }
  return Object.keys(errors).length ? { errors } : { value };
}

function parseMasterInput(body: unknown): Parsed<MasterInput> {
  const b = asRecord(body);
  const serviceIds = Array.isArray(b.serviceIds) ? [...new Set(b.serviceIds.filter((id): id is string => typeof id === 'string'))] : [];
  const value: MasterInput = {
    fullName: str(b.fullName),
    title: str(b.title),
    bio: str(b.bio),
    serviceIds,
    isActive: b.isActive === true,
  };
  const errors: Record<string, string[]> = {};
  if (typeof b.isActive !== 'boolean') errors.isActive = ['isActive must be a boolean.'];
  if (value.fullName.length < 2 || value.fullName.length > 100) errors.fullName = ['Full name must be 2-100 characters.'];
  if (value.title.length < 2 || value.title.length > 60) errors.title = ['Title must be 2-60 characters.'];
  if (value.bio.length > 300) errors.bio = ['Bio must be at most 300 characters.'];
  if (serviceIds.length === 0 || !serviceIds.every((id) => db.services.some((s) => s.id === id))) {
    errors.serviceIds = ['At least one existing service is required.'];
  }
  return Object.keys(errors).length ? { errors } : { value };
}

function parseCategoryName(body: unknown): string | null {
  const name = str(asRecord(body).name);
  return name.length >= 2 && name.length <= 60 ? name : null;
}

const DEFAULT_WEEK: WorkingDay[] = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
  dayOfWeek,
  isWorkingDay: dayOfWeek >= 1 && dayOfWeek <= 5,
  startTime: '09:00',
  endTime: '18:00',
}));

const routes: Route[] = [
  // ---------- Auth ----------
  {
    method: 'POST',
    pattern: /^\/auth\/login$/,
    handle: ({ body }) => {
      const { email, password } = asRecord(body);
      const user = db.users.find((u) => u.email.toLowerCase() === str(email).toLowerCase());
      if (!user || user.password !== password) return problem(401, 'Unauthorized', 'INVALID_CREDENTIALS');
      return ok(issueSession(user));
    },
  },
  {
    method: 'POST',
    pattern: /^\/auth\/register$/,
    handle: ({ body }) => {
      const b = asRecord(body);
      const fullName = str(b.fullName);
      const email = str(b.email).toLowerCase();
      const phone = str(b.phone);
      const password = typeof b.password === 'string' ? b.password : '';
      const errors: Record<string, string[]> = {};
      if (fullName.length < 2 || fullName.length > 100) errors.fullName = ['Full name must be 2-100 characters.'];
      if (!EMAIL_RE.test(email)) errors.email = ['Email is invalid.'];
      if (!/^\+994\d{9}$/.test(phone)) errors.phone = ['Phone is invalid.'];
      if (password.length < 8 || password.length > 128 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        errors.password = ['Password must be 8-128 characters with a letter and a digit.'];
      }
      if (Object.keys(errors).length) return validation(errors);
      if (db.users.some((u) => u.email.toLowerCase() === email)) return problem(409, 'Conflict', 'EMAIL_TAKEN');

      const user: MockUser = { id: `u-${nanoid(8)}`, fullName, email, phone, role: 'Customer', password };
      db.users.push(user);
      return ok(issueSession(user));
    },
  },
  {
    method: 'POST',
    pattern: /^\/auth\/refresh$/,
    handle: () => {
      const user = db.users.find((u) => u.id === readCookie());
      return user ? ok(issueSession(user)) : problem(401, 'Unauthorized');
    },
  },
  {
    method: 'POST',
    pattern: /^\/auth\/logout$/,
    handle: () => {
      writeCookie(null);
      return ok(null);
    },
  },

  // ---------- Catalogue (public) ----------
  { method: 'GET', pattern: /^\/categories$/, handle: () => ok(db.categories) },
  {
    method: 'GET',
    pattern: /^\/services$/,
    handle: ({ query }) => {
      const categoryId = query.get('categoryId');
      const active = db.services.filter((s) => s.isActive);
      return ok(categoryId ? active.filter((s) => s.categoryId === categoryId) : active);
    },
  },
  {
    method: 'GET',
    pattern: /^\/services\/([^/]+)$/,
    handle: ({ params: [id] }) => {
      const service = db.services.find((s) => s.id === id && s.isActive);
      return service ? ok(service) : notFound();
    },
  },
  {
    method: 'GET',
    pattern: /^\/services\/([^/]+)\/masters$/,
    handle: ({ params: [id] }) => {
      if (!db.services.some((s) => s.id === id && s.isActive)) return notFound();
      return ok(db.masters.filter((m) => m.isActive && id !== undefined && m.serviceIds.includes(id)));
    },
  },
  {
    method: 'GET',
    pattern: /^\/masters\/([^/]+)\/slots$/,
    handle: ({ params: [masterId = ''], query }) => {
      const serviceId = query.get('serviceId') ?? '';
      const date = query.get('date') ?? '';
      if (!DATE_RE.test(date)) return validation({ date: ['Date must be YYYY-MM-DD.'] });
      const master = db.masters.find((m) => m.id === masterId && m.isActive);
      if (!master) return notFound();
      if (!master.serviceIds.includes(serviceId)) return problem(400, 'Bad Request', 'MASTER_DOES_NOT_PROVIDE_SERVICE');
      const slots = slotsFor(masterId, serviceId, date);
      return slots ? ok(slots) : notFound();
    },
  },

  // ---------- Customer appointments ----------
  {
    method: 'POST',
    pattern: /^\/appointments$/,
    auth: 'any',
    handle: ({ body, user }) => {
      const { serviceId, masterId, startUtc } = asRecord(body) as Partial<CreateAppointmentRequest>;
      const service = db.services.find((s) => s.id === serviceId && s.isActive);
      const master = db.masters.find((m) => m.id === masterId && m.isActive);
      const start = typeof startUtc === 'string' ? Date.parse(startUtc) : Number.NaN;
      if (!service || !master || Number.isNaN(start)) {
        return validation({ request: ['serviceId, masterId and a valid startUtc are required.'] });
      }
      if (!master.serviceIds.includes(service.id)) return problem(400, 'Bad Request', 'MASTER_DOES_NOT_PROVIDE_SERVICE');

      const startIso = new Date(start).toISOString();
      // A start is valid only if it is one of the generated free slots: this enforces
      // working hours, the grid, "not in the past" and "no overlap with the master's appointments".
      const free = slotsFor(master.id, service.id, toDateKey(startIso)) ?? [];
      if (!free.some((s) => s.startUtc === startIso)) return problem(409, 'Conflict', 'SLOT_UNAVAILABLE');

      const candidate = { startUtc: startIso, endUtc: new Date(start + service.durationMinutes * MINUTE_MS).toISOString() };
      const customerBusy = db.appointments.some(
        (a) => a.customerId === user!.id && a.status === 'Scheduled' && overlaps(a, candidate),
      );
      if (customerBusy) return problem(409, 'Conflict', 'CUSTOMER_OVERLAP');

      const appointment: Appointment = {
        id: `a-${nanoid(8)}`,
        serviceId: service.id,
        serviceName: service.name,
        masterId: master.id,
        masterName: master.fullName,
        customerId: user!.id,
        customerName: user!.fullName,
        customerPhone: user!.phone,
        ...candidate,
        price: service.price,
        status: 'Scheduled',
        createdAtUtc: new Date().toISOString(),
      };
      db.appointments.push(appointment);
      return ok(appointment);
    },
  },
  {
    method: 'GET',
    pattern: /^\/appointments\/my$/,
    auth: 'any',
    handle: ({ user }) => ok(db.appointments.filter((a) => a.customerId === user!.id).sort(byStart)),
  },
  {
    method: 'POST',
    pattern: /^\/appointments\/([^/]+)\/cancel$/,
    auth: 'any',
    handle: ({ params: [id], user }) => {
      const appointment = db.appointments.find((a) => a.id === id && a.customerId === user!.id);
      if (!appointment) return notFound();
      const check = checkCancellation(appointment);
      if (!check.allowed) {
        const code = appointment.status === 'Scheduled' ? 'CANCELLATION_WINDOW_PASSED' : 'INVALID_STATUS_TRANSITION';
        return problem(409, 'Conflict', code);
      }
      appointment.status = 'Cancelled';
      return ok(appointment);
    },
  },

  // ---------- Admin ----------
  {
    method: 'GET',
    pattern: /^\/admin\/appointments$/,
    auth: 'Admin',
    handle: ({ query }) => {
      const date = query.get('date') ?? '';
      if (!DATE_RE.test(date)) return validation({ date: ['Date must be YYYY-MM-DD.'] });
      return ok(db.appointments.filter((a) => toDateKey(a.startUtc) === date).sort(byStart));
    },
  },
  {
    method: 'PATCH',
    pattern: /^\/admin\/appointments\/([^/]+)\/status$/,
    auth: 'Admin',
    handle: ({ params: [id], body }) => {
      const { status } = asRecord(body) as Partial<UpdateAppointmentStatusRequest>;
      if (status !== 'Completed' && status !== 'NoShow') return validation({ status: ['Status must be Completed or NoShow.'] });
      const appointment = db.appointments.find((a) => a.id === id);
      if (!appointment) return notFound();
      if (appointment.status !== 'Scheduled') return problem(409, 'Conflict', 'INVALID_STATUS_TRANSITION');
      if (Date.parse(appointment.startUtc) > Date.now()) return problem(409, 'Conflict', 'APPOINTMENT_NOT_STARTED');
      appointment.status = status;
      return ok(appointment);
    },
  },
  { method: 'GET', pattern: /^\/admin\/masters$/, auth: 'Admin', handle: () => ok(db.masters) },
  {
    method: 'POST',
    pattern: /^\/admin\/masters$/,
    auth: 'Admin',
    handle: ({ body }) => {
      const parsed = parseMasterInput(body);
      if ('errors' in parsed) return validation(parsed.errors);
      const master: Master = { id: `m-${nanoid(8)}`, ...parsed.value };
      db.masters.push(master);
      db.workingHours[master.id] = structuredClone(DEFAULT_WEEK);
      return ok(master);
    },
  },
  {
    method: 'PUT',
    pattern: /^\/admin\/masters\/([^/]+)$/,
    auth: 'Admin',
    handle: ({ params: [id], body }) => {
      const master = db.masters.find((m) => m.id === id);
      if (!master) return notFound();
      const parsed = parseMasterInput(body);
      if ('errors' in parsed) return validation(parsed.errors);
      const { value } = parsed;
      if (master.isActive && !value.isActive && hasFutureScheduled((a) => a.masterId === master.id)) {
        return problem(409, 'Conflict', 'HAS_FUTURE_APPOINTMENTS');
      }
      const removed = master.serviceIds.filter((sid) => !value.serviceIds.includes(sid));
      if (removed.length && hasFutureScheduled((a) => a.masterId === master.id && removed.includes(a.serviceId))) {
        return problem(409, 'Conflict', 'HAS_FUTURE_APPOINTMENTS');
      }
      Object.assign(master, value);
      // Name snapshots on existing appointments stay as they were at booking time.
      return ok(master);
    },
  },
  {
    method: 'GET',
    pattern: /^\/admin\/services$/,
    auth: 'Admin',
    handle: () => ok([...db.services].sort(byName)),
  },
  {
    method: 'POST',
    pattern: /^\/admin\/services$/,
    auth: 'Admin',
    handle: ({ body }) => {
      const parsed = parseServiceInput(body);
      if ('errors' in parsed) return validation(parsed.errors);
      if (db.services.some((s) => sameName(s.name, parsed.value.name))) return problem(409, 'Conflict', 'NAME_TAKEN');
      const categoryName = db.categories.find((c) => c.id === parsed.value.categoryId)?.name ?? '';
      const service: Service = { id: `s-${nanoid(8)}`, categoryName, ...parsed.value };
      db.services.push(service);
      return ok(service);
    },
  },
  {
    method: 'PUT',
    pattern: /^\/admin\/services\/([^/]+)$/,
    auth: 'Admin',
    handle: ({ params: [id], body }) => {
      const service = db.services.find((s) => s.id === id);
      if (!service) return notFound();
      const parsed = parseServiceInput(body);
      if ('errors' in parsed) return validation(parsed.errors);
      const { value } = parsed;
      if (db.services.some((s) => s.id !== id && sameName(s.name, value.name))) return problem(409, 'Conflict', 'NAME_TAKEN');
      if (service.isActive && !value.isActive && hasFutureScheduled((a) => a.serviceId === service.id)) {
        return problem(409, 'Conflict', 'HAS_FUTURE_APPOINTMENTS');
      }
      const categoryName = db.categories.find((c) => c.id === value.categoryId)?.name ?? '';
      Object.assign(service, value, { categoryName });
      return ok(service);
    },
  },
  {
    method: 'POST',
    pattern: /^\/admin\/categories$/,
    auth: 'Admin',
    handle: ({ body }) => {
      const name = parseCategoryName(body);
      if (!name) return validation({ name: ['Name must be 2-60 characters.'] });
      if (db.categories.some((c) => sameName(c.name, name))) return problem(409, 'Conflict', 'NAME_TAKEN');
      const category: Category = { id: `c-${nanoid(8)}`, name };
      db.categories.push(category);
      return ok(category);
    },
  },
  {
    method: 'PUT',
    pattern: /^\/admin\/categories\/([^/]+)$/,
    auth: 'Admin',
    handle: ({ params: [id], body }) => {
      const category = db.categories.find((c) => c.id === id);
      if (!category) return notFound();
      const name = parseCategoryName(body);
      if (!name) return validation({ name: ['Name must be 2-60 characters.'] });
      if (db.categories.some((c) => c.id !== id && sameName(c.name, name))) return problem(409, 'Conflict', 'NAME_TAKEN');
      category.name = name;
      for (const service of db.services) if (service.categoryId === category.id) service.categoryName = name;
      return ok(category);
    },
  },
  {
    method: 'GET',
    pattern: /^\/admin\/masters\/([^/]+)\/working-hours$/,
    auth: 'Admin',
    handle: ({ params: [id = ''] }) => {
      const days = db.workingHours[id];
      return days ? ok(days) : notFound();
    },
  },
  {
    method: 'PUT',
    pattern: /^\/admin\/masters\/([^/]+)\/working-hours$/,
    auth: 'Admin',
    handle: ({ params: [id = ''], body }) => {
      if (!db.masters.some((m) => m.id === id)) return notFound();
      const { days } = asRecord(body) as Partial<UpdateWorkingHoursRequest>;
      if (!Array.isArray(days)) return validation({ days: ['days is required.'] });
      const valid =
        days.length === 7 &&
        new Set(days.map((d) => d.dayOfWeek)).size === 7 &&
        days.every(
          (d: WorkingDay) =>
            Number.isInteger(d.dayOfWeek) &&
            d.dayOfWeek >= 0 &&
            d.dayOfWeek <= 6 &&
            TIME_RE.test(d.startTime) &&
            TIME_RE.test(d.endTime) &&
            (!d.isWorkingDay || parseTime(d.endTime) > parseTime(d.startTime)),
        );
      if (!valid) return validation({ days: ['Exactly 7 valid days are required; endTime must be after startTime.'] });
      db.workingHours[id] = [...days].sort((a, b) => a.dayOfWeek - b.dayOfWeek);
      return ok(db.workingHours[id]);
    },
  },
];

function delay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 250 + Math.random() * 450));
}

export const mockBaseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api) => {
  const request: FetchArgs = typeof args === 'string' ? { url: args } : args;
  const method = (request.method ?? 'GET').toUpperCase();
  const url = new URL(request.url, 'http://mock.local');
  for (const [key, value] of Object.entries(request.params ?? {})) {
    if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  }

  await delay();

  for (const route of routes) {
    const match = route.pattern.exec(url.pathname);
    if (!match || route.method !== method) continue;

    const user = userFromToken((api.getState() as StateWithSession).session.accessToken);
    if (route.auth && !user) return problem(401, 'Unauthorized');
    if (route.auth && route.auth !== 'any' && user?.role !== route.auth) return problem(403, 'Forbidden');

    // Responses are deep copies so the UI can never mutate the mock "database" by reference.
    const result = route.handle({ params: match.slice(1), query: url.searchParams, body: request.body, user });
    return 'data' in result ? { data: structuredClone(result.data) } : result;
  }

  return notFound();
};
