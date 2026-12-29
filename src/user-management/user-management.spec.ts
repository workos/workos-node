import fetch from 'jest-fetch-mock';
import {
  fetchBody,
  fetchHeaders,
  fetchMethod,
  fetchOnce,
  fetchSearchParams,
  fetchURL,
} from '../common/utils/test-utils';
import { WorkOS } from '../workos';
import deactivateOrganizationMembershipsFixture from './fixtures/deactivate-organization-membership.json';
import emailVerificationFixture from './fixtures/email_verification.json';
import listGroupsFixture from '../groups/fixtures/list-groups.json';
import invitationFixture from './fixtures/invitation.json';
import listInvitationsFixture from './fixtures/list-invitations.json';
import listOrganizationMembershipsFixture from './fixtures/list-organization-memberships.json';
import listSessionsFixture from './fixtures/list-sessions.json';
import listAuthorizedApplicationsFixture from './fixtures/list-authorized-applications.json';
import listUserApiKeysFixture from './fixtures/list-user-api-keys.json';
import listUsersFixture from './fixtures/list-users.json';
import magicAuthFixture from './fixtures/magic_auth.json';
import organizationMembershipFixture from './fixtures/organization-membership.json';
import passwordResetFixture from './fixtures/password_reset.json';
import userFixture from './fixtures/user.json';
import createUserApiKeyFixture from './fixtures/create-user-api-key.json';
import identityFixture from './fixtures/identity.json';
import waitlistFixture from './fixtures/waitlist.json';
import listWaitlistsFixture from './fixtures/list-waitlists.json';
import waitlistEntryFixture from './fixtures/waitlist-entry.json';
import listWaitlistEntriesFixture from './fixtures/list-waitlist-entries.json';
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

const userId = 'user_01H5JQDV7R7ATEYZDEG0W5PRYS';
const organizationMembershipId = 'om_01H5JQDV7R7ATEYZDEG0W5PRYS';
const emailVerificationId = 'email_verification_01H5JQDV7R7ATEYZDEG0W5PRYS';
const invitationId = 'invitation_01H5JQDV7R7ATEYZDEG0W5PRYS';
const invitationToken = 'Z1uX3RbwcIl5fIGJJJCXXisdI';
const waitlistId = 'waitlist_01E4ZCR3C56J083X43JQXF3JK5';
const waitlistEntryId = 'wl_user_01E4ZCR3C56J083X43JQXF3JK5';
const magicAuthId = 'magic_auth_01H5JQDV7R7ATEYZDEG0W5PRYS';
const passwordResetId = 'password_reset_01H5JQDV7R7ATEYZDEG0W5PRYS';

describe('UserManagement', () => {
  let workos: WorkOS;

  beforeAll(() => {
    workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
      apiHostname: 'api.workos.test',
      clientId: 'proj_123',
    });
  });

  beforeEach(() => fetch.resetMocks());

  describe('getUser', () => {
    it('sends a Get User request', async () => {
      fetchOnce(userFixture);
      const user = await workos.userManagement.getUser(userId);
      expect(fetchURL()).toContain(`/user_management/users/${userId}`);
      expect(user).toMatchObject({
        object: 'user',
        id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        email: 'test01@example.com',
        profilePictureUrl: 'https://example.com/profile_picture.jpg',
        name: 'Test 01 User',
        firstName: 'Test 01',
        lastName: 'User',
        emailVerified: true,
        lastSignInAt: new Date('2023-07-18T02:07:19.911Z'),
        locale: 'en-US',
      });
    });
  });

  describe('getUserByExternalId', () => {
    it('sends a Get User request', async () => {
      const externalId = 'user_external_id';
      fetchOnce({ ...userFixture, external_id: externalId });

      const user = await workos.userManagement.getUserByExternalId(externalId);
      expect(fetchURL()).toContain(
        `/user_management/users/external_id/${externalId}`,
      );
      expect(user).toMatchObject({
        object: 'user',
        id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        email: 'test01@example.com',
        profilePictureUrl: 'https://example.com/profile_picture.jpg',
        name: 'Test 01 User',
        firstName: 'Test 01',
        lastName: 'User',
        emailVerified: true,
        lastSignInAt: new Date('2023-07-18T02:07:19.911Z'),
        locale: 'en-US',
        externalId,
      });
    });
  });

  describe('listUsers', () => {
    it('lists users', async () => {
      fetchOnce(listUsersFixture);
      const userList = await workos.userManagement.listUsers();
      expect(fetchURL()).toContain('/user_management/users');
      expect(userList).toMatchObject({
        object: 'list',
        data: [
          {
            object: 'user',
            email: 'test01@example.com',
          },
        ],
        listMetadata: {
          before: null,
          after: null,
        },
      });
    });

    it('sends the correct params when filtering', async () => {
      fetchOnce(listUsersFixture);
      await workos.userManagement.listUsers({
        email: 'foo@example.com',
        organizationId: 'org_someorg',
        after: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        limit: 10,
      });

      expect(fetchSearchParams()).toEqual({
        email: 'foo@example.com',
        organization_id: 'org_someorg',
        after: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        limit: '10',
        order: 'desc',
      });
    });
  });

  describe('createUser', () => {
    it('sends a Create User request', async () => {
      fetchOnce(userFixture);
      const user = await workos.userManagement.createUser({
        email: 'test01@example.com',
        password: 'extra-secure',
        firstName: 'Test 01',
        lastName: 'User',
        emailVerified: true,
      });

      expect(fetchURL()).toContain('/user_management/users');
      expect(user).toMatchObject({
        object: 'user',
        email: 'test01@example.com',
        name: 'Test 01 User',
        firstName: 'Test 01',
        lastName: 'User',
        emailVerified: true,
        profilePictureUrl: 'https://example.com/profile_picture.jpg',
        createdAt: new Date('2023-07-18T02:07:19.911Z'),
        updatedAt: new Date('2023-07-18T02:07:19.911Z'),
      });
    });

    it('adds metadata to the request', async () => {
      fetchOnce(userFixture);

      await workos.userManagement.createUser({
        email: 'test01@example.com',
        metadata: { key: 'value' },
      });

      expect(fetchBody()).toMatchObject({
        metadata: { key: 'value' },
      });
    });

    it('sends ip_address and user_agent when provided', async () => {
      fetchOnce(userFixture);

      await workos.userManagement.createUser({
        email: 'test01@example.com',
        ipAddress: '203.0.113.42',
        userAgent: 'Mozilla/5.0',
      });

      expect(fetchBody()).toMatchObject({
        ip_address: '203.0.113.42',
        user_agent: 'Mozilla/5.0',
      });
    });

    it('returns radarAuthAttemptId when present in response', async () => {
      fetchOnce({
        ...userFixture,
        radar_auth_attempt_id: 'radar_auth_attempt_01ABC',
      });

      const user = await workos.userManagement.createUser({
        email: 'test01@example.com',
      });

      expect(user.radarAuthAttemptId).toBe('radar_auth_attempt_01ABC');
    });

    it('omits radarAuthAttemptId when not in response', async () => {
      fetchOnce(userFixture);

      const user = await workos.userManagement.createUser({
        email: 'test01@example.com',
      });

      expect(user.radarAuthAttemptId).toBeUndefined();
    });

    it('sends signals_id when provided', async () => {
      fetchOnce(userFixture);

      await workos.userManagement.createUser({
        email: 'test01@example.com',
        signalsId: 'signals_01ABC',
      });

      expect(fetchBody()).toMatchObject({
        signals_id: 'signals_01ABC',
      });
    });
  });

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

    it('initializes JWKS synchronously without deferring to a dynamic jose import', async () => {
      const freshWorkos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
        clientId: 'proj_123',
      });
      const fakeJwks = {} as unknown as ReturnType<
        typeof jose.createRemoteJWKSet
      >;
      jest.mocked(jose.createRemoteJWKSet).mockReturnValue(fakeJwks);

      const pending = freshWorkos.userManagement.getJWKS();

      // Static import ensures createRemoteJWKSet runs immediately on the
      // calling turn rather than behind a shared cross-request import promise.
      expect(jose.createRemoteJWKSet).toHaveBeenCalledTimes(1);
      await expect(pending).resolves.toBe(fakeJwks);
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

  describe('getEmailVerification', () => {
    it('sends a Get EmailVerification request', async () => {
      fetchOnce(emailVerificationFixture);
      const emailVerification =
        await workos.userManagement.getEmailVerification(emailVerificationId);
      expect(fetchURL()).toContain(
        `/user_management/email_verification/${emailVerificationId}`,
      );
      expect(emailVerification).toMatchObject({
        id: 'email_verification_01H5JQDV7R7ATEYZDEG0W5PRYS',
        userId: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        email: 'dane@workos.com',
        expiresAt: new Date('2023-07-18T02:07:19.911Z'),
        code: '123456',
        createdAt: new Date('2023-07-18T02:07:19.911Z'),
        updatedAt: new Date('2023-07-18T02:07:19.911Z'),
      });
    });
  });

  describe('sendVerificationEmail', () => {
    it('sends a Create Email Verification Challenge request', async () => {
      fetchOnce({ user: userFixture });

      const resp = await workos.userManagement.sendVerificationEmail({
        userId,
      });

      expect(fetchURL()).toContain(
        `/user_management/users/${userId}/email_verification/send`,
      );

      expect(resp).toMatchObject({
        user: {
          createdAt: new Date('2023-07-18T02:07:19.911Z'),
          email: 'test01@example.com',
          emailVerified: true,
          name: 'Test 01 User',
          firstName: 'Test 01',
          id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
          lastName: 'User',
          object: 'user',
          updatedAt: new Date('2023-07-18T02:07:19.911Z'),
        },
      });
    });

    describe('verifyEmail', () => {
      it('sends a Complete Email Verification request', async () => {
        fetchOnce({ user: userFixture });

        const resp = await workos.userManagement.verifyEmail({
          userId,
          code: '123456',
        });

        expect(fetchURL()).toContain(
          `/user_management/users/${userId}/email_verification/confirm`,
        );

        expect(resp.user).toMatchObject({
          email: 'test01@example.com',
        });
      });
    });
  });

  describe('getMagicAuth', () => {
    it('sends a Get Magic Auth request', async () => {
      fetchOnce(magicAuthFixture);
      const magicAuth = await workos.userManagement.getMagicAuth(magicAuthId);
      expect(fetchURL()).toContain(
        `/user_management/magic_auth/${magicAuthId}`,
      );
      expect(magicAuth).toMatchObject({
        id: 'magic_auth_01H5JQDV7R7ATEYZDEG0W5PRYS',
        userId: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        email: 'dane@workos.com',
        expiresAt: new Date('2023-07-18T02:07:19.911Z'),
        code: '123456',
        createdAt: new Date('2023-07-18T02:07:19.911Z'),
        updatedAt: new Date('2023-07-18T02:07:19.911Z'),
      });
    });
  });

  describe('createMagicAuth', () => {
    it('sends a Create Magic Auth request', async () => {
      fetchOnce(magicAuthFixture);

      const response = await workos.userManagement.createMagicAuth({
        email: 'bob.loblaw@example.com',
      });

      expect(fetchURL()).toContain('/user_management/magic_auth');
      expect(fetchBody()).toEqual({
        email: 'bob.loblaw@example.com',
      });
      expect(response).toMatchObject({
        id: 'magic_auth_01H5JQDV7R7ATEYZDEG0W5PRYS',
        userId: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        email: 'dane@workos.com',
        expiresAt: new Date('2023-07-18T02:07:19.911Z'),
        code: '123456',
        createdAt: new Date('2023-07-18T02:07:19.911Z'),
        updatedAt: new Date('2023-07-18T02:07:19.911Z'),
      });
    });

    it('sends ip_address, user_agent, and radar_auth_attempt_id when provided', async () => {
      fetchOnce(magicAuthFixture);

      await workos.userManagement.createMagicAuth({
        email: 'bob.loblaw@example.com',
        ipAddress: '203.0.113.42',
        userAgent: 'Mozilla/5.0',
        radarAuthAttemptId: 'radar_auth_attempt_01ABC',
      });

      expect(fetchBody()).toMatchObject({
        ip_address: '203.0.113.42',
        user_agent: 'Mozilla/5.0',
        radar_auth_attempt_id: 'radar_auth_attempt_01ABC',
      });
    });

    it('returns radarAuthAttemptId when present in response', async () => {
      fetchOnce({
        ...magicAuthFixture,
        radar_auth_attempt_id: 'radar_auth_attempt_01ABC',
      });

      const response = await workos.userManagement.createMagicAuth({
        email: 'bob.loblaw@example.com',
      });

      expect(response.radarAuthAttemptId).toBe('radar_auth_attempt_01ABC');
    });

    it('omits radarAuthAttemptId when not in response', async () => {
      fetchOnce(magicAuthFixture);

      const response = await workos.userManagement.createMagicAuth({
        email: 'bob.loblaw@example.com',
      });

      expect(response.radarAuthAttemptId).toBeUndefined();
    });

    it('sends signals_id when provided', async () => {
      fetchOnce(magicAuthFixture);

      await workos.userManagement.createMagicAuth({
        email: 'bob.loblaw@example.com',
        signalsId: 'signals_01ABC',
      });

      expect(fetchBody()).toMatchObject({
        signals_id: 'signals_01ABC',
      });
    });
  });

  describe('getPasswordReset', () => {
    it('sends a Get PaswordReset request', async () => {
      fetchOnce(passwordResetFixture);
      const passwordReset =
        await workos.userManagement.getPasswordReset(passwordResetId);
      expect(fetchURL()).toContain(
        `/user_management/password_reset/${passwordResetId}`,
      );
      expect(passwordReset).toMatchObject({
        id: 'password_reset_01H5JQDV7R7ATEYZDEG0W5PRYS',
        userId: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        email: 'dane@workos.com',
        passwordResetToken: 'Z1uX3RbwcIl5fIGJJJCXXisdI',
        passwordResetUrl:
          'https://your-app.com/reset-password?token=Z1uX3RbwcIl5fIGJJJCXXisdI',
        expiresAt: new Date('2023-07-18T02:07:19.911Z'),
        createdAt: new Date('2023-07-18T02:07:19.911Z'),
      });
    });
  });

  describe('createMagicAuth', () => {
    it('sends a Create Magic Auth request', async () => {
      fetchOnce(passwordResetFixture);

      const response = await workos.userManagement.createPasswordReset({
        email: 'dane@workos.com',
      });

      expect(fetchURL()).toContain('/user_management/password_reset');
      expect(fetchBody()).toEqual({
        email: 'dane@workos.com',
      });
      expect(response).toMatchObject({
        id: 'password_reset_01H5JQDV7R7ATEYZDEG0W5PRYS',
        userId: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        email: 'dane@workos.com',
        passwordResetToken: 'Z1uX3RbwcIl5fIGJJJCXXisdI',
        passwordResetUrl:
          'https://your-app.com/reset-password?token=Z1uX3RbwcIl5fIGJJJCXXisdI',
        expiresAt: new Date('2023-07-18T02:07:19.911Z'),
        createdAt: new Date('2023-07-18T02:07:19.911Z'),
      });
    });
  });

  describe('resetPassword', () => {
    it('sends a Reset Password request', async () => {
      fetchOnce({ user: userFixture });

      const resp = await workos.userManagement.resetPassword({
        token: '',
        newPassword: 'correct horse battery staple',
      });

      expect(fetchURL()).toContain(`/user_management/password_reset/confirm`);

      expect(resp.user).toMatchObject({
        email: 'test01@example.com',
      });
    });
  });

  describe('updateUser', () => {
    it('sends a updateUser request', async () => {
      fetchOnce(userFixture);
      const resp = await workos.userManagement.updateUser({
        userId,
        firstName: 'Dane',
        lastName: 'Williams',
        emailVerified: true,
      });

      expect(fetchURL()).toContain(`/user_management/users/${userId}`);
      expect(fetchBody()).toEqual({
        first_name: 'Dane',
        last_name: 'Williams',
        email_verified: true,
      });
      expect(resp).toMatchObject({
        email: 'test01@example.com',
        profilePictureUrl: 'https://example.com/profile_picture.jpg',
      });
    });

    it('encodes the userId so it cannot escape the route template', async () => {
      fetchOnce(userFixture);

      await workos.userManagement.updateUser({
        userId: '../../organizations/org_01TARGET?',
        firstName: 'Dane',
      });

      const url = new URL(fetchURL() as string);
      expect(url.pathname).toBe(
        '/user_management/users/..%2F..%2Forganizations%2Forg_01TARGET%3F',
      );
    });

    describe('when only one property is provided', () => {
      it('sends a updateUser request', async () => {
        fetchOnce(userFixture);
        const resp = await workos.userManagement.updateUser({
          userId,
          firstName: 'Dane',
        });

        expect(fetchURL()).toContain(`/user_management/users/${userId}`);
        expect(fetchBody()).toEqual({
          first_name: 'Dane',
        });
        expect(resp).toMatchObject({
          email: 'test01@example.com',
          profilePictureUrl: 'https://example.com/profile_picture.jpg',
        });
      });
    });

    it('adds metadata to the request', async () => {
      fetchOnce(userFixture);

      await workos.userManagement.updateUser({
        userId,
        metadata: { key: 'value' },
      });

      expect(fetchBody()).toMatchObject({
        metadata: { key: 'value' },
      });
    });

    it('removes metadata from the request', async () => {
      fetchOnce(userFixture);

      await workos.userManagement.updateUser({
        userId,
        metadata: { key: null },
      });

      expect(fetchBody()).toMatchObject({
        metadata: {},
      });
    });

    it('updates user locale', async () => {
      fetchOnce(userFixture);

      const resp = await workos.userManagement.updateUser({
        userId,
        locale: 'en-US',
      });

      expect(fetchURL()).toContain(`/user_management/users/${userId}`);
      expect(fetchBody()).toEqual({
        locale: 'en-US',
      });

      expect(resp).toMatchObject({
        id: userId,
        locale: 'en-US',
      });
    });
  });

  describe('listSessions', () => {
    it('sends a listSessions request', async () => {
      fetchOnce(listSessionsFixture);

      const resp = await workos.userManagement.listSessions(userId);

      expect(fetchURL()).toContain(`/user_management/users/${userId}/sessions`);

      expect(resp).toMatchObject({
        object: 'list',
        data: [
          {
            object: 'session',
            id: 'session_01K0T5TNC755C7FGRQFJRS4QK5',
            userId: 'user_01K0T5T62NBSETXQD3NVGEA2RN',
            userAgent:
              'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36',
            ipAddress: '192.168.65.1',
            authMethod: 'oauth',
            status: 'active',
            expiresAt: new Date('2026-07-22T22:59:48.743Z'),
            endedAt: null,
            createdAt: new Date('2025-07-23T04:59:48.738Z'),
            updatedAt: new Date('2025-07-23T04:59:48.738Z'),
          },
        ],
        listMetadata: {
          before: null,
          after: null,
        },
      });
    });
  });

  describe('listAuthorizedApplications', () => {
    it('lists and deserializes user authorizations and nested applications', async () => {
      fetchOnce(listAuthorizedApplicationsFixture);

      const result =
        await workos.userManagement.listAuthorizedApplications(userId);

      expect(fetchMethod()).toBe('GET');
      expect(new URL(String(fetchURL())).pathname).toBe(
        `/user_management/users/${userId}/authorized_applications`,
      );
      expect(fetchSearchParams()).toEqual({ order: 'desc' });
      expect(result.object).toBe('list');
      expect(result.listMetadata).toEqual({ before: null, after: null });
      expect(result.data).toEqual([
        {
          object: 'authorized_connect_application',
          id: 'authorized_connect_app_123',
          grantedScopes: ['openid', 'email'],
          oauthResource: 'https://api.example.com/resource',
          application: {
            object: 'connect_application',
            id: 'conn_app_123',
            clientId: 'client_123',
            description: null,
            name: 'My Application',
            scopes: ['openid', 'profile', 'email'],
            createdAt: new Date('2026-01-15T12:00:00.000Z'),
            updatedAt: new Date('2026-01-15T12:00:00.000Z'),
            applicationType: 'oauth',
            redirectUris: [
              { uri: 'https://example.com/callback', default: true },
            ],
            usesPkce: true,
            isFirstParty: true,
          },
        },
      ]);
    });

    it.each(['desc', 'asc'] as const)(
      'passes pagination parameters with %s order',
      async (order) => {
        fetchOnce(listAuthorizedApplicationsFixture);

        await workos.userManagement.listAuthorizedApplications(userId, {
          before: 'authorized_before',
          after: 'authorized_after',
          limit: 5,
          order,
        });

        expect(fetchSearchParams()).toEqual({
          before: 'authorized_before',
          after: 'authorized_after',
          limit: '5',
          order,
        });
      },
    );

    it('preserves the encoded user ID and order on subsequent pages and drops before', async () => {
      fetchOnce({
        ...listAuthorizedApplicationsFixture,
        list_metadata: { before: 'previous', after: 'next' },
      });
      fetchOnce({
        ...listAuthorizedApplicationsFixture,
        data: [
          {
            ...listAuthorizedApplicationsFixture.data[0],
            id: 'authorized_connect_app_456',
          },
        ],
      });

      const encodedUserId = 'user/with ?#%';
      const result = await workos.userManagement.listAuthorizedApplications(
        encodedUserId,
        { before: 'previous', order: 'asc' },
      );
      const data = await result.autoPagination();

      expect(data.map((authorization) => authorization.id)).toEqual([
        'authorized_connect_app_123',
        'authorized_connect_app_456',
      ]);
      expect(fetch).toHaveBeenCalledTimes(2);
      for (const [url, options] of fetch.mock.calls) {
        expect(new URL(String(url)).pathname).toBe(
          `/user_management/users/${encodeURIComponent(encodedUserId)}/authorized_applications`,
        );
        expect(options?.method).toBe('GET');
      }
      expect(
        Object.fromEntries(
          new URL(String(fetch.mock.calls[1][0])).searchParams,
        ),
      ).toEqual({ after: 'next', limit: '100', order: 'asc' });
    });

    it('does not fetch subsequent pages when an explicit limit is provided', async () => {
      fetchOnce({
        ...listAuthorizedApplicationsFixture,
        list_metadata: { before: null, after: 'next' },
      });

      const result = await workos.userManagement.listAuthorizedApplications(
        userId,
        { limit: 1 },
      );

      expect(await result.autoPagination()).toEqual(result.data);
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('returns an empty list without fetching another page', async () => {
      fetchOnce({
        ...listAuthorizedApplicationsFixture,
        data: [],
      });

      const result =
        await workos.userManagement.listAuthorizedApplications(userId);

      expect(await result.autoPagination()).toEqual([]);
      expect(fetch).toHaveBeenCalledTimes(1);
    });
  });

  describe('deleteAuthorizedApplication', () => {
    it.each(['conn_app_123', 'client_123', 'app/with ?#%'])(
      'deletes only the user authorization for %s and accepts an empty response',
      async (applicationId) => {
        fetch.mockResponseOnce('', { status: 204 });
        const encodedUserId = 'user/with ?#%';

        await expect(
          workos.userManagement.deleteAuthorizedApplication(
            encodedUserId,
            applicationId,
          ),
        ).resolves.toBeUndefined();

        expect(fetchMethod()).toBe('DELETE');
        expect(new URL(String(fetchURL())).pathname).toBe(
          `/user_management/users/${encodeURIComponent(encodedUserId)}/authorized_applications/${encodeURIComponent(applicationId)}`,
        );
        expect(fetch).toHaveBeenCalledTimes(1);
        expect(fetchBody({ raw: true })).toBeUndefined();
      },
    );
  });

  describe('deleteUser', () => {
    it('sends a deleteUser request', async () => {
      fetchOnce();

      const resp = await workos.userManagement.deleteUser(userId);

      expect(fetchURL()).toContain(`/user_management/users/${userId}`);
      expect(resp).toBeUndefined();
    });
  });

  describe('listUserApiKeys', () => {
    it('returns API keys for the user', async () => {
      fetchOnce(listUserApiKeysFixture);

      const { data, object, listMetadata } =
        await workos.userManagement.listUserApiKeys(userId);

      expect(fetchURL()).toContain(`/user_management/users/${userId}/api_keys`);
      expect(object).toEqual('list');
      expect(listMetadata).toEqual({
        before: null,
        after: null,
      });
      expect(data).toEqual([
        {
          object: 'api_key',
          id: 'api_key_01EHZNVPK3SFK441A1RGBFSHRT',
          owner: {
            type: 'user',
            id: 'user_01EHZNVPK3SFK441A1RGBFSHRT',
            organizationId: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
          },
          name: 'Production API Key',
          obfuscatedValue: 'sk_...3456',
          lastUsedAt: null,
          expiresAt: null,
          permissions: ['posts:read', 'posts:write'],
          createdAt: new Date('2026-01-15T12:00:00.000Z'),
          updatedAt: new Date('2026-01-15T12:00:00.000Z'),
        },
      ]);
    });

    it('serializes pagination and organization filters', async () => {
      fetchOnce(listUserApiKeysFixture);

      await workos.userManagement.listUserApiKeys(userId, {
        limit: 10,
        before: 'api_key_before_id',
        after: 'api_key_after_id',
        order: 'asc',
        organizationId: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
      });

      expect(fetchSearchParams()).toEqual({
        limit: '10',
        before: 'api_key_before_id',
        after: 'api_key_after_id',
        order: 'asc',
        organization_id: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
      });
    });
  });

  describe('createUserApiKey', () => {
    it('creates an API key for the user', async () => {
      fetchOnce(createUserApiKeyFixture, { status: 201 });

      const apiKey = await workos.userManagement.createUserApiKey(userId, {
        name: 'Production API Key',
        organizationId: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
        permissions: ['posts:read', 'posts:write'],
        expiresAt: new Date('2030-01-01T00:00:00.000Z'),
      });

      expect(fetchURL()).toContain(`/user_management/users/${userId}/api_keys`);
      expect(fetchBody()).toEqual({
        name: 'Production API Key',
        organization_id: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
        permissions: ['posts:read', 'posts:write'],
        expires_at: '2030-01-01T00:00:00.000Z',
      });
      expect(apiKey).toEqual({
        object: 'api_key',
        id: 'api_key_01EHZNVPK3SFK441A1RGBFSHRT',
        owner: {
          type: 'user',
          id: 'user_01EHZNVPK3SFK441A1RGBFSHRT',
          organizationId: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
        },
        name: 'Production API Key',
        obfuscatedValue: 'sk_...3456',
        lastUsedAt: null,
        expiresAt: new Date('2030-01-01T00:00:00.000Z'),
        permissions: ['posts:read', 'posts:write'],
        createdAt: new Date('2026-01-15T12:00:00.000Z'),
        updatedAt: new Date('2026-01-15T12:00:00.000Z'),
        value: 'test_api_key_value',
      });
    });

    it('supports idempotency keys', async () => {
      fetchOnce(createUserApiKeyFixture, { status: 201 });

      await workos.userManagement.createUserApiKey(
        userId,
        {
          name: 'Production API Key',
          organizationId: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
        },
        {
          idempotencyKey: 'the-idempotency-key',
        },
      );

      expect(fetchHeaders()).toMatchObject({
        'Idempotency-Key': 'the-idempotency-key',
      });
    });
  });

  describe('getUserIdentities', () => {
    it('sends a Get User Identities request', async () => {
      fetchOnce(identityFixture);

      const resp = await workos.userManagement.getUserIdentities(userId);

      expect(fetchURL()).toContain(
        `/user_management/users/${userId}/identities`,
      );
      expect(resp).toMatchObject([
        {
          idpId: '108872335',
          type: 'OAuth',
          provider: 'GitHubOAuth',
        },
        {
          idpId: '111966195055680542408',
          type: 'OAuth',
          provider: 'GoogleOAuth',
        },
      ]);
    });

    it('normalizes GithubOAuth to GitHubOAuth so it can be passed to getAuthorizationUrl', async () => {
      fetchOnce(identityFixture);

      const identities = await workos.userManagement.getUserIdentities(userId);

      const githubIdentity = identities.find(
        (i) => i.provider === 'GitHubOAuth',
      );
      expect(githubIdentity).toBeDefined();

      const url = workos.userManagement.getAuthorizationUrl({
        provider: githubIdentity!.provider,
        redirectUri: 'https://example.com/callback',
      });

      expect(url).toContain('provider=GitHubOAuth');
    });
  });

  describe('getOrganizationMembership', () => {
    it('sends a Get OrganizationMembership request', async () => {
      fetchOnce(organizationMembershipFixture, {
        status: 200,
      });
      const organizationMembership =
        await workos.userManagement.getOrganizationMembership(
          organizationMembershipId,
        );
      expect(fetchURL()).toContain(
        `/user_management/organization_memberships/${organizationMembershipId}`,
      );
      expect(organizationMembership).toMatchObject({
        object: 'organization_membership',
        id: 'om_01H5JQDV7R7ATEYZDEG0W5PRYS',
        userId: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        organizationId: 'organization_01H5JQDV7R7ATEYZDEG0W5PRYS',
        status: 'active',
        user: {
          object: 'user',
          id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
          email: 'test01@example.com',
          emailVerified: true,
          firstName: 'Test 01',
          lastName: 'User',
        },
      });
    });

    it('omits user when the response does not include one', async () => {
      fetchOnce(
        { ...organizationMembershipFixture, user: undefined },
        { status: 200 },
      );
      const organizationMembership =
        await workos.userManagement.getOrganizationMembership(
          organizationMembershipId,
        );
      expect(organizationMembership).not.toHaveProperty('user');
    });
  });

  describe('listOrganizationMemberships', () => {
    it('lists organization memberships', async () => {
      fetchOnce(listOrganizationMembershipsFixture, {
        status: 200,
      });
      const organizationMembershipsList =
        await workos.userManagement.listOrganizationMemberships({
          organizationId: 'organization_01H5JQDV7R7ATEYZDEG0W5PRYS',
          userId: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        });
      expect(fetchURL()).toContain('/user_management/organization_memberships');
      expect(organizationMembershipsList).toMatchObject({
        object: 'list',
        data: [
          {
            object: 'organization_membership',
            organizationId: 'organization_01H5JQDV7R7ATEYZDEG0W5PRYS',
            organizationName: 'Example Organization',
            userId: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
            status: 'active',
            user: {
              id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
              email: 'test01@example.com',
            },
          },
        ],
        listMetadata: {
          before: null,
          after: null,
        },
      });
    });

    it('sends the correct params when filtering', async () => {
      fetchOnce(listOrganizationMembershipsFixture, {
        status: 200,
      });
      await workos.userManagement.listOrganizationMemberships({
        userId: 'user_someuser',
        organizationId: 'org_someorg',
        statuses: ['active', 'inactive'],
        after: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        limit: 10,
      });

      expect(fetchSearchParams()).toEqual({
        user_id: 'user_someuser',
        organization_id: 'org_someorg',
        statuses: 'active,inactive',
        after: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        limit: '10',
        order: 'desc',
      });
    });
  });

  describe('createOrganizationMembership', () => {
    it('sends a create organization membership request', async () => {
      fetchOnce(organizationMembershipFixture, {
        status: 200,
      });
      const organizationMembership =
        await workos.userManagement.createOrganizationMembership({
          organizationId: 'org_01H5JQDV7R7ATEYZDEG0W5PRYS',
          userId: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        });

      expect(fetchURL()).toContain('/user_management/organization_memberships');
      expect(organizationMembership).toMatchObject({
        object: 'organization_membership',
        organizationId: 'organization_01H5JQDV7R7ATEYZDEG0W5PRYS',
        userId: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        status: 'active',
        role: {
          slug: 'member',
        },
      });
    });
  });

  describe('updateOrganizationMembership', () => {
    it('sends an update organization membership request', async () => {
      fetchOnce(organizationMembershipFixture, {
        status: 200,
      });
      const organizationMembership =
        await workos.userManagement.updateOrganizationMembership(
          organizationMembershipId,
          {
            roleSlug: 'member',
          },
        );

      expect(fetchURL()).toContain(
        `/user_management/organization_memberships/${organizationMembershipId}`,
      );
      expect(organizationMembership).toMatchObject({
        object: 'organization_membership',
        organizationId: 'organization_01H5JQDV7R7ATEYZDEG0W5PRYS',
        userId: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        status: 'active',
        role: {
          slug: 'member',
        },
      });
    });
  });

  describe('deleteOrganizationMembership', () => {
    it('sends a deleteOrganizationMembership request', async () => {
      fetchOnce();

      const resp = await workos.userManagement.deleteOrganizationMembership(
        organizationMembershipId,
      );

      expect(fetchURL()).toContain(
        `/user_management/organization_memberships/${organizationMembershipId}`,
      );
      expect(resp).toBeUndefined();
    });
  });

  describe('deactivateOrganizationMembership', () => {
    it('sends a deactivateOrganizationMembership request', async () => {
      fetchOnce(deactivateOrganizationMembershipsFixture);

      const organizationMembership =
        await workos.userManagement.deactivateOrganizationMembership(
          organizationMembershipId,
        );

      expect(fetchURL()).toContain(
        `/user_management/organization_memberships/${organizationMembershipId}/deactivate`,
      );
      expect(organizationMembership).toMatchObject({
        object: 'organization_membership',
        organizationId: 'organization_01H5JQDV7R7ATEYZDEG0W5PRYS',
        userId: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        status: 'inactive',
        role: {
          slug: 'member',
        },
      });
    });
  });

  describe('reactivateOrganizationMembership', () => {
    it('sends a reactivateOrganizationMembership request', async () => {
      fetchOnce(organizationMembershipFixture);

      const organizationMembership =
        await workos.userManagement.reactivateOrganizationMembership(
          organizationMembershipId,
        );

      expect(fetchURL()).toContain(
        `/user_management/organization_memberships/${organizationMembershipId}/reactivate`,
      );
      expect(organizationMembership).toMatchObject({
        object: 'organization_membership',
        organizationId: 'organization_01H5JQDV7R7ATEYZDEG0W5PRYS',
        userId: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        status: 'active',
        role: {
          slug: 'member',
        },
      });
    });
  });

  describe('listGroupsForOrganizationMembership', () => {
    it('returns groups for the organization membership', async () => {
      fetchOnce(listGroupsFixture);

      const { data } =
        await workos.userManagement.listGroupsForOrganizationMembership({
          organizationMembershipId,
        });

      expect(fetchURL()).toContain(
        `/user_management/organization_memberships/${organizationMembershipId}/groups`,
      );
      expect(fetchSearchParams()).toEqual({ order: 'desc' });
      expect(data).toHaveLength(2);
      expect(data[0]).toMatchObject({
        object: 'group',
        id: 'group_01HXYZ123456789ABCDEFGHIJ',
        organizationId: 'org_01EHT88Z8J8795GZNQ4ZP1J81T',
        name: 'Engineering',
      });
    });

    it('forwards pagination options to the API', async () => {
      fetchOnce(listGroupsFixture);

      await workos.userManagement.listGroupsForOrganizationMembership({
        organizationMembershipId,
        limit: 10,
        after: 'group_after_id',
      });

      expect(fetchSearchParams()).toEqual({
        after: 'group_after_id',
        limit: '10',
        order: 'desc',
      });
    });
  });

  describe('getInvitation', () => {
    it('sends a Get Invitation request', async () => {
      fetchOnce(invitationFixture);
      const invitation =
        await workos.userManagement.getInvitation(invitationId);
      expect(fetchURL()).toContain(
        `/user_management/invitations/${invitationId}`,
      );
      expect(invitation).toMatchObject({
        object: 'invitation',
        id: invitationId,
      });
    });
  });

  describe('findInvitationByToken', () => {
    it('sends a find invitation by token request', async () => {
      fetchOnce(invitationFixture);
      const invitation =
        await workos.userManagement.findInvitationByToken(invitationToken);
      expect(fetchURL()).toContain(
        `/user_management/invitations/by_token/${invitationToken}`,
      );
      expect(invitation).toMatchObject({
        object: 'invitation',
        token: invitationToken,
      });
    });
  });

  describe('listInvitations', () => {
    it('lists invitations', async () => {
      fetchOnce(listInvitationsFixture);
      const invitationsList = await workos.userManagement.listInvitations({
        organizationId: 'org_01H5JQDV7R7ATEYZDEG0W5PRYS',
        email: 'dane@workos.com',
      });

      expect(fetchURL()).toContain('/user_management/invitations');
      expect(invitationsList).toMatchObject({
        object: 'list',
        data: [
          {
            object: 'invitation',
            id: 'invitation_01H5JQDV7R7ATEYZDEG0W5PRYS',
            organizationId: 'org_01H5JQDV7R7ATEYZDEG0W5PRYS',
            email: 'dane@workos.com',
          },
        ],
        listMetadata: {
          before: null,
          after: null,
        },
      });
    });

    it('sends the correct params when filtering', async () => {
      fetchOnce(listInvitationsFixture);
      await workos.userManagement.listInvitations({
        organizationId: 'org_someorg',
        after: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        limit: 10,
      });

      expect(fetchSearchParams()).toEqual({
        organization_id: 'org_someorg',
        after: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
        limit: '10',
        order: 'desc',
      });
    });
  });

  describe('sendInvitation', () => {
    it('sends a Send Invitation request', async () => {
      fetchOnce(invitationFixture);

      const response = await workos.userManagement.sendInvitation({
        email: 'dane@workos.com',
      });

      expect(fetchURL()).toContain('/user_management/invitations');
      expect(fetchBody()).toEqual({
        email: 'dane@workos.com',
      });
      expect(response).toMatchObject({
        object: 'invitation',
        email: 'dane@workos.com',
      });
    });

    it('sends the correct params when provided', async () => {
      fetchOnce(invitationFixture);
      await workos.userManagement.sendInvitation({
        email: 'dane@workos.com',
        organizationId: 'org_someorg',
        expiresInDays: 4,
        inviterUserId: 'user_someuser',
      });

      expect(fetchBody()).toEqual({
        email: 'dane@workos.com',
        organization_id: 'org_someorg',
        expires_in_days: 4,
        inviter_user_id: 'user_someuser',
      });
    });

    it('sends the locale param when provided', async () => {
      fetchOnce(invitationFixture);
      await workos.userManagement.sendInvitation({
        email: 'dane@workos.com',
        locale: 'es',
      });

      expect(fetchBody()).toEqual({
        email: 'dane@workos.com',
        locale: 'es',
      });
    });
  });

  describe('acceptInvitation', () => {
    it('sends an Accept Invitation request', async () => {
      const invitationId = 'invitation_01H5JQDV7R7ATEYZDEG0W5PRYS';
      fetchOnce({
        ...invitationFixture,
        state: 'accepted',
        accepted_user_id: 'user_01HGK4K4PXNSG85RNNV0GXYP5W',
      });

      const response =
        await workos.userManagement.acceptInvitation(invitationId);

      expect(fetchURL()).toContain(
        `/user_management/invitations/${invitationId}/accept`,
      );
      expect(response).toMatchObject({
        object: 'invitation',
        email: 'dane@workos.com',
        state: 'accepted',
        acceptedUserId: 'user_01HGK4K4PXNSG85RNNV0GXYP5W',
      });
    });
  });

  describe('revokeInvitation', () => {
    it('send a Revoke Invitation request', async () => {
      const invitationId = 'invitation_01H5JQDV7R7ATEYZDEG0W5PRYS';
      fetchOnce(invitationFixture);

      const response =
        await workos.userManagement.revokeInvitation(invitationId);

      expect(fetchURL()).toContain(
        `/user_management/invitations/${invitationId}/revoke`,
      );
      expect(response).toMatchObject({
        object: 'invitation',
        email: 'dane@workos.com',
      });
    });
  });

  describe('resendInvitation', () => {
    it('send a Resend Invitation request', async () => {
      const invitationId = 'invitation_01H5JQDV7R7ATEYZDEG0W5PRYS';
      fetchOnce(invitationFixture);

      const response =
        await workos.userManagement.resendInvitation(invitationId);

      expect(fetchURL()).toContain(
        `/user_management/invitations/${invitationId}/resend`,
      );
      expect(response).toMatchObject({
        object: 'invitation',
        email: 'dane@workos.com',
      });
    });

    it('sends the locale param when provided', async () => {
      const invitationId = 'invitation_01H5JQDV7R7ATEYZDEG0W5PRYS';
      fetchOnce(invitationFixture);

      await workos.userManagement.resendInvitation(invitationId, {
        locale: 'es',
      });

      expect(fetchURL()).toContain(
        `/user_management/invitations/${invitationId}/resend`,
      );
      expect(fetchBody()).toEqual({
        locale: 'es',
      });
    });

    it('throws an error when invitation is not found (404)', async () => {
      const invitationId = 'invitation_01H5JQDV7R7ATEYZDEG0W5PRYS';
      fetchOnce(
        {
          message: 'Invitation not found',
          code: 'not_found',
        },
        { status: 404 },
      );

      await expect(
        workos.userManagement.resendInvitation(invitationId),
      ).rejects.toThrow();
    });

    it('throws an error when invitation is expired (400)', async () => {
      const invitationId = 'invitation_01H5JQDV7R7ATEYZDEG0W5PRYS';
      fetchOnce(
        {
          message: 'Invite has expired.',
          code: 'invite_expired',
        },
        { status: 400 },
      );

      await expect(
        workos.userManagement.resendInvitation(invitationId),
      ).rejects.toThrow();
    });

    it('throws an error when invitation is revoked (400)', async () => {
      const invitationId = 'invitation_01H5JQDV7R7ATEYZDEG0W5PRYS';
      fetchOnce(
        {
          message: 'Invite has been revoked.',
          code: 'invite_revoked',
        },
        { status: 400 },
      );

      await expect(
        workos.userManagement.resendInvitation(invitationId),
      ).rejects.toThrow();
    });

    it('throws an error when invitation is accepted (400)', async () => {
      const invitationId = 'invitation_01H5JQDV7R7ATEYZDEG0W5PRYS';
      fetchOnce(
        {
          message: 'Invite has already been accepted.',
          code: 'invite_accepted',
        },
        { status: 400 },
      );

      await expect(
        workos.userManagement.resendInvitation(invitationId),
      ).rejects.toThrow();
    });

    it('throws an error when locale is invalid (422)', async () => {
      const invitationId = 'invitation_01H5JQDV7R7ATEYZDEG0W5PRYS';
      fetchOnce(
        {
          message: 'Locale is invalid.',
          code: 'invalid_locale',
        },
        { status: 422 },
      );

      await expect(
        workos.userManagement.resendInvitation(invitationId, {
          locale: 'invalid' as any,
        }),
      ).rejects.toThrow();
    });
  });

  describe('listWaitlists', () => {
    it('lists waitlists', async () => {
      fetchOnce(listWaitlistsFixture);
      const waitlists = await workos.userManagement.listWaitlists();

      expect(fetchURL()).toContain('/user_management/waitlists');
      expect(waitlists).toMatchObject({
        object: 'list',
        data: [
          {
            object: 'waitlist',
            id: waitlistId,
          },
        ],
        listMetadata: {
          before: null,
          after: null,
        },
      });
    });
  });

  describe('getWaitlist', () => {
    it('sends a Get Waitlist request', async () => {
      fetchOnce(waitlistFixture);
      const waitlist = await workos.userManagement.getWaitlist(waitlistId);

      expect(fetchURL()).toContain(`/user_management/waitlists/${waitlistId}`);
      expect(waitlist).toMatchObject({
        object: 'waitlist',
        id: waitlistId,
      });
    });

    it('accepts the default waitlist alias', async () => {
      fetchOnce(waitlistFixture);
      await workos.userManagement.getWaitlist('default');

      expect(fetchURL()).toContain('/user_management/waitlists/default');
    });
  });

  describe('listWaitlistEntries', () => {
    it('lists waitlist entries', async () => {
      fetchOnce(listWaitlistEntriesFixture);
      const waitlistEntries =
        await workos.userManagement.listWaitlistEntries(waitlistId);

      expect(fetchURL()).toContain(
        `/user_management/waitlists/${waitlistId}/entries`,
      );
      expect(waitlistEntries).toMatchObject({
        object: 'list',
        data: [
          {
            object: 'waitlist_entry',
            id: waitlistEntryId,
            email: 'marcelina.davis@example.com',
            state: 'pending',
            approvedAt: null,
            additionalFields: {
              company: 'Example Corp',
            },
            waitlistId,
          },
        ],
        listMetadata: {
          before: null,
          after: null,
        },
      });
    });

    it('sends the correct params when filtering', async () => {
      fetchOnce(listWaitlistEntriesFixture);
      await workos.userManagement.listWaitlistEntries(waitlistId, {
        state: 'pending',
        email: 'marcelina.davis@example.com',
        limit: 10,
      });

      expect(fetchSearchParams()).toEqual({
        state: 'pending',
        email: 'marcelina.davis@example.com',
        limit: '10',
        order: 'desc',
      });
    });
  });

  describe('createWaitlistEntry', () => {
    it('sends a Create Waitlist Entry request', async () => {
      fetchOnce(waitlistEntryFixture, { status: 201 });
      const waitlistEntry = await workos.userManagement.createWaitlistEntry(
        waitlistId,
        {
          email: 'marcelina.davis@example.com',
        },
      );

      expect(fetchURL()).toContain(
        `/user_management/waitlists/${waitlistId}/entries`,
      );
      expect(fetchBody()).toEqual({
        email: 'marcelina.davis@example.com',
      });
      expect(waitlistEntry).toMatchObject({
        object: 'waitlist_entry',
        id: waitlistEntryId,
        email: 'marcelina.davis@example.com',
      });
    });

    it('sends the correct params when provided', async () => {
      fetchOnce(waitlistEntryFixture, { status: 201 });
      await workos.userManagement.createWaitlistEntry('default', {
        email: 'marcelina.davis@example.com',
        additionalFields: {
          company: 'Example Corp',
        },
        sendConfirmationEmail: true,
      });

      expect(fetchURL()).toContain(
        '/user_management/waitlists/default/entries',
      );
      expect(fetchBody()).toEqual({
        email: 'marcelina.davis@example.com',
        additional_fields: {
          company: 'Example Corp',
        },
        send_confirmation_email: true,
      });
    });

    it('throws when the email belongs to an existing user', async () => {
      fetchOnce(
        {
          message: 'An account with that email already exists.',
          code: 'user_already_exists',
        },
        { status: 422 },
      );

      await expect(
        workos.userManagement.createWaitlistEntry(waitlistId, {
          email: 'marcelina.davis@example.com',
        }),
      ).rejects.toThrow();
    });
  });

  describe('approveWaitlistEntry', () => {
    it('sends an Approve Waitlist Entry request', async () => {
      fetchOnce({
        ...waitlistEntryFixture,
        state: 'approved',
        approved_at: '2026-01-16T12:00:00.000Z',
      });
      const waitlistEntry =
        await workos.userManagement.approveWaitlistEntry(waitlistEntryId);

      expect(fetchURL()).toContain(
        `/user_management/waitlist_entries/${waitlistEntryId}/approve`,
      );
      expect(waitlistEntry).toMatchObject({
        object: 'waitlist_entry',
        id: waitlistEntryId,
        state: 'approved',
        approvedAt: new Date('2026-01-16T12:00:00.000Z'),
      });
    });
  });

  describe('denyWaitlistEntry', () => {
    it('sends a Deny Waitlist Entry request', async () => {
      fetchOnce({
        ...waitlistEntryFixture,
        state: 'denied',
      });
      const waitlistEntry =
        await workos.userManagement.denyWaitlistEntry(waitlistEntryId);

      expect(fetchURL()).toContain(
        `/user_management/waitlist_entries/${waitlistEntryId}/deny`,
      );
      expect(waitlistEntry).toMatchObject({
        object: 'waitlist_entry',
        id: waitlistEntryId,
        state: 'denied',
      });
    });
  });

  describe('deleteWaitlistEntry', () => {
    it('sends a Delete Waitlist Entry request', async () => {
      fetchOnce({}, { status: 204 });
      const response =
        await workos.userManagement.deleteWaitlistEntry(waitlistEntryId);

      expect(fetchURL()).toContain(
        `/user_management/waitlist_entries/${waitlistEntryId}`,
      );
      expect(response).toBeUndefined();
    });
  });

  describe('revokeSession', () => {
    it('sends a Revoke Session request', async () => {
      const sessionId = 'session_12345';
      fetchOnce({});

      await workos.userManagement.revokeSession({
        sessionId,
      });

      expect(fetchURL()).toContain('/user_management/sessions/revoke');
      expect(fetchBody()).toEqual({
        session_id: 'session_12345',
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

  describe('path parameter encoding', () => {
    it('keeps a traversal payload inside a single path segment', async () => {
      fetchOnce();

      await workos.userManagement.deleteUser(
        '../../organizations/org_01VICTIM',
      );

      expect(fetchMethod()).toBe('DELETE');
      expect(new URL(String(fetchURL())).pathname).toBe(
        '/user_management/users/..%2F..%2Forganizations%2Forg_01VICTIM',
      );
    });

    it('encodes the user id of nested user resources', async () => {
      fetchOnce(listUserApiKeysFixture);

      await workos.userManagement.listUserApiKeys(
        '../../organizations/org_01VICTIM',
      );

      expect(new URL(String(fetchURL())).pathname).toBe(
        '/user_management/users/..%2F..%2Forganizations%2Forg_01VICTIM/api_keys',
      );
    });

    it('encodes waitlist entry identifiers', async () => {
      fetchOnce({}, { status: 204 });

      await workos.userManagement.deleteWaitlistEntry(
        '../../organizations/org_01VICTIM',
      );

      expect(new URL(String(fetchURL())).pathname).toBe(
        '/user_management/waitlist_entries/..%2F..%2Forganizations%2Forg_01VICTIM',
      );
    });

    it('rejects a dot-only segment before sending a request', async () => {
      await expect(
        workos.userManagement.findInvitationByToken('..'),
      ).rejects.toThrow(TypeError);

      expect(fetch).not.toHaveBeenCalled();
    });
  });
});
