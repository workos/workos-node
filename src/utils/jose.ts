// @oagen-ignore-file
let _josePromise: Promise<typeof import('jose')> | undefined;

/**
 * Dynamically imports the jose library using import() to support Node.js 20.0-20.18.
 *
 * The jose library is ESM-only and cannot be loaded via require() in Node.js versions
 * before 20.19.0. This wrapper uses dynamic import() which works in both ESM and CJS
 * across all Node.js 20+ versions.
 *
 * This workaround can be removed when Node.js 20 reaches end-of-life (April 2026),
 * at which point we can bump to Node.js 22+ and use direct imports.
 *
 * @returns Promise that resolves to the jose module
 */
export function getJose() {
  return (_josePromise ??= import('jose'));
}

// Restrict JWS algorithms explicitly so non-allowlisted variants (none, HS*, PS*, RS384/512) are rejected even if a JWK omits alg.
// ML-DSA-* is omitted until sealed session cookies can exceed 4 KiB and Node 22 WebCrypto supports it.
export const ALLOWED_JWT_ALGORITHMS = [
  'RS256',
  'ES256',
  'ES384',
  'ES512',
  'EdDSA',
  'Ed25519',
];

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
    // An `alg` a JWKS cannot verify or that is outside ALLOWED_JWT_ALGORITHMS.
    e.code === 'ERR_JOSE_NOT_SUPPORTED' ||
    e.code === 'ERR_JOSE_ALG_NOT_ALLOWED'
  );
}
