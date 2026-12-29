import * as joseUtils from './jose';
import { isJwtValidationError } from './jose';

describe('jose utilities', () => {
  it('does not expose a cached dynamic import loader', () => {
    expect('getJose' in joseUtils).toBe(false);
  });

  describe('isJwtValidationError', () => {
    it.each([
      'ERR_JWT_EXPIRED',
      'ERR_JWT_CLAIM_VALIDATION_FAILED',
      'ERR_JWS_INVALID',
      'ERR_JWS_SIGNATURE_VERIFICATION_FAILED',
      'ERR_JWKS_NO_MATCHING_KEY',
      'ERR_JWKS_MULTIPLE_MATCHING_KEYS',
      'ERR_JOSE_NOT_SUPPORTED',
    ])('returns true for %s', (code) => {
      const error = Object.assign(new Error(code), { code });
      expect(isJwtValidationError(error)).toBe(true);
    });

    it.each([
      'ERR_JWKS_TIMEOUT',
      'ERR_JOSE_GENERIC',
      'ECONNRESET',
      'ETIMEDOUT',
    ])('returns false for operational error %s', (code) => {
      const error = Object.assign(new Error(code), { code });
      expect(isJwtValidationError(error)).toBe(false);
    });

    it('returns false for errors without a string code and non-Error values', () => {
      expect(isJwtValidationError(new Error('network failure'))).toBe(false);
      expect(
        isJwtValidationError(
          Object.assign(new Error('bad code'), { code: 42 }),
        ),
      ).toBe(false);
      expect(isJwtValidationError({ code: 'ERR_JWT_EXPIRED' })).toBe(false);
      expect(isJwtValidationError(null)).toBe(false);
      expect(isJwtValidationError('ERR_JWT_EXPIRED')).toBe(false);
    });
  });
});
