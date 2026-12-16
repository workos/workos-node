// @oagen-ignore-file
import {
  HttpClientInterface,
  HttpClientResponseInterface,
  RequestHeaders,
  RequestOptions,
  ResponseHeaders,
} from '../interfaces/http-client.interface';
import {
  HttpClient,
  HttpClientError,
  HttpClientOptions,
  HttpClientResponse,
} from './http-client';
import { ParseError } from '../exceptions/parse-error';
import { StaticKeyCredentials } from './credentials';
import type { Credentials, CredentialSnapshot } from './credentials';

type FetchHttpClientOptions = HttpClientOptions;

/**
 * Settings the SDK sets itself. Kept apart from {@link HttpClientOptions},
 * which carries the caller's `config`, so nothing a caller passes there can
 * change them.
 */
export interface FetchHttpClientSettings {
  /**
   * Resolved before every HTTP attempt. The snapshot's headers authorize that
   * attempt.
   */
  credentials?: Credentials;
}

/** What one HTTP attempt reports back to the retry loop. */
interface AttemptState {
  /** The credential snapshot the attempt was sent with, when it had one. */
  snapshot?: CredentialSnapshot;
}

const DEFAULT_FETCH_TIMEOUT = 60_000; // 60 seconds
export class FetchHttpClient extends HttpClient implements HttpClientInterface {
  private readonly _fetchFn;
  private readonly credentials?: Credentials;

  constructor(
    readonly baseURL: string,
    readonly options?: FetchHttpClientOptions,
    fetchFn?: typeof fetch,
    settings: FetchHttpClientSettings = {},
  ) {
    super(baseURL, options);

    this.credentials = settings.credentials;

    // Default to global fetch if available
    if (!fetchFn) {
      if (!globalThis.fetch) {
        throw new Error(
          'Fetch function not defined in the global scope and no replacement was provided.',
        );
      }
      fetchFn = globalThis.fetch;
    }

    this._fetchFn = fetchFn.bind(globalThis);
  }

  async get(
    path: string,
    options: RequestOptions,
  ): Promise<HttpClientResponseInterface> {
    const resourceURL = HttpClient.getResourceURL(
      this.baseURL,
      path,
      options.params,
    );

    return await this.fetchRequestWithRetry(
      resourceURL,
      'GET',
      null,
      options.headers,
      options.maxRetries,
      options.signal,
    );
  }

  async post<Entity = any>(
    path: string,
    entity: Entity,
    options: RequestOptions,
  ): Promise<HttpClientResponseInterface> {
    const resourceURL = HttpClient.getResourceURL(
      this.baseURL,
      path,
      options.params,
    );

    return await this.fetchRequestWithRetry(
      resourceURL,
      'POST',
      HttpClient.getBody(entity),
      {
        ...HttpClient.getContentTypeHeader(entity),
        ...options.headers,
      },
      options.maxRetries,
      options.signal,
    );
  }

  async put<Entity = any>(
    path: string,
    entity: Entity,
    options: RequestOptions,
  ): Promise<HttpClientResponseInterface> {
    const resourceURL = HttpClient.getResourceURL(
      this.baseURL,
      path,
      options.params,
    );

    return await this.fetchRequestWithRetry(
      resourceURL,
      'PUT',
      HttpClient.getBody(entity),
      {
        ...HttpClient.getContentTypeHeader(entity),
        ...options.headers,
      },
      options.maxRetries,
      options.signal,
    );
  }

  async patch<Entity = any>(
    path: string,
    entity: Entity,
    options: RequestOptions,
  ): Promise<HttpClientResponseInterface> {
    const resourceURL = HttpClient.getResourceURL(
      this.baseURL,
      path,
      options.params,
    );

    return await this.fetchRequestWithRetry(
      resourceURL,
      'PATCH',
      HttpClient.getBody(entity),
      {
        ...HttpClient.getContentTypeHeader(entity),
        ...options.headers,
      },
      options.maxRetries,
      options.signal,
    );
  }

  async delete(
    path: string,
    options: RequestOptions,
  ): Promise<HttpClientResponseInterface> {
    const resourceURL = HttpClient.getResourceURL(
      this.baseURL,
      path,
      options.params,
    );

    return await this.fetchRequestWithRetry(
      resourceURL,
      'DELETE',
      null,
      options.headers,
      options.maxRetries,
      options.signal,
    );
  }

  async deleteWithBody<Entity = any>(
    path: string,
    entity: Entity,
    options: RequestOptions,
  ): Promise<HttpClientResponseInterface> {
    const resourceURL = HttpClient.getResourceURL(
      this.baseURL,
      path,
      options.params,
    );

    return await this.fetchRequestWithRetry(
      resourceURL,
      'DELETE',
      HttpClient.getBody(entity),
      {
        ...HttpClient.getContentTypeHeader(entity),
        ...options.headers,
      },
      options.maxRetries,
      options.signal,
    );
  }

  private async fetchRequest(
    url: string,
    method: string,
    body?: any,
    headers?: RequestHeaders,
    signal?: AbortSignal,
    attempt?: AttemptState,
  ): Promise<HttpClientResponseInterface> {
    signal?.throwIfAborted();

    // For methods which expect payloads, we should always pass a body value
    // even when it is empty. Without this, some JS runtimes (eg. Deno) will
    // inject a second Content-Length header.
    const methodHasPayload =
      method === 'POST' || method === 'PUT' || method === 'PATCH';

    const requestBody = body || (methodHasPayload ? '' : undefined);

    const { 'User-Agent': userAgent } = (this.options?.headers ||
      {}) as RequestHeaders;

    // Access timeout from the options with default of 60 seconds
    const timeout = this.options?.timeout ?? DEFAULT_FETCH_TIMEOUT; // Default 60 seconds
    const abortController = new AbortController();
    const timeoutId = setTimeout(() => {
      abortController.abort();
    }, timeout);
    const abortRequest = () => abortController.abort();
    signal?.addEventListener('abort', abortRequest, { once: true });
    const release = () => {
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', abortRequest);
    };
    // Pass the response headers once they are known so a timeout while
    // reading the body still carries the request ID and Retry-After. A
    // request the caller aborted fails with the caller's reason instead.
    const abortError = (responseHeaders?: Headers) =>
      signal?.aborted
        ? signal.reason
        : new HttpClientError({
            message: `Request timeout after ${timeout}ms`,
            response: {
              status: 408,
              headers: responseHeaders ?? new Headers(),
              data: { error: 'Request timeout' },
            },
          });
    // Set once the headers arrive.
    let res: Response | undefined;
    // Set when the response is a redirect, whose body is never read.
    let redirected = false;

    try {
      // Resolved for every attempt, under the attempt's deadline, so a retry
      // never sends a token that expired while the request was backing off.
      // Awaited only when there is something to wait for: with an API key, or
      // with no credentials, the request is sent in the turn it was made.
      const resolving = this.resolveCredentials(
        headers,
        abortController.signal,
      );
      const snapshot =
        resolving && 'then' in resolving ? await resolving : resolving;
      if (attempt) {
        attempt.snapshot = snapshot;
      }

      res = await this._fetchFn(url, {
        method,
        headers: FetchHttpClient.withCredentialHeaders(
          {
            Accept: 'application/json, text/plain, */*',
            'Content-Type': 'application/json',
            ...this.options?.headers,
            ...headers,
            'User-Agent': (userAgent || 'workos-node').toString(),
          },
          snapshot,
        ),
        body: requestBody,
        signal: abortController.signal,
        // The API never redirects. Following one would re-send the body (which
        // can carry client_secret) to the redirect target. 'manual' rather than
        // 'error': Cloudflare workerd rejects 'error'.
        redirect: 'manual',
      });

      // Browsers report a manual redirect as an opaque response with status 0.
      if (
        (res.status >= 300 && res.status < 400) ||
        res.type === 'opaqueredirect'
      ) {
        clearTimeout(timeoutId);
        redirected = true;
        const location = res.headers.get('Location');
        // An opaque redirect hides both the status and the Location.
        const what =
          res.type === 'opaqueredirect'
            ? 'an opaque redirect'
            : `a redirect (${res.status}${location ? ` to ${location}` : ''})`;
        const message = `WorkOS API responded with ${what}. Redirects are not followed; check the apiHostname, port and https options.`;
        throw new HttpClientError({
          message,
          response: {
            status: res.status,
            headers: res.headers,
            data: { message },
          },
        });
      }

      if (!res.ok) {
        const requestID = res.headers.get('X-Request-ID') ?? '';
        // Read the error body under the same deadline, inside the attempt,
        // so a stalled error response is retried like any other timeout.
        const rawBody = await res.text();
        release();

        let responseJson: any;

        try {
          responseJson = JSON.parse(rawBody);
        } catch (error) {
          if (error instanceof SyntaxError) {
            throw new ParseError({
              message: error.message,
              rawBody,
              requestID,
              rawStatus: res.status,
              rawHeaders: res.headers,
            });
          }
          throw error;
        }

        throw new HttpClientError({
          message: res.statusText,
          response: {
            status: res.status,
            headers: res.headers,
            data: responseJson,
          },
        });
      }

      // The deadline also covers a successful body (GH-1679), but the server
      // has already applied this request, so the read happens outside the
      // retry boundary: a stall surfaces from toJSON() as a 408 and is not
      // retried. The body is read regardless of whether anyone awaits it, so
      // an ignored response is drained and its deadline cleared.
      const response = res;
      const rawBody = (async () => {
        try {
          return await response.text();
        } catch (error) {
          // Checked on our own signal rather than the error's type: the
          // AbortError a fetch implementation raises for an aborted body may
          // come from another realm.
          throw abortController.signal.aborted
            ? abortError(response.headers)
            : error;
        } finally {
          release();
        }
      })();
      rawBody.catch(() => undefined);

      return new FetchHttpClientResponse(res, rawBody);
    } catch (error) {
      // Clear timeout if request failed
      release();

      // Handle timeouts and aborts
      if (abortController.signal.aborted) {
        throw abortError(res?.headers);
      }

      throw error;
    } finally {
      // Release the unread redirect body and its connection. Reading it under
      // the deadline would turn a stalled body into a retried 408 that hides
      // the redirect, and `body.cancel()` only exists on web streams, whereas
      // every fetch implementation honors the signal. This runs after the
      // catch above has already checked the signal, so the abort is not
      // reported as a timeout.
      if (redirected) {
        abortController.abort();
      }
    }
  }

  private async fetchRequestWithRetry(
    url: string,
    method: string,
    body?: any,
    headers?: RequestHeaders,
    maxRetries?: number,
    signal?: AbortSignal,
  ): Promise<HttpClientResponseInterface> {
    const maxRetryAttempts = maxRetries ?? this.MAX_RETRY_ATTEMPTS;

    // Attach an idempotency key to retryable POST requests that don't have
    // one so retried calls are not applied more than once by the API.
    // POST-only to match the Kotlin and Go SDKs and the API, which honors
    // `Idempotency-Key` on create (POST) endpoints. Generated once so every
    // attempt shares the same key.
    const requestHeaders = FetchHttpClient.withIdempotencyKey(
      method,
      headers,
      maxRetryAttempts,
    );

    let response: HttpClientResponseInterface;
    let retryAttempts = 1;
    // One 401 recovery per logical request. It is set once and never cleared,
    // however many transport retries follow.
    let recoveryUsed = false;

    const makeRequest = async (): Promise<HttpClientResponseInterface> => {
      let requestError: any = null;
      // Tracked apart from the error: an abort can reject with a null reason.
      let failed = false;
      const attempt: AttemptState = {};

      try {
        response = await this.fetchRequest(
          url,
          method,
          body,
          requestHeaders,
          signal,
          attempt,
        );
      } catch (e) {
        requestError = e;
        failed = true;
      }

      // The API rejected a credential that can be replaced. Invalidate the
      // generation this attempt used (never "the current one") and resend the
      // same request once: no backoff, and it does not count as a retry. The
      // resend resolves again, reusing a newer token or joining the one
      // shared exchange. Whatever comes back is handled as usual below.
      if (
        !recoveryUsed &&
        this.credentials &&
        attempt.snapshot?.recoverable &&
        FetchHttpClient.isUnauthorized(requestError) &&
        FetchHttpClient.isReplayable(body)
      ) {
        recoveryUsed = true;
        this.credentials.invalidate(attempt.snapshot.generation);
        requestError = null;
        failed = false;

        try {
          response = await this.fetchRequest(
            url,
            method,
            body,
            requestHeaders,
            signal,
          );
        } catch (e) {
          requestError = e;
          failed = true;
        }
      }

      if (
        !signal?.aborted &&
        this.shouldRetryRequest(requestError, retryAttempts, maxRetryAttempts)
      ) {
        retryAttempts++;
        await this.sleep(
          retryAttempts,
          FetchHttpClient.getRetryAfterMs(requestError),
        );
        return makeRequest();
      }

      if (failed) {
        throw requestError;
      }

      return response;
    };

    return makeRequest();
  }

  private shouldRetryRequest(
    requestError: any,
    retryAttempt: number,
    maxRetryAttempts: number,
  ): boolean {
    if (retryAttempt > maxRetryAttempts) {
      return false;
    }

    if (requestError != null) {
      if (requestError instanceof TypeError) {
        return true;
      }

      if (
        requestError instanceof HttpClientError &&
        this.RETRY_STATUS_CODES.includes(requestError.response.status)
      ) {
        return true;
      }

      // A retryable status can arrive with a non-JSON body (e.g. an HTML error
      // page from a proxy), which `fetchRequest` surfaces as a `ParseError`.
      // Retry those based on the underlying status.
      if (
        requestError instanceof ParseError &&
        this.RETRY_STATUS_CODES.includes(requestError.rawStatus)
      ) {
        return true;
      }
    }

    return false;
  }

  /**
   * The snapshot that authorizes this attempt, or nothing when the client has
   * no credentials or the request carries its own `Authorization` header. A
   * per-request access token keeps its precedence over the client's
   * credentials, and a 401 on it is not recovered.
   */
  private resolveCredentials(
    headers: RequestHeaders | undefined,
    signal: AbortSignal,
  ): CredentialSnapshot | Promise<CredentialSnapshot> | undefined {
    if (
      !this.credentials ||
      FetchHttpClient.hasHeader(headers, 'Authorization')
    ) {
      return undefined;
    }

    if (this.credentials instanceof StaticKeyCredentials) {
      return this.credentials.resolveNow();
    }

    return this.credentials.resolve({ signal });
  }

  /**
   * Sets the snapshot's headers, replacing any header of the same name
   * whatever its casing.
   */
  private static withCredentialHeaders<T extends Record<string, unknown>>(
    headers: T,
    snapshot: CredentialSnapshot | undefined,
  ): T {
    if (!snapshot) {
      return headers;
    }

    const merged: Record<string, unknown> = headers;

    for (const [name, value] of Object.entries(snapshot.headers)) {
      const target = name.toLowerCase();

      for (const existing of Object.keys(merged)) {
        if (existing.toLowerCase() === target) {
          delete merged[existing];
        }
      }

      merged[name] = value;
    }

    return headers;
  }

  private static isUnauthorized(requestError: unknown): boolean {
    return (
      (requestError instanceof HttpClientError &&
        requestError.response.status === 401) ||
      (requestError instanceof ParseError && requestError.rawStatus === 401)
    );
  }

  /** A stream can be read once, so a request with one cannot be sent again. */
  private static isReplayable(body: unknown): boolean {
    return !(
      typeof ReadableStream !== 'undefined' && body instanceof ReadableStream
    );
  }

  private static withIdempotencyKey(
    method: string,
    headers: RequestHeaders | undefined,
    maxRetryAttempts: number,
  ): RequestHeaders | undefined {
    if (
      method !== 'POST' ||
      maxRetryAttempts <= 0 ||
      FetchHttpClient.hasHeader(headers, 'Idempotency-Key')
    ) {
      return headers;
    }

    return {
      ...headers,
      'Idempotency-Key': HttpClient.generateIdempotencyKey(),
    };
  }

  private static hasHeader(
    headers: RequestHeaders | undefined,
    name: string,
  ): boolean {
    if (!headers) {
      return false;
    }

    const target = name.toLowerCase();
    return Object.keys(headers).some((key) => key.toLowerCase() === target);
  }

  private static getRetryAfterMs(requestError: any): number | null {
    let headers: any;

    if (requestError instanceof HttpClientError) {
      headers = requestError.response?.headers;
    } else if (requestError instanceof ParseError) {
      headers = requestError.rawHeaders;
    } else {
      return null;
    }

    let value: string | null | undefined;

    if (headers && typeof headers.get === 'function') {
      value = headers.get('Retry-After');
    } else if (headers && typeof headers === 'object') {
      value = headers['Retry-After'] ?? headers['retry-after'];
    }

    return HttpClient.parseRetryAfter(value);
  }
}

// tslint:disable-next-line
export class FetchHttpClientResponse
  extends HttpClientResponse
  implements HttpClientResponseInterface
{
  _res: Response;
  private readonly _rawBody: Promise<string>;

  constructor(res: Response, rawBody: Promise<string>) {
    super(
      res.status,
      FetchHttpClientResponse._transformHeadersToObject(res.headers),
    );
    this._res = res;
    this._rawBody = rawBody;
  }

  getRawResponse(): Response {
    return this._res;
  }

  async toJSON(): Promise<any | null> {
    // Awaited before the content-type check so a stalled non-JSON body still
    // surfaces its timeout instead of resolving to null early.
    const rawBody = await this._rawBody;

    const contentType = this._res.headers.get('content-type');
    const isJsonResponse = contentType?.includes('application/json');

    if (!isJsonResponse) {
      return null;
    }

    try {
      return JSON.parse(rawBody);
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new ParseError({
          message: error.message,
          rawBody,
          rawStatus: this._res.status,
          requestID: this._res.headers.get('X-Request-ID') ?? '',
        });
      }
      throw error;
    }
  }

  static _transformHeadersToObject(headers: Headers): ResponseHeaders {
    // Fetch uses a Headers instance so this must be converted to a barebones
    // JS object to meet the HttpClient interface.
    const headersObj: ResponseHeaders = {};
    // A Headers instance has no own enumerable properties, so it must be
    // iterated rather than passed to Object.entries. Plain objects are still
    // accepted for fetch implementations that return them.
    const entries: Iterable<unknown> =
      typeof (headers as { [Symbol.iterator]?: unknown })[Symbol.iterator] ===
      'function'
        ? (headers as unknown as Iterable<unknown>)
        : Object.entries(headers);
    for (const entry of entries) {
      if (!Array.isArray(entry) || entry.length !== 2) {
        throw new Error(
          'Response objects produced by the fetch function given to FetchHttpClient do not have an iterable headers map. Response#headers should be an iterable object.',
        );
      }

      headersObj[entry[0]] = entry[1];
    }

    return headersObj;
  }
}
