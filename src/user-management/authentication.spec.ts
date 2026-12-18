import fetch from 'jest-fetch-mock';
import { fetchBody, fetchOnce, fetchURL } from '../common/utils/test-utils';
import { WorkOS } from '../workos';
import userFixture from './fixtures/session-user.json';
import * as jose from 'jose';
import { sealData } from '../common/crypto/seal';

jest.mock('jose', () => ({
  ...jest.requireActual('jose'),
  jwtVerify: jest.fn(),
  createRemoteJWKSet: jest.fn(),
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

describe('UserManagement', () => {
  let workos: WorkOS;

  beforeAll(() => {
    workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
      apiHostname: 'api.workos.test',
      clientId: 'proj_123',
    });
  });

  beforeEach(() => fetch.resetMocks());

  describe('authenticateUserWithMagicAuth', () => {
    it('sends a magic auth authentication request', async () => {
      fetchOnce({ user: userFixture });

      const resp = await workos.userManagement.authenticateWithMagicAuth({
        clientId: 'proj_whatever',
        code: '123456',
        email: userFixture.email,
      });

      expect(fetchURL()).toContain('/user_management/authenticate');
      expect(resp).toMatchObject({
        user: {
          email: 'test01@example.com',
        },
      });
    });

    it('sends radar_auth_attempt_id when provided', async () => {
      fetchOnce({ user: userFixture });

      await workos.userManagement.authenticateWithMagicAuth({
        clientId: 'proj_whatever',
        code: '123456',
        email: userFixture.email,
        radarAuthAttemptId: 'radar_auth_attempt_01ABC',
      });

      expect(fetchBody()).toMatchObject({
        radar_auth_attempt_id: 'radar_auth_attempt_01ABC',
      });
    });

    it('sends signals_id when provided', async () => {
      fetchOnce({ user: userFixture });

      await workos.userManagement.authenticateWithMagicAuth({
        clientId: 'proj_whatever',
        code: '123456',
        email: userFixture.email,
        signalsId: 'signals_01ABC',
      });

      expect(fetchBody()).toMatchObject({
        signals_id: 'signals_01ABC',
      });
    });

    describe('when sealSession = true', () => {
      beforeEach(() => {
        fetchOnce({
          user: userFixture,
          access_token:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        });
      });

      describe('when the cookie password is undefined', () => {
        it('throws an error', async () => {
          await expect(
            workos.userManagement.authenticateWithMagicAuth({
              clientId: 'proj_whatever',
              code: '123456',
              email: userFixture.email,
              session: { sealSession: true },
            }),
          ).rejects.toThrow('Cookie password is required');
        });
      });

      describe('when successfully authenticated', () => {
        it('returns the sealed session data', async () => {
          const cookiePassword = 'alongcookiesecretmadefortestingsessions';

          const response =
            await workos.userManagement.authenticateWithMagicAuth({
              clientId: 'proj_whatever',
              code: '123456',
              email: userFixture.email,
              session: { sealSession: true, cookiePassword },
            });

          expect(response).toEqual({
            sealedSession: expect.any(String),
            accessToken: expect.any(String),
            authenticationMethod: undefined,
            impersonator: undefined,
            organizationId: undefined,
            refreshToken: undefined,
            user: expect.objectContaining({
              email: 'test01@example.com',
            }),
          });
        });
      });
    });
  });

  describe('authenticateWithPassword', () => {
    it('sends an password authentication request', async () => {
      fetchOnce({ user: userFixture });
      const resp = await workos.userManagement.authenticateWithPassword({
        clientId: 'proj_whatever',
        email: 'test01@example.com',
        password: 'extra-secure',
      });

      expect(fetchURL()).toContain('/user_management/authenticate');
      expect(resp).toMatchObject({
        user: {
          email: 'test01@example.com',
        },
      });
    });

    it('sends radar_auth_attempt_id when provided', async () => {
      fetchOnce({ user: userFixture });

      await workos.userManagement.authenticateWithPassword({
        clientId: 'proj_whatever',
        email: 'test01@example.com',
        password: 'extra-secure',
        radarAuthAttemptId: 'radar_auth_attempt_01ABC',
      });

      expect(fetchBody()).toMatchObject({
        radar_auth_attempt_id: 'radar_auth_attempt_01ABC',
      });
    });

    it('sends signals_id when provided', async () => {
      fetchOnce({ user: userFixture });

      await workos.userManagement.authenticateWithPassword({
        clientId: 'proj_whatever',
        email: 'test01@example.com',
        password: 'extra-secure',
        signalsId: 'signals_01ABC',
      });

      expect(fetchBody()).toMatchObject({
        signals_id: 'signals_01ABC',
      });
    });

    describe('when sealSession = true', () => {
      beforeEach(() => {
        fetchOnce({
          user: userFixture,
          access_token:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        });
      });

      describe('when the cookie password is undefined', () => {
        it('throws an error', async () => {
          await expect(
            workos.userManagement.authenticateWithPassword({
              clientId: 'proj_whatever',
              email: 'test01@example.com',
              password: 'extra-secure',
              session: { sealSession: true },
            }),
          ).rejects.toThrow('Cookie password is required');
        });
      });

      describe('when successfully authenticated', () => {
        it('returns the sealed session data', async () => {
          const cookiePassword = 'alongcookiesecretmadefortestingsessions';

          const response = await workos.userManagement.authenticateWithPassword(
            {
              clientId: 'proj_whatever',
              email: 'test01@example.com',
              password: 'extra-secure',
              session: { sealSession: true, cookiePassword },
            },
          );

          expect(response).toEqual({
            sealedSession: expect.any(String),
            accessToken: expect.any(String),
            authenticationMethod: undefined,
            impersonator: undefined,
            organizationId: undefined,
            refreshToken: undefined,
            user: expect.objectContaining({
              email: 'test01@example.com',
            }),
          });
        });
      });
    });
  });

  describe('authenticateWithCode', () => {
    describe('confidential client mode (with API key, no codeVerifier)', () => {
      it('sends a token authentication request with client_secret', async () => {
        fetchOnce({ user: userFixture });
        const resp = await workos.userManagement.authenticateWithCode({
          clientId: 'proj_whatever',
          code: 'or this',
        });

        expect(fetchURL()).toContain('/user_management/authenticate');
        expect(fetchBody()).toEqual({
          client_id: 'proj_whatever',
          client_secret: 'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
          code: 'or this',
          grant_type: 'authorization_code',
        });

        expect(resp).toMatchObject({
          user: {
            email: 'test01@example.com',
          },
        });
      });
    });

    it('sends signals_id when provided', async () => {
      fetchOnce({ user: userFixture });

      await workos.userManagement.authenticateWithCode({
        clientId: 'proj_whatever',
        code: 'or this',
        signalsId: 'signals_01ABC',
      });

      expect(fetchBody()).toMatchObject({
        signals_id: 'signals_01ABC',
      });
    });

    describe('public client mode (with codeVerifier, no API key)', () => {
      let publicWorkos: WorkOS;
      let originalApiKey: string | undefined;

      beforeEach(() => {
        originalApiKey = process.env.WORKOS_API_KEY;
        delete process.env.WORKOS_API_KEY;
        publicWorkos = new WorkOS({ clientId: 'proj_123' });
      });

      afterEach(() => {
        if (originalApiKey) {
          process.env.WORKOS_API_KEY = originalApiKey;
        }
      });

      it('sends a token authentication request with code_verifier and no client_secret', async () => {
        fetchOnce({ user: userFixture });
        const resp = await publicWorkos.userManagement.authenticateWithCode({
          clientId: 'proj_whatever',
          code: 'or this',
          codeVerifier: 'code_verifier_value',
        });

        expect(fetchURL()).toContain('/user_management/authenticate');
        expect(fetchBody()).toEqual({
          client_id: 'proj_whatever',
          code: 'or this',
          code_verifier: 'code_verifier_value',
          grant_type: 'authorization_code',
        });

        expect(resp).toMatchObject({
          user: {
            email: 'test01@example.com',
          },
        });
      });

      it('uses clientId from constructor when not provided in options', async () => {
        fetchOnce({ user: userFixture });
        await publicWorkos.userManagement.authenticateWithCode({
          code: 'or this',
          codeVerifier: 'code_verifier_value',
        });

        expect(fetchBody()).toMatchObject({
          client_id: 'proj_123',
        });
      });

      it('throws error when clientId not provided anywhere', async () => {
        // Use confidential client (API key) without clientId to test the error
        const workosNoClientId = new WorkOS('sk_test_no_client_id');
        await expect(
          workosNoClientId.userManagement.authenticateWithCode({
            code: 'some_code',
            codeVerifier: 'code_verifier_value',
          }),
        ).rejects.toThrow(
          'clientId is required. Provide it in method options or when initializing WorkOS.',
        );
      });
    });

    describe('confidential client with PKCE (API key + codeVerifier)', () => {
      it('sends both client_secret and code_verifier for defense in depth', async () => {
        fetchOnce({ user: userFixture });
        const resp = await workos.userManagement.authenticateWithCode({
          clientId: 'proj_whatever',
          code: 'or this',
          codeVerifier: 'code_verifier_value',
        });

        expect(fetchURL()).toContain('/user_management/authenticate');
        expect(fetchBody()).toEqual({
          client_id: 'proj_whatever',
          client_secret: 'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
          code: 'or this',
          code_verifier: 'code_verifier_value',
          grant_type: 'authorization_code',
        });

        expect(resp).toMatchObject({
          user: {
            email: 'test01@example.com',
          },
        });
      });
    });

    describe('error handling', () => {
      let publicWorkos: WorkOS;
      let originalApiKey: string | undefined;

      beforeEach(() => {
        originalApiKey = process.env.WORKOS_API_KEY;
        delete process.env.WORKOS_API_KEY;
        publicWorkos = new WorkOS({ clientId: 'proj_123' });
      });

      afterEach(() => {
        if (originalApiKey) {
          process.env.WORKOS_API_KEY = originalApiKey;
        }
      });

      it('throws error when neither codeVerifier nor API key is provided', async () => {
        await expect(
          publicWorkos.userManagement.authenticateWithCode({
            clientId: 'proj_whatever',
            code: 'some_code',
          }),
        ).rejects.toThrow(
          'authenticateWithCode requires either a codeVerifier (for public clients) ' +
            'or an API key configured on the WorkOS instance (for confidential clients).',
        );
      });

      it('throws error when codeVerifier is an empty string', async () => {
        await expect(
          publicWorkos.userManagement.authenticateWithCode({
            clientId: 'proj_whatever',
            code: 'some_code',
            codeVerifier: '',
          }),
        ).rejects.toThrow(
          'codeVerifier cannot be an empty string. ' +
            'Generate a valid PKCE pair using workos.pkce.generate().',
        );
      });

      it('throws error when codeVerifier is whitespace only', async () => {
        await expect(
          publicWorkos.userManagement.authenticateWithCode({
            clientId: 'proj_whatever',
            code: 'some_code',
            codeVerifier: '   ',
          }),
        ).rejects.toThrow(
          'codeVerifier cannot be an empty string. ' +
            'Generate a valid PKCE pair using workos.pkce.generate().',
        );
      });
    });

    it('deserializes authentication_method', async () => {
      fetchOnce({
        user: userFixture,
        authentication_method: 'Password',
      });

      const resp = await workos.userManagement.authenticateWithCode({
        clientId: 'proj_whatever',
        code: 'or this',
      });

      expect(resp).toMatchObject({
        user: {
          email: 'test01@example.com',
        },
        authenticationMethod: 'Password',
      });
    });

    describe('when the code is for an impersonator', () => {
      it('deserializes the impersonator metadata', async () => {
        fetchOnce({
          user: userFixture,
          impersonator: {
            email: 'admin@example.com',
            reason: 'A good reason.',
          },
        });
        const resp = await workos.userManagement.authenticateWithCode({
          clientId: 'proj_whatever',
          code: 'or this',
        });

        expect(resp).toMatchObject({
          user: {
            email: 'test01@example.com',
          },
          impersonator: {
            email: 'admin@example.com',
            reason: 'A good reason.',
          },
        });
      });
    });

    describe('when sealSession = true', () => {
      beforeEach(() => {
        fetchOnce({
          user: userFixture,
          access_token:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        });
      });

      describe('when the cookie password is undefined', () => {
        it('throws an error', async () => {
          await expect(
            workos.userManagement.authenticateWithCode({
              clientId: 'proj_whatever',
              code: 'or this',
              session: { sealSession: true },
            }),
          ).rejects.toThrow('Cookie password is required');
        });
      });

      describe('when successfully authenticated', () => {
        it('returns the sealed session data', async () => {
          const cookiePassword = 'alongcookiesecretmadefortestingsessions';

          const response = await workos.userManagement.authenticateWithCode({
            clientId: 'proj_whatever',
            code: 'or this',
            session: { sealSession: true, cookiePassword },
          });

          expect(response).toEqual({
            sealedSession: expect.any(String),
            accessToken: expect.any(String),
            authenticationMethod: undefined,
            impersonator: undefined,
            organizationId: undefined,
            refreshToken: undefined,
            user: expect.objectContaining({
              email: 'test01@example.com',
            }),
          });
        });
      });
    });

    describe('when oauth_tokens is present', () => {
      it('deserializes oauth_tokens', async () => {
        fetchOnce({
          user: userFixture,
          oauth_tokens: {
            access_token: 'access_token',
            refresh_token: 'refresh',
            expires_at: 123,
            scopes: ['read:users'],
          },
        });

        const resp = await workos.userManagement.authenticateWithCode({
          clientId: 'proj_whatever',
          code: 'or this',
        });

        expect(resp).toMatchObject({
          user: {
            email: 'test01@example.com',
          },
          oauthTokens: {
            accessToken: 'access_token',
            refreshToken: 'refresh',
            expiresAt: 123,
            scopes: ['read:users'],
          },
        });
      });
    });
  });

  describe('authenticateWithCodeAndVerifier', () => {
    it('sends a token authentication request with required code_verifier', async () => {
      fetchOnce({ user: userFixture });
      const resp = await workos.userManagement.authenticateWithCodeAndVerifier({
        clientId: 'proj_whatever',
        code: 'auth_code_123',
        codeVerifier: 'required_code_verifier',
      });

      expect(fetchURL()).toContain('/user_management/authenticate');
      expect(fetchBody()).toEqual({
        client_id: 'proj_whatever',
        code: 'auth_code_123',
        code_verifier: 'required_code_verifier',
        grant_type: 'authorization_code',
      });

      expect(resp).toMatchObject({
        user: {
          email: 'test01@example.com',
        },
      });
    });

    it('sends a token authentication request with invitation token', async () => {
      fetchOnce({ user: userFixture });
      const resp = await workos.userManagement.authenticateWithCodeAndVerifier({
        clientId: 'proj_whatever',
        code: 'auth_code_123',
        codeVerifier: 'required_code_verifier',
        invitationToken: 'invitation_123',
      });

      expect(fetchURL()).toContain('/user_management/authenticate');
      expect(fetchBody()).toEqual({
        client_id: 'proj_whatever',
        code: 'auth_code_123',
        code_verifier: 'required_code_verifier',
        invitation_token: 'invitation_123',
        grant_type: 'authorization_code',
      });

      expect(resp).toMatchObject({
        user: {
          email: 'test01@example.com',
        },
      });
    });

    it('sends signals_id when provided', async () => {
      fetchOnce({ user: userFixture });

      await workos.userManagement.authenticateWithCodeAndVerifier({
        clientId: 'proj_whatever',
        code: 'auth_code_123',
        codeVerifier: 'required_code_verifier',
        signalsId: 'signals_01ABC',
      });

      expect(fetchBody()).toMatchObject({
        signals_id: 'signals_01ABC',
      });
    });

    describe('when sealSession = true', () => {
      beforeEach(() => {
        fetchOnce({
          user: userFixture,
          access_token:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        });
      });

      describe('when the cookie password is undefined', () => {
        it('throws an error', async () => {
          await expect(
            workos.userManagement.authenticateWithCodeAndVerifier({
              clientId: 'proj_whatever',
              code: 'auth_code_123',
              codeVerifier: 'required_code_verifier',
              session: { sealSession: true },
            }),
          ).rejects.toThrow('Cookie password is required');
        });
      });

      describe('when successfully authenticated', () => {
        it('returns the sealed session data', async () => {
          const cookiePassword = 'alongcookiesecretmadefortestingsessions';

          const response =
            await workos.userManagement.authenticateWithCodeAndVerifier({
              clientId: 'proj_whatever',
              code: 'auth_code_123',
              codeVerifier: 'required_code_verifier',
              session: { sealSession: true, cookiePassword },
            });

          expect(response).toEqual({
            sealedSession: expect.any(String),
            accessToken: expect.any(String),
            authenticationMethod: undefined,
            impersonator: undefined,
            organizationId: undefined,
            refreshToken: undefined,
            user: expect.objectContaining({
              email: 'test01@example.com',
            }),
          });
        });
      });

      describe('in public client mode (no API key)', () => {
        let publicWorkos: WorkOS;
        let originalApiKey: string | undefined;

        beforeEach(() => {
          originalApiKey = process.env.WORKOS_API_KEY;
          delete process.env.WORKOS_API_KEY;
          publicWorkos = new WorkOS({ clientId: 'client_123' });
        });

        afterEach(() => {
          if (originalApiKey) {
            process.env.WORKOS_API_KEY = originalApiKey;
          }
        });

        it('throws error when session sealing is requested', async () => {
          fetchOnce({
            user: userFixture,
            access_token: 'access_token',
          });

          await expect(
            publicWorkos.userManagement.authenticateWithCodeAndVerifier({
              clientId: 'client_123',
              code: 'auth_code_123',
              codeVerifier: 'required_code_verifier',
              session: { sealSession: true, cookiePassword: 'secret' },
            }),
          ).rejects.toThrow(
            'Session sealing requires server-side usage with an API key',
          );
        });
      });
    });
  });

  describe('authenticateWithRefreshToken', () => {
    it('sends a refresh_token authentication request', async () => {
      fetchOnce({
        user: userFixture,
        access_token: 'access_token',
        refresh_token: 'refreshToken2',
      });
      const resp = await workos.userManagement.authenticateWithRefreshToken({
        clientId: 'proj_whatever',
        refreshToken: 'refresh_token1',
      });

      expect(fetchURL()).toContain('/user_management/authenticate');
      expect(fetchBody()).toEqual({
        client_id: 'proj_whatever',
        client_secret: 'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
        refresh_token: 'refresh_token1',
        grant_type: 'refresh_token',
      });

      expect(resp).toMatchObject({
        accessToken: 'access_token',
        refreshToken: 'refreshToken2',
      });
    });

    describe('when sealSession = true', () => {
      beforeEach(() => {
        fetchOnce({
          user: userFixture,
          access_token:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        });
      });

      describe('when the cookie password is undefined', () => {
        it('throws an error', async () => {
          await expect(
            workos.userManagement.authenticateWithRefreshToken({
              clientId: 'proj_whatever',
              refreshToken: 'refresh_token1',
              session: { sealSession: true },
            }),
          ).rejects.toThrow('Cookie password is required');
        });
      });

      describe('when successfully authenticated', () => {
        it('returns the sealed session data', async () => {
          const cookiePassword = 'alongcookiesecretmadefortestingsessions';

          const response =
            await workos.userManagement.authenticateWithRefreshToken({
              clientId: 'proj_whatever',
              refreshToken: 'refresh_token1',
              session: { sealSession: true, cookiePassword },
            });

          expect(response).toEqual({
            sealedSession: expect.any(String),
            accessToken: expect.any(String),
            authenticationMethod: undefined,
            impersonator: undefined,
            organizationId: undefined,
            refreshToken: undefined,
            user: expect.objectContaining({
              email: 'test01@example.com',
            }),
          });
        });
      });
    });

    describe('in public client mode (no API key)', () => {
      let publicWorkos: WorkOS;
      let originalApiKey: string | undefined;

      beforeEach(() => {
        originalApiKey = process.env.WORKOS_API_KEY;
        delete process.env.WORKOS_API_KEY;
        publicWorkos = new WorkOS({ clientId: 'client_123' });
      });

      afterEach(() => {
        if (originalApiKey) {
          process.env.WORKOS_API_KEY = originalApiKey;
        }
      });

      it('omits client_secret from request', async () => {
        fetchOnce({
          user: userFixture,
          access_token: 'access_token',
          refresh_token: 'refreshToken2',
        });
        const resp =
          await publicWorkos.userManagement.authenticateWithRefreshToken({
            clientId: 'client_123',
            refreshToken: 'refresh_token1',
          });

        expect(fetchURL()).toContain('/user_management/authenticate');
        expect(fetchBody()).toEqual({
          client_id: 'client_123',
          refresh_token: 'refresh_token1',
          grant_type: 'refresh_token',
        });
        expect(fetchBody()).not.toHaveProperty('client_secret');

        expect(resp).toMatchObject({
          accessToken: 'access_token',
          refreshToken: 'refreshToken2',
        });
      });

      it('includes organization_id when provided', async () => {
        fetchOnce({
          user: userFixture,
          access_token: 'access_token',
          refresh_token: 'refreshToken2',
        });
        await publicWorkos.userManagement.authenticateWithRefreshToken({
          clientId: 'client_123',
          refreshToken: 'refresh_token1',
          organizationId: 'org_123',
        });

        expect(fetchBody()).toEqual({
          client_id: 'client_123',
          refresh_token: 'refresh_token1',
          grant_type: 'refresh_token',
          organization_id: 'org_123',
        });
      });

      it('throws error when session sealing is requested', async () => {
        fetchOnce({
          user: userFixture,
          access_token: 'access_token',
          refresh_token: 'refreshToken2',
        });

        await expect(
          publicWorkos.userManagement.authenticateWithRefreshToken({
            clientId: 'client_123',
            refreshToken: 'refresh_token1',
            session: { sealSession: true, cookiePassword: 'secret' },
          }),
        ).rejects.toThrow(
          'Session sealing requires server-side usage with an API key',
        );
      });
    });
  });

  describe('authenticateWithTotp', () => {
    it('sends a token authentication request', async () => {
      fetchOnce({ user: userFixture });
      const resp = await workos.userManagement.authenticateWithTotp({
        clientId: 'proj_whatever',
        code: 'or this',
        authenticationChallengeId: 'auth_challenge_01H96FETXGTW1QMBSBT2T36PW0',
        pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
      });

      expect(fetchURL()).toContain('/user_management/authenticate');
      expect(fetchBody()).toEqual({
        client_id: 'proj_whatever',
        code: 'or this',
        client_secret: 'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
        grant_type: 'urn:workos:oauth:grant-type:mfa-totp',
        authentication_challenge_id:
          'auth_challenge_01H96FETXGTW1QMBSBT2T36PW0',
        pending_authentication_token: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
      });

      expect(resp).toMatchObject({
        user: {
          email: 'test01@example.com',
        },
      });
    });

    describe('when sealSession = true', () => {
      beforeEach(() => {
        fetchOnce({
          user: userFixture,
          access_token:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        });
      });

      describe('when the cookie password is undefined', () => {
        it('throws an error', async () => {
          await expect(
            workos.userManagement.authenticateWithTotp({
              clientId: 'proj_whatever',
              code: 'or this',
              authenticationChallengeId:
                'auth_challenge_01H96FETXGTW1QMBSBT2T36PW0',
              pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
              session: { sealSession: true },
            }),
          ).rejects.toThrow('Cookie password is required');
        });
      });

      describe('when successfully authenticated', () => {
        it('returns the sealed session data', async () => {
          const cookiePassword = 'alongcookiesecretmadefortestingsessions';

          const response = await workos.userManagement.authenticateWithTotp({
            clientId: 'proj_whatever',
            code: 'or this',
            authenticationChallengeId:
              'auth_challenge_01H96FETXGTW1QMBSBT2T36PW0',
            pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
            session: { sealSession: true, cookiePassword },
          });

          expect(response).toEqual({
            sealedSession: expect.any(String),
            accessToken: expect.any(String),
            authenticationMethod: undefined,
            impersonator: undefined,
            organizationId: undefined,
            refreshToken: undefined,
            user: expect.objectContaining({
              email: 'test01@example.com',
            }),
          });
        });
      });
    });
  });

  describe('authenticateWithEmailVerification', () => {
    it('sends an email verification authentication request', async () => {
      fetchOnce({ user: userFixture });
      const resp =
        await workos.userManagement.authenticateWithEmailVerification({
          clientId: 'proj_whatever',
          code: 'or this',
          pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
        });

      expect(fetchURL()).toContain('/user_management/authenticate');
      expect(fetchBody()).toEqual({
        client_id: 'proj_whatever',
        code: 'or this',
        client_secret: 'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
        grant_type: 'urn:workos:oauth:grant-type:email-verification:code',
        pending_authentication_token: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
      });

      expect(resp).toMatchObject({
        user: {
          email: 'test01@example.com',
        },
      });
    });

    describe('when sealSession = true', () => {
      beforeEach(() => {
        fetchOnce({
          user: userFixture,
          access_token:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        });
      });

      describe('when the cookie password is undefined', () => {
        it('throws an error', async () => {
          await expect(
            workos.userManagement.authenticateWithEmailVerification({
              clientId: 'proj_whatever',
              code: 'or this',
              pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
              session: { sealSession: true },
            }),
          ).rejects.toThrow('Cookie password is required');
        });
      });

      describe('when successfully authenticated', () => {
        it('returns the sealed session data', async () => {
          const cookiePassword = 'alongcookiesecretmadefortestingsessions';

          const response =
            await workos.userManagement.authenticateWithEmailVerification({
              clientId: 'proj_whatever',
              code: 'or this',
              pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
              session: { sealSession: true, cookiePassword },
            });

          expect(response).toEqual({
            sealedSession: expect.any(String),
            accessToken: expect.any(String),
            authenticationMethod: undefined,
            impersonator: undefined,
            organizationId: undefined,
            refreshToken: undefined,
            user: expect.objectContaining({
              email: 'test01@example.com',
            }),
          });
        });
      });
    });
  });

  describe('authenticateWithOrganizationSelection', () => {
    it('sends an Organization Selection Authentication request', async () => {
      fetchOnce({ user: userFixture });
      const resp =
        await workos.userManagement.authenticateWithOrganizationSelection({
          clientId: 'proj_whatever',
          pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
          organizationId: 'org_01H5JQDV7R7ATEYZDEG0W5PRYS',
        });

      expect(fetchURL()).toContain('/user_management/authenticate');
      expect(fetchBody()).toEqual({
        client_id: 'proj_whatever',
        client_secret: 'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
        grant_type: 'urn:workos:oauth:grant-type:organization-selection',
        pending_authentication_token: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
        organization_id: 'org_01H5JQDV7R7ATEYZDEG0W5PRYS',
      });

      expect(resp).toMatchObject({
        user: {
          email: 'test01@example.com',
        },
      });
    });

    describe('when sealSession = true', () => {
      beforeEach(() => {
        fetchOnce({
          user: userFixture,
          access_token:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        });
      });

      describe('when the cookie password is undefined', () => {
        it('throws an error', async () => {
          await expect(
            workos.userManagement.authenticateWithOrganizationSelection({
              clientId: 'proj_whatever',
              pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
              organizationId: 'org_01H5JQDV7R7ATEYZDEG0W5PRYS',
              session: { sealSession: true },
            }),
          ).rejects.toThrow('Cookie password is required');
        });
      });

      describe('when successfully authenticated', () => {
        it('returns the sealed session data', async () => {
          const cookiePassword = 'alongcookiesecretmadefortestingsessions';

          const response =
            await workos.userManagement.authenticateWithOrganizationSelection({
              clientId: 'proj_whatever',
              pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
              organizationId: 'org_01H5JQDV7R7ATEYZDEG0W5PRYS',
              session: { sealSession: true, cookiePassword },
            });

          expect(response).toEqual({
            sealedSession: expect.any(String),
            accessToken: expect.any(String),
            authenticationMethod: undefined,
            impersonator: undefined,
            organizationId: undefined,
            refreshToken: undefined,
            user: expect.objectContaining({
              email: 'test01@example.com',
            }),
          });
        });
      });
    });
  });

  describe('sendRadarSmsChallenge', () => {
    it('sends a Radar SMS challenge request', async () => {
      fetchOnce({
        verification_id: 'verification_01ABC',
        phone_number: '+15551234567',
      });

      const response = await workos.userManagement.sendRadarSmsChallenge({
        userId: 'user_01ABC',
        pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
        phoneNumber: '+15551234567',
      });

      expect(fetchURL()).toContain('/user_management/radar_challenges');
      expect(fetchBody()).toEqual({
        user_id: 'user_01ABC',
        pending_authentication_token: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
        phone_number: '+15551234567',
      });

      expect(response).toEqual({
        verificationId: 'verification_01ABC',
        phoneNumber: '+15551234567',
      });
    });

    it('sends optional ip_address and user_agent when provided', async () => {
      fetchOnce({
        verification_id: 'verification_01ABC',
        phone_number: '+15551234567',
      });

      await workos.userManagement.sendRadarSmsChallenge({
        userId: 'user_01ABC',
        pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
        phoneNumber: '+15551234567',
        ipAddress: '203.0.113.42',
        userAgent: 'Mozilla/5.0',
      });

      expect(fetchBody()).toMatchObject({
        ip_address: '203.0.113.42',
        user_agent: 'Mozilla/5.0',
      });
    });
  });

  describe('authenticateWithRadarSmsChallenge', () => {
    it('sends a Radar SMS challenge authentication request', async () => {
      fetchOnce({ user: userFixture });

      const resp =
        await workos.userManagement.authenticateWithRadarSmsChallenge({
          clientId: 'proj_whatever',
          code: '123456',
          verificationId: 'verification_01ABC',
          phoneNumber: '+15551234567',
          pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
        });

      expect(fetchURL()).toContain('/user_management/authenticate');
      expect(fetchBody()).toEqual({
        client_id: 'proj_whatever',
        client_secret: 'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
        grant_type: 'urn:workos:oauth:grant-type:radar-sms-challenge:code',
        code: '123456',
        verification_id: 'verification_01ABC',
        phone_number: '+15551234567',
        pending_authentication_token: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
      });

      expect(resp).toMatchObject({
        user: {
          email: 'test01@example.com',
        },
      });
    });

    describe('when sealSession = true', () => {
      beforeEach(() => {
        fetchOnce({
          user: userFixture,
          access_token:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        });
      });

      describe('when the cookie password is undefined', () => {
        it('throws an error', async () => {
          await expect(
            workos.userManagement.authenticateWithRadarSmsChallenge({
              clientId: 'proj_whatever',
              code: '123456',
              verificationId: 'verification_01ABC',
              phoneNumber: '+15551234567',
              pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
              session: { sealSession: true },
            }),
          ).rejects.toThrow('Cookie password is required');
        });
      });

      describe('when successfully authenticated', () => {
        it('returns the sealed session data', async () => {
          const cookiePassword = 'alongcookiesecretmadefortestingsessions';

          const response =
            await workos.userManagement.authenticateWithRadarSmsChallenge({
              clientId: 'proj_whatever',
              code: '123456',
              verificationId: 'verification_01ABC',
              phoneNumber: '+15551234567',
              pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
              session: { sealSession: true, cookiePassword },
            });

          expect(response).toEqual({
            sealedSession: expect.any(String),
            accessToken: expect.any(String),
            authenticationMethod: undefined,
            impersonator: undefined,
            organizationId: undefined,
            refreshToken: undefined,
            user: expect.objectContaining({
              email: 'test01@example.com',
            }),
          });
        });
      });
    });
  });

  describe('authenticateWithRadarEmailChallenge', () => {
    it('sends a Radar email challenge authentication request', async () => {
      fetchOnce({ user: userFixture });

      const resp =
        await workos.userManagement.authenticateWithRadarEmailChallenge({
          clientId: 'proj_whatever',
          code: '123456',
          radarChallengeId: 'radar_challenge_01ABC',
          pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
        });

      expect(fetchURL()).toContain('/user_management/authenticate');
      expect(fetchBody()).toEqual({
        client_id: 'proj_whatever',
        client_secret: 'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
        grant_type: 'urn:workos:oauth:grant-type:radar-email-challenge:code',
        code: '123456',
        radar_challenge_id: 'radar_challenge_01ABC',
        pending_authentication_token: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
      });

      expect(resp).toMatchObject({
        user: {
          email: 'test01@example.com',
        },
      });
    });

    describe('when sealSession = true', () => {
      beforeEach(() => {
        fetchOnce({
          user: userFixture,
          access_token:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        });
      });

      describe('when the cookie password is undefined', () => {
        it('throws an error', async () => {
          await expect(
            workos.userManagement.authenticateWithRadarEmailChallenge({
              clientId: 'proj_whatever',
              code: '123456',
              radarChallengeId: 'radar_challenge_01ABC',
              pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
              session: { sealSession: true },
            }),
          ).rejects.toThrow('Cookie password is required');
        });
      });

      describe('when successfully authenticated', () => {
        it('returns the sealed session data', async () => {
          const cookiePassword = 'alongcookiesecretmadefortestingsessions';

          const response =
            await workos.userManagement.authenticateWithRadarEmailChallenge({
              clientId: 'proj_whatever',
              code: '123456',
              radarChallengeId: 'radar_challenge_01ABC',
              pendingAuthenticationToken: 'cTDQJTTkTkkVYxQUlKBIxEsFs',
              session: { sealSession: true, cookiePassword },
            });

          expect(response).toEqual({
            sealedSession: expect.any(String),
            accessToken: expect.any(String),
            authenticationMethod: undefined,
            impersonator: undefined,
            organizationId: undefined,
            refreshToken: undefined,
            user: expect.objectContaining({
              email: 'test01@example.com',
            }),
          });
        });
      });
    });
  });

  describe('authenticateWithSessionCookie', () => {
    const OLD_ENV = process.env;

    beforeEach(() => {
      process.env = { ...OLD_ENV };
      delete process.env.WORKOS_COOKIE_PASSWORD;
    });

    afterEach(() => {
      process.env = OLD_ENV;
    });
    beforeEach(() => {
      // Mock createRemoteJWKSet
      jest
        .mocked(jose.createRemoteJWKSet)
        .mockImplementation(
          (_url: URL, _options?: jose.RemoteJWKSetOptions) => {
            // This function simulates the token verification process
            const verifyFunction = (
              _protectedHeader: jose.JWSHeaderParameters,
              _token: jose.FlattenedJWSInput,
            ): Promise<any> => {
              return Promise.resolve({
                type: 'public',
              });
            };

            // Return an object that includes the verify function and the additional expected properties
            return {
              __call__: verifyFunction,
              coolingDown: false,
              fresh: false,
              reloading: false,
              reload: jest.fn().mockResolvedValue(undefined),
              jwks: () => undefined,
            } as unknown as ReturnType<typeof jose.createRemoteJWKSet>;
          },
        );
    });

    it('throws an error when the cookie password is undefined', async () => {
      await expect(
        workos.userManagement.authenticateWithSessionCookie({
          sessionData: 'session_cookie',
        }),
      ).rejects.toThrow('Cookie password is required');
    });

    it('returns authenticated = false when the session cookie is empty', async () => {
      await expect(
        workos.userManagement.authenticateWithSessionCookie({
          sessionData: '',
          cookiePassword: 'secret',
        }),
      ).resolves.toEqual({
        authenticated: false,
        reason: 'no_session_cookie_provided',
      });
    });

    it('returns authenticated = false when session cookie is invalid', async () => {
      await expect(
        workos.userManagement.authenticateWithSessionCookie({
          sessionData: 'thisisacookie',
          cookiePassword: 'secret',
        }),
      ).resolves.toEqual({
        authenticated: false,
        reason: 'invalid_session_cookie',
      });
    });

    it('returns authenticated = false when session cookie cannot be unsealed', async () => {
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

      await expect(
        workos.userManagement.authenticateWithSessionCookie({
          sessionData,
          cookiePassword: 'secretpasswordwhichisalsolongbutnottherightone',
        }),
      ).resolves.toEqual({
        authenticated: false,
        reason: 'invalid_session_cookie',
      });
    });

    it('returns authenticated = false when the JWT is invalid', async () => {
      jest.mocked(jose.jwtVerify).mockImplementationOnce(() => {
        // Simulate a jose JWT validation error with the expected code property
        const error = new Error('Invalid JWT');
        (error as Error & { code: string }).code = 'ERR_JWT_INVALID';
        throw error;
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

      await expect(
        workos.userManagement.authenticateWithSessionCookie({
          sessionData,
          cookiePassword,
        }),
      ).resolves.toEqual({ authenticated: false, reason: 'invalid_jwt' });
    });

    it.each([
      [
        'an agent access token',
        { sub: 'agent_01H5JQDV7R7ATEYZDEG0W5PRYS', sub_profile: 'ai_agent' },
      ],
      ['a widget session token', { sub_type: 'authkit' }],
    ])(
      'returns authenticated = false when the JWT is %s',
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

        await expect(
          workos.userManagement.authenticateWithSessionCookie({
            sessionData,
            cookiePassword,
          }),
        ).resolves.toEqual({ authenticated: false, reason: 'invalid_jwt' });
      },
    );

    it('rethrows non-JWT errors (e.g., network failures)', async () => {
      jest.mocked(jose.jwtVerify).mockImplementationOnce(() => {
        // Simulate a network error (no jose error code)
        throw new Error('Network error: JWKS fetch failed');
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

      await expect(
        workos.userManagement.authenticateWithSessionCookie({
          sessionData,
          cookiePassword,
        }),
      ).rejects.toThrow('Network error: JWKS fetch failed');
    });

    it('returns the JWT claims when provided a valid JWT', async () => {
      const cookiePassword = 'alongcookiesecretmadefortestingsessions';
      const accessToken =
        'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJhdXRoZW50aWNhdGVkIjp0cnVlLCJpbXBlcnNvbmF0b3IiOnsiZW1haWwiOiJhZG1pbkBleGFtcGxlLmNvbSIsInJlYXNvbiI6InRlc3QifSwic2lkIjoic2Vzc2lvbl8xMjMiLCJvcmdfaWQiOiJvcmdfMTIzIiwicm9sZSI6Im1lbWJlciIsInBlcm1pc3Npb25zIjpbInBvc3RzOmNyZWF0ZSIsInBvc3RzOmRlbGV0ZSJdLCJlbnRpdGxlbWVudHMiOlsiYXVkaXQtbG9ncyJdLCJmZWF0dXJlX2ZsYWdzIjpbImRhcmstbW9kZSIsImJldGEtZmVhdHVyZXMiXSwidXNlciI6eyJvYmplY3QiOiJ1c2VyIiwiaWQiOiJ1c2VyXzAxSDVKUURWN1I3QVRFWVpERUcwVzVQUllTIiwiZW1haWwiOiJ0ZXN0QGV4YW1wbGUuY29tIn19.YVNjR8S2xGn2jAoLuEcBQNJ1_xY3OzjRE1-BK0zjfQE';

      jest
        .mocked(jose.jwtVerify)
        .mockResolvedValue(verifiedAccessToken(accessToken));

      const sessionData = await sealData(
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

      await expect(
        workos.userManagement.authenticateWithSessionCookie({
          sessionData,
          cookiePassword,
        }),
      ).resolves.toEqual({
        authenticated: true,
        sessionId: 'session_123',
        organizationId: 'org_123',
        role: 'member',
        permissions: ['posts:create', 'posts:delete'],
        entitlements: ['audit-logs'],
        featureFlags: ['dark-mode', 'beta-features'],
        user: expect.objectContaining({
          email: 'test@example.com',
        }),
        accessToken,
      });
    });

    it('returns the JWT claims when provided a valid JWT with multiple roles', async () => {
      const cookiePassword = 'alongcookiesecretmadefortestingsessions';
      const accessToken =
        'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJhdXRoZW50aWNhdGVkIjp0cnVlLCJpbXBlcnNvbmF0b3IiOnsiZW1haWwiOiJhZG1pbkBleGFtcGxlLmNvbSIsInJlYXNvbiI6InRlc3QifSwic2lkIjoic2Vzc2lvbl8xMjMiLCJvcmdfaWQiOiJvcmdfMTIzIiwicm9sZSI6ImFkbWluIiwicm9sZXMiOlsiYWRtaW4iLCJtZW1iZXIiXSwicGVybWlzc2lvbnMiOlsicG9zdHM6Y3JlYXRlIiwicG9zdHM6ZGVsZXRlIl0sImVudGl0bGVtZW50cyI6WyJhdWRpdC1sb2dzIl0sImZlYXR1cmVfZmxhZ3MiOlsiZGFyay1tb2RlIiwiYmV0YS1mZWF0dXJlcyJdLCJ1c2VyIjp7Im9iamVjdCI6InVzZXIiLCJpZCI6InVzZXJfMDFINUpRRFY3UjdBVEVZWkRFRzBXNVBSWVMiLCJlbWFpbCI6InRlc3RAZXhhbXBsZS5jb20ifX0.hsMptIB7PmbF5pxxtgTtCdUyOAhA11ZIAP-JY5zU5fE';

      jest
        .mocked(jose.jwtVerify)
        .mockResolvedValue(verifiedAccessToken(accessToken));

      const sessionData = await sealData(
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

      await expect(
        workos.userManagement.authenticateWithSessionCookie({
          sessionData,
          cookiePassword,
        }),
      ).resolves.toEqual({
        authenticated: true,
        sessionId: 'session_123',
        organizationId: 'org_123',
        role: 'admin',
        roles: ['admin', 'member'],
        permissions: ['posts:create', 'posts:delete'],
        entitlements: ['audit-logs'],
        featureFlags: ['dark-mode', 'beta-features'],
        user: expect.objectContaining({
          email: 'test@example.com',
        }),
        accessToken,
      });
    });

    describe('issuer validation', () => {
      const cookiePassword = 'alongcookiesecretmadefortestingsessions';
      const accessToken =
        'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJhdXRoZW50aWNhdGVkIjp0cnVlLCJpbXBlcnNvbmF0b3IiOnsiZW1haWwiOiJhZG1pbkBleGFtcGxlLmNvbSIsInJlYXNvbiI6InRlc3QifSwic2lkIjoic2Vzc2lvbl8xMjMiLCJvcmdfaWQiOiJvcmdfMTIzIiwicm9sZSI6Im1lbWJlciIsInBlcm1pc3Npb25zIjpbInBvc3RzOmNyZWF0ZSIsInBvc3RzOmRlbGV0ZSJdLCJlbnRpdGxlbWVudHMiOlsiYXVkaXQtbG9ncyJdLCJmZWF0dXJlX2ZsYWdzIjpbImRhcmstbW9kZSIsImJldGEtZmVhdHVyZXMiXSwidXNlciI6eyJvYmplY3QiOiJ1c2VyIiwiaWQiOiJ1c2VyXzAxSDVKUURWN1I3QVRFWVpERUcwVzVQUllTIiwiZW1haWwiOiJ0ZXN0QGV4YW1wbGUuY29tIn19.YVNjR8S2xGn2jAoLuEcBQNJ1_xY3OzjRE1-BK0zjfQE';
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
        await workos.userManagement.authenticateWithSessionCookie({
          sessionData,
          cookiePassword,
        });

        expect(jose.jwtVerify).toHaveBeenCalledTimes(1);
        expect(jose.jwtVerify).toHaveBeenCalledWith(
          accessToken,
          expect.anything(),
          undefined,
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

        await workosWithIssuer.userManagement.authenticateWithSessionCookie({
          sessionData,
          cookiePassword,
        });

        expect(jose.jwtVerify).toHaveBeenCalledTimes(1);
        expect(jose.jwtVerify).toHaveBeenCalledWith(
          accessToken,
          expect.anything(),
          { issuer: 'https://auth.example.com' },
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

        await workosWithIssuer.userManagement.authenticateWithSessionCookie({
          sessionData,
          cookiePassword,
        });

        expect(jose.jwtVerify).toHaveBeenCalledTimes(1);
        expect(jose.jwtVerify).toHaveBeenCalledWith(
          accessToken,
          expect.anything(),
          { issuer: ['https://auth.example.com', 'https://api.workos.com'] },
        );
      });

      it('validates the issuer claim when clientId comes from WORKOS_CLIENT_ID', async () => {
        const OLD_ENV = process.env;
        process.env = { ...OLD_ENV, WORKOS_CLIENT_ID: 'client_from_env' };

        try {
          const workosWithIssuer = new WorkOS(
            'sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
            { issuer: 'https://auth.example.com' },
          );

          expect(workosWithIssuer.userManagement.clientId).toBe(
            'client_from_env',
          );

          await workosWithIssuer.userManagement.authenticateWithSessionCookie({
            sessionData,
            cookiePassword,
          });

          expect(jose.jwtVerify).toHaveBeenCalledTimes(1);
          expect(jose.jwtVerify).toHaveBeenCalledWith(
            accessToken,
            expect.anything(),
            { issuer: 'https://auth.example.com' },
          );
        } finally {
          process.env = OLD_ENV;
        }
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

        await expect(
          workosWithIssuer.userManagement.authenticateWithSessionCookie({
            sessionData,
            cookiePassword,
          }),
        ).resolves.toEqual({
          authenticated: false,
          reason: 'invalid_jwt',
        });
      });
    });
  });

  describe('verifyAccessToken', () => {
    const accessToken = 'eyJhbGciOiJSUzI1NiJ9.e30.signature';

    beforeEach(() => {
      jest
        .mocked(jose.createRemoteJWKSet)
        .mockReturnValue(
          {} as unknown as ReturnType<typeof jose.createRemoteJWKSet>,
        );
    });

    it('returns the claims of a valid access token', async () => {
      const payload = {
        iss: 'https://api.workos.com/user_management/proj_123',
        sub: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        sid: 'session_123',
        org_id: 'org_123',
        role: 'member',
        permissions: ['posts:create'],
        exp: 1735684500,
        iat: 1735683600,
        auth_time: 1735683600,
      };
      jest
        .mocked(jose.jwtVerify)
        .mockResolvedValue({ payload } as unknown as jose.JWTVerifyResult &
          jose.ResolvedKey);

      await expect(
        workos.userManagement.verifyAccessToken(accessToken),
      ).resolves.toEqual(payload);
      expect(jose.jwtVerify).toHaveBeenCalledWith(
        accessToken,
        expect.anything(),
        undefined,
      );
    });

    it('enforces the configured issuer', async () => {
      const workosWithIssuer = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
        clientId: 'proj_123',
        issuer: 'https://auth.example.com',
      });
      jest
        .mocked(jose.jwtVerify)
        .mockResolvedValue({ payload: {} } as unknown as jose.JWTVerifyResult &
          jose.ResolvedKey);

      await workosWithIssuer.userManagement.verifyAccessToken(accessToken);

      expect(jose.jwtVerify).toHaveBeenCalledWith(
        accessToken,
        expect.anything(),
        { issuer: 'https://auth.example.com' },
      );
    });

    describe('token family checks', () => {
      const userClaims = {
        iss: 'https://api.workos.com/user_management/proj_123',
        sub: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        sid: 'session_123',
        exp: 1735684500,
        iat: 1735683600,
        auth_time: 1735683600,
      };

      const verifyPayload = (payload: Record<string, unknown>) => {
        jest
          .mocked(jose.jwtVerify)
          .mockResolvedValue({ payload } as unknown as jose.JWTVerifyResult &
            jose.ResolvedKey);
        return workos.userManagement.verifyAccessToken(accessToken);
      };

      it('accepts a token that classifies its subject as a user', async () => {
        const payload = { ...userClaims, sub_profile: 'user' };

        await expect(verifyPayload(payload)).resolves.toEqual(payload);
      });

      it('returns null when the token lacks sid', async () => {
        const { sid: _sid, ...payload } = userClaims;

        await expect(verifyPayload(payload)).resolves.toBeNull();
      });

      it('returns null when the token lacks auth_time', async () => {
        const { auth_time: _authTime, ...payload } = userClaims;

        await expect(verifyPayload(payload)).resolves.toBeNull();
      });

      it('returns null for an agent access token', async () => {
        await expect(
          verifyPayload({
            ...userClaims,
            sub: 'agent_instance_01H5JQDV7R7ATEYZDEG0W5PRYS',
            sub_profile: 'ai_agent',
          }),
        ).resolves.toBeNull();
      });

      it('returns null for a widget session token', async () => {
        await expect(
          verifyPayload({ ...userClaims, sub_type: 'authkit' }),
        ).resolves.toBeNull();
      });
    });

    it('returns null when the token fails verification', async () => {
      jest.mocked(jose.jwtVerify).mockImplementationOnce(() => {
        const error = new Error('"exp" claim timestamp check failed');
        (error as Error & { code: string }).code = 'ERR_JWT_EXPIRED';
        throw error;
      });

      await expect(
        workos.userManagement.verifyAccessToken(accessToken),
      ).resolves.toBeNull();
    });

    it('rethrows errors that are not JWT validation failures', async () => {
      jest.mocked(jose.jwtVerify).mockImplementationOnce(() => {
        throw new Error('Network error: JWKS fetch failed');
      });

      await expect(
        workos.userManagement.verifyAccessToken(accessToken),
      ).rejects.toThrow('Network error: JWKS fetch failed');
    });

    it('throws when no client ID is configured', async () => {
      const workosNoClientId = new WorkOS('sk_test_no_client_id');

      await expect(
        workosNoClientId.userManagement.verifyAccessToken(accessToken),
      ).rejects.toThrow('Must provide clientId to initialize JWKS');
    });

    describe('with signed tokens', () => {
      const { jwtVerify } = jest.requireActual<typeof jose>('jose');
      const issuer = 'https://auth.example.com';
      const kid = 'key_01';
      const claims = {
        sub: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        sid: 'session_123',
        org_id: 'org_123',
        auth_time: 1735683600,
      };

      type PrivateKey = Awaited<
        ReturnType<typeof jose.generateKeyPair>
      >['privateKey'];
      let privateKey: PrivateKey;
      let otherPrivateKey: PrivateKey;
      let primaryJwk: jose.JWK;
      let otherJwk: jose.JWK;
      let jwks: ReturnType<typeof jose.createLocalJWKSet>;
      let workosWithKeys: WorkOS;

      const sign = (
        key: PrivateKey | Uint8Array,
        header: jose.JWTHeaderParameters,
        tokenIssuer = issuer,
      ) =>
        new jose.SignJWT(claims)
          .setProtectedHeader(header)
          .setIssuer(tokenIssuer)
          .setIssuedAt()
          .setExpirationTime('1h')
          .sign(key);

      beforeAll(async () => {
        const [primary, other] = await Promise.all([
          jose.generateKeyPair('RS256'),
          jose.generateKeyPair('RS256'),
        ]);
        privateKey = primary.privateKey;
        otherPrivateKey = other.privateKey;
        primaryJwk = {
          ...(await jose.exportJWK(primary.publicKey)),
          kid,
          alg: 'RS256',
        };
        otherJwk = {
          ...(await jose.exportJWK(other.publicKey)),
          kid: 'key_02',
          alg: 'RS256',
        };
        jwks = jose.createLocalJWKSet({ keys: [primaryJwk] });
      });

      beforeEach(() => {
        // Verify for real against a local JWKS standing in for the remote one.
        jest.mocked(jose.jwtVerify).mockImplementation(jwtVerify);
        jest
          .mocked(jose.createRemoteJWKSet)
          .mockReturnValue(
            jwks as unknown as ReturnType<typeof jose.createRemoteJWKSet>,
          );
        workosWithKeys = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
          clientId: 'proj_123',
          issuer,
        });
      });

      it('returns the claims of a token signed by the environment', async () => {
        const token = await sign(privateKey, { alg: 'RS256', kid });

        await expect(
          workosWithKeys.userManagement.verifyAccessToken(token),
        ).resolves.toMatchObject({
          ...claims,
          iss: issuer,
          exp: expect.any(Number),
          iat: expect.any(Number),
        });
      });

      it('returns null for a token signed by a key the JWKS does not have', async () => {
        const token = await sign(otherPrivateKey, {
          alg: 'RS256',
          kid: 'key_02',
        });

        await expect(
          workosWithKeys.userManagement.verifyAccessToken(token),
        ).resolves.toBeNull();
      });

      it('returns null for a token whose signature does not verify', async () => {
        const token = await sign(otherPrivateKey, { alg: 'RS256' });

        await expect(
          workosWithKeys.userManagement.verifyAccessToken(token),
        ).resolves.toBeNull();
      });

      it('returns null for a token signed with a shared secret', async () => {
        const token = await sign(new TextEncoder().encode('shared-secret'), {
          alg: 'HS256',
        });

        await expect(
          workosWithKeys.userManagement.verifyAccessToken(token),
        ).resolves.toBeNull();
      });

      it('returns null for an unsigned token', async () => {
        const encode = (value: object) =>
          jose.base64url.encode(JSON.stringify(value));
        const token = `${encode({ alg: 'none' })}.${encode({
          ...claims,
          iss: issuer,
          exp: Math.floor(Date.now() / 1000) + 3600,
        })}.`;

        await expect(
          workosWithKeys.userManagement.verifyAccessToken(token),
        ).resolves.toBeNull();
      });

      it('returns null for a token from another issuer', async () => {
        const token = await sign(
          privateKey,
          { alg: 'RS256', kid },
          'https://auth.other.example.com',
        );

        await expect(
          workosWithKeys.userManagement.verifyAccessToken(token),
        ).resolves.toBeNull();
      });

      describe('when the JWKS holds more than one key', () => {
        beforeEach(() => {
          // A JWKS mid-rotation: both keys are active.
          const rotatingJwks = jose.createLocalJWKSet({
            keys: [primaryJwk, otherJwk],
          });
          jest
            .mocked(jose.createRemoteJWKSet)
            .mockReturnValue(
              rotatingJwks as unknown as ReturnType<
                typeof jose.createRemoteJWKSet
              >,
            );
        });

        it('returns the claims of a token signed with either key', async () => {
          const token = await sign(otherPrivateKey, {
            alg: 'RS256',
            kid: 'key_02',
          });

          await expect(
            workosWithKeys.userManagement.verifyAccessToken(token),
          ).resolves.toMatchObject({ ...claims, iss: issuer });
        });

        it('returns null for a token without a kid', async () => {
          const token = await sign(privateKey, { alg: 'RS256' });

          await expect(
            workosWithKeys.userManagement.verifyAccessToken(token),
          ).resolves.toBeNull();
        });
      });

      describe('when the JWKS mixes RS256, EC, Ed25519, and post-quantum keys', () => {
        const keyEntries = new Map<
          string,
          { alg: string; kid: string; privateKey: PrivateKey; jwk: jose.JWK }
        >();
        let rsaNoAlgPrivateKey: PrivateKey;
        let mlDsaPrivateKey: PrivateKey | undefined;
        let mixedJwks: ReturnType<typeof jose.createLocalJWKSet>;
        // WebCrypto has ML-DSA from Node 24.7.0.
        const [nodeMajor, nodeMinor] = process.versions.node
          .split('.')
          .map(Number);
        const runtimeHasMlDsa =
          nodeMajor > 24 || (nodeMajor === 24 && nodeMinor >= 7);

        beforeAll(async () => {
          const specs = [
            { alg: 'RS256', kid: 'mixed-rs256' },
            { alg: 'ES256', kid: 'mixed-es256' },
            { alg: 'ES384', kid: 'mixed-es384' },
            { alg: 'ES512', kid: 'mixed-es512' },
            { alg: 'EdDSA', kid: 'mixed-eddsa' },
            { alg: 'Ed25519', kid: 'mixed-ed25519' },
          ];
          for (const { alg, kid: entryKid } of specs) {
            const pair = await jose.generateKeyPair(alg);
            keyEntries.set(alg, {
              alg,
              kid: entryKid,
              privateKey: pair.privateKey,
              jwk: {
                ...(await jose.exportJWK(pair.publicKey)),
                kid: entryKid,
                alg,
                use: 'sig',
              },
            });
          }

          const rsaNoAlg = await jose.generateKeyPair('PS256');
          rsaNoAlgPrivateKey = rsaNoAlg.privateKey;
          const rsaNoAlgJwk: jose.JWK = {
            ...(await jose.exportJWK(rsaNoAlg.publicKey)),
            kid: 'mixed-rsa-no-alg',
            use: 'sig',
          };

          let mlDsaJwk: jose.JWK | undefined;
          if (runtimeHasMlDsa) {
            const mlDsa = await jose.generateKeyPair('ML-DSA-65');
            mlDsaPrivateKey = mlDsa.privateKey;
            mlDsaJwk = {
              ...(await jose.exportJWK(mlDsa.publicKey)),
              kid: 'mixed-ml-dsa-65',
              alg: 'ML-DSA-65',
              use: 'sig',
            };
          }

          mixedJwks = jose.createLocalJWKSet({
            keys: [
              ...Array.from(keyEntries.values(), (entry) => entry.jwk),
              rsaNoAlgJwk,
              // The same RSA key pinned to RS256 by its JWK `alg`.
              { ...rsaNoAlgJwk, kid: 'mixed-rsa-pinned-rs256', alg: 'RS256' },
              ...(mlDsaJwk ? [mlDsaJwk] : []),
              // Include a future post-quantum key to ensure mixed JWKS parsing does not fail.
              {
                kty: 'AKP',
                alg: 'ML-DSA-87',
                kid: 'mixed-future-pq',
                use: 'sig',
                pub: 'AAAA',
              } as jose.JWK,
            ],
          });
        });

        beforeEach(() => {
          jest
            .mocked(jose.createRemoteJWKSet)
            .mockReturnValue(
              mixedJwks as unknown as ReturnType<
                typeof jose.createRemoteJWKSet
              >,
            );
        });

        it.each(['RS256', 'ES256', 'ES384', 'ES512', 'EdDSA', 'Ed25519'])(
          'verifies %s tokens alongside non-RSA and PQ keys',
          async (alg) => {
            const entry = keyEntries.get(alg)!;
            const token = await sign(entry.privateKey, {
              alg: entry.alg,
              kid: entry.kid,
            });

            await expect(
              workosWithKeys.userManagement.verifyAccessToken(token),
            ).resolves.toMatchObject({ ...claims, iss: issuer });
          },
        );

        it('verifies PS256 tokens signed by an RSA JWK without alg', async () => {
          const token = await sign(rsaNoAlgPrivateKey, {
            alg: 'PS256',
            kid: 'mixed-rsa-no-alg',
          });

          await expect(
            workosWithKeys.userManagement.verifyAccessToken(token),
          ).resolves.toMatchObject({ ...claims, iss: issuer });
        });

        it('returns null for a PS256 token when the matching RSA JWK pins alg to RS256', async () => {
          // A JWK's `alg` pins the key to one algorithm (ERR_JWKS_NO_MATCHING_KEY),
          // which lets WorkOS restrict algorithms per key without an SDK allowlist.
          const token = await sign(rsaNoAlgPrivateKey, {
            alg: 'PS256',
            kid: 'mixed-rsa-pinned-rs256',
          });

          await expect(
            workosWithKeys.userManagement.verifyAccessToken(token),
          ).resolves.toBeNull();
        });

        (runtimeHasMlDsa ? describe : describe.skip)(
          'on runtimes with ML-DSA',
          () => {
            it('verifies ML-DSA-65 tokens', async () => {
              const token = await sign(mlDsaPrivateKey!, {
                alg: 'ML-DSA-65',
                kid: 'mixed-ml-dsa-65',
              });

              await expect(
                workosWithKeys.userManagement.verifyAccessToken(token),
              ).resolves.toMatchObject({ ...claims, iss: issuer });
            });
          },
        );

        (runtimeHasMlDsa ? describe.skip : describe)(
          'on runtimes without ML-DSA',
          () => {
            it('propagates the WebCrypto error for ML-DSA tokens', async () => {
              // Not a jose validation error, so it propagates instead of reading as an invalid token.
              const encode = (value: object) =>
                jose.base64url.encode(JSON.stringify(value));
              const token = `${encode({ alg: 'ML-DSA-87', kid: 'mixed-future-pq' })}.${encode(
                {
                  ...claims,
                  iss: issuer,
                  exp: Math.floor(Date.now() / 1000) + 3600,
                },
              )}.AAAA`;

              await expect(
                workosWithKeys.userManagement.verifyAccessToken(token),
              ).rejects.toMatchObject({ name: 'NotSupportedError' });
            });
          },
        );
      });

      it('rethrows when the JWKS cannot be fetched', async () => {
        jest.mocked(jose.createRemoteJWKSet).mockReturnValue((() => {
          throw new jose.errors.JWKSTimeout();
        }) as unknown as ReturnType<typeof jose.createRemoteJWKSet>);
        const token = await sign(privateKey, { alg: 'RS256', kid });

        await expect(
          workosWithKeys.userManagement.verifyAccessToken(token),
        ).rejects.toThrow(jose.errors.JWKSTimeout);
      });
    });
  });

  describe('getSessionFromCookie', () => {
    const OLD_ENV = process.env;

    beforeEach(() => {
      process.env = { ...OLD_ENV };
      delete process.env.WORKOS_COOKIE_PASSWORD;
    });

    afterEach(() => {
      process.env = OLD_ENV;
    });
    it('throws an error when the cookie password is undefined', async () => {
      await expect(
        workos.userManagement.getSessionFromCookie({
          sessionData: 'session_cookie',
        }),
      ).rejects.toThrow('Cookie password is required');
    });

    it('returns undefined when the session cookie cannot be unsealed', async () => {
      await expect(
        workos.userManagement.getSessionFromCookie({
          sessionData: '',
          cookiePassword: 'secret',
        }),
      ).resolves.toBeUndefined();
    });

    it('returns the unsealed session cookie data when provided a valid session cookie', async () => {
      const cookiePassword = 'alongcookiesecretmadefortestingsessions';
      const sessionCookieData = {
        accessToken:
          'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJzdWIiOiAiMTIzNDU2Nzg5MCIsCiAgIm5hbWUiOiAiSm9obiBEb2UiLAogICJpYXQiOiAxNTE2MjM5MDIyLAogICJzaWQiOiAic2Vzc2lvbl8xMjMiLAogICJvcmdfaWQiOiAib3JnXzEyMyIsCiAgInJvbGUiOiAibWVtYmVyIiwKICAicGVybWlzc2lvbnMiOiBbInBvc3RzOmNyZWF0ZSIsICJwb3N0czpkZWxldGUiXQp9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        refreshToken: 'def456',
        user: {
          object: 'user',
          id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
          email: 'test@example.com',
          createdAt: '2023-07-18T02:07:19.911Z',
          updatedAt: '2023-07-18T02:07:19.911Z',
        },
      };
      const sessionData = await sealData(sessionCookieData, {
        password: cookiePassword,
      });

      // Timestamps round-trip through the sealed cookie as strings and are
      // revived to `Date` on the way out.
      await expect(
        workos.userManagement.getSessionFromCookie({
          sessionData,
          cookiePassword,
        }),
      ).resolves.toEqual({
        ...sessionCookieData,
        user: {
          ...sessionCookieData.user,
          createdAt: new Date('2023-07-18T02:07:19.911Z'),
          updatedAt: new Date('2023-07-18T02:07:19.911Z'),
          lastSignInAt: null,
        },
      });
    });
  });

  describe('getAuthorizationUrl', () => {
    describe('with a screenHint', () => {
      it('generates an authorize url with a screenHint', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const url = workos.userManagement.getAuthorizationUrl({
          provider: 'authkit',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          screenHint: 'sign-up',
          state: 'test-state',
        });

        expect(url).toContain('screen_hint=sign-up');
      });
    });

    describe('with an invitationToken', () => {
      it('generates an authorize url with the invitation_token', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const url = workos.userManagement.getAuthorizationUrl({
          provider: 'authkit',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          invitationToken: 'invitation_token_123',
        });

        expect(url).toContain('invitation_token=invitation_token_123');
      });
    });

    describe('with no custom api hostname', () => {
      it('generates an authorize url with the default api hostname', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const url = workos.userManagement.getAuthorizationUrl({
          provider: 'GoogleOAuth',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          state: 'test-state',
        });

        expect(url).toContain(
          'https://api.workos.com/user_management/authorize',
        );
      });
    });

    describe('with no domain or provider', () => {
      it('throws an error for incomplete arguments', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        expect(() =>
          workos.userManagement.getAuthorizationUrl({
            clientId: 'proj_123',
            redirectUri: 'example.com/auth/workos/callback',
          }),
        ).toThrow(
          `Incomplete arguments. Need to specify either a 'connectionId', 'organizationId', or 'provider'.`,
        );
      });
    });

    describe('with a provider', () => {
      it('generates an authorize url with the provider', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const url = workos.userManagement.getAuthorizationUrl({
          provider: 'GoogleOAuth',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          state: 'test-state',
        });

        expect(url).toContain('provider=GoogleOAuth');
      });

      describe('with providerScopes', () => {
        it('generates an authorize url that includes the specified scopes', () => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

          const url = workos.userManagement.getAuthorizationUrl({
            provider: 'GoogleOAuth',
            providerScopes: [
              'https://www.googleapis.com/auth/calendar',
              'https://www.googleapis.com/auth/admin.directory.group',
            ],
            clientId: 'proj_123',
            redirectUri: 'example.com/auth/workos/callback',
            state: 'test-state',
          });

          expect(url).toContain('provider_scopes');
        });

        describe('with providerQueryParams', () => {
          it('generates an authorize url that includes the specified query params', () => {
            const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

            const url = workos.userManagement.getAuthorizationUrl({
              provider: 'GoogleOAuth',
              clientId: 'proj_123',
              redirectUri: 'example.com/auth/workos/callback',
              providerQueryParams: {
                foo: 'bar',
                baz: 123,
                bool: true,
              },
              state: 'test-state',
            });
            expect(url).toContain('provider_query_params');
          });
        });
      });
    });

    describe('with a connectionId', () => {
      it('generates an authorize url with the connection', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const url = workos.userManagement.getAuthorizationUrl({
          connectionId: 'connection_123',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          state: 'test-state',
        });

        expect(url).toContain('connection_id=connection_123');
      });

      describe('with providerScopes', () => {
        it('generates an authorize url that includes the specified scopes', () => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

          const url = workos.userManagement.getAuthorizationUrl({
            connectionId: 'connection_123',
            providerScopes: ['read_api', 'read_repository'],
            clientId: 'proj_123',
            redirectUri: 'example.com/auth/workos/callback',
            state: 'test-state',
          });

          expect(url).toContain('provider_scopes');
        });
      });
    });

    describe('with an organizationId', () => {
      it('generates an authorization URL with the organization', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const url = workos.userManagement.getAuthorizationUrl({
          organizationId: 'organization_123',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          state: 'test-state',
        });

        expect(url).toContain('organization_id=organization_123');
      });
    });

    describe('with a custom api hostname', () => {
      it('generates an authorize url with the custom api hostname', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
          apiHostname: 'api.workos.dev',
        });

        const url = workos.userManagement.getAuthorizationUrl({
          organizationId: 'organization_123',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          state: 'test-state',
        });

        expect(url).toContain(
          'https://api.workos.dev/user_management/authorize',
        );
      });
    });

    describe('with state', () => {
      it('generates an authorize url with the provided state', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const url = workos.userManagement.getAuthorizationUrl({
          organizationId: 'organization_123',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          state: 'custom state',
        });

        expect(url).toContain('state=custom+state');
      });
    });

    describe('with claimNonce', () => {
      it('generates an authorize url with the provided claim nonce', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const url = workos.userManagement.getAuthorizationUrl({
          claimNonce: 'nonce_123',
          connectionId: 'connection_123',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          state: 'custom state',
        });

        expect(url).toContain('claim_nonce=nonce_123');
      });
    });

    describe('with domainHint', () => {
      it('generates an authorize url with the provided domain hint', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const url = workos.userManagement.getAuthorizationUrl({
          domainHint: 'example.com',
          connectionId: 'connection_123',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          state: 'custom state',
        });

        expect(url).toContain('domain_hint=example.com');
      });
    });

    describe('with loginHint', () => {
      it('generates an authorize url with the provided login hint', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const url = workos.userManagement.getAuthorizationUrl({
          loginHint: 'foo@workos.com',
          connectionId: 'connection_123',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          state: 'custom state',
        });

        expect(url).toContain('login_hint=foo%40workos.com');
      });
    });

    describe('with maxAge', () => {
      it('generates an authorize url with the provided max age', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const url = workos.userManagement.getAuthorizationUrl({
          maxAge: 3600,
          connectionId: 'connection_123',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          state: 'custom state',
        });

        expect(url).toContain('max_age=3600');
      });
    });

    describe('with prompt', () => {
      it('generates an authorize url with the provided prompt', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const url = workos.userManagement.getAuthorizationUrl({
          prompt: 'login',
          connectionId: 'connection_123',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          state: 'custom state',
        });

        expect(url).toContain('prompt=login');
      });

      it('generates an authorize url with consent prompt', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const url = workos.userManagement.getAuthorizationUrl({
          prompt: 'consent',
          provider: 'GoogleOAuth',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          state: 'test-state',
        });

        expect(url).toContain('prompt=consent');
      });
    });

    describe('with PKCE parameters (manual)', () => {
      it('includes codeChallenge and codeChallengeMethod in URL', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const url = workos.userManagement.getAuthorizationUrl({
          provider: 'authkit',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          state: 'test-state',
          codeChallenge: 'test-challenge',
          codeChallengeMethod: 'S256',
        });

        expect(url).toContain('code_challenge=test-challenge');
        expect(url).toContain('code_challenge_method=S256');
      });
    });
  });

  describe('getAuthorizationUrlWithPKCE', () => {
    let publicWorkos: WorkOS;
    let originalApiKey: string | undefined;

    beforeEach(() => {
      originalApiKey = process.env.WORKOS_API_KEY;
      delete process.env.WORKOS_API_KEY;
      publicWorkos = new WorkOS({ clientId: 'proj_123' });
    });

    afterEach(() => {
      if (originalApiKey) {
        process.env.WORKOS_API_KEY = originalApiKey;
      }
    });

    it('generates PKCE parameters and returns codeVerifier', async () => {
      const result =
        await publicWorkos.userManagement.getAuthorizationUrlWithPKCE({
          provider: 'authkit',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
        });

      expect(result.codeVerifier).toBeDefined();
      expect(result.codeVerifier.length).toBeGreaterThanOrEqual(43);
      expect(result.url).toContain('code_challenge=');
      expect(result.url).toContain('code_challenge_method=S256');
    });

    it('auto-generates state parameter', async () => {
      const result =
        await publicWorkos.userManagement.getAuthorizationUrlWithPKCE({
          provider: 'authkit',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
        });

      expect(result.state).toBeDefined();
      expect(result.state.length).toBeGreaterThanOrEqual(43);
      expect(result.url).toContain('state=');
    });

    it('includes all standard URL parameters', async () => {
      const result =
        await publicWorkos.userManagement.getAuthorizationUrlWithPKCE({
          provider: 'authkit',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          screenHint: 'sign-up',
          loginHint: 'test@example.com',
          domainHint: 'example.com',
        });

      expect(result.url).toContain('provider=authkit');
      expect(result.url).toContain('screen_hint=sign-up');
      expect(result.url).toContain('login_hint=test%40example.com');
      expect(result.url).toContain('domain_hint=example.com');
    });

    it('includes max age when provided', async () => {
      const result =
        await publicWorkos.userManagement.getAuthorizationUrlWithPKCE({
          provider: 'authkit',
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
          maxAge: 3600,
        });

      expect(result.url).toContain('max_age=3600');
    });

    it('throws error when missing provider/connection/organization', async () => {
      await expect(
        publicWorkos.userManagement.getAuthorizationUrlWithPKCE({
          clientId: 'proj_123',
          redirectUri: 'example.com/auth/workos/callback',
        }),
      ).rejects.toThrow(
        `Incomplete arguments. Need to specify either a 'connectionId', 'organizationId', or 'provider'.`,
      );
    });

    it('uses clientId from constructor when not provided in options', async () => {
      const result =
        await publicWorkos.userManagement.getAuthorizationUrlWithPKCE({
          provider: 'authkit',
          redirectUri: 'example.com/auth/workos/callback',
        });

      expect(result.url).toContain('client_id=proj_123');
    });

    it('throws error when clientId not provided anywhere', async () => {
      // Use confidential client (API key) without clientId to test the error
      const workosNoClientId = new WorkOS('sk_test_no_client_id');
      await expect(
        workosNoClientId.userManagement.getAuthorizationUrlWithPKCE({
          provider: 'authkit',
          redirectUri: 'example.com/auth/workos/callback',
        }),
      ).rejects.toThrow(
        'clientId is required. Provide it in method options or when initializing WorkOS.',
      );
    });
  });

  describe('getLogoutUrl', () => {
    it('returns a logout url', () => {
      const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

      const url = workos.userManagement.getLogoutUrl({
        sessionId: '123456',
      });

      expect(url).toBe(
        'https://api.workos.com/user_management/sessions/logout?session_id=123456',
      );
    });

    describe('when a `returnTo` is given', () => {
      it('includes a `return_to` in the URL', () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const url = workos.userManagement.getLogoutUrl({
          sessionId: '123456',
          returnTo: 'https://your-app.com/signed-out',
        });

        expect(url).toBe(
          'https://api.workos.com/user_management/sessions/logout?session_id=123456&return_to=https%3A%2F%2Fyour-app.com%2Fsigned-out',
        );
      });
    });
  });

  describe('getJwksUrl', () => {
    it('returns the jwks url', () => {
      const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

      const url = workos.userManagement.getJwksUrl('client_whatever');

      expect(url).toBe('https://api.workos.com/sso/jwks/client_whatever');
    });

    it('throws an error if the clientId is blank', () => {
      const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

      expect(() => {
        workos.userManagement.getJwksUrl('');
      }).toThrow(TypeError);
    });
  });
});
