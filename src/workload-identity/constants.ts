// @oagen-ignore-file

/**
 * Sent with the environment ID on every workload identity API request, when
 * an environment ID is set.
 */
export const ENVIRONMENT_ID_HEADER = 'x-url-environment-id';

export const JWT_BEARER_GRANT_TYPE =
  'urn:ietf:params:oauth:grant-type:jwt-bearer';

/** The WorkOS token endpoint. One URL serves every environment. */
export const DEFAULT_TOKEN_URL = 'https://signin.workos.com/oauth2/token';

/**
 * The audience of a client is this prefix and its client ID. WorkOS sets the
 * audience from the client ID and accepts an identity token for no other.
 */
export const CLIENT_AUDIENCE_PREFIX = 'urn:workos:client:';

export const DEFAULT_RESOURCE = 'https://api.workos.com';

/** Used when the token response has no usable `expires_in`. */
export const DEFAULT_TOKEN_LIFETIME_SECONDS = 300;

/**
 * A token is replaced once less than `min(60 seconds, 20% of its lifetime)`
 * remains.
 */
export const REFRESH_THRESHOLD_MAX_MS = 60_000;
export const REFRESH_THRESHOLD_LIFETIME_FRACTION = 0.2;

/** Bounds one whole exchange, including its retries and backoff. */
export const EXCHANGE_DEADLINE_MS = 30_000;

/**
 * Bounds one exchange POST, so that an attempt that stalls leaves time for
 * a retry inside the deadline. The same limit as the provider packages use.
 */
export const EXCHANGE_ATTEMPT_TIMEOUT_MS = 10_000;

/** The server's `error_description` is cut to this many characters. */
export const ERROR_DESCRIPTION_LIMIT = 500;

/**
 * Stands in for the assertion wherever the token endpoint repeats it in its
 * `error` or `error_description`.
 */
export const REDACTED_ASSERTION = '[redacted]';
