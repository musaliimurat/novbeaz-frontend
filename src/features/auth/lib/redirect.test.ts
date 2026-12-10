import { describe, expect, it } from 'vitest';
import { getSafeRedirect } from './redirect';

describe('getSafeRedirect', () => {
  it('keeps an in-app path', () => {
    expect(getSafeRedirect({ from: '/my-appointments?x=1' })).toBe('/my-appointments?x=1');
  });

  it.each(['//evil.example', '/\\evil.example', 'https://evil.example', 'javascript:alert(1)', 42])(
    'rejects %s',
    (from) => {
      expect(getSafeRedirect({ from })).toBe('/services');
    },
  );

  it('falls back when there is no state', () => {
    expect(getSafeRedirect(null)).toBe('/services');
  });
});
