// @oagen-ignore-file
import { version as VERSION } from '../../package.json' with { type: 'json' };
import { ParseError } from '../common/exceptions/parse-error';
import type { HttpClientResponseInterface } from '../common/interfaces/http-client.interface';
import type {
  CredentialContext,
  Credentials,
  CredentialSnapshot,
} from '../common/net/credentials';
import { FetchHttpClient } from '../common/net/fetch-client';
import {
  DEFAULT_MAX_RETRY_ATTEMPTS,
  HttpClient,
  HttpClientError,
} from '../common/net/http-client';
import { getEnv } from '../common/utils/env';
import {
  CLIENT_AUDIENCE_PREFIX,
  DEFAULT_RESOURCE,
  DEFAULT_TOKEN_LIFETIME_SECONDS,
  DEFAULT_TOKEN_URL,
  ENVIRONMENT_ID_HEADER,
  EXCHANGE_ATTEMPT_TIMEOUT_MS,
  EXCHANGE_DEADLINE_MS,
  JWT_BEARER_GRANT_TYPE,
  REDACTED_ASSERTION,
  REFRESH_THRESHOLD_LIFETIME_FRACTION,
  REFRESH_THRESHOLD_MAX_MS,
} from './constants';
import { WorkloadIdentityError } from './workload-identity-error';

/** What the credentials pass to the identity token provider on every call. */
export interface IdentityTokenContext {
  /**
   * The audience the identity token must have: the audience of the client,
   * `urn:workos:client:<client_id>`. The credentials make it from the client
   * ID, as WorkOS does. WorkOS accepts a token for no other audience.
   */
  readonly audience: string;
}

/**
 * Returns the workload's identity token, a JWT issued by the platform the
 * workload runs on. It is called again for every exchange attempt, so it
 * should hold no cache of its own and must never log the token.
 *
 * The token must have the audience in `context`. A provider that gets a
 * token already made for that audience can ignore the argument.
 */
export type IdentityTokenProvider = (
  context: IdentityTokenContext,
) => Promise<string>;

export interface WorkloadIdentityCredentialsOptions {
  /**
   * The M2M application's client ID. Defaults to `WORKOS_CLIENT_ID`.
   *
   * The audience the identity token provider gets comes from this value:
   * `urn:workos:client:<client_id>`.
   */
  clientId?: string;
  /**
   * The token exchange endpoint. Defaults to
   * `https://signin.workos.com/oauth2/token`, which serves every environment.
   * Set only here: no environment variable fills it. An empty string counts
   * as not set.
   *
   * It must be an absolute `https` URL. The request to it carries the
   * workload's identity token and the response carries the access token, so
   * any other URL is rejected when the credentials are constructed. That
   * includes `http://localhost` and other loopback addresses.
   */
  tokenUrl?: string;
  /**
   * Optional, and set only here: no environment variable fills it.
   *
   * The server binds a workload identity client to exactly one environment,
   * so this selects nothing. Setting it is a safety check: it is sent as the
   * `x-url-environment-id` header on every API request, and a value that
   * names a different environment gets `403 environment_mismatch`. When it is
   * not set, the header is not sent. An empty string counts as not set.
   */
  environmentId?: string;
  /** The API the access token is for. Defaults to `https://api.workos.com`. */
  resource?: string;
  /**
   * The scope to request. Optional, and set only here: no environment
   * variable fills it. Not set or empty means no scope is requested.
   */
  scope?: string;
  /**
   * Returns the workload's identity token. It is called with the audience
   * the token must have.
   */
  identityTokenProvider: IdentityTokenProvider;
}

/**
 * Test seams. Not part of the public API.
 *
 * @internal
 */
export interface WorkloadIdentityInternals {
  /** The clock the token cache reads, in milliseconds. */
  now?: () => number;
  /** Waits before an exchange retry. Same contract as `HttpClient#sleep`. */
  sleep?: (
    retryAttempt: number,
    retryAfterMs?: number | null,
  ) => Promise<unknown>;
}

interface CachedToken {
  token: string;
  generation: number;
  lifetimeMs: number;
  expiresAt: number;
}

interface IssuedToken {
  token: string;
  generation: number;
}

interface TokenResponse {
  accessToken: string;
  expiresInSeconds: number;
}

/** One exchange POST: either an HTTP response or no response at all. */
type ExchangeAttempt =
  | {
      responded: true;
      status: number;
      body: unknown;
      retryAfterMs: number | null;
    }
  | { responded: false; error: unknown };

/**
 * Authorizes API requests with a short-lived WorkOS access token, obtained by
 * exchanging the workload's identity token. No API key is stored or sent.
 *
 * The token is cached on this instance and replaced on demand shortly before
 * it expires. Concurrent requests share one exchange.
 *
 * @example
 * const workos = new WorkOS({
 *   credentials: new WorkloadIdentityCredentials({
 *     clientId: 'client_123',
 *     environmentId: 'environment_123',
 *     identityTokenProvider: async ({ audience }) =>
 *       fetchMyPlatformJwt(audience),
 *   }),
 * });
 */
export class WorkloadIdentityCredentials implements Credentials {
  private readonly clientId: string;
  /** The audience of the client, which every identity token must have. */
  private readonly audience: string;
  private readonly tokenUrl: URL;
  private readonly environmentId: string | undefined;
  private readonly resource: string;
  private readonly scope: string | undefined;
  private readonly identityTokenProvider: IdentityTokenProvider;
  /**
   * A monotonic clock, in milliseconds. A jump of the wall clock moves no
   * expiry and no deadline.
   */
  private readonly now: () => number;
  private readonly sleep: NonNullable<WorkloadIdentityInternals['sleep']>;

  // Held by this instance only: two instances never share a token or an
  // exchange, even with identical configuration.
  private cache: CachedToken | undefined;
  private inflight: Promise<IssuedToken> | undefined;

  /**
   * @param options - An omitted `clientId` defaults from the environment; an
   * explicit value always wins. No other field is read from the environment.
   * @param internals - Test seams. Not part of the public API.
   * @throws {WorkloadIdentityError} `invalid_configuration` when a required
   * setting is missing after the environment is consulted, or when `tokenUrl`
   * is not an absolute `https` URL, or carries a user name or a password.
   */
  constructor(
    options: WorkloadIdentityCredentialsOptions,
    /** @internal */
    internals: WorkloadIdentityInternals = {},
  ) {
    const clientId = options?.clientId || getEnv('WORKOS_CLIENT_ID');

    if (!clientId) {
      throw missingSetting('clientId', 'WORKOS_CLIENT_ID');
    }
    if (typeof options?.identityTokenProvider !== 'function') {
      throw new WorkloadIdentityError(
        'invalid_configuration',
        'identityTokenProvider is required',
      );
    }

    // A token URL that is not set, or is an empty string, is the default one.
    this.tokenUrl = httpsUrl(options.tokenUrl || DEFAULT_TOKEN_URL);
    this.clientId = clientId;
    this.audience = `${CLIENT_AUDIENCE_PREFIX}${clientId}`;
    // `environmentId` and `scope` are optional and never read from the
    // environment. An empty string counts as not set.
    this.environmentId = options.environmentId || undefined;
    this.resource = options.resource || DEFAULT_RESOURCE;
    this.scope = options.scope || undefined;
    this.identityTokenProvider = options.identityTokenProvider;
    this.now = internals.now ?? (() => performance.now());
    this.sleep =
      internals.sleep ??
      // The SDK's own backoff, so the exchange waits exactly as API requests do.
      ((retryAttempt, retryAfterMs) =>
        this.createExchangeClient(EXCHANGE_DEADLINE_MS).sleep(
          retryAttempt,
          retryAfterMs,
        ));
  }

  /**
   * Returns the headers for one API attempt, exchanging for a new access
   * token first when the cached one is missing or about to expire.
   *
   * @throws {WorkloadIdentityError} When the exchange fails.
   */
  async resolve(context: CredentialContext = {}): Promise<CredentialSnapshot> {
    const { token, generation } = await this.currentToken(context.signal);

    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
    };

    if (this.environmentId) {
      headers[ENVIRONMENT_ID_HEADER] = this.environmentId;
    }

    return {
      headers,
      generation,
      recoverable: true,
    };
  }

  /**
   * Discards the cached token, but only if it is still the one `generation`
   * names. A late 401 for an old token leaves a newer token in place.
   */
  invalidate(generation: number): void {
    if (this.cache?.generation === generation) {
      this.cache.expiresAt = Number.NEGATIVE_INFINITY;
    }
  }

  private currentToken(signal?: AbortSignal): Promise<IssuedToken> {
    const cache = this.cache;

    if (cache && this.isFresh(cache)) {
      return Promise.resolve({
        token: cache.token,
        generation: cache.generation,
      });
    }

    this.inflight ??= this.startExchange();

    // The caller holds its own reference to the exchange it joined. Giving up
    // stops this caller from waiting and leaves the exchange running.
    return settleUnlessAborted(this.inflight, signal, () =>
      abortReason(signal),
    );
  }

  private isFresh(cache: CachedToken): boolean {
    const threshold = Math.min(
      REFRESH_THRESHOLD_MAX_MS,
      REFRESH_THRESHOLD_LIFETIME_FRACTION * cache.lifetimeMs,
    );

    return cache.expiresAt - this.now() >= threshold;
  }

  /**
   * Starts the one shared exchange. It runs on its own deadline, tied to no
   * caller. The in-flight reference is cleared before any waiter is woken, so
   * a caller that gets an error and calls again starts a new exchange.
   */
  private startExchange(): Promise<IssuedToken> {
    const exchange = Promise.resolve()
      .then(() => this.exchangeWithinDeadline())
      .then(
        ({ accessToken, expiresInSeconds }) => {
          const lifetimeMs = expiresInSeconds * 1000;
          const generation = (this.cache?.generation ?? 0) + 1;

          this.cache = {
            token: accessToken,
            generation,
            lifetimeMs,
            expiresAt: this.now() + lifetimeMs,
          };
          this.inflight = undefined;

          return { token: accessToken, generation };
        },
        (error) => {
          // A failed exchange is not cached.
          this.inflight = undefined;
          throw error;
        },
      );

    // Every waiter may have given up by the time this settles.
    exchange.catch(() => undefined);

    return exchange;
  }

  private async exchangeWithinDeadline(): Promise<TokenResponse> {
    const deadline = new AbortController();
    const timer = setTimeout(() => deadline.abort(), EXCHANGE_DEADLINE_MS);

    try {
      return await this.exchange(
        deadline.signal,
        this.now() + EXCHANGE_DEADLINE_MS,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * The jwt-bearer exchange. Retries when the provider fails, when an attempt
   * gets no response within its own limit, and on 429 and 5xx. The provider
   * is called again and the form rebuilt on every attempt. Any other response
   * is final.
   */
  private async exchange(
    deadline: AbortSignal,
    deadlineAt: number,
  ): Promise<TokenResponse> {
    const pastDeadline = () =>
      new WorkloadIdentityError(
        'exchange_failed',
        `The token exchange did not finish within ${EXCHANGE_DEADLINE_MS / 1000} seconds.`,
      );

    let failure = new WorkloadIdentityError('exchange_failed');
    let retryAfterMs: number | null = null;

    for (let attempt = 0; attempt <= DEFAULT_MAX_RETRY_ATTEMPTS; attempt++) {
      if (attempt > 0) {
        // Numbered as the SDK's request loop numbers its retries. A wait the
        // server asked for never runs past the deadline.
        await settleUnlessAborted(
          this.sleep(
            attempt + 1,
            retryAfterMs === null
              ? null
              : Math.min(retryAfterMs, Math.max(0, deadlineAt - this.now())),
          ),
          deadline,
          pastDeadline,
        );
        retryAfterMs = null;
      }

      let provided: unknown;

      try {
        provided = await settleUnlessAborted(
          // A new object for every call: a provider that changes the one it
          // gets changes nothing for the next call.
          Promise.resolve().then(() =>
            this.identityTokenProvider({ audience: this.audience }),
          ),
          deadline,
          pastDeadline,
        );
      } catch (error) {
        if (deadline.aborted) {
          throw pastDeadline();
        }

        failure = new WorkloadIdentityError(
          'provider_failed',
          error instanceof Error ? error.message : '',
          { cause: error },
        );
        continue;
      }

      // Trimmed once, here. The form carries the trimmed token, and the
      // redaction below looks for the string the form carried.
      const assertion = typeof provided === 'string' ? provided.trim() : '';

      if (!assertion) {
        failure = new WorkloadIdentityError(
          'provider_failed',
          'The identity token provider returned an empty token.',
        );
        continue;
      }

      const form = new URLSearchParams({
        grant_type: JWT_BEARER_GRANT_TYPE,
        assertion,
        client_id: this.clientId,
        resource: this.resource,
      });
      if (this.scope) {
        form.set('scope', this.scope);
      }

      // One attempt gets at most its own limit, so an attempt that stalls
      // leaves time for a retry inside the deadline.
      const result = await settleUnlessAborted(
        this.post(
          form,
          Math.max(
            1,
            Math.min(EXCHANGE_ATTEMPT_TIMEOUT_MS, deadlineAt - this.now()),
          ),
        ),
        deadline,
        pastDeadline,
      );

      if (!result.responded) {
        failure = new WorkloadIdentityError(
          'exchange_failed',
          'The token request did not get a response.',
          { cause: result.error },
        );
        continue;
      }

      const { status, body } = result;
      // Read with the assertion this attempt sent, so that a server that
      // repeats it back cannot put it in an error.
      const oauthError = readOAuthError(body, assertion);

      // The status is checked before the body: a 429 or 5xx is retried even
      // when it carries an OAuth error.
      if (status === 429 || (status >= 500 && status <= 599)) {
        retryAfterMs = result.retryAfterMs;
        failure = new WorkloadIdentityError(
          oauthError?.code ?? 'exchange_failed',
          oauthError?.description ??
            `The token endpoint responded with status ${status}.`,
        );
        continue;
      }

      if (oauthError) {
        throw new WorkloadIdentityError(
          oauthError.code,
          oauthError.description,
        );
      }

      // Status 0 is how a browser-like runtime reports an unfollowed redirect.
      if (status === 0 || (status >= 300 && status <= 399)) {
        throw new WorkloadIdentityError(
          'exchange_failed',
          'The token endpoint responded with a redirect. Redirects are not followed.',
        );
      }

      if (status !== 200) {
        throw new WorkloadIdentityError(
          'invalid_response',
          `The token endpoint responded with status ${status}.`,
        );
      }

      return readTokenResponse(body);
    }

    throw failure;
  }

  /**
   * Sends one exchange POST and reports what came back. Never rejects, and
   * never keeps a response body that could hold a token: only the status, the
   * parsed JSON and `Retry-After` leave this method.
   */
  private async post(
    form: URLSearchParams,
    timeout: number,
  ): Promise<ExchangeAttempt> {
    try {
      // The absolute URL, never a path joined to the origin: a path that
      // starts with `//` would be read as another host.
      const response = await this.createExchangeClient(timeout).post(
        this.tokenUrl.href,
        form,
        {
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        },
      );

      return {
        responded: true,
        status: response.getStatusCode(),
        body: await readJson(response),
        retryAfterMs: null,
      };
    } catch (error) {
      if (error instanceof HttpClientError) {
        if (isRequestTimeout(error)) {
          return { responded: false, error };
        }

        return {
          responded: true,
          status: error.response.status,
          body: error.response.data,
          retryAfterMs: HttpClient.parseRetryAfter(
            error.response.headers?.get('Retry-After'),
          ),
        };
      }

      // An error response whose body is not JSON.
      if (error instanceof ParseError) {
        return {
          responded: true,
          status: error.rawStatus,
          body: undefined,
          retryAfterMs: HttpClient.parseRetryAfter(
            error.rawHeaders?.get('Retry-After'),
          ),
        };
      }

      return { responded: false, error };
    }
  }

  /**
   * The SDK's HTTP client, set up for the exchange: one attempt per call (the
   * exchange loop owns the retries), redirects never followed, and none of
   * the API client's settings. It has no credentials, so the request carries
   * no API key and no `Authorization` header.
   */
  private createExchangeClient(timeout: number): FetchHttpClient {
    return new FetchHttpClient(this.tokenUrl.origin, {
      timeout,
      maxRetries: 0,
      headers: { 'User-Agent': `workos-node/${VERSION}` },
    });
  }
}

function missingSetting(field: string, variable: string) {
  return new WorkloadIdentityError(
    'invalid_configuration',
    `${field} is required (or set ${variable})`,
  );
}

/**
 * Parses the token URL, which must be an absolute `https` URL with a host
 * and no user name or password. The exchange POST carries the workload's
 * identity token and the response carries the access token, so no other
 * scheme is accepted, on any host.
 */
function httpsUrl(tokenUrl: string): URL {
  const invalid = () =>
    new WorkloadIdentityError(
      'invalid_configuration',
      'tokenUrl must be an absolute https URL',
    );

  // Checked in the text first: the URL parser repairs `https:/path` and
  // `https:///path` into a URL whose host is the first path segment.
  if (!/^https:\/\/[^\s/\\?#]/i.test(tokenUrl)) {
    throw invalid();
  }

  let url: URL;

  try {
    url = new URL(tokenUrl);
  } catch {
    throw invalid();
  }

  // The parsed URL is the one the request is sent to.
  if (url.protocol !== 'https:' || !url.hostname) {
    throw invalid();
  }

  // `fetch` refuses a URL that carries credentials, so a user name or a
  // password would fail late, inside the request, as a retried exchange
  // failure. It fails here instead.
  if (url.username || url.password) {
    throw new WorkloadIdentityError(
      'invalid_configuration',
      'tokenUrl must not contain a user name or password',
    );
  }

  return url;
}

/**
 * Settles with `work`, or rejects with `reason()` as soon as `signal` aborts.
 * `work` is left running either way.
 */
function settleUnlessAborted<T>(
  work: Promise<T>,
  signal: AbortSignal | undefined,
  reason: () => unknown,
): Promise<T> {
  if (!signal) {
    return work;
  }

  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(reason());

    if (signal.aborted) {
      onAbort();
    } else {
      signal.addEventListener('abort', onAbort, { once: true });
    }

    work.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (error) => {
        signal.removeEventListener('abort', onAbort);
        reject(error);
      },
    );
  });
}

function abortReason(signal: AbortSignal | undefined): unknown {
  if (signal?.reason !== undefined) {
    return signal.reason;
  }

  const error = new Error('The operation was aborted.');
  error.name = 'AbortError';
  return error;
}

/**
 * True for the 408 the SDK's HTTP client raises itself when a request runs
 * past its timeout (see `fetch-client.ts`), which is a transport failure. A
 * 408 sent by the server is a response.
 */
function isRequestTimeout(error: HttpClientError<unknown>): boolean {
  const { status, data } = error.response;

  return status === 408 && isRecord(data) && data.error === 'Request timeout';
}

async function readJson(
  response: HttpClientResponseInterface,
): Promise<unknown> {
  try {
    return await response.toJSON();
  } catch (error) {
    if (error instanceof ParseError) {
      return undefined;
    }
    throw error;
  }
}

/**
 * The OAuth error in a token endpoint response, if it has one. The server's
 * two strings are the only text of its own that the SDK keeps, so the
 * assertion is taken out of both here, before either reaches an error.
 */
function readOAuthError(
  body: unknown,
  assertion: string,
): { code: string; description: string } | undefined {
  if (!isRecord(body) || typeof body.error !== 'string' || !body.error) {
    return undefined;
  }

  return {
    code: withoutAssertion(body.error, assertion),
    description:
      typeof body.error_description === 'string'
        ? withoutAssertion(body.error_description, assertion)
        : '',
  };
}

/**
 * Replaces every occurrence of the assertion in text the token endpoint
 * sent. A token endpoint may repeat the assertion it was given, and an error
 * must never contain it.
 */
function withoutAssertion(text: string, assertion: string): string {
  return assertion ? text.split(assertion).join(REDACTED_ASSERTION) : text;
}

function readTokenResponse(body: unknown): TokenResponse {
  if (!isRecord(body)) {
    throw new WorkloadIdentityError(
      'invalid_response',
      'The token response was not a JSON object.',
    );
  }

  const { access_token: accessToken, expires_in: expiresIn } = body;

  if (typeof accessToken !== 'string' || !accessToken) {
    throw new WorkloadIdentityError(
      'invalid_response',
      'The token response had no access token.',
    );
  }

  return {
    accessToken,
    expiresInSeconds:
      typeof expiresIn === 'number' &&
      Number.isFinite(expiresIn) &&
      expiresIn > 0
        ? expiresIn
        : DEFAULT_TOKEN_LIFETIME_SECONDS,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
