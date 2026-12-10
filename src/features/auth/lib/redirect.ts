/** Only same-app relative paths are accepted, so a post-login redirect can never point to another site. */
export function getSafeRedirect(state: unknown, fallback = '/services'): string {
  const from = (state as { from?: unknown } | null)?.from;
  if (typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') && !from.startsWith('/\\')) return from;
  return fallback;
}
