// @oagen-ignore-file
/**
 * Whether a jose error means the presented token is invalid, as opposed to
 * a failure to verify it at all. Network errors, JWKS timeouts and crypto
 * failures propagate so they surface as errors rather than as rejected tokens.
 */
export function isJwtValidationError(e: unknown): boolean {
  if (!(e instanceof Error) || !('code' in e) || typeof e.code !== 'string') {
    return false;
  }

  return (
    // Malformed tokens, bad signatures and failed claim checks.
    e.code.startsWith('ERR_JWT_') ||
    e.code.startsWith('ERR_JWS_') ||
    // Signed by a key the environment's JWKS does not have, for example a
    // token from another environment.
    e.code === 'ERR_JWKS_NO_MATCHING_KEY' ||
    // No `kid` to pick between the keys of a JWKS mid-rotation. WorkOS
    // always sets `kid` and the API rejects tokens without one.
    e.code === 'ERR_JWKS_MULTIPLE_MATCHING_KEYS' ||
    // An `alg` no JWKS key can verify, such as `none`.
    e.code === 'ERR_JOSE_NOT_SUPPORTED'
  );
}
