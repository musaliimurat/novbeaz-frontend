/**
 * Typed access to build-time environment variables.
 * Only non-secret values belong here: everything is shipped to the browser.
 */
export const env = {
  useMock: import.meta.env.VITE_USE_MOCK === 'true',
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, ''),
} as const;

if (!env.useMock && !env.apiBaseUrl) {
  console.error('VITE_API_BASE_URL is empty while VITE_USE_MOCK is not "true". API requests will fail.');
}

/** How many days ahead a customer can book. */
export const BOOKING_HORIZON_DAYS = 14;
