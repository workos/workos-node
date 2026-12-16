import fetch from 'jest-fetch-mock';
import {
  fetchOnce,
  fetchURL,
  fetchHeaders,
  fetchBody,
  fetchSearchParams,
  fetchMethod,
} from '../common/utils/test-utils';

import { WorkOS } from '../workos';
import { ConnectionResponse, ConnectionType } from './interfaces';
import { ListResponse } from '../common/interfaces';

describe('SSO', () => {
  beforeEach(() => fetch.resetMocks());

  const connectionResponse: ConnectionResponse = {
    object: 'connection',
    id: 'conn_123',
    organization_id: 'org_123',
    name: 'Connection',
    connection_type: ConnectionType.OktaSAML,
    state: 'active',
    domains: [],
    created_at: '2023-07-17T20:07:20.055Z',
    updated_at: '2023-07-17T20:07:20.055Z',
  };

  describe('SSO', () => {
    describe('with options', () => {
      it.each([
        [ConnectionType.OktaSAML, 'OktaSAML'],
        [ConnectionType.GoogleOIDC, 'GoogleOIDC'],
      ])(
        'requests and deserializes %s Connections',
        async (connectionType, serializedConnectionType) => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
          const listConnectionsResponse: ListResponse<ConnectionResponse> = {
            object: 'list',
            data: [{ ...connectionResponse, connection_type: connectionType }],
            list_metadata: {},
          };

          fetchOnce(listConnectionsResponse);

          const connections = await workos.sso.listConnections({
            connectionType,
            organizationId: 'org_123',
          });

          expect(fetchSearchParams()).toMatchObject({
            connection_type: serializedConnectionType,
            organization_id: 'org_123',
          });
          expect(connections.data[0]).toMatchObject({
            type: serializedConnectionType,
          });
        },
      );
    });

    describe('getAuthorizationUrl', () => {
      describe('with no custom api hostname', () => {
        it('generates an authorize url with the default api hostname', () => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

          const url = workos.sso.getAuthorizationUrl({
            provider: 'GoogleOAuth',
            clientId: 'proj_123',
            redirectUri: 'example.com/sso/workos/callback',
          });

          expect(url).toMatchSnapshot();
        });
      });

      describe('with no domain or provider', () => {
        it('throws an error for incomplete arguments', () => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

          const urlFn = () =>
            // @ts-expect-error Testing runtime validation with invalid input
            workos.sso.getAuthorizationUrl({
              clientId: 'proj_123',
              redirectUri: 'example.com/sso/workos/callback',
            });

          expect(urlFn).toThrowErrorMatchingSnapshot();
        });
      });

      describe('with a provider', () => {
        it('generates an authorize url with the provider', () => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
            apiHostname: 'api.workos.dev',
          });

          const url = workos.sso.getAuthorizationUrl({
            provider: 'GoogleOAuth',
            clientId: 'proj_123',
            redirectUri: 'example.com/sso/workos/callback',
          });

          expect(url).toMatchSnapshot();
        });
      });

      describe('with a connection', () => {
        it('generates an authorize url with the connection', () => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
            apiHostname: 'api.workos.dev',
          });

          const url = workos.sso.getAuthorizationUrl({
            connection: 'connection_123',
            clientId: 'proj_123',
            redirectUri: 'example.com/sso/workos/callback',
          });

          expect(url).toMatchSnapshot();
        });
      });

      describe('with an `organization`', () => {
        it('generates an authorization URL with the organization', () => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
            apiHostname: 'api.workos.dev',
          });

          const url = workos.sso.getAuthorizationUrl({
            organization: 'organization_123',
            clientId: 'proj_123',
            redirectUri: 'example.com/sso/workos/callback',
          });

          expect(url).toMatchSnapshot();
        });
      });

      describe('with a custom api hostname', () => {
        it('generates an authorize url with the custom api hostname', () => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
            apiHostname: 'api.workos.dev',
          });

          const url = workos.sso.getAuthorizationUrl({
            provider: 'GoogleOAuth',
            clientId: 'proj_123',
            redirectUri: 'example.com/sso/workos/callback',
          });

          expect(url).toMatchSnapshot();
        });
      });

      describe('with state', () => {
        it('generates an authorize url with the provided state', () => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

          const url = workos.sso.getAuthorizationUrl({
            provider: 'GoogleOAuth',
            clientId: 'proj_123',
            redirectUri: 'example.com/sso/workos/callback',
            state: 'custom state',
          });

          expect(url).toMatchSnapshot();
        });
      });

      describe('with domainHint', () => {
        it('generates an authorize url with the provided domain hint', () => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

          const url = workos.sso.getAuthorizationUrl({
            domainHint: 'lyft.com',
            connection: 'connection_123',
            clientId: 'proj_123',
            redirectUri: 'example.com/sso/workos/callback',
            state: 'custom state',
          });

          expect(url).toMatchInlineSnapshot(
            `"https://api.workos.com/sso/authorize?client_id=proj_123&connection=connection_123&domain_hint=lyft.com&redirect_uri=example.com%2Fsso%2Fworkos%2Fcallback&response_type=code&state=custom+state"`,
          );
        });
      });

      describe('with loginHint', () => {
        it('generates an authorize url with the provided login hint', () => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

          const url = workos.sso.getAuthorizationUrl({
            loginHint: 'foo@workos.com',
            connection: 'connection_123',
            clientId: 'proj_123',
            redirectUri: 'example.com/sso/workos/callback',
            state: 'custom state',
          });

          expect(url).toMatchInlineSnapshot(
            `"https://api.workos.com/sso/authorize?client_id=proj_123&connection=connection_123&login_hint=foo%40workos.com&redirect_uri=example.com%2Fsso%2Fworkos%2Fcallback&response_type=code&state=custom+state"`,
          );
        });
      });

      describe('with providerScopes', () => {
        it('generates an authorize url with the provided provider scopes', () => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

          const url = workos.sso.getAuthorizationUrl({
            provider: 'Google',
            providerScopes: ['profile', 'email', 'calendar'],
            clientId: 'proj_123',
            redirectUri: 'example.com/sso/workos/callback',
          });

          expect(url).toMatchSnapshot();
        });

        it('handles empty provider scopes array', () => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

          const url = workos.sso.getAuthorizationUrl({
            provider: 'Google',
            providerScopes: [],
            clientId: 'proj_123',
            redirectUri: 'example.com/sso/workos/callback',
          });

          expect(url).toMatchInlineSnapshot(
            `"https://api.workos.com/sso/authorize?client_id=proj_123&provider=Google&redirect_uri=example.com%2Fsso%2Fworkos%2Fcallback&response_type=code"`,
          );
        });
      });

      describe('with providerQueryParams', () => {
        it('generates an authorize url with the provided provider query params', () => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

          const url = workos.sso.getAuthorizationUrl({
            provider: 'Google',
            providerQueryParams: {
              custom_param: 'custom_value',
              another_param: 123,
              bool_param: true,
            },
            clientId: 'proj_123',
            redirectUri: 'example.com/sso/workos/callback',
          });

          expect(url).toMatchInlineSnapshot(
            `"https://api.workos.com/sso/authorize?client_id=proj_123&provider=Google&provider_query_params%5Banother_param%5D=123&provider_query_params%5Bbool_param%5D=true&provider_query_params%5Bcustom_param%5D=custom_value&redirect_uri=example.com%2Fsso%2Fworkos%2Fcallback&response_type=code"`,
          );
        });

        it('handles empty provider query params', () => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

          const url = workos.sso.getAuthorizationUrl({
            provider: 'Google',
            providerQueryParams: {},
            clientId: 'proj_123',
            redirectUri: 'example.com/sso/workos/callback',
          });

          expect(url).toMatchInlineSnapshot(
            `"https://api.workos.com/sso/authorize?client_id=proj_123&provider=Google&redirect_uri=example.com%2Fsso%2Fworkos%2Fcallback&response_type=code"`,
          );
        });
      });

      describe('with PKCE parameters', () => {
        it('includes codeChallenge and codeChallengeMethod in URL', () => {
          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

          const url = workos.sso.getAuthorizationUrl({
            connection: 'conn_123',
            clientId: 'proj_123',
            redirectUri: 'myapp://callback',
            codeChallenge: 'test-challenge',
            codeChallengeMethod: 'S256',
          });

          expect(url).toContain('code_challenge=test-challenge');
          expect(url).toContain('code_challenge_method=S256');
        });
      });
    });

    describe('getAuthorizationUrlWithPKCE', () => {
      it('generates PKCE parameters and returns codeVerifier', async () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const result = await workos.sso.getAuthorizationUrlWithPKCE({
          connection: 'conn_123',
          clientId: 'proj_123',
          redirectUri: 'myapp://callback',
        });

        expect(result.codeVerifier).toBeDefined();
        expect(result.codeVerifier.length).toBeGreaterThanOrEqual(43);
        expect(result.url).toContain('code_challenge=');
        expect(result.url).toContain('code_challenge_method=S256');
        expect(result.state).toBeDefined();
        expect(result.state.length).toBeGreaterThanOrEqual(43);
      });

      it('includes all provided options in the URL', async () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const result = await workos.sso.getAuthorizationUrlWithPKCE({
          connection: 'conn_123',
          clientId: 'proj_123',
          redirectUri: 'myapp://callback',
          domainHint: 'example.com',
          loginHint: 'user@example.com',
        });

        expect(result.url).toContain('connection=conn_123');
        expect(result.url).toContain('client_id=proj_123');
        expect(result.url).toContain('domain_hint=example.com');
        expect(result.url).toContain('login_hint=user%40example.com');
      });

      it('throws error when no connection, organization, or provider is specified', async () => {
        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        await expect(
          workos.sso.getAuthorizationUrlWithPKCE({
            clientId: 'proj_123',
            redirectUri: 'myapp://callback',
          } as Parameters<typeof workos.sso.getAuthorizationUrlWithPKCE>[0]),
        ).rejects.toThrow(
          `Incomplete arguments. Need to specify either a 'connection', 'organization', or 'provider'.`,
        );
      });
    });

    describe('getProfileAndToken', () => {
      describe('with all information provided', () => {
        it('sends a request to the WorkOS api for a profile', async () => {
          fetchOnce({
            access_token: '01DMEK0J53CVMC32CK5SE0KZ8Q',
            profile: {
              object: 'profile',
              id: 'prof_123',
              idp_id: '123',
              organization_id: 'org_123',
              connection_id: 'conn_123',
              connection_type: 'OktaSAML',
              email: 'foo@test.com',
              name: 'foo bar',
              first_name: 'foo',
              last_name: 'bar',
              role: {
                slug: 'admin',
              },
              roles: [{ slug: 'admin' }],
              groups: ['Admins', 'Developers'],
              raw_attributes: {
                email: 'foo@test.com',
                first_name: 'foo',
                last_name: 'bar',
                groups: ['Admins', 'Developers'],
                license: 'professional',
              },
              custom_attributes: {
                license: 'professional',
              },
            },
          });

          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
          const { accessToken, profile } = await workos.sso.getProfileAndToken({
            code: 'authorization_code',
            clientId: 'proj_123',
          });

          expect(fetch.mock.calls.length).toEqual(1);

          expect(fetchBody()).toMatchSnapshot();

          const headers = fetchHeaders() as Record<string, string>;
          expect(headers['Accept']).toBe('application/json, text/plain, */*');
          expect(headers['Authorization']).toBe(
            'Bearer sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
          );
          expect(headers['Content-Type']).toBe(
            'application/x-www-form-urlencoded;charset=utf-8',
          );
          expect(headers['User-Agent']).toMatch(
            /^workos-node\/\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/,
          );

          expect(accessToken).toBe('01DMEK0J53CVMC32CK5SE0KZ8Q');
          expect(profile).toMatchSnapshot();
        });
      });

      describe('without a groups attribute', () => {
        it('sends a request to the WorkOS api for a profile', async () => {
          fetchOnce({
            access_token: '01DMEK0J53CVMC32CK5SE0KZ8Q',
            profile: {
              object: 'profile',
              id: 'prof_123',
              idp_id: '123',
              organization_id: 'org_123',
              connection_id: 'conn_123',
              connection_type: 'OktaSAML',
              email: 'foo@test.com',
              name: 'foo bar',
              first_name: 'foo',
              last_name: 'bar',
              role: {
                slug: 'admin',
              },
              roles: [{ slug: 'admin' }],
              raw_attributes: {
                email: 'foo@test.com',
                first_name: 'foo',
                last_name: 'bar',
              },
              custom_attributes: {},
            },
          });

          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
          const { accessToken, profile } = await workos.sso.getProfileAndToken({
            code: 'authorization_code',
            clientId: 'proj_123',
          });

          expect(fetch.mock.calls.length).toEqual(1);

          expect(fetchBody()).toMatchSnapshot();

          const headers = fetchHeaders() as Record<string, string>;
          expect(headers['Accept']).toBe('application/json, text/plain, */*');
          expect(headers['Authorization']).toBe(
            'Bearer sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
          );
          expect(headers['Content-Type']).toBe(
            'application/x-www-form-urlencoded;charset=utf-8',
          );
          expect(headers['User-Agent']).toMatch(
            /^workos-node\/\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/,
          );

          expect(accessToken).toBe('01DMEK0J53CVMC32CK5SE0KZ8Q');
          expect(profile).toMatchSnapshot();
        });
      });

      describe('with oauth tokens in the response', () => {
        it('returns the oauth tokens from the profile and token response', async () => {
          fetchOnce({
            access_token: '01DMEK0J53CVMC32CK5SE0KZ8Q',
            profile: {
              object: 'profile',
              id: 'prof_123',
              idp_id: '123',
              organization_id: 'org_123',
              connection_id: 'conn_123',
              connection_type: 'OktaSAML',
              email: 'foo@test.com',
              name: 'foo bar',
              first_name: 'foo',
              last_name: 'bar',
              role: {
                slug: 'admin',
              },
              roles: [{ slug: 'admin' }],
              groups: ['Admins', 'Developers'],
              raw_attributes: {
                email: 'foo@test.com',
                first_name: 'foo',
                last_name: 'bar',
                groups: ['Admins', 'Developers'],
              },
              custom_attributes: {},
            },
            oauth_tokens: {
              access_token: 'oauth_access_token',
              refresh_token: 'oauth_refresh_token',
              expires_at: 1640995200,
              scopes: ['profile', 'email'],
            },
          });

          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
          const { accessToken, profile, oauthTokens } =
            await workos.sso.getProfileAndToken({
              code: 'authorization_code',
              clientId: 'proj_123',
            });

          expect(fetch.mock.calls.length).toEqual(1);
          expect(accessToken).toBe('01DMEK0J53CVMC32CK5SE0KZ8Q');
          expect(profile).toBeDefined();
          expect(oauthTokens).toEqual({
            accessToken: 'oauth_access_token',
            refreshToken: 'oauth_refresh_token',
            expiresAt: 1640995200,
            scopes: ['profile', 'email'],
          });
        });
      });

      describe('without oauth tokens in the response', () => {
        it('returns undefined for oauth tokens when not present in response', async () => {
          fetchOnce({
            access_token: '01DMEK0J53CVMC32CK5SE0KZ8Q',
            profile: {
              object: 'profile',
              id: 'prof_123',
              idp_id: '123',
              organization_id: 'org_123',
              connection_id: 'conn_123',
              connection_type: 'OktaSAML',
              email: 'foo@test.com',
              name: 'foo bar',
              first_name: 'foo',
              last_name: 'bar',
              role: {
                slug: 'admin',
              },
              roles: [{ slug: 'admin' }],
              raw_attributes: {
                email: 'foo@test.com',
                first_name: 'foo',
                last_name: 'bar',
              },
              custom_attributes: {},
            },
          });

          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
          const { accessToken, profile, oauthTokens } =
            await workos.sso.getProfileAndToken({
              code: 'authorization_code',
              clientId: 'proj_123',
            });

          expect(fetch.mock.calls.length).toEqual(1);
          expect(accessToken).toBe('01DMEK0J53CVMC32CK5SE0KZ8Q');
          expect(profile).toBeDefined();
          expect(oauthTokens).toBeUndefined();
        });
      });

      describe('confidential client with PKCE (API key + codeVerifier)', () => {
        it('sends both client_secret and code_verifier for defense in depth', async () => {
          fetchOnce({
            access_token: '01DMEK0J53CVMC32CK5SE0KZ8Q',
            profile: {
              object: 'profile',
              id: 'prof_123',
              idp_id: '123',
              organization_id: 'org_123',
              connection_id: 'conn_123',
              connection_type: 'OktaSAML',
              email: 'foo@test.com',
              name: 'foo bar',
              first_name: 'foo',
              last_name: 'bar',
              role: { slug: 'admin' },
              roles: [{ slug: 'admin' }],
              raw_attributes: {},
              custom_attributes: {},
            },
          });

          const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
          await workos.sso.getProfileAndToken({
            code: 'authorization_code',
            clientId: 'proj_123',
            codeVerifier: 'test_code_verifier_value',
          });

          const body = fetchBody();
          expect(body).toContain('code_verifier=test_code_verifier_value');
          expect(body).toContain(
            'client_secret=sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
          );
        });
      });

      describe('public client mode (codeVerifier without API key)', () => {
        let publicWorkos: WorkOS;
        let originalApiKey: string | undefined;

        beforeEach(() => {
          originalApiKey = process.env.WORKOS_API_KEY;
          delete process.env.WORKOS_API_KEY;
          publicWorkos = new WorkOS({ clientId: 'proj_123' });
        });

        afterEach(() => {
          process.env.WORKOS_API_KEY = originalApiKey;
        });

        it('sends code_verifier without client_secret', async () => {
          fetchOnce({
            access_token: '01DMEK0J53CVMC32CK5SE0KZ8Q',
            profile: {
              object: 'profile',
              id: 'prof_123',
              idp_id: '123',
              organization_id: 'org_123',
              connection_id: 'conn_123',
              connection_type: 'OktaSAML',
              email: 'foo@test.com',
              name: 'foo bar',
              first_name: 'foo',
              last_name: 'bar',
              role: { slug: 'admin' },
              roles: [{ slug: 'admin' }],
              raw_attributes: {},
              custom_attributes: {},
            },
          });

          const { accessToken } = await publicWorkos.sso.getProfileAndToken({
            code: 'authorization_code',
            clientId: 'proj_123',
            codeVerifier: 'test_code_verifier_value',
          });

          expect(accessToken).toBe('01DMEK0J53CVMC32CK5SE0KZ8Q');
          const body = fetchBody();
          expect(body).toContain('code_verifier=test_code_verifier_value');
          expect(body).not.toContain('client_secret');
        });

        it('throws error when neither codeVerifier nor API key is provided', async () => {
          await expect(
            publicWorkos.sso.getProfileAndToken({
              code: 'authorization_code',
              clientId: 'proj_123',
            }),
          ).rejects.toThrow(
            'getProfileAndToken requires either a codeVerifier (for public clients) ' +
              'or an API key configured on the WorkOS instance (for confidential clients).',
          );
        });

        it('throws error when codeVerifier is an empty string', async () => {
          await expect(
            publicWorkos.sso.getProfileAndToken({
              code: 'authorization_code',
              clientId: 'proj_123',
              codeVerifier: '',
            }),
          ).rejects.toThrow(
            'codeVerifier cannot be an empty string. ' +
              'Generate a valid PKCE pair using workos.pkce.generate().',
          );
        });

        it('throws error when codeVerifier is whitespace only', async () => {
          await expect(
            publicWorkos.sso.getProfileAndToken({
              code: 'authorization_code',
              clientId: 'proj_123',
              codeVerifier: '   ',
            }),
          ).rejects.toThrow(
            'codeVerifier cannot be an empty string. ' +
              'Generate a valid PKCE pair using workos.pkce.generate().',
          );
        });
      });
    });

    describe('authorizeLogout', () => {
      it('requests a logout token for the profile', async () => {
        fetchOnce({
          logout_token: 'logout_token_123',
          logout_url:
            'https://auth.workos.com/sso/logout?token=logout_token_123',
        });

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
        const logout = await workos.sso.authorizeLogout({
          profileId: 'prof_123',
        });

        expect(fetchURL()).toContain('/sso/logout/authorize');
        expect(fetchMethod()).toBe('POST');
        expect(fetchBody()).toEqual({ profile_id: 'prof_123' });
        expect(fetchHeaders()).toMatchObject({
          Authorization: 'Bearer sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU',
        });
        expect(logout).toEqual({
          logoutToken: 'logout_token_123',
          logoutUrl:
            'https://auth.workos.com/sso/logout?token=logout_token_123',
        });
      });
    });

    describe('getProfile', () => {
      it('calls the `/sso/profile` endpoint with the provided access token', async () => {
        fetchOnce({
          object: 'profile',
          id: 'prof_123',
          idp_id: '123',
          organization_id: 'org_123',
          connection_id: 'conn_123',
          connection_type: 'OktaSAML',
          email: 'foo@test.com',
          name: 'foo bar',
          first_name: 'foo',
          last_name: 'bar',
          role: {
            slug: 'admin',
          },
          roles: [{ slug: 'admin' }],
          groups: ['Admins', 'Developers'],
          raw_attributes: {
            email: 'foo@test.com',
            first_name: 'foo',
            last_name: 'bar',
            groups: ['Admins', 'Developers'],
          },
          custom_attributes: {},
        });

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
        const profile = await workos.sso.getProfile({
          accessToken: 'access_token',
        });

        expect(fetch.mock.calls.length).toEqual(1);
        expect(fetchHeaders()).toMatchObject({
          Authorization: 'Bearer access_token',
        });

        expect(profile.id).toBe('prof_123');
      });

      it('surfaces nullable profile fields as null', async () => {
        fetchOnce({
          object: 'profile',
          id: 'prof_123',
          idp_id: '123',
          organization_id: null,
          connection_id: 'conn_123',
          connection_type: 'GoogleOAuth',
          email: 'foo@test.com',
          name: null,
          first_name: null,
          last_name: null,
          role: null,
          raw_attributes: {},
        });

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
        const profile = await workos.sso.getProfile({
          accessToken: 'access_token',
        });

        expect(profile).toEqual({
          object: 'profile',
          id: 'prof_123',
          idpId: '123',
          organizationId: null,
          connectionId: 'conn_123',
          connectionType: 'GoogleOAuth',
          email: 'foo@test.com',
          name: null,
          firstName: null,
          lastName: null,
          role: null,
          rawAttributes: {},
        });
      });
    });

    describe('deleteConnection', () => {
      it('sends request to delete a Connection', async () => {
        fetchOnce();

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        await workos.sso.deleteConnection('conn_123');

        expect(fetchURL()).toContain('/connections/conn_123');
      });
    });

    describe('getConnection', () => {
      it(`requests a Connection`, async () => {
        fetchOnce(connectionResponse);

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const subject = await workos.sso.getConnection('conn_123');

        expect(fetchURL()).toContain('/connections/conn_123');

        expect(subject.type).toEqual('OktaSAML');
      });
    });

    describe('listConnections', () => {
      it(`requests a list of Connections`, async () => {
        fetchOnce({
          data: [connectionResponse],
          list_metadata: {},
        });

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        const subject = await workos.sso.listConnections({
          organizationId: 'org_1234',
        });

        expect(fetchURL()).toContain('/connections');

        expect(subject.data).toHaveLength(1);
      });

      it('filters Connections by state', async () => {
        fetchOnce({
          data: [connectionResponse],
          list_metadata: {},
        });

        const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

        await workos.sso.listConnections({ state: 'active' });

        expect(fetchSearchParams()).toMatchObject({ state: 'active' });
      });
    });
  });

  describe('path parameter encoding', () => {
    const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

    it('keeps a traversal payload inside a single path segment', async () => {
      fetchOnce();

      await workos.sso.deleteConnection(
        '../../user_management/users/user_01VICTIM',
      );

      expect(fetchMethod()).toBe('DELETE');
      expect(new URL(String(fetchURL())).pathname).toBe(
        '/connections/..%2F..%2Fuser_management%2Fusers%2Fuser_01VICTIM',
      );
    });

    it('rejects a dot-only segment before sending a request', async () => {
      await expect(workos.sso.getConnection('..')).rejects.toThrow(TypeError);

      expect(fetch).not.toHaveBeenCalled();
    });
  });
});
