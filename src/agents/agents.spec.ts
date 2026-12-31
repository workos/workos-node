import * as jose from 'jose';
import fetch from 'jest-fetch-mock';
import {
  fetchBody,
  fetchMethod,
  fetchOnce,
  fetchSearchParams,
  fetchURL,
} from '../common/utils/test-utils';
import { WorkOS } from '../workos';
import createClaimAttemptFixture from './fixtures/create-claim-attempt.json';
import getAgentBlueprintFixture from './fixtures/get-agent-blueprint.json';
import getAgentInstanceFixture from './fixtures/get-agent-instance.json';
import getAgentInstanceSessionFixture from './fixtures/get-agent-instance-session.json';
import getAgentRegistrationFixture from './fixtures/get-agent-registration.json';
import listAgentBlueprintsFixture from './fixtures/list-agent-blueprints.json';
import listAgentInstanceSessionsFixture from './fixtures/list-agent-instance-sessions.json';
import listAgentInstancesFixture from './fixtures/list-agent-instances.json';
import mintAgentTokenFixture from './fixtures/mint-agent-token.json';
import validateAgentCredentialFixture from './fixtures/validate-agent-credential.json';

const EXPECTED_BLUEPRINT = {
  object: 'agent_blueprint',
  id: 'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
  name: 'Prospecting Agent',
  description: 'Finds and qualifies sales prospects.',
  permissions: ['crm:read', 'email:send'],
  invocableBy: {
    roleSlugs: ['manager'],
    organizationIds: ['org_01EHWNCE74X7JSDV0X3SZ3KJNY'],
  },
  sessionSettings: {
    maxAgeSeconds: 3600,
    accessTokenTtlSeconds: 300,
    refreshTokenTtlSeconds: 3600,
  },
  createdAt: new Date('2023-07-18T02:07:19.911Z'),
  updatedAt: new Date('2023-07-18T02:07:19.911Z'),
};

jest.mock('jose', () => ({
  ...jest.requireActual('jose'),
  jwtVerify: jest.fn(),
}));

const ACCESS_TOKEN_PAYLOAD = {
  iss: 'https://auth.example.com',
  aud: 'proj_123',
  sub: 'agent_reg_01EHZNVPK3SFK441A1RGBFSHRT',
  jti: '01EHZNVPK3SFK441A1RGBFSHRT',
  org_id: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
  scope: 'read write',
  sub_profile: 'ai_agent',
  exp: 4102444800, // 2100-01-01T00:00:00Z
  iat: 1689646039,
};

const EXPECTED_CLAIMS = {
  issuer: 'https://auth.example.com',
  audience: 'proj_123',
  registrationId: 'agent_reg_01EHZNVPK3SFK441A1RGBFSHRT',
  jti: '01EHZNVPK3SFK441A1RGBFSHRT',
  organizationId: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
  scope: 'read write',
  actor: undefined,
  subProfile: 'ai_agent',
  expiresAt: 4102444800,
  issuedAt: 1689646039,
};

describe('Agents', () => {
  let workos: WorkOS;

  beforeAll(() => {
    workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
      apiHostname: 'api.workos.test',
      clientId: 'proj_123',
    });
  });

  beforeEach(() => {
    fetch.resetMocks();
    jest.mocked(jose.jwtVerify).mockReset();
  });

  describe('linkClaimAttemptToExternalUser', () => {
    it('sends the request and deserializes the response', async () => {
      fetchOnce(createClaimAttemptFixture);

      const result = await workos.agents.linkClaimAttemptToExternalUser({
        claimAttemptToken: 'cla_tkn_01EHWNCE74X7JSDV0X3SZ3KJNY',
        user: {
          email: 'alice@example.com',
          externalId: 'user_abc123',
        },
      });

      expect(fetchURL()).toContain('/agents/claims/attempts');
      expect(fetchMethod()).toBe('PATCH');
      expect(fetchBody()).toEqual({
        type: 'link_external_user',
        claim_attempt_token: 'cla_tkn_01EHWNCE74X7JSDV0X3SZ3KJNY',
        user: {
          email: 'alice@example.com',
          external_id: 'user_abc123',
        },
      });
      expect(result).toEqual({
        id: 'agent_reg_01EHZNVPK3SFK441A1RGBFSHRT',
        status: 'unverified',
        userCode: 'BCDF-GHJK',
        organizations: [
          {
            id: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
            name: 'Acme Corp',
          },
        ],
      });
    });

    it('includes organizationId when provided', async () => {
      fetchOnce(createClaimAttemptFixture);

      await workos.agents.linkClaimAttemptToExternalUser({
        claimAttemptToken: 'cla_tkn_01EHWNCE74X7JSDV0X3SZ3KJNY',
        user: {
          email: 'alice@example.com',
          externalId: 'user_abc123',
        },
        organizationId: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
      });

      expect(fetchBody()).toEqual({
        type: 'link_external_user',
        claim_attempt_token: 'cla_tkn_01EHWNCE74X7JSDV0X3SZ3KJNY',
        user: {
          email: 'alice@example.com',
          external_id: 'user_abc123',
        },
        organization_id: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
      });
    });

    it('omits organizationId from the payload when not provided', async () => {
      fetchOnce(createClaimAttemptFixture);

      await workos.agents.linkClaimAttemptToExternalUser({
        claimAttemptToken: 'cla_tkn_01EHWNCE74X7JSDV0X3SZ3KJNY',
        user: {
          email: 'alice@example.com',
          externalId: 'user_abc123',
        },
      });

      const body = fetchBody();
      expect(body).not.toHaveProperty('organization_id');
    });
  });

  describe('getRegistration', () => {
    it('retrieves an agent registration', async () => {
      fetchOnce(getAgentRegistrationFixture);

      const registration = await workos.agents.getRegistration(
        'agent_reg_01EHZNVPK3SFK441A1RGBFSHRT',
      );

      expect(fetchURL()).toContain(
        '/agents/registrations/agent_reg_01EHZNVPK3SFK441A1RGBFSHRT',
      );
      expect(registration).toEqual({
        id: 'agent_reg_01EHZNVPK3SFK441A1RGBFSHRT',
        agentIdentity: {
          id: 'agent_identity_01EHZNVPK3SFK441A1RGBFSHRT',
          userlandUserId: null,
          createdAt: new Date('2023-07-18T02:07:19.911Z'),
          updatedAt: new Date('2023-07-18T02:07:19.911Z'),
        },
        organizationId: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
        status: 'unverified',
        kind: 'anonymous',
        revokedAt: null,
        claim: {
          id: 'agent_reg_claim_01EHZNVPK3SFK441A1RGBFSHRT',
          claimCompletion: {
            id: 'agent_reg_claim_attempt_01EHZNVPK3SFK441A1RGBFSHRT',
            createdAt: new Date('2023-07-18T02:07:19.911Z'),
            updatedAt: new Date('2023-07-18T02:07:19.911Z'),
            expiresAt: new Date('2099-01-01T00:00:00.000Z'),
            claimedAt: new Date('2023-07-18T02:08:00.000Z'),
          },
          createdAt: new Date('2023-07-18T02:07:19.911Z'),
          updatedAt: new Date('2023-07-18T02:07:19.911Z'),
          expiresAt: new Date('2099-01-01T00:00:00.000Z'),
        },
        createdAt: new Date('2023-07-18T02:07:19.911Z'),
        updatedAt: new Date('2023-07-18T02:07:19.911Z'),
      });
    });

    it('deserializes revokedAt for a revoked registration', async () => {
      fetchOnce({
        ...getAgentRegistrationFixture,
        status: 'revoked',
        revoked_at: '2023-07-19T09:00:00.000Z',
      });

      const registration = await workos.agents.getRegistration(
        'agent_reg_01EHZNVPK3SFK441A1RGBFSHRT',
      );

      expect(registration.status).toBe('revoked');
      expect(registration.revokedAt).toEqual(
        new Date('2023-07-19T09:00:00.000Z'),
      );
    });

    it('encodes the registration id in the request path', async () => {
      fetchOnce(getAgentRegistrationFixture);

      await workos.agents.getRegistration('agent_reg/../../evil');

      expect(fetchURL()).toContain(
        '/agents/registrations/agent_reg%2F..%2F..%2Fevil',
      );
    });
  });

  describe('validateCredential', () => {
    describe('api_key', () => {
      it('validates the key against the server', async () => {
        fetchOnce(validateAgentCredentialFixture);

        const validation = await workos.agents.validateCredential({
          type: 'api_key',
          credential: 'sk_example',
        });

        expect(fetchURL()).toContain('/agents/credentials/validate');
        expect(fetchBody()).toEqual({
          type: 'api_key',
          credential: 'sk_example',
        });
        expect(validation).toEqual({
          valid: true,
          registrationId: 'agent_reg_01EHZNVPK3SFK441A1RGBFSHRT',
          expiresAt: new Date('2099-01-01T00:00:00.000Z'),
          claims: null,
        });
      });

      it('reports an invalid key', async () => {
        fetchOnce({ valid: false, registration_id: null, expires_at: null });

        const validation = await workos.agents.validateCredential({
          type: 'api_key',
          credential: 'sk_invalid',
        });

        expect(validation).toEqual({
          valid: false,
          registrationId: null,
          expiresAt: null,
          claims: null,
        });
      });

      it('reports invalid when the server omits the registration id', async () => {
        // Defensive: a valid verdict with no registration must not surface an
        // empty registration id to callers.
        fetchOnce({ valid: true, registration_id: null, expires_at: null });

        const validation = await workos.agents.validateCredential({
          type: 'api_key',
          credential: 'sk_example',
        });

        expect(validation).toEqual({
          valid: false,
          registrationId: null,
          expiresAt: null,
          claims: null,
        });
      });
    });

    describe('access_token', () => {
      it('decodes and verifies the token locally without a network request', async () => {
        jest
          .mocked(jose.jwtVerify)
          .mockResolvedValue({ payload: ACCESS_TOKEN_PAYLOAD } as never);

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.token.value',
        });

        expect(fetch).not.toHaveBeenCalled();
        // Audience defaults to the configured client ID.
        expect(jose.jwtVerify).toHaveBeenCalledWith(
          'eyJ.token.value',
          expect.anything(),
          { audience: 'proj_123' },
        );
        expect(validation).toEqual({
          valid: true,
          registrationId: 'agent_reg_01EHZNVPK3SFK441A1RGBFSHRT',
          expiresAt: new Date('2100-01-01T00:00:00.000Z'),
          claims: EXPECTED_CLAIMS,
        });
      });

      it('verifies against a caller-supplied audience for resource-scoped tokens', async () => {
        jest
          .mocked(jose.jwtVerify)
          .mockResolvedValue({ payload: ACCESS_TOKEN_PAYLOAD } as never);

        await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.token.value',
          audience: 'https://api.example.com',
        });

        expect(jose.jwtVerify).toHaveBeenCalledWith(
          'eyJ.token.value',
          expect.anything(),
          { audience: 'https://api.example.com' },
        );
      });

      it('reports an invalid token when the audience does not match', async () => {
        jest.mocked(jose.jwtVerify).mockImplementation(() => {
          const error = new Error('audience mismatch') as Error & {
            code: string;
          };
          error.code = 'ERR_JWT_CLAIM_VALIDATION_FAILED';
          throw error;
        });

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.wrong.audience',
        });

        expect(validation).toEqual({
          valid: false,
          registrationId: null,
          expiresAt: null,
          claims: null,
        });
      });

      it('reports invalid for a token missing the agent identity claims', async () => {
        // A token signed by the same JWKS with the right audience but without
        // the agent claims (sub/jti/org_id or sub_id) is not an agent credential.
        const { sub, ...withoutSub } = ACCESS_TOKEN_PAYLOAD;
        jest
          .mocked(jose.jwtVerify)
          .mockResolvedValue({ payload: withoutSub } as never);

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.no.agent.claims',
        });

        expect(validation).toEqual({
          valid: false,
          registrationId: null,
          expiresAt: null,
          claims: null,
        });
      });

      it('accepts flat first-party blueprint tokens with client_id and permissions', async () => {
        jest.mocked(jose.jwtVerify).mockResolvedValue({
          payload: {
            iss: 'https://auth.example.com',
            aud: 'https://api.example.com',
            client_id: 'client_01EHZNVPK3SFK441A1RGBFSHRT',
            sub: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
            sub_profile: 'workos:agent',
            sid: 'agent_session_01EHZNVPK3SFK441A1RGBFSHRT',
            jti: '01EHZNVPK3SFK441A1RGBFSHRT',
            agent_blueprint_id: 'agent_blueprint_01EHZNVPK3SFK441A1RGBFSHRT',
            org_id: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
            permissions: ['read:orders', 'write:orders'],
            intent: { text: 'Fulfill order' },
            act: {
              sub: 'user_01EHZNVPK3SFK441A1RGBFSHRT',
              sub_profile: 'workos:user',
            },
            auth_time: 1689646000,
            exp: 4102444800,
            iat: 1689646039,
          },
        } as never);

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.flat.blueprint',
          audience: 'https://api.example.com',
        });

        expect(validation).toEqual({
          valid: true,
          registrationId: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
          expiresAt: new Date('2100-01-01T00:00:00.000Z'),
          claims: {
            issuer: 'https://auth.example.com',
            audience: 'https://api.example.com',
            clientId: 'client_01EHZNVPK3SFK441A1RGBFSHRT',
            registrationId: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
            jti: '01EHZNVPK3SFK441A1RGBFSHRT',
            organizationId: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
            agentBlueprintId: 'agent_blueprint_01EHZNVPK3SFK441A1RGBFSHRT',
            permissions: ['read:orders', 'write:orders'],
            sessionId: 'agent_session_01EHZNVPK3SFK441A1RGBFSHRT',
            scope: undefined,
            actor: {
              sub: 'user_01EHZNVPK3SFK441A1RGBFSHRT',
              sub_profile: 'workos:user',
            },
            subProfile: 'workos:agent',
            intent: { text: 'Fulfill order' },
            authTime: 1689646000,
            expiresAt: 4102444800,
            issuedAt: 1689646039,
          },
        });
      });

      it('accepts grant-shaped tokens with sub_id, grant, and scope instead of org_id', async () => {
        jest.mocked(jose.jwtVerify).mockResolvedValue({
          payload: {
            iss: 'https://auth.example.com',
            aud: 'https://api.example.com',
            client_id: 'client_01EHZNVPK3SFK441A1RGBFSHRT',
            sub: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
            sub_profile: 'workos:agent',
            sub_id: {
              format: 'urn:workos:application:actor',
              actor: {
                id: 'application_actor_01EHZNVPK3SFK441A1RGBFSHRT',
                type: 'agent',
                application: {
                  id: 'application_01EHZNVPK3SFK441A1RGBFSHRT',
                  type: 'userland',
                },
                agent: {
                  id: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
                  type: 'user_delegated',
                  agent_blueprint: {
                    id: 'agent_blueprint_01EHZNVPK3SFK441A1RGBFSHRT',
                  },
                  organization: { id: 'org_01EHZNVPK3SFK441A1RGBFSHRT' },
                  user: { id: 'user_01EHZNVPK3SFK441A1RGBFSHRT' },
                },
              },
            },
            sid: 'agent_session_01EHZNVPK3SFK441A1RGBFSHRT',
            grant: { id: 'application_grant_01EHZNVPK3SFK441A1RGBFSHRT' },
            scope: 'read:orders write:orders',
            jti: '01EHZNVPK3SFK441A1RGBFSHRT',
            exp: 4102444800,
            iat: 1689646039,
          },
        } as never);

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.grant.shaped',
          audience: 'https://api.example.com',
        });

        expect(validation).toEqual({
          valid: true,
          registrationId: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
          expiresAt: new Date('2100-01-01T00:00:00.000Z'),
          claims: {
            issuer: 'https://auth.example.com',
            audience: 'https://api.example.com',
            clientId: 'client_01EHZNVPK3SFK441A1RGBFSHRT',
            registrationId: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
            jti: '01EHZNVPK3SFK441A1RGBFSHRT',
            organizationId: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
            agentBlueprintId: 'agent_blueprint_01EHZNVPK3SFK441A1RGBFSHRT',
            sessionId: 'agent_session_01EHZNVPK3SFK441A1RGBFSHRT',
            scope: 'read:orders write:orders',
            actor: undefined,
            subProfile: 'workos:agent',
            subId: {
              format: 'urn:workos:application:actor',
              actor: {
                id: 'application_actor_01EHZNVPK3SFK441A1RGBFSHRT',
                type: 'agent',
                application: {
                  id: 'application_01EHZNVPK3SFK441A1RGBFSHRT',
                  type: 'userland',
                },
                agent: {
                  id: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
                  type: 'user_delegated',
                  agentBlueprint: {
                    id: 'agent_blueprint_01EHZNVPK3SFK441A1RGBFSHRT',
                  },
                  organization: { id: 'org_01EHZNVPK3SFK441A1RGBFSHRT' },
                  user: { id: 'user_01EHZNVPK3SFK441A1RGBFSHRT' },
                },
              },
            },
            grant: { id: 'application_grant_01EHZNVPK3SFK441A1RGBFSHRT' },
            expiresAt: 4102444800,
            issuedAt: 1689646039,
          },
        });
      });

      it('reports invalid for a token with neither org_id nor a valid sub_id', async () => {
        const { org_id, ...withoutOrgId } = ACCESS_TOKEN_PAYLOAD;
        jest.mocked(jose.jwtVerify).mockResolvedValue({
          payload: {
            ...withoutOrgId,
            sub_id: {
              format: 'urn:workos:application:actor',
              actor: {
                id: 'application_actor_01EHZNVPK3SFK441A1RGBFSHRT',
                type: 'agent',
                agent: {
                  id: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
                  type: 'user_delegated',
                  agent_blueprint: {
                    id: 'agent_blueprint_01EHZNVPK3SFK441A1RGBFSHRT',
                  },
                },
              },
            },
          },
        } as never);

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.malformed.subid',
        });

        expect(validation).toEqual({
          valid: false,
          registrationId: null,
          expiresAt: null,
          claims: null,
        });
      });

      it('reports invalid for a flat token with a malformed sub_id', async () => {
        jest.mocked(jose.jwtVerify).mockResolvedValue({
          payload: {
            ...ACCESS_TOKEN_PAYLOAD,
            sub_id: null,
          },
        } as never);

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.flat.null.subid',
        });

        expect(validation).toEqual({
          valid: false,
          registrationId: null,
          expiresAt: null,
          claims: null,
        });
      });

      it('reports invalid for a token whose expiry is in the past', async () => {
        // jose is mocked here, so this exercises the SDK's own past-expiry
        // guard rather than jose's built-in exp check.
        jest.mocked(jose.jwtVerify).mockResolvedValue({
          payload: { ...ACCESS_TOKEN_PAYLOAD, exp: 1000 },
        } as never);

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.expired.token',
        });

        expect(validation).toEqual({
          valid: false,
          registrationId: null,
          expiresAt: null,
          claims: null,
        });
      });

      it('reports an invalid token when verification fails', async () => {
        jest.mocked(jose.jwtVerify).mockImplementation(() => {
          const error = new Error('expired') as Error & { code: string };
          error.code = 'ERR_JWT_EXPIRED';
          throw error;
        });

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.expired.token',
        });

        expect(fetch).not.toHaveBeenCalled();
        expect(validation).toEqual({
          valid: false,
          registrationId: null,
          expiresAt: null,
          claims: null,
        });
      });

      it.each([
        ['unsupported algorithm', 'ERR_JOSE_NOT_SUPPORTED'],
        ['unknown signing key kid', 'ERR_JWKS_NO_MATCHING_KEY'],
        ['ambiguous signing keys', 'ERR_JWKS_MULTIPLE_MATCHING_KEYS'],
      ])('reports an invalid token for %s (%s)', async (_label, code) => {
        jest.mocked(jose.jwtVerify).mockImplementation(() => {
          const error = new Error(code) as Error & { code: string };
          error.code = code;
          throw error;
        });

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.invalid.token',
        });

        expect(fetch).not.toHaveBeenCalled();
        expect(validation).toEqual({
          valid: false,
          registrationId: null,
          expiresAt: null,
          claims: null,
        });
      });

      describe('with real signed tokens against a mixed JWKS', () => {
        const { jwtVerify: realJwtVerify } =
          jest.requireActual<typeof jose>('jose');

        it.each(['RS256', 'ES256', 'EdDSA'])(
          'verifies %s and PS256 agent tokens against a mixed JWKS and rejects unknown kids',
          async (alg) => {
            const [allowedPair, psPair] = await Promise.all([
              jose.generateKeyPair(alg),
              jose.generateKeyPair('PS256'),
            ]);
            fetchOnce({
              keys: [
                {
                  ...(await jose.exportJWK(allowedPair.publicKey)),
                  kid: `agent-${alg}`,
                  alg,
                  use: 'sig',
                },
                {
                  ...(await jose.exportJWK(psPair.publicKey)),
                  kid: 'agent-rsa-no-alg',
                  use: 'sig',
                },
                {
                  kty: 'AKP',
                  alg: 'ML-DSA-87',
                  kid: 'agent-future-pq',
                  use: 'sig',
                  pub: 'AAAA',
                },
              ],
            });
            jest.mocked(jose.jwtVerify).mockImplementation(realJwtVerify);

            {
              const client = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
                clientId: 'proj_123',
              });
              const now = Math.floor(Date.now() / 1000);
              const payload = {
                ...ACCESS_TOKEN_PAYLOAD,
                iat: now,
                exp: now + 3600,
              };
              const validToken = await new jose.SignJWT(payload)
                .setProtectedHeader({ alg, kid: `agent-${alg}` })
                .sign(allowedPair.privateKey);
              const psToken = await new jose.SignJWT(payload)
                .setProtectedHeader({ alg: 'PS256', kid: 'agent-rsa-no-alg' })
                .sign(psPair.privateKey);
              const unknownKidToken = await new jose.SignJWT(payload)
                .setProtectedHeader({ alg, kid: 'kid-not-in-jwks' })
                .sign(allowedPair.privateKey);

              const ok = await client.agents.validateCredential({
                type: 'access_token',
                credential: validToken,
              });
              const ps = await client.agents.validateCredential({
                type: 'access_token',
                credential: psToken,
              });
              const unknownKid = await client.agents.validateCredential({
                type: 'access_token',
                credential: unknownKidToken,
              });

              expect(ok.valid).toBe(true);
              expect(ok.registrationId).toBe(
                'agent_reg_01EHZNVPK3SFK441A1RGBFSHRT',
              );
              expect(ps.valid).toBe(true);
              expect(ps.registrationId).toBe(
                'agent_reg_01EHZNVPK3SFK441A1RGBFSHRT',
              );
              expect(unknownKid).toEqual({
                valid: false,
                registrationId: null,
                expiresAt: null,
                claims: null,
              });
            }
          },
        );
      });

      it('checks the server for revocation when checkForRevoked is set', async () => {
        jest
          .mocked(jose.jwtVerify)
          .mockResolvedValue({ payload: ACCESS_TOKEN_PAYLOAD } as never);
        fetchOnce(validateAgentCredentialFixture);

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.token.value',
          checkForRevoked: true,
        });

        expect(fetchURL()).toContain('/agents/credentials/validate');
        expect(fetchBody()).toEqual({
          type: 'access_token',
          credential: 'eyJ.token.value',
        });
        expect(validation).toEqual({
          valid: true,
          registrationId: 'agent_reg_01EHZNVPK3SFK441A1RGBFSHRT',
          expiresAt: new Date('2099-01-01T00:00:00.000Z'),
          claims: EXPECTED_CLAIMS,
        });
      });

      it('forwards the audience to the server when checking for revocation', async () => {
        jest
          .mocked(jose.jwtVerify)
          .mockResolvedValue({ payload: ACCESS_TOKEN_PAYLOAD } as never);
        fetchOnce(validateAgentCredentialFixture);

        await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.token.value',
          checkForRevoked: true,
          audience: 'https://api.example.com',
        });

        expect(fetchBody()).toEqual({
          type: 'access_token',
          credential: 'eyJ.token.value',
          audience: 'https://api.example.com',
        });
      });

      it('reports invalid when the server returns a different registration id than the token', async () => {
        jest
          .mocked(jose.jwtVerify)
          .mockResolvedValue({ payload: ACCESS_TOKEN_PAYLOAD } as never);
        fetchOnce({
          valid: true,
          registration_id: 'agent_reg_DIFFERENT',
          expires_at: '2099-01-01T00:00:00.000Z',
        });

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.token.value',
          checkForRevoked: true,
        });

        expect(validation).toEqual({
          valid: false,
          registrationId: null,
          expiresAt: null,
          claims: null,
        });
      });

      it('reports a revoked token as invalid and drops its claims', async () => {
        jest
          .mocked(jose.jwtVerify)
          .mockResolvedValue({ payload: ACCESS_TOKEN_PAYLOAD } as never);
        fetchOnce({ valid: false, registration_id: null, expires_at: null });

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.revoked.token',
          checkForRevoked: true,
        });

        expect(validation).toEqual({
          valid: false,
          registrationId: null,
          expiresAt: null,
          claims: null,
        });
      });

      it('validates a flat blueprint token against the blueprint endpoint when checkForRevoked is set', async () => {
        const blueprintPayload = {
          iss: 'https://auth.example.com',
          aud: 'https://api.example.com',
          sub: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
          sub_profile: 'ai_agent',
          sid: 'agent_session_01EHZNVPK3SFK441A1RGBFSHRT',
          jti: '01EHZNVPK3SFK441A1RGBFSHRT',
          agent_blueprint_id: 'agent_blueprint_01EHZNVPK3SFK441A1RGBFSHRT',
          org_id: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
          permissions: ['read:orders'],
          exp: 4102444800,
          iat: 1689646039,
        };
        jest
          .mocked(jose.jwtVerify)
          .mockResolvedValue({ payload: blueprintPayload } as never);
        fetchOnce({
          valid: true,
          agent_instance_id: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
          agent_instance_session_id: 'agent_session_01EHZNVPK3SFK441A1RGBFSHRT',
          organization_id: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
          permissions: ['read:orders'],
          intent: null,
          acting_user_id: null,
          session_expires_at: '2100-01-02T00:00:00.000Z',
        });

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.blueprint.token',
          audience: 'https://api.example.com',
          checkForRevoked: true,
        });

        expect(fetchURL()).toContain(
          '/agents/blueprints/agent_blueprint_01EHZNVPK3SFK441A1RGBFSHRT/tokens/validate',
        );
        expect(fetchMethod()).toBe('POST');
        expect(fetchBody()).toEqual({
          agent_access_token: 'eyJ.blueprint.token',
        });
        expect(validation).toEqual({
          valid: true,
          registrationId: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
          expiresAt: new Date('2100-01-01T00:00:00.000Z'),
          claims: {
            issuer: 'https://auth.example.com',
            audience: 'https://api.example.com',
            registrationId: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
            jti: '01EHZNVPK3SFK441A1RGBFSHRT',
            organizationId: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
            agentBlueprintId: 'agent_blueprint_01EHZNVPK3SFK441A1RGBFSHRT',
            permissions: ['read:orders'],
            sessionId: 'agent_session_01EHZNVPK3SFK441A1RGBFSHRT',
            scope: undefined,
            actor: undefined,
            subProfile: 'ai_agent',
            expiresAt: 4102444800,
            issuedAt: 1689646039,
          },
        });
      });

      it('validates a grant-shaped blueprint token against the blueprint endpoint when checkForRevoked is set', async () => {
        jest.mocked(jose.jwtVerify).mockResolvedValue({
          payload: {
            iss: 'https://auth.example.com',
            aud: 'https://api.example.com',
            sub: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
            sub_profile: 'ai_agent',
            sub_id: {
              format: 'urn:workos:application:actor',
              actor: {
                id: 'application_actor_01EHZNVPK3SFK441A1RGBFSHRT',
                type: 'agent',
                agent: {
                  id: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
                  type: 'autonomous',
                  agent_blueprint: {
                    id: 'agent_blueprint_01EHZNVPK3SFK441A1RGBFSHRT',
                  },
                  organization: { id: 'org_01EHZNVPK3SFK441A1RGBFSHRT' },
                },
              },
            },
            sid: 'agent_session_01EHZNVPK3SFK441A1RGBFSHRT',
            grant: { id: 'application_grant_01EHZNVPK3SFK441A1RGBFSHRT' },
            scope: 'read:orders',
            jti: '01EHZNVPK3SFK441A1RGBFSHRT',
            exp: 4102444800,
            iat: 1689646039,
          },
        } as never);
        fetchOnce({
          valid: true,
          agent_instance_id: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
          agent_instance_session_id: 'agent_session_01EHZNVPK3SFK441A1RGBFSHRT',
          application_grant_id: 'application_grant_01EHZNVPK3SFK441A1RGBFSHRT',
          organization_id: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
          permissions: ['read:orders'],
          intent: null,
          acting_user_id: null,
          session_expires_at: '2100-01-02T00:00:00.000Z',
        });

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.grant.blueprint',
          audience: 'https://api.example.com',
          checkForRevoked: true,
        });

        expect(fetchURL()).toContain(
          '/agents/blueprints/agent_blueprint_01EHZNVPK3SFK441A1RGBFSHRT/tokens/validate',
        );
        expect(fetchBody()).toEqual({
          agent_access_token: 'eyJ.grant.blueprint',
        });
        expect(validation.valid).toBe(true);
        expect(validation.registrationId).toBe(
          'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
        );
      });

      it.each([
        'invalid_agent_access_token',
        'session_revoked',
        'session_expired',
        'user_session_ended',
        'grant_revoked',
      ])(
        'reports a blueprint token as invalid when the server rejects it with %s',
        async (code) => {
          jest.mocked(jose.jwtVerify).mockResolvedValue({
            payload: {
              iss: 'https://auth.example.com',
              aud: 'client_123',
              sub: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
              jti: '01EHZNVPK3SFK441A1RGBFSHRT',
              agent_blueprint_id: 'agent_blueprint_01EHZNVPK3SFK441A1RGBFSHRT',
              org_id: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
              exp: 4102444800,
              iat: 1689646039,
            },
          } as never);
          fetchOnce({ code, message: 'Token rejected.' }, { status: 400 });

          const validation = await workos.agents.validateCredential({
            type: 'access_token',
            credential: 'eyJ.revoked.blueprint',
            checkForRevoked: true,
          });

          expect(validation).toEqual({
            valid: false,
            registrationId: null,
            expiresAt: null,
            claims: null,
          });
        },
      );

      it('reports a blueprint token as invalid when the blueprint is not found (404)', async () => {
        jest.mocked(jose.jwtVerify).mockResolvedValue({
          payload: {
            iss: 'https://auth.example.com',
            aud: 'client_123',
            sub: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
            jti: '01EHZNVPK3SFK441A1RGBFSHRT',
            agent_blueprint_id: 'agent_blueprint_01EHZNVPK3SFK441A1RGBFSHRT',
            org_id: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
            exp: 4102444800,
            iat: 1689646039,
          },
        } as never);
        fetchOnce(
          { code: 'entity_not_found', message: 'Blueprint not found.' },
          { status: 404 },
        );

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.deleted.blueprint',
          checkForRevoked: true,
        });

        expect(validation).toEqual({
          valid: false,
          registrationId: null,
          expiresAt: null,
          claims: null,
        });
      });

      it('reports a blueprint token as invalid when the server returns a different agent instance id', async () => {
        jest.mocked(jose.jwtVerify).mockResolvedValue({
          payload: {
            iss: 'https://auth.example.com',
            aud: 'client_123',
            sub: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
            jti: '01EHZNVPK3SFK441A1RGBFSHRT',
            agent_blueprint_id: 'agent_blueprint_01EHZNVPK3SFK441A1RGBFSHRT',
            org_id: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
            exp: 4102444800,
            iat: 1689646039,
          },
        } as never);
        fetchOnce({
          valid: true,
          agent_instance_id: 'agent_instance_DIFFERENT',
          agent_instance_session_id: 'agent_session_01EHZNVPK3SFK441A1RGBFSHRT',
          organization_id: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
          permissions: [],
          intent: null,
          acting_user_id: null,
          session_expires_at: '2100-01-02T00:00:00.000Z',
        });

        const validation = await workos.agents.validateCredential({
          type: 'access_token',
          credential: 'eyJ.mismatched.blueprint',
          checkForRevoked: true,
        });

        expect(validation).toEqual({
          valid: false,
          registrationId: null,
          expiresAt: null,
          claims: null,
        });
      });

      it('propagates unexpected server errors when validating a blueprint token', async () => {
        jest.mocked(jose.jwtVerify).mockResolvedValue({
          payload: {
            iss: 'https://auth.example.com',
            aud: 'client_123',
            sub: 'agent_instance_01EHZNVPK3SFK441A1RGBFSHRT',
            jti: '01EHZNVPK3SFK441A1RGBFSHRT',
            agent_blueprint_id: 'agent_blueprint_01EHZNVPK3SFK441A1RGBFSHRT',
            org_id: 'org_01EHZNVPK3SFK441A1RGBFSHRT',
            exp: 4102444800,
            iat: 1689646039,
          },
        } as never);
        fetchOnce({ message: 'Internal Server Error' }, { status: 500 });

        await expect(
          workos.agents.validateCredential({
            type: 'access_token',
            credential: 'eyJ.blueprint.token',
            checkForRevoked: true,
          }),
        ).rejects.toThrow();
      });
    });
  });

  describe('createBlueprint', () => {
    it('sends the request and deserializes the response', async () => {
      fetchOnce(getAgentBlueprintFixture, { status: 201 });

      const blueprint = await workos.agents.createBlueprint({
        name: 'Prospecting Agent',
        description: 'Finds and qualifies sales prospects.',
        permissions: ['crm:read', 'email:send'],
        invocableBy: {
          roleSlugs: ['manager'],
          organizationIds: ['org_01EHWNCE74X7JSDV0X3SZ3KJNY'],
        },
        sessionSettings: {
          maxAgeSeconds: 3600,
          accessTokenTtlSeconds: 300,
          refreshTokenTtlSeconds: 3600,
        },
      });

      expect(fetchURL()).toContain('/agents/blueprints');
      expect(fetchMethod()).toBe('POST');
      expect(fetchBody()).toEqual({
        name: 'Prospecting Agent',
        description: 'Finds and qualifies sales prospects.',
        permissions: ['crm:read', 'email:send'],
        invocable_by: {
          role_slugs: ['manager'],
          organization_ids: ['org_01EHWNCE74X7JSDV0X3SZ3KJNY'],
        },
        session_settings: {
          max_age_seconds: 3600,
          access_token_ttl_seconds: 300,
          refresh_token_ttl_seconds: 3600,
        },
      });
      expect(blueprint).toEqual(EXPECTED_BLUEPRINT);
    });

    it('omits optional fields that are not provided', async () => {
      fetchOnce(getAgentBlueprintFixture, { status: 201 });

      await workos.agents.createBlueprint({
        name: 'Prospecting Agent',
        sessionSettings: {
          maxAgeSeconds: 3600,
          accessTokenTtlSeconds: 300,
          refreshTokenTtlSeconds: 3600,
        },
      });

      expect(fetchBody()).toEqual({
        name: 'Prospecting Agent',
        session_settings: {
          max_age_seconds: 3600,
          access_token_ttl_seconds: 300,
          refresh_token_ttl_seconds: 3600,
        },
      });
    });
  });

  describe('listBlueprints', () => {
    it('lists agent blueprints', async () => {
      fetchOnce(listAgentBlueprintsFixture);

      const { data } = await workos.agents.listBlueprints();

      expect(fetchURL()).toContain('/agents/blueprints');
      expect(fetchMethod()).toBe('GET');
      expect(data).toEqual([EXPECTED_BLUEPRINT]);
    });

    it('sends pagination options as query parameters', async () => {
      fetchOnce(listAgentBlueprintsFixture);

      await workos.agents.listBlueprints({
        limit: 10,
        after: 'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
        order: 'asc',
      });

      expect(fetchSearchParams()).toEqual({
        limit: '10',
        after: 'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
        order: 'asc',
      });
    });
  });

  describe('getBlueprint', () => {
    it('gets an agent blueprint by ID', async () => {
      fetchOnce(getAgentBlueprintFixture);

      const blueprint = await workos.agents.getBlueprint(
        'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
      );

      expect(fetchURL()).toContain(
        '/agents/blueprints/agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
      );
      expect(fetchMethod()).toBe('GET');
      expect(blueprint).toEqual(EXPECTED_BLUEPRINT);
    });
  });

  describe('updateBlueprint', () => {
    it('sends only the provided fields', async () => {
      fetchOnce(getAgentBlueprintFixture);

      const blueprint = await workos.agents.updateBlueprint({
        agentBlueprintId: 'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
        name: 'Prospecting Agent',
        sessionSettings: {
          accessTokenTtlSeconds: 300,
        },
      });

      expect(fetchURL()).toContain(
        '/agents/blueprints/agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
      );
      expect(fetchMethod()).toBe('PATCH');
      expect(fetchBody()).toEqual({
        name: 'Prospecting Agent',
        session_settings: {
          access_token_ttl_seconds: 300,
        },
      });
      expect(blueprint).toEqual(EXPECTED_BLUEPRINT);
    });

    it('sends a null description to clear it', async () => {
      fetchOnce(getAgentBlueprintFixture);

      await workos.agents.updateBlueprint({
        agentBlueprintId: 'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
        description: null,
      });

      expect(fetchBody()).toEqual({ description: null });
    });
  });

  describe('deleteBlueprint', () => {
    it('deletes an agent blueprint by ID', async () => {
      fetchOnce(undefined, { status: 204 });

      await workos.agents.deleteBlueprint(
        'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
      );

      expect(fetchURL()).toContain(
        '/agents/blueprints/agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
      );
      expect(fetchMethod()).toBe('DELETE');
    });
  });

  describe('mintToken', () => {
    const expectedToken = {
      accessToken: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.example.token',
      tokenType: 'Bearer',
      expiresIn: 300,
      refreshToken: 'refresh_token_example',
      agentInstanceId: 'agent_instance_01EHWNCE74X7JSDV0X3SZ3KJNY',
      newInstance: true,
      agentInstanceSessionId:
        'agent_instance_session_01EHWNCE74X7JSDV0X3SZ3KJNY',
      permissions: ['crm:read', 'email:send'],
    };

    it('mints a user-delegated token', async () => {
      fetchOnce(mintAgentTokenFixture);

      const token = await workos.agents.mintToken({
        agentBlueprintId: 'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
        type: 'user_delegated',
        userAccessToken: 'user_access_token_example',
        intent: 'Prospect new leads',
      });

      expect(fetchURL()).toContain(
        '/agents/blueprints/agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY/tokens',
      );
      expect(fetchMethod()).toBe('POST');
      expect(fetchBody()).toEqual({
        type: 'user_delegated',
        user_access_token: 'user_access_token_example',
        intent: 'Prospect new leads',
      });
      expect(token).toEqual(expectedToken);
    });

    it('mints a user-delegated token with a resource', async () => {
      fetchOnce(mintAgentTokenFixture);

      await workos.agents.mintToken({
        agentBlueprintId: 'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
        type: 'user_delegated',
        userAccessToken: 'user_access_token_example',
        resource: 'https://api.example.com',
      });

      expect(fetchBody()).toEqual({
        type: 'user_delegated',
        user_access_token: 'user_access_token_example',
        resource: 'https://api.example.com',
      });
    });

    it('mints an autonomous token', async () => {
      fetchOnce(mintAgentTokenFixture);

      await workos.agents.mintToken({
        agentBlueprintId: 'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
        type: 'autonomous',
        organizationId: 'org_01EHWNCE74X7JSDV0X3SZ3KJNY',
      });

      expect(fetchBody()).toEqual({
        type: 'autonomous',
        organization_id: 'org_01EHWNCE74X7JSDV0X3SZ3KJNY',
      });
    });

    it('mints an autonomous token with a resource', async () => {
      fetchOnce(mintAgentTokenFixture);

      await workos.agents.mintToken({
        agentBlueprintId: 'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
        type: 'autonomous',
        organizationId: 'org_01EHWNCE74X7JSDV0X3SZ3KJNY',
        resource: 'https://api.example.com',
      });

      expect(fetchBody()).toEqual({
        type: 'autonomous',
        organization_id: 'org_01EHWNCE74X7JSDV0X3SZ3KJNY',
        resource: 'https://api.example.com',
      });
    });

    it('mints an agent-delegated token', async () => {
      fetchOnce(mintAgentTokenFixture);

      await workos.agents.mintToken({
        agentBlueprintId: 'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
        type: 'agent_delegated',
        agentAccessToken: 'agent_access_token_example',
      });

      expect(fetchBody()).toEqual({
        type: 'agent_delegated',
        agent_access_token: 'agent_access_token_example',
      });
    });

    it('refreshes a token', async () => {
      fetchOnce(mintAgentTokenFixture);

      await workos.agents.mintToken({
        agentBlueprintId: 'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
        type: 'refresh',
        refreshToken: 'refresh_token_example',
      });

      expect(fetchBody()).toEqual({
        type: 'refresh',
        refresh_token: 'refresh_token_example',
      });
    });
  });

  describe('listInstances', () => {
    it('lists agent instances with filters', async () => {
      fetchOnce(listAgentInstancesFixture);

      const { data } = await workos.agents.listInstances({
        organizationId: 'org_01EHWNCE74X7JSDV0X3SZ3KJNY',
        agentBlueprintId: 'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
        limit: 10,
      });

      expect(fetchURL()).toContain('/agents/instances');
      expect(fetchMethod()).toBe('GET');
      expect(fetchSearchParams()).toEqual({
        organization_id: 'org_01EHWNCE74X7JSDV0X3SZ3KJNY',
        agent_blueprint_id: 'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
        limit: '10',
        order: 'desc',
      });
      expect(data).toEqual([
        {
          object: 'agent_instance',
          id: 'agent_instance_01EHWNCE74X7JSDV0X3SZ3KJNY',
          agentBlueprintId: 'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
          organizationId: 'org_01EHWNCE74X7JSDV0X3SZ3KJNY',
          organizationMembershipId: null,
          type: 'autonomous',
          createdAt: new Date('2023-07-18T02:07:19.911Z'),
          updatedAt: new Date('2023-07-18T02:07:19.911Z'),
        },
      ]);
    });
  });

  describe('getInstance', () => {
    it('gets an agent instance by ID', async () => {
      fetchOnce(getAgentInstanceFixture);

      const instance = await workos.agents.getInstance(
        'agent_instance_01EHWNCE74X7JSDV0X3SZ3KJNY',
      );

      expect(fetchURL()).toContain(
        '/agents/instances/agent_instance_01EHWNCE74X7JSDV0X3SZ3KJNY',
      );
      expect(fetchMethod()).toBe('GET');
      expect(instance).toEqual({
        object: 'agent_instance',
        id: 'agent_instance_01EHWNCE74X7JSDV0X3SZ3KJNY',
        agentBlueprintId: 'agent_blueprint_01EHWNCE74X7JSDV0X3SZ3KJNY',
        organizationId: 'org_01EHWNCE74X7JSDV0X3SZ3KJNY',
        organizationMembershipId: 'om_01EHWNCE74X7JSDV0X3SZ3KJNY',
        type: 'delegated',
        createdAt: new Date('2023-07-18T02:07:19.911Z'),
        updatedAt: new Date('2023-07-18T02:07:19.911Z'),
      });
    });
  });

  describe('deleteInstance', () => {
    it('deletes an agent instance by ID', async () => {
      fetchOnce(undefined, { status: 204 });

      await workos.agents.deleteInstance(
        'agent_instance_01EHWNCE74X7JSDV0X3SZ3KJNY',
      );

      expect(fetchURL()).toContain(
        '/agents/instances/agent_instance_01EHWNCE74X7JSDV0X3SZ3KJNY',
      );
      expect(fetchMethod()).toBe('DELETE');
    });
  });

  describe('listInstanceSessions', () => {
    it('lists agent instance sessions with filters', async () => {
      fetchOnce(listAgentInstanceSessionsFixture);

      const { data } = await workos.agents.listInstanceSessions({
        agentInstanceId: 'agent_instance_01EHWNCE74X7JSDV0X3SZ3KJNY',
      });

      expect(fetchURL()).toContain('/agents/sessions');
      expect(fetchMethod()).toBe('GET');
      expect(fetchSearchParams()).toEqual({
        agent_instance_id: 'agent_instance_01EHWNCE74X7JSDV0X3SZ3KJNY',
        order: 'desc',
      });
      expect(data).toEqual([
        {
          object: 'agent_instance_session',
          id: 'agent_instance_session_01EHWNCE74X7JSDV0X3SZ3KJNY',
          agentInstanceId: 'agent_instance_01EHWNCE74X7JSDV0X3SZ3KJNY',
          status: 'active',
          expiresAt: new Date('2099-01-01T00:00:00.000Z'),
          revokedAt: null,
          createdAt: new Date('2023-07-18T02:07:19.911Z'),
          updatedAt: new Date('2023-07-18T02:07:19.911Z'),
        },
      ]);
    });
  });

  describe('getInstanceSession', () => {
    it('gets an agent instance session by ID', async () => {
      fetchOnce(getAgentInstanceSessionFixture);

      const session = await workos.agents.getInstanceSession(
        'agent_instance_session_01EHWNCE74X7JSDV0X3SZ3KJNY',
      );

      expect(fetchURL()).toContain(
        '/agents/sessions/agent_instance_session_01EHWNCE74X7JSDV0X3SZ3KJNY',
      );
      expect(fetchMethod()).toBe('GET');
      expect(session).toEqual({
        object: 'agent_instance_session',
        id: 'agent_instance_session_01EHWNCE74X7JSDV0X3SZ3KJNY',
        agentInstanceId: 'agent_instance_01EHWNCE74X7JSDV0X3SZ3KJNY',
        status: 'active',
        expiresAt: new Date('2099-01-01T00:00:00.000Z'),
        revokedAt: null,
        createdAt: new Date('2023-07-18T02:07:19.911Z'),
        updatedAt: new Date('2023-07-18T02:07:19.911Z'),
      });
    });
  });

  describe('revokeInstanceSession', () => {
    it('revokes an agent instance session by ID', async () => {
      fetchOnce({
        ...getAgentInstanceSessionFixture,
        status: 'revoked',
        revoked_at: '2023-07-18T02:08:00.000Z',
      });

      const session = await workos.agents.revokeInstanceSession(
        'agent_instance_session_01EHWNCE74X7JSDV0X3SZ3KJNY',
      );

      expect(fetchURL()).toContain(
        '/agents/sessions/agent_instance_session_01EHWNCE74X7JSDV0X3SZ3KJNY/revoke',
      );
      expect(fetchMethod()).toBe('POST');
      expect(session).toEqual({
        object: 'agent_instance_session',
        id: 'agent_instance_session_01EHWNCE74X7JSDV0X3SZ3KJNY',
        agentInstanceId: 'agent_instance_01EHWNCE74X7JSDV0X3SZ3KJNY',
        status: 'revoked',
        expiresAt: new Date('2099-01-01T00:00:00.000Z'),
        revokedAt: new Date('2023-07-18T02:08:00.000Z'),
        createdAt: new Date('2023-07-18T02:07:19.911Z'),
        updatedAt: new Date('2023-07-18T02:07:19.911Z'),
      });
    });
  });
});
