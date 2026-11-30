import { WorkOS } from '../workos';
import { CookieSession } from './session';
import * as jose from 'jose';
import { sealData, unsealData } from '../common/crypto/seal';
import {
  deserializeSessionCookieData,
  SealedSessionCookieData,
} from './serializers/session-cookie-data.serializer';
import userFixture from './fixtures/user.json';
import fetch from 'jest-fetch-mock';
import { fetchOnce } from '../common/utils/test-utils';
import {
  GenericServerException,
  OauthException,
  RateLimitExceededException,
} from '../common/exceptions';

jest.mock('jose', () => ({
  ...jest.requireActual('jose'),
  jwtVerify: jest.fn(),
}));

const verifiedUserAccessToken = {
  payload: {
    iss: 'https://api.workos.com/user_management/client_123',
    sub: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
    sid: 'session_123',
    exp: 1735684500,
    iat: 1735683600,
    auth_time: 1735683600,
  },
} as unknown as jose.JWTVerifyResult & jose.ResolvedKey;

function verifiedAccessToken(accessToken: string) {
  return {
    ...verifiedUserAccessToken,
    payload: {
      ...verifiedUserAccessToken.payload,
      ...jose.decodeJwt(accessToken),
    },
  };
}

describe('Session', () => {
  let workos: WorkOS;

  beforeAll(() => {
    workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
      clientId: 'client_123',
    });
  });

  beforeEach(() => fetch.resetMocks());

  describe('constructor', () => {
    it('throws an error if cookiePassword is not provided', () => {
      expect(() => {
        workos.userManagement.loadSealedSession({
          sessionData: 'sessionData',
          cookiePassword: '',
        });
      }).toThrow('cookiePassword is required');
    });

    it('creates a new Session instance', () => {
      const session = workos.userManagement.loadSealedSession({
        sessionData: 'sessionData',
        cookiePassword: 'cookiePassword',
      });

      expect(session).toBeInstanceOf(CookieSession);
    });
  });

  describe('authenticate', () => {
    it('returns a failed response if no sessionData is provided', async () => {
      const session = workos.userManagement.loadSealedSession({
        sessionData: '',
        cookiePassword: 'cookiePassword',
      });
      const response = await session.authenticate();

      expect(response).toEqual({
        authenticated: false,
        reason: 'no_session_cookie_provided',
      });
    });

    it('returns a failed response if no accessToken is found in the sessionData', async () => {
      const session = workos.userManagement.loadSealedSession({
        sessionData: 'sessionData',
        cookiePassword: 'cookiePassword',
      });

      const response = await session.authenticate();

      expect(response).toEqual({
        authenticated: false,
        reason: 'invalid_session_cookie',
      });
    });

    it('returns a failed response if the accessToken is not a valid JWT', async () => {
      jest.mocked(jose.jwtVerify).mockImplementation(() => {
        // Simulate a jose JWT validation error with the expected code property
        const error = new Error('Invalid JWT');
        (error as Error & { code: string }).code = 'ERR_JWT_INVALID';
        throw error;
      });

      const cookiePassword = 'alongcookiesecretmadefortestingsessions';

      const sessionData = await sealData(
        {
          accessToken:
            'ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9',
          refreshToken: 'def456',
          user: {
            object: 'user',
            id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
            email: 'test@example.com',
            createdAt: '2023-07-18T02:07:19.911Z',
            updatedAt: '2023-07-18T02:07:19.911Z',
          },
        },
        { password: cookiePassword },
      );

      const session = workos.userManagement.loadSealedSession({
        sessionData,
        cookiePassword,
      });
      const response = await session.authenticate();

      expect(response).toEqual({
        authenticated: false,
        reason: 'invalid_jwt',
      });
    });

    it.each([
      [
        'an agent access token',
        { sub: 'agent_01H5JQDV7R7ATEYZDEG0W5PRYS', sub_profile: 'ai_agent' },
      ],
      ['a widget session token', { sub_type: 'authkit' }],
    ])(
      'returns a failed response if the accessToken is %s',
      async (_family, familyClaims) => {
        jest.mocked(jose.jwtVerify).mockResolvedValue({
          ...verifiedUserAccessToken,
          payload: { ...verifiedUserAccessToken.payload, ...familyClaims },
        });

        const cookiePassword = 'alongcookiesecretmadefortestingsessions';
        const sessionData = await sealData(
          {
            accessToken: 'abc123',
            refreshToken: 'def456',
            user: {
              object: 'user',
              id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
              email: 'test@example.com',
            },
          },
          { password: cookiePassword },
        );

        const session = workos.userManagement.loadSealedSession({
          sessionData,
          cookiePassword,
        });

        await expect(session.authenticate()).resolves.toEqual({
          authenticated: false,
          reason: 'invalid_jwt',
        });
      },
    );

    it('returns a successful response if the sessionData is valid', async () => {
      const cookiePassword = 'alongcookiesecretmadefortestingsessions';

      const accessToken =
        'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJhdXRoZW50aWNhdGVkIjp0cnVlLCJpbXBlcnNvbmF0b3IiOnsiZW1haWwiOiJhZG1pbkBleGFtcGxlLmNvbSIsInJlYXNvbiI6InRlc3QifSwic2lkIjoic2Vzc2lvbl8xMjMiLCJvcmdfaWQiOiJvcmdfMTIzIiwicm9sZSI6Im1lbWJlciIsInJvbGVzIjpbIm1lbWJlciIsImFkbWluIl0sInBlcm1pc3Npb25zIjpbInBvc3RzOmNyZWF0ZSIsInBvc3RzOmRlbGV0ZSJdLCJlbnRpdGxlbWVudHMiOlsiYXVkaXQtbG9ncyJdLCJmZWF0dXJlX2ZsYWdzIjpbImRhcmstbW9kZSIsImJldGEtZmVhdHVyZXMiXSwidXNlciI6eyJvYmplY3QiOiJ1c2VyIiwiaWQiOiJ1c2VyXzAxSDVKUURWN1I3QVRFWVpERUcwVzVQUllTIiwiZW1haWwiOiJ0ZXN0QGV4YW1wbGUuY29tIn19.TNUzJYn6lzLWFFsiWiKEgIshyUs-bKJQf1VxwNr1cGI';

      jest
        .mocked(jose.jwtVerify)
        .mockResolvedValue(verifiedAccessToken(accessToken));

      const sessionData = await sealData(
        {
          accessToken,
          refreshToken: 'def456',
          impersonator: {
            email: 'admin@example.com',
            reason: 'test',
          },
          user: {
            object: 'user',
            id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
            email: 'test@example.com',
            createdAt: '2023-07-18T02:07:19.911Z',
            updatedAt: '2023-07-18T02:07:19.911Z',
          },
        },
        { password: cookiePassword },
      );

      const session = workos.userManagement.loadSealedSession({
        sessionData,
        cookiePassword,
      });

      await expect(session.authenticate()).resolves.toEqual({
        authenticated: true,
        impersonator: {
          email: 'admin@example.com',
          reason: 'test',
        },
        sessionId: 'session_123',
        organizationId: 'org_123',
        role: 'member',
        roles: ['member', 'admin'],
        permissions: ['posts:create', 'posts:delete'],
        entitlements: ['audit-logs'],
        featureFlags: ['dark-mode', 'beta-features'],
        user: {
          object: 'user',
          id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
          email: 'test@example.com',
          createdAt: new Date('2023-07-18T02:07:19.911Z'),
          updatedAt: new Date('2023-07-18T02:07:19.911Z'),
          lastSignInAt: null,
        },
        accessToken,
      });
    });

    describe('issuer validation', () => {
      const cookiePassword = 'alongcookiesecretmadefortestingsessions';
      const accessToken =
        'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJhdXRoZW50aWNhdGVkIjp0cnVlLCJpbXBlcnNvbmF0b3IiOnsiZW1haWwiOiJhZG1pbkBleGFtcGxlLmNvbSIsInJlYXNvbiI6InRlc3QifSwic2lkIjoic2Vzc2lvbl8xMjMiLCJvcmdfaWQiOiJvcmdfMTIzIiwicm9sZSI6Im1lbWJlciIsInJvbGVzIjpbIm1lbWJlciIsImFkbWluIl0sInBlcm1pc3Npb25zIjpbInBvc3RzOmNyZWF0ZSIsInBvc3RzOmRlbGV0ZSJdLCJlbnRpdGxlbWVudHMiOlsiYXVkaXQtbG9ncyJdLCJmZWF0dXJlX2ZsYWdzIjpbImRhcmstbW9kZSIsImJldGEtZmVhdHVyZXMiXSwidXNlciI6eyJvYmplY3QiOiJ1c2VyIiwiaWQiOiJ1c2VyXzAxSDVKUURWN1I3QVRFWVpERUcwVzVQUllTIiwiZW1haWwiOiJ0ZXN0QGV4YW1wbGUuY29tIn19.TNUzJYn6lzLWFFsiWiKEgIshyUs-bKJQf1VxwNr1cGI';

      let sessionData: string;

      beforeAll(async () => {
        sessionData = await sealData(
          {
            accessToken,
            refreshToken: 'def456',
            user: {
              object: 'user',
              id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
              email: 'test@example.com',
            },
          },
          { password: cookiePassword },
        );
      });

      beforeEach(() => {
        jest
          .mocked(jose.jwtVerify)
          .mockReset()
          .mockResolvedValue(verifiedUserAccessToken);
      });

      it('does not validate the issuer claim by default', async () => {
        const session = workos.userManagement.loadSealedSession({
          sessionData,
          cookiePassword,
        });

        await session.authenticate();

        expect(jose.jwtVerify).toHaveBeenCalledTimes(1);
        expect(jose.jwtVerify).toHaveBeenCalledWith(
          accessToken,
          expect.any(Function),
          {
            algorithms: [
              'RS256',
              'ES256',
              'ES384',
              'ES512',
              'EdDSA',
              'Ed25519',
              'ML-DSA-44',
              'ML-DSA-65',
              'ML-DSA-87',
            ],
          },
        );
      });

      it('validates the issuer claim when issuer is configured', async () => {
        const workosWithIssuer = new WorkOS(
          'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
          {
            clientId: 'client_123',
            issuer: 'https://auth.example.com',
          },
        );
        const session = workosWithIssuer.userManagement.loadSealedSession({
          sessionData,
          cookiePassword,
        });

        await session.authenticate();

        expect(jose.jwtVerify).toHaveBeenCalledTimes(1);
        expect(jose.jwtVerify).toHaveBeenCalledWith(
          accessToken,
          expect.any(Function),
          {
            algorithms: [
              'RS256',
              'ES256',
              'ES384',
              'ES512',
              'EdDSA',
              'Ed25519',
              'ML-DSA-44',
              'ML-DSA-65',
              'ML-DSA-87',
            ],
            issuer: 'https://auth.example.com',
          },
        );
      });

      it('validates the issuer claim when a list of issuers is configured', async () => {
        const workosWithIssuer = new WorkOS(
          'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
          {
            clientId: 'client_123',
            issuer: ['https://auth.example.com', 'https://api.workos.com'],
          },
        );
        const session = workosWithIssuer.userManagement.loadSealedSession({
          sessionData,
          cookiePassword,
        });

        await session.authenticate();

        expect(jose.jwtVerify).toHaveBeenCalledTimes(1);
        expect(jose.jwtVerify).toHaveBeenCalledWith(
          accessToken,
          expect.any(Function),
          {
            algorithms: [
              'RS256',
              'ES256',
              'ES384',
              'ES512',
              'EdDSA',
              'Ed25519',
              'ML-DSA-44',
              'ML-DSA-65',
              'ML-DSA-87',
            ],
            issuer: ['https://auth.example.com', 'https://api.workos.com'],
          },
        );
      });

      it('returns invalid_jwt when the issuer claim does not match', async () => {
        const error = new Error('unexpected "iss" claim value');
        (error as Error & { code: string }).code =
          'ERR_JWT_CLAIM_VALIDATION_FAILED';
        jest.mocked(jose.jwtVerify).mockRejectedValue(error);

        const workosWithIssuer = new WorkOS(
          'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
          {
            clientId: 'client_123',
            issuer: 'https://auth.example.com',
          },
        );
        const session = workosWithIssuer.userManagement.loadSealedSession({
          sessionData,
          cookiePassword,
        });

        await expect(session.authenticate()).resolves.toEqual({
          authenticated: false,
          reason: 'invalid_jwt',
        });
      });
    });
  });

  describe('refresh', () => {
    it('returns a failed response if invalid session data is provided', async () => {
      fetchOnce({ user: userFixture });

      const session = workos.userManagement.loadSealedSession({
        sessionData: '',
        cookiePassword: 'cookiePassword',
      });

      const response = await session.refresh();

      expect(response).toEqual({
        authenticated: false,
        reason: 'invalid_session_cookie',
        retryable: false,
      });
    });

    describe('when the refresh fails', () => {
      const accessToken =
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
      const cookiePassword = 'alongcookiesecretmadefortestingsessions';

      async function loadSession() {
        const workosNoRetries = new WorkOS(
          'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
          {
            clientId: 'client_123',
            maxRetries: 0,
          },
        );

        const sessionData = await sealData(
          {
            accessToken,
            refreshToken: 'def456',
            user: {
              object: 'user',
              id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
              email: 'test01@example.com',
            },
          },
          { password: cookiePassword },
        );

        return workosNoRetries.userManagement.loadSealedSession({
          sessionData,
          cookiePassword,
        });
      }

      it('returns a terminal, non-retryable result for invalid_grant', async () => {
        fetchOnce(
          {
            error: 'invalid_grant',
            error_description: 'Invalid refresh token.',
          },
          { status: 400 },
        );

        const session = await loadSession();
        const response = await session.refresh();

        expect(response).toEqual({
          authenticated: false,
          reason: 'invalid_grant',
          retryable: false,
        });
      });

      it('returns a terminal, non-retryable result for sso_required', async () => {
        fetchOnce(
          {
            error: 'sso_required',
            error_description: 'User must authenticate via SSO.',
          },
          { status: 403 },
        );

        const session = await loadSession();
        const response = await session.refresh();

        expect(response).toEqual({
          authenticated: false,
          reason: 'sso_required',
          retryable: false,
        });
      });

      it('returns a terminal, non-retryable result for mfa_enrollment', async () => {
        fetchOnce(
          {
            code: 'mfa_enrollment',
            message: 'User must enroll in MFA.',
          },
          { status: 403 },
        );

        const session = await loadSession();
        const response = await session.refresh();

        expect(response).toEqual({
          authenticated: false,
          reason: 'mfa_enrollment',
          retryable: false,
        });
      });

      it('returns a retryable result with retryAfter for a 429', async () => {
        fetchOnce(
          {
            error: 'too_many_requests',
            error_description: 'Could not process refresh token. Please retry.',
          },
          { status: 429, headers: { 'Retry-After': '1' } },
        );

        const session = await loadSession();
        const response = await session.refresh();

        expect(response).toEqual({
          authenticated: false,
          reason: 'rate_limit_exceeded',
          retryable: true,
          retryAfter: 1,
          error: expect.any(RateLimitExceededException),
        });
      });

      it('returns a retryable timeout result for a 408', async () => {
        fetchOnce({ error: 'Request timeout' }, { status: 408 });

        const session = await loadSession();
        const response = await session.refresh();

        expect(response).toEqual({
          authenticated: false,
          reason: 'timeout',
          retryable: true,
          error: expect.any(OauthException),
        });
      });

      it('returns a retryable server_error result for a 5xx', async () => {
        fetchOnce({ message: 'Service unavailable' }, { status: 503 });

        const session = await loadSession();
        const response = await session.refresh();

        expect(response).toEqual({
          authenticated: false,
          reason: 'server_error',
          retryable: true,
          error: expect.any(GenericServerException),
        });
      });

      it('returns a retryable network_error result for a network failure', async () => {
        fetch.mockRejectOnce(new TypeError('Network request failed'));

        const session = await loadSession();
        const response = await session.refresh();

        expect(response).toEqual({
          authenticated: false,
          reason: 'network_error',
          retryable: true,
          error: expect.any(Error),
        });
      });
    });

    describe('when the session data is valid', () => {
      it('returns a successful response with a sealed and unsealed session', async () => {
        const accessToken =
          'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyLCJzaWQiOiJzZXNzaW9uXzEyMyIsIm9yZ19pZCI6Im9yZ18xMjMiLCJyb2xlIjoibWVtYmVyIiwicm9sZXMiOlsibWVtYmVyIiwiYWRtaW4iXSwicGVybWlzc2lvbnMiOlsicG9zdHM6Y3JlYXRlIiwicG9zdHM6ZGVsZXRlIl19.N5zveP149QhRR5zNvzGJPiCX098uXaN8VM1_lwsMg4A';
        const refreshToken = 'def456';

        fetchOnce({
          user: userFixture,
          accessToken,
          refreshToken,
          impersonator: {
            email: 'admin@example.com',
            reason: 'test',
          },
        });

        const cookiePassword = 'alongcookiesecretmadefortestingsessions';

        const sessionData = await sealData(
          {
            accessToken,
            refreshToken,
            impersonator: {
              email: 'admin@example.com',
              reason: 'test',
            },
            user: {
              object: 'user',
              id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
              email: 'test01@example.com',
            },
          },
          { password: cookiePassword },
        );

        const session = workos.userManagement.loadSealedSession({
          sessionData,
          cookiePassword,
        });

        const response = await session.refresh();

        expect(response).toEqual({
          authenticated: true,
          impersonator: {
            email: 'admin@example.com',
            reason: 'test',
          },
          organizationId: 'org_123',
          sealedSession: expect.any(String),
          session: expect.objectContaining({
            sealedSession: expect.any(String),
            user: expect.objectContaining({
              email: 'test01@example.com',
            }),
          }),
          entitlements: undefined,
          permissions: ['posts:create', 'posts:delete'],
          role: 'member',
          roles: ['member', 'admin'],
          sessionId: 'session_123',
          user: expect.objectContaining({
            email: 'test01@example.com',
            id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
            object: 'user',
          }),
        });
      });

      it('returns the user and impersonator from the refresh response, not the stale cookie', async () => {
        const accessToken =
          'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyLCJzaWQiOiJzZXNzaW9uXzEyMyIsIm9yZ19pZCI6Im9yZ18xMjMiLCJyb2xlIjoibWVtYmVyIiwicm9sZXMiOlsibWVtYmVyIiwiYWRtaW4iXSwicGVybWlzc2lvbnMiOlsicG9zdHM6Y3JlYXRlIiwicG9zdHM6ZGVsZXRlIl19.N5zveP149QhRR5zNvzGJPiCX098uXaN8VM1_lwsMg4A';
        const refreshToken = 'def456';

        const refreshedImpersonator = {
          email: 'new-admin@example.com',
          reason: 'escalated support case',
        };

        fetchOnce({
          user: userFixture,
          accessToken,
          refreshToken,
          impersonator: refreshedImpersonator,
        });

        const cookiePassword = 'alongcookiesecretmadefortestingsessions';

        // The cookie was sealed before the user was updated and before the
        // impersonator changed, so every identity field in it is stale.
        const sessionData = await sealData(
          {
            accessToken,
            refreshToken,
            impersonator: {
              email: 'stale-admin@example.com',
              reason: 'stale',
            },
            user: {
              object: 'user',
              id: 'user_01STALE00000000000000000',
              email: 'stale@example.com',
            },
          },
          { password: cookiePassword },
        );

        const session = workos.userManagement.loadSealedSession({
          sessionData,
          cookiePassword,
        });

        const response = await session.refresh();

        expect(response.authenticated).toBe(true);
        if (!response.authenticated) {
          throw new Error('Expected successful response');
        }

        expect(response.user).toEqual(
          expect.objectContaining({
            id: userFixture.id,
            email: userFixture.email,
          }),
        );
        expect(response.impersonator).toEqual(refreshedImpersonator);

        // The top-level fields, the nested session, and the new sealed cookie
        // all describe the same refreshed identity.
        expect(response.user).toEqual(response.session?.user);
        expect(response.impersonator).toEqual(response.session?.impersonator);

        const newCookie = deserializeSessionCookieData(
          await unsealData<SealedSessionCookieData>(
            response.sealedSession as string,
            { password: cookiePassword },
          ),
        );

        expect(newCookie.user).toEqual(response.user);
        expect(newCookie.impersonator).toEqual(refreshedImpersonator);
      });

      it('drops the impersonator when the refresh response omits it', async () => {
        const accessToken =
          'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyLCJzaWQiOiJzZXNzaW9uXzEyMyIsIm9yZ19pZCI6Im9yZ18xMjMiLCJyb2xlIjoibWVtYmVyIiwicm9sZXMiOlsibWVtYmVyIiwiYWRtaW4iXSwicGVybWlzc2lvbnMiOlsicG9zdHM6Y3JlYXRlIiwicG9zdHM6ZGVsZXRlIl19.N5zveP149QhRR5zNvzGJPiCX098uXaN8VM1_lwsMg4A';
        const refreshToken = 'def456';

        // Impersonation has ended: the refresh response carries no impersonator.
        fetchOnce({
          user: userFixture,
          accessToken,
          refreshToken,
        });

        const cookiePassword = 'alongcookiesecretmadefortestingsessions';

        const sessionData = await sealData(
          {
            accessToken,
            refreshToken,
            impersonator: {
              email: 'admin@example.com',
              reason: 'test',
            },
            user: {
              object: 'user',
              id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
              email: 'test01@example.com',
            },
          },
          { password: cookiePassword },
        );

        const session = workos.userManagement.loadSealedSession({
          sessionData,
          cookiePassword,
        });

        const response = await session.refresh();

        expect(response.authenticated).toBe(true);
        if (!response.authenticated) {
          throw new Error('Expected successful response');
        }

        expect(response.impersonator).toBeUndefined();
        expect(response.session?.impersonator).toBeUndefined();

        const newCookie = await unsealData<{
          impersonator?: { email: string; reason: string };
        }>(response.sealedSession as string, { password: cookiePassword });

        expect(newCookie.impersonator).toBeUndefined();
      });

      it('overwrites the cookie password if a new one is provided', async () => {
        const accessToken =
          'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
        const refreshToken = 'def456';

        fetchOnce({
          user: userFixture,
          accessToken,
          refreshToken,
        });

        jest.mocked(jose.jwtVerify).mockResolvedValue(verifiedUserAccessToken);

        const cookiePassword = 'alongcookiesecretmadefortestingsessions';

        const sessionData = await sealData(
          {
            accessToken,
            refreshToken,
            user: {
              object: 'user',
              id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
              email: 'test01@example.com',
            },
          },
          { password: cookiePassword },
        );

        const session = workos.userManagement.loadSealedSession({
          sessionData,
          cookiePassword,
        });

        const newCookiePassword =
          'anevenlongercookiesecretmadefortestingsessions';

        const response = await session.refresh({
          cookiePassword: newCookiePassword,
        });

        expect(response.authenticated).toBe(true);

        const resp = await session.authenticate();

        expect(resp.authenticated).toBe(true);
      });

      it('rotates refresh tokens when refreshing session', async () => {
        const originalRefreshToken = 'original_refresh_token_123';
        const newRefreshToken = 'new_refresh_token_456';
        const accessToken =
          'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

        // Mock the API to return a new refresh token
        fetchOnce({
          user: userFixture,
          accessToken,
          refreshToken: newRefreshToken, // Different from original
        });

        const cookiePassword = 'alongcookiesecretmadefortestingsessions';

        // Create initial session with original refresh token
        const sessionData = await sealData(
          {
            accessToken,
            refreshToken: originalRefreshToken,
            user: {
              object: 'user',
              id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
              email: 'test01@example.com',
            },
          },
          { password: cookiePassword },
        );

        const session = workos.userManagement.loadSealedSession({
          sessionData,
          cookiePassword,
        });

        const response = await session.refresh();

        expect(response.authenticated).toBe(true);

        if (!response.authenticated) {
          throw new Error('Expected successful response');
        }

        // Verify we got a new sealed session (which proves the refresh token was rotated)
        expect(response.sealedSession).toBeDefined();
        expect(response.sealedSession).not.toBe(sessionData);
      });
    });
  });

  describe('getLogoutUrl', () => {
    it('returns a logout URL for the user', async () => {
      const cookiePassword = 'alongcookiesecretmadefortestingsessions';

      const sessionData = await sealData(
        {
          accessToken:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
          refreshToken: 'def456',
          user: {
            object: 'user',
            id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
            email: 'test01@example.com',
          },
        },
        { password: cookiePassword },
      );

      const session = workos.userManagement.loadSealedSession({
        sessionData,
        cookiePassword,
      });

      const url = await session.getLogoutUrl();

      expect(url).toEqual(
        'https://api.workos.com/user_management/sessions/logout?session_id=session_123',
      );
    });

    it('returns a logout URL when the access token has expired', async () => {
      jest
        .mocked(jose.jwtVerify)
        .mockRejectedValue(
          new jose.errors.JWTExpired('"exp" claim timestamp check failed', {}),
        );

      const cookiePassword = 'alongcookiesecretmadefortestingsessions';

      const sessionData = await sealData(
        {
          accessToken:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
          refreshToken: 'def456',
          user: {
            object: 'user',
            id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
            email: 'test01@example.com',
          },
        },
        { password: cookiePassword },
      );

      const session = workos.userManagement.loadSealedSession({
        sessionData,
        cookiePassword,
      });

      await expect(session.authenticate()).resolves.toEqual({
        authenticated: false,
        reason: 'invalid_jwt',
      });
      await expect(session.getLogoutUrl()).resolves.toEqual(
        'https://api.workos.com/user_management/sessions/logout?session_id=session_123',
      );
    });

    it('returns an error if the session is invalid', async () => {
      const session = workos.userManagement.loadSealedSession({
        sessionData: '',
        cookiePassword: 'cookiePassword',
      });

      await expect(session.getLogoutUrl()).rejects.toThrow(
        'Failed to extract session ID for logout URL: no_session_cookie_provided',
      );
    });

    it('returns an error if the session cookie cannot be unsealed', async () => {
      const sessionData = await sealData(
        { accessToken: 'abc123', refreshToken: 'def456' },
        { password: 'alongcookiesecretmadefortestingsessions' },
      );

      const session = workos.userManagement.loadSealedSession({
        sessionData,
        cookiePassword: 'adifferentcookiesecretmadefortestingsessions',
      });

      await expect(session.getLogoutUrl()).rejects.toThrow(
        'Failed to extract session ID for logout URL: invalid_session_cookie',
      );
    });

    describe('when a returnTo URL is provided', () => {
      it('returns a logout URL for the user', async () => {
        const cookiePassword = 'alongcookiesecretmadefortestingsessions';

        const sessionData = await sealData(
          {
            accessToken:
              'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
            refreshToken: 'def456',
            user: {
              object: 'user',
              id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
              email: 'test01@example.com',
            },
          },
          { password: cookiePassword },
        );

        const session = workos.userManagement.loadSealedSession({
          sessionData,
          cookiePassword,
        });

        const url = await session.getLogoutUrl({
          returnTo: 'https://example.com/signed-out',
        });

        expect(url).toBe(
          'https://api.workos.com/user_management/sessions/logout?session_id=session_123&return_to=https%3A%2F%2Fexample.com%2Fsigned-out',
        );
      });
    });
  });
});
