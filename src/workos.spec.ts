import fetch from 'jest-fetch-mock';
import {
  fetchOnce,
  fetchHeaders,
  fetchBody,
  fetchMethod,
  fetchSearchParams,
  fetchURL,
} from './common/utils/test-utils';
import {
  ApiKeyRequiredException,
  type AuthenticationErrorData,
  AuthenticationException,
  GenericServerException,
  NotFoundException,
  OauthException,
} from './common/exceptions';
import { ParseError } from './common/exceptions/parse-error';
import { WorkOS } from './index';
import { WorkOS as WorkOSWorker } from './index.worker';
import { RateLimitExceededException } from './common/exceptions/rate-limit-exceeded.exception';
import { FetchHttpClient } from './common/net/fetch-client';
import { SubtleCryptoProvider } from './common/crypto/subtle-crypto-provider';
import userFixture from './user-management/fixtures/user.json';

jest.mock('./common/utils/runtime-info', () => ({
  getRuntimeInfo: () => ({
    name: 'node',
    version: 'v18.20.7',
  }),
}));

describe('WorkOS', () => {
  beforeEach(() => fetch.resetMocks());

  describe('constructor', () => {
    const OLD_ENV = process.env;

    beforeEach(() => {
      jest.resetModules();
      process.env = { ...OLD_ENV };
      delete process.env.NODE_ENV;
    });

    afterEach(() => {
      process.env = OLD_ENV;
    });

    describe('when no API key AND no clientId is provided', () => {
      it('throws an error explaining both instantiation modes', async () => {
        delete process.env.WORKOS_API_KEY;
        delete process.env.WORKOS_CLIENT_ID;
        expect(() => new WorkOS()).toThrow(
          'WorkOS requires either an API key or a clientId',
        );
      });
    });

    describe('when only clientId is provided (public client mode)', () => {
      it('initializes successfully without API key', async () => {
        delete process.env.WORKOS_API_KEY;
        const workos = new WorkOS({ clientId: 'client_123' });
        expect(workos.clientId).toBe('client_123');
        expect(workos.key).toBeUndefined();
      });

      it('initializes with clientId from environment variable', async () => {
        delete process.env.WORKOS_API_KEY;
        process.env.WORKOS_CLIENT_ID = 'client_from_env';
        const workos = new WorkOS();
        expect(workos.clientId).toBe('client_from_env');
      });

      it('does not include Authorization header in HTTP client', async () => {
        delete process.env.WORKOS_API_KEY;
        const workos = new WorkOS({ clientId: 'client_123' });
        // HTTP client should be created without Authorization header
        // We can't easily test this directly, but we verify the workos.key is undefined
        expect(workos.key).toBeUndefined();
      });
    });

    describe('when API key is provided with environment variable', () => {
      it('initializes', async () => {
        process.env.WORKOS_API_KEY = 'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU';
        expect(() => new WorkOS()).not.toThrow();
      });
    });

    describe('when API key is provided with constructor', () => {
      it('initializes', async () => {
        expect(
          () => new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU'),
        ).not.toThrow();
      });
    });

    describe('when API key is provided via options object', () => {
      it('initializes with apiKey in options', async () => {
        delete process.env.WORKOS_API_KEY;
        const workos = new WorkOS({
          apiKey: 'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
        });
        expect(workos.key).toBe('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
      });

      it('allows both apiKey and clientId in options', async () => {
        delete process.env.WORKOS_API_KEY;
        const workos = new WorkOS({
          apiKey: 'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
          clientId: 'client_123',
        });
        expect(workos.key).toBe('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
        expect(workos.clientId).toBe('client_123');
      });
    });

    describe('with https option', () => {
      it('sets baseURL', () => {
        const workos = new WorkOS('foo', { https: false });
        expect(workos.baseURL).toEqual('http://api.workos.com');
      });
    });

    describe('with apiHostname option', () => {
      it('sets baseURL', () => {
        const workos = new WorkOS('foo', { apiHostname: 'localhost' });
        expect(workos.baseURL).toEqual('https://localhost');
      });
    });

    describe('with port option', () => {
      it('sets baseURL', () => {
        const workos = new WorkOS('foo', {
          apiHostname: 'localhost',
          port: 4000,
        });
        expect(workos.baseURL).toEqual('https://localhost:4000');
      });
    });

    describe('with API host environment variables', () => {
      it('sets baseURL from WORKOS_API_HOSTNAME, WORKOS_API_PORT and WORKOS_API_HTTPS', () => {
        process.env.WORKOS_API_HOSTNAME = 'localhost';
        process.env.WORKOS_API_PORT = '4100';
        process.env.WORKOS_API_HTTPS = 'false';
        const workos = new WorkOS('foo');
        expect(workos.baseURL).toEqual('http://localhost:4100');
      });

      it('uses https when WORKOS_API_HTTPS is "true"', () => {
        process.env.WORKOS_API_HOSTNAME = 'localhost';
        process.env.WORKOS_API_HTTPS = 'true';
        const workos = new WorkOS('foo');
        expect(workos.baseURL).toEqual('https://localhost');
      });

      it('prefers constructor options over environment variables', () => {
        process.env.WORKOS_API_HOSTNAME = 'localhost';
        process.env.WORKOS_API_PORT = '4100';
        process.env.WORKOS_API_HTTPS = 'false';
        const workos = new WorkOS('foo', {
          apiHostname: 'api.example.com',
          port: 8443,
          https: true,
        });
        expect(workos.baseURL).toEqual('https://api.example.com:8443');
      });

      it('defaults to https://api.workos.com when unset', () => {
        delete process.env.WORKOS_API_HOSTNAME;
        delete process.env.WORKOS_API_PORT;
        delete process.env.WORKOS_API_HTTPS;
        const workos = new WorkOS('foo');
        expect(workos.baseURL).toEqual('https://api.workos.com');
      });
    });

    describe('when the `config` option is provided', () => {
      it('applies the configuration to the fetch client', async () => {
        fetchOnce('{}', { headers: { 'X-Request-ID': 'a-request-id' } });

        const workos = new WorkOS('sk_test', {
          config: {
            headers: {
              'X-My-Custom-Header': 'Hey there!',
            },
          },
        });

        await workos.post('/somewhere', {});

        expect(fetchHeaders()).toMatchObject({
          'X-My-Custom-Header': 'Hey there!',
        });
      });
    });

    describe('when the `appInfo` option is provided', () => {
      it('sets the canonical user-agent', async () => {
        fetchOnce('{}');

        const workos = new WorkOS('sk_test', {
          appInfo: {
            name: 'fooApp',
            version: '1.0.0',
          },
        });

        await workos.post('/somewhere', {});

        const headers = fetchHeaders() as Record<string, string>;
        expect(headers['User-Agent']).toMatch(
          /^workos-node\/\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/,
        );
      });
    });

    describe('when no `appInfo` option is provided', () => {
      it('sets the canonical user-agent', async () => {
        fetchOnce('{}');

        const workos = new WorkOS('sk_test');

        await workos.post('/somewhere', {});

        const headers = fetchHeaders() as Record<string, string>;
        expect(headers['User-Agent']).toMatch(
          /^workos-node\/\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/,
        );
      });
    });

    describe('when using an environment that supports fetch', () => {
      it('automatically uses the fetch HTTP client', () => {
        const workos = new WorkOS('sk_test');

        // Bracket notation gets past private visibility
        // tslint:disable-next-line
        expect(workos['client']).toBeInstanceOf(FetchHttpClient);
      });
    });
  });

  describe('version', () => {
    it('is a valid semver string', async () => {
      const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

      expect(workos.version).toMatch(/^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/);
    });
  });

  describe('pkce', () => {
    it('is available as a property', () => {
      const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
      expect(workos.pkce).toBeDefined();
    });

    it('is available in PKCE-only mode', () => {
      delete process.env.WORKOS_API_KEY;
      const workos = new WorkOS({ clientId: 'client_123' });
      expect(workos.pkce).toBeDefined();
    });
  });

  describe('requireApiKey', () => {
    it('does not throw when API key is provided', () => {
      const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
      expect(() => workos.requireApiKey('someMethod')).not.toThrow();
    });

    it('throws ApiKeyRequiredException when no API key (public client mode)', () => {
      delete process.env.WORKOS_API_KEY;
      const workos = new WorkOS({ clientId: 'client_123' });
      expect(() => workos.requireApiKey('listOrganizations')).toThrow(
        ApiKeyRequiredException,
      );
    });

    it('includes path in error message', () => {
      delete process.env.WORKOS_API_KEY;
      const workos = new WorkOS({ clientId: 'client_123' });
      expect(() => workos.requireApiKey('/organizations')).toThrow(
        'API key required for "/organizations"',
      );
    });
  });

  describe('post', () => {
    describe('when no API key is provided (public client mode)', () => {
      it('throws ApiKeyRequiredException', async () => {
        delete process.env.WORKOS_API_KEY;
        const workos = new WorkOS({ clientId: 'client_123' });

        await expect(workos.post('/path', {})).rejects.toThrow(
          ApiKeyRequiredException,
        );
      });

      it('allows bypass with skipApiKeyCheck option', async () => {
        delete process.env.WORKOS_API_KEY;
        fetchOnce('{}');
        const workos = new WorkOS({ clientId: 'client_123' });

        await expect(
          workos.post('/path', {}, { skipApiKeyCheck: true }),
        ).resolves.toBeDefined();
      });
    });

    describe('when the api responds with a 404', () => {
      it('throws a NotFoundException', async () => {
        const message = 'Not Found';
        fetchOnce(
          { message },
          { status: 404, headers: { 'X-Request-ID': 'a-request-id' } },
        );

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        await expect(workos.post('/path', {})).rejects.toStrictEqual(
          new NotFoundException({
            message,
            path: '/path',
            requestID: 'a-request-id',
          }),
        );
      });

      it('preserves the error code, status, and message from the underlying response', async () => {
        const message = 'The thing you are looking for is not here.';
        const code = 'thing-not-found';
        fetchOnce(
          { code, message },
          { status: 404, headers: { 'X-Request-ID': 'a-request-id' } },
        );

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        await expect(workos.post('/path', {})).rejects.toMatchObject({
          code,
          message,
          status: 404,
        });
      });

      it('includes the path in the message if there is no message in the response', async () => {
        const code = 'thing-not-found';
        const path = '/path/to/thing/that-aint-there';
        fetchOnce(
          { code },
          { status: 404, headers: { 'X-Request-ID': 'a-request-id' } },
        );

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        await expect(workos.post(path, {})).rejects.toMatchObject({
          code,
          message: `The requested path '${path}' could not be found.`,
          status: 404,
        });
      });
    });

    describe('when the api responds with a 422 and an error but no message', () => {
      it('surfaces the error in the exception message', async () => {
        fetchOnce(
          { error: 'Maximum unique keys reached' },
          { status: 422, headers: { 'X-Request-ID': 'a-request-id' } },
        );

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        await expect(workos.post('/path', {})).rejects.toMatchObject({
          message: 'Error: Maximum unique keys reached',
          requestID: 'a-request-id',
          status: 422,
        });
      });

      it('prefers the message over the error when both are present', async () => {
        fetchOnce(
          { error: 'an-error', message: 'A message' },
          { status: 422, headers: { 'X-Request-ID': 'a-request-id' } },
        );

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        await expect(workos.post('/path', {})).rejects.toMatchObject({
          message: 'A message',
          status: 422,
        });
      });

      it('still formats field errors when present', async () => {
        fetchOnce(
          {
            error: 'an-error',
            errors: [{ field: 'a-field', code: 'a-requirement' }],
          },
          { status: 422, headers: { 'X-Request-ID': 'a-request-id' } },
        );

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        await expect(workos.post('/path', {})).rejects.toMatchObject({
          message: 'The following requirement must be met:\n\ta-requirement\n',
          status: 422,
        });
      });
    });

    describe('when the request times out', () => {
      it('surfaces the timeout rather than a headers TypeError', async () => {
        const neverResolvingFetch = jest.fn(
          (_url: any, init: any) =>
            new Promise((_resolve, reject) => {
              init?.signal?.addEventListener('abort', () => {
                const abortError = new Error('Aborted');
                abortError.name = 'AbortError';
                reject(abortError);
              });
            }) as any,
        );

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
          timeout: 1,
          fetchFn: neverResolvingFetch as any,
        });

        await expect(workos.post('/path', {})).rejects.toMatchObject({
          name: 'OauthException',
          status: 408,
          requestID: '',
          message: 'Error: Request timeout',
        });
      }, 20000);
    });

    describe('when the api responds with a redirect', () => {
      it('throws a GenericServerException that names the redirect', async () => {
        const fetchFn = jest.fn(
          async () =>
            new Response(null, {
              status: 301,
              headers: { Location: 'https://api.workos.com/path' },
            }),
        );
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
          fetchFn,
        });

        await expect(workos.post('/path', {})).rejects.toMatchObject({
          name: 'GenericServerException',
          status: 301,
          message: expect.stringContaining(
            'redirect (301 to https://api.workos.com/path)',
          ),
        });
        expect(fetchFn).toHaveBeenCalledTimes(1);
      });

      it('throws a GenericServerException for an opaque redirect from a browser fetch', async () => {
        // Browsers hide the status and Location of a manual redirect behind
        // an opaque response. The Response constructor rejects status 0, so
        // this is a bare fake.
        const fetchFn = jest.fn(
          async () =>
            ({
              type: 'opaqueredirect',
              status: 0,
              ok: false,
              headers: new Headers(),
              body: null,
            }) as unknown as Response,
        );
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
          fetchFn,
        });

        await expect(workos.post('/path', {})).rejects.toMatchObject({
          name: 'GenericServerException',
          status: 0,
          message: expect.stringContaining('an opaque redirect'),
        });
        expect(fetchFn).toHaveBeenCalledTimes(1);
      });
    });

    describe('when the api responds with a 500 and no error/error_description', () => {
      it('throws an GenericServerException', async () => {
        fetchOnce(
          {},
          {
            status: 500,
            headers: { 'X-Request-ID': 'a-request-id' },
          },
        );

        const workos = new WorkOS({
          apiKey: 'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
          maxRetries: 0,
        });

        await expect(workos.post('/path', {})).rejects.toStrictEqual(
          new GenericServerException(500, undefined, {}, 'a-request-id'),
        );
      });
    });

    describe('when the api responds with a 400 and an error/error_description', () => {
      it('throws an OauthException', async () => {
        fetchOnce(
          { error: 'error', error_description: 'error description' },
          {
            status: 400,
            headers: { 'X-Request-ID': 'a-request-id' },
          },
        );

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        await expect(workos.post('/path', {})).rejects.toStrictEqual(
          new OauthException(
            400,
            'a-request-id',
            'error',
            'error description',
            { error: 'error', error_description: 'error description' },
          ),
        );
      });

      it('throws an AuthenticationException for known authentication errors', async () => {
        const rawData = {
          error: 'sso_required',
          error_description:
            'User must authenticate using one of the matching connections.',
          email: 'user@example.com',
          connection_ids: ['conn_123'],
        };

        fetchOnce(rawData, {
          status: 400,
          headers: { 'X-Request-ID': 'a-request-id' },
        });

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
        const request = workos.post('/path', {});

        await expect(request).rejects.toBeInstanceOf(AuthenticationException);
        await expect(request).rejects.toMatchObject({
          code: 'sso_required',
          message:
            'User must authenticate using one of the matching connections.',
          name: 'AuthenticationException',
          rawData,
          status: 400,
        });
      });

      it('throws an AuthenticationException for compromised_password_remediation_required', async () => {
        const rawData = {
          code: 'compromised_password_remediation_required',
          message: 'The user must set a new password to finish authenticating.',
          pending_authentication_token: 'pat_123',
          user: { ...userFixture, object: 'user' },
          can_set_password_inline: false,
        } satisfies AuthenticationErrorData;

        fetchOnce(rawData, {
          status: 403,
          headers: { 'X-Request-ID': 'a-request-id' },
        });

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
        const request = workos.post('/path', {});

        await expect(request).rejects.toBeInstanceOf(AuthenticationException);
        await expect(request).rejects.toMatchObject({
          code: 'compromised_password_remediation_required',
          message: rawData.message,
          pendingAuthenticationToken: rawData.pending_authentication_token,
          rawData,
          status: 403,
        });
      });

      it('throws an AuthenticationException for radar_email_challenge with radarChallengeId', async () => {
        const rawData = {
          code: 'radar_email_challenge',
          pending_authentication_token: 'pat_123',
          radar_challenge_id: 'radar_challenge_01ABC',
          user: { id: 'user_01ABC', email: 'test@example.com' },
        };

        fetchOnce(rawData, {
          status: 403,
          headers: { 'X-Request-ID': 'a-request-id' },
        });

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
        const request = workos.post('/path', {});

        await expect(request).rejects.toBeInstanceOf(AuthenticationException);
        await expect(request).rejects.toMatchObject({
          code: 'radar_email_challenge',
          name: 'AuthenticationException',
          pendingAuthenticationToken: 'pat_123',
          radarChallengeId: 'radar_challenge_01ABC',
          status: 403,
        });
      });

      it('throws an AuthenticationException for radar_sms_challenge', async () => {
        const rawData = {
          code: 'radar_sms_challenge',
          pending_authentication_token: 'pat_456',
          user: { id: 'user_01ABC', email: 'test@example.com' },
        };

        fetchOnce(rawData, {
          status: 403,
          headers: { 'X-Request-ID': 'a-request-id' },
        });

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
        const request = workos.post('/path', {});

        await expect(request).rejects.toBeInstanceOf(AuthenticationException);
        await expect(request).rejects.toMatchObject({
          code: 'radar_sms_challenge',
          name: 'AuthenticationException',
          pendingAuthenticationToken: 'pat_456',
          status: 403,
        });
      });
    });

    describe('when the api responses with a 429', () => {
      it('throws a RateLimitExceededException', async () => {
        fetchOnce(
          {
            message: 'Too many requests',
          },
          {
            status: 429,
            headers: { 'X-Request-ID': 'a-request-id', 'Retry-After': '10' },
          },
        );

        const workos = new WorkOS({
          apiKey: 'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
          maxRetries: 0,
        });

        await expect(workos.get('/path')).rejects.toStrictEqual(
          new RateLimitExceededException(
            'Too many requests',
            'a-request-id',
            10,
          ),
        );
      });
    });

    describe('when the entity is null', () => {
      it('sends an empty string body', async () => {
        fetchOnce();

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
        await workos.post('/somewhere', null);

        expect(fetchBody({ raw: true })).toBe('');
      });
    });

    describe('when the api responds with invalid JSON', () => {
      it('throws a ParseError', async () => {
        const mockResponse = {
          ok: true,
          status: 200,
          headers: new Headers({
            'X-Request-ID': 'a-request-id',
            'content-type': 'application/json',
          }),
          text: () => Promise.resolve('invalid json{'),
          json: () => Promise.reject(new SyntaxError('Invalid JSON')),
        };

        fetch.mockResolvedValueOnce(mockResponse as any);

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const error = await workos.post('/path', {}).catch((e) => e);

        expect(error).toBeInstanceOf(ParseError);
        expect(error.rawBody).toBe('invalid json{');
        expect(error.requestID).toBe('a-request-id');
      });
    });
  });

  describe('get', () => {
    describe('when no API key is provided (public client mode)', () => {
      it('throws ApiKeyRequiredException', async () => {
        delete process.env.WORKOS_API_KEY;
        const workos = new WorkOS({ clientId: 'client_123' });

        await expect(workos.get('/path')).rejects.toThrow(
          ApiKeyRequiredException,
        );
      });
    });

    describe('when the api responds with invalid JSON', () => {
      it('throws a ParseError', async () => {
        const mockResponse = {
          ok: true,
          status: 200,
          headers: new Headers({
            'X-Request-ID': 'a-request-id',
            'content-type': 'application/json',
          }),
          text: () => Promise.resolve('malformed json}'),
          json: () => Promise.reject(new SyntaxError('Invalid JSON')),
        };

        fetch.mockResolvedValueOnce(mockResponse as any);

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const error = await workos.get('/path').catch((e) => e);

        expect(error).toBeInstanceOf(ParseError);
        expect(error.rawBody).toBe('malformed json}');
        expect(error.requestID).toBe('a-request-id');
      });
    });

    describe('when the signal aborts', () => {
      it('aborts the request and rejects with the signal reason', async () => {
        const pendingFetch = jest.fn(
          (_url: any, init: any) =>
            new Promise((_resolve, reject) => {
              init?.signal?.addEventListener('abort', () => {
                const abortError = new Error('Aborted');
                abortError.name = 'AbortError';
                reject(abortError);
              });
            }) as any,
        );
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
          fetchFn: pendingFetch as any,
        });
        const controller = new AbortController();
        const reason = new Error('Stop');

        const request = workos.get('/path', { signal: controller.signal });
        controller.abort(reason);

        await expect(request).rejects.toBe(reason);
        expect(pendingFetch.mock.calls[0][1].signal.aborted).toBe(true);
      });

      it('rejects with a null signal reason', async () => {
        const pendingFetch = jest.fn(
          (_url: any, init: any) =>
            new Promise((_resolve, reject) => {
              init?.signal?.addEventListener('abort', () => {
                const abortError = new Error('Aborted');
                abortError.name = 'AbortError';
                reject(abortError);
              });
            }) as any,
        );
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
          fetchFn: pendingFetch as any,
        });
        const controller = new AbortController();

        const request = workos.get('/path', { signal: controller.signal });
        controller.abort(null);

        await expect(request).rejects.toBeNull();
      });
    });
  });

  describe('put', () => {
    describe('when the api responds with invalid JSON', () => {
      it('throws a ParseError', async () => {
        const mockResponse = {
          ok: true,
          status: 200,
          headers: new Headers({
            'X-Request-ID': 'a-request-id',
            'content-type': 'application/json',
          }),
          text: () => Promise.resolve('broken json['),
          json: () => Promise.reject(new SyntaxError('Invalid JSON')),
        };

        fetch.mockResolvedValueOnce(mockResponse as any);

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const error = await workos.put('/path', {}).catch((e) => e);

        expect(error).toBeInstanceOf(ParseError);
        expect(error.rawBody).toBe('broken json[');
        expect(error.requestID).toBe('a-request-id');
      });
    });
  });

  describe('deleteWithResponse', () => {
    it('sends a DELETE request with the query and returns the parsed body', async () => {
      const body = {
        success: true,
        scheduled_deletion: '2024-06-22T10:30:00.000Z',
      };
      fetchOnce(body);
      const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

      const { data } = await workos.deleteWithResponse('/path', {
        version_check: 'v1',
        skipped: undefined,
      });

      expect(data).toEqual(body);
      expect(fetchMethod()).toBe('DELETE');
      expect(new URL(String(fetchURL())).pathname).toBe('/path');
      expect(fetchSearchParams()).toEqual({ version_check: 'v1' });
    });

    it('returns null data when the response has no JSON body', async () => {
      fetch.once('', { status: 204 });
      const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

      await expect(workos.deleteWithResponse('/path')).resolves.toEqual({
        data: null,
      });
    });

    describe('when no API key is provided (public client mode)', () => {
      it('throws ApiKeyRequiredException', async () => {
        delete process.env.WORKOS_API_KEY;
        const workos = new WorkOS({ clientId: 'client_123' });

        await expect(workos.deleteWithResponse('/path')).rejects.toThrow(
          ApiKeyRequiredException,
        );
      });
    });

    describe('when the api responds with a 404', () => {
      it('throws the NotFoundException that delete() throws', async () => {
        const message = 'Not Found';
        const response = [
          { message },
          { status: 404, headers: { 'X-Request-ID': 'a-request-id' } },
        ] as const;
        fetchOnce(...response);
        fetchOnce(...response);
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const fromDelete = await workos.delete('/path').catch((e) => e);
        const fromDeleteWithResponse = await workos
          .deleteWithResponse('/path')
          .catch((e) => e);

        expect(fromDeleteWithResponse).toStrictEqual(
          new NotFoundException({
            message,
            path: '/path',
            requestID: 'a-request-id',
          }),
        );
        expect(fromDeleteWithResponse).toStrictEqual(fromDelete);
      });
    });

    describe('when the api responds with invalid JSON', () => {
      it('throws a ParseError', async () => {
        const mockResponse = {
          ok: true,
          status: 200,
          headers: new Headers({
            'X-Request-ID': 'a-request-id',
            'content-type': 'application/json',
          }),
          text: () => Promise.resolve('broken json{'),
          json: () => Promise.reject(new SyntaxError('Invalid JSON')),
        };

        fetch.mockResolvedValueOnce(mockResponse as any);

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const error = await workos.deleteWithResponse('/path').catch((e) => e);

        expect(error).toBeInstanceOf(ParseError);
        expect(error.rawBody).toBe('broken json{');
        expect(error.requestID).toBe('a-request-id');
      });
    });

    describe('when the response body stalls', () => {
      it('surfaces the timeout, because it reads the body and delete() does not', async () => {
        const fetchFn = jest.fn(async (_url: any, init: any) => {
          const signal = init.signal as AbortSignal;
          return {
            ok: true,
            status: 200,
            headers: new Headers({
              'X-Request-ID': 'req_body',
              'content-type': 'application/json',
            }),
            text: () =>
              new Promise<string>((_resolve, reject) => {
                signal.addEventListener('abort', () => {
                  const error = new Error('Aborted');
                  error.name = 'AbortError';
                  reject(error);
                });
              }),
          };
        });
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
          timeout: 20,
          fetchFn: fetchFn as any,
        });

        await expect(workos.deleteWithResponse('/path')).rejects.toMatchObject({
          name: 'OauthException',
          status: 408,
          requestID: 'req_body',
          message: 'Error: Request timeout',
        });
        expect(fetchFn).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('when using a real Response with invalid JSON (GH-1621)', () => {
    it('throws ParseError instead of body-already-read TypeError', async () => {
      const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
        fetchFn: async () =>
          new Response('{ invalid json', {
            status: 200,
            headers: {
              'content-type': 'application/json',
              'x-request-id': 'req_test',
            },
          }),
      });

      const error = await workos.get('/path').catch((e) => e);

      expect(error).toBeInstanceOf(ParseError);
      expect(error.rawBody).toBe('{ invalid json');
      expect(error.requestID).toBe('req_test');
      expect(error.rawStatus).toBe(200);
    });
  });

  describe('when the request times out while the response body is streaming (GH-1679)', () => {
    const abortError = () => {
      const error = new Error('Aborted');
      error.name = 'AbortError';
      return error;
    };

    /**
     * Resolves headers immediately; the body read stalls until the abort
     * signal fires, as real Fetch implementations behave.
     */
    function stalledBodyFetch({ text }: { text?: () => Promise<string> } = {}) {
      const signals: AbortSignal[] = [];
      const fetchFn = jest.fn(async (_url: any, init: any) => {
        const signal = init.signal as AbortSignal;
        signals.push(signal);
        return {
          ok: true,
          status: 200,
          headers: new Headers({
            'X-Request-ID': 'req_body',
            'content-type': 'application/json',
          }),
          text:
            text ??
            (() =>
              new Promise<string>((_resolve, reject) => {
                signal.addEventListener('abort', () => reject(abortError()));
              })),
        };
      });
      return { fetchFn, signals };
    }

    it.each([
      ['get', (workos: WorkOS) => workos.get('/path')],
      ['post', (workos: WorkOS) => workos.post('/path', {})],
      ['put', (workos: WorkOS) => workos.put('/path', {})],
      ['patch', (workos: WorkOS) => workos.patch('/path', {})],
    ])(
      '%s surfaces the same 408 OauthException as a timeout before the headers, without retrying',
      async (_name, call) => {
        const { fetchFn, signals } = stalledBodyFetch();
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
          timeout: 20,
          fetchFn: fetchFn as any,
        });

        await expect(call(workos)).rejects.toMatchObject({
          name: 'OauthException',
          status: 408,
          requestID: 'req_body',
          message: 'Error: Request timeout',
        });
        expect(signals[0].aborted).toBe(true);
        expect(fetchFn).toHaveBeenCalledTimes(1);
      },
    );

    it('propagates a body read failure that is not a timeout unchanged', async () => {
      const transportError = new TypeError('terminated');
      const { fetchFn } = stalledBodyFetch({
        text: () => Promise.reject(transportError),
      });
      const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
        timeout: 20,
        fetchFn: fetchFn as any,
      });

      await expect(workos.post('/path', {})).rejects.toBe(transportError);
      expect(fetchFn).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['delete', (workos: WorkOS) => workos.delete('/path')],
      [
        'deleteWithBody',
        (workos: WorkOS) => workos.deleteWithBody('/path', { id: 'x' }),
      ],
    ])(
      '%s resolves once the response arrives, without requiring a body, and leaves a stalled body bounded by the deadline',
      async (_name, call) => {
        const { fetchFn, signals } = stalledBodyFetch();
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
          timeout: 20,
          fetchFn: fetchFn as any,
        });

        await expect(call(workos)).resolves.toBeUndefined();
        expect(signals[0].aborted).toBe(false);

        await new Promise((resolve) => setTimeout(resolve, 60));
        expect(signals[0].aborted).toBe(true);
      },
    );
  });

  describe('when in a worker environment', () => {
    it('uses the worker client', () => {
      const workos = new WorkOSWorker('sk_test_key');

      // tslint:disable-next-line
      expect(workos['client']).toBeInstanceOf(FetchHttpClient);

      expect(
        // tslint:disable-next-line
        workos.webhooks['signatureProvider']['cryptoProvider'],
      ).toBeInstanceOf(SubtleCryptoProvider);

      expect(
        // tslint:disable-next-line
        workos.actions['signatureProvider']['cryptoProvider'],
      ).toBeInstanceOf(SubtleCryptoProvider);
    });

    it('uses the provided fetchFn', async () => {
      const fetchFn = jest.fn(
        async () =>
          new Response('{}', {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
      );
      const workos = new WorkOSWorker('sk_test_key', { fetchFn });

      await workos.get('/path');

      expect(fetchFn).toHaveBeenCalledTimes(1);
    });

    it('honors the timeout option', async () => {
      const neverResolvingFetch = jest.fn(
        (_url: any, init: any) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              const abortError = new Error('Aborted');
              abortError.name = 'AbortError';
              reject(abortError);
            });
          }) as any,
      );
      const workos = new WorkOSWorker('sk_test_key', {
        timeout: 1,
        maxRetries: 0,
        fetchFn: neverResolvingFetch as any,
      });

      await expect(workos.post('/path', {})).rejects.toMatchObject({
        status: 408,
      });
    });

    it('uses console.warn to emit warnings', () => {
      const workos = new WorkOSWorker('sk_test_key');
      const warnSpy = jest.spyOn(console, 'warn');

      workos.emitWarning('foo');

      expect(warnSpy).toHaveBeenCalledWith('WorkOS: foo');
    });
  });

  describe('when in a node environment', () => {
    it('uses process.emitWarning to emit warnings', () => {
      const workos = new WorkOS('sk_test_key');
      const warnSpy = jest.spyOn(process, 'emitWarning');

      workos.emitWarning('foo');

      expect(warnSpy).toHaveBeenCalledWith('foo', 'WorkOS');
    });
  });
});
