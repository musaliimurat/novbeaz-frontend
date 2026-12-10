# NövbəAz — API contract (v1)

The React frontend (`projects/novbeaz-frontend`) is built against this contract. The ASP.NET Core
Onion backend must implement it exactly. TypeScript mirror: `src/shared/types/api.ts`.
Reference behaviour: the mock backend in `src/mocks/mockBaseQuery.ts`.

## 1. Conventions

| Topic | Rule |
|---|---|
| Base URL | `VITE_API_BASE_URL`, e.g. `https://localhost:7001/api`. All paths below are relative to it. |
| Format | JSON, `camelCase` property names (ASP.NET Core default). |
| Instants | ISO-8601 **UTC** strings with `Z`, e.g. `"2026-12-10T06:30:00.000Z"`. The client converts to Asia/Baku for display. |
| Dates | `"YYYY-MM-DD"` = calendar date **in Asia/Baku** (UTC+4, no DST). |
| Times of day | `"HH:mm"` 24h, Asia/Baku wall-clock time. |
| Day of week | Integer, same as .NET `DayOfWeek`: `0` = Sunday … `6` = Saturday. |
| Money | `price` is a number in AZN (`decimal(10,2)` in the database). |
| IDs | Opaque strings (GUIDs are fine). |
| .NET serialization | Serialize `TimeOnly` as `"HH:mm"` (custom `JsonConverter`; the default `"HH:mm:ss"` is tolerated by the client but not preferred). Use `DateTimeOffset` or `DateTime` with `Kind = Utc` so instants always end with `Z`; configure Npgsql `timestamptz` columns. |
| Dev setup | Frontend dev server proxies `/api` to the API (`vite.config.ts`), so cookies are same-origin in development. |
| Errors | RFC 7807 `application/problem+json` (`ProblemDetails`), plus a machine-readable `code` extension for business errors (see §4). Validation errors: `400` with `errors: { field: [messages] }`. |

### 1.1 Authentication

- `POST /auth/login`, `/auth/register` and `/auth/refresh` return an **access token** (JWT, ~10–15 min) in the JSON body.
  The client keeps it **in memory only** and sends `Authorization: Bearer <token>`.
- The same responses set a **refresh token** cookie:
  `Set-Cookie: refreshToken=<opaque>; HttpOnly; Secure; SameSite=Strict; Path=/api/auth; Max-Age=1209600`.
  Store only a hash of it in the database; rotate it on every refresh; revoke it on logout.
- On any `401` from a protected endpoint the client calls `POST /auth/refresh` once (a mutex shares one refresh
  between parallel requests), then retries. If refresh fails, the client logs out.
- On start-up the client calls `POST /auth/refresh` to restore the session after a page reload.
- CORS: allow the frontend origin explicitly (`WithOrigins(...)`) with `AllowCredentials()`; never `*`.
- CSRF: the cookie is only sent to `/api/auth/*` and is `SameSite=Strict`. Also reject `/auth/refresh` and `/auth/logout`
  when the `Origin` header is not the allowed frontend origin.
- JWT claims needed: `sub` (user id), `role` (`Customer` | `Admin`). Use `[Authorize]` / `[Authorize(Roles = "Admin")]`.
- Login and register should be rate-limited (ASP.NET Core rate limiter) — `429` on excess.

### 1.2 Auth levels used below

| Level | Meaning |
|---|---|
| Public | No token needed. |
| User | Any signed-in user (`Customer` or `Admin`). `401` without a valid token. |
| Admin | Role `Admin`. `401` without token, `403` for other roles. |

## 2. Models

```jsonc
// User
{ "id": "u-1", "fullName": "Leyla Məmmədova", "email": "leyla@example.com", "phone": "+994552223344", "role": "Customer" }

// AuthResponse
{ "accessToken": "eyJ...", "expiresAtUtc": "2026-12-10T08:15:00Z", "user": { /* User */ } }

// Category
{ "id": "c-hair", "name": "Saç xidmətləri" }

// Service
{ "id": "s-1", "categoryId": "c-hair", "categoryName": "Saç xidmətləri", "name": "Qadın saç kəsimi", "isActive": true,
  "description": "...", "durationMinutes": 60, "price": 30 }

// Master
{ "id": "m-1", "fullName": "Aysel Quliyeva", "title": "Baş stilist", "bio": "...", "serviceIds": ["s-1", "s-3"], "isActive": true }

// TimeSlot
{ "startUtc": "2026-12-10T06:00:00Z", "endUtc": "2026-12-10T07:00:00Z" }

// Appointment  (status: "Scheduled" | "Completed" | "Cancelled" | "NoShow")
{ "id": "a-1", "serviceId": "s-1", "serviceName": "Qadın saç kəsimi", "masterId": "m-1", "masterName": "Aysel Quliyeva",
  "customerId": "u-1", "customerName": "Leyla Məmmədova", "customerPhone": "+994552223344",
  "startUtc": "2026-12-10T06:00:00Z", "endUtc": "2026-12-10T07:00:00Z", "price": 30,
  "status": "Scheduled", "createdAtUtc": "2026-12-03T10:00:00Z" }

// WorkingDay
{ "dayOfWeek": 1, "isWorkingDay": true, "startTime": "10:00", "endTime": "19:00" }
```

`serviceName`, `masterName`, `price` on an appointment are **snapshots** taken at booking time (a later price change
must not change past appointments).

## 3. Endpoints

### Auth

| Method | Path | Auth | Request body | Success | Errors |
|---|---|---|---|---|---|
| POST | `/auth/register` | Public | `{ "fullName", "email", "phone", "password" }` | `201` AuthResponse + refresh cookie | `400 VALIDATION_FAILED`, `409 EMAIL_TAKEN`, `429` |
| POST | `/auth/login` | Public | `{ "email", "password" }` | `200` AuthResponse + refresh cookie | `400`, `401 INVALID_CREDENTIALS`, `429` |
| POST | `/auth/refresh` | Refresh cookie | — | `200` AuthResponse + **rotated** refresh cookie | `401` (no/expired/revoked cookie) |
| POST | `/auth/logout` | Refresh cookie | — | `204`, cookie deleted, token revoked | — (always succeeds) |

Register validation (same as the client's zod schema): `fullName` 2–100 chars; valid `email` (unique, case-insensitive);
`phone` matches `^\+994\d{9}$`; `password` 8–128 chars with at least one letter and one digit. New users get role `Customer`.

### Catalogue

| Method | Path | Auth | Query | Success | Errors |
|---|---|---|---|---|---|
| GET | `/categories` | Public | — | `200` Category[] | — |
| GET | `/services` | Public | `categoryId?` | `200` Service[] (active only) | — |
| GET | `/services/{id}` | Public | — | `200` Service | `404 NOT_FOUND` |
| GET | `/services/{id}/masters` | Public | — | `200` Master[] who provide the service | `404 NOT_FOUND` |
| GET | `/masters/{id}/slots` | Public | `serviceId`, `date` (YYYY-MM-DD) | `200` TimeSlot[] sorted by start | `400 VALIDATION_FAILED`, `400 MASTER_DOES_NOT_PROVIDE_SERVICE`, `404` |

**Slot algorithm** (domain service; the client never computes availability):

1. Take the master's `WorkingDay` for `dayOfWeek(date)`. Day off → `[]`.
2. Candidate starts: from `startTime` every **30 minutes** while `start + service.durationMinutes <= endTime`.
3. Convert each candidate from Asia/Baku to UTC.
4. Drop candidates whose start is `<= now (UTC)`.
5. Drop candidates that overlap any **non-cancelled** appointment of the master. Overlap uses half-open intervals:
   `a.start < b.end && b.start < a.end` (back-to-back appointments are allowed).

### Customer appointments

| Method | Path | Auth | Request body | Success | Errors |
|---|---|---|---|---|---|
| POST | `/appointments` | User | `{ "serviceId", "masterId", "startUtc" }` | `201` Appointment (+ `Location` header) | `400 VALIDATION_FAILED`, `400 MASTER_DOES_NOT_PROVIDE_SERVICE`, `401`, `409 SLOT_UNAVAILABLE`, `409 CUSTOMER_OVERLAP` |
| GET | `/appointments/my` | User | — | `200` Appointment[] of the current user, sorted by `startUtc` | `401` |
| POST | `/appointments/{id}/cancel` | User (owner) | — | `200` Appointment with `status: "Cancelled"` | `401`, `404` (missing **or not owned**), `409 CANCELLATION_WINDOW_PASSED`, `409 INVALID_STATUS_TRANSITION` |

Booking rules:
- `startUtc` must equal one of the slots the algorithm above returns for that master/service/date
  (this covers working hours, the 30-minute grid, the past, and master overlap) → otherwise `409 SLOT_UNAVAILABLE`.
- The customer must not have another `Scheduled` appointment overlapping the new one → `409 CUSTOMER_OVERLAP`.
- **Race condition:** two customers can submit the same slot at once. Enforce it in the database too, e.g. a PostgreSQL
  exclusion constraint `EXCLUDE USING gist (master_id WITH =, tstzrange(start_utc, end_utc) WITH &&) WHERE (status <> 'Cancelled')`
  (needs `btree_gist`), or a serializable transaction. Map the violation to `409 SLOT_UNAVAILABLE`.

Cancellation rule: allowed only when `status == Scheduled` **and** `startUtc - nowUtc > 2 hours`
(exactly 2 hours is too late). Otherwise `409 CANCELLATION_WINDOW_PASSED` (or `INVALID_STATUS_TRANSITION` if not Scheduled).

### Admin

| Method | Path | Auth | Request / query | Success | Errors |
|---|---|---|---|---|---|
| GET | `/admin/appointments` | Admin | `date` (YYYY-MM-DD, Baku) | `200` Appointment[] that start on that Baku date, all statuses, sorted by start | `400`, `401`, `403` |
| PATCH | `/admin/appointments/{id}/status` | Admin | `{ "status": "Completed" \| "NoShow" }` | `200` Appointment | `400 VALIDATION_FAILED`, `401`, `403`, `404`, `409 INVALID_STATUS_TRANSITION`, `409 APPOINTMENT_NOT_STARTED` |
| GET | `/admin/masters` | Admin | — | `200` Master[] | `401`, `403` |
| GET | `/admin/masters/{id}/working-hours` | Admin | — | `200` WorkingDay[7] sorted by `dayOfWeek` | `401`, `403`, `404` |
| PUT | `/admin/masters/{id}/working-hours` | Admin | `{ "days": WorkingDay[7] }` | `200` WorkingDay[7] | `400 VALIDATION_FAILED`, `401`, `403`, `404` |

Status rules: only `Scheduled → Completed` or `Scheduled → NoShow`, and only once `startUtc <= nowUtc`.
Working hours: exactly 7 entries with distinct `dayOfWeek` 0–6; times `HH:mm`; when `isWorkingDay`, `endTime > startTime`.
Changing working hours does not cancel existing appointments.

### Admin catalogue (services, categories, masters)

| Method | Path | Auth | Request body | Success | Errors |
|---|---|---|---|---|---|
| GET | `/admin/services` | Admin | — | `200` Service[] — **all**, active and inactive, sorted by name | `401`, `403` |
| POST | `/admin/services` | Admin | ServiceInput | `201` Service | `400 VALIDATION_FAILED`, `401`, `403`, `409 NAME_TAKEN` |
| PUT | `/admin/services/{id}` | Admin | ServiceInput | `200` Service | `400`, `401`, `403`, `404`, `409 NAME_TAKEN`, `409 HAS_FUTURE_APPOINTMENTS` |
| POST | `/admin/categories` | Admin | `{ "name" }` | `201` Category | `400`, `401`, `403`, `409 NAME_TAKEN` |
| PUT | `/admin/categories/{id}` | Admin | `{ "name" }` | `200` Category | `400`, `401`, `403`, `404`, `409 NAME_TAKEN` |
| POST | `/admin/masters` | Admin | MasterInput | `201` Master | `400`, `401`, `403` |
| PUT | `/admin/masters/{id}` | Admin | MasterInput | `200` Master | `400`, `401`, `403`, `404`, `409 HAS_FUTURE_APPOINTMENTS` |

```jsonc
// ServiceInput
{ "categoryId": "c-hair", "name": "Qadın saç kəsimi", "description": "...", "durationMinutes": 60, "price": 30, "isActive": true }
// MasterInput
{ "fullName": "Aysel Quliyeva", "title": "Baş stilist", "bio": "...", "serviceIds": ["s-1", "s-3"], "isActive": true }
```

Rules (same as the client's zod schemas in `src/features/admin/catalogSchemas.ts`):
- Service: `name` 2–100 (unique, case-insensitive); `description` ≤ 500; `categoryId` must exist;
  `durationMinutes` integer 15–480 and a multiple of 15; `price` 0–10000 with at most 2 decimals.
- Category: `name` 2–60, unique (case-insensitive). Renaming updates `categoryName` of its services.
  There is no delete: services and masters are **deactivated** (`isActive: false`), never deleted, so past
  appointments keep valid references. Categories have no active flag; they can only be created and renamed.
- `isActive` is required (boolean) in ServiceInput and MasterInput; anything else is `400 VALIDATION_FAILED`.
- Master: `fullName` 2–100; `title` 2–60; `bio` ≤ 300; `serviceIds` ≥ 1 existing service.
  A new master gets default working hours (Mon–Fri 09:00–18:00) that the admin can change.
- `409 HAS_FUTURE_APPOINTMENTS`: deactivating a service or master, or removing a service from a master, while a
  `Scheduled` appointment for it has not yet ended.
- Inactive services and masters are excluded from every public endpoint: `GET /services` omits them,
  `GET /services/{id}` returns `404`, `GET /services/{id}/masters` lists only active masters, slots return `404`,
  and `POST /appointments` rejects them. `Service` and `Master` responses include `isActive`.
- Editing a service's name or price does not change existing appointments (they hold snapshots).

## 4. Error codes (`ProblemDetails.code`)

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 400 | Request body/query invalid (`errors` filled). |
| `INVALID_CREDENTIALS` | 401 | Wrong email or password. |
| `EMAIL_TAKEN` | 409 | Register with an existing email. |
| `NOT_FOUND` | 404 | Entity missing (or not visible to the caller). |
| `MASTER_DOES_NOT_PROVIDE_SERVICE` | 400 | Master is not linked to the service. |
| `SLOT_UNAVAILABLE` | 409 | Start not a free slot (taken, past, outside hours, off-grid). |
| `CUSTOMER_OVERLAP` | 409 | Customer already has an overlapping appointment. |
| `CANCELLATION_WINDOW_PASSED` | 409 | 2 hours or less before start. |
| `INVALID_STATUS_TRANSITION` | 409 | Status change not allowed from the current status. |
| `APPOINTMENT_NOT_STARTED` | 409 | Admin marks Completed/NoShow before the start time. |
| `NAME_TAKEN` | 409 | Service or category name already exists. |
| `HAS_FUTURE_APPOINTMENTS` | 409 | Deactivation (or removing a master's service) while future scheduled appointments exist. |

Example:

```json
{
  "type": "https://novbeaz.az/errors/slot-unavailable",
  "title": "Slot is not available",
  "status": 409,
  "detail": "The selected time is no longer free.",
  "code": "SLOT_UNAVAILABLE",
  "traceId": "00-..."
}
```

The client shows its own Azerbaijani message per `code` (`src/shared/api/errors.ts`), so `detail` may stay in English.
Never put stack traces or SQL in `detail`.
