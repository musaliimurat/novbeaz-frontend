/**
 * API contract types. They mirror docs/api-contract.md one to one.
 * All instants are ISO-8601 UTC strings ("...Z"); dates are "YYYY-MM-DD" in Asia/Baku.
 */

export type Role = 'Customer' | 'Admin';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: Role;
}

export interface AuthResponse {
  accessToken: string;
  expiresAtUtc: string;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export interface Category {
  id: string;
  name: string;
}

export interface Service {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  description: string;
  durationMinutes: number;
  /** Price in AZN. */
  price: number;
  /** Inactive services are hidden from the public catalogue and cannot be booked. */
  isActive: boolean;
}

export interface Master {
  id: string;
  fullName: string;
  title: string;
  bio: string;
  serviceIds: string[];
  /** Inactive masters are hidden from the public catalogue and cannot be booked. */
  isActive: boolean;
}

export interface CategoryInput {
  name: string;
}

export interface ServiceInput {
  categoryId: string;
  name: string;
  description: string;
  durationMinutes: number;
  price: number;
  isActive: boolean;
}

export interface MasterInput {
  fullName: string;
  title: string;
  bio: string;
  serviceIds: string[];
  isActive: boolean;
}

export interface TimeSlot {
  startUtc: string;
  endUtc: string;
}

export type AppointmentStatus = 'Scheduled' | 'Completed' | 'Cancelled' | 'NoShow';

export interface Appointment {
  id: string;
  serviceId: string;
  serviceName: string;
  masterId: string;
  masterName: string;
  customerId: string;
  customerName: string;
  customerPhone: string | null;
  startUtc: string;
  endUtc: string;
  price: number;
  status: AppointmentStatus;
  createdAtUtc: string;
}

export interface CreateAppointmentRequest {
  serviceId: string;
  masterId: string;
  startUtc: string;
}

export type AdminStatusChange = Extract<AppointmentStatus, 'Completed' | 'NoShow'>;

export interface UpdateAppointmentStatusRequest {
  status: AdminStatusChange;
}

/** dayOfWeek follows .NET System.DayOfWeek: 0 = Sunday ... 6 = Saturday. Times are "HH:mm" Asia/Baku. */
export interface WorkingDay {
  dayOfWeek: number;
  isWorkingDay: boolean;
  startTime: string;
  endTime: string;
}

export interface UpdateWorkingHoursRequest {
  days: WorkingDay[];
}

/** RFC 7807 problem details, as returned by ASP.NET Core. */
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  code?: string;
  errors?: Record<string, string[]>;
}
